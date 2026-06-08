from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import selectinload
from app.core.database import get_db
from app.models.allocation_rule import AllocationRule, RuleTarget
from app.schemas.rule import RuleCreate, RuleRead
import uuid

router = APIRouter(prefix="/rules", tags=["rules"])

@router.get("/", response_model=list[RuleRead])
async def list_rules(db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(AllocationRule)
        .options(selectinload(AllocationRule.targets))
        .order_by(AllocationRule.name)
    )
    return result.scalars().all()

@router.post("/", response_model=RuleRead, status_code=201)
async def create_rule(data: RuleCreate, db: AsyncSession = Depends(get_db)):
    if data.driver_type == "FIXED_SHARE":
        total = sum((t.share_percent or 0 for t in data.targets), 0)
        if abs(total - 100) > 0.01:
            raise HTTPException(status_code=422, detail=f"Сумма долей должна быть 100%, сейчас {total}%")

    rule = AllocationRule(
        name=data.name,
        driver_type=data.driver_type,
        cost_category_id=data.cost_category_id,
        purchase_type=data.purchase_type,
        is_active=data.is_active,
    )
    db.add(rule)
    await db.flush()

    for t in data.targets:
        target = RuleTarget(
            rule_id=rule.id,
            product_id=t.product_id,
            share_percent=t.share_percent if data.driver_type == "FIXED_SHARE" else 0,
        )
        db.add(target)

    await db.commit()
    result = await db.execute(
        select(AllocationRule)
        .options(selectinload(AllocationRule.targets))
        .where(AllocationRule.id == rule.id)
    )
    return result.scalar_one()

@router.put("/{rule_id}", response_model=RuleRead)
async def update_rule(rule_id: uuid.UUID, data: RuleCreate, db: AsyncSession = Depends(get_db)):
    if data.driver_type == "FIXED_SHARE":
        total = sum((t.share_percent or 0 for t in data.targets), 0)
        if abs(total - 100) > 0.01:
            raise HTTPException(status_code=422, detail=f"Сумма долей должна быть 100%, сейчас {total}%")

    rule = await db.get(AllocationRule, rule_id)
    if not rule:
        raise HTTPException(status_code=404)

    rule.name = data.name
    rule.driver_type = data.driver_type
    rule.cost_category_id = data.cost_category_id
    rule.purchase_type = data.purchase_type
    rule.is_active = data.is_active

    existing = (await db.execute(
        select(RuleTarget).where(RuleTarget.rule_id == rule_id)
    )).scalars().all()
    for t in existing:
        await db.delete(t)

    for t in data.targets:
        target = RuleTarget(
            rule_id=rule.id,
            product_id=t.product_id,
            share_percent=t.share_percent if data.driver_type == "FIXED_SHARE" else 0,
        )
        db.add(target)

    await db.commit()
    result = await db.execute(
        select(AllocationRule)
        .options(selectinload(AllocationRule.targets))
        .where(AllocationRule.id == rule.id)
    )
    return result.scalar_one()

@router.delete("/{rule_id}", status_code=204)
async def delete_rule(rule_id: uuid.UUID, db: AsyncSession = Depends(get_db)):
    rule = await db.get(AllocationRule, rule_id)
    if not rule:
        raise HTTPException(status_code=404)
    await db.delete(rule)
    await db.commit()