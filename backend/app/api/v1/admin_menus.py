from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.deps import require_any_permission
from app.crud import menus as menus_crud
from app.db.session import get_db
from app.schemas.menu import MenuOut

router = APIRouter(
    prefix="/admin/menus",
    tags=["admin:menus"],
    dependencies=[
        Depends(require_any_permission("companies.view", "companies.create", "companies.edit"))
    ],
)


@router.get("", response_model=list[MenuOut])
async def list_menus(db: AsyncSession = Depends(get_db)) -> list[MenuOut]:
    menus = await menus_crud.list_menus(db)
    return [MenuOut.model_validate(m) for m in menus]
