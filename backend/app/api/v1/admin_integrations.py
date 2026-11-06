from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.crypto import decrypt
from app.core.deps import require_superadmin
from app.core.powerbi import test_connection
from app.crud import powerbi_connector as connector_crud
from app.db.session import get_db
from app.schemas.powerbi import PowerBiConnectorOut, PowerBiConnectorUpsert, PowerBiTestResult

router = APIRouter(
    prefix="/admin/integrations",
    tags=["admin:integrations"],
    dependencies=[Depends(require_superadmin)],
)


def _to_out(connector) -> PowerBiConnectorOut:
    return PowerBiConnectorOut(
        id=connector.id,
        name=connector.name,
        client_id=connector.client_id,
        tenant_id=connector.tenant_id,
        has_secret=bool(connector.client_secret_encrypted),
        is_connected=connector.is_connected,
        last_tested_at=connector.last_tested_at,
    )


@router.get("/powerbi", response_model=PowerBiConnectorOut | None)
async def get_powerbi_connector(db: AsyncSession = Depends(get_db)) -> PowerBiConnectorOut | None:
    connector = await connector_crud.get_connector(db)
    return _to_out(connector) if connector else None


@router.put("/powerbi", response_model=PowerBiConnectorOut)
async def upsert_powerbi_connector(
    data: PowerBiConnectorUpsert, db: AsyncSession = Depends(get_db)
) -> PowerBiConnectorOut:
    try:
        connector = await connector_crud.upsert_connector(db, data)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc))
    return _to_out(connector)


@router.post("/powerbi/test", response_model=PowerBiTestResult)
async def test_powerbi_connection(db: AsyncSession = Depends(get_db)) -> PowerBiTestResult:
    connector = await connector_crud.get_connector(db)
    if connector is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Conector do Power BI ainda nao configurado"
        )

    client_secret = decrypt(connector.client_secret_encrypted)
    success, message = await test_connection(connector.client_id, connector.tenant_id, client_secret)
    await connector_crud.mark_tested(db, connector, success)
    return PowerBiTestResult(success=success, message=message)
