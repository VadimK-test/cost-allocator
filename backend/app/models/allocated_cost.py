import uuid
from datetime import datetime
from decimal import Decimal
from sqlalchemy import DateTime, Numeric, ForeignKey, func
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column
from app.models.product import Base

class AllocatedCost(Base):
    __tablename__ = "allocated_cost"
    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    calculation_run_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("calculation_run.id"))
    purchase_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("purchase.id"))
    product_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("product.id"))
    rule_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("allocation_rule.id"))
    source_amount: Mapped[Decimal] = mapped_column(Numeric(18, 2))
    allocated_amount: Mapped[Decimal] = mapped_column(Numeric(18, 2))
    allocation_percent: Mapped[Decimal] = mapped_column(Numeric(5, 2))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())