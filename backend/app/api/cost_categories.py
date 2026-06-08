from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.core.database import get_db
from app.models.cost_category import CostCategory
from app.schemas.cost_category import CostCategoryCreate, CostCategoryRead
import uuid

router = APIRouter(prefix="/cost-categories", tags=["cost_categories"])

@router.get("/", response_model=list[CostCategoryRead])
async def list_categories(db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(CostCategory).order_by(CostCategory.name))
    return result.scalars().all()

@router.post("/", response_model=CostCategoryRead, status_code=201)
async def create_category(data: CostCategoryCreate, db: AsyncSession = Depends(get_db)):
    cat = CostCategory(**data.model_dump())
    db.add(cat)
    await db.commit()
    await db.refresh(cat)
    return cat

@router.delete("/{category_id}", status_code=204)
async def delete_category(category_id: uuid.UUID, db: AsyncSession = Depends(get_db)):
    cat = await db.get(CostCategory, category_id)
    if not cat:
        raise HTTPException(status_code=404)
    await db.delete(cat)
    await db.commit()