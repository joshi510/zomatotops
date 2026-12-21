from io import BytesIO
from fastapi import UploadFile
import pytest
from starlette.datastructures import Headers

from app.core.config import normalize_postgres_url
from app.core.security import create_access_token, decode_token, hash_password, verify_password
from app.utils.file_upload import LocalStorageBackend


def test_normalize_postgres_url_for_render():
    assert normalize_postgres_url("postgres://u:p@host:5432/db") == "postgresql+psycopg://u:p@host:5432/db"
    assert normalize_postgres_url("postgresql://u:p@host:5432/db") == "postgresql+psycopg://u:p@host:5432/db"
    assert normalize_postgres_url("postgresql+psycopg://u:p@host:5432/db") == "postgresql+psycopg://u:p@host:5432/db"


def test_argon2_password_hash_and_verify():
    hashed = hash_password("SecureJewels#2026")
    assert hashed != "SecureJewels#2026"
    assert verify_password("SecureJewels#2026", hashed) is True
    assert verify_password("WrongPassword", hashed) is False


def test_jwt_access_token_roundtrip():
    token = create_access_token(subject="42", role="ADMIN")
    decoded = decode_token(token)
    assert decoded["sub"] == "42"
    assert decoded["role"] == "ADMIN"
    assert decoded["type"] == "access"


@pytest.mark.anyio
async def test_local_storage_rejects_invalid_extension(tmp_path):
    storage = LocalStorageBackend(upload_dir=str(tmp_path), max_upload_size=1024 * 1024)
    fake_file = UploadFile(
        file=BytesIO(b"not an image"),
        filename="malicious.exe",
        headers=Headers({"content-type": "application/octet-stream"}),
    )
    with pytest.raises(Exception) as exc_info:
        await storage.save_image(fake_file)
    assert "Unsupported file extension" in str(exc_info.value.detail)
