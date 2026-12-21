from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.newsletter import NewsletterSubscriber
from app.schemas.enquiry import NewsletterSubscribeRequest, NewsletterSubscriberOut
from app.utils.rate_limit import public_form_rate_limiter

router = APIRouter(prefix="/newsletter", tags=["Newsletter"])


@router.post(
    "/subscribe",
    response_model=NewsletterSubscriberOut,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(public_form_rate_limiter)],
    summary="Subscribe email to newsletter",
)
def subscribe_newsletter(payload: NewsletterSubscribeRequest, db: Session = Depends(get_db)):
    normalized = str(payload.email).strip().lower()
    existing = (
        db.query(NewsletterSubscriber)
        .filter(NewsletterSubscriber.email == normalized)
        .first()
    )
    if existing:
        if not existing.is_active:
            existing.is_active = True
            db.commit()
            db.refresh(existing)
            return existing
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This email is already subscribed to our dispatch.",
        )

    sub = NewsletterSubscriber(email=normalized, is_active=True)
    db.add(sub)
    db.commit()
    db.refresh(sub)
    return sub
