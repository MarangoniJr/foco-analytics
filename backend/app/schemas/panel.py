import uuid

from pydantic import BaseModel, Field

from app.schemas.common import CompanySummary, ORMBase


class PanelBase(BaseModel):
    name: str = Field(min_length=2, max_length=255)
    description: str | None = Field(default=None, max_length=500)
    workspace_id: str | None = Field(default=None, max_length=100)
    report_id: str | None = Field(default=None, max_length=100)
    public_embed_url: str | None = Field(
        default=None, max_length=1000, description="Link ou HTML do 'Publicar na Web' do Power BI"
    )


class PanelCreate(PanelBase):
    pass


class PanelUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=255)
    description: str | None = Field(default=None, max_length=500)
    is_active: bool | None = None
    workspace_id: str | None = Field(default=None, max_length=100)
    report_id: str | None = Field(default=None, max_length=100)
    public_embed_url: str | None = Field(default=None, max_length=1000)


class PanelOut(ORMBase):
    id: uuid.UUID
    name: str
    description: str | None = None
    is_active: bool
    workspace_id: str | None = None
    report_id: str | None = None
    public_embed_url: str | None = None
    companies: list[CompanySummary] = Field(default_factory=list)

    @classmethod
    def from_panel(cls, panel: "Panel") -> "PanelOut":  # noqa: F821
        return cls(
            id=panel.id,
            name=panel.name,
            description=panel.description,
            is_active=panel.is_active,
            workspace_id=panel.workspace_id,
            report_id=panel.report_id,
            public_embed_url=panel.public_embed_url,
            companies=[CompanySummary.model_validate(c) for c in panel.companies],
        )


class PanelCompaniesUpdate(BaseModel):
    company_ids: list[uuid.UUID]


class PanelSummary(ORMBase):
    """Versao exposta pro usuario final (via /me/dashboard) — sem workspace_id/report_id/link
    publico (esses so saem via /me/panels/{id}/embed, para o usuario certo)."""

    id: uuid.UUID
    name: str
    description: str | None = None
    is_active: bool
    has_embed: bool

    @classmethod
    def from_panel(cls, panel: "Panel") -> "PanelSummary":  # noqa: F821
        return cls(
            id=panel.id,
            name=panel.name,
            description=panel.description,
            is_active=panel.is_active,
            has_embed=bool(panel.public_embed_url) or bool(panel.workspace_id and panel.report_id),
        )
