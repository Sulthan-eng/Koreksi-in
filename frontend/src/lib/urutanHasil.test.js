import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  OPSI_URUTAN_HASIL,
  URUTAN_BAWAAN,
  pengumumanUrutan,
  statusHeaderKolom,
  statusKontrolUrutan,
  urutanBerikutnyaDariKolom,
  urutkanHasilKoreksi,
} from "./urutanHasil.js";

const SAMPEL = [
  {
    id_koreksi: "1",
    nama_peserta_didik: "jawa10",
    skor_sistem: 80,
    kategori: "sangat_mirip",
    skor_revisi: null,
  },
  {
    id_koreksi: "2",
    nama_peserta_didik: "Budi Santoso",
    skor_sistem: 65,
    kategori: "cukup_mirip",
    skor_revisi: 70,
  },
  {
    id_koreksi: "3",
    nama_peserta_didik: "jawa2",
    skor_sistem: 80,
    kategori: "sangat_mirip",
    skor_revisi: 90,
  },
  {
    id_koreksi: "4",
    nama_peserta_didik: "andi pratama",
    skor_sistem: 30,
    kategori: "kurang_mirip",
    skor_revisi: 70,
  },
  {
    id_koreksi: "5",
    nama_peserta_didik: "Citra",
    skor_sistem: 95,
    kategori: "sangat_mirip",
    skor_revisi: null,
  },
  {
    id_koreksi: "6",
    nama_peserta_didik: "Dina",
    skor_sistem: 8,
    kategori: "tidak_mirip",
    skor_revisi: 40,
  },
];

describe("OPSI_URUTAN_HASIL", () => {
  it("memuat sembilan opsi sesuai urutan dan label UI.md", () => {
    assert.deepEqual(
      OPSI_URUTAN_HASIL.map((o) => o.label),
      [
        "Default",
        "Nama (A–Z)",
        "Nama (Z–A)",
        "Nilai akhir (tertinggi)",
        "Nilai akhir (terendah)",
        "Skor kemiripan (tertinggi)",
        "Skor kemiripan (terendah)",
        "Kategori (Sangat Mirip dulu)",
        "Kategori (Tidak Mirip dulu)",
      ],
    );
    assert.equal(OPSI_URUTAN_HASIL[0].nilai, URUTAN_BAWAAN);
  });
});

describe("urutkanHasilKoreksi", () => {
  it("tidak mengubah larik asal dan mempertahankan urutan server saat bawaan", () => {
    const salinanAwal = SAMPEL.map((x) => ({ ...x }));
    const hasilBawaan = urutkanHasilKoreksi(SAMPEL, "bawaan");
    const hasilNama = urutkanHasilKoreksi(SAMPEL, "nama_naik");

    assert.notEqual(hasilBawaan, SAMPEL);
    assert.notEqual(hasilNama, SAMPEL);
    assert.deepEqual(SAMPEL, salinanAwal);
    assert.deepEqual(
      hasilBawaan.map((x) => x.id_koreksi),
      ["1", "2", "3", "4", "5", "6"],
    );
  });

  it("mengurutkan nama secara natural bahasa Indonesia dan tidak peka huruf besar-kecil", () => {
    const naik = urutkanHasilKoreksi(SAMPEL, "nama_naik");
    assert.deepEqual(
      naik.map((x) => x.nama_peserta_didik),
      ["andi pratama", "Budi Santoso", "Citra", "Dina", "jawa2", "jawa10"],
    );

    const turun = urutkanHasilKoreksi(SAMPEL, "nama_turun");
    assert.deepEqual(
      turun.map((x) => x.nama_peserta_didik),
      ["jawa10", "jawa2", "Dina", "Citra", "Budi Santoso", "andi pratama"],
    );
  });

  it("mengurutkan kategori menurut tingkat kemiripan (bukan abjad) dengan seri menurut nama A–Z", () => {
    const terbaik = urutkanHasilKoreksi(SAMPEL, "kategori_terbaik");
    assert.deepEqual(
      terbaik.map((x) => [x.kategori, x.nama_peserta_didik]),
      [
        ["sangat_mirip", "Citra"],
        ["sangat_mirip", "jawa2"],
        ["sangat_mirip", "jawa10"],
        ["cukup_mirip", "Budi Santoso"],
        ["kurang_mirip", "andi pratama"],
        ["tidak_mirip", "Dina"],
      ],
    );

    const terendah = urutkanHasilKoreksi(SAMPEL, "kategori_terendah");
    assert.deepEqual(
      terendah.map((x) => [x.kategori, x.nama_peserta_didik]),
      [
        ["tidak_mirip", "Dina"],
        ["kurang_mirip", "andi pratama"],
        ["cukup_mirip", "Budi Santoso"],
        ["sangat_mirip", "Citra"],
        ["sangat_mirip", "jawa2"],
        ["sangat_mirip", "jawa10"],
      ],
    );
  });

  it("meletakkan Nilai Akhir kosong selalu terakhir di arah tertinggi maupun terendah, dengan seri menurut nama A–Z", () => {
    const tertinggi = urutkanHasilKoreksi(SAMPEL, "nilai_akhir_turun");
    assert.deepEqual(
      tertinggi.map((x) => [x.skor_revisi, x.nama_peserta_didik]),
      [
        [90, "jawa2"],
        [70, "andi pratama"],
        [70, "Budi Santoso"],
        [40, "Dina"],
        [null, "Citra"],
        [null, "jawa10"],
      ],
    );

    const terendah = urutkanHasilKoreksi(SAMPEL, "nilai_akhir_naik");
    assert.deepEqual(
      terendah.map((x) => [x.skor_revisi, x.nama_peserta_didik]),
      [
        [40, "Dina"],
        [70, "andi pratama"],
        [70, "Budi Santoso"],
        [90, "jawa2"],
        [null, "Citra"],
        [null, "jawa10"],
      ],
    );
  });

  it("mengurutkan Skor Kemiripan menurut angka dengan seri menurut nama A–Z dan nilai kosong terakhir", () => {
    const denganNull = [
      ...SAMPEL,
      {
        id_koreksi: "7",
        nama_peserta_didik: "Ayu",
        skor_sistem: null,
        kategori: null,
        skor_revisi: null,
      },
    ];

    const tertinggi = urutkanHasilKoreksi(denganNull, "skor_turun");
    assert.deepEqual(
      tertinggi.map((x) => [x.skor_sistem, x.nama_peserta_didik]),
      [
        [95, "Citra"],
        [80, "jawa2"],
        [80, "jawa10"],
        [65, "Budi Santoso"],
        [30, "andi pratama"],
        [8, "Dina"],
        [null, "Ayu"],
      ],
    );

    const terendah = urutkanHasilKoreksi(denganNull, "skor_naik");
    assert.deepEqual(
      terendah.map((x) => [x.skor_sistem, x.nama_peserta_didik]),
      [
        [8, "Dina"],
        [30, "andi pratama"],
        [65, "Budi Santoso"],
        [80, "jawa2"],
        [80, "jawa10"],
        [95, "Citra"],
        [null, "Ayu"],
      ],
    );
  });

  it("langsung menempatkan baris pada posisi baru setelah nilai akhir atau skor diperbarui", () => {
    const sesudahSimpan = SAMPEL.map((baris) =>
      baris.id_koreksi === "4" ? { ...baris, skor_revisi: 99 } : baris,
    );
    const terurut = urutkanHasilKoreksi(sesudahSimpan, "nilai_akhir_turun");
    assert.equal(terurut[0].id_koreksi, "4");
    assert.equal(terurut[0].skor_revisi, 99);
  });
});

describe("urutanBerikutnyaDariKolom dan statusHeaderKolom", () => {
  it("memulai arah awal yang benar saat klik pertama tiap kolom", () => {
    assert.equal(urutanBerikutnyaDariKolom("bawaan", "nama"), "nama_naik");
    assert.equal(urutanBerikutnyaDariKolom("bawaan", "skor"), "skor_turun");
    assert.equal(
      urutanBerikutnyaDariKolom("bawaan", "kategori"),
      "kategori_terbaik",
    );
    assert.equal(
      urutanBerikutnyaDariKolom("bawaan", "nilai_akhir"),
      "nilai_akhir_turun",
    );
  });

  it("membalik arah saat kolom yang sama diklik lagi dan tidak kembali ke bawaan pada klik ketiga", () => {
    const klik1 = urutanBerikutnyaDariKolom("bawaan", "nama");
    const klik2 = urutanBerikutnyaDariKolom(klik1, "nama");
    const klik3 = urutanBerikutnyaDariKolom(klik2, "nama");
    assert.deepEqual(
      [klik1, klik2, klik3],
      ["nama_naik", "nama_turun", "nama_naik"],
    );

    const kat1 = urutanBerikutnyaDariKolom("bawaan", "kategori");
    const kat2 = urutanBerikutnyaDariKolom(kat1, "kategori");
    const kat3 = urutanBerikutnyaDariKolom(kat2, "kategori");
    assert.deepEqual(
      [kat1, kat2, kat3],
      ["kategori_terbaik", "kategori_terendah", "kategori_terbaik"],
    );
  });

  it("mengabaikan klik header saat ada baris sedang diedit", () => {
    assert.equal(urutanBerikutnyaDariKolom("bawaan", "nama", true), "bawaan");
    assert.equal(
      urutanBerikutnyaDariKolom("skor_turun", "skor", true),
      "skor_turun",
    );
  });

  it("menentukan status aktif, aria-sort, dan ikon dengan tepat (hanya satu kolom aktif)", () => {
    assert.deepEqual(statusHeaderKolom("bawaan", "nama"), {
      aktif: false,
      ariaSort: "none",
      ikon: "arrow-up-down",
    });

    assert.deepEqual(statusHeaderKolom("nama_naik", "nama"), {
      aktif: true,
      ariaSort: "ascending",
      ikon: "arrow-up",
    });
    assert.deepEqual(statusHeaderKolom("nama_naik", "skor"), {
      aktif: false,
      ariaSort: "none",
      ikon: "arrow-up-down",
    });

    assert.deepEqual(statusHeaderKolom("kategori_terbaik", "kategori"), {
      aktif: true,
      ariaSort: "descending",
      ikon: "arrow-down",
    });
    assert.deepEqual(statusHeaderKolom("kategori_terendah", "kategori"), {
      aktif: true,
      ariaSort: "ascending",
      ikon: "arrow-up",
    });

    assert.deepEqual(statusHeaderKolom("nilai_akhir_turun", "nilai_akhir"), {
      aktif: true,
      ariaSort: "descending",
      ikon: "arrow-down",
    });
    assert.deepEqual(statusHeaderKolom("nilai_akhir_naik", "nilai_akhir"), {
      aktif: true,
      ariaSort: "ascending",
      ikon: "arrow-up",
    });
  });
});

describe("statusKontrolUrutan dan pengumumanUrutan", () => {
  it("menyembunyikan kontrol saat belum ada hasil dan menonaktifkannya saat sedang mengedit", () => {
    assert.deepEqual(
      statusKontrolUrutan({ jumlahHasil: 0, sedangMengedit: false }),
      { tampil: false, nonaktif: false },
    );
    assert.deepEqual(
      statusKontrolUrutan({ jumlahHasil: 5, sedangMengedit: false }),
      { tampil: true, nonaktif: false },
    );
    assert.deepEqual(
      statusKontrolUrutan({ jumlahHasil: 5, sedangMengedit: true }),
      { tampil: true, nonaktif: true },
    );
  });

  it("menghasilkan kalimat pengumuman screen reader sesuai label opsi", () => {
    assert.equal(
      pengumumanUrutan("nilai_akhir_naik"),
      "Diurutkan menurut Nilai akhir (terendah).",
    );
    assert.equal(
      pengumumanUrutan("kategori_terendah"),
      "Diurutkan menurut Kategori (Tidak Mirip dulu).",
    );
    assert.equal(pengumumanUrutan("bawaan"), "Diurutkan menurut Default.");
    assert.equal(pengumumanUrutan("tidak_ada"), "");
  });
});
