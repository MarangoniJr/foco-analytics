from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.models.menu import Menu


async def list_menus(db: AsyncSession) -> list[Menu]:
    result = await db.execute(select(Menu).order_by(Menu.label))
    return list(result.scalars().all())
