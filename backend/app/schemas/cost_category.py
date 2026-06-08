from pydantic import BaseModel
import uuid

class CostCategoryCreate(BaseModel):
    name: str
    parent_id: uuid.UUID | None = None

class CostCategoryRead(BaseModel):
    id: uuid.UUID
    name: str
    parent_id: uuid.UUID | None
    model_config = {"from_attributes": True}