from datetime import datetime
from decimal import Decimal
from typing import List, Optional
from pydantic import BaseModel, ConfigDict, Field, field_validator


class ProductImageOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    image_url: str
    is_primary: bool
    display_order: int


class ProductVariantIn(BaseModel):
    variant_name: str = Field(..., min_length=1, max_length=80)
    variant_value: str = Field(..., min_length=1, max_length=120)
    additional_price: Decimal = Field(default=Decimal("0.00"), ge=0)
    stock_quantity: int = Field(default=0, ge=0)


class ProductVariantOut(ProductVariantIn):
    model_config = ConfigDict(from_attributes=True)

    id: int


class ProductBase(BaseModel):
    name: str = Field(..., min_length=2, max_length=200)
    slug: str = Field(..., min_length=2, max_length=220)
    description: str = Field(..., min_length=5)
    short_description: Optional[str] = Field(None, max_length=500)
    sku: str = Field(..., min_length=2, max_length=80)
    category_id: int
    price: Decimal = Field(..., ge=0)
    discount_price: Optional[Decimal] = Field(None, ge=0)
    metal_type: str = Field(default="Gold", max_length=80)
    purity: str = Field(default="18K", max_length=40)
    weight: Optional[Decimal] = Field(None, ge=0)
    stock_quantity: int = Field(default=0, ge=0)
    is_featured: bool = False
    is_best_seller: bool = False
    is_new_arrival: bool = False
    is_active: bool = True


class ProductCreate(ProductBase):
    variants: List[ProductVariantIn] = Field(default_factory=list)
    image_urls: List[str] = Field(default_factory=list)


class ProductUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=2, max_length=200)
    slug: Optional[str] = Field(None, min_length=2, max_length=220)
    description: Optional[str] = Field(None, min_length=5)
    short_description: Optional[str] = Field(None, max_length=500)
    sku: Optional[str] = Field(None, min_length=2, max_length=80)
    category_id: Optional[int] = None
    price: Optional[Decimal] = Field(None, ge=0)
    discount_price: Optional[Decimal] = Field(None, ge=0)
    metal_type: Optional[str] = Field(None, max_length=80)
    purity: Optional[str] = Field(None, max_length=40)
    weight: Optional[Decimal] = Field(None, ge=0)
    stock_quantity: Optional[int] = Field(None, ge=0)
    is_featured: Optional[bool] = None
    is_best_seller: Optional[bool] = None
    is_new_arrival: Optional[bool] = None
    is_active: Optional[bool] = None
    variants: Optional[List[ProductVariantIn]] = None
    image_urls: Optional[List[str]] = None


class ProductOut(ProductBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    category_name: Optional[str] = None
    category_slug: Optional[str] = None
    images: List[ProductImageOut] = Field(default_factory=list)
    variants: List[ProductVariantOut] = Field(default_factory=list)
    created_at: datetime
    updated_at: datetime


class StockAdjustmentRequest(BaseModel):
    quantity_delta: int
    movement_type: str = Field(default="MANUAL_ADJUSTMENT", max_length=60)
    reference: Optional[str] = Field(None, max_length=160)

    @field_validator("quantity_delta")
    @classmethod
    def check_non_zero(cls, value: int) -> int:
        if value == 0:
            raise ValueError("quantity_delta cannot be zero.")
        return value


class InventoryMovementOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    product_id: int
    product_name: Optional[str] = None
    product_sku: Optional[str] = None
    quantity: int
    movement_type: str
    reference: Optional[str]
    created_at: datetime
