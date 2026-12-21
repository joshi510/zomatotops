from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import get_optional_user
from app.models.product import Product
from app.models.review import Review
from app.models.user import User
from app.schemas.review import ReviewCreate, ReviewOut

router = APIRouter(tags=["Reviews"])


@router.get(
    "/products/{product_id}/reviews",
    response_model=List[ReviewOut],
    summary="List approved reviews for a product",
)
def list_approved_reviews(product_id: int, db: Session = Depends(get_db)):
    product = db.query(Product).filter(Product.id == product_id, Product.is_active.is_(True)).first()
    if not product:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found.")

    return (
        db.query(Review)
        .filter(Review.product_id == product_id, Review.is_approved.is_(True))
        .order_by(Review.created_at.desc())
        .all()
    )


@router.post(
    "/products/{product_id}/reviews",
    response_model=ReviewOut,
    status_code=status.HTTP_201_CREATED,
    summary="Submit a product review (requires admin approval)",
)
def submit_review(
    product_id: int,
    payload: ReviewCreate,
    current_user: Optional[User] = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    product = db.query(Product).filter(Product.id == product_id, Product.is_active.is_(True)).first()
    if not product:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found.")

    review = Review(
        product_id=product_id,
        user_id=current_user.id if current_user else None,
        customer_name=payload.customer_name.strip(),
        rating=payload.rating,
        comment=payload.comment.strip(),
        is_approved=False,
    )
    db.add(review)
    db.commit()
    db.refresh(review)
    return review
