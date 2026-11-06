from datetime import datetime, timezone

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.crypto import encrypt
from app.db.models.powerbi_connector import PowerBiConnector
from app.schemas.powerbi import PowerBiConnectorUpsert


async def get_connector(db: AsyncSession) -> PowerBiConnector | None:
    result = await db.execute(select(PowerBiConnector).limit(1))
    return result.scalars().first()


async def upsert_connector(db: AsyncSession, data: PowerBiConnectorUpsert) -> PowerBiConnector:
    connector = await get_connector(db)
    if connector is None:
        if not data.client_secret:
            raise ValueError("Client Secret e obrigatorio ao configurar o conector pela primeira vez")
        connector = PowerBiConnector(
            name=data.name,
            client_id=data.client_id,
            tenant_id=data.tenant_id,
            client_secret_encrypted=encrypt(data.client_secret),
        )
        db.add(connector)
    else:
        connector.name = data.name
        connector.client_id = data.client_id
        connector.tenant_id = data.tenant_id
        if data.client_secret:
            connector.client_secret_encrypted = encrypt(data.client_secret)
        # credenciais mudaram -> status de conexao anterior nao vale mais ate testar de novo
        connector.is_connected = False

    await db.commit()
    await db.refresh(connector)
    return connector


async def mark_tested(db: AsyncSession, connector: PowerBiConnector, success: bool) -> PowerBiConnector:
    connector.is_connected = success
    connector.last_tested_at = datetime.now(timezone.utc)
    await db.commit()
    await db.refresh(connector)
    return connector
