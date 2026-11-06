from sqlalchemy import String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base, TimestampMixin, UUIDMixin
from app.db.models.associations import company_menus


class Menu(UUIDMixin, TimestampMixin, Base):
    """Catalogo fixo de menus do sistema (seedado). Sem CRUD via API nesta fase."""

    __tablename__ = "menus"

    key: Mapped[str] = mapped_column(String(100), unique=True, index=True, nullable=False)
    label: Mapped[str] = mapped_column(String(150), nullable=False)
    description: Mapped[str | None] = mapped_column(String(500), nullable=True)

    companies: Mapped[list["Company"]] = relationship(  # noqa: F821
        "Company", secondary=company_menus, back_populates="menus"
    )
