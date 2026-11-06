import uuid

from pydantic import BaseModel, Field

from app.schemas.common import ORMBase, CompanySummary
from app.schemas.menu import MenuOut
from app.schemas.panel import PanelSummary

__all__ = [
    "CompanyBase",
    "CompanyCreate",
    "CompanyUpdate",
    "CompanySummary",
    "CompanyOut",
    "CompanyPanelsUpdate",
    "CompanyMenusUpdate",
]


class CompanyBase(BaseModel):
    name: str = Field(min_length=2, max_length=255)
    document: str | None = Field(default=None, max_length=32)


class CompanyCreate(CompanyBase):
    pass


class CompanyUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=255)
    document: str | None = Field(default=None, max_length=32)
    is_active: bool | None = None


class CompanyOut(ORMBase):
    id: uuid.UUID
    name: str
    document: str | None = None
    is_active: bool
    panels: list[PanelSummary] = Field(default_factory=list)
    menus: list[MenuOut] = Field(default_factory=list)

    @classmethod
    def from_company(cls, company: "Company") -> "CompanyOut":  # noqa: F821
        return cls(
            id=company.id,
            name=company.name,
            document=company.document,
            is_active=company.is_active,
            panels=[PanelSummary.from_panel(p) for p in company.panels],
            menus=[MenuOut.model_validate(m) for m in company.menus],
        )


class CompanyPanelsUpdate(BaseModel):
    panel_ids: list[uuid.UUID]


class CompanyMenusUpdate(BaseModel):
    menu_ids: list[uuid.UUID]
