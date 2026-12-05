from httpx import AsyncClient

# Diisi fixture autouse `_email_kode_verifikasi_palsu` (conftest.py): pasangan
# (email_tujuan, kode) untuk setiap email kode verifikasi yang "terkirim".
KOTAK_KODE: list[tuple[str, str]] = []


def kode_terakhir(email: str) -> str:
    return next(kode for tujuan, kode in reversed(KOTAK_KODE) if tujuan == email)


async def daftar_terverifikasi(client: AsyncClient, data: dict) -> None:
    """Registrasi dua langkah lengkap (minta kode lalu verifikasi) untuk setup test."""
    respons = await client.post("/api/auth/daftar", json=data)
    assert respons.status_code == 200, respons.text
    email = respons.json()["email"]
    respons = await client.post(
        "/api/auth/verifikasi-email", json={"email": email, "kode": kode_terakhir(email)}
    )
    assert respons.status_code == 201, respons.text
