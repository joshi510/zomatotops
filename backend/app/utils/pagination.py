from math import ceil
from typing import Generic, List, TypeVar
from pydantic import BaseModel

T = TypeVar("T")


class PaginatedResult(BaseModel, Generic[T]):
    items: List[T]
    total: int
    page: int
    page_size: int
    total_pages: int


def paginate_query(query, page: int = 1, page_size: int = 12):
    safe_page = max(1, page)
    safe_size = max(1, min(page_size, 100))
    total = query.count()
    total_pages = max(1, ceil(total / safe_size))
    offset = (safe_page - 1) * safe_size
    items = query.offset(offset).limit(safe_size).all()
    return {
        "items": items,
        "total": total,
        "page": safe_page,
        "page_size": safe_size,
        "total_pages": total_pages,
    }
