from decimal import Decimal
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session, joinedload

from app.core.database import get_db
from app.models.category import Category
from app.models.product import Product
from app.schemas.product import ProductOut
from app.services.product_service import list_public_products, serialize_product
from app.utils.pagination import PaginatedResult

router = APIRouter(prefix="/products", tags=["Products"])


@router.get("", response_model=PaginatedResult[ProductOut], summary="List active products")
def get_products(
    q: Optional[str] = Query(None, description="Search query"),
    category: Optional[str] = Query(None, description="Category slug or ID"),
    min_price: Optional[Decimal] = Query(None, ge=0),
    max_price: Optional[Decimal] = Query(None, ge=0),
    featured: Optional[bool] = Query(None),
    best_seller: Optional[bool] = Query(None),
    new_arrival: Optional[bool] = Query(None),
    in_stock_only: bool = Query(False),
    sort: str = Query("featured", pattern="^(featured|price_asc|price_desc|newest)$"),
    page: int = Query(1, ge=1),
    page_size: int = Query(12, ge=1, le=100),
    db: Session = Depends(get_db),
):
    return list_public_products(
        db,
        q=q,
        category=category,
        min_price=min_price,
        max_price=max_price,
        featured=featured,
        best_seller=best_seller,
        new_arrival=new_arrival,
        in_stock_only=in_stock_only,
        sort=sort,
        page=page,
        page_size=page_size,
    )


@router.get("/slug/{slug}", response_model=ProductOut, summary="Get active product by slug")
def get_product_by_slug(slug: str, db: Session = Depends(get_db)):
    product = (
        db.query(Product)
        .options(joinedload(Product.category), joinedload(Product.images), joinedload(Product.variants))
        .join(Category, Product.category_id == Category.id)
        .filter(Product.slug == slug, Product.is_active.is_(True), Category.is_active.is_(True))
        .first()
    )
    if not product:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found.")
    return serialize_product(product)


@router.get("/{product_id}", response_model=ProductOut, summary="Get active product by ID")
def get_product_by_id(product_id: int, db: Session = Depends(get_db)):
    product = (
        db.query(Product)
        .options(joinedload(Product.category), joinedload(Product.images), joinedload(Product.variants))
        .join(Category, Product.category_id == Category.id)
        .filter(Product.id == product_id, Product.is_active.is_(True), Category.is_active.is_(True))
        .first()
    )
    if not product:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found.")
    return serialize_product(product)
