from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session, joinedload

from app.core.database import get_db
from app.core.dependencies import get_current_user, get_optional_user
from app.models.order import Order
from app.models.user import User
from app.schemas.order import OrderCreate, OrderOut, OrderStatusUpdate
from app.services import order_service

router = APIRouter(prefix="/orders", tags=["Orders"])


@router.post("", response_model=OrderOut, status_code=status.HTTP_201_CREATED, summary="Place an order")
def place_order(
    payload: OrderCreate,
    current_user: Optional[User] = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    return order_service.create_order(db, payload, user_id=current_user.id if current_user else None)


@router.get("/my", response_model=List[OrderOut], summary="List orders for current customer")
def list_my_orders(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return (
        db.query(Order)
        .options(joinedload(Order.items))
        .filter(Order.user_id == current_user.id)
        .order_by(Order.created_at.desc())
        .all()
    )


@router.get("/{order_number}", response_model=OrderOut, summary="Lookup order securely")
def lookup_order(
    order_number: str,
    email: Optional[str] = Query(None, description="Email verification for guest order lookup"),
    current_user: Optional[User] = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    order = (
        db.query(Order)
        .options(joinedload(Order.items))
        .filter(Order.order_number == order_number)
        .first()
    )
    if not order:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Order not found.")

    is_admin = current_user and current_user.role in {"ADMIN", "STAFF"}
    is_owner = current_user and order.user_id == current_user.id
    email_matches = email and email.strip().lower() == order.email.lower()

    if not (is_admin or is_owner or email_matches):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Provide matching order email or sign in as the order owner.",
        )
    return order


@router.post("/{order_number}/cancel", response_model=OrderOut, summary="Cancel order and restore stock")
def cancel_customer_order(
    order_number: str,
    email: Optional[str] = Query(None),
    current_user: Optional[User] = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    order = db.query(Order).filter(Order.order_number == order_number).first()
    if not order:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Order not found.")

    is_admin = current_user and current_user.role in {"ADMIN", "STAFF"}
    is_owner = current_user and order.user_id == current_user.id
    email_matches = email and email.strip().lower() == order.email.lower()
    if not (is_admin or is_owner or email_matches):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized to cancel this order.")

    if order.order_status in {"Shipped", "Delivered"}:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Shipped or delivered orders cannot be cancelled online.",
        )

    return order_service.update_order_status(
        db, order.id, OrderStatusUpdate(order_status="Cancelled")
    )
