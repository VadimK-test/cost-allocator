from pydantic import BaseModel
import uuid

class SupplierCreate(BaseModel):
    name: str

class SupplierRead(BaseModel):
    id: uuid.UUID
    name: str
    model_config = {"from_attributes": True}