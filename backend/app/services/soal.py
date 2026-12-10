import re
import uuid

from fastapi import UploadFile
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.errors import AppError
from app.models.batch import Batch
from app.models.enums import StatusBatch
from app.models.file_jawaban import FileJawaban
from app.models.pengguna import Pengguna
from app.models.soal import Soal
from app.services import gemini
from app.services.batch import BATCH_SUDAH_SELESAI, ambil_batch, ambil_batch_untuk_update
from app.services.file_jawaban import TIDAK_ADA_FILE, baca_dan_validasi_file
from app.services.langganan import batas_untuk_pengguna

_MAKS_PERCOBAAN_NO_SOAL = 5

# Rentang emoji sengaja sempit: hanya blok piktograf U+1F000-U+1FAFF, penanda
# presentasi emoji (FE0F), ZWJ (200D), keycap (20E3), dan titik eksplisit yang
# sering dipakai sebagai emoji teks. TIDAK memakai blok U+2600-U+27BF atau
# U+2B00-U+2BFF secara penuh karena memuat simbol sah soal biologi/kimia/fisika
# seperti ♂ ♀ ✓ ✕ ☉ ⚛ ➔.
_POLA_EMOJI = re.compile(r"[\U0001F000-\U0001FAFF\uFE0F\u200D\u20E3\u2728\u2B50\u2705\u274C\u2764]")

KUNCI_KOSONG = AppError(
    kode="KUNCI_KOSONG", pesan="Kunci jawaban tidak boleh kosong", status_code=400
)
KUNCI_MENGANDUNG_EMOJI = AppError(
    kode="KUNCI_MENGANDUNG_EMOJI",
    pesan="Kunci jawaban tidak boleh mengandung emoji.",
    status_code=400,
)
SOAL_SETELAH_JAWABAN = AppError(
    kode="SOAL_SETELAH_JAWABAN",
    pesan="Kunci jawaban tidak dapat ditambah setelah jawaban diunggah.",
    status_code=400,
)
GAGAL_TAMBAH_SOAL = AppError(
    kode="GAGAL_TAMBAH_SOAL",
    pesan="Gagal menambah kunci jawaban, silakan coba lagi.",
    status_code=500,
)
OCR_KUNCI_GAGAL = AppError(
    kode="OCR_KUNCI_GAGAL",
    pesan="Gagal membaca file, silakan coba lagi atau masukkan teks secara manual",
    status_code=500,
)


def error_batas_soal(batas: int) -> AppError:
    return AppError(
        kode="BATAS_SOAL_TERLAMPAUI",
        pesan=f"Sudah mencapai jumlah maksimal {batas} kunci jawaban per batch.",
        status_code=400,
    )


async def pastikan_bisa_tambah_soal(db: AsyncSession, batch: Batch, pengguna: Pengguna) -> None:
    """Pemeriksaan bersama sebelum menambah soal, baik lewat ketik (tambah_soal)
    maupun lewat OCR file (ocr_kunci, F-KUNCI-FILE): batch Aktif, belum ada
    jawaban, dan belum mencapai batas soal akun efektif."""
    if batch.status == StatusBatch.SELESAI:
        raise BATCH_SUDAH_SELESAI

    ada_file = await db.scalar(
        select(FileJawaban.id_file).where(FileJawaban.id_batch == batch.id_batch).limit(1)
    )
    if ada_file is not None:
        raise SOAL_SETELAH_JAWABAN

    batas_soal = batas_untuk_pengguna(pengguna).maks_soal_per_batch
    jumlah_soal = await db.scalar(
        select(func.count()).select_from(Soal).where(Soal.id_batch == batch.id_batch)
    )
    if jumlah_soal >= batas_soal:
        raise error_batas_soal(batas_soal)


async def daftar_soal(db: AsyncSession, pengguna: Pengguna, id_batch: uuid.UUID) -> list[Soal]:
    batch = await ambil_batch(db, pengguna, id_batch)
    hasil = await db.scalars(
        select(Soal).where(Soal.id_batch == batch.id_batch).order_by(Soal.no_soal)
    )
    return list(hasil)


async def tambah_soal(
    db: AsyncSession, pengguna: Pengguna, id_batch: uuid.UUID, kunci_jawaban: str
) -> Soal:
    batch = await ambil_batch_untuk_update(db, pengguna, id_batch)
    await pastikan_bisa_tambah_soal(db, batch, pengguna)

    kunci = kunci_jawaban.strip()
    if not kunci:
        raise KUNCI_KOSONG
    if _POLA_EMOJI.search(kunci):
        raise KUNCI_MENGANDUNG_EMOJI

    for _ in range(_MAKS_PERCOBAAN_NO_SOAL):
        batch = await ambil_batch_untuk_update(db, pengguna, id_batch)
        await pastikan_bisa_tambah_soal(db, batch, pengguna)

        no_soal_tertinggi = await db.scalar(
            select(func.max(Soal.no_soal)).where(Soal.id_batch == batch.id_batch)
        )
        soal = Soal(
            id_batch=batch.id_batch,
            no_soal=(no_soal_tertinggi or 0) + 1,
            kunci_jawaban=kunci,
        )
        db.add(soal)
        try:
            await db.commit()
        except IntegrityError:
            await db.rollback()
            continue
        return soal

    raise GAGAL_TAMBAH_SOAL


async def ocr_kunci(
    db: AsyncSession, pengguna: Pengguna, id_batch: uuid.UUID, file: UploadFile | None
) -> str:
    """OCR satu file kunci jawaban (F-KUNCI-FILE). Stateless: file tidak pernah
    ditulis ke UPLOAD_DIR atau database, hanya diproses lalu dibuang. Tidak
    menyentuh tabel Soal."""
    batch = await ambil_batch(db, pengguna, id_batch)
    await pastikan_bisa_tambah_soal(db, batch, pengguna)
    # Akhiri transaksi baca agar koneksi DB kembali ke pool sebelum validasi
    # berkas dan panggilan Gemini (yang dapat berlangsung hingga ~115 detik).
    await db.rollback()

    if file is None:
        raise TIDAK_ADA_FILE

    konten, ext = await baca_dan_validasi_file(file)

    try:
        teks = await gemini.ocr_kunci(konten, ext)
    except (gemini.KuotaHarianHabis, gemini.GagalSementara, gemini.GagalPermanen):
        raise OCR_KUNCI_GAGAL from None

    if not teks.strip() or gemini.PENANDA_TIDAK_ADA_TEKS in teks:
        raise OCR_KUNCI_GAGAL

    return teks
