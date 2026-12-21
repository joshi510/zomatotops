from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.category import Category
from app.models.product import Product
from app.schemas.category import CategoryOut
from app.services.product_service import list_public_products

router = APIRouter(prefix="/categories", tags=["Categories"])


@router.get("", response_model=List[CategoryOut], summary="List all active categories")
def list_categories(db: Session = Depends(get_db)):
    rows = (
        db.query(Category, func.count(Product.id).label("product_count"))
        .outerjoin(
            Product,
            (Product.category_id == Category.id) & (Product.is_active.is_(True)),
        )
        .filter(Category.is_active.is_(True))
        .group_by(Category.id)
        .order_by(Category.name.asc())
        .all()
    )
    result = []
    for cat, count in rows:
        item = CategoryOut.model_validate(cat)
        item.product_count = count
        result.append(item)
    return result


@router.get("/{slug}", summary="Get active category details and its active products")
def get_category_detail(slug: str, db: Session = Depends(get_db)):
    category = (
        db.query(Category)
        .filter(Category.slug == slug, Category.is_active.is_(True))
        .first()
    )
    if not category:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Category not found.")

    products = list_public_products(db, category=category.slug, page=1, page_size=50)
    cat_out = CategoryOut.model_validate(category)
    cat_out.product_count = products["total"]
    return {"category": cat_out, "products": products["items"]}
