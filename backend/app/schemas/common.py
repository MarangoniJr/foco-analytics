import uuid

from pydantic import BaseModel, ConfigDict


class ORMBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)


class IDName(ORMBase):
    id: uuid.UUID
    name: str


class CompanySummary(ORMBase):
    """Definido aqui (nao em schemas/company.py) para evitar import circular com
    schemas/panel.py, que tambem precisa desse formato leve de empresa."""

    id: uuid.UUID
    name: str
    is_active: bool
