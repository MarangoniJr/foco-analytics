import uuid

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.crypto import decrypt
from app.core.deps import get_current_user
from app.core.powerbi import PowerBiAuthError, get_embed_config
from app.crud import menus as menus_crud
from app.crud import panels as panels_crud
from app.crud import powerbi_connector as connector_crud
from app.db.models.panel import Panel
from app.db.models.user import User
from app.db.session import get_db
from app.schemas.menu import MenuOut
from app.schemas.powerbi import EmbedConfig

router = APIRouter(prefix="/me", tags=["me"])


class DashboardPanel(BaseModel):
    id: uuid.UUID
    name: str
    description: str | None = None
    has_embed: bool
    company_names: list[str] = Field(default_factory=list)

    @classmethod
    def from_panel(cls, panel: Panel, *, show_companies: bool) -> "DashboardPanel":
        return cls(
            id=panel.id,
            name=panel.name,
            description=panel.description,
            has_embed=bool(panel.public_embed_url) or bool(panel.workspace_id and panel.report_id),
            company_names=[c.name for c in panel.companies] if show_companies else [],
        )


class MyDashboard(BaseModel):
    menus: list[MenuOut] = Field(default_factory=list)
    panels: list[DashboardPanel] = Field(default_factory=list)


@router.get("/dashboard", response_model=MyDashboard)
async def my_dashboard(
    current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)
) -> MyDashboard:
    if current_user.is_superadmin:
        all_panels = await panels_crud.list_panels(db)
        all_menus = await menus_crud.list_menus(db)
        return MyDashboard(
            menus=[MenuOut.model_validate(m) for m in all_menus],
            panels=[DashboardPanel.from_panel(p, show_companies=True) for p in all_panels],
        )

    if current_user.company is None:
        return MyDashboard()

    return MyDashboard(
        menus=[MenuOut.model_validate(m) for m in current_user.company.menus],
        panels=[DashboardPanel.from_panel(p, show_companies=False) for p in current_user.company.panels],
    )


async def _get_panel_for_user(db: AsyncSession, current_user: User, panel_id: uuid.UUID) -> Panel:
    if current_user.is_superadmin:
        panel = await panels_crud.get_panel_by_id(db, panel_id)
        if panel is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Painel nao encontrado")
        return panel

    if current_user.company is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Painel nao encontrado")

    panel = next((p for p in current_user.company.panels if p.id == panel_id), None)
    if panel is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Painel nao encontrado")
    return panel


@router.get("/panels/{panel_id}/embed", response_model=EmbedConfig)
async def get_panel_embed(
    panel_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> EmbedConfig:
    panel = await _get_panel_for_user(db, current_user, panel_id)

    # Link de "Publicar na Web" tem prioridade: nao precisa do Service Principal nem de
    # workspace/report do Fabric, e funciona imediatamente assim que cadastrado.
    if panel.public_embed_url:
        return EmbedConfig(embed_type="public", embed_url=panel.public_embed_url)

    if not panel.workspace_id or not panel.report_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Este painel ainda nao tem um relatorio do Power BI configurado",
        )

    connector = await connector_crud.get_connector(db)
    if connector is None:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="A conexao com o Power BI ainda nao foi configurada pelo administrador",
        )

    client_secret = decrypt(connector.client_secret_encrypted)
    try:
        embed = await get_embed_config(
            connector.client_id,
            connector.tenant_id,
            client_secret,
            panel.workspace_id,
            panel.report_id,
        )
    except PowerBiAuthError as exc:
        raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail=str(exc))

    return EmbedConfig(
        embed_type="service_principal",
        embed_url=embed.embed_url,
        access_token=embed.access_token,
        expiration=embed.expiration,
    )
