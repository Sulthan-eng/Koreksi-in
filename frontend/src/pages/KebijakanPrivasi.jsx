import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Info } from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import {
  tujuanKembaliKebijakanPrivasi,
  varianBilahUntukStatus,
} from "../lib/tataLetak.js";
import BilahAtas from "../components/BilahAtas.jsx";

const SEKSI_KEBIJAKAN_PRIVASI = [
  {
    judul: "1. Data yang disimpan",
    butir: [
      "Akun (nama, email, kata sandi disimpan sebagai hash, jenis akun dan masa berlaku).",
      "Batch (nama batch, kunci jawaban).",
      "Jawaban (berkas yang diunggah, nama peserta didik yang diisi pengajar, teks OCR, skor, nilai akhir).",
      "Pembayaran (nomor pesanan, paket, nominal, metode, status, waktu; data kartu tidak disimpan).",
      "Cookie hanya untuk menjaga sesi masuk.",
    ],
  },
  {
    judul: "2. Pemrosesan oleh pihak ketiga",
    butir: [
      "Google Gemini: berkas jawaban dan kunci jawaban dikirim untuk OCR dan penilaian. Kami memakai kuota gratis, sehingga Google dapat memakai kontennya untuk pengembangan produknya dan peninjau manusia dapat membacanya. Jangan mengunggah data pribadi yang sensitif.",
      "Midtrans memproses pembayaran. Kami hanya menerima status dan nominalnya.",
      "Email dikirim lewat layanan pengirim email yang dikonfigurasi pengelola.",
    ],
  },
  {
    judul: "3. Yang bisa dilihat Admin",
    butir: [
      "Statistik berupa angka, serta daftar akun Pengajar (nama, email, jenis akun, status).",
      "Admin dapat mengubah langganan dan menonaktifkan akun.",
      "Panel admin tidak membuka isi batch atau jawaban.",
    ],
  },
  {
    judul: "4. Penghapusan",
    butir: [
      "Menghapus batch menghapus kunci jawaban, berkas jawaban, dan hasilnya secara permanen.",
      "Tidak ada fitur hapus akun mandiri.",
    ],
  },
  {
    judul: "5. Email yang kami kirim",
    butir: [
      "Atur ulang password, pembayaran berhasil (invoice), dan pembayaran kedaluwarsa.",
      "Tidak ada email promosi.",
    ],
  },
];

function pisahkanNomorJudul(judulLengkap) {
  const indeksTitik = judulLengkap.indexOf(". ");
  if (indeksTitik === -1) {
    return { nomor: "", teksJudul: judulLengkap };
  }
  return {
    nomor: judulLengkap.slice(0, indeksTitik),
    teksJudul: judulLengkap.slice(indeksTitik + 2),
  };
}

function KebijakanPrivasi() {
  const { status, peran } = useAuth();
  const navigate = useNavigate();
  const varianBilah = varianBilahUntukStatus(status, peran);
  const indeksRiwayat =
    typeof window !== "undefined" ? window.history.state?.idx : null;
  const aksiKembali = tujuanKembaliKebijakanPrivasi({
    indeksRiwayat,
    status,
    peran,
  });

  function tanganiKembali(peristiwa) {
    if (
      aksiKembali.aksi !== "riwayat" ||
      peristiwa.defaultPrevented ||
      peristiwa.button !== 0 ||
      peristiwa.metaKey ||
      peristiwa.altKey ||
      peristiwa.ctrlKey ||
      peristiwa.shiftKey
    ) {
      return;
    }
    peristiwa.preventDefault();
    navigate(-1);
  }

  return (
    <>
      {varianBilah && <BilahAtas varian={varianBilah} />}

      <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-6">
        <Link
          to={aksiKembali.tujuan}
          onClick={tanganiKembali}
          className="inline-flex min-h-11 self-start items-center gap-2 font-semibold text-biru-utama underline"
        >
          <ArrowLeft className="size-4 shrink-0" aria-hidden="true" />
          Kembali
        </Link>

        <article className="overflow-hidden rounded-lg border border-garis bg-permukaan text-base leading-6 text-teks shadow-sm">
          <div
            className="h-1.5 w-full bg-linear-to-r from-biru-utama via-merek-biru to-merek-hijau"
            aria-hidden="true"
          />

          <div className="flex flex-col gap-2 border-b border-garis p-6">
            <h1 className="text-3xl font-bold leading-9 text-teks">
              Kebijakan Privasi
            </h1>
            <p className="text-teks-redup">
              Diperbarui 30 November 2026. Halaman ini menjelaskan cara kerja
              Koreksi-in, proyek mata kuliah, dan bukan nasihat hukum.
            </p>
          </div>

          <div className="flex flex-col px-6">
            {SEKSI_KEBIJAKAN_PRIVASI.map((seksi) => {
              const { nomor, teksJudul } = pisahkanNomorJudul(seksi.judul);
              return (
                <section
                  key={seksi.judul}
                  className="flex flex-col gap-3 border-b border-garis py-6 last:border-b-0"
                >
                  <h2 className="flex items-center gap-3 text-lg font-semibold leading-7">
                    <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-full border border-garis bg-biru-muda text-sm font-bold text-biru-utama">
                      {nomor}
                      <span className="sr-only">. </span>
                    </span>
                    <span>{teksJudul}</span>
                  </h2>
                  <ul className="flex list-disc flex-col gap-2 pl-11 marker:text-merek-hijau">
                    {seksi.butir.map((teks, indeks) => (
                      <li key={indeks}>{teks}</li>
                    ))}
                  </ul>
                </section>
              );
            })}
          </div>

          <div className="flex items-center gap-3 border-t border-garis bg-latar px-6 py-5">
            <span
              className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg border border-garis bg-biru-muda text-biru-utama"
              aria-hidden="true"
            >
              <Info className="size-4" aria-hidden="true" />
            </span>
            <p className="text-sm font-semibold leading-5 text-teks">
              Skor adalah prediksi model dan bukan pengganti penilaian pengajar.
            </p>
          </div>
        </article>
      </main>
    </>
  );
}

export default KebijakanPrivasi;
