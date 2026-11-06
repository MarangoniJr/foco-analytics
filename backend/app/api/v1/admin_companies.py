import uuid

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.deps import require_permission
from app.crud import companies as companies_crud
from app.db.session import get_db
from app.schemas.company import (
    CompanyCreate,
    CompanyMenusUpdate,
    CompanyOut,
    CompanyPanelsUpdate,
    CompanyUpdate,
)

router = APIRouter(prefix="/admin/companies", tags=["admin:companies"])


async def _get_company_or_404(db: AsyncSession, company_id: uuid.UUID):
    company = await companies_crud.get_company_by_id(db, company_id)
    if company is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Empresa nao encontrada")
    return company


@router.get(
    "", response_model=list[CompanyOut], dependencies=[Depends(require_permission("companies.view"))]
)
async def list_companies(db: AsyncSession = Depends(get_db)) -> list[CompanyOut]:
    companies = await companies_crud.list_companies(db)
    return [CompanyOut.from_company(c) for c in companies]


@router.post(
    "",
    response_model=CompanyOut,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_permission("companies.create"))],
)
async def create_company(data: CompanyCreate, db: AsyncSession = Depends(get_db)) -> CompanyOut:
    company = await companies_crud.create_company(db, data)
    return CompanyOut.from_company(company)


@router.get(
    "/{company_id}",
    response_model=CompanyOut,
    dependencies=[Depends(require_permission("companies.view"))],
)
async def get_company(company_id: uuid.UUID, db: AsyncSession = Depends(get_db)) -> CompanyOut:
    company = await _get_company_or_404(db, company_id)
    return CompanyOut.from_company(company)


@router.patch(
    "/{company_id}",
    response_model=CompanyOut,
    dependencies=[Depends(require_permission("companies.edit"))],
)
async def update_company(
    company_id: uuid.UUID, data: CompanyUpdate, db: AsyncSession = Depends(get_db)
) -> CompanyOut:
    company = await _get_company_or_404(db, company_id)
    company = await companies_crud.update_company(db, company, data)
    return CompanyOut.from_company(company)


@router.delete(
    "/{company_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    dependencies=[Depends(require_permission("companies.delete"))],
)
async def delete_company(company_id: uuid.UUID, db: AsyncSession = Depends(get_db)) -> None:
    company = await _get_company_or_404(db, company_id)
    await companies_crud.delete_company(db, company)


@router.post(
    "/{company_id}/panels",
    response_model=CompanyOut,
    dependencies=[Depends(require_permission("companies.edit"))],
)
async def set_company_panels(
    company_id: uuid.UUID, data: CompanyPanelsUpdate, db: AsyncSession = Depends(get_db)
) -> CompanyOut:
    company = await _get_company_or_404(db, company_id)
    company = await companies_crud.set_company_panels(db, company, data.panel_ids)
    return CompanyOut.from_company(company)


@router.post(
    "/{company_id}/menus",
    response_model=CompanyOut,
    dependencies=[Depends(require_permission("companies.edit"))],
)
async def set_company_menus(
    company_id: uuid.UUID, data: CompanyMenusUpdate, db: AsyncSession = Depends(get_db)
) -> CompanyOut:
    company = await _get_company_or_404(db, company_id)
    company = await companies_crud.set_company_menus(db, company, data.menu_ids)
    return CompanyOut.from_company(company)
