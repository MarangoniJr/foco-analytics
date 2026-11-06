from functools import lru_cache

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    app_name: str = "FOCO Analytics API"
    environment: str = "development"

    # Postgres (Supabase usado apenas como storage)
    database_url: str = Field(..., alias="DATABASE_URL")

    # JWT
    jwt_secret_key: str = Field(..., alias="JWT_SECRET_KEY")
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = 15
    refresh_token_expire_days: int = 7

    # Cookies
    cookie_secure: bool = False
    cookie_domain: str | None = None

    # CORS
    frontend_origin: str = "http://localhost:5173"

    # Login lockout
    max_failed_login_attempts: int = 5
    lockout_minutes: int = 15

    # Bootstrap do primeiro superadmin (usado por app/seed.py)
    superadmin_email: str | None = Field(default=None, alias="SUPERADMIN_EMAIL")
    superadmin_password: str | None = Field(default=None, alias="SUPERADMIN_PASSWORD")
    superadmin_full_name: str = "Administrador"

    # Chave de criptografia pra secrets guardados no banco (ex.: Client Secret do Power BI).
    # Gerar uma vez com: python -c "from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())"
    encryption_key: str = Field(..., alias="ENCRYPTION_KEY")


@lru_cache
def get_settings() -> Settings:
    return Settings()  # type: ignore[call-arg]


settings = get_settings()
