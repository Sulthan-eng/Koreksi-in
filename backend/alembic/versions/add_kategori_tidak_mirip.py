"""add tidak_mirip to kategori enum and recompute existing categories

Revision ID: e3f5a7b9c1d2
Revises: d2e4f6a8b0c1
Create Date: 2026-12-10 00:00:00.000000

"""

from collections.abc import Sequence

from alembic import op

# revision identifiers, used by Alembic.
revision: str = "e3f5a7b9c1d2"
down_revision: str | None = "d2e4f6a8b0c1"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    # PostgreSQL melarang pemakaian nilai ENUM baru di dalam transaksi yang sama
    # dengan ALTER TYPE ... ADD VALUE, sehingga penambahan nilai dijalankan di
    # blok autocommit sebelum UPDATE dijalankan.
    with op.get_context().autocommit_block():
        op.execute("ALTER TYPE kategori ADD VALUE IF NOT EXISTS 'tidak_mirip'")

    op.execute(
        """
        UPDATE "Hasil_Koreksi"
        SET kategori = CASE
            WHEN skor_sistem >= 80 THEN 'sangat_mirip'::kategori
            WHEN skor_sistem >= 50 THEN 'cukup_mirip'::kategori
            WHEN skor_sistem >= 11 THEN 'kurang_mirip'::kategori
            ELSE 'tidak_mirip'::kategori
        END
        WHERE skor_sistem IS NOT NULL
        """
    )


def downgrade() -> None:
    op.execute(
        """
        UPDATE "Hasil_Koreksi"
        SET kategori = CASE
            WHEN skor_sistem >= 80 THEN 'sangat_mirip'::kategori
            WHEN skor_sistem >= 40 THEN 'cukup_mirip'::kategori
            ELSE 'kurang_mirip'::kategori
        END
        WHERE skor_sistem IS NOT NULL
        """
    )
    op.execute(
        """
        UPDATE "Hasil_Koreksi"
        SET kategori = 'kurang_mirip'::kategori
        WHERE kategori = 'tidak_mirip'::kategori
        """
    )
    op.execute("ALTER TYPE kategori RENAME TO kategori_lama")
    op.execute("CREATE TYPE kategori AS ENUM ('sangat_mirip', 'cukup_mirip', 'kurang_mirip')")
    op.execute(
        """
        ALTER TABLE "Hasil_Koreksi"
        ALTER COLUMN kategori TYPE kategori USING kategori::text::kategori
        """
    )
    op.execute("DROP TYPE kategori_lama")
