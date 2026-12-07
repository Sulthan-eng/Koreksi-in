import uuid
from datetime import UTC, datetime, timedelta

from httpx import AsyncClient
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.batch import Batch
from app.models.enums import StatusBatch, StatusLangganan, StatusProses
from app.models.file_jawaban import FileJawaban
from app.models.pengguna import Pengguna
from app.services.langganan import BATAS_PER_JENIS_AKUN
from tests.helpers import daftar_terverifikasi

_FREE = BATAS_PER_JENIS_AKUN[StatusLangganan.FREE]
_PRO = BATAS_PER_JENIS_AKUN[StatusLangganan.PRO]

_DAFTAR = {"nama": "Budi Santoso", "email": "budi@contoh.com", "password": "rahasia123"}


async def _daftar_dan_masuk(client: AsyncClient, email: str = "budi@contoh.com") -> dict:
    await daftar_terverifikasi(client, {**_DAFTAR, "email": email})
    response = await client.post("/api/auth/masuk", json={"email": email, "password": "rahasia123"})
    return response.json()


async def _token(client: AsyncClient, email: str = "budi@contoh.com") -> str:
    hasil = await _daftar_dan_masuk(client, email)
    return hasil["access_token"]


def _auth(token: str) -> dict:
    return {"Authorization": f"Bearer {token}"}


async def _set_langganan(
    db_session: AsyncSession,
    email: str,
    status: StatusLangganan,
    masa_berlaku_pro: datetime | None = None,
) -> None:
    pengguna = await db_session.scalar(select(Pengguna).where(Pengguna.email == email))
    pengguna.status_langganan = status
    pengguna.masa_berlaku_pro = masa_berlaku_pro
    await db_session.commit()


async def _buat_batch(
    db_session: AsyncSession,
    email: str,
    status: StatusBatch = StatusBatch.AKTIF,
    nama_batch: str = "Batch",
    dibuat_pada: datetime | None = None,
) -> uuid.UUID:
    pengguna = await db_session.scalar(select(Pengguna).where(Pengguna.email == email))
    batch = Batch(id_pengguna=pengguna.id_pengguna, nama_batch=nama_batch, status=status)
    if dibuat_pada is not None:
        batch.dibuat_pada = dibuat_pada
    db_session.add(batch)
    await db_session.commit()
    return batch.id_batch


async def _isi_file_jawaban(
    db_session: AsyncSession, id_batch: uuid.UUID, status_list: list[StatusProses]
) -> None:
    db_session.add_all(
        [
            FileJawaban(
                id_batch=id_batch,
                nama_peserta_didik=f"Peserta {i + 1}",
                path=f"uploads/{id_batch}/{i + 1}.png",
                status_proses=status,
            )
            for i, status in enumerate(status_list)
        ]
    )
    await db_session.commit()


async def test_ringkasan_free_tanpa_batch(client: AsyncClient, db_session: AsyncSession) -> None:
    token = await _token(client)

    response = await client.get("/api/ringkasan", headers=_auth(token))

    assert response.status_code == 200
    assert response.json() == {
        "total_batch": 0,
        "peserta_didik_dikoreksi": 0,
        "sisa_slot_batch_aktif": _FREE.maks_batch_aktif,
        "sisa_slot_jawaban": _FREE.maks_jawaban_per_batch,
    }


async def test_ringkasan_free_batch_aktif_dengan_status_campuran(
    client: AsyncClient, db_session: AsyncSession
) -> None:
    token = await _token(client)
    id_batch = await _buat_batch(db_session, "budi@contoh.com")
    await _isi_file_jawaban(
        db_session,
        id_batch,
        [StatusProses.DIPROSES, StatusProses.SELESAI, StatusProses.SELESAI, StatusProses.GAGAL],
    )

    response = await client.get("/api/ringkasan", headers=_auth(token))

    assert response.status_code == 200
    assert response.json() == {
        "total_batch": 1,
        "peserta_didik_dikoreksi": 2,
        "sisa_slot_batch_aktif": _FREE.maks_batch_aktif - 1,
        "sisa_slot_jawaban": _FREE.maks_jawaban_per_batch - 4,
    }


async def test_ringkasan_batch_selesai_tetap_terhitung(
    client: AsyncClient, db_session: AsyncSession
) -> None:
    token = await _token(client)
    id_batch = await _buat_batch(db_session, "budi@contoh.com", status=StatusBatch.SELESAI)
    await _isi_file_jawaban(
        db_session, id_batch, [StatusProses.SELESAI, StatusProses.SELESAI, StatusProses.GAGAL]
    )

    response = await client.get("/api/ringkasan", headers=_auth(token))

    assert response.status_code == 200
    body = response.json()
    assert body["total_batch"] == 1
    assert body["peserta_didik_dikoreksi"] == 2
    # Tidak ada batch Aktif: sisa slot jawaban penuh, bukan dari batch Selesai ini.
    assert body["sisa_slot_batch_aktif"] == _FREE.maks_batch_aktif
    assert body["sisa_slot_jawaban"] == _FREE.maks_jawaban_per_batch


async def test_ringkasan_pro_slot_batch_aktif_null_tapi_slot_jawaban_angka(
    client: AsyncClient, db_session: AsyncSession
) -> None:
    token = await _token(client)
    await _set_langganan(
        db_session, "budi@contoh.com", StatusLangganan.PRO, datetime.now(UTC) + timedelta(days=30)
    )
    id_batch = await _buat_batch(db_session, "budi@contoh.com")
    await _isi_file_jawaban(db_session, id_batch, [StatusProses.SELESAI])

    response = await client.get("/api/ringkasan", headers=_auth(token))

    assert response.status_code == 200
    assert response.json() == {
        "total_batch": 1,
        "peserta_didik_dikoreksi": 1,
        "sisa_slot_batch_aktif": None,
        "sisa_slot_jawaban": _PRO.maks_jawaban_per_batch - 1,
    }


async def test_ringkasan_pro_tanpa_batch_aktif_slot_jawaban_penuh(
    client: AsyncClient, db_session: AsyncSession
) -> None:
    token = await _token(client)
    await _set_langganan(
        db_session, "budi@contoh.com", StatusLangganan.PRO, datetime.now(UTC) + timedelta(days=30)
    )
    await _buat_batch(db_session, "budi@contoh.com", status=StatusBatch.SELESAI)

    response = await client.get("/api/ringkasan", headers=_auth(token))

    assert response.status_code == 200
    body = response.json()
    assert body["sisa_slot_batch_aktif"] is None
    assert body["sisa_slot_jawaban"] == _PRO.maks_jawaban_per_batch


async def test_ringkasan_pro_beberapa_batch_aktif_slot_jawaban_dijumlahkan(
    client: AsyncClient, db_session: AsyncSession
) -> None:
    token = await _token(client)
    await _set_langganan(
        db_session, "budi@contoh.com", StatusLangganan.PRO, datetime.now(UTC) + timedelta(days=30)
    )
    id_batch_penuh = await _buat_batch(db_session, "budi@contoh.com", nama_batch="Penuh")
    id_batch_setengah = await _buat_batch(db_session, "budi@contoh.com", nama_batch="Setengah")
    await _buat_batch(db_session, "budi@contoh.com", nama_batch="Kosong")
    await _isi_file_jawaban(
        db_session, id_batch_penuh, [StatusProses.SELESAI] * _PRO.maks_jawaban_per_batch
    )
    await _isi_file_jawaban(db_session, id_batch_setengah, [StatusProses.SELESAI] * 20)

    response = await client.get("/api/ringkasan", headers=_auth(token))

    assert response.status_code == 200
    body = response.json()
    assert body["total_batch"] == 3
    assert body["sisa_slot_batch_aktif"] is None
    # Penuh: 0, setengah: 50 - 20 = 30, kosong: 50. Total: 0 + 30 + 50 = 80.
    assert body["sisa_slot_jawaban"] == 0 + 30 + _PRO.maks_jawaban_per_batch


async def test_ringkasan_pro_kedaluwarsa_diperlakukan_free(
    client: AsyncClient, db_session: AsyncSession
) -> None:
    token = await _token(client)
    await _set_langganan(
        db_session, "budi@contoh.com", StatusLangganan.PRO, datetime.now(UTC) - timedelta(seconds=1)
    )
    await _buat_batch(db_session, "budi@contoh.com")

    response = await client.get("/api/ringkasan", headers=_auth(token))

    assert response.status_code == 200
    body = response.json()
    assert body["sisa_slot_batch_aktif"] == _FREE.maks_batch_aktif - 1
    assert body["sisa_slot_jawaban"] == _FREE.maks_jawaban_per_batch


async def test_ringkasan_dua_batch_aktif_dijumlahkan(
    client: AsyncClient, db_session: AsyncSession
) -> None:
    token = await _token(client)
    await _set_langganan(
        db_session, "budi@contoh.com", StatusLangganan.PRO, datetime.now(UTC) + timedelta(days=30)
    )
    id_batch_penuh = await _buat_batch(db_session, "budi@contoh.com", nama_batch="Penuh")
    id_batch_kosong = await _buat_batch(db_session, "budi@contoh.com", nama_batch="Kosong")
    await _isi_file_jawaban(
        db_session, id_batch_penuh, [StatusProses.SELESAI] * _FREE.maks_jawaban_per_batch
    )

    # Akun turun ke Free dengan 2 batch Aktif sekaligus.
    await _set_langganan(db_session, "budi@contoh.com", StatusLangganan.FREE)

    response = await client.get("/api/ringkasan", headers=_auth(token))

    assert response.status_code == 200
    body = response.json()
    assert body["total_batch"] == 2
    # 2 batch Aktif > batas 1: dijepit ke 0, bukan negatif.
    assert body["sisa_slot_batch_aktif"] == 0
    # Batch penuh menyumbang 0, batch kosong menyumbang penuh: 0 + 15 = 15.
    assert body["sisa_slot_jawaban"] == 0 + _FREE.maks_jawaban_per_batch
    assert id_batch_penuh != id_batch_kosong


async def test_ringkasan_tiga_batch_aktif_campuran_dijumlahkan(
    client: AsyncClient, db_session: AsyncSession
) -> None:
    token = await _token(client)
    await _set_langganan(
        db_session, "budi@contoh.com", StatusLangganan.PRO, datetime.now(UTC) + timedelta(days=30)
    )
    id_batch_penuh = await _buat_batch(db_session, "budi@contoh.com", nama_batch="Penuh")
    id_batch_setengah = await _buat_batch(db_session, "budi@contoh.com", nama_batch="Setengah")
    await _buat_batch(db_session, "budi@contoh.com", nama_batch="Kosong")
    await _isi_file_jawaban(
        db_session, id_batch_penuh, [StatusProses.SELESAI] * _FREE.maks_jawaban_per_batch
    )
    await _isi_file_jawaban(db_session, id_batch_setengah, [StatusProses.SELESAI] * 10)

    # Akun turun ke Free dengan 3 batch Aktif sekaligus.
    await _set_langganan(db_session, "budi@contoh.com", StatusLangganan.FREE)

    response = await client.get("/api/ringkasan", headers=_auth(token))

    assert response.status_code == 200
    body = response.json()
    assert body["total_batch"] == 3
    # Penuh: 0, setengah: 15 - 10 = 5, kosong: 15. Total: 0 + 5 + 15 = 20.
    assert body["sisa_slot_jawaban"] == 0 + 5 + _FREE.maks_jawaban_per_batch


async def test_ringkasan_batch_aktif_melebihi_batas_jawaban_jepit_nol_tidak_pengaruhi_lain(
    client: AsyncClient, db_session: AsyncSession
) -> None:
    token = await _token(client)
    await _set_langganan(
        db_session, "budi@contoh.com", StatusLangganan.PRO, datetime.now(UTC) + timedelta(days=30)
    )
    id_batch_lebih = await _buat_batch(db_session, "budi@contoh.com", nama_batch="Lebih")
    await _buat_batch(db_session, "budi@contoh.com", nama_batch="Kosong")
    await _isi_file_jawaban(
        db_session, id_batch_lebih, [StatusProses.SELESAI] * (_FREE.maks_jawaban_per_batch + 5)
    )

    # Akun turun ke Free: batch "Lebih" sudah melebihi batas jawaban Free.
    await _set_langganan(db_session, "budi@contoh.com", StatusLangganan.FREE)

    response = await client.get("/api/ringkasan", headers=_auth(token))

    assert response.status_code == 200
    # Batch "Lebih" menyumbang 0 (dijepit, bukan negatif), batch "Kosong" tetap penuh.
    assert response.json()["sisa_slot_jawaban"] == 0 + _FREE.maks_jawaban_per_batch


async def test_ringkasan_tidak_termasuk_data_pengajar_lain(
    client: AsyncClient, db_session: AsyncSession
) -> None:
    token_a = await _token(client, "a@contoh.com")
    token_b = await _token(client, "b@contoh.com")
    id_batch_b = await _buat_batch(db_session, "b@contoh.com")
    await _isi_file_jawaban(db_session, id_batch_b, [StatusProses.SELESAI, StatusProses.SELESAI])

    response_a = await client.get("/api/ringkasan", headers=_auth(token_a))
    response_b = await client.get("/api/ringkasan", headers=_auth(token_b))

    assert response_a.json() == {
        "total_batch": 0,
        "peserta_didik_dikoreksi": 0,
        "sisa_slot_batch_aktif": _FREE.maks_batch_aktif,
        "sisa_slot_jawaban": _FREE.maks_jawaban_per_batch,
    }
    assert response_b.json()["total_batch"] == 1
    assert response_b.json()["peserta_didik_dikoreksi"] == 2


async def test_ringkasan_tanpa_token_401(client: AsyncClient) -> None:
    response = await client.get("/api/ringkasan")

    assert response.status_code == 401
