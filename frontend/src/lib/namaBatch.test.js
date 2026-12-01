import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { PESAN_KODE, pesanUntukKode } from "../api/pesan.js";
import {
  MAKS_PANJANG_NAMA_BATCH,
  pesanGalatUbahNamaBatch,
  siapkanSimpanNamaBatch,
} from "./namaBatch.js";

const DIR_SAAT_INI = dirname(fileURLToPath(import.meta.url));

function bacaSumber(jalurRelatifDariSrc) {
  return readFileSync(resolve(DIR_SAAT_INI, "..", jalurRelatifDariSrc), "utf8");
}

describe("siapkanSimpanNamaBatch", () => {
  it("menolak nama kosong atau hanya spasi dengan pesan NAMA_BATCH_KOSONG", () => {
    for (const kandidat of ["", "   ", "\t\n", null, undefined]) {
      assert.deepEqual(siapkanSimpanNamaBatch(kandidat, "UTS Biologi"), {
        status: "galat",
        pesan: "Nama batch tidak boleh kosong.",
      });
    }
  });

  it("mengembalikan tidak_berubah bila nama setelah dipangkas sama dengan nama awal", () => {
    assert.deepEqual(siapkanSimpanNamaBatch("UTS Biologi", "UTS Biologi"), {
      status: "tidak_berubah",
    });
    assert.deepEqual(siapkanSimpanNamaBatch("  UTS Biologi  ", "UTS Biologi"), {
      status: "tidak_berubah",
    });
  });

  it("memangkas spasi tepi dan mengembalikan nama_batch bersih saat berubah", () => {
    assert.deepEqual(
      siapkanSimpanNamaBatch("  UAS Biologi Kelas X  ", "UTS Biologi"),
      {
        status: "simpan",
        nama_batch: "UAS Biologi Kelas X",
      },
    );
  });

  it("menerima tepat 100 code point Unicode dan menolak lebih dari 100", () => {
    assert.equal(MAKS_PANJANG_NAMA_BATCH, 100);
    const tepat100 = "😀".repeat(100);
    assert.deepEqual(siapkanSimpanNamaBatch(tepat100, "Awal"), {
      status: "simpan",
      nama_batch: tepat100,
    });
    assert.deepEqual(siapkanSimpanNamaBatch("a".repeat(101), "Awal"), {
      status: "galat",
      pesan: PESAN_KODE.VALIDASI_GAGAL,
    });
  });
});

describe("pesanGalatUbahNamaBatch dan konstanta teks batch", () => {
  it("mempertahankan pesan NAMA_BATCH_KOSONG dari server", () => {
    assert.equal(
      pesanGalatUbahNamaBatch({
        kode: "NAMA_BATCH_KOSONG",
        pesan: PESAN_KODE.NAMA_BATCH_KOSONG,
      }),
      "Nama batch tidak boleh kosong.",
    );
  });

  it("memetakan galat simpan, server, jaringan, dan kode tak dikenal ke GAGAL_UBAH_NAMA_BATCH", () => {
    assert.equal(
      pesanUntukKode("GAGAL_UBAH_NAMA_BATCH"),
      "Gagal mengubah nama batch, silakan coba lagi",
    );
    for (const galat of [
      { kode: "GAGAL_UBAH_NAMA_BATCH", status: 500 },
      { kode: "KESALAHAN_SERVER", status: 500 },
      { kode: "BATCH_TIDAK_DITEMUKAN", status: 404 },
      { kode: "UMUM", jaringan: true },
      null,
      undefined,
    ]) {
      assert.equal(
        pesanGalatUbahNamaBatch(galat),
        "Gagal mengubah nama batch, silakan coba lagi",
      );
    }
  });

  it("memperbarui PESAN_SELESAIKAN_BATCH dengan pengecualian nama, sementara BATCH_SUDAH_SELESAI tetap", () => {
    assert.equal(
      PESAN_KODE.PESAN_SELESAIKAN_BATCH,
      "Batch yang diselesaikan tidak dapat diubah lagi, kecuali namanya. Lanjutkan?",
    );
    assert.equal(
      PESAN_KODE.BATCH_SUDAH_SELESAI,
      "Batch yang sudah selesai tidak dapat diubah lagi.",
    );
  });
});

describe("integrasi FormEditNamaBatch di Beranda dan HalamanBatch", () => {
  it("memakai satu komponen FormEditNamaBatch bersama di Beranda dan HalamanBatch sesuai UI.md", () => {
    const berandaSrc = bacaSumber("pages/Beranda.jsx");
    const halamanBatchSrc = bacaSumber("pages/HalamanBatch.jsx");
    const formSrc = bacaSumber("components/FormEditNamaBatch.jsx");
    const menuAksiSrc = bacaSumber("components/MenuAksi.jsx");

    assert.match(berandaSrc, /import FormEditNamaBatch from/);
    assert.match(halamanBatchSrc, /import FormEditNamaBatch from/);
    assert.match(berandaSrc, /<FormEditNamaBatch/);
    assert.match(halamanBatchSrc, /<FormEditNamaBatch/);

    // Menu titik tiga Beranda menempatkan "Edit Nama Batch" paling atas tanpa ikon untuk semua batch
    assert.match(
      berandaSrc,
      /aksi=\{\[\s*\{\s*key:\s*"edit-nama",\s*label:\s*"Edit Nama Batch",\s*onPilih:/,
    );
    assert.doesNotMatch(berandaSrc, /Pencil/);
    assert.doesNotMatch(menuAksiSrc, /item\.Ikon/);

    // HalamanBatch memuat ikon pensil "Edit nama batch", mengunci tombol aksi saat form terbuka, dan memakai teks catatan batch Selesai yang baru
    assert.match(halamanBatchSrc, /aria-label="Edit nama batch"/);
    assert.match(
      halamanBatchSrc,
      /const tahanTombolAksi = sedangEditNama \|\| aksiLainBerjalan/,
    );
    assert.ok(
      halamanBatchSrc.includes(
        "Batch ini sudah selesai dan tidak dapat diubah, kecuali namanya.",
      ),
    );
    assert.ok(
      !halamanBatchSrc.includes(
        "Batch ini sudah selesai dan tidak dapat diubah.\n",
      ),
    );

    // FormEditNamaBatch memiliki label aksesibel "Nama batch", tombol "Simpan Perubahan" dan "Batal", serta pintasan Escape
    assert.match(formSrc, /Nama batch/);
    assert.match(formSrc, /Simpan Perubahan/);
    assert.match(formSrc, /Batal/);
    assert.match(formSrc, /peristiwa\.key === "Escape"/);
  });

  it("merender FormEditNamaBatch dengan kolom Nama batch terisi nama awal serta tombol Simpan Perubahan dan Batal", async () => {
    const { createElement } = await import("react");
    const { renderToStaticMarkup } = await import("react-dom/server");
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
      const formMod = await environment.runner.import(
        resolve(DIR_SAAT_INI, "../components/FormEditNamaBatch.jsx"),
      );
      const FormEditNamaBatch = formMod.default;

      const html = renderToStaticMarkup(
        createElement(FormEditNamaBatch, {
          idBatch: "11111111-2222-3333-4444-555555555555",
          namaAwal: "Ujian Tengah Semester Biologi",
          onSukses: () => {},
          onBatal: () => {},
        }),
      );

      assert.ok(html.includes(">Nama batch<"));
      assert.ok(html.includes('value="Ujian Tengah Semester Biologi"'));
      assert.ok(html.includes('maxLength="100"'));
      assert.ok(html.includes("Simpan Perubahan"));
      assert.ok(html.includes(">Batal<"));
    } finally {
      await environment.close();
    }
  });
});
