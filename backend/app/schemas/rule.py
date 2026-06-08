from pydantic import BaseModel
from decimal import Decimal
from datetime import datetime
import uuid

class RuleTargetIn(BaseModel):
    product_id: uuid.UUID
    share_percent: Decimal | None = None

class RuleTargetOut(BaseModel):
    id: uuid.UUID
    product_id: uuid.UUID
    share_percent: Decimal | None
    model_config = {"from_attributes": True}

class RuleCreate(BaseModel):
    name: str
    driver_type: str
    cost_category_id: uuid.UUID | None = None
    purchase_type: str | None = None
    is_active: bool = True
    targets: list[RuleTargetIn]

class RuleRead(BaseModel):
    id: uuid.UUID
    name: str
    driver_type: str
    cost_category_id: uuid.UUID | None
    purchase_type: str | None
    is_active: bool
    targets: list[RuleTargetOut]
    created_at: datetime
    model_config = {"from_attributes": True}