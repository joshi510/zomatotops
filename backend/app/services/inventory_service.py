from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.inventory import Inventory
from app.models.product import Product
from app.schemas.product import StockAdjustmentRequest


def adjust_product_stock(
    db: Session, product_id: int, payload: StockAdjustmentRequest
) -> Product:
    product = (
        db.query(Product)
        .filter(Product.id == product_id)
        .with_for_update()
        .first()
    )
    if not product:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found.")

    next_stock = product.stock_quantity + payload.quantity_delta
    if next_stock < 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot reduce stock below 0 (current stock: {product.stock_quantity}).",
        )

    product.stock_quantity = next_stock
    db.add(
        Inventory(
            product_id=product.id,
            quantity=payload.quantity_delta,
            movement_type=payload.movement_type,
            reference=payload.reference or "Admin stock adjustment",
        )
    )
    db.commit()
    db.refresh(product)
    return product
