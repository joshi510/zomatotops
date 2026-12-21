from datetime import datetime
from decimal import Decimal
from typing import List, Literal, Optional
from pydantic import BaseModel, ConfigDict, EmailStr, Field

OrderStatusLiteral = Literal["Pending", "Confirmed", "Processing", "Shipped", "Delivered", "Cancelled"]
PaymentStatusLiteral = Literal["Pending", "Paid", "Failed", "Refunded"]
PaymentMethodLiteral = Literal["Cash on Delivery", "Manual / Future Gateway"]


class OrderItemCreate(BaseModel):
    product_id: int
    quantity: int = Field(..., ge=1, le=50)


class OrderCreate(BaseModel):
    customer_name: str = Field(..., min_length=2, max_length=140)
    email: EmailStr
    phone: str = Field(..., min_length=7, max_length=30)
    shipping_address: str = Field(..., min_length=5, max_length=500)
    city: str = Field(..., min_length=2, max_length=100)
    state: str = Field(..., min_length=2, max_length=100)
    postal_code: str = Field(..., min_length=4, max_length=20)
    payment_method: PaymentMethodLiteral = "Cash on Delivery"
    notes: Optional[str] = Field(None, max_length=500)
    items: List[OrderItemCreate] = Field(..., min_length=1)


class OrderItemOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    product_id: int
    product_name: str
    product_sku: str
    quantity: int
    unit_price: Decimal
    total_price: Decimal


class OrderOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    order_number: str
    user_id: Optional[int]
    customer_name: str
    email: EmailStr
    phone: str
    shipping_address: str
    city: str
    state: str
    postal_code: str
    subtotal: Decimal
    discount: Decimal
    shipping_charge: Decimal
    total_amount: Decimal
    payment_method: str
    payment_status: str
    order_status: str
    notes: Optional[str]
    items: List[OrderItemOut] = Field(default_factory=list)
    created_at: datetime
    updated_at: datetime


class OrderStatusUpdate(BaseModel):
    order_status: Optional[OrderStatusLiteral] = None
    payment_status: Optional[PaymentStatusLiteral] = None
