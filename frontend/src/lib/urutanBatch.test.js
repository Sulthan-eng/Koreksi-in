import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  pengumumanBatchDipindahkan,
  urutkanDaftarBatch,
} from "./urutanBatch.js";

describe("urutkanDaftarBatch", () => {
  it("mengembalikan larik kosong untuk daftar kosong", () => {
    const asal = [];
    const hasil = urutkanDaftarBatch(asal);

    assert.deepEqual(hasil, []);
    assert.notEqual(hasil, asal);
  });

  it("mempertahankan urutan masuk jika semua batch berstatus Aktif", () => {
    const asal = [
      { id_batch: "b3", nama_batch: "Batch 3", status: "aktif" },
      { id_batch: "b2", nama_batch: "Batch 2", status: "aktif" },
      { id_batch: "b1", nama_batch: "Batch 1", status: "aktif" },
    ];
    const salinanAwal = asal.map((item) => ({ ...item }));
    const hasil = urutkanDaftarBatch(asal);

    assert.notEqual(hasil, asal);
    assert.deepEqual(asal, salinanAwal);
    assert.deepEqual(
      hasil.map((item) => item.id_batch),
      ["b3", "b2", "b1"],
    );
  });

  it("mempertahankan urutan masuk jika semua batch berstatus Selesai", () => {
    const asal = [
      { id_batch: "b3", nama_batch: "Batch 3", status: "selesai" },
      { id_batch: "b2", nama_batch: "Batch 2", status: "selesai" },
      { id_batch: "b1", nama_batch: "Batch 1", status: "selesai" },
    ];
    const hasil = urutkanDaftarBatch(asal);

    assert.notEqual(hasil, asal);
    assert.deepEqual(
      hasil.map((item) => item.id_batch),
      ["b3", "b2", "b1"],
    );
  });

  it("menempatkan semua batch Aktif di atas dan Selesai di bawah sambil mempertahankan urutan masuk di tiap kelompok", () => {
    const asal = [
      { id_batch: "s-baru", nama_batch: "UTS Selesai Baru", status: "selesai" },
      { id_batch: "a-baru", nama_batch: "UAS Aktif Baru", status: "aktif" },
      { id_batch: "s-tengah", nama_batch: "Kuis Selesai", status: "selesai" },
      { id_batch: "a-lama", nama_batch: "Tugas Aktif Lama", status: "aktif" },
      {
        id_batch: "s-lama",
        nama_batch: "Tugas Selesai Lama",
        status: "selesai",
      },
    ];
    const salinanAwal = asal.map((item) => ({ ...item }));
    const hasil = urutkanDaftarBatch(asal);

    assert.notEqual(hasil, asal);
    assert.deepEqual(asal, salinanAwal);
    assert.deepEqual(
      hasil.map((item) => item.id_batch),
      ["a-baru", "a-lama", "s-baru", "s-tengah", "s-lama"],
    );
  });
});

describe("pengumumanBatchDipindahkan", () => {
  it("mengembalikan pengumuman gabungan saat batch baru diselesaikan", () => {
    assert.equal(
      pengumumanBatchDipindahkan("UTS Biologi", true),
      "Batch UTS Biologi berhasil diselesaikan dan dipindahkan ke bagian bawah daftar.",
    );
  });

  it("mengembalikan pengumuman perpindahan saat batch sudah selesai sebelumnya", () => {
    assert.equal(
      pengumumanBatchDipindahkan("UTS Biologi"),
      "Batch UTS Biologi dipindahkan ke bagian bawah daftar.",
    );
  });

  it("mengembalikan string kosong jika nama batch kosong", () => {
    assert.equal(pengumumanBatchDipindahkan(""), "");
    assert.equal(pengumumanBatchDipindahkan("", true), "");
  });
});
