import uuid

from app.schemas.common import ORMBase


class MenuOut(ORMBase):
    id: uuid.UUID
    key: str
    label: str
    description: str | None = None
