from pydantic import BaseModel
from datetime import date, datetime
from decimal import Decimal
import uuid

class CalculationRunRequest(BaseModel):
    period_start: date
    period_end: date

class CalculationRunRead(BaseModel):
    id: uuid.UUID
    period_start: date
    period_end: date
    status: str
    unallocated_count: int | None
    error_message: str | None
    created_at: datetime
    model_config = {"from_attributes": True}

class ProductSummaryRow(BaseModel):
    product_id: str
    product_name: str
    total_allocated: Decimal

class CalculationSummary(BaseModel):
    calculation_run_id: uuid.UUID
    period_start: date
    period_end: date
    total_source: Decimal
    total_allocated: Decimal
    unallocated_count: int
    by_product: list[ProductSummaryRow]