import uuid

from fastapi import Depends, HTTPException, Request, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.security import decode_token
from app.db.models.user import User
from app.db.session import get_db

ACCESS_COOKIE_NAME = "foco_access_token"
REFRESH_COOKIE_NAME = "foco_refresh_token"


async def get_current_user(
    request: Request,
    db: AsyncSession = Depends(get_db),
) -> User:
    token = request.cookies.get(ACCESS_COOKIE_NAME)
    if not token:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Nao autenticado")

    try:
        payload = decode_token(token)
    except Exception:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Token invalido ou expirado")

    if payload.get("type") != "access":
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Token invalido")

    user_id = uuid.UUID(payload["sub"])
    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()

    if user is None or not user.is_active:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Usuario invalido ou inativo")

    return user


def _user_permission_codes(current_user: User) -> set[str]:
    return {permission.code for role in current_user.roles for permission in role.permissions}


def require_permission(code: str):
    async def dependency(current_user: User = Depends(get_current_user)) -> User:
        if current_user.is_superadmin:
            return current_user

        if code not in _user_permission_codes(current_user):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Voce nao tem permissao para executar esta acao",
            )
        return current_user

    return dependency


async def require_superadmin(current_user: User = Depends(get_current_user)) -> User:
    if not current_user.is_superadmin:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Apenas superadmin pode executar esta acao",
        )
    return current_user


def require_any_permission(*codes: str):
    async def dependency(current_user: User = Depends(get_current_user)) -> User:
        if current_user.is_superadmin:
            return current_user

        if _user_permission_codes(current_user).isdisjoint(codes):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Voce nao tem permissao para executar esta acao",
            )
        return current_user

    return dependency
