from fastapi import APIRouter

from app.api.v1 import (
    admin_companies,
    admin_integrations,
    admin_menus,
    admin_panels,
    admin_roles,
    admin_users,
    auth,
    me,
)

api_router = APIRouter()
api_router.include_router(auth.router)
api_router.include_router(me.router)
api_router.include_router(admin_users.router)
api_router.include_router(admin_roles.router)
api_router.include_router(admin_companies.router)
api_router.include_router(admin_panels.router)
api_router.include_router(admin_menus.router)
api_router.include_router(admin_integrations.router)
