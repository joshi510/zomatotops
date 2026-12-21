from decimal import Decimal
from typing import Optional
from uuid import uuid4
from fastapi import HTTPException, status
from sqlalchemy.orm import Session, joinedload

from app.models.inventory import Inventory
from app.models.order import Order
from app.models.order_item import OrderItem
from app.models.product import Product
from app.schemas.order import OrderCreate, OrderStatusUpdate

FREE_SHIPPING_THRESHOLD = Decimal("7500.00")
STANDARD_SHIPPING_CHARGE = Decimal("199.00")


def _generate_order_number() -> str:
    return f"AUR-{uuid4().hex[:8].upper()}"


def create_order(db: Session, payload: OrderCreate, user_id: Optional[int] = None) -> Order:
    requested_ids = [item.product_id for item in payload.items]
    products = (
        db.query(Product)
        .filter(Product.id.in_(requested_ids))
        .with_for_update()
        .all()
    )
    product_map = {p.id: p for p in products}

    subtotal = Decimal("0.00")
    prepared_items: list[tuple[Product, int, Decimal, Decimal]] = []

    for item in payload.items:
        product = product_map.get(item.product_id)
        if not product or not product.is_active:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Product ID {item.product_id} is unavailable.",
            )
        if product.stock_quantity < item.quantity:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Insufficient stock for '{product.name}' (available: {product.stock_quantity}).",
            )

        unit_price = (
            product.discount_price
            if product.discount_price is not None and product.discount_price < product.price
            else product.price
        )
        line_total = unit_price * item.quantity
        subtotal += line_total
        prepared_items.append((product, item.quantity, unit_price, line_total))

    discount = Decimal("0.00")
    shipping_charge = (
        Decimal("0.00") if subtotal >= FREE_SHIPPING_THRESHOLD else STANDARD_SHIPPING_CHARGE
    )
    total_amount = subtotal - discount + shipping_charge

    order = Order(
        order_number=_generate_order_number(),
        user_id=user_id,
        customer_name=payload.customer_name,
        email=str(payload.email),
        phone=payload.phone,
        shipping_address=payload.shipping_address,
        city=payload.city,
        state=payload.state,
        postal_code=payload.postal_code,
        subtotal=subtotal,
        discount=discount,
        shipping_charge=shipping_charge,
        total_amount=total_amount,
        payment_method=payload.payment_method,
        payment_status="Pending",
        order_status="Pending",
        notes=payload.notes,
    )
    db.add(order)
    db.flush()

    for product, qty, unit_price, line_total in prepared_items:
        product.stock_quantity -= qty
        db.add(
            OrderItem(
                order_id=order.id,
                product_id=product.id,
                product_name=product.name,
                product_sku=product.sku,
                quantity=qty,
                unit_price=unit_price,
                total_price=line_total,
            )
        )
        db.add(
            Inventory(
                product_id=product.id,
                quantity=-qty,
                movement_type="ORDER_DEDUCTION",
                reference=order.order_number,
            )
        )

    db.commit()
    return (
        db.query(Order)
        .options(joinedload(Order.items))
        .filter(Order.id == order.id)
        .one()
    )


def update_order_status(
    db: Session, order_id: int, payload: OrderStatusUpdate
) -> Order:
    order = (
        db.query(Order)
        .options(joinedload(Order.items))
        .filter(Order.id == order_id)
        .with_for_update()
        .first()
    )
    if not order:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Order not found.")

    previous_status = order.order_status

    if payload.order_status is not None:
        if previous_status == "Cancelled" and payload.order_status != "Cancelled":
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Cancelled orders cannot be reopened directly.",
            )

        if payload.order_status == "Cancelled" and previous_status != "Cancelled":
            product_ids = [item.product_id for item in order.items]
            products = (
                db.query(Product)
                .filter(Product.id.in_(product_ids))
                .with_for_update()
                .all()
            )
            prod_map = {p.id: p for p in products}
            for item in order.items:
                prod = prod_map.get(item.product_id)
                if prod:
                    prod.stock_quantity += item.quantity
                    db.add(
                        Inventory(
                            product_id=prod.id,
                            quantity=item.quantity,
                            movement_type="ORDER_CANCELLED_RESTORE",
                            reference=order.order_number,
                        )
                    )

        order.order_status = payload.order_status

    if payload.payment_status is not None:
        order.payment_status = payload.payment_status

    db.commit()
    db.refresh(order)
    return order
