
from datetime import datetime
from decimal import Decimal
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


class PurchaseOrderItemCreate(BaseModel):
    product_id: int = Field(gt=0)

    ordered_quantity: int = Field(gt=0)

    unit_cost: Decimal = Field(gt=0)


class PurchaseOrderCreate(BaseModel):
    supplier_id: int = Field(gt=0)

    items: list[PurchaseOrderItemCreate] = Field(
        min_length=1
    )


class PurchaseOrderItemResponse(BaseModel):
    id: int
    product_id: int
    ordered_quantity: int
    received_quantity: int
    unit_cost: Decimal

    model_config = ConfigDict(from_attributes=True)


class PurchaseOrderResponse(BaseModel):
    id: int
    supplier_id: int
    status: str
    created_at: datetime
    updated_at: datetime
    items: list[PurchaseOrderItemResponse]

    model_config = ConfigDict(from_attributes=True)


class PurchaseOrderStatusUpdate(BaseModel):
    status: Literal["ORDERED", "CANCELLED"]


class ReceiveItemRequest(BaseModel):
    product_id: int = Field(gt=0)

    quantity: int = Field(gt=0)


class ReceivePurchaseOrderRequest(BaseModel):
    items: list[ReceiveItemRequest] = Field(
        min_length=1
    )
