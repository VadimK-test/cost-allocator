from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import selectinload
from app.core.database import get_db
from app.models.product import Product
from app.models.purchase import Purchase
from app.models.allocation_rule import AllocationRule
from app.models.calculation_run import CalculationRun
from app.models.allocated_cost import AllocatedCost
from app.schemas.calculation import (
    CalculationRunRequest,
    CalculationRunRead,
    CalculationSummary,
    ProductSummaryRow,
)
from app.services.calculation_service import run_calculation
import uuid
from decimal import Decimal
from collections import defaultdict
from io import BytesIO
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter

router = APIRouter(prefix="/calculations", tags=["calculations"])

@router.post("/run", response_model=CalculationRunRead, status_code=201)
async def trigger_calculation(data: CalculationRunRequest, db: AsyncSession = Depends(get_db)):
    run = await run_calculation(db, data.period_start, data.period_end)
    return run

@router.get("/", response_model=list[CalculationRunRead])
async def list_runs(db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(CalculationRun).order_by(CalculationRun.created_at.desc()).limit(50)
    )
    return result.scalars().all()

@router.get("/{run_id}", response_model=CalculationRunRead)
async def get_run(run_id: uuid.UUID, db: AsyncSession = Depends(get_db)):
    run = await db.get(CalculationRun, run_id)
    if not run:
        raise HTTPException(status_code=404, detail="Run not found")
    return run

@router.get("/{run_id}/details")
async def get_details(run_id: uuid.UUID, db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(
            AllocatedCost,
            Product.name.label("product_name"),
            Purchase.description.label("purchase_desc"),
            Purchase.amount.label("purchase_amount"),
            Purchase.purchase_type.label("purchase_type"),
            Purchase.purchase_date.label("purchase_date"),
            AllocationRule.name.label("rule_name"),
        )
        .join(Product, AllocatedCost.product_id == Product.id)
        .join(Purchase, AllocatedCost.purchase_id == Purchase.id)
        .join(AllocationRule, AllocatedCost.rule_id == AllocationRule.id)
        .where(AllocatedCost.calculation_run_id == run_id)
        .order_by(Product.name, Purchase.purchase_date.desc())
    )
    rows = result.all()
    return [
        {
            "allocated_cost_id": str(row.AllocatedCost.id),
            "product_name": row.product_name,
            "product_id": str(row.AllocatedCost.product_id),
            "purchase_desc": row.purchase_desc,
            "purchase_type": row.purchase_type,
            "purchase_date": str(row.purchase_date),
            "purchase_amount": float(row.purchase_amount),
            "rule_name": row.rule_name,
            "allocated_amount": float(row.AllocatedCost.allocated_amount),
            "allocation_percent": float(row.AllocatedCost.allocation_percent),
        }
        for row in rows
    ]

@router.get("/{run_id}/summary", response_model=CalculationSummary)
async def get_summary(run_id: uuid.UUID, db: AsyncSession = Depends(get_db)):
    run = await db.get(CalculationRun, run_id)
    if not run:
        raise HTTPException(status_code=404, detail="Run not found")

    result = await db.execute(
        select(
            AllocatedCost.product_id,
            Product.name.label("product_name"),
            AllocatedCost.allocated_amount,
            AllocatedCost.source_amount,
        )
        .join(Product, AllocatedCost.product_id == Product.id)
        .where(AllocatedCost.calculation_run_id == run_id)
    )
    rows = result.all()

    by_product: dict[str, dict] = {}
    total_source = Decimal("0")
    total_allocated = Decimal("0")

    for row in rows:
        pid = str(row.product_id)
        if pid not in by_product:
            by_product[pid] = {
                "product_id": pid,
                "product_name": row.product_name,
                "total_allocated": Decimal("0"),
            }
        by_product[pid]["total_allocated"] += row.allocated_amount
        total_source += row.source_amount
        total_allocated += row.allocated_amount

    summary_rows = sorted(by_product.values(), key=lambda x: x["total_allocated"], reverse=True)
    summary_rows_typed = [
        ProductSummaryRow(**r) for r in summary_rows
    ]

    return CalculationSummary(
        calculation_run_id=run_id,
        period_start=run.period_start,
        period_end=run.period_end,
        total_source=total_source,
        total_allocated=total_allocated,
        unallocated_count=run.unallocated_count or 0,
        by_product=summary_rows_typed,
    )

@router.get("/{run_id}/export")
async def export_excel(run_id: uuid.UUID, db: AsyncSession = Depends(get_db)):
    run = await db.get(CalculationRun, run_id)
    if not run:
        raise HTTPException(status_code=404)

    # Сводка
    summary_result = await db.execute(
        select(
            Product.name.label("product_name"),
            AllocatedCost.allocated_amount,
            AllocatedCost.source_amount,
        )
        .join(Product, AllocatedCost.product_id == Product.id)
        .where(AllocatedCost.calculation_run_id == run_id)
    )
    summary_rows = summary_result.all()

    by_product: dict[str, Decimal] = defaultdict(Decimal)
    total_source = Decimal("0")
    for row in summary_rows:
        by_product[row.product_name] += row.allocated_amount
        total_source += row.source_amount

    # Детализация
    detail_result = await db.execute(
        select(
            Product.name.label("product_name"),
            Purchase.description.label("purchase_desc"),
            Purchase.purchase_date.label("purchase_date"),
            Purchase.amount.label("purchase_amount"),
            Purchase.purchase_type.label("purchase_type"),
            AllocationRule.name.label("rule_name"),
            AllocatedCost.allocated_amount,
            AllocatedCost.allocation_percent,
        )
        .join(Product, AllocatedCost.product_id == Product.id)
        .join(Purchase, AllocatedCost.purchase_id == Purchase.id)
        .join(AllocationRule, AllocatedCost.rule_id == AllocationRule.id)
        .where(AllocatedCost.calculation_run_id == run_id)
        .order_by(Product.name, Purchase.purchase_date.desc())
    )
    details = detail_result.all()

    wb = Workbook()
    header_fill = PatternFill(start_color="2563EB", end_color="2563EB", fill_type="solid")
    header_font_white = Font(bold=True, size=11, color="FFFFFF")
    money_format = '#,##0.00 ₽'
    thin_border = Border(
        left=Side(style='thin'), right=Side(style='thin'),
        top=Side(style='thin'), bottom=Side(style='thin')
    )

    # Лист 1
    ws1 = wb.active
    ws1.title = "Сводка по продуктам"
    ws1.merge_cells("A1:C1")
    ws1["A1"] = f"Распределение затрат: {run.period_start} → {run.period_end}"
    ws1["A1"].font = Font(bold=True, size=14)

    for col_idx, h in enumerate(["Продукт", "Сумма", "Доля"], 1):
        cell = ws1.cell(row=3, column=col_idx, value=h)
        cell.font = header_font_white
        cell.fill = header_fill
        cell.border = thin_border

    total_allocated = sum(by_product.values(), Decimal("0"))
    row_idx = 4
    for name, amount in sorted(by_product.items(), key=lambda x: x[1], reverse=True):
        ws1.cell(row=row_idx, column=1, value=name).border = thin_border
        ws1.cell(row=row_idx, column=2, value=float(amount)).number_format = money_format
        ws1.cell(row=row_idx, column=2).border = thin_border
        ws1.cell(row=row_idx, column=3, value=float(amount / total_allocated) if total_allocated else 0).number_format = '0.00%'
        ws1.cell(row=row_idx, column=3).border = thin_border
        row_idx += 1

    for col, val in [("A", "ИТОГО"), ("B", float(total_allocated)), ("C", 1.0)]:
        cell = ws1[f"{col}{row_idx}"]
        cell.value = val
        cell.font = Font(bold=True)
        cell.border = thin_border
    ws1[f"B{row_idx}"].number_format = money_format
    ws1[f"C{row_idx}"].number_format = '0.00%'

    ws1.column_dimensions["A"].width = 35
    ws1.column_dimensions["B"].width = 20
    ws1.column_dimensions["C"].width = 12

    # Лист 2
    ws2 = wb.create_sheet("Детализация")
    headers2 = ["Продукт", "Закупка", "Дата", "Тип", "Сумма закупки", "Правило", "Аллоцировано", "Доля"]
    for col_idx, h in enumerate(headers2, 1):
        cell = ws2.cell(row=1, column=col_idx, value=h)
        cell.font = header_font_white
        cell.fill = header_fill
        cell.border = thin_border

    for row_idx, d in enumerate(details, 2):
        for col_idx, val in enumerate([
            d.product_name, d.purchase_desc or "—", str(d.purchase_date),
            d.purchase_type, float(d.purchase_amount), d.rule_name,
            float(d.allocated_amount), float(d.allocation_percent) / 100
        ], 1):
            cell = ws2.cell(row=row_idx, column=col_idx, value=val)
            cell.border = thin_border
            if col_idx in (5, 7):
                cell.number_format = money_format
            elif col_idx == 8:
                cell.number_format = '0.00%'

    for i, w in enumerate([30, 40, 12, 14, 18, 25, 18, 10], 1):
        ws2.column_dimensions[get_column_letter(i)].width = w

    output = BytesIO()
    wb.save(output)
    output.seek(0)

    filename = f"allocation_{run.period_start}_{run.period_end}.xlsx"
    return StreamingResponse(
        output,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )