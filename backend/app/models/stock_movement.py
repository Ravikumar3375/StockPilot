
from datetime import datetime

from sqlalchemy import (
    Integer,
    String,
    ForeignKey,
    DateTime,
    CheckConstraint,
    func
)
from sqlalchemy.orm import Mapped, mapped_column

from app.database.connection import Base


class StockMovement(Base):
    __tablename__ = "stock_movements"

    __table_args__ = (
        CheckConstraint(
            "movement_type IN ('STOCK_IN', 'STOCK_OUT', 'ADJUSTMENT')",
            name="check_movement_type"
        ),
        CheckConstraint(
            "quantity_change != 0",
            name="check_quantity_change"
        ),
        CheckConstraint(
            "previous_quantity >= 0",
            name="check_previous_quantity"
        ),
        CheckConstraint(
            "new_quantity >= 0",
            name="check_new_quantity"
        ),
    )

    id: Mapped[int] = mapped_column(
        Integer,
        primary_key=True,
        index=True
    )

    product_id: Mapped[int] = mapped_column(
        ForeignKey("products.id", ondelete="RESTRICT"),
        nullable=False,
        index=True
    )

    movement_type: Mapped[str] = mapped_column(
        String(20),
        nullable=False
    )

    quantity_change: Mapped[int] = mapped_column(
        Integer,
        nullable=False
    )

    previous_quantity: Mapped[int] = mapped_column(
        Integer,
        nullable=False
    )

    new_quantity: Mapped[int] = mapped_column(
        Integer,
        nullable=False
    )

    notes: Mapped[str | None] = mapped_column(
        String(500),
        nullable=True
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False
    )
