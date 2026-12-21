from datetime import datetime
from typing import Optional
from pydantic import BaseModel, ConfigDict, Field


class ReviewCreate(BaseModel):
    customer_name: str = Field(..., min_length=2, max_length=140)
    rating: int = Field(..., ge=1, le=5)
    comment: str = Field(..., min_length=5, max_length=1500)


class ReviewApproveUpdate(BaseModel):
    is_approved: bool


class ReviewOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    product_id: int
    user_id: Optional[int]
    customer_name: str
    rating: int
    comment: str
    is_approved: bool
    created_at: datetime
