from typing import List, Optional
from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile, status
from sqlalchemy import func, or_
from sqlalchemy.orm import Session, joinedload

from app.core.database import get_db
from app.core.dependencies import require_admin, require_admin_or_staff
from app.models.category import Category
from app.models.enquiry import Enquiry
from app.models.inventory import Inventory
from app.models.newsletter import NewsletterSubscriber
from app.models.order import Order
from app.models.product import Product
from app.models.product_image import ProductImage
from app.models.review import Review
from app.models.user import User
from app.schemas.category import CategoryCreate, CategoryOut, CategoryUpdate
from app.schemas.enquiry import EnquiryOut, EnquiryStatusUpdate, NewsletterSubscriberOut
from app.schemas.order import OrderOut, OrderStatusUpdate
from app.schemas.product import (
    InventoryMovementOut,
    ProductCreate,
    ProductOut,
    ProductUpdate,
    StockAdjustmentRequest,
)
from app.schemas.review import ReviewApproveUpdate, ReviewOut
from app.schemas.user import UserOut
from app.services import inventory_service, order_service, product_service
from app.utils.file_upload import get_storage_backend

router = APIRouter(prefix="/admin", tags=["Admin Management"])


@router.get("/dashboard", summary="Admin dashboard summary metrics")
def get_dashboard_metrics(
    _: User = Depends(require_admin_or_staff),
    db: Session = Depends(get_db),
):
    total_products = db.query(func.count(Product.id)).scalar() or 0
    total_categories = db.query(func.count(Category.id)).scalar() or 0
    total_orders = db.query(func.count(Order.id)).scalar() or 0
    total_customers = db.query(func.count(User.id)).filter(User.role == "CUSTOMER").scalar() or 0
    total_revenue = (
        db.query(func.coalesce(func.sum(Order.total_amount), 0))
        .filter(Order.order_status != "Cancelled")
        .scalar()
        or 0
    )
    pending_orders = (
        db.query(func.count(Order.id))
        .filter(Order.order_status.in_(["Pending", "Processing"]))
        .scalar()
        or 0
    )
    low_stock_products = (
        db.query(Product)
        .filter(Product.stock_quantity <= 5, Product.is_active.is_(True))
        .order_by(Product.stock_quantity.asc())
        .limit(10)
        .all()
    )
    recent_orders = (
        db.query(Order)
        .options(joinedload(Order.items))
        .order_by(Order.created_at.desc())
        .limit(6)
        .all()
    )

    return {
        "total_products": total_products,
        "total_categories": total_categories,
        "total_orders": total_orders,
        "total_customers": total_customers,
        "total_revenue": float(total_revenue),
        "pending_orders": pending_orders,
        "low_stock_products": [
            {"id": p.id, "name": p.name, "sku": p.sku, "stock_quantity": p.stock_quantity}
            for p in low_stock_products
        ],
        "recent_orders": [OrderOut.model_validate(o) for o in recent_orders],
    }


# ---------------- PRODUCTS ----------------
@router.get("/products", response_model=List[ProductOut], summary="List all products (admin)")
def admin_list_products(
    _: User = Depends(require_admin_or_staff),
    db: Session = Depends(get_db),
):
    items = (
        db.query(Product)
        .options(joinedload(Product.category), joinedload(Product.images), joinedload(Product.variants))
        .order_by(Product.created_at.desc())
        .all()
    )
    return [product_service.serialize_product(p) for p in items]


@router.post("/products", response_model=ProductOut, status_code=status.HTTP_201_CREATED)
def admin_create_product(
    payload: ProductCreate,
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    prod = product_service.create_product(db, payload)
    loaded = (
        db.query(Product)
        .options(joinedload(Product.category), joinedload(Product.images), joinedload(Product.variants))
        .filter(Product.id == prod.id)
        .one()
    )
    return product_service.serialize_product(loaded)


@router.put("/products/{product_id}", response_model=ProductOut)
def admin_update_product(
    product_id: int,
    payload: ProductUpdate,
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    prod = product_service.update_product(db, product_id, payload)
    loaded = (
        db.query(Product)
        .options(joinedload(Product.category), joinedload(Product.images), joinedload(Product.variants))
        .filter(Product.id == prod.id)
        .one()
    )
    return product_service.serialize_product(loaded)


@router.delete("/products/{product_id}", status_code=status.HTTP_204_NO_CONTENT)
def admin_delete_product(
    product_id: int,
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    prod = db.get(Product, product_id)
    if not prod:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found.")
    db.delete(prod)
    db.commit()
    return None


@router.post("/products/{product_id}/images", summary="Upload product images")
async def admin_upload_product_images(
    product_id: int,
    files: List[UploadFile] = File(...),
    set_first_primary: bool = Query(False),
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    prod = db.get(Product, product_id)
    if not prod:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found.")

    storage = get_storage_backend()
    existing_count = db.query(ProductImage).filter(ProductImage.product_id == product_id).count()
    if set_first_primary:
        db.query(ProductImage).filter(ProductImage.product_id == product_id).update({"is_primary": False})

    saved = []
    for idx, file in enumerate(files):
        url = await storage.save_image(file, subfolder="products")
        img = ProductImage(
            product_id=product_id,
            image_url=url,
            is_primary=(set_first_primary and idx == 0) or (existing_count == 0 and idx == 0),
            display_order=existing_count + idx,
        )
        db.add(img)
        saved.append(img)

    db.commit()
    for img in saved:
        db.refresh(img)
    return saved


@router.put("/products/{product_id}/images/{image_id}/primary", summary="Set primary product image")
def admin_set_primary_image(
    product_id: int,
    image_id: int,
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    img = (
        db.query(ProductImage)
        .filter(ProductImage.id == image_id, ProductImage.product_id == product_id)
        .first()
    )
    if not img:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product image not found.")
    db.query(ProductImage).filter(ProductImage.product_id == product_id).update({"is_primary": False})
    img.is_primary = True
    db.commit()
    return {"message": "Primary image updated."}


# ---------------- CATEGORIES ----------------
@router.get("/categories", response_model=List[CategoryOut])
def admin_list_categories(
    _: User = Depends(require_admin_or_staff),
    db: Session = Depends(get_db),
):
    rows = (
        db.query(Category, func.count(Product.id).label("product_count"))
        .outerjoin(Product, Product.category_id == Category.id)
        .group_by(Category.id)
        .order_by(Category.name.asc())
        .all()
    )
    out = []
    for cat, count in rows:
        item = CategoryOut.model_validate(cat)
        item.product_count = count
        out.append(item)
    return out


@router.post("/categories", response_model=CategoryOut, status_code=status.HTTP_201_CREATED)
def admin_create_category(
    payload: CategoryCreate,
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    if db.query(Category).filter(Category.slug == payload.slug).first():
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Category slug already exists.")
    cat = Category(**payload.model_dump())
    db.add(cat)
    db.commit()
    db.refresh(cat)
    return cat


@router.put("/categories/{category_id}", response_model=CategoryOut)
def admin_update_category(
    category_id: int,
    payload: CategoryUpdate,
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    cat = db.get(Category, category_id)
    if not cat:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Category not found.")
    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(cat, k, v)
    db.commit()
    db.refresh(cat)
    return cat


@router.delete("/categories/{category_id}", status_code=status.HTTP_204_NO_CONTENT)
def admin_delete_category(
    category_id: int,
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    cat = db.get(Category, category_id)
    if not cat:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Category not found.")
    if db.query(Product).filter(Product.category_id == category_id).count() > 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot delete category that still contains products. Reassign or remove products first.",
        )
    db.delete(cat)
    db.commit()
    return None


@router.post("/categories/{category_id}/image", response_model=CategoryOut)
async def admin_upload_category_image(
    category_id: int,
    file: UploadFile = File(...),
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    cat = db.get(Category, category_id)
    if not cat:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Category not found.")
    storage = get_storage_backend()
    cat.image = await storage.save_image(file, subfolder="categories")
    db.commit()
    db.refresh(cat)
    return cat


# ---------------- INVENTORY ----------------
@router.get("/inventory", summary="List stock levels and low-stock indicators")
def admin_list_inventory(
    low_stock_only: bool = Query(False),
    _: User = Depends(require_admin_or_staff),
    db: Session = Depends(get_db),
):
    query = db.query(Product).options(joinedload(Product.category))
    if low_stock_only:
        query = query.filter(Product.stock_quantity <= 5)
    products = query.order_by(Product.stock_quantity.asc()).all()
    return [
        {
            "id": p.id,
            "name": p.name,
            "sku": p.sku,
            "category_name": p.category.name if p.category else None,
            "stock_quantity": p.stock_quantity,
            "is_low_stock": p.stock_quantity <= 5,
            "is_active": p.is_active,
        }
        for p in products
    ]


@router.post("/inventory/{product_id}/adjust", response_model=ProductOut)
def admin_adjust_stock(
    product_id: int,
    payload: StockAdjustmentRequest,
    _: User = Depends(require_admin_or_staff),
    db: Session = Depends(get_db),
):
    prod = inventory_service.adjust_product_stock(db, product_id, payload)
    loaded = (
        db.query(Product)
        .options(joinedload(Product.category), joinedload(Product.images), joinedload(Product.variants))
        .filter(Product.id == prod.id)
        .one()
    )
    return product_service.serialize_product(loaded)


@router.get("/inventory/movements", response_model=List[InventoryMovementOut])
def admin_inventory_movements(
    _: User = Depends(require_admin_or_staff),
    db: Session = Depends(get_db),
):
    rows = (
        db.query(Inventory)
        .options(joinedload(Inventory.product))
        .order_by(Inventory.created_at.desc())
        .limit(100)
        .all()
    )
    return [
        InventoryMovementOut(
            id=r.id,
            product_id=r.product_id,
            product_name=r.product.name if r.product else None,
            product_sku=r.product.sku if r.product else None,
            quantity=r.quantity,
            movement_type=r.movement_type,
            reference=r.reference,
            created_at=r.created_at,
        )
        for r in rows
    ]


# ---------------- ORDERS ----------------
@router.get("/orders", response_model=List[OrderOut])
def admin_list_orders(
    q: Optional[str] = Query(None),
    order_status: Optional[str] = Query(None),
    _: User = Depends(require_admin_or_staff),
    db: Session = Depends(get_db),
):
    query = db.query(Order).options(joinedload(Order.items))
    if order_status:
        query = query.filter(Order.order_status == order_status)
    if q and q.strip():
        pattern = f"%{q.strip()}%"
        query = query.filter(
            or_(
                Order.order_number.ilike(pattern),
                Order.customer_name.ilike(pattern),
                Order.email.ilike(pattern),
            )
        )
    return query.order_by(Order.created_at.desc()).all()


@router.get("/orders/{order_id}", response_model=OrderOut)
def admin_get_order(
    order_id: int,
    _: User = Depends(require_admin_or_staff),
    db: Session = Depends(get_db),
):
    order = db.query(Order).options(joinedload(Order.items)).filter(Order.id == order_id).first()
    if not order:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Order not found.")
    return order


@router.put("/orders/{order_id}/status", response_model=OrderOut)
def admin_update_order_status(
    order_id: int,
    payload: OrderStatusUpdate,
    _: User = Depends(require_admin_or_staff),
    db: Session = Depends(get_db),
):
    return order_service.update_order_status(db, order_id, payload)


# ---------------- ENQUIRIES ----------------
@router.get("/enquiries", response_model=List[EnquiryOut])
def admin_list_enquiries(
    q: Optional[str] = Query(None),
    status_filter: Optional[str] = Query(None),
    _: User = Depends(require_admin_or_staff),
    db: Session = Depends(get_db),
):
    query = db.query(Enquiry)
    if status_filter:
        query = query.filter(Enquiry.status == status_filter)
    if q and q.strip():
        pattern = f"%{q.strip()}%"
        query = query.filter(
            or_(
                Enquiry.full_name.ilike(pattern),
                Enquiry.email.ilike(pattern),
                Enquiry.subject.ilike(pattern),
            )
        )
    return query.order_by(Enquiry.created_at.desc()).all()


@router.put("/enquiries/{enquiry_id}/status", response_model=EnquiryOut)
def admin_update_enquiry_status(
    enquiry_id: int,
    payload: EnquiryStatusUpdate,
    _: User = Depends(require_admin_or_staff),
    db: Session = Depends(get_db),
):
    enquiry = db.get(Enquiry, enquiry_id)
    if not enquiry:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Enquiry not found.")
    enquiry.status = payload.status
    db.commit()
    db.refresh(enquiry)
    return enquiry


# ---------------- NEWSLETTER ----------------
@router.get("/newsletter", response_model=List[NewsletterSubscriberOut])
def admin_list_newsletter(
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    return db.query(NewsletterSubscriber).order_by(NewsletterSubscriber.subscribed_at.desc()).all()


@router.patch("/newsletter/{subscriber_id}/toggle", response_model=NewsletterSubscriberOut)
def admin_toggle_newsletter(
    subscriber_id: int,
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    sub = db.get(NewsletterSubscriber, subscriber_id)
    if not sub:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Subscriber not found.")
    sub.is_active = not sub.is_active
    db.commit()
    db.refresh(sub)
    return sub


# ---------------- REVIEWS ----------------
@router.get("/reviews", response_model=List[ReviewOut])
def admin_list_reviews(
    _: User = Depends(require_admin_or_staff),
    db: Session = Depends(get_db),
):
    return db.query(Review).order_by(Review.created_at.desc()).all()


@router.put("/reviews/{review_id}/approval", response_model=ReviewOut)
def admin_approve_review(
    review_id: int,
    payload: ReviewApproveUpdate,
    _: User = Depends(require_admin_or_staff),
    db: Session = Depends(get_db),
):
    review = db.get(Review, review_id)
    if not review:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Review not found.")
    review.is_approved = payload.is_approved
    db.commit()
    db.refresh(review)
    return review


# ---------------- CUSTOMERS ----------------
@router.get("/customers", response_model=List[UserOut])
def admin_list_customers(
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    return db.query(User).filter(User.role == "CUSTOMER").order_by(User.created_at.desc()).all()


@router.patch("/customers/{user_id}/toggle", response_model=UserOut)
def admin_toggle_customer_status(
    user_id: int,
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    user = db.get(User, user_id)
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found.")
    user.is_active = not user.is_active
    db.commit()
    db.refresh(user)
    return user
