
from datetime import datetime
from decimal import Decimal
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field


class OrderItemCreate(BaseModel):
    product_id: int
    quantity: int = Field(gt=0)


class OrderCreate(BaseModel):
    items: list[OrderItemCreate] = Field(min_length=1)
    address: dict[str, Any]
    payment_method: Literal["credit_card", "pix", "boleto"]
    coupon_code: str | None = None


class OrderItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    product_id: int | None
    product_name: str
    unit_price: Decimal
    quantity: int
    subtotal: Decimal


class OrderCustomerResponse(BaseModel):
    name: str
    email: str


class OrderResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    customer: OrderCustomerResponse
    subtotal: Decimal
    discount: Decimal
    coupon_code: str | None
    total: Decimal
    payment_method: str
    address: dict[str, Any]
    status: str
    history: list[dict[str, Any]]
    stock_deducted: bool
    created_at: datetime
    updated_at: datetime | None
    items: list[OrderItemResponse]


class OrderStatusUpdate(BaseModel):
    status: str
