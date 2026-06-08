import uuid
from datetime import datetime
from decimal import Decimal
from sqlalchemy import String, Boolean, DateTime, Numeric, ForeignKey, Enum as SAEnum, func
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.models.product import Base
import enum

class DriverType(str, enum.Enum):
    EQUAL = "EQUAL"
    FIXED_SHARE = "FIXED_SHARE"

class AllocationRule(Base):
    __tablename__ = "allocation_rule"
    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    driver_type: Mapped[DriverType] = mapped_column(SAEnum(DriverType, name="driver_type"))
    cost_category_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("cost_category.id"))
    purchase_type = mapped_column(SAEnum("LICENSE", "EQUIPMENT", "MAINTENANCE", name="purchase_type"), nullable=True)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    targets: Mapped[list["RuleTarget"]] = relationship(back_populates="rule", cascade="all, delete-orphan")

class RuleTarget(Base):
    __tablename__ = "rule_target"
    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    rule_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("allocation_rule.id", ondelete="CASCADE"))
    product_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("product.id"))
    share_percent: Mapped[Decimal] = mapped_column(Numeric(5, 2), nullable=False)
    rule: Mapped["AllocationRule"] = relationship(back_populates="targets")