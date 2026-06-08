from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import selectinload
from app.core.database import get_db
from app.models.purchase import Purchase
from app.schemas.purchase import PurchaseCreate, PurchaseRead
import uuid

router = APIRouter(prefix="/purchases", tags=["purchases"])

@router.get("/", response_model=list[PurchaseRead])
async def list_purchases(
    db: AsyncSession = Depends(get_db),
    limit: int = Query(100, ge=1, le=1000),
    offset: int = Query(0, ge=0),
):
    result = await db.execute(
        select(Purchase)
        .options(selectinload(Purchase.supplier), selectinload(Purchase.cost_category))
        .order_by(Purchase.purchase_date.desc())
        .offset(offset)
        .limit(limit)
    )
    return result.scalars().all()

@router.post("/", response_model=PurchaseRead, status_code=201)
async def create_purchase(data: PurchaseCreate, db: AsyncSession = Depends(get_db)):
    purchase = Purchase(**data.model_dump())
    db.add(purchase)
    await db.commit()
    await db.refresh(purchase)
    result = await db.execute(
        select(Purchase)
        .options(selectinload(Purchase.supplier), selectinload(Purchase.cost_category))
        .where(Purchase.id == purchase.id)
    )
    return result.scalar_one()

@router.delete("/{purchase_id}", status_code=204)
async def delete_purchase(purchase_id: uuid.UUID, db: AsyncSession = Depends(get_db)):
    purchase = await db.get(Purchase, purchase_id)
    if not purchase:
        raise HTTPException(status_code=404)
    await db.delete(purchase)
    await db.commit()