import uuid
from datetime import datetime, timezone

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.security import generate_refresh_token, hash_refresh_token
from app.db.models.refresh_token import RefreshToken


async def create_session(
    db: AsyncSession, user_id: uuid.UUID, user_agent: str | None, ip_address: str | None
) -> str:
    raw_token, token_hash, expires_at = generate_refresh_token()
    session = RefreshToken(
        user_id=user_id,
        token_hash=token_hash,
        user_agent=user_agent,
        ip_address=ip_address,
        expires_at=expires_at,
    )
    db.add(session)
    await db.commit()
    return raw_token


async def get_valid_session_by_token(db: AsyncSession, raw_token: str) -> RefreshToken | None:
    token_hash = hash_refresh_token(raw_token)
    result = await db.execute(select(RefreshToken).where(RefreshToken.token_hash == token_hash))
    session = result.scalar_one_or_none()
    if session is None:
        return None
    if session.revoked_at is not None:
        return None
    expires_at = session.expires_at
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)
    if expires_at <= datetime.now(timezone.utc):
        return None
    return session


async def rotate_session(
    db: AsyncSession, session: RefreshToken, user_agent: str | None, ip_address: str | None
) -> str:
    """Reaproveita a mesma linha de sessao (1 commit) em vez de revogar + criar (2 commits)."""
    raw_token, token_hash, expires_at = generate_refresh_token()
    session.token_hash = token_hash
    session.expires_at = expires_at
    session.user_agent = user_agent
    session.ip_address = ip_address
    await db.commit()
    return raw_token


async def revoke_session(db: AsyncSession, session: RefreshToken) -> None:
    session.revoked_at = datetime.now(timezone.utc)
    await db.commit()


async def revoke_by_raw_token(db: AsyncSession, raw_token: str) -> None:
    session = await get_valid_session_by_token(db, raw_token)
    if session is not None:
        await revoke_session(db, session)
