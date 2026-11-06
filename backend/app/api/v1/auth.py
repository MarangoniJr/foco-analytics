from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.cookies import clear_auth_cookies, set_auth_cookies
from app.core.deps import REFRESH_COOKIE_NAME, get_current_user
from app.core.security import create_access_token, verify_password
from app.crud import sessions as sessions_crud
from app.crud import users as users_crud
from app.db.models.user import User
from app.db.session import get_db
from app.schemas.auth import LoginRequest, LoginResponse
from app.schemas.user import UserOut

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/login", response_model=LoginResponse)
async def login(
    payload: LoginRequest,
    request: Request,
    response: Response,
    db: AsyncSession = Depends(get_db),
) -> LoginResponse:
    user = await users_crud.get_user_by_email(db, payload.email)

    generic_error = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED, detail="Email ou senha invalidos"
    )

    if user is None:
        raise generic_error

    if users_crud.is_locked(user):
        raise HTTPException(
            status_code=status.HTTP_423_LOCKED,
            detail="Conta temporariamente bloqueada por excesso de tentativas. Tente novamente mais tarde.",
        )

    if not user.is_active:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Usuario inativo")

    if users_crud.is_company_inactive(user):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Empresa inativa")

    if not verify_password(payload.password, user.hashed_password):
        await users_crud.register_failed_login(db, user)
        raise generic_error

    await users_crud.register_successful_login(db, user)

    access_token = create_access_token(user.id)
    refresh_token = await sessions_crud.create_session(
        db,
        user_id=user.id,
        user_agent=request.headers.get("user-agent"),
        ip_address=request.client.host if request.client else None,
    )
    set_auth_cookies(response, access_token, refresh_token)

    return LoginResponse(user=UserOut.model_validate(user))


@router.post("/refresh", response_model=LoginResponse)
async def refresh(
    request: Request,
    response: Response,
    db: AsyncSession = Depends(get_db),
) -> LoginResponse:
    raw_token = request.cookies.get(REFRESH_COOKIE_NAME)
    if not raw_token:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Sessao nao encontrada")

    session = await sessions_crud.get_valid_session_by_token(db, raw_token)
    if session is None:
        clear_auth_cookies(response)
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Sessao invalida ou expirada")

    user = await users_crud.get_user_by_id(db, session.user_id)
    if user is None or not user.is_active or users_crud.is_company_inactive(user):
        clear_auth_cookies(response)
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Usuario invalido ou inativo")

    access_token = create_access_token(user.id)
    new_refresh_token = await sessions_crud.rotate_session(
        db,
        session,
        user_agent=request.headers.get("user-agent"),
        ip_address=request.client.host if request.client else None,
    )
    set_auth_cookies(response, access_token, new_refresh_token)

    return LoginResponse(user=UserOut.model_validate(user))


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
async def logout(
    request: Request,
    response: Response,
    db: AsyncSession = Depends(get_db),
) -> None:
    raw_token = request.cookies.get(REFRESH_COOKIE_NAME)
    if raw_token:
        await sessions_crud.revoke_by_raw_token(db, raw_token)
    clear_auth_cookies(response)


@router.get("/me", response_model=UserOut)
async def me(current_user: User = Depends(get_current_user)) -> UserOut:
    return UserOut.model_validate(current_user)
