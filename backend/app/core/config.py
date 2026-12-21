from functools import lru_cache
from typing import List
from pydantic_settings import BaseSettings, SettingsConfigDict


def normalize_postgres_url(url: str) -> str:
    """Ensure Render/Heroku style postgres:// or postgresql:// URLs use psycopg driver."""
    if url.startswith("postgres://"):
        return "postgresql+psycopg://" + url[len("postgres://") :]
    if url.startswith("postgresql://"):
        return "postgresql+psycopg://" + url[len("postgresql://") :]
    return url


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    PROJECT_NAME: str = "Aurelia Maison Jewellery & Lifestyle API"
    API_V1_PREFIX: str = "/api/v1"

    DATABASE_URL: str = "postgresql+psycopg://postgres:postgres@localhost:5432/jewellery_shop_db"
    TEST_DATABASE_URL: str = "postgresql+psycopg://postgres:postgres@localhost:5432/jewellery_shop_test_db"

    SECRET_KEY: str = "dev-insecure-override-in-env"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7

    FRONTEND_URL: str = "http://localhost:5173"
    BACKEND_URL: str = "http://127.0.0.1:8000"

    STORAGE_BACKEND: str = "local"
    UPLOAD_DIR: str = "uploads"
    MAX_UPLOAD_SIZE: int = 5 * 1024 * 1024

    @property
    def sqlalchemy_database_url(self) -> str:
        return normalize_postgres_url(self.DATABASE_URL)

    @property
    def sqlalchemy_test_database_url(self) -> str:
        return normalize_postgres_url(self.TEST_DATABASE_URL)

    @property
    def cors_origins(self) -> List[str]:
        origins: List[str] = []
        for raw in self.FRONTEND_URL.split(","):
            item = raw.strip().rstrip("/")
            if not item:
                continue
            if not item.startswith("http://") and not item.startswith("https://"):
                item = f"https://{item}"
            origins.append(item)
        if "http://localhost:5173" not in origins:
            origins.append("http://localhost:5173")
        if "http://127.0.0.1:5173" not in origins:
            origins.append("http://127.0.0.1:5173")
        return origins


@lru_cache
def get_settings() -> Settings:
    return Settings()
