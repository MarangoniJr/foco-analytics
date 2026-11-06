from sqlalchemy import Boolean, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base, TimestampMixin, UUIDMixin
from app.db.models.associations import company_panels


class Panel(UUIDMixin, TimestampMixin, Base):
    """Registro de painel/relatorio. O embed real do Power BI e uma fase futura."""

    __tablename__ = "panels"

    name: Mapped[str] = mapped_column(String(255), nullable=False)
    description: Mapped[str | None] = mapped_column(String(500), nullable=True)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    workspace_id: Mapped[str | None] = mapped_column(String(100), nullable=True)
    report_id: Mapped[str | None] = mapped_column(String(100), nullable=True)
    public_embed_url: Mapped[str | None] = mapped_column(String(1000), nullable=True)

    companies: Mapped[list["Company"]] = relationship(  # noqa: F821
        "Company", secondary=company_panels, back_populates="panels", lazy="selectin"
    )
