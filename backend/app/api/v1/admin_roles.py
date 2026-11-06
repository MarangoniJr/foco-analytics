import uuid

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.deps import require_any_permission, require_permission
from app.crud import roles as roles_crud
from app.db.session import get_db
from app.schemas.role import PermissionOut, RoleCreate, RoleOut, RolePermissionsUpdate, RoleUpdate

router = APIRouter(prefix="/admin/roles", tags=["admin:roles"])


async def _get_role_or_404(db: AsyncSession, role_id: uuid.UUID):
    role = await roles_crud.get_role_by_id(db, role_id)
    if role is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Papel nao encontrado")
    return role


@router.get("", response_model=list[RoleOut], dependencies=[Depends(require_permission("roles.view"))])
async def list_roles(db: AsyncSession = Depends(get_db)) -> list[RoleOut]:
    roles = await roles_crud.list_roles(db)
    return [RoleOut.model_validate(r) for r in roles]


@router.post(
    "",
    response_model=RoleOut,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_permission("roles.create"))],
)
async def create_role(data: RoleCreate, db: AsyncSession = Depends(get_db)) -> RoleOut:
    role = await roles_crud.create_role(db, data)
    return RoleOut.model_validate(role)


@router.patch(
    "/{role_id}", response_model=RoleOut, dependencies=[Depends(require_permission("roles.edit"))]
)
async def update_role(role_id: uuid.UUID, data: RoleUpdate, db: AsyncSession = Depends(get_db)) -> RoleOut:
    role = await _get_role_or_404(db, role_id)
    role = await roles_crud.update_role(db, role, data)
    return RoleOut.model_validate(role)


@router.delete(
    "/{role_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    dependencies=[Depends(require_permission("roles.delete"))],
)
async def delete_role(role_id: uuid.UUID, db: AsyncSession = Depends(get_db)) -> None:
    role = await _get_role_or_404(db, role_id)
    await roles_crud.delete_role(db, role)


@router.post(
    "/{role_id}/permissions",
    response_model=RoleOut,
    dependencies=[Depends(require_permission("roles.edit"))],
)
async def set_role_permissions(
    role_id: uuid.UUID, data: RolePermissionsUpdate, db: AsyncSession = Depends(get_db)
) -> RoleOut:
    role = await _get_role_or_404(db, role_id)
    role = await roles_crud.set_role_permissions(db, role, data.permission_ids)
    return RoleOut.model_validate(role)


@router.get(
    "/permissions/catalog",
    response_model=list[PermissionOut],
    dependencies=[Depends(require_any_permission("roles.view", "roles.create", "roles.edit"))],
)
async def permissions_catalog(db: AsyncSession = Depends(get_db)) -> list[PermissionOut]:
    permissions = await roles_crud.list_permissions(db)
    return [PermissionOut.model_validate(p) for p in permissions]
