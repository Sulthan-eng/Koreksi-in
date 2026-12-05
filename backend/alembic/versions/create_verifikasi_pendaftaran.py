"""create Verifikasi_Pendaftaran table

Revision ID: d2e4f6a8b0c1
Revises: c5d7e9f1a2b4
Create Date: 2026-12-05 00:00:00.000000

"""

from collections.abc import Sequence

import sqlalchemy as sa

from alembic import op

# revision identifiers, used by Alembic.
revision: str = "d2e4f6a8b0c1"
down_revision: str | None = "c5d7e9f1a2b4"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "Verifikasi_Pendaftaran",
        sa.Column("email", sa.String(length=255), nullable=False),
        sa.Column("nama", sa.String(length=100), nullable=False),
        sa.Column("password_hash", sa.String(length=255), nullable=False),
        sa.Column("kode_hash", sa.String(length=64), nullable=True),
        sa.Column("kode_dibuat_pada", sa.DateTime(timezone=True), nullable=False),
        sa.Column("percobaan_salah", sa.Integer(), server_default="0", nullable=False),
        sa.Column("jumlah_permintaan", sa.Integer(), server_default="0", nullable=False),
        sa.Column("jendela_mulai", sa.DateTime(timezone=True), nullable=False),
        sa.PrimaryKeyConstraint("email"),
    )


def downgrade() -> None:
    op.drop_table("Verifikasi_Pendaftaran")
