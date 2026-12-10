import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  apakahRuteBerfooter,
  daftarTautanFooter,
  tujuanKembaliKebijakanPrivasi,
  varianBilahUntukStatus,
} from "./tataLetak.js";
import { PESAN_HUBUNGI_KAMI } from "./kontakAdmin.js";

const DIR_SAAT_INI = dirname(fileURLToPath(import.meta.url));

function bacaSumber(jalurRelatifDariSrc) {
  return readFileSync(resolve(DIR_SAAT_INI, "..", jalurRelatifDariSrc), "utf8");
}

describe("varianBilahUntukStatus (Bilah atas Kebijakan Privasi)", () => {
  it("menahan bilah atas (mengembalikan null) saat status login masih memuat", () => {
    assert.equal(varianBilahUntukStatus("memuat", null), null);
    assert.equal(varianBilahUntukStatus("memuat", "pengajar"), null);
    assert.equal(varianBilahUntukStatus("memuat", "admin"), null);
  });

  it("mengembalikan varian publik saat belum login", () => {
    assert.equal(
      varianBilahUntukStatus("tidak_terautentikasi", null),
      "publik",
    );
    assert.equal(varianBilahUntukStatus(undefined, undefined), "publik");
  });

  it("mengembalikan varian pengajar atau admin saat sudah login sesuai peran", () => {
    assert.equal(
      varianBilahUntukStatus("terautentikasi", "pengajar"),
      "pengajar",
    );
    assert.equal(varianBilahUntukStatus("terautentikasi", "admin"), "admin");
    assert.equal(varianBilahUntukStatus("terautentikasi", null), "pengajar");
  });
});

describe("apakahRuteBerfooter", () => {
  it("mengembalikan true untuk halaman publik konten dan seluruh halaman setelah login sesuai UI.md", () => {
    const halamanBerfooter = [
      "/",
      "/kebijakan-privasi",
      "/beranda",
      "/batch/123e4567-e89b-12d3-a456-426614174000",
      "/langganan",
      "/invoice/KRS-abc123",
      "/profil",
      "/admin",
      "/admin/akun-pengajar",
    ];

    for (const rute of halamanBerfooter) {
      assert.equal(
        apakahRuteBerfooter(rute),
        true,
        `Rute ${rute} seharusnya menampilkan footer`,
      );
    }
  });

  it("mengembalikan false untuk halaman kartu publik dan halaman 404", () => {
    const halamanTanpaFooter = [
      "/masuk",
      "/daftar",
      "/lupa-password",
      "/verifikasi-email",
      "/atur-ulang-password",
      "/halaman-tidak-dikenal",
      "",
    ];

    for (const rute of halamanTanpaFooter) {
      assert.equal(
        apakahRuteBerfooter(rute),
        false,
        `Rute ${rute} seharusnya TIDAK menampilkan footer`,
      );
    }
  });
});

describe("daftarTautanFooter dan Hubungi kami", () => {
  it("menyertakan Kebijakan Privasi dan Hubungi kami saat nomor admin terisi (tanpa Beranda)", () => {
    const tautan = daftarTautanFooter("628123456789");

    assert.equal(tautan.length, 2);
    assert.deepEqual(tautan[0], {
      jenis: "internal",
      label: "Kebijakan Privasi",
      to: "/kebijakan-privasi",
    });
    assert.deepEqual(tautan[1], {
      jenis: "eksternal",
      label: "Hubungi kami",
      href: `https://wa.me/628123456789?text=${encodeURIComponent(PESAN_HUBUNGI_KAMI)}`,
    });
  });

  it("menyembunyikan Hubungi kami bila nomor admin kosong", () => {
    for (const nomorKosong of ["", undefined, null, "  + -- "]) {
      const tautan = daftarTautanFooter(nomorKosong);
      assert.equal(tautan.length, 1);
      assert.deepEqual(
        tautan.map((item) => item.label),
        ["Kebijakan Privasi"],
      );
    }
  });
});

describe("tujuanKembaliKebijakanPrivasi", () => {
  it("mengembalikan aksi riwayat bila pengguna masuk dari dalam aplikasi (idx > 0)", () => {
    assert.deepEqual(
      tujuanKembaliKebijakanPrivasi({
        indeksRiwayat: 1,
        status: "tidak-terautentikasi",
        peran: null,
      }),
      { aksi: "riwayat", tujuan: "/" },
    );
    assert.deepEqual(
      tujuanKembaliKebijakanPrivasi({
        indeksRiwayat: 3,
        status: "terautentikasi",
        peran: "pengajar",
      }),
      { aksi: "riwayat", tujuan: "/" },
    );
    assert.deepEqual(
      tujuanKembaliKebijakanPrivasi({
        indeksRiwayat: 2,
        status: "terautentikasi",
        peran: "admin",
      }),
      { aksi: "riwayat", tujuan: "/admin" },
    );
  });

  it("mengarahkan ke Pemasaran (/) bila dibuka langsung saat belum login atau memuat", () => {
    for (const indeks of [0, null, undefined, -1, 1.5, "1"]) {
      assert.deepEqual(
        tujuanKembaliKebijakanPrivasi({
          indeksRiwayat: indeks,
          status: "tidak-terautentikasi",
          peran: null,
        }),
        { aksi: "tautan", tujuan: "/" },
      );
    }
    assert.deepEqual(
      tujuanKembaliKebijakanPrivasi({
        indeksRiwayat: 0,
        status: "memuat",
        peran: "admin",
      }),
      { aksi: "tautan", tujuan: "/" },
    );
  });

  it("mengarahkan ke Beranda sesuai peran bila dibuka langsung saat sudah login", () => {
    assert.deepEqual(
      tujuanKembaliKebijakanPrivasi({
        indeksRiwayat: 0,
        status: "terautentikasi",
        peran: "pengajar",
      }),
      { aksi: "tautan", tujuan: "/" },
    );
    assert.deepEqual(
      tujuanKembaliKebijakanPrivasi({
        indeksRiwayat: 0,
        status: "terautentikasi",
        peran: "admin",
      }),
      { aksi: "tautan", tujuan: "/admin" },
    );
    assert.deepEqual(
      tujuanKembaliKebijakanPrivasi({
        indeksRiwayat: undefined,
        status: "terautentikasi",
        peran: null,
      }),
      { aksi: "tautan", tujuan: "/" },
    );
  });
});

describe("integrasi tata letak, rute, Kebijakan Privasi, dan Footer", () => {
  it("memasang rute /kebijakan-privasi di dalam TataLetakPublikKonten dan di luar RouteTamu maupun RuteUtama", () => {
    const appSrc = bacaSumber("App.jsx");

    assert.match(appSrc, /path="\/kebijakan-privasi"/);
    assert.match(
      appSrc,
      /<Route element={<TataLetakPublikKonten \/>}>\s*<Route path="\/kebijakan-privasi" element={<KebijakanPrivasi \/>} \/>\s*<\/Route>/,
    );
    // Pastikan /kebijakan-privasi tidak dibungkus RouteTamu (yang mengalihkan pengguna login)
    assert.doesNotMatch(
      appSrc,
      /<RouteTamu>\s*<KebijakanPrivasi \/>\s*<\/RouteTamu>/,
    );
    // Pastikan ScrollRestoration dipasang di root rute untuk reset gulir saat rute berganti
    assert.match(appSrc, /<ScrollRestoration \/>/);
  });

  it("memasang Footer hanya di TataLetakTerproteksi dan TataLetakPublikKonten, bukan di halaman kartu publik", () => {
    const terproteksiSrc = bacaSumber("components/TataLetakTerproteksi.jsx");
    const publikKontenSrc = bacaSumber("components/TataLetakPublikKonten.jsx");

    assert.match(terproteksiSrc, /<Footer \/>/);
    assert.match(terproteksiSrc, /min-h-dvh/);
    assert.match(terproteksiSrc, /print:min-h-0/);
    assert.match(publikKontenSrc, /<Footer \/>/);
    assert.match(publikKontenSrc, /min-h-dvh/);

    for (const halamanKartu of [
      "pages/Masuk.jsx",
      "pages/Daftar.jsx",
      "pages/LupaPassword.jsx",
      "pages/AturUlangPassword.jsx",
      "pages/HalamanTidakDitemukan.jsx",
    ]) {
      const src = bacaSumber(halamanKartu);
      assert.doesNotMatch(
        src,
        /Footer/,
        `${halamanKartu} tidak boleh memuat Footer`,
      );
    }
  });

  it("melepas min-h-screen dari halaman di dalam tata letak ber-footer agar footer menempel di dasar layar pada halaman pendek", () => {
    const halamanDiDalamTataLetak = [
      "pages/Pemasaran.jsx",
      "pages/KebijakanPrivasi.jsx",
      "pages/Beranda.jsx",
      "pages/HalamanBatch.jsx",
      "pages/Langganan.jsx",
      "pages/Invoice.jsx",
      "pages/Profil.jsx",
      "pages/DashboardPantauan.jsx",
      "pages/AkunPengajar.jsx",
    ];

    for (const halaman of halamanDiDalamTataLetak) {
      const src = bacaSumber(halaman);
      assert.doesNotMatch(
        src,
        /min-h-screen/,
        `${halaman} tidak boleh memiliki min-h-screen sendiri di dalam tata letak ber-footer`,
      );
    }
  });

  it("merender KebijakanPrivasi dengan bilah atas menurut status login dan teks 5 seksi sesuai UI.md", () => {
    const kebijakanSrc = bacaSumber("pages/KebijakanPrivasi.jsx");
    const bilahSrc = bacaSumber("components/BilahAtas.jsx");

    // Bilah atas mengikuti varianBilahUntukStatus dan ditahan saat null ("memuat")
    assert.match(
      kebijakanSrc,
      /const varianBilah = varianBilahUntukStatus\(status, peran\)/,
    );
    assert.match(
      kebijakanSrc,
      /\{varianBilah && <BilahAtas varian=\{varianBilah\} \/>\}/,
    );
    // BilahAtas varian publik selalu menampilkan tautan jangkar Pemasaran dan mengarahkan ke /#id bila seksi tidak ada di halaman saat ini
    assert.match(bilahSrc, /aria-label="Seksi halaman"/);
    assert.match(bilahSrc, /navigate\(`\/#\$\{idSeksi\}`\)/);

    // Teks wajib halaman Kebijakan Privasi sesuai UI.md dan mockup
    const teksWajib = [
      "Kebijakan Privasi",
      "Diperbarui 30 November 2026. Halaman ini menjelaskan cara kerja Koreksi-in, proyek mata kuliah, dan bukan nasihat hukum.",
      "1. Data yang disimpan",
      "2. Pemrosesan oleh pihak ketiga",
      "3. Yang bisa dilihat Admin",
      "4. Penghapusan",
      "5. Email yang kami kirim",
      "Skor adalah prediksi model dan bukan pengganti penilaian pengajar.",
    ];
    for (const teks of teksWajib) {
      assert.ok(
        kebijakanSrc.includes(teks) ||
          kebijakanSrc.replace(/\s+/g, " ").includes(teks),
        `KebijakanPrivasi.jsx harus memuat teks: ${teks}`,
      );
    }
  });

  it("merender Footer dengan print:hidden, mt-auto, teks UI.md, dan kondisi sembunyi Hubungi kami", () => {
    const footerSrc = bacaSumber("components/Footer.jsx");

    assert.match(footerSrc, /mt-auto/);
    assert.match(footerSrc, /print:hidden/);
    assert.match(footerSrc, /aria-label="Tautan footer"/);
    assert.match(
      footerSrc,
      /Penilaian jawaban esai otomatis berdasarkan kemiripan makna/,
    );
    assert.match(
      footerSrc,
      /© 2026 Koreksi-in · Proyek Informatika Institut Teknologi Kalimantan/,
    );
    assert.match(footerSrc, /\{tautanWhatsApp && \(/);
  });
});

describe("render komponen nyata KebijakanPrivasi, Footer, dan tata letak", () => {
  it("merender KebijakanPrivasi sebelum login, saat memuat, dan sesudah login (Pengajar & Admin), serta visibilitas Footer dan Hubungi kami", async () => {
    const { createElement } = await import("react");
    const { renderToStaticMarkup } = await import("react-dom/server");
    const { MemoryRouter } = await import("react-router-dom");
    const { createRunnableDevEnvironment, resolveConfig } =
      await import("vite");

    const config = await resolveConfig(
      {
        configFile: false,
        envDir: false,
        environments: {
          inline: {
            consumer: "server",
            dev: { moduleRunnerTransform: true },
            resolve: { external: true },
          },
        },
      },
      "serve",
    );
    const environment = createRunnableDevEnvironment("inline", config, {
      runnerOptions: { hmr: { logger: false } },
      hot: false,
    });
    await environment.init();

    try {
      const authMod = await environment.runner.import(
        resolve(DIR_SAAT_INI, "../context/AuthContext.jsx"),
      );
      const kebijakanMod = await environment.runner.import(
        resolve(DIR_SAAT_INI, "../pages/KebijakanPrivasi.jsx"),
      );
      const footerMod = await environment.runner.import(
        resolve(DIR_SAAT_INI, "../components/Footer.jsx"),
      );
      const tataPublikMod = await environment.runner.import(
        resolve(DIR_SAAT_INI, "../components/TataLetakPublikKonten.jsx"),
      );
      const masukMod = await environment.runner.import(
        resolve(DIR_SAAT_INI, "../pages/Masuk.jsx"),
      );

      const { AuthContext } = authMod;
      const KebijakanPrivasi = kebijakanMod.default;
      const Footer = footerMod.default;
      const TataLetakPublikKonten = tataPublikMod.default;
      const Masuk = masukMod.default;

      function renderDenganAuth(
        elemen,
        nilaiAuth,
        entriAwal = "/kebijakan-privasi",
      ) {
        return renderToStaticMarkup(
          createElement(
            AuthContext.Provider,
            {
              value: {
                status: "tidak-terautentikasi",
                nama: null,
                email: null,
                statusLangganan: null,
                masaBerlakuPro: null,
                dibuatPada: null,
                peran: "pengajar",
                pesanSesi: null,
                keluarSengaja: false,
                bersihkanPesanSesi: () => {},
                tandaiMasuk: () => {},
                muatUlangProfil: async () => {},
                keluar: async () => {},
                ...nilaiAuth,
              },
            },
            createElement(
              MemoryRouter,
              { initialEntries: [entriAwal] },
              elemen,
            ),
          ),
        );
      }

      // 1. Saat status masih "memuat": bilah atas ditahan (tidak menampilkan bilah Publik)
      const htmlMemuat = renderDenganAuth(createElement(KebijakanPrivasi), {
        status: "memuat",
      });
      assert.ok(
        !htmlMemuat.includes("<header"),
        "Bilah atas tidak boleh dirender saat status autentikasi masih memuat",
      );
      assert.ok(htmlMemuat.includes("Kebijakan Privasi"));

      // 2. Sebelum login: tampil bilah atas Publik (Cara kerja, Fitur utama, Free dan Pro, Masuk, Daftar) + Footer
      const htmlPublik = renderDenganAuth(
        createElement(
          TataLetakPublikKonten,
          null,
          createElement(KebijakanPrivasi),
        ),
        { status: "tidak-terautentikasi" },
      );
      assert.ok(htmlPublik.includes("<header"));
      assert.ok(htmlPublik.includes(">Masuk<"));
      assert.ok(htmlPublik.includes(">Daftar<"));
      assert.ok(htmlPublik.includes("Cara kerja"));
      assert.ok(htmlPublik.includes("Fitur utama"));
      assert.ok(htmlPublik.includes("Free dan Pro"));
      assert.ok(htmlPublik.includes("<footer"));
      assert.ok(htmlPublik.includes("Data yang disimpan"));
      assert.ok(htmlPublik.includes("Email yang kami kirim"));
      assert.ok(htmlPublik.includes("Kembali"));
      assert.match(htmlPublik, /<a[^>]*href="\/"[^>]*>.*?Kembali<\/a>/);
      assert.ok(
        htmlPublik.includes("from-biru-utama via-merek-biru to-merek-hijau"),
      );
      assert.ok(htmlPublik.includes("marker:text-merek-hijau"));

      // 3. Sesudah login sebagai Pengajar: tampil bilah atas Pengajar (Beranda, Langganan, Profil, Keluar)
      const htmlPengajar = renderDenganAuth(
        createElement(
          TataLetakPublikKonten,
          null,
          createElement(KebijakanPrivasi),
        ),
        {
          status: "terautentikasi",
          peran: "pengajar",
          nama: "Sari Lestari",
          statusLangganan: "pro",
        },
      );
      assert.ok(htmlPengajar.includes(">Beranda<"));
      assert.ok(htmlPengajar.includes(">Langganan<"));
      assert.ok(htmlPengajar.includes("Sari Lestari"));
      assert.ok(htmlPengajar.includes("Keluar"));
      assert.ok(!htmlPengajar.includes(">Daftar<"));
      assert.match(htmlPengajar, /<a[^>]*href="\/"[^>]*>.*?Kembali<\/a>/);
      assert.ok(htmlPengajar.includes("<footer"));

      // 4. Sesudah login sebagai Admin: tampil bilah atas Admin (Dashboard Pantauan, Akun Pengajar, Keluar)
      const htmlAdmin = renderDenganAuth(
        createElement(
          TataLetakPublikKonten,
          null,
          createElement(KebijakanPrivasi),
        ),
        {
          status: "terautentikasi",
          peran: "admin",
          nama: "Admin Utama",
        },
      );
      assert.ok(htmlAdmin.includes(">Dashboard Pantauan<"));
      assert.ok(htmlAdmin.includes(">Akun Pengajar<"));
      assert.ok(htmlAdmin.includes("Keluar"));
      assert.ok(!htmlAdmin.includes(">Langganan<"));
      assert.match(htmlAdmin, /<a[^>]*href="\/admin"[^>]*>.*?Kembali<\/a>/);
      assert.ok(htmlAdmin.includes("<footer"));

      // 5. Footer dengan nomor WA terisi vs kosong
      const htmlFooterDenganWa = renderDenganAuth(
        createElement(Footer, { nomorWaAdmin: "628123456789" }),
        {},
      );
      assert.ok(htmlFooterDenganWa.includes("Hubungi kami"));
      assert.ok(
        htmlFooterDenganWa.includes(
          `https://wa.me/628123456789?text=${encodeURIComponent(PESAN_HUBUNGI_KAMI)}`,
        ),
      );

      const htmlFooterTanpaWa = renderDenganAuth(
        createElement(Footer, { nomorWaAdmin: "" }),
        {},
      );
      assert.ok(
        !htmlFooterTanpaWa.includes("Hubungi kami"),
        "Hubungi kami harus tersembunyi bila nomor WA Admin kosong",
      );
      assert.ok(!htmlFooterTanpaWa.includes(">Beranda<"));
      assert.ok(htmlFooterTanpaWa.includes(">Kebijakan Privasi<"));

      // 6. Halaman kartu publik (Masuk) tidak menampilkan Footer maupun BilahAtas
      const htmlMasuk = renderDenganAuth(createElement(Masuk), {}, "/masuk");
      assert.ok(!htmlMasuk.includes("<footer"));
      assert.ok(!htmlMasuk.includes("<header"));
    } finally {
      await environment.close();
    }
  });
});

describe("integrasi tampilan Pemasaran, Beranda, dan Lencana batch Selesai", () => {
  it("memakai warna hijau yang sama dengan status file Selesai untuk lencana batch_selesai serta memisahkan token kategori dan galat", () => {
    const lencanaSrc = bacaSumber("components/Lencana.jsx");
    assert.match(
      lencanaSrc,
      /batch_selesai:\s*\{\s*teks:\s*"Selesai",\s*kelas:\s*"bg-sangat-mirip-latar text-sangat-mirip"/,
    );
    assert.match(
      lencanaSrc,
      /gagal:\s*\{\s*teks:\s*"Gagal",\s*kelas:\s*"bg-galat-latar text-galat"/,
    );
    assert.match(
      lencanaSrc,
      /kurang_mirip:\s*\{\s*teks:\s*"Kurang Mirip",\s*kelas:\s*"bg-kurang-mirip-latar text-kurang-mirip"/,
    );
    assert.match(
      lencanaSrc,
      /tidak_mirip:\s*\{\s*teks:\s*"Tidak Mirip",\s*kelas:\s*"bg-tidak-mirip-latar text-tidak-mirip"/,
    );
  });

  it("menjaga teks, struktur, dan bebas klaim/selisih SPEC di halaman Pemasaran", () => {
    const pemasaranSrc = bacaSumber("pages/Pemasaran.jsx");
    const rapat = pemasaranSrc.replace(/\s+/g, " ");

    const teksWajib = [
      "Koreksi jawaban esai lebih cepat,",
      "nilai akhir tetap di tangan Anda",
      "Tanpa kartu kredit",
      "Dibaca dan diberi skor",
      "4 Peserta Didik",
      "Alur kerja efisien",
      "Teknologi &amp; keunggulan",
      "Transparan &amp; fleksibel",
      'id="free-dan-pro"',
      "Free dan Pro",
      "Kunci jawaban per batch",
      "Mulai gratis, tingkatkan kapan saja sesuai kebutuhan koreksi kelas Anda.",
      "Uji coba awal",
      "Untuk Pengajar aktif",
      "Ya (.xlsx)",
      "Rp 30.000",
      "Rp 80.000 (3 bulan • Hemat)",
      "Langganan Pro tidak diperpanjang otomatis.",
      "Coba sekarang tanpa komitmen",
      "Siap mulai mengoreksi lebih cepat?",
    ];
    for (const teks of teksWajib) {
      assert.ok(
        rapat.includes(teks),
        `Pemasaran.jsx harus memuat teks: ${teks}`,
      );
    }

    const teksTerlarang = [
      "80%",
      "1 menit",
      "File per sekali unggah",
      "PALING POPULER",
      "Tanpa pemotongan biaya sepihak",
      "Tingkatkan akurasi",
      "isian singkat",
      "Soal per batch",
    ];
    for (const teks of teksTerlarang) {
      assert.ok(
        !rapat.toLowerCase().includes(teks.toLowerCase()),
        `Pemasaran.jsx tidak boleh memuat teks: ${teks}`,
      );
    }
  });

  it("memoles Beranda dengan satuan peserta didik, ikon Plus, dan grid responsif tanpa mengubah layout ponsel/tablet", () => {
    const berandaSrc = bacaSumber("pages/Beranda.jsx");

    assert.match(berandaSrc, /satuan:\s*"peserta didik"/);
    assert.doesNotMatch(berandaSrc, /\bsiswa\b/i);
    assert.match(berandaSrc, /<Plus\b/);
    assert.match(berandaSrc, /grid-cols-2 gap-4/);
    assert.match(berandaSrc, /lg:grid-cols-2/);
    assert.match(berandaSrc, /lg:grid-cols-4/);
    assert.match(berandaSrc, /batch_selesai/);
  });

  it("memoles halaman Langganan sesuai glosarium, SPEC, dan tanpa klaim atau tombol Batal", () => {
    const langgananSrc = bacaSumber("pages/Langganan.jsx");
    const rapat = langgananSrc.replace(/\s+/g, " ");

    assert.match(rapat, /peserta didik/);
    assert.doesNotMatch(rapat, /\bsiswa\b/i);
    assert.doesNotMatch(rapat, /\bpopuler\b/i);
    assert.doesNotMatch(rapat, /\baman\b/i);
    assert.doesNotMatch(rapat, />\s*Batal\s*</);
    assert.doesNotMatch(rapat, /Hemat 11%/);
    assert.match(langgananSrc, /persenHematPaket/);
    assert.match(langgananSrc, /<Crown\b/);
    assert.match(rapat, /PAKET TERPILIH/);
    assert.match(
      rapat,
      /Pembayaran diproses melalui Midtrans\. Langganan Pro tidak diperpanjang otomatis\./,
    );
    assert.match(rapat, /Lanjutkan ke Pembayaran/);
  });

  it("memoles bilah kontrol dan kartu ponsel/tablet Dashboard Hasil Koreksi tanpa mengubah tabel desktop", () => {
    const tabSrc = bacaSumber("components/TabHasilKoreksi.jsx");

    assert.match(
      tabSrc,
      /rounded-lg border border-garis bg-permukaan p-4 shadow-sm/,
    );
    assert.match(tabSrc, /<select[\s\S]*?id="urutkan-hasil-koreksi"/);
    assert.match(tabSrc, /<ListFilter\b/);
    assert.match(tabSrc, /<Users\b/);
    assert.match(tabSrc, /Skor Kemiripan/);
    assert.match(tabSrc, /Nilai Akhir/);
    assert.match(tabSrc, /Tampilkan lengkap/);
    assert.doesNotMatch(tabSrc, /inisialDariNama/);
    assert.match(tabSrc, /bg-latar/);
    assert.match(tabSrc, /bg-biru-muda/);
    assert.match(tabSrc, /max-lg:grid-cols-5/);
    assert.match(tabSrc, /max-lg:col-span-2/);
    assert.match(tabSrc, /max-lg:col-span-3/);
    assert.match(tabSrc, /lg:sticky/);
    assert.match(tabSrc, /lg:table-fixed/);
  });

  it("memoles kartu ponsel/tablet dan proporsi kolom tabel laptop Akun Pengajar", () => {
    const tabelSrc = bacaSumber("components/TabelAkunPengajar.jsx");

    assert.match(tabelSrc, /lg:table-fixed/);
    assert.match(tabelSrc, /lg:w-\[24%\]/);
    assert.match(tabelSrc, /lg:pr-5/);
    assert.match(tabelSrc, /lg:w-\[15%\]/);
    assert.match(tabelSrc, /lg:w-\[17%\]/);
    assert.match(
      tabelSrc,
      /max-lg:rounded-lg max-lg:border max-lg:border-garis max-lg:bg-permukaan max-lg:p-4 max-lg:shadow-sm/,
    );
    assert.match(tabelSrc, /sm:max-lg:grid-cols-4/);
    assert.match(tabelSrc, /sm:max-lg:col-span-4/);
    for (const label of [
      "Email",
      "Langganan",
      "Status akun",
      "Tanggal daftar",
      "Jumlah batch",
      "Aksi",
    ]) {
      assert.ok(
        tabelSrc.includes(`label="${label}"`),
        `TabelAkunPengajar.jsx harus memuat label kartu: ${label}`,
      );
    }
    assert.match(tabelSrc, /Ubah Langganan/);
    assert.match(tabelSrc, /text-galat/);
  });
});
