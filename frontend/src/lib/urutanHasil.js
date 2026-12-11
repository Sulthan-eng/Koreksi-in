export const URUTAN_BAWAAN = "bawaan";

export const OPSI_URUTAN_HASIL = [
  { nilai: "bawaan", label: "Default" },
  { nilai: "nama_naik", label: "Nama (A–Z)" },
  { nilai: "nama_turun", label: "Nama (Z–A)" },
  { nilai: "nilai_akhir_turun", label: "Nilai akhir (tertinggi)" },
  { nilai: "nilai_akhir_naik", label: "Nilai akhir (terendah)" },
  { nilai: "skor_turun", label: "Skor kemiripan (tertinggi)" },
  { nilai: "skor_naik", label: "Skor kemiripan (terendah)" },
  { nilai: "kategori_terbaik", label: "Kategori (Sangat Mirip dulu)" },
  { nilai: "kategori_terendah", label: "Kategori (Tidak Mirip dulu)" },
];

export const KOLOM_URUT_HASIL = {
  nama: {
    awal: "nama_naik",
    balik: "nama_turun",
    naik: "nama_naik",
    turun: "nama_turun",
  },
  skor: {
    awal: "skor_turun",
    balik: "skor_naik",
    naik: "skor_naik",
    turun: "skor_turun",
  },
  kategori: {
    awal: "kategori_terbaik",
    balik: "kategori_terendah",
    naik: "kategori_terendah",
    turun: "kategori_terbaik",
  },
  nilai_akhir: {
    awal: "nilai_akhir_turun",
    balik: "nilai_akhir_naik",
    naik: "nilai_akhir_naik",
    turun: "nilai_akhir_turun",
  },
};

const BOBOT_KATEGORI = {
  sangat_mirip: 4,
  cukup_mirip: 3,
  kurang_mirip: 2,
  tidak_mirip: 1,
};

const PEMBANDING_NAMA = new Intl.Collator("id", {
  numeric: true,
  sensitivity: "base",
});

function bandingkanNama(a, b) {
  return PEMBANDING_NAMA.compare(
    a.nama_peserta_didik ?? "",
    b.nama_peserta_didik ?? "",
  );
}

function bandingkanNilaiDenganKosongTerakhir(nilaiA, nilaiB, arah, a, b) {
  const aKosong = nilaiA == null;
  const bKosong = nilaiB == null;
  if (aKosong && bKosong) return bandingkanNama(a, b);
  if (aKosong) return 1;
  if (bKosong) return -1;

  const selisih = arah === "turun" ? nilaiB - nilaiA : nilaiA - nilaiB;
  if (selisih !== 0) return selisih;
  return bandingkanNama(a, b);
}

export function urutkanHasilKoreksi(daftar, urutan = URUTAN_BAWAAN) {
  const salinan = [...daftar];

  if (urutan === URUTAN_BAWAAN) {
    return salinan;
  }

  if (urutan === "nama_naik") {
    return salinan.sort((a, b) => bandingkanNama(a, b));
  }

  if (urutan === "nama_turun") {
    return salinan.sort((a, b) => bandingkanNama(b, a));
  }

  if (urutan === "nilai_akhir_turun" || urutan === "nilai_akhir_naik") {
    const arah = urutan === "nilai_akhir_turun" ? "turun" : "naik";
    return salinan.sort((a, b) =>
      bandingkanNilaiDenganKosongTerakhir(
        a.skor_revisi,
        b.skor_revisi,
        arah,
        a,
        b,
      ),
    );
  }

  if (urutan === "skor_turun" || urutan === "skor_naik") {
    const arah = urutan === "skor_turun" ? "turun" : "naik";
    return salinan.sort((a, b) =>
      bandingkanNilaiDenganKosongTerakhir(
        a.skor_sistem,
        b.skor_sistem,
        arah,
        a,
        b,
      ),
    );
  }

  if (urutan === "kategori_terbaik" || urutan === "kategori_terendah") {
    const arah = urutan === "kategori_terbaik" ? "turun" : "naik";
    return salinan.sort((a, b) =>
      bandingkanNilaiDenganKosongTerakhir(
        BOBOT_KATEGORI[a.kategori] ?? null,
        BOBOT_KATEGORI[b.kategori] ?? null,
        arah,
        a,
        b,
      ),
    );
  }

  return salinan;
}

export function urutanBerikutnyaDariKolom(
  urutanSaatIni,
  kolom,
  sedangMengedit = false,
) {
  if (sedangMengedit) return urutanSaatIni;

  const konfigurasi = KOLOM_URUT_HASIL[kolom];
  if (!konfigurasi) return urutanSaatIni;

  if (urutanSaatIni === konfigurasi.awal) return konfigurasi.balik;
  if (urutanSaatIni === konfigurasi.balik) return konfigurasi.awal;
  return konfigurasi.awal;
}

export function statusHeaderKolom(urutanSaatIni, kolom) {
  const konfigurasi = KOLOM_URUT_HASIL[kolom];
  if (!konfigurasi) {
    return { aktif: false, ariaSort: "none", ikon: "arrow-up-down" };
  }

  if (urutanSaatIni === konfigurasi.naik) {
    return { aktif: true, ariaSort: "ascending", ikon: "arrow-up" };
  }
  if (urutanSaatIni === konfigurasi.turun) {
    return { aktif: true, ariaSort: "descending", ikon: "arrow-down" };
  }
  return { aktif: false, ariaSort: "none", ikon: "arrow-up-down" };
}

export function statusKontrolUrutan({ jumlahHasil, sedangMengedit }) {
  return {
    tampil: jumlahHasil > 0,
    nonaktif: Boolean(sedangMengedit),
  };
}

export function pengumumanUrutan(urutan) {
  const opsi = OPSI_URUTAN_HASIL.find((item) => item.nilai === urutan);
  if (!opsi) return "";
  return `Diurutkan menurut ${opsi.label}.`;
}
