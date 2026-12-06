export const REGEX_EMAIL = /^[^@\s]+@[^@\s.]+(\.[^@\s.]+)+$/;

const encoder = new TextEncoder();

// Rentang emoji sengaja sempit, selaras dengan backend (_POLA_EMOJI di
// backend/app/services/soal.py): hanya blok piktograf U+1F000-U+1FAFF,
// penanda presentasi emoji (FE0F), ZWJ (200D), keycap (20E3), dan titik
// eksplisit yang sering dipakai sebagai emoji teks. TIDAK memakai blok
// U+2600-U+27BF atau U+2B00-U+2BFF secara penuh karena memuat simbol sah
// soal biologi/kimia/fisika seperti ♂ ♀ ✓ ✕ ☉ ⚛ ➔.
const POLA_EMOJI =
  /[\u{1F000}-\u{1FAFF}\u{2728}\u{2B50}\u{2705}\u{274C}\u{2764}]|\u{FE0F}|\u{200D}|\u{20E3}/u;

export function validasiTanpaEmoji(teks) {
  if (POLA_EMOJI.test(teks)) {
    return "KUNCI_MENGANDUNG_EMOJI";
  }
  return null;
}

export function validasiPanjangNama(nama) {
  if (Array.from(nama).length > 100) {
    return "NAMA_TERLALU_PANJANG";
  }
  return null;
}

export function validasiPanjangEmail(email) {
  if (Array.from(email).length > 255) {
    return "EMAIL_TERLALU_PANJANG";
  }
  return null;
}

export function validasiPanjangPassword(password) {
  const panjangByte = encoder.encode(password).length;
  if (panjangByte < 8) {
    return "PASSWORD_TERLALU_PENDEK";
  }
  if (panjangByte > 72) {
    return "PASSWORD_TERLALU_PANJANG";
  }
  return null;
}
