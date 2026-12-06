from dataclasses import dataclass

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.batch import Batch
from app.models.enums import StatusBatch, StatusLangganan, StatusProses
from app.models.file_jawaban import FileJawaban
from app.models.pengguna import Pengguna
from app.services.langganan import BATAS_PER_JENIS_AKUN, jenis_akun_efektif


@dataclass(frozen=True)
class Ringkasan:
    total_batch: int
    peserta_didik_dikoreksi: int
    sisa_slot_batch_aktif: int | None
    sisa_slot_jawaban: int | None


async def ambil_ringkasan(db: AsyncSession, pengguna: Pengguna) -> Ringkasan:
    total_batch = await db.scalar(
        select(func.count()).select_from(Batch).where(Batch.id_pengguna == pengguna.id_pengguna)
    )
    peserta_didik_dikoreksi = await db.scalar(
        select(func.count())
        .select_from(FileJawaban)
        .join(Batch, FileJawaban.id_batch == Batch.id_batch)
        .where(
            Batch.id_pengguna == pengguna.id_pengguna,
            FileJawaban.status_proses == StatusProses.SELESAI,
        )
    )

    jenis = jenis_akun_efektif(pengguna)
    batas = BATAS_PER_JENIS_AKUN[jenis]
    if jenis == StatusLangganan.PRO:
        return Ringkasan(
            total_batch=total_batch,
            peserta_didik_dikoreksi=peserta_didik_dikoreksi,
            sisa_slot_batch_aktif=None,
            sisa_slot_jawaban=None,
        )

    jumlah_aktif = await db.scalar(
        select(func.count())
        .select_from(Batch)
        .where(Batch.id_pengguna == pengguna.id_pengguna, Batch.status == StatusBatch.AKTIF)
    )
    sisa_slot_batch_aktif = max(0, batas.maks_batch_aktif - jumlah_aktif)

    jumlah_jawaban_per_batch_aktif = (
        await db.execute(
            select(Batch.id_batch, func.count(FileJawaban.id_file))
            .select_from(Batch)
            .join(FileJawaban, FileJawaban.id_batch == Batch.id_batch, isouter=True)
            .where(Batch.id_pengguna == pengguna.id_pengguna, Batch.status == StatusBatch.AKTIF)
            .group_by(Batch.id_batch)
        )
    ).all()

    if not jumlah_jawaban_per_batch_aktif:
        sisa_slot_jawaban = batas.maks_jawaban_per_batch
    else:
        sisa_slot_jawaban = sum(
            max(0, batas.maks_jawaban_per_batch - jumlah_jawaban)
            for _, jumlah_jawaban in jumlah_jawaban_per_batch_aktif
        )

    return Ringkasan(
        total_batch=total_batch,
        peserta_didik_dikoreksi=peserta_didik_dikoreksi,
        sisa_slot_batch_aktif=sisa_slot_batch_aktif,
        sisa_slot_jawaban=sisa_slot_jawaban,
    )
