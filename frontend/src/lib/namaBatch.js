import { PESAN_KODE } from "../api/pesan.js";

export const MAKS_PANJANG_NAMA_BATCH = 100;

export function siapkanSimpanNamaBatch(namaInput, namaAwal) {
  const inputTeks = typeof namaInput === "string" ? namaInput : "";
  const namaBersih = inputTeks.trim();
  if (namaBersih === "") {
    return { status: "galat", pesan: PESAN_KODE.NAMA_BATCH_KOSONG };
  }
  if (Array.from(namaBersih).length > MAKS_PANJANG_NAMA_BATCH) {
    return { status: "galat", pesan: PESAN_KODE.VALIDASI_GAGAL };
  }
  if (namaBersih === namaAwal) {
    return { status: "tidak_berubah" };
  }
  return { status: "simpan", nama_batch: namaBersih };
}

export function pesanGalatUbahNamaBatch(error) {
  if (error?.kode === "NAMA_BATCH_KOSONG") {
    return PESAN_KODE.NAMA_BATCH_KOSONG;
  }
  return PESAN_KODE.GAGAL_UBAH_NAMA_BATCH;
}
