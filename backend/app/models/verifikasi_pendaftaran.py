from datetime import datetime

from sqlalchemy import DateTime, Integer, String
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import Base


class VerifikasiPendaftaran(Base):
    """Data pendaftaran yang menunggu verifikasi email (SPEC bagian 5 dan 6).

    Akun Pengajar baru dibuat setelah kode benar; sebelum itu data hanya ada di
    sini. Satu baris per email. `kode_hash` NULL berarti tidak ada kode yang
    berlaku (hangus setelah 5 kali salah); barisnya tetap disimpan agar hitungan
    batas permintaan per jam tidak ter-reset."""

    __tablename__ = "Verifikasi_Pendaftaran"

    email: Mapped[str] = mapped_column(String(255), primary_key=True)
    nama: Mapped[str] = mapped_column(String(100), nullable=False)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    kode_hash: Mapped[str | None] = mapped_column(String(64), nullable=True)
    kode_dibuat_pada: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    percobaan_salah: Mapped[int] = mapped_column(Integer, nullable=False, server_default="0")
    jumlah_permintaan: Mapped[int] = mapped_column(Integer, nullable=False, server_default="0")
    jendela_mulai: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
