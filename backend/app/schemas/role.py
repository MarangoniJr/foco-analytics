import uuid

from pydantic import BaseModel, Field

from app.schemas.common import ORMBase


class PermissionOut(ORMBase):
    id: uuid.UUID
    code: str
    description: str | None = None


class RoleBase(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    description: str | None = Field(default=None, max_length=500)


class RoleCreate(RoleBase):
    permission_ids: list[uuid.UUID] = Field(default_factory=list)


class RoleUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=100)
    description: str | None = Field(default=None, max_length=500)


class RoleOut(ORMBase):
    id: uuid.UUID
    name: str
    description: str | None = None
    permissions: list[PermissionOut] = Field(default_factory=list)


class RolePermissionsUpdate(BaseModel):
    permission_ids: list[uuid.UUID]
