import uuid

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.deps import require_permission
from app.crud import panels as panels_crud
from app.db.session import get_db
from app.schemas.panel import PanelCompaniesUpdate, PanelCreate, PanelOut, PanelUpdate

router = APIRouter(prefix="/admin/panels", tags=["admin:panels"])


async def _get_panel_or_404(db: AsyncSession, panel_id: uuid.UUID):
    panel = await panels_crud.get_panel_by_id(db, panel_id)
    if panel is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Painel nao encontrado")
    return panel


@router.get("", response_model=list[PanelOut], dependencies=[Depends(require_permission("panels.view"))])
async def list_panels(db: AsyncSession = Depends(get_db)) -> list[PanelOut]:
    panels = await panels_crud.list_panels(db)
    return [PanelOut.from_panel(p) for p in panels]


@router.post(
    "",
    response_model=PanelOut,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_permission("panels.create"))],
)
async def create_panel(data: PanelCreate, db: AsyncSession = Depends(get_db)) -> PanelOut:
    panel = await panels_crud.create_panel(db, data)
    return PanelOut.from_panel(panel)


@router.patch(
    "/{panel_id}", response_model=PanelOut, dependencies=[Depends(require_permission("panels.edit"))]
)
async def update_panel(
    panel_id: uuid.UUID, data: PanelUpdate, db: AsyncSession = Depends(get_db)
) -> PanelOut:
    panel = await _get_panel_or_404(db, panel_id)
    panel = await panels_crud.update_panel(db, panel, data)
    return PanelOut.from_panel(panel)


@router.delete(
    "/{panel_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    dependencies=[Depends(require_permission("panels.delete"))],
)
async def delete_panel(panel_id: uuid.UUID, db: AsyncSession = Depends(get_db)) -> None:
    panel = await _get_panel_or_404(db, panel_id)
    await panels_crud.delete_panel(db, panel)


@router.post(
    "/{panel_id}/companies",
    response_model=PanelOut,
    dependencies=[Depends(require_permission("panels.edit"))],
)
async def set_panel_companies(
    panel_id: uuid.UUID, data: PanelCompaniesUpdate, db: AsyncSession = Depends(get_db)
) -> PanelOut:
    panel = await _get_panel_or_404(db, panel_id)
    panel = await panels_crud.set_panel_companies(db, panel, data.company_ids)
    return PanelOut.from_panel(panel)
