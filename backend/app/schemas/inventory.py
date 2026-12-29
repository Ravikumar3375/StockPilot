
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


class StockMovementRequest(BaseModel):
    product_id: int = Field(gt=0)
    quantity: int = Field(gt=0)
    notes: str | None = Field(default=None, max_length=500)


class StockAdjustmentRequest(BaseModel):
    product_id: int = Field(gt=0)
    new_quantity: int = Field(ge=0)
    notes: str | None = Field(default=None, max_length=500)


class StockMovementResponse(BaseModel):
    id: int
    product_id: int
    movement_type: Literal["STOCK_IN", "STOCK_OUT", "ADJUSTMENT"]
    quantity_change: int
    previous_quantity: int
    new_quantity: int
    notes: str | None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)
