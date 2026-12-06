import { permintaan, setAccessToken } from "./klien.js";

export async function daftar({ nama, email, password }) {
  return permintaan("/api/auth/daftar", {
    method: "POST",
    body: { nama, email, password },
    autentikasi: false,
  });
}

export async function masuk({ email, password }) {
  const hasil = await permintaan("/api/auth/masuk", {
    method: "POST",
    body: { email, password },
    autentikasi: false,
    sertakanKredensial: true,
  });
  setAccessToken(hasil.access_token);
  return hasil;
}

export async function refresh() {
  try {
    const hasil = await permintaan("/api/auth/refresh", {
      method: "POST",
      autentikasi: false,
      sertakanKredensial: true,
    });
    setAccessToken(hasil.access_token);
    return hasil;
  } catch (error) {
    setAccessToken(null);
    throw error;
  }
}

export async function keluar() {
  try {
    await permintaan("/api/auth/keluar", {
      method: "POST",
      autentikasi: false,
      sertakanKredensial: true,
    });
  } finally {
    setAccessToken(null);
  }
}

export async function saya() {
  return permintaan("/api/auth/saya");
}

export async function lupaPassword({ email }) {
  return permintaan("/api/auth/lupa-password", {
    method: "POST",
    body: { email },
    autentikasi: false,
  });
}

export async function aturUlangPassword({ token, password_baru }) {
  return permintaan("/api/auth/atur-ulang-password", {
    method: "POST",
    body: { token, password_baru },
    autentikasi: false,
  });
}

export async function periksaTokenReset({ token }) {
  return permintaan("/api/auth/periksa-token-reset", {
    method: "POST",
    body: { token },
    autentikasi: false,
  });
}

export async function ubahProfil({ nama }) {
  return permintaan("/api/auth/profil", {
    method: "PATCH",
    body: { nama },
  });
}

export async function gantiPassword({
  password_lama,
  password_baru,
  konfirmasi_password_baru,
}) {
  return permintaan("/api/auth/ganti-password", {
    method: "POST",
    body: { password_lama, password_baru, konfirmasi_password_baru },
  });
}

export async function verifikasiEmail({ email, kode }) {
  return permintaan("/api/auth/verifikasi-email", {
    method: "POST",
    body: { email, kode },
    autentikasi: false,
  });
}

export async function kirimUlangKode({ email }) {
  return permintaan("/api/auth/kirim-ulang-kode", {
    method: "POST",
    body: { email },
    autentikasi: false,
  });
}
