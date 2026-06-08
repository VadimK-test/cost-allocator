from pydantic import BaseModel
from datetime import date, datetime
from decimal import Decimal
import uuid

class PurchaseCreate(BaseModel):
    supplier_id: uuid.UUID
    cost_category_id: uuid.UUID
    purchase_type: str
    description: str | None = None
    amount: Decimal
    currency: str = "RUB"
    purchase_date: date

class SupplierRef(BaseModel):
    id: uuid.UUID
    name: str
    model_config = {"from_attributes": True}

class CostCategoryRef(BaseModel):
    id: uuid.UUID
    name: str
    model_config = {"from_attributes": True}

class PurchaseRead(BaseModel):
    id: uuid.UUID
    supplier: SupplierRef
    cost_category: CostCategoryRef
    purchase_type: str
    description: str | None
    amount: Decimal
    currency: str
    purchase_date: date
    created_at: datetime
    model_config = {"from_attributes": True}