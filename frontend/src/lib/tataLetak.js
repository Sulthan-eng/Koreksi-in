// Fungsi murni penentu bilah atas, daftar tautan footer, dan cakupan footer per rute.
import { buatTautanHubungiKami } from "./kontakAdmin.js";
import { berandaUntukPeran, normalisasiPeran } from "./peran.js";

const RUTE_KARTU_PUBLIK = new Set([
  "/masuk",
  "/daftar",
  "/lupa-password",
  "/verifikasi-email",
  "/atur-ulang-password",
]);

const RUTE_PASTI_BERFOOTER = new Set([
  "/",
  "/kebijakan-privasi",
  "/beranda",
  "/langganan",
  "/profil",
  "/admin",
  "/admin/akun-pengajar",
]);

/**
 * Menentukan varian BilahAtas dari status autentikasi dan peran pengguna.
 * Mengembalikan null selama status masih "memuat" agar bilah Publik tidak
 * sempat tampil sebentar saat sesi pengguna yang sudah masuk sedang diperiksa.
 */
export function varianBilahUntukStatus(status, peran) {
  if (status === "memuat") {
    return null;
  }
  if (status === "terautentikasi") {
    return normalisasiPeran(peran);
  }
  return "publik";
}

/**
 * Menentukan apakah suatu pathname menampilkan komponen Footer bersama.
 * Halaman publik konten (/, /kebijakan-privasi) dan semua halaman setelah
 * masuk memakai footer; halaman kartu publik dan halaman 404 tidak.
 */
export function apakahRuteBerfooter(pathname) {
  if (typeof pathname !== "string" || !pathname) {
    return false;
  }
  if (RUTE_KARTU_PUBLIK.has(pathname)) {
    return false;
  }
  if (RUTE_PASTI_BERFOOTER.has(pathname)) {
    return true;
  }
  if (
    /^\/batch\/[^/]+$/.test(pathname) ||
    /^\/invoice\/[^/]+$/.test(pathname)
  ) {
    return true;
  }
  return false;
}

/**
 * Menyusun daftar tautan navigasi footer. Tautan "Hubungi kami" hanya
 * disertakan bila nomor WhatsApp Admin terisi dan valid.
 */
export function daftarTautanFooter(nomorWaAdmin) {
  const tautan = [
    {
      jenis: "internal",
      label: "Kebijakan Privasi",
      to: "/kebijakan-privasi",
    },
  ];

  const hrefWa = buatTautanHubungiKami(nomorWaAdmin);
  if (hrefWa) {
    tautan.push({
      jenis: "eksternal",
      label: "Hubungi kami",
      href: hrefWa,
    });
  }

  return tautan;
}

/**
 * Menentukan aksi dan tujuan fallback tautan "Kembali" di halaman Kebijakan Privasi.
 * Bila pengguna masuk dari dalam aplikasi (indeks riwayat React Router > 0),
 * aksi mengembalikan ke halaman sebelumnya; bila dibuka langsung lewat alamat,
 * mengarah ke Pemasaran ("/") untuk yang belum login atau ke Beranda sesuai
 * peran untuk yang sudah login.
 */
export function tujuanKembaliKebijakanPrivasi({
  indeksRiwayat,
  status,
  peran,
} = {}) {
  const tujuan = status === "terautentikasi" ? berandaUntukPeran(peran) : "/";
  const punyaRiwayatAplikasi =
    typeof indeksRiwayat === "number" &&
    Number.isInteger(indeksRiwayat) &&
    indeksRiwayat > 0;

  return {
    aksi: punyaRiwayatAplikasi ? "riwayat" : "tautan",
    tujuan,
  };
}
