import uuid
from datetime import datetime, date
from decimal import Decimal
from sqlalchemy import String, Text, DateTime, Date, Numeric, ForeignKey, Enum as SAEnum, func
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.models.product import Base
import enum

class PurchaseType(str, enum.Enum):
    LICENSE = "LICENSE"
    EQUIPMENT = "EQUIPMENT"
    MAINTENANCE = "MAINTENANCE"

class Purchase(Base):
    __tablename__ = "purchase"
    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    supplier_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("supplier.id"))
    cost_category_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("cost_category.id"))
    purchase_type: Mapped[PurchaseType] = mapped_column(SAEnum(PurchaseType, name="purchase_type"))
    description: Mapped[str | None] = mapped_column(Text)
    amount: Mapped[Decimal] = mapped_column(Numeric(18, 2))
    currency: Mapped[str] = mapped_column(String(3), default="RUB")
    purchase_date: Mapped[date] = mapped_column(Date)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    supplier: Mapped["Supplier"] = relationship()
    cost_category: Mapped["CostCategory"] = relationship()