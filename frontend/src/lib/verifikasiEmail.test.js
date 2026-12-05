import { test } from "node:test";
import {
  strictEqual,
  notStrictEqual,
  deepStrictEqual,
} from "node:assert/strict";
import { PESAN_KODE, pesanUntukKode } from "../api/pesan.js";
import {
  bacaStatusVerifikasi,
  labelKirimUlangKode,
  kodeVerifikasiLengkap,
  bersihkanKodeVerifikasi,
} from "./verifikasiEmail.js";

test("bacaStatusVerifikasi - null untuk nilai kosong, bukan JSON, atau bentuk salah", () => {
  strictEqual(bacaStatusVerifikasi(null, 0), null);
  strictEqual(bacaStatusVerifikasi("", 0), null);
  strictEqual(bacaStatusVerifikasi("bukan json", 0), null);
  strictEqual(bacaStatusVerifikasi('{"email":"","waktuBerakhir":1}', 0), null);
  strictEqual(bacaStatusVerifikasi('{"email":"a@b.id"}', 0), null);
});

test("bacaStatusVerifikasi - mengembalikan sisa detik saat hitung mundur berjalan", () => {
  const nilai = JSON.stringify({ email: "a@b.id", waktuBerakhir: 30_000 });
  deepStrictEqual(bacaStatusVerifikasi(nilai, 0), {
    email: "a@b.id",
    sisaDetik: 30,
    waktuBerakhir: 30_000,
  });
});

test("bacaStatusVerifikasi - tetap mengembalikan email dengan sisa 0 setelah hitung mundur habis", () => {
  const nilai = JSON.stringify({ email: "a@b.id", waktuBerakhir: 1_000 });
  deepStrictEqual(bacaStatusVerifikasi(nilai, 9_000), {
    email: "a@b.id",
    sisaDetik: 0,
    waktuBerakhir: 1_000,
  });
});

test("labelKirimUlangKode - memuat hitung mundur hanya saat masih berjalan", () => {
  strictEqual(labelKirimUlangKode(58), "Kirim ulang kode (58 dtk)");
  strictEqual(labelKirimUlangKode(0), "Kirim ulang kode");
});

test("kodeVerifikasiLengkap - hanya 6 digit angka", () => {
  strictEqual(kodeVerifikasiLengkap("123456"), true);
  strictEqual(kodeVerifikasiLengkap("12345"), false);
  strictEqual(kodeVerifikasiLengkap("1234567"), false);
  strictEqual(kodeVerifikasiLengkap("12345a"), false);
});

test("bersihkanKodeVerifikasi - membuang non-angka dan memotong 6 digit", () => {
  strictEqual(bersihkanKodeVerifikasi("12 34-56789"), "123456");
  strictEqual(bersihkanKodeVerifikasi("abc"), "");
});

test("pesanUntukKode - memetakan empat kode galat verifikasi email sesuai SPEC bagian 10 (tidak jatuh ke UMUM)", () => {
  const harapan = [
    ["KODE_VERIFIKASI_SALAH", "Kode verifikasi tidak sesuai."],
    [
      "KODE_VERIFIKASI_TIDAK_VALID",
      "Kode tidak berlaku atau sudah kedaluwarsa. Kirim ulang kode.",
    ],
    [
      "KODE_VERIFIKASI_TERLALU_SERING",
      "Terlalu sering meminta kode. Coba lagi beberapa saat lagi.",
    ],
    [
      "EMAIL_VERIFIKASI_GAGAL_TERKIRIM",
      "Kode verifikasi gagal dikirim. Coba lagi beberapa saat lagi.",
    ],
  ];

  for (const [kode, pesanHarapan] of harapan) {
    const hasil = pesanUntukKode(kode);
    notStrictEqual(hasil, PESAN_KODE.UMUM);
    strictEqual(hasil, pesanHarapan);
  }
});
