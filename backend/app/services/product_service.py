from decimal import Decimal
from typing import Optional
from fastapi import HTTPException, status
from sqlalchemy import asc, desc, or_
from sqlalchemy.orm import Session, joinedload

from app.models.category import Category
from app.models.inventory import Inventory
from app.models.product import Product
from app.models.product_image import ProductImage
from app.models.product_variant import ProductVariant
from app.schemas.product import ProductCreate, ProductUpdate
from app.utils.pagination import paginate_query


def serialize_product(product: Product) -> dict:
    return {
        "id": product.id,
        "name": product.name,
        "slug": product.slug,
        "description": product.description,
        "short_description": product.short_description,
        "sku": product.sku,
        "category_id": product.category_id,
        "category_name": product.category.name if product.category else None,
        "category_slug": product.category.slug if product.category else None,
        "price": product.price,
        "discount_price": product.discount_price,
        "metal_type": product.metal_type,
        "purity": product.purity,
        "weight": product.weight,
        "stock_quantity": product.stock_quantity,
        "is_featured": product.is_featured,
        "is_best_seller": product.is_best_seller,
        "is_new_arrival": product.is_new_arrival,
        "is_active": product.is_active,
        "images": product.images,
        "variants": product.variants,
        "created_at": product.created_at,
        "updated_at": product.updated_at,
    }


def list_public_products(
    db: Session,
    *,
    q: Optional[str] = None,
    category: Optional[str] = None,
    min_price: Optional[Decimal] = None,
    max_price: Optional[Decimal] = None,
    featured: Optional[bool] = None,
    best_seller: Optional[bool] = None,
    new_arrival: Optional[bool] = None,
    in_stock_only: bool = False,
    sort: str = "featured",
    page: int = 1,
    page_size: int = 12,
) -> dict:
    query = (
        db.query(Product)
        .options(joinedload(Product.category), joinedload(Product.images), joinedload(Product.variants))
        .join(Category, Product.category_id == Category.id)
        .filter(Product.is_active.is_(True), Category.is_active.is_(True))
    )

    if q and q.strip():
        pattern = f"%{q.strip()}%"
        query = query.filter(
            or_(
                Product.name.ilike(pattern),
                Product.short_description.ilike(pattern),
                Product.description.ilike(pattern),
                Product.sku.ilike(pattern),
                Product.metal_type.ilike(pattern),
            )
        )

    if category:
        if category.isdigit():
            query = query.filter(Product.category_id == int(category))
        else:
            query = query.filter(Category.slug == category)

    if min_price is not None:
        query = query.filter(Product.price >= min_price)
    if max_price is not None:
        query = query.filter(Product.price <= max_price)
    if featured is not None:
        query = query.filter(Product.is_featured.is_(featured))
    if best_seller is not None:
        query = query.filter(Product.is_best_seller.is_(best_seller))
    if new_arrival is not None:
        query = query.filter(Product.is_new_arrival.is_(new_arrival))
    if in_stock_only:
        query = query.filter(Product.stock_quantity > 0)

    if sort == "price_asc":
        query = query.order_by(asc(Product.price))
    elif sort == "price_desc":
        query = query.order_by(desc(Product.price))
    elif sort == "newest":
        query = query.order_by(desc(Product.created_at))
    else:
        query = query.order_by(desc(Product.is_featured), desc(Product.created_at))

    paged = paginate_query(query, page=page, page_size=page_size)
    paged["items"] = [serialize_product(p) for p in paged["items"]]
    return paged


def create_product(db: Session, payload: ProductCreate) -> Product:
    category = db.get(Category, payload.category_id)
    if not category:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Category not found.")

    if db.query(Product).filter(or_(Product.slug == payload.slug, Product.sku == payload.sku)).first():
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A product with this slug or SKU already exists.",
        )

    data = payload.model_dump(exclude={"variants", "image_urls"})
    product = Product(**data)
    db.add(product)
    db.flush()

    for idx, url in enumerate(payload.image_urls):
        db.add(
            ProductImage(
                product_id=product.id,
                image_url=url,
                is_primary=(idx == 0),
                display_order=idx,
            )
        )

    for v in payload.variants:
        db.add(ProductVariant(product_id=product.id, **v.model_dump()))

    if product.stock_quantity > 0:
        db.add(
            Inventory(
                product_id=product.id,
                quantity=product.stock_quantity,
                movement_type="INITIAL_STOCK",
                reference=f"Product created ({product.sku})",
            )
        )

    db.commit()
    db.refresh(product)
    return product


def update_product(db: Session, product_id: int, payload: ProductUpdate) -> Product:
    product = db.get(Product, product_id)
    if not product:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found.")

    updates = payload.model_dump(exclude_unset=True, exclude={"variants", "image_urls"})
    if "category_id" in updates and not db.get(Category, updates["category_id"]):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Category not found.")

    old_stock = product.stock_quantity
    for key, val in updates.items():
        setattr(product, key, val)

    if payload.stock_quantity is not None and payload.stock_quantity != old_stock:
        delta = payload.stock_quantity - old_stock
        db.add(
            Inventory(
                product_id=product.id,
                quantity=delta,
                movement_type="MANUAL_ADJUSTMENT",
                reference="Updated via product edit",
            )
        )

    if payload.image_urls is not None:
        db.query(ProductImage).filter(ProductImage.product_id == product.id).delete()
        for idx, url in enumerate(payload.image_urls):
            db.add(
                ProductImage(
                    product_id=product.id,
                    image_url=url,
                    is_primary=(idx == 0),
                    display_order=idx,
                )
            )

    if payload.variants is not None:
        db.query(ProductVariant).filter(ProductVariant.product_id == product.id).delete()
        for v in payload.variants:
            db.add(ProductVariant(product_id=product.id, **v.model_dump()))

    db.commit()
    db.refresh(product)
    return product
