from abc import ABC, abstractmethod
from pathlib import Path
from uuid import uuid4
from fastapi import HTTPException, UploadFile, status

from app.core.config import get_settings

ALLOWED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}
ALLOWED_MIME_TYPES = {"image/jpeg", "image/png", "image/webp"}


class StorageBackend(ABC):
    @abstractmethod
    async def save_image(self, file: UploadFile, subfolder: str = "products") -> str:
        """Persist an uploaded image and return its accessible URL/path."""


class LocalStorageBackend(StorageBackend):
    def __init__(self, upload_dir: str, max_upload_size: int) -> None:
        self.upload_root = Path(upload_dir)
        self.max_upload_size = max_upload_size

    async def save_image(self, file: UploadFile, subfolder: str = "products") -> str:
        ext = Path(file.filename or "").suffix.lower()
        if ext not in ALLOWED_EXTENSIONS:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Unsupported file extension. Allowed: JPG, JPEG, PNG, WEBP.",
            )

        if (file.content_type or "").lower() not in ALLOWED_MIME_TYPES:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid MIME type. Only image/jpeg, image/png, and image/webp are accepted.",
            )

        content = await file.read()
        if len(content) == 0:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Uploaded image file is empty.",
            )
        if len(content) > self.max_upload_size:
            raise HTTPException(
                status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
                detail=f"File size exceeds limit of {self.max_upload_size // (1024 * 1024)} MB.",
            )

        target_dir = self.upload_root / subfolder
        target_dir.mkdir(parents=True, exist_ok=True)
        unique_name = f"{uuid4().hex}{ext}"
        target_path = target_dir / unique_name
        target_path.write_bytes(content)

        return f"/uploads/{subfolder}/{unique_name}"


def get_storage_backend() -> StorageBackend:
    settings = get_settings()
    return LocalStorageBackend(
        upload_dir=settings.UPLOAD_DIR,
        max_upload_size=settings.MAX_UPLOAD_SIZE,
    )
