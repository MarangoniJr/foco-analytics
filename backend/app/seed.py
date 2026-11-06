"""Seed idempotente: permissions padrao, menus padrao, role 'admin' com todas as
permissions, e bootstrap do primeiro usuario superadmin a partir de
SUPERADMIN_EMAIL/SUPERADMIN_PASSWORD.

Uso: python -m app.seed
"""

import asyncio

from sqlalchemy import select

from app.core.config import settings
from app.core.security import hash_password
from app.db.models.menu import Menu
from app.db.models.permission import Permission
from app.db.models.role import Role
from app.db.models.user import User
from app.db.session import AsyncSessionLocal

RESOURCES = [
    ("users", "usuarios"),
    ("roles", "papeis"),
    ("companies", "empresas"),
    ("panels", "paineis"),
]
ACTIONS = [
    ("view", "Visualizar"),
    ("create", "Criar"),
    ("edit", "Editar"),
    ("delete", "Excluir"),
]

DEFAULT_PERMISSIONS = [
    (f"{resource}.{action}", f"{action_label} {resource_label}")
    for resource, resource_label in RESOURCES
    for action, action_label in ACTIONS
]

# Permissions de fases anteriores que nao existem mais, removidas se encontradas.
DEPRECATED_PERMISSIONS = [
    "groups.manage",
    "users.manage",
    "roles.manage",
    "companies.manage",
    "panels.manage",
]

DEFAULT_MENUS = [
    ("dashboards", "Dashboards", "Paineis liberados para a empresa"),
]

# Menus de fases anteriores que nao existem mais, removidos se encontrados.
DEPRECATED_MENU_KEYS = ["relatorios", "configuracoes"]


async def seed() -> None:
    async with AsyncSessionLocal() as db:
        existing_codes = {
            p.code for p in (await db.execute(select(Permission))).scalars().all()
        }

        for code, description in DEFAULT_PERMISSIONS:
            if code not in existing_codes:
                db.add(Permission(code=code, description=description))

        for code in DEPRECATED_PERMISSIONS:
            result = await db.execute(select(Permission).where(Permission.code == code))
            stale = result.scalar_one_or_none()
            if stale is not None:
                await db.delete(stale)

        await db.commit()

        existing_menu_keys = {m.key for m in (await db.execute(select(Menu))).scalars().all()}
        for key, label, description in DEFAULT_MENUS:
            if key not in existing_menu_keys:
                db.add(Menu(key=key, label=label, description=description))

        for key in DEPRECATED_MENU_KEYS:
            result = await db.execute(select(Menu).where(Menu.key == key))
            stale_menu = result.scalar_one_or_none()
            if stale_menu is not None:
                await db.delete(stale_menu)

        await db.commit()

        all_permissions = list((await db.execute(select(Permission))).scalars().all())

        result = await db.execute(select(Role).where(Role.name == "admin"))
        admin_role = result.scalar_one_or_none()
        if admin_role is None:
            admin_role = Role(name="admin", description="Administrador da plataforma FOCO Analytics")
            db.add(admin_role)
        admin_role.permissions = all_permissions
        await db.commit()

        if settings.superadmin_email and settings.superadmin_password:
            result = await db.execute(select(User).where(User.email == settings.superadmin_email))
            superadmin = result.scalar_one_or_none()
            if superadmin is None:
                superadmin = User(
                    email=settings.superadmin_email,
                    full_name=settings.superadmin_full_name,
                    hashed_password=hash_password(settings.superadmin_password),
                    is_superadmin=True,
                    must_change_password=True,
                )
                superadmin.roles = [admin_role]
                db.add(superadmin)
                await db.commit()
                print(f"Superadmin criado: {settings.superadmin_email}")
            else:
                print(f"Superadmin ja existe: {settings.superadmin_email}")
        else:
            print("SUPERADMIN_EMAIL/SUPERADMIN_PASSWORD nao definidos — pulei o bootstrap do superadmin.")

        print("Seed concluido.")


if __name__ == "__main__":
    asyncio.run(seed())
