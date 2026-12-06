export const REGEX_EMAIL = /^[^@\s]+@[^@\s.]+(\.[^@\s.]+)+$/;

const encoder = new TextEncoder();

// Rentang harus identik dengan _POLA_EMOJI di backend/app/services/soal.py.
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
