import re
import uuid
from datetime import datetime

from pydantic import BaseModel, EmailStr, Field, field_validator

from app.schemas.common import ORMBase
from app.schemas.company import CompanySummary
from app.schemas.role import RoleOut

_PASSWORD_RE = re.compile(r"^(?=.*[A-Za-z])(?=.*\d).{8,}$")


def validate_password_strength(password: str) -> str:
    if not _PASSWORD_RE.match(password):
        raise ValueError("A senha deve ter ao menos 8 caracteres, incluindo letras e numeros")
    return password


class UserCreate(BaseModel):
    email: EmailStr
    full_name: str = Field(min_length=2, max_length=255)
    password: str | None = Field(
        default=None, description="Se omitido, o sistema gera uma senha temporaria"
    )
    company_id: uuid.UUID | None = None
    role_ids: list[uuid.UUID] = Field(default_factory=list)

    @field_validator("password")
    @classmethod
    def _check_password(cls, v: str | None) -> str | None:
        if v is None:
            return v
        return validate_password_strength(v)


class UserUpdate(BaseModel):
    full_name: str | None = Field(default=None, min_length=2, max_length=255)
    email: EmailStr | None = None
    is_active: bool | None = None
    company_id: uuid.UUID | None = Field(
        default=None, description="Enviar explicitamente null para remover a empresa do usuario"
    )


class UserRolesUpdate(BaseModel):
    role_ids: list[uuid.UUID]


class UserOut(ORMBase):
    id: uuid.UUID
    email: str
    full_name: str
    is_active: bool
    is_superadmin: bool
    must_change_password: bool
    last_login_at: datetime | None = None
    created_at: datetime
    roles: list[RoleOut] = Field(default_factory=list)
    company: CompanySummary | None = None


class UserCreateResult(BaseModel):
    user: UserOut
    temporary_password: str | None = None


class PasswordResetResult(BaseModel):
    temporary_password: str
