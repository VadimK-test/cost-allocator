from pydantic import BaseModel
import uuid
from datetime import datetime

class ProductCreate(BaseModel):
    name: str
    description: str | None = None

class ProductRead(BaseModel):
    id: uuid.UUID
    name: str
    description: str | None
    created_at: datetime
    model_config = {"from_attributes": True}