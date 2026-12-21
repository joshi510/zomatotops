from datetime import datetime
from typing import Literal
from pydantic import BaseModel, ConfigDict, EmailStr, Field

EnquiryStatusLiteral = Literal["New", "In Progress", "Resolved"]


class EnquiryCreate(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=140)
    email: EmailStr
    phone: str = Field(..., min_length=7, max_length=30)
    subject: str = Field(..., min_length=2, max_length=200)
    message: str = Field(..., min_length=10, max_length=2000)


class EnquiryStatusUpdate(BaseModel):
    status: EnquiryStatusLiteral


class EnquiryOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    full_name: str
    email: EmailStr
    phone: str
    subject: str
    message: str
    status: str
    created_at: datetime


class NewsletterSubscribeRequest(BaseModel):
    email: EmailStr


class NewsletterSubscriberOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    email: EmailStr
    is_active: bool
    subscribed_at: datetime
