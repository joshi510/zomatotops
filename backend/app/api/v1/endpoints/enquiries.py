from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.enquiry import Enquiry
from app.schemas.enquiry import EnquiryCreate, EnquiryOut
from app.utils.rate_limit import public_form_rate_limiter

router = APIRouter(prefix="/enquiries", tags=["Contact Enquiries"])


@router.post(
    "",
    response_model=EnquiryOut,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(public_form_rate_limiter)],
    summary="Submit contact enquiry",
)
def submit_enquiry(payload: EnquiryCreate, db: Session = Depends(get_db)):
    enquiry = Enquiry(
        full_name=payload.full_name.strip(),
        email=str(payload.email).strip().lower(),
        phone=payload.phone.strip(),
        subject=payload.subject.strip(),
        message=payload.message.strip(),
        status="New",
    )
    db.add(enquiry)
    db.commit()
    db.refresh(enquiry)
    return enquiry
