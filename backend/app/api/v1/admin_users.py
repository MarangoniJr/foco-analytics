import uuid

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.deps import get_current_user, require_permission
from app.crud import companies as companies_crud
from app.crud import users as users_crud
from app.db.models.user import User
from app.db.session import get_db
from app.schemas.user import (
    PasswordResetResult,
    UserCreate,
    UserCreateResult,
    UserOut,
    UserRolesUpdate,
    UserUpdate,
)

router = APIRouter(prefix="/admin/users", tags=["admin:users"])


async def _get_user_or_404(db: AsyncSession, user_id: uuid.UUID):
    user = await users_crud.get_user_by_id(db, user_id)
    if user is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Usuario nao encontrado")
    return user


async def _ensure_company_exists(db: AsyncSession, company_id: uuid.UUID | None) -> None:
    if company_id is None:
        return
    company = await companies_crud.get_company_by_id(db, company_id)
    if company is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Empresa nao encontrada")


@router.get("", response_model=list[UserOut], dependencies=[Depends(require_permission("users.view"))])
async def list_users(db: AsyncSession = Depends(get_db)) -> list[UserOut]:
    users = await users_crud.list_users(db)
    return [UserOut.model_validate(u) for u in users]


@router.post(
    "",
    response_model=UserCreateResult,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_permission("users.create"))],
)
async def create_user(data: UserCreate, db: AsyncSession = Depends(get_db)) -> UserCreateResult:
    existing = await users_crud.get_user_by_email(db, data.email)
    if existing is not None:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Ja existe um usuario com este email")
    await _ensure_company_exists(db, data.company_id)

    user, generated_password = await users_crud.create_user(db, data)
    return UserCreateResult(user=UserOut.model_validate(user), temporary_password=generated_password)


@router.get(
    "/{user_id}", response_model=UserOut, dependencies=[Depends(require_permission("users.view"))]
)
async def get_user(user_id: uuid.UUID, db: AsyncSession = Depends(get_db)) -> UserOut:
    user = await _get_user_or_404(db, user_id)
    return UserOut.model_validate(user)


@router.patch(
    "/{user_id}", response_model=UserOut, dependencies=[Depends(require_permission("users.edit"))]
)
async def update_user(
    user_id: uuid.UUID, data: UserUpdate, db: AsyncSession = Depends(get_db)
) -> UserOut:
    user = await _get_user_or_404(db, user_id)

    if data.email is not None and data.email != user.email:
        existing = await users_crud.get_user_by_email(db, data.email)
        if existing is not None:
            raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Ja existe um usuario com este email")

    if "company_id" in data.model_fields_set:
        await _ensure_company_exists(db, data.company_id)

    user = await users_crud.update_user(db, user, data)
    return UserOut.model_validate(user)


@router.post(
    "/{user_id}/roles", response_model=UserOut, dependencies=[Depends(require_permission("users.edit"))]
)
async def set_user_roles(
    user_id: uuid.UUID, data: UserRolesUpdate, db: AsyncSession = Depends(get_db)
) -> UserOut:
    user = await _get_user_or_404(db, user_id)
    user = await users_crud.set_user_roles(db, user, data.role_ids)
    return UserOut.model_validate(user)


@router.post(
    "/{user_id}/reset-password",
    response_model=PasswordResetResult,
    dependencies=[Depends(require_permission("users.edit"))],
)
async def reset_password(user_id: uuid.UUID, db: AsyncSession = Depends(get_db)) -> PasswordResetResult:
    user = await _get_user_or_404(db, user_id)
    temp_password = await users_crud.reset_password(db, user)
    return PasswordResetResult(temporary_password=temp_password)


@router.delete(
    "/{user_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    dependencies=[Depends(require_permission("users.delete"))],
)
async def delete_user(
    user_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> None:
    user = await _get_user_or_404(db, user_id)

    if user.id == current_user.id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, detail="Voce nao pode excluir a propria conta"
        )

    if user.is_superadmin and await users_crud.count_superadmins(db) <= 1:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Nao e possivel excluir o unico superadmin da plataforma",
        )

    await users_crud.delete_user(db, user)
