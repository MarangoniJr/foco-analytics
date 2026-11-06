import uuid
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field

from app.schemas.common import ORMBase


class PowerBiConnectorOut(ORMBase):
    id: uuid.UUID
    name: str
    client_id: str
    tenant_id: str
    has_secret: bool
    is_connected: bool
    last_tested_at: datetime | None = None


class PowerBiConnectorUpsert(BaseModel):
    name: str = Field(min_length=2, max_length=150)
    client_id: str = Field(min_length=1, max_length=255)
    tenant_id: str = Field(min_length=1, max_length=255)
    client_secret: str | None = Field(
        default=None, description="Deixe em branco para manter o secret atual"
    )


class PowerBiTestResult(BaseModel):
    success: bool
    message: str


class EmbedConfig(BaseModel):
    embed_type: Literal["public", "service_principal"]
    embed_url: str
    access_token: str | None = None
    expiration: str | None = None
