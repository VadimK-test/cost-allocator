import uuid
from datetime import date
from decimal import Decimal
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import selectinload
from app.models.purchase import Purchase
from app.models.allocation_rule import AllocationRule
from app.models.calculation_run import CalculationRun
from app.models.allocated_cost import AllocatedCost
from app.services.allocation_engine import run_allocation

async def run_calculation(
    db: AsyncSession,
    period_start: date,
    period_end: date,
) -> CalculationRun:
    run = CalculationRun(
        id=uuid.uuid4(),
        period_start=period_start,
        period_end=period_end,
        status="RUNNING",
    )
    db.add(run)
    await db.flush()

    try:
        purchase_query = (
            select(Purchase)
            .where(Purchase.purchase_date >= period_start)
            .where(Purchase.purchase_date <= period_end)
        )
        purchase_result = await db.execute(purchase_query)
        purchases_db = purchase_result.scalars().all()

        purchases_raw = [
            {
                "id": str(p.id),
                "cost_category_id": str(p.cost_category_id),
                "purchase_type": p.purchase_type.value,
                "amount": p.amount,
            }
            for p in purchases_db
        ]

        rules_query = (
            select(AllocationRule)
            .where(AllocationRule.is_active == True)
            .options(selectinload(AllocationRule.targets))
        )
        rules_result = await db.execute(rules_query)
        rules_db = rules_result.scalars().all()

        rules_raw = [
            {
                "id": str(r.id),
                "driver_type": r.driver_type.value,
                "cost_category_id": str(r.cost_category_id) if r.cost_category_id else None,
                "purchase_type": r.purchase_type.value if r.purchase_type else None,
                "targets": [
                    {
                        "product_id": str(t.product_id),
                        "share_percent": t.share_percent,
                    }
                    for t in r.targets
                ],
            }
            for r in rules_db
        ]

        allocated_rows, unallocated = run_allocation(purchases_raw, rules_raw)

        for row in allocated_rows:
            allocated_cost = AllocatedCost(
                id=uuid.uuid4(),
                calculation_run_id=run.id,
                purchase_id=uuid.UUID(row["purchase_id"]),
                product_id=uuid.UUID(row["product_id"]),
                rule_id=uuid.UUID(row["rule_id"]),
                source_amount=row["source_amount"],
                allocated_amount=row["allocated_amount"],
                allocation_percent=Decimal(str(row["allocation_percent"])),
            )
            db.add(allocated_cost)

        run.status = "COMPLETED"
        run.unallocated_count = len(unallocated)

    except Exception as e:
        run.status = "FAILED"
        run.error_message = str(e)

    await db.commit()
    await db.refresh(run)
    return run