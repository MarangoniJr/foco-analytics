from sqlalchemy import Boolean, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base, TimestampMixin, UUIDMixin
from app.db.models.associations import company_menus, company_panels


class Company(UUIDMixin, TimestampMixin, Base):
    """Empresa cliente. Concentra quais paineis e menus seus usuarios podem acessar."""

    __tablename__ = "companies"

    name: Mapped[str] = mapped_column(String(255), unique=True, index=True, nullable=False)
    document: Mapped[str | None] = mapped_column(String(32), nullable=True)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)

    users: Mapped[list["User"]] = relationship("User", back_populates="company")  # noqa: F821
    panels: Mapped[list["Panel"]] = relationship(  # noqa: F821
        "Panel", secondary=company_panels, back_populates="companies", lazy="selectin"
    )
    menus: Mapped[list["Menu"]] = relationship(  # noqa: F821
        "Menu", secondary=company_menus, back_populates="companies", lazy="selectin"
    )
