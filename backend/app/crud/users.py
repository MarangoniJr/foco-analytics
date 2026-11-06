import uuid
from datetime import datetime, timedelta, timezone

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.security import generate_temp_password, hash_password
from app.db.models.role import Role
from app.db.models.user import User
from app.schemas.user import UserCreate, UserUpdate


async def get_user_by_email(db: AsyncSession, email: str) -> User | None:
    result = await db.execute(select(User).where(User.email == email))
    return result.scalar_one_or_none()


async def get_user_by_id(db: AsyncSession, user_id: uuid.UUID) -> User | None:
    result = await db.execute(select(User).where(User.id == user_id))
    return result.scalar_one_or_none()


async def list_users(db: AsyncSession) -> list[User]:
    result = await db.execute(select(User).order_by(User.created_at.desc()))
    return list(result.scalars().all())


async def _fetch_roles(db: AsyncSession, role_ids: list[uuid.UUID]) -> list[Role]:
    if not role_ids:
        return []
    result = await db.execute(select(Role).where(Role.id.in_(role_ids)))
    return list(result.scalars().all())


async def create_user(db: AsyncSession, data: UserCreate) -> tuple[User, str | None]:
    generated_password = None
    plain_password = data.password
    if plain_password is None:
        plain_password = generate_temp_password()
        generated_password = plain_password

    user = User(
        email=data.email,
        full_name=data.full_name,
        hashed_password=hash_password(plain_password),
        must_change_password=True,
        company_id=data.company_id,
    )
    user.roles = await _fetch_roles(db, data.role_ids)

    db.add(user)
    await db.commit()
    await db.refresh(user)
    return user, generated_password


async def update_user(db: AsyncSession, user: User, data: UserUpdate) -> User:
    fields_set = data.model_fields_set
    if data.full_name is not None:
        user.full_name = data.full_name
    if data.email is not None:
        user.email = data.email
    if data.is_active is not None:
        user.is_active = data.is_active
    if "company_id" in fields_set:
        user.company_id = data.company_id
    await db.commit()
    await db.refresh(user)
    return user


async def set_user_roles(db: AsyncSession, user: User, role_ids: list[uuid.UUID]) -> User:
    user.roles = await _fetch_roles(db, role_ids)
    await db.commit()
    await db.refresh(user)
    return user


async def reset_password(db: AsyncSession, user: User) -> str:
    temp_password = generate_temp_password()
    user.hashed_password = hash_password(temp_password)
    user.must_change_password = True
    user.failed_login_attempts = 0
    user.locked_until = None
    await db.commit()
    return temp_password


async def register_failed_login(db: AsyncSession, user: User) -> None:
    user.failed_login_attempts += 1
    if user.failed_login_attempts >= settings.max_failed_login_attempts:
        user.locked_until = datetime.now(timezone.utc) + timedelta(minutes=settings.lockout_minutes)
    await db.commit()


async def register_successful_login(db: AsyncSession, user: User) -> None:
    user.failed_login_attempts = 0
    user.locked_until = None
    user.last_login_at = datetime.now(timezone.utc)
    await db.commit()


def is_locked(user: User) -> bool:
    if user.locked_until is None:
        return False
    locked_until = user.locked_until
    if locked_until.tzinfo is None:
        locked_until = locked_until.replace(tzinfo=timezone.utc)
    return locked_until > datetime.now(timezone.utc)


def is_company_inactive(user: User) -> bool:
    return user.company_id is not None and user.company is not None and not user.company.is_active


async def delete_user(db: AsyncSession, user: User) -> None:
    await db.delete(user)
    await db.commit()


async def count_superadmins(db: AsyncSession) -> int:
    result = await db.execute(select(func.count()).select_from(User).where(User.is_superadmin.is_(True)))
    return int(result.scalar_one())
