import { useEffect, useRef, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { ShieldCheck } from "lucide-react";
import * as auth from "../api/auth.js";
import { PESAN_KODE } from "../api/pesan.js";
import { sisaDetik, waktuBerakhirBaru } from "../lib/lupaPassword.js";
import {
  KUNCI_SESSION_STORAGE_VERIFIKASI_EMAIL,
  bacaStatusVerifikasi,
  bersihkanKodeVerifikasi,
  kodeVerifikasiLengkap,
  labelKirimUlangKode,
} from "../lib/verifikasiEmail.js";
import PesanForm from "../components/PesanForm.jsx";
import Spinner from "../components/Spinner.jsx";
import KolomIsian from "../components/KolomIsian.jsx";

function bacaNilaiTersimpan() {
  try {
    return sessionStorage.getItem(KUNCI_SESSION_STORAGE_VERIFIKASI_EMAIL);
  } catch {
    return null;
  }
}

function hapusNilaiTersimpan() {
  try {
    sessionStorage.removeItem(KUNCI_SESSION_STORAGE_VERIFIKASI_EMAIL);
  } catch {
    // diabaikan, sessionStorage opsional
  }
}

function simpanNilai(email, waktuBerakhir) {
  try {
    sessionStorage.setItem(
      KUNCI_SESSION_STORAGE_VERIFIKASI_EMAIL,
      JSON.stringify({ email, waktuBerakhir }),
    );
  } catch {
    // diabaikan, hitungan mundur tetap berjalan di memori
  }
}

function statusAwal() {
  return bacaStatusVerifikasi(bacaNilaiTersimpan(), Date.now());
}

function VerifikasiEmail() {
  const [status] = useState(statusAwal);
  const navigate = useNavigate();
  const [kode, setKode] = useState("");
  const [galatKode, setGalatKode] = useState(null);
  const [galatUmum, setGalatUmum] = useState(null);
  const [pesanSukses, setPesanSukses] = useState(null);
  const [sedangVerifikasi, setSedangVerifikasi] = useState(false);
  const [sedangKirimUlang, setSedangKirimUlang] = useState(false);
  const [sisaDetikTersisa, setSisaDetikTersisa] = useState(
    () => status?.sisaDetik ?? 0,
  );
  const [sedangMenghitungMundur, setSedangMenghitungMundur] = useState(
    () => (status?.sisaDetik ?? 0) > 0,
  );
  const waktuBerakhirRef = useRef(status?.waktuBerakhir ?? null);

  useEffect(() => {
    if (!sedangMenghitungMundur) return;

    const id = setInterval(() => {
      const baru = sisaDetik(waktuBerakhirRef.current, Date.now());
      setSisaDetikTersisa(baru);
      if (baru <= 0) setSedangMenghitungMundur(false);
    }, 1000);

    return () => clearInterval(id);
  }, [sedangMenghitungMundur]);

  if (status === null) {
    return <Navigate to="/daftar" replace />;
  }

  const email = status.email;

  async function tanganiSubmit(peristiwa) {
    peristiwa.preventDefault();
    if (sedangVerifikasi) return;

    setGalatKode(null);
    setGalatUmum(null);
    setPesanSukses(null);

    if (!kodeVerifikasiLengkap(kode)) {
      setGalatKode(PESAN_KODE.KODE_VERIFIKASI_TIDAK_LENGKAP);
      document.getElementById("kode")?.focus();
      return;
    }

    setSedangVerifikasi(true);
    try {
      await auth.verifikasiEmail({ email, kode });
      hapusNilaiTersimpan();
      navigate("/masuk", {
        state: { pesan: "Akun berhasil dibuat, silakan masuk" },
      });
    } catch (error) {
      if (error?.kode === "KODE_VERIFIKASI_SALAH") {
        setGalatKode(error.pesan);
        document.getElementById("kode")?.focus();
      } else {
        setGalatUmum(error?.pesan ?? PESAN_KODE.VALIDASI_GAGAL);
      }
      setSedangVerifikasi(false);
    }
  }

  async function tanganiKirimUlang() {
    if (sedangKirimUlang || sedangVerifikasi || sedangMenghitungMundur) return;

    setGalatKode(null);
    setGalatUmum(null);
    setPesanSukses(null);
    setSedangKirimUlang(true);
    try {
      await auth.kirimUlangKode({ email });
      const sekarang = Date.now();
      const berakhir = waktuBerakhirBaru(sekarang);
      waktuBerakhirRef.current = berakhir;
      simpanNilai(email, berakhir);
      setSisaDetikTersisa(sisaDetik(berakhir, sekarang));
      setSedangMenghitungMundur(true);
      setKode("");
      setPesanSukses(PESAN_KODE.KODE_BARU_TERKIRIM);
    } catch (error) {
      setGalatUmum(error?.pesan ?? PESAN_KODE.VALIDASI_GAGAL);
    } finally {
      setSedangKirimUlang(false);
    }
  }

  const kirimUlangTidakAktif = sedangKirimUlang || sedangMenghitungMundur;

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6 bg-latar px-4 py-6">
      <main className="flex w-full max-w-md flex-col gap-6">
        <section className="flex flex-col gap-6 rounded-lg border border-garis bg-permukaan p-6 shadow-sm">
          <div className="flex flex-col items-center gap-4">
            <img src="/logo.png" alt="Koreksi-in" className="h-16 w-auto" />
            <h1 className="text-2xl font-bold leading-8 text-teks">
              Masukkan kode
            </h1>
            <p className="text-center text-sm leading-5 text-teks-redup">
              Kami mengirim kode 6 angka ke{" "}
              <strong className="font-semibold text-teks">{email}</strong>. Kode
              berlaku 10 menit.
            </p>
          </div>

          <PesanForm varian="sukses" pesan={pesanSukses} kotak />
          <PesanForm varian="galat" pesan={galatUmum} kotak />

          <form
            noValidate
            onSubmit={tanganiSubmit}
            className="flex flex-col gap-4"
          >
            <KolomIsian
              id="kode"
              label="Kode verifikasi"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              placeholder="000000"
              Ikon={ShieldCheck}
              value={kode}
              onChange={(peristiwa) => {
                setKode(bersihkanKodeVerifikasi(peristiwa.target.value));
                setGalatKode(null);
              }}
              galat={galatKode}
              kelasInputTambahan="tracking-widest"
            />

            <div className="flex items-center justify-between gap-4 text-sm">
              <button
                type="button"
                aria-disabled={kirimUlangTidakAktif ? "true" : undefined}
                onClick={tanganiKirimUlang}
                className="inline-flex min-h-11 items-center gap-2 font-semibold text-biru-utama underline aria-disabled:text-teks-redup aria-disabled:no-underline"
              >
                {sedangKirimUlang && <Spinner ukuran="size-4" />}
                {labelKirimUlangKode(sisaDetikTersisa)}
              </button>
              <Link
                to="/daftar"
                className="inline-flex min-h-11 items-center text-teks-redup underline"
              >
                Ubah email atau data
              </Link>
            </div>

            <button
              type="submit"
              disabled={sedangVerifikasi}
              className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-biru-utama bg-biru-utama px-4 font-semibold text-permukaan disabled:opacity-50"
            >
              {sedangVerifikasi && <Spinner ukuran="size-4" />}
              Verifikasi dan Daftar
            </button>
          </form>
        </section>

        <p className="text-center text-sm text-teks-redup">
          Sudah punya akun?{" "}
          <Link
            to="/masuk"
            className="inline-flex min-h-11 items-center font-semibold text-biru-utama underline"
          >
            Masuk
          </Link>
        </p>
      </main>
    </div>
  );
}

export default VerifikasiEmail;
