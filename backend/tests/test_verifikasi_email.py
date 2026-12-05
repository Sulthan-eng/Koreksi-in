"""Verifikasi email kode 6 angka pada registrasi (FR1)."""

from datetime import UTC, datetime, timedelta

import pytest
from httpx import AsyncClient
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.security import hash_refresh_token
from app.models.pengguna import Pengguna
from app.models.verifikasi_pendaftaran import VerifikasiPendaftaran
from app.services import email as email_service
from tests.helpers import KOTAK_KODE, kode_terakhir

_DATA = {"nama": "Budi Santoso", "email": "budi@contoh.com", "password": "rahasia123"}
_EMAIL = "budi@contoh.com"


async def _baris(db: AsyncSession, email: str = _EMAIL) -> VerifikasiPendaftaran | None:
    return await db.scalar(
        select(VerifikasiPendaftaran)
        .where(VerifikasiPendaftaran.email == email)
        .execution_options(populate_existing=True)
    )


async def _geser_waktu(db: AsyncSession, email: str = _EMAIL, **selisih) -> None:
    """Mundurkan waktu kode dan jendela, seolah-olah permintaan terjadi lebih lama lalu."""
    baris = await _baris(db, email)
    delta = timedelta(**selisih)
    baris.kode_dibuat_pada -= delta
    baris.jendela_mulai -= delta
    await db.commit()


async def _verifikasi(client: AsyncClient, kode: str, email: str = _EMAIL):
    return await client.post("/api/auth/verifikasi-email", json={"email": email, "kode": kode})


async def test_daftar_mengirim_kode_dan_belum_membuat_akun(
    client: AsyncClient, db_session: AsyncSession
) -> None:
    response = await client.post("/api/auth/daftar", json=_DATA)

    assert response.status_code == 200
    assert response.json() == {"email": _EMAIL}
    assert len(KOTAK_KODE) == 1
    tujuan, kode = KOTAK_KODE[0]
    assert tujuan == _EMAIL
    assert len(kode) == 6 and kode.isdigit()

    assert await db_session.scalar(select(Pengguna).where(Pengguna.email == _EMAIL)) is None
    baris = await _baris(db_session)
    assert baris.kode_hash == hash_refresh_token(kode)
    assert baris.kode_hash != kode
    assert baris.password_hash != "rahasia123"
    assert baris.percobaan_salah == 0


async def test_verifikasi_benar_membuat_pengajar_dan_menghapus_data_tertunda(
    client: AsyncClient, db_session: AsyncSession
) -> None:
    await client.post("/api/auth/daftar", json=_DATA)

    response = await _verifikasi(client, kode_terakhir(_EMAIL))

    assert response.status_code == 201
    assert response.json()["email"] == _EMAIL
    assert response.json()["nama"] == "Budi Santoso"
    assert await db_session.scalar(select(Pengguna).where(Pengguna.email == _EMAIL)) is not None
    assert await _baris(db_session) is None
    masuk = await client.post("/api/auth/masuk", json={"email": _EMAIL, "password": "rahasia123"})
    assert masuk.status_code == 200


async def test_email_sudah_terdaftar_tetap_409_dan_tidak_mengirim_kode(
    client: AsyncClient,
) -> None:
    await client.post("/api/auth/daftar", json=_DATA)
    await _verifikasi(client, kode_terakhir(_EMAIL))
    KOTAK_KODE.clear()

    response = await client.post("/api/auth/daftar", json=_DATA)

    assert response.status_code == 409
    assert response.json()["kode"] == "EMAIL_SUDAH_TERDAFTAR"
    assert KOTAK_KODE == []


async def test_kode_salah_ditolak_dan_akun_tidak_dibuat(
    client: AsyncClient, db_session: AsyncSession
) -> None:
    await client.post("/api/auth/daftar", json=_DATA)
    benar = kode_terakhir(_EMAIL)
    salah = "000000" if benar != "000000" else "111111"

    response = await _verifikasi(client, salah)

    assert response.status_code == 400
    assert response.json()["kode"] == "KODE_VERIFIKASI_SALAH"
    assert (await _baris(db_session)).percobaan_salah == 1
    assert await db_session.scalar(select(Pengguna).where(Pengguna.email == _EMAIL)) is None


async def test_lima_kali_salah_menghanguskan_kode_meski_lalu_benar(
    client: AsyncClient, db_session: AsyncSession
) -> None:
    await client.post("/api/auth/daftar", json=_DATA)
    benar = kode_terakhir(_EMAIL)
    salah = "000000" if benar != "000000" else "111111"

    for _ in range(4):
        assert (await _verifikasi(client, salah)).json()["kode"] == "KODE_VERIFIKASI_SALAH"
    kelima = await _verifikasi(client, salah)
    assert kelima.json()["kode"] == "KODE_VERIFIKASI_TIDAK_VALID"

    response = await _verifikasi(client, benar)
    assert response.status_code == 400
    assert response.json()["kode"] == "KODE_VERIFIKASI_TIDAK_VALID"
    assert await db_session.scalar(select(Pengguna).where(Pengguna.email == _EMAIL)) is None
    # Baris tetap ada (hash kode kosong) agar hitungan permintaan per jam tidak ter-reset.
    assert (await _baris(db_session)).kode_hash is None


async def test_kode_kedaluwarsa_setelah_10_menit(
    client: AsyncClient, db_session: AsyncSession
) -> None:
    await client.post("/api/auth/daftar", json=_DATA)
    kode = kode_terakhir(_EMAIL)

    await _geser_waktu(db_session, minutes=10, seconds=1)
    response = await _verifikasi(client, kode)

    assert response.status_code == 400
    assert response.json()["kode"] == "KODE_VERIFIKASI_TIDAK_VALID"


async def test_verifikasi_tanpa_permintaan_kode_ditolak(client: AsyncClient) -> None:
    response = await _verifikasi(client, "123456")

    assert response.status_code == 400
    assert response.json()["kode"] == "KODE_VERIFIKASI_TIDAK_VALID"


@pytest.mark.parametrize("kode", ["12345", "1234567", "abcdef", "12 456", ""])
async def test_kode_harus_6_digit_angka(client: AsyncClient, kode: str) -> None:
    response = await _verifikasi(client, kode)

    assert response.status_code == 422
    assert response.json()["kode"] == "VALIDASI_GAGAL"


async def test_kirim_ulang_dalam_60_detik_ditolak_lalu_diterima_dan_menggantikan_kode_lama(
    client: AsyncClient, db_session: AsyncSession
) -> None:
    await client.post("/api/auth/daftar", json=_DATA)
    lama = kode_terakhir(_EMAIL)

    terlalu_cepat = await client.post("/api/auth/kirim-ulang-kode", json={"email": _EMAIL})
    assert terlalu_cepat.status_code == 429
    assert terlalu_cepat.json()["kode"] == "KODE_VERIFIKASI_TERLALU_SERING"
    assert len(KOTAK_KODE) == 1

    await _geser_waktu(db_session, seconds=61)
    response = await client.post("/api/auth/kirim-ulang-kode", json={"email": _EMAIL})
    assert response.status_code == 200
    assert len(KOTAK_KODE) == 2
    baru = kode_terakhir(_EMAIL)

    if baru != lama:
        assert (await _verifikasi(client, lama)).json()["kode"] == "KODE_VERIFIKASI_SALAH"
    assert (await _verifikasi(client, baru)).status_code == 201


async def test_kirim_ulang_tanpa_data_tertunda_ditolak(client: AsyncClient) -> None:
    response = await client.post("/api/auth/kirim-ulang-kode", json={"email": _EMAIL})

    assert response.status_code == 400
    assert response.json()["kode"] == "KODE_VERIFIKASI_TIDAK_VALID"
    assert KOTAK_KODE == []


async def test_maksimal_5_permintaan_kode_per_email_per_jam(
    client: AsyncClient, db_session: AsyncSession
) -> None:
    await client.post("/api/auth/daftar", json=_DATA)
    for _ in range(4):
        await _geser_waktu(db_session, seconds=61)
        assert (
            await client.post("/api/auth/kirim-ulang-kode", json={"email": _EMAIL})
        ).status_code == 200
    assert len(KOTAK_KODE) == 5

    await _geser_waktu(db_session, seconds=61)
    keenam = await client.post("/api/auth/kirim-ulang-kode", json={"email": _EMAIL})

    assert keenam.status_code == 429
    assert keenam.json()["kode"] == "KODE_VERIFIKASI_TERLALU_SERING"
    assert len(KOTAK_KODE) == 5

    # Setelah jendela satu jam lewat, permintaan diterima lagi.
    await _geser_waktu(db_session, hours=1)
    assert (
        await client.post("/api/auth/kirim-ulang-kode", json={"email": _EMAIL})
    ).status_code == 200


async def test_batas_per_jam_tidak_bisa_dihindari_dengan_kode_hangus_atau_daftar_ulang(
    client: AsyncClient, db_session: AsyncSession
) -> None:
    await client.post("/api/auth/daftar", json=_DATA)
    for _ in range(4):
        await _geser_waktu(db_session, seconds=61)
        await client.post("/api/auth/daftar", json=_DATA)
    assert len(KOTAK_KODE) == 5

    # Kode dihanguskan: baris tetap ada sehingga hitungan jam tidak ter-reset.
    benar = kode_terakhir(_EMAIL)
    salah = "000000" if benar != "000000" else "111111"
    for _ in range(5):
        await _verifikasi(client, salah)
    await _geser_waktu(db_session, seconds=61)

    response = await client.post("/api/auth/daftar", json=_DATA)
    assert response.status_code == 429
    assert len(KOTAK_KODE) == 5


async def test_batas_per_jam_terpisah_per_email(client: AsyncClient) -> None:
    await client.post("/api/auth/daftar", json=_DATA)

    response = await client.post("/api/auth/daftar", json={**_DATA, "email": "ani@contoh.com"})

    assert response.status_code == 200
    assert len(KOTAK_KODE) == 2


async def test_daftar_ulang_dengan_email_sama_menimpa_data_tertunda(
    client: AsyncClient, db_session: AsyncSession
) -> None:
    await client.post("/api/auth/daftar", json=_DATA)
    await _geser_waktu(db_session, seconds=61)
    await client.post("/api/auth/daftar", json={**_DATA, "nama": "Nama Baru"})

    response = await _verifikasi(client, kode_terakhir(_EMAIL))

    assert response.status_code == 201
    assert response.json()["nama"] == "Nama Baru"


async def test_email_gagal_terkirim_tidak_menyimpan_apa_pun(
    client: AsyncClient, db_session: AsyncSession, monkeypatch: pytest.MonkeyPatch
) -> None:
    async def _gagal(email_tujuan: str, kode: str) -> None:
        raise email_service.EmailGagalTerkirim

    monkeypatch.setattr(email_service, "kirim_email_kode_verifikasi", _gagal)

    response = await client.post("/api/auth/daftar", json=_DATA)

    assert response.status_code == 502
    assert response.json()["kode"] == "EMAIL_VERIFIKASI_GAGAL_TERKIRIM"
    assert await _baris(db_session) is None
    assert await db_session.scalar(select(Pengguna).where(Pengguna.email == _EMAIL)) is None


async def test_email_gagal_saat_kirim_ulang_mempertahankan_kode_lama(
    client: AsyncClient, db_session: AsyncSession, monkeypatch: pytest.MonkeyPatch
) -> None:
    await client.post("/api/auth/daftar", json=_DATA)
    lama = kode_terakhir(_EMAIL)
    await _geser_waktu(db_session, seconds=61)

    async def _gagal(email_tujuan: str, kode: str) -> None:
        raise email_service.EmailGagalTerkirim

    monkeypatch.setattr(email_service, "kirim_email_kode_verifikasi", _gagal)
    response = await client.post("/api/auth/kirim-ulang-kode", json={"email": _EMAIL})

    assert response.status_code == 502
    baris = await _baris(db_session)
    assert baris.kode_hash == hash_refresh_token(lama)
    assert baris.jumlah_permintaan == 1


async def _sisipkan_baris(db: AsyncSession, email: str, **selisih) -> None:
    lampau = datetime.now(UTC) - timedelta(**selisih)
    db.add(
        VerifikasiPendaftaran(
            email=email,
            nama="Lama",
            password_hash="hash",
            kode_hash=hash_refresh_token("123456"),
            kode_dibuat_pada=lampau,
            percobaan_salah=0,
            jumlah_permintaan=5,
            jendela_mulai=lampau,
        )
    )
    await db.commit()


async def test_pembersihan_menghapus_baris_lama_saat_daftar_dan_kirim_ulang(
    client: AsyncClient, db_session: AsyncSession
) -> None:
    await _sisipkan_baris(db_session, "lama1@contoh.com", hours=25)
    await _sisipkan_baris(db_session, "lama2@contoh.com", hours=25)

    await client.post("/api/auth/daftar", json=_DATA)
    assert await _baris(db_session, "lama1@contoh.com") is None
    assert await _baris(db_session, "lama2@contoh.com") is None
    assert await _baris(db_session, _EMAIL) is not None

    await _sisipkan_baris(db_session, "lama3@contoh.com", days=3)
    await _geser_waktu(db_session, seconds=61)
    await client.post("/api/auth/kirim-ulang-kode", json={"email": _EMAIL})
    assert await _baris(db_session, "lama3@contoh.com") is None


async def test_pembersihan_tidak_menghapus_baris_yang_belum_memenuhi_ketiga_syarat(
    client: AsyncClient, db_session: AsyncSession
) -> None:
    # Kode sudah kedaluwarsa dan jendela jam lewat, tetapi aktif kurang dari 24 jam.
    await _sisipkan_baris(db_session, "belum24@contoh.com", hours=23)
    # Aktif baru saja: kode masih berlaku.
    await _sisipkan_baris(db_session, "baru@contoh.com", minutes=2)

    await client.post("/api/auth/daftar", json=_DATA)

    assert await _baris(db_session, "belum24@contoh.com") is not None
    assert await _baris(db_session, "baru@contoh.com") is not None


async def test_pembersihan_tidak_merusak_batas_5_per_jam_pada_baris_aktif(
    client: AsyncClient, db_session: AsyncSession
) -> None:
    await client.post("/api/auth/daftar", json=_DATA)
    for _ in range(4):
        await _geser_waktu(db_session, seconds=61)
        await client.post("/api/auth/daftar", json=_DATA)
    # Baris lama milik email lain dibersihkan, tetapi baris _EMAIL (aktif) tetap
    # dan batasnya tetap berlaku.
    await _sisipkan_baris(db_session, "lama@contoh.com", hours=30)
    await _geser_waktu(db_session, seconds=61)

    response = await client.post("/api/auth/daftar", json=_DATA)

    assert response.status_code == 429
    assert await _baris(db_session, "lama@contoh.com") is None
    assert (await _baris(db_session)).jumlah_permintaan == 5
