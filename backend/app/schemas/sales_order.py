
from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field


class SalesOrderItemCreate(BaseModel):
    product_id: int = Field(gt=0)

    quantity: int = Field(gt=0)


class SalesOrderCreate(BaseModel):
    customer_id: int = Field(gt=0)

    items: list[SalesOrderItemCreate] = Field(
        min_length=1
    )


class SalesOrderItemResponse(BaseModel):
    id: int
    product_id: int
    quantity: int
    unit_price: Decimal

    model_config = ConfigDict(from_attributes=True)


class SalesOrderResponse(BaseModel):
    id: int
    customer_id: int
    status: str
    created_at: datetime
    updated_at: datetime
    items: list[SalesOrderItemResponse]

    model_config = ConfigDict(from_attributes=True)
