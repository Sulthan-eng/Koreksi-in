import hmac
import uuid
from datetime import UTC, datetime, timedelta

from sqlalchemy import delete, select, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.errors import SESI_BERAKHIR, AppError
from app.core.security import (
    REFRESH_TOKEN_EXPIRE_DAYS,
    buat_access_token,
    buat_kode_verifikasi,
    buat_refresh_token,
    buat_reset_token,
    hash_password,
    hash_refresh_token,
    verify_password,
)
from app.models.pengguna import Pengguna
from app.models.sesi import Sesi
from app.models.verifikasi_pendaftaran import VerifikasiPendaftaran
from app.services import email as email_service

EMAIL_SUDAH_TERDAFTAR = AppError(
    kode="EMAIL_SUDAH_TERDAFTAR", pesan="Email sudah terdaftar", status_code=409
)
PASSWORD_TERLALU_PENDEK = AppError(
    kode="PASSWORD_TERLALU_PENDEK", pesan="Password minimal 8 karakter", status_code=400
)
PASSWORD_TERLALU_PANJANG = AppError(
    kode="PASSWORD_TERLALU_PANJANG", pesan="Password maksimal 72 karakter", status_code=400
)
LOGIN_GAGAL = AppError(kode="LOGIN_GAGAL", pesan="Email atau password salah", status_code=401)
TOKEN_RESET_TIDAK_VALID = AppError(
    kode="TOKEN_RESET_TIDAK_VALID",
    pesan="Tautan tidak berlaku atau sudah kedaluwarsa.",
    status_code=400,
)
PASSWORD_LAMA_SALAH = AppError(
    kode="PASSWORD_LAMA_SALAH", pesan="Kata sandi saat ini tidak sesuai.", status_code=400
)
PASSWORD_BARU_SAMA = AppError(
    kode="PASSWORD_BARU_SAMA",
    pesan="Password baru tidak boleh sama dengan password saat ini.",
    status_code=400,
)
GANTI_PASSWORD_TERKUNCI = AppError(
    kode="GANTI_PASSWORD_TERKUNCI",
    pesan="Terlalu banyak percobaan gagal. Coba lagi beberapa menit lagi.",
    status_code=429,
)

KODE_VERIFIKASI_SALAH = AppError(
    kode="KODE_VERIFIKASI_SALAH", pesan="Kode verifikasi tidak sesuai.", status_code=400
)
KODE_VERIFIKASI_TIDAK_VALID = AppError(
    kode="KODE_VERIFIKASI_TIDAK_VALID",
    pesan="Kode tidak berlaku atau sudah kedaluwarsa. Kirim ulang kode.",
    status_code=400,
)
KODE_VERIFIKASI_TERLALU_SERING = AppError(
    kode="KODE_VERIFIKASI_TERLALU_SERING",
    pesan="Terlalu sering meminta kode. Coba lagi beberapa saat lagi.",
    status_code=429,
)
EMAIL_VERIFIKASI_GAGAL_TERKIRIM = AppError(
    kode="EMAIL_VERIFIKASI_GAGAL_TERKIRIM",
    pesan="Kode verifikasi gagal dikirim. Coba lagi beberapa saat lagi.",
    status_code=502,
)

_KEDALUWARSA_KODE_MENIT = 10
_JEDA_KODE_DETIK = 60
_MAKS_PERCOBAAN_KODE = 5
_MAKS_PERMINTAAN_KODE_PER_JAM = 5
_JENDELA_PERMINTAAN_JAM = 1
_TIDAK_AKTIF_JAM = 24

_JEDA_RESET_DETIK = 60
_KEDALUWARSA_RESET_MENIT = 30
_MAKS_PERCOBAAN_PASSWORD = 5
_DURASI_KUNCI_MENIT = 15


def _validasi_panjang_password(password: str) -> None:
    panjang_password = len(password.encode("utf-8"))
    if panjang_password < 8:
        raise PASSWORD_TERLALU_PENDEK
    if panjang_password > 72:
        raise PASSWORD_TERLALU_PANJANG


def _hapus_baris_lama_stmt(sekarang: datetime):
    """Pembersihan oportunistik (SPEC bagian 6): baris yang kodenya sudah
    kedaluwarsa, jendela batas permintaannya sudah lewat, DAN tidak aktif lebih
    dari 24 jam. Dijalankan pada setiap permintaan kode; tanpa tugas terjadwal."""
    return delete(VerifikasiPendaftaran).where(
        VerifikasiPendaftaran.kode_dibuat_pada
        < sekarang - timedelta(minutes=_KEDALUWARSA_KODE_MENIT),
        VerifikasiPendaftaran.jendela_mulai < sekarang - timedelta(hours=_JENDELA_PERMINTAAN_JAM),
        VerifikasiPendaftaran.kode_dibuat_pada < sekarang - timedelta(hours=_TIDAK_AKTIF_JAM),
    )


async def _terbitkan_kode(
    db: AsyncSession, email: str, nama: str, password_hash: str, sekarang: datetime
) -> None:
    """Cek jeda 60 detik dan batas 5 permintaan per jam, buat kode baru yang
    menggantikan yang lama, KIRIM email, baru commit. Email gagal berarti tidak
    ada yang disimpan. Baris dikunci FOR UPDATE agar permintaan bersamaan antre."""
    baris = await db.scalar(
        select(VerifikasiPendaftaran).where(VerifikasiPendaftaran.email == email).with_for_update()
    )
    kode, kode_hash = buat_kode_verifikasi()

    if baris is None:
        baris = VerifikasiPendaftaran(
            email=email,
            nama=nama,
            password_hash=password_hash,
            kode_hash=kode_hash,
            kode_dibuat_pada=sekarang,
            percobaan_salah=0,
            jumlah_permintaan=1,
            jendela_mulai=sekarang,
        )
        db.add(baris)
    else:
        if sekarang - baris.jendela_mulai >= timedelta(hours=_JENDELA_PERMINTAAN_JAM):
            baris.jendela_mulai = sekarang
            baris.jumlah_permintaan = 0
        if baris.jumlah_permintaan >= _MAKS_PERMINTAAN_KODE_PER_JAM or (
            sekarang - baris.kode_dibuat_pada < timedelta(seconds=_JEDA_KODE_DETIK)
        ):
            await db.rollback()
            raise KODE_VERIFIKASI_TERLALU_SERING
        baris.nama = nama
        baris.password_hash = password_hash
        baris.kode_hash = kode_hash
        baris.kode_dibuat_pada = sekarang
        baris.percobaan_salah = 0
        baris.jumlah_permintaan += 1

    try:
        await email_service.kirim_email_kode_verifikasi(email, kode)
    except email_service.EmailGagalTerkirim:
        await db.rollback()
        raise EMAIL_VERIFIKASI_GAGAL_TERKIRIM from None

    try:
        await db.commit()
    except IntegrityError:
        # Dua permintaan pertama untuk email yang sama berlomba menyisipkan baris.
        await db.rollback()
        raise KODE_VERIFIKASI_TERLALU_SERING from None


async def daftar(db: AsyncSession, nama: str, email: str, password: str) -> str:
    """Langkah 1 registrasi: validasi, simpan data tertunda, kirim kode ke email.
    Akun belum dibuat. Mengembalikan email yang sudah dinormalkan."""
    email = email.strip().lower()
    _validasi_panjang_password(password)

    existing = await db.scalar(select(Pengguna).where(Pengguna.email == email))
    if existing is not None:
        raise EMAIL_SUDAH_TERDAFTAR

    sekarang = datetime.now(UTC)
    await db.execute(_hapus_baris_lama_stmt(sekarang))
    await db.commit()  # pembersihan tidak ikut batal bila permintaan ini ditolak
    await _terbitkan_kode(db, email, nama, await hash_password(password), sekarang)
    return email


async def kirim_ulang_kode(db: AsyncSession, email: str) -> None:
    """Kirim ulang kode memakai data tertunda yang sudah tersimpan."""
    email = email.strip().lower()
    sekarang = datetime.now(UTC)
    await db.execute(_hapus_baris_lama_stmt(sekarang))
    await db.commit()  # pembersihan tidak ikut batal bila permintaan ini ditolak

    existing = await db.scalar(select(Pengguna).where(Pengguna.email == email))
    if existing is not None:
        await db.rollback()
        raise EMAIL_SUDAH_TERDAFTAR

    baris = await db.scalar(
        select(VerifikasiPendaftaran).where(VerifikasiPendaftaran.email == email)
    )
    if baris is None:
        await db.rollback()
        raise KODE_VERIFIKASI_TIDAK_VALID
    await _terbitkan_kode(db, email, baris.nama, baris.password_hash, sekarang)


async def verifikasi_email(db: AsyncSession, email: str, kode: str) -> Pengguna:
    """Langkah 2 registrasi: kode benar membuat akun Pengajar dan menghapus data
    tertunda dalam satu transaksi. 5 kali salah menghanguskan kode."""
    email = email.strip().lower()
    baris = await db.scalar(
        select(VerifikasiPendaftaran).where(VerifikasiPendaftaran.email == email).with_for_update()
    )
    sekarang = datetime.now(UTC)
    if (
        baris is None
        or baris.kode_hash is None
        or sekarang - baris.kode_dibuat_pada > timedelta(minutes=_KEDALUWARSA_KODE_MENIT)
    ):
        await db.rollback()
        raise KODE_VERIFIKASI_TIDAK_VALID

    if not hmac.compare_digest(hash_refresh_token(kode), baris.kode_hash):
        baris.percobaan_salah += 1
        hangus = baris.percobaan_salah >= _MAKS_PERCOBAAN_KODE
        if hangus:
            baris.kode_hash = None
        await db.commit()
        raise KODE_VERIFIKASI_TIDAK_VALID if hangus else KODE_VERIFIKASI_SALAH

    existing = await db.scalar(select(Pengguna).where(Pengguna.email == email))
    if existing is not None:
        await db.delete(baris)
        await db.commit()
        raise EMAIL_SUDAH_TERDAFTAR

    pengguna = Pengguna(nama=baris.nama, email=email, password_hash=baris.password_hash)
    db.add(pengguna)
    await db.delete(baris)
    try:
        await db.commit()
    except IntegrityError:
        await db.rollback()
        raise EMAIL_SUDAH_TERDAFTAR from None
    return pengguna


async def masuk(db: AsyncSession, email: str, password: str) -> tuple[str, str]:
    email = email.strip().lower()
    pengguna = await db.scalar(select(Pengguna).where(Pengguna.email == email))
    if pengguna is None or not await verify_password(password, pengguna.password_hash):
        raise LOGIN_GAGAL
    if pengguna.dinonaktifkan_pada is not None:
        raise LOGIN_GAGAL

    sekarang = datetime.now(UTC)
    token_mentah, token_hash = buat_refresh_token()
    sesi = Sesi(
        id_pengguna=pengguna.id_pengguna,
        refresh_token_hash=token_hash,
        terakhir_dipakai_pada=sekarang,
        kedaluwarsa_pada=sekarang + timedelta(days=REFRESH_TOKEN_EXPIRE_DAYS),
    )
    db.add(sesi)
    await db.commit()

    access_token = buat_access_token(pengguna.id_pengguna, sesi.id_sesi)
    return access_token, token_mentah


async def refresh(db: AsyncSession, refresh_token: str) -> str:
    token_hash = hash_refresh_token(refresh_token)
    sekarang = datetime.now(UTC)
    sesi = await db.scalar(
        select(Sesi)
        .join(Pengguna, Sesi.id_pengguna == Pengguna.id_pengguna)
        .where(
            Sesi.refresh_token_hash == token_hash,
            Sesi.dicabut_pada.is_(None),
            Sesi.kedaluwarsa_pada > sekarang,
            Pengguna.dinonaktifkan_pada.is_(None),
        )
    )
    if sesi is None:
        raise SESI_BERAKHIR

    sesi.terakhir_dipakai_pada = sekarang
    sesi.kedaluwarsa_pada = sekarang + timedelta(days=REFRESH_TOKEN_EXPIRE_DAYS)
    await db.commit()

    return buat_access_token(sesi.id_pengguna, sesi.id_sesi)


async def keluar(db: AsyncSession, refresh_token: str | None) -> None:
    if refresh_token is None:
        return
    token_hash = hash_refresh_token(refresh_token)
    sesi = await db.scalar(select(Sesi).where(Sesi.refresh_token_hash == token_hash))
    if sesi is not None and sesi.dicabut_pada is None:
        sesi.dicabut_pada = datetime.now(UTC)
        await db.commit()


async def minta_reset_password(db: AsyncSession, email: str) -> tuple[Pengguna, str] | None:
    """Mengunci baris Pengguna (jika ada), cek jeda 60 detik, lalu buat dan
    simpan token baru (menimpa token lama). Mengembalikan (pengguna,
    token_mentah) hanya jika email terdaftar dan di luar jeda; selain itu
    None. Pemanggil (router) memutuskan apakah akan menjadwalkan email;
    respons ke klien SELALU sama terlepas dari hasilnya."""
    email = email.strip().lower()
    pengguna = await db.scalar(select(Pengguna).where(Pengguna.email == email).with_for_update())
    if pengguna is None or pengguna.dinonaktifkan_pada is not None:
        await db.rollback()
        return None

    sekarang = datetime.now(UTC)
    if pengguna.reset_dibuat_pada is not None and (
        sekarang - pengguna.reset_dibuat_pada < timedelta(seconds=_JEDA_RESET_DETIK)
    ):
        await db.rollback()
        return None

    token_mentah, token_hash = buat_reset_token()
    pengguna.reset_token_hash = token_hash
    pengguna.reset_dibuat_pada = sekarang
    await db.commit()
    return pengguna, token_mentah


async def atur_ulang_password(db: AsyncSession, token: str, password_baru: str) -> None:
    """Validasi password SEBELUM mengunci/mengonsumsi token (password tidak
    valid tidak boleh membakar token). Baris Pengguna dicari lewat hash token
    (bukan compare manual) dan dikunci via SELECT...FOR UPDATE, lalu expiry
    dicek, password diganti, kedua kolom reset dikosongkan, dan SEMUA sesi
    akun itu dicabut -- satu transaksi."""
    _validasi_panjang_password(password_baru)

    token_hash = hash_refresh_token(token)
    pengguna = await db.scalar(
        select(Pengguna).where(Pengguna.reset_token_hash == token_hash).with_for_update()
    )
    if pengguna is None or pengguna.dinonaktifkan_pada is not None:
        await db.rollback()
        raise TOKEN_RESET_TIDAK_VALID

    sekarang = datetime.now(UTC)
    if pengguna.reset_dibuat_pada is None or (
        sekarang - pengguna.reset_dibuat_pada > timedelta(minutes=_KEDALUWARSA_RESET_MENIT)
    ):
        raise TOKEN_RESET_TIDAK_VALID

    pengguna.password_hash = await hash_password(password_baru)
    pengguna.reset_token_hash = None
    pengguna.reset_dibuat_pada = None
    # Pemilik akun baru saja membuktikan kontrol atas email; jangan mewarisi
    # lockout dari percobaan ganti-password sebelumnya.
    pengguna.percobaan_password_gagal = 0
    pengguna.percobaan_terkunci_sampai = None

    await db.execute(
        update(Sesi)
        .where(Sesi.id_pengguna == pengguna.id_pengguna, Sesi.dicabut_pada.is_(None))
        .values(dicabut_pada=sekarang)
    )
    await db.commit()


async def periksa_token_reset(db: AsyncSession, token: str) -> None:
    """Baca-saja: tanpa SELECT...FOR UPDATE dan tanpa commit/mutasi apa pun.
    Dipakai halaman Atur Ulang Password untuk memeriksa token saat dibuka,
    dengan aturan yang sama seperti atur_ulang_password (hash token, belum
    kedaluwarsa, akun tidak nonaktif), tapi tidak mengonsumsi token."""
    token_hash = hash_refresh_token(token)
    pengguna = await db.scalar(select(Pengguna).where(Pengguna.reset_token_hash == token_hash))
    if pengguna is None or pengguna.dinonaktifkan_pada is not None:
        raise TOKEN_RESET_TIDAK_VALID

    sekarang = datetime.now(UTC)
    if pengguna.reset_dibuat_pada is None or (
        sekarang - pengguna.reset_dibuat_pada > timedelta(minutes=_KEDALUWARSA_RESET_MENIT)
    ):
        raise TOKEN_RESET_TIDAK_VALID


async def ubah_nama(db: AsyncSession, pengguna: Pengguna, nama: str) -> Pengguna:
    pengguna.nama = nama
    await db.commit()
    return pengguna


async def ganti_password(
    db: AsyncSession,
    pengguna: Pengguna,
    id_sesi_saat_ini: uuid.UUID,
    password_lama: str,
    password_baru: str,
) -> None:
    """Mengunci baris Pengguna (FOR UPDATE) dan membaca ulang nilai sebelum
    memeriksa lockout/password, supaya dua permintaan ganti-password yang
    bersamaan tidak memakai counter yang sudah basi (lihat rencana PR).
    Setelah sukses, semua sesi akun ini KECUALI id_sesi_saat_ini dicabut."""
    pengguna_terkini = await db.scalar(
        select(Pengguna)
        .where(Pengguna.id_pengguna == pengguna.id_pengguna)
        .with_for_update()
        # pengguna sudah ada di identity map sesi ini (dimuat pengguna_saat_ini
        # sebelum endpoint dipanggil); tanpa populate_existing, SQLAlchemy
        # mengembalikan objek Python yang sama tanpa menimpa atributnya dari baris
        # yang baru dikunci, sehingga "baca ulang" di bawah lock jadi tidak berarti.
        .execution_options(populate_existing=True)
    )
    if pengguna_terkini is None or pengguna_terkini.dinonaktifkan_pada is not None:
        await db.rollback()
        raise SESI_BERAKHIR

    sekarang = datetime.now(UTC)
    if (
        pengguna_terkini.percobaan_terkunci_sampai is not None
        and pengguna_terkini.percobaan_terkunci_sampai > sekarang
    ):
        await db.rollback()
        raise GANTI_PASSWORD_TERKUNCI
    if (
        pengguna_terkini.percobaan_terkunci_sampai is not None
        and pengguna_terkini.percobaan_terkunci_sampai <= sekarang
    ):
        pengguna_terkini.percobaan_password_gagal = 0
        pengguna_terkini.percobaan_terkunci_sampai = None

    if not await verify_password(password_lama, pengguna_terkini.password_hash):
        pengguna_terkini.percobaan_password_gagal += 1
        if pengguna_terkini.percobaan_password_gagal >= _MAKS_PERCOBAAN_PASSWORD:
            pengguna_terkini.percobaan_terkunci_sampai = sekarang + timedelta(
                minutes=_DURASI_KUNCI_MENIT
            )
        await db.commit()
        raise PASSWORD_LAMA_SALAH

    pengguna_terkini.percobaan_password_gagal = 0
    pengguna_terkini.percobaan_terkunci_sampai = None

    _validasi_panjang_password(password_baru)
    if await verify_password(password_baru, pengguna_terkini.password_hash):
        raise PASSWORD_BARU_SAMA

    pengguna_terkini.password_hash = await hash_password(password_baru)

    await db.execute(
        update(Sesi)
        .where(
            Sesi.id_pengguna == pengguna_terkini.id_pengguna,
            Sesi.dicabut_pada.is_(None),
            Sesi.id_sesi != id_sesi_saat_ini,
        )
        .values(dicabut_pada=sekarang)
    )
    await db.commit()
