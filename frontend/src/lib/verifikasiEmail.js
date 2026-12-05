import { sisaDetik } from "./lupaPassword.js";

export const KUNCI_SESSION_STORAGE_VERIFIKASI_EMAIL = "verifikasiEmail.status";

export function bacaStatusVerifikasi(nilaiMentah, sekarang) {
  if (typeof nilaiMentah !== "string" || nilaiMentah === "") {
    return null;
  }

  let data;
  try {
    data = JSON.parse(nilaiMentah);
  } catch {
    return null;
  }

  if (
    data === null ||
    typeof data !== "object" ||
    typeof data.email !== "string" ||
    data.email === "" ||
    typeof data.waktuBerakhir !== "number" ||
    !Number.isFinite(data.waktuBerakhir)
  ) {
    return null;
  }

  // Berbeda dari Lupa Password: status tetap dikembalikan setelah hitung mundur
  // habis (sisaDetik 0), karena email tujuan masih dibutuhkan untuk verifikasi.
  return {
    email: data.email,
    sisaDetik: sisaDetik(data.waktuBerakhir, sekarang),
    waktuBerakhir: data.waktuBerakhir,
  };
}

export function labelKirimUlangKode(sisaDetikTersisa) {
  return sisaDetikTersisa > 0
    ? `Kirim ulang kode (${sisaDetikTersisa} dtk)`
    : "Kirim ulang kode";
}

export function kodeVerifikasiLengkap(kode) {
  return /^[0-9]{6}$/.test(kode);
}

export function bersihkanKodeVerifikasi(nilai) {
  return nilai.replace(/\D/g, "").slice(0, 6);
}
