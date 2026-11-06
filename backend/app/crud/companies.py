import uuid

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.models.company import Company
from app.db.models.menu import Menu
from app.db.models.panel import Panel
from app.schemas.company import CompanyCreate, CompanyUpdate


async def list_companies(db: AsyncSession) -> list[Company]:
    result = await db.execute(select(Company).order_by(Company.name))
    return list(result.scalars().all())


async def get_company_by_id(db: AsyncSession, company_id: uuid.UUID) -> Company | None:
    result = await db.execute(select(Company).where(Company.id == company_id))
    return result.scalar_one_or_none()


async def create_company(db: AsyncSession, data: CompanyCreate) -> Company:
    company = Company(name=data.name, document=data.document)
    db.add(company)
    await db.commit()
    await db.refresh(company)
    return company


async def update_company(db: AsyncSession, company: Company, data: CompanyUpdate) -> Company:
    if data.name is not None:
        company.name = data.name
    if data.document is not None:
        company.document = data.document
    if data.is_active is not None:
        company.is_active = data.is_active
    await db.commit()
    await db.refresh(company)
    return company


async def delete_company(db: AsyncSession, company: Company) -> None:
    await db.delete(company)
    await db.commit()


async def set_company_panels(db: AsyncSession, company: Company, panel_ids: list[uuid.UUID]) -> Company:
    if not panel_ids:
        company.panels = []
    else:
        result = await db.execute(select(Panel).where(Panel.id.in_(panel_ids)))
        company.panels = list(result.scalars().all())
    await db.commit()
    await db.refresh(company)
    return company


async def set_company_menus(db: AsyncSession, company: Company, menu_ids: list[uuid.UUID]) -> Company:
    if not menu_ids:
        company.menus = []
    else:
        result = await db.execute(select(Menu).where(Menu.id.in_(menu_ids)))
        company.menus = list(result.scalars().all())
    await db.commit()
    await db.refresh(company)
    return company
