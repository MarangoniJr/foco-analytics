import re
import uuid

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.models.company import Company
from app.db.models.panel import Panel
from app.schemas.panel import PanelCreate, PanelUpdate

_IFRAME_SRC_RE = re.compile(r'<iframe[^>]*\bsrc=["\']([^"\']+)["\']', re.IGNORECASE)


def _normalize_embed_url(value: str | None) -> str | None:
    """Aceita tanto o link quanto o codigo HTML completo que o Power BI da em
    'Publicar na Web' — se vier um <iframe ...>, extrai o src; senao usa o valor como esta."""
    if not value:
        return value
    value = value.strip()
    match = _IFRAME_SRC_RE.search(value)
    return match.group(1) if match else value


async def list_panels(db: AsyncSession) -> list[Panel]:
    result = await db.execute(select(Panel).order_by(Panel.name))
    return list(result.scalars().all())


async def get_panel_by_id(db: AsyncSession, panel_id: uuid.UUID) -> Panel | None:
    result = await db.execute(select(Panel).where(Panel.id == panel_id))
    return result.scalar_one_or_none()


async def create_panel(db: AsyncSession, data: PanelCreate) -> Panel:
    panel = Panel(
        name=data.name,
        description=data.description,
        workspace_id=data.workspace_id,
        report_id=data.report_id,
        public_embed_url=_normalize_embed_url(data.public_embed_url),
    )
    db.add(panel)
    await db.commit()
    await db.refresh(panel)
    return panel


async def update_panel(db: AsyncSession, panel: Panel, data: PanelUpdate) -> Panel:
    fields_set = data.model_fields_set
    if data.name is not None:
        panel.name = data.name
    if data.description is not None:
        panel.description = data.description
    if data.is_active is not None:
        panel.is_active = data.is_active
    if "workspace_id" in fields_set:
        panel.workspace_id = data.workspace_id
    if "report_id" in fields_set:
        panel.report_id = data.report_id
    if "public_embed_url" in fields_set:
        panel.public_embed_url = _normalize_embed_url(data.public_embed_url)
    await db.commit()
    await db.refresh(panel)
    return panel


async def delete_panel(db: AsyncSession, panel: Panel) -> None:
    await db.delete(panel)
    await db.commit()


async def set_panel_companies(db: AsyncSession, panel: Panel, company_ids: list[uuid.UUID]) -> Panel:
    if not company_ids:
        panel.companies = []
    else:
        result = await db.execute(select(Company).where(Company.id.in_(company_ids)))
        panel.companies = list(result.scalars().all())
    await db.commit()
    await db.refresh(panel)
    return panel
