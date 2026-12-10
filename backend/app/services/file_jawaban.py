import asyncio
import logging
import uuid
from datetime import UTC, datetime, timedelta
from io import BytesIO

from fastapi import UploadFile
from sqlalchemy import func, select, update
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.errors import AppError
from app.models.enums import StatusBatch, StatusLangganan, StatusProses
from app.models.file_jawaban import FileJawaban
from app.models.pengguna import Pengguna
from app.models.soal import Soal
from app.services.batch import BATCH_SUDAH_SELESAI, ambil_batch, ambil_batch_untuk_update
from app.services.langganan import BATAS_PER_JENIS_AKUN, jenis_akun_efektif
from app.storage import PenyimpananBerkas, dapatkan_storage
from app.utils.berkas import REL_PREFIX, hitung_halaman

logger = logging.getLogger(__name__)

BELUM_ADA_SOAL = AppError(
    kode="BELUM_ADA_SOAL",
    pesan="Tambahkan minimal satu kunci jawaban sebelum mengunggah jawaban.",
    status_code=400,
)
TIDAK_ADA_FILE = AppError(
    kode="TIDAK_ADA_FILE", pesan="Pilih minimal satu file untuk diunggah.", status_code=400
)
MAKS_FILE_TERLAMPAUI = AppError(
    kode="MAKS_FILE_TERLAMPAUI", pesan="Maksimal 10 file per unggahan.", status_code=400
)
NAMA_PESERTA_KOSONG = AppError(
    kode="NAMA_PESERTA_KOSONG",
    pesan="Nama peserta didik wajib untuk semua file",
    status_code=400,
)
NAMA_PESERTA_TERLALU_PANJANG = AppError(
    kode="NAMA_PESERTA_TERLALU_PANJANG",
    pesan="Nama peserta didik maksimal 100 karakter.",
    status_code=400,
)
FORMAT_FILE_TIDAK_DIDUKUNG = AppError(
    kode="FORMAT_FILE_TIDAK_DIDUKUNG",
    pesan="Format file tidak didukung. Gunakan PDF, PNG, atau JPG.",
    status_code=400,
)
FILE_TERLALU_BESAR = AppError(
    kode="FILE_TERLALU_BESAR", pesan="Ukuran file maksimal 10 MB.", status_code=400
)
PDF_TERLALU_BANYAK_HALAMAN = AppError(
    kode="PDF_TERLALU_BANYAK_HALAMAN", pesan="PDF maksimal 15 halaman.", status_code=400
)
PDF_TIDAK_DAPAT_DIBACA = AppError(
    kode="PDF_TIDAK_DAPAT_DIBACA",
    pesan="File PDF rusak atau tidak dapat dibaca.",
    status_code=400,
)
GAGAL_SIMPAN_JAWABAN = AppError(
    kode="GAGAL_SIMPAN_JAWABAN",
    pesan="Gagal menyimpan jawaban, silakan coba lagi.",
    status_code=500,
)
FILE_JAWABAN_TIDAK_DITEMUKAN = AppError(
    kode="FILE_JAWABAN_TIDAK_DITEMUKAN",
    pesan="File jawaban tidak ditemukan.",
    status_code=404,
)
FILE_BUKAN_GAGAL = AppError(
    kode="FILE_BUKAN_GAGAL",
    pesan="File ini tidak berstatus Gagal.",
    status_code=400,
)
GAGAL_COBA_LAGI = AppError(
    kode="GAGAL_COBA_LAGI",
    pesan="Gagal mengirim ulang file, silakan coba lagi.",
    status_code=500,
)


def error_batas_jawaban(jenis_akun: StatusLangganan, batas: int, sisa_slot: int) -> AppError:
    if jenis_akun == StatusLangganan.PRO:
        pesan = (
            f"Upload ditolak: batas jawaban akun Pro adalah {batas}, "
            f"tersisa {sisa_slot} slot. Kurangi jumlah file."
        )
    else:
        pesan = (
            f"Upload ditolak: batas jawaban akun Free adalah {batas}, "
            f"tersisa {sisa_slot} slot. Kurangi jumlah file atau upgrade ke Pro."
        )
    return AppError(kode="BATAS_JAWABAN_TERLAMPAUI", pesan=pesan, status_code=400)


_MAKS_FILE_PER_UNGGAHAN = 10
_MAKS_PANJANG_NAMA = 100
_MAKS_UKURAN_BYTE = 10 * 1024 * 1024
_MAKS_HALAMAN_PDF = 15
_UKURAN_CHUNK = 1024 * 1024

_SIGNATURE_PDF = b"%PDF-"
_SIGNATURE_PNG = b"\x89PNG\r\n\x1a\n"
_SIGNATURE_JPEG = b"\xff\xd8\xff"


async def _baca_dengan_batas(file: UploadFile) -> bytes:
    """Baca bertahap per chunk, berhenti sedini mungkin begitu melebihi batas ukuran."""
    buffer = BytesIO()
    total = 0
    while True:
        potongan = await file.read(_UKURAN_CHUNK)
        if not potongan:
            break
        total += len(potongan)
        if total > _MAKS_UKURAN_BYTE:
            raise FILE_TERLALU_BESAR
        buffer.write(potongan)
    return buffer.getvalue()


def _deteksi_format(konten: bytes) -> str:
    if konten.startswith(_SIGNATURE_PDF):
        return "pdf"
    if konten.startswith(_SIGNATURE_PNG):
        return "png"
    if konten.startswith(_SIGNATURE_JPEG):
        return "jpg"
    raise FORMAT_FILE_TIDAK_DIDUKUNG


def _hitung_halaman_pdf(konten: bytes) -> int:
    try:
        return hitung_halaman(konten, "pdf")
    except Exception:
        raise PDF_TIDAK_DAPAT_DIBACA from None


async def baca_dan_validasi_file(file: UploadFile) -> tuple[bytes, str]:
    """Baca satu file dan validasi format/ukuran/halaman PDF (dipakai ulang oleh
    unggah jawaban dan OCR kunci jawaban, F-KUNCI-FILE)."""
    konten = await _baca_dengan_batas(file)
    ext = _deteksi_format(konten)
    if ext == "pdf":
        jumlah_halaman = await asyncio.to_thread(_hitung_halaman_pdf, konten)
        if jumlah_halaman > _MAKS_HALAMAN_PDF:
            raise PDF_TERLALU_BANYAK_HALAMAN
    return konten, ext


def _rel_path(id_batch: uuid.UUID, id_file: uuid.UUID, ext: str) -> str:
    return f"{REL_PREFIX}/{id_batch}/{id_file}.{ext}"


async def daftar_file_jawaban(
    db: AsyncSession, pengguna: Pengguna, id_batch: uuid.UUID
) -> list[FileJawaban]:
    batch = await ambil_batch(db, pengguna, id_batch)
    hasil = await db.scalars(
        select(FileJawaban)
        .where(FileJawaban.id_batch == batch.id_batch)
        .order_by(FileJawaban.diunggah_pada)
    )
    return list(hasil)


async def unggah_jawaban(
    db: AsyncSession,
    pengguna: Pengguna,
    id_batch: uuid.UUID,
    files: list[UploadFile],
    nama_peserta_didik: list[str],
) -> list[FileJawaban]:
    # Kunci baris Batch agar dua permintaan unggah bersamaan pada batch yang sama
    # diserialisasi sebelum menghitung sisa slot jawaban.
    batch = await ambil_batch_untuk_update(db, pengguna, id_batch)

    if batch.status == StatusBatch.SELESAI:
        raise BATCH_SUDAH_SELESAI

    ada_soal = await db.scalar(select(Soal.id_soal).where(Soal.id_batch == batch.id_batch).limit(1))
    if ada_soal is None:
        raise BELUM_ADA_SOAL

    if len(files) == 0:
        raise TIDAK_ADA_FILE
    if len(files) > _MAKS_FILE_PER_UNGGAHAN:
        raise MAKS_FILE_TERLAMPAUI
    if len(nama_peserta_didik) != len(files):
        raise AppError(
            kode="VALIDASI_GAGAL", pesan="Data yang dikirim tidak valid.", status_code=422
        )

    jenis_akun = jenis_akun_efektif(pengguna)
    batas_jawaban = BATAS_PER_JENIS_AKUN[jenis_akun].maks_jawaban_per_batch
    jumlah_tersimpan = await db.scalar(
        select(func.count()).select_from(FileJawaban).where(FileJawaban.id_batch == batch.id_batch)
    )
    if jumlah_tersimpan + len(files) > batas_jawaban:
        sisa_slot = max(0, batas_jawaban - jumlah_tersimpan)
        raise error_batas_jawaban(jenis_akun, batas_jawaban, sisa_slot)

    nama_tervalidasi: list[str] = []
    for nama in nama_peserta_didik:
        nama_bersih = nama.strip()
        if not nama_bersih:
            raise NAMA_PESERTA_KOSONG
        if len(nama_bersih) > _MAKS_PANJANG_NAMA:
            raise NAMA_PESERTA_TERLALU_PANJANG
        nama_tervalidasi.append(nama_bersih)

    item_tervalidasi: list[tuple[bytes, str] | None] = []
    file_bermasalah: list[dict[str, int | str]] = []
    galat_pertama: AppError | None = None
    for indeks, file in enumerate(files):
        try:
            item_tervalidasi.append(await baca_dan_validasi_file(file))
        except AppError as e:
            item_tervalidasi.append(None)
            file_bermasalah.append({"indeks": indeks, "kode": e.kode})
            if galat_pertama is None:
                galat_pertama = e

    if file_bermasalah:
        raise AppError(
            kode=galat_pertama.kode,
            pesan=galat_pertama.pesan,
            status_code=galat_pertama.status_code,
            extra={"file_bermasalah": file_bermasalah},
        )

    storage = dapatkan_storage()
    basis = datetime.now(UTC)
    kunci_tersimpan: list[str] = []
    baris_baru: list[FileJawaban] = []
    try:
        for i, ((konten, ext), nama_bersih) in enumerate(
            zip(item_tervalidasi, nama_tervalidasi, strict=True)
        ):
            id_file = uuid.uuid4()
            rel_path = _rel_path(batch.id_batch, id_file, ext)
            # Dicatat SEBELUM menulis: kalau simpan gagal di tengah atau
            # permintaan dibatalkan saat berjalan, berkas (utuh atau separuh)
            # tetap ikut dibersihkan di except.
            kunci_tersimpan.append(rel_path)
            await storage.simpan(rel_path, konten)

            baris_baru.append(
                FileJawaban(
                    id_file=id_file,
                    id_batch=batch.id_batch,
                    nama_peserta_didik=nama_bersih,
                    path=rel_path,
                    status_proses=StatusProses.DIPROSES,
                    diunggah_pada=basis + timedelta(microseconds=i),
                )
            )
        db.add_all(baris_baru)
        await db.commit()
    except (AppError, SQLAlchemyError, asyncio.CancelledError) as e:
        # Pembersihan dibungkus satu asyncio.shield: kalau pembatalan datang
        # LAGI selagi _bersihkan berjalan, shield melindungi task itu dari
        # ikut dibatalkan (hanya await di titik ini yang melempar
        # CancelledError ke pemanggil), jadi hapus kunci yang belum sempat
        # diproses tetap tuntas di background — tidak disinkronkan ulang,
        # tapi tidak bocor permanen. Lalu rollback — bisa melempar ulang
        # CancelledError (cancel scope anyio) atau galat lain; itu tidak
        # boleh menggantikan galat asli maupun membatalkan pembersihan yang
        # sudah selesai di atas.
        try:
            await asyncio.shield(_bersihkan(storage, kunci_tersimpan))
        except asyncio.CancelledError:
            logger.warning("unggah_jawaban_pembersihan_terputus_oleh_pembatalan_kedua")
        try:
            await db.rollback()
        except BaseException as galat_rollback:
            logger.warning("unggah_jawaban_rollback_gagal tipe=%s", type(galat_rollback).__name__)
        if isinstance(e, asyncio.CancelledError):
            raise
        raise GAGAL_SIMPAN_JAWABAN from None

    return baris_baru


async def _bersihkan(storage: PenyimpananBerkas, kunci_list: list[str]) -> None:
    for kunci in kunci_list:
        try:
            await storage.hapus(kunci)
        except Exception as galat_hapus:
            logger.warning("unggah_jawaban_hapus_gagal tipe=%s", type(galat_hapus).__name__)


async def coba_lagi_file_jawaban(
    db: AsyncSession, pengguna: Pengguna, id_batch: uuid.UUID, id_file: uuid.UUID
) -> FileJawaban:
    batch = await ambil_batch(db, pengguna, id_batch)
    if batch.status == StatusBatch.SELESAI:
        raise BATCH_SUDAH_SELESAI

    stmt = (
        update(FileJawaban)
        .where(
            FileJawaban.id_file == id_file,
            FileJawaban.id_batch == batch.id_batch,
            FileJawaban.status_proses == StatusProses.GAGAL,
        )
        .values(
            status_proses=StatusProses.DIPROSES,
            pesan_error=None,
            jumlah_retry=FileJawaban.jumlah_retry + 1,
        )
        .returning(FileJawaban)
    )
    baris = (await db.execute(stmt)).scalar_one_or_none()

    if baris is None:
        file_ada = await db.scalar(
            select(FileJawaban).where(
                FileJawaban.id_file == id_file, FileJawaban.id_batch == batch.id_batch
            )
        )
        if file_ada is None:
            raise FILE_JAWABAN_TIDAK_DITEMUKAN
        raise FILE_BUKAN_GAGAL

    try:
        await db.commit()
    except SQLAlchemyError:
        await db.rollback()
        raise GAGAL_COBA_LAGI from None

    return baris
