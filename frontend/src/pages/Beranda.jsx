import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Plus } from "lucide-react";
import * as batchApi from "../api/batch.js";
import { PESAN_KODE } from "../api/pesan.js";
import * as ringkasanApi from "../api/ringkasan.js";
import { useAuth } from "../context/AuthContext.jsx";
import { useAksiBatch } from "../hooks/useAksiBatch.js";
import { kartuRingkasan } from "../lib/ringkasan.js";
import {
  pengumumanBatchDipindahkan,
  urutkanDaftarBatch,
} from "../lib/urutanBatch.js";
import DialogKonfirmasi from "../components/DialogKonfirmasi.jsx";
import FormEditNamaBatch from "../components/FormEditNamaBatch.jsx";
import KartuAngka from "../components/KartuAngka.jsx";
import KeadaanData from "../components/KeadaanData.jsx";
import Lencana from "../components/Lencana.jsx";
import MenuAksi from "../components/MenuAksi.jsx";
import PesanForm from "../components/PesanForm.jsx";
import Spinner from "../components/Spinner.jsx";

const GAYA_KARTU_RINGKASAN = {
  "Total batch": {
    satuan: "batch",
    warnaTitik: "bg-biru-utama",
  },
  "Peserta didik sudah dikoreksi": {
    satuan: "peserta didik",
    warnaTitik: "bg-sangat-mirip",
  },
  "Sisa slot batch aktif": {
    satuan: "slot",
    warnaTitik: "bg-biru-utama",
  },
  "Sisa slot jawaban batch aktif": {
    satuan: "slot",
    warnaTitik: "bg-sangat-mirip",
  },
};

function formatTanggal(iso) {
  return new Date(iso).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function Beranda() {
  const [formTerbuka, setFormTerbuka] = useState(false);
  const [namaBatch, setNamaBatch] = useState("");
  const [kesalahanForm, setKesalahanForm] = useState(null);
  const [kodeKesalahanForm, setKodeKesalahanForm] = useState(null);
  const [sedangKirim, setSedangKirim] = useState(false);
  const [status, setStatus] = useState("memuat");
  const [kesalahan, setKesalahan] = useState(null);
  const [daftarBatch, setDaftarBatch] = useState([]);
  const [statusRingkasan, setStatusRingkasan] = useState("memuat");
  const [ringkasan, setRingkasan] = useState(null);
  const [idBatchDiedit, setIdBatchDiedit] = useState(null);
  const [sedangSimpanNama, setSedangSimpanNama] = useState(false);
  const [teksPengumuman, setTeksPengumuman] = useState("");
  const navigate = useNavigate();
  const { status: statusAuth, nama, statusLangganan } = useAuth();
  const judulDaftarRef = useRef(null);
  const fokusJudulTertunda = useRef(false);
  const tombolBuatBatchRef = useRef(null);
  const idPermintaanRingkasanRef = useRef(0);
  const refTombolMenuBatch = useRef({});
  const fokusMenuBatchTertundaRef = useRef(null);

  const muatRingkasan = useCallback(() => {
    const id = (idPermintaanRingkasanRef.current += 1);
    ringkasanApi
      .ambilRingkasan()
      .then((hasil) => {
        if (id === idPermintaanRingkasanRef.current) {
          setRingkasan(hasil);
          setStatusRingkasan("siap");
        }
      })
      .catch(() => {
        if (id === idPermintaanRingkasanRef.current) {
          setStatusRingkasan("gagal");
        }
      });
  }, []);

  const aksi = useAksiBatch({
    onSelesaiSukses: (batchSelesai) => {
      setDaftarBatch((daftar) =>
        daftar.map((item) =>
          item.id_batch === batchSelesai.id_batch ? batchSelesai : item,
        ),
      );
      fokusMenuBatchTertundaRef.current = batchSelesai.id_batch;
      setTeksPengumuman(
        pengumumanBatchDipindahkan(batchSelesai.nama_batch, true),
      );
      muatRingkasan();
    },
    onHapusSukses: (batchHapus) => {
      setDaftarBatch((daftar) =>
        daftar.filter((item) => item.id_batch !== batchHapus.id_batch),
      );
      fokusJudulTertunda.current = true;
      muatRingkasan();
    },
    onBatchSudahSelesai: async (batchSelesai) => {
      const hasil = await batchApi.ambilBatch(batchSelesai.id_batch);
      setDaftarBatch((daftar) =>
        daftar.map((item) => (item.id_batch === hasil.id_batch ? hasil : item)),
      );
      fokusMenuBatchTertundaRef.current = hasil.id_batch;
      setTeksPengumuman(pengumumanBatchDipindahkan(hasil.nama_batch));
      muatRingkasan();
    },
  });

  useEffect(() => {
    if (aksi.dialog === null && fokusJudulTertunda.current) {
      fokusJudulTertunda.current = false;
      judulDaftarRef.current?.focus();
    }
  }, [aksi.dialog]);

  useEffect(() => {
    if (
      aksi.dialog === null &&
      idBatchDiedit === null &&
      fokusMenuBatchTertundaRef.current
    ) {
      const idBatch = fokusMenuBatchTertundaRef.current;
      fokusMenuBatchTertundaRef.current = null;
      refTombolMenuBatch.current[idBatch]?.focus();
    }
  }, [aksi.dialog, idBatchDiedit, daftarBatch]);

  function mulaiEditNama(batch) {
    if (sedangSimpanNama) return;
    setTeksPengumuman("");
    aksi.bersihkanPesan();
    setIdBatchDiedit(batch.id_batch);
  }

  function tutupEditNama(idBatch) {
    fokusMenuBatchTertundaRef.current = idBatch;
    setIdBatchDiedit(null);
  }

  useEffect(() => {
    let dibatalkan = false;
    (async () => {
      try {
        const hasil = await batchApi.daftarBatch();
        if (!dibatalkan) {
          setDaftarBatch(hasil);
          setStatus("siap");
        }
      } catch (error) {
        if (!dibatalkan) {
          setKesalahan(error.pesan);
          setStatus("gagal");
        }
      }
    })();
    return () => {
      dibatalkan = true;
    };
  }, []);

  useEffect(() => {
    muatRingkasan();
  }, [muatRingkasan]);

  function kosongkanForm() {
    setNamaBatch("");
    setKesalahanForm(null);
    setKodeKesalahanForm(null);
  }

  function tanganiToggleForm() {
    if (sedangKirim) return;
    setFormTerbuka((sebelumnya) => !sebelumnya);
    kosongkanForm();
  }

  function tanganiBatal() {
    if (sedangKirim) return;
    kosongkanForm();
    setFormTerbuka(false);
    tombolBuatBatchRef.current?.focus();
  }

  async function tanganiBuatBatch(peristiwa) {
    peristiwa.preventDefault();
    setKesalahanForm(null);
    setKodeKesalahanForm(null);

    if (namaBatch.trim() === "") {
      setKesalahanForm(PESAN_KODE.NAMA_BATCH_KOSONG);
      return;
    }

    setSedangKirim(true);
    try {
      const batch = await batchApi.buatBatch({ nama_batch: namaBatch });
      navigate(`/batch/${batch.id_batch}`);
    } catch (error) {
      setKodeKesalahanForm(error?.kode || null);
      setKesalahanForm(error.pesan || PESAN_KODE.GAGAL_BUAT_BATCH);
      setSedangKirim(false);
    }
  }

  const daftarBatchTerurut = urutkanDaftarBatch(daftarBatch);

  return (
    <>
      <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-6 lg:py-8">
        <div role="status" aria-live="polite" className="sr-only">
          {teksPengumuman}
        </div>
        <div className="flex flex-col gap-1">
          <h1 className="wrap-anywhere text-2xl font-bold leading-8 text-teks">
            Selamat datang, <span className="text-biru-utama">{nama}</span>
          </h1>
          <p className="text-teks-redup">
            Kelola batch koreksi esai Anda di sini.
          </p>
        </div>

        {statusAuth === "terautentikasi" && !statusLangganan && (
          <PesanForm
            varian="galat"
            pesan={PESAN_KODE.GAGAL_MUAT_LANGGANAN}
            kotak
          />
        )}

        {status === "memuat" && (
          <KeadaanData keadaan="memuat" className="min-h-48" />
        )}

        {status === "gagal" && (
          <KeadaanData
            keadaan="gagal"
            pesan={kesalahan || PESAN_KODE.KONEKSI_TERPUTUS}
          />
        )}

        {status === "siap" && (
          <>
            {statusRingkasan === "memuat" && (
              <KeadaanData keadaan="memuat" className="min-h-24" />
            )}
            {statusRingkasan === "siap" &&
              (() => {
                const daftarKartu = kartuRingkasan(ringkasan);
                const kelasGridDesktop =
                  daftarKartu.length <= 2 ? "lg:grid-cols-2" : "lg:grid-cols-4";
                return (
                  <div className={`grid grid-cols-2 gap-4 ${kelasGridDesktop}`}>
                    {daftarKartu.map((kartu) => {
                      const gaya = GAYA_KARTU_RINGKASAN[kartu.label] || {};
                      return (
                        <KartuAngka
                          key={kartu.label}
                          label={kartu.label}
                          nilai={kartu.nilai}
                          satuan={gaya.satuan}
                          warnaTitik={gaya.warnaTitik}
                          kelasNilai="text-biru-utama"
                          kelasKartu="lg:rounded-xl lg:p-5"
                        />
                      );
                    })}
                  </div>
                );
              })()}
            {statusRingkasan === "gagal" && (
              <PesanForm
                varian="galat"
                pesan={PESAN_KODE.GAGAL_MUAT_RINGKASAN}
                kotak
              />
            )}
          </>
        )}

        {status !== "memuat" && (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2
                ref={judulDaftarRef}
                tabIndex={-1}
                className="text-lg font-semibold text-teks lg:text-xl lg:font-bold"
              >
                Batch Koreksi
              </h2>
              <button
                ref={tombolBuatBatchRef}
                type="button"
                onClick={tanganiToggleForm}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-biru-utama bg-biru-utama px-4 font-semibold text-permukaan shadow-sm hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-biru-utama"
              >
                <Plus className="size-4 shrink-0" aria-hidden="true" />
                Buat Batch Baru
              </button>
            </div>

            {formTerbuka && (
              <form
                onSubmit={tanganiBuatBatch}
                noValidate
                className="flex flex-col gap-4 rounded-lg border border-garis bg-permukaan p-6 shadow-sm"
              >
                <label className="flex flex-col gap-1.5">
                  <span className="text-sm font-semibold text-teks">
                    Nama Batch
                  </span>
                  <input
                    type="text"
                    maxLength={100}
                    value={namaBatch}
                    onChange={(peristiwa) =>
                      setNamaBatch(peristiwa.target.value)
                    }
                    aria-invalid={kesalahanForm ? "true" : undefined}
                    aria-describedby={kesalahanForm ? "galat-nama" : undefined}
                    className="h-11 w-full rounded-lg border border-garis bg-permukaan px-3 text-teks aria-invalid:border-kurang-mirip"
                  />
                </label>
                {kesalahanForm && (
                  <PesanForm
                    varian="galat"
                    id="galat-nama"
                    pesan={kesalahanForm}
                    kode={kodeKesalahanForm}
                    className="text-sm leading-5"
                  />
                )}
                <div className="flex gap-2">
                  <button
                    type="submit"
                    disabled={sedangKirim}
                    className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-biru-utama bg-biru-utama px-4 font-semibold text-permukaan disabled:opacity-50"
                  >
                    {sedangKirim && <Spinner ukuran="size-4" />}
                    Buat
                  </button>
                  <button
                    type="button"
                    onClick={tanganiBatal}
                    aria-disabled={sedangKirim ? "true" : undefined}
                    className="inline-flex min-h-11 items-center justify-center rounded-lg border border-garis bg-permukaan px-4 font-semibold text-teks aria-disabled:opacity-50"
                  >
                    Batal
                  </button>
                </div>
              </form>
            )}

            {aksi.pesanAksi && (
              <PesanForm
                varian={aksi.pesanAksi.varian}
                pesan={aksi.pesanAksi.teks}
                kotak
                umumkan={aksi.pesanAksi.varian !== "sukses"}
              />
            )}

            {status === "siap" && daftarBatch.length === 0 && (
              <KeadaanData
                keadaan="kosong"
                pesan={PESAN_KODE.BELUM_ADA_BATCH}
              />
            )}

            {status === "siap" && daftarBatch.length > 0 && (
              <ul className="flex flex-col rounded-lg border border-garis bg-permukaan shadow-sm lg:rounded-xl">
                {daftarBatchTerurut.map((batch) => {
                  const sedangDiedit = idBatchDiedit === batch.id_batch;
                  const selesai = batch.status === "selesai";
                  return (
                    <li
                      key={batch.id_batch}
                      className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-garis p-4 transition-colors first:rounded-t-lg last:rounded-b-lg last:border-b-0 hover:bg-latar/60 lg:px-5 lg:first:rounded-t-xl lg:last:rounded-b-xl"
                    >
                      <div
                        className={`flex min-w-0 flex-1 flex-col gap-1 ${
                          sedangDiedit ? "max-md:basis-full" : ""
                        }`}
                      >
                        {sedangDiedit ? (
                          <FormEditNamaBatch
                            key={batch.id_batch}
                            idBatch={batch.id_batch}
                            namaAwal={batch.nama_batch}
                            onSedangSimpan={setSedangSimpanNama}
                            onSukses={(batchBaru) => {
                              setDaftarBatch((daftar) =>
                                daftar.map((item) =>
                                  item.id_batch === batchBaru.id_batch
                                    ? batchBaru
                                    : item,
                                ),
                              );
                              tutupEditNama(batch.id_batch);
                            }}
                            onBatal={() => tutupEditNama(batch.id_batch)}
                          />
                        ) : (
                          <Link
                            to={`/batch/${batch.id_batch}`}
                            className={`wrap-anywhere font-semibold no-underline hover:underline ${
                              selesai ? "text-teks" : "text-biru-utama"
                            }`}
                          >
                            {batch.nama_batch}
                          </Link>
                        )}
                        <span className="text-sm leading-5 text-teks-redup">
                          {formatTanggal(batch.dibuat_pada)}
                        </span>
                      </div>
                      <Lencana
                        varian={selesai ? "batch_selesai" : "batch_aktif"}
                      />
                      <MenuAksi
                        refTombol={(elemen) => {
                          refTombolMenuBatch.current[batch.id_batch] = elemen;
                        }}
                        label={`Aksi untuk batch ${batch.nama_batch}`}
                        nonaktif={
                          sedangDiedit ||
                          sedangSimpanNama ||
                          aksi.idBatchMemeriksa === batch.id_batch
                        }
                        aksi={[
                          {
                            key: "edit-nama",
                            label: "Edit Nama Batch",
                            onPilih: () => mulaiEditNama(batch),
                          },
                          ...(batch.status !== "selesai"
                            ? [
                                {
                                  key: "selesaikan",
                                  label: "Selesaikan Batch",
                                  onPilih: () => {
                                    setTeksPengumuman("");
                                    setIdBatchDiedit(null);
                                    aksi.pilihSelesaikan(batch);
                                  },
                                },
                              ]
                            : []),
                          {
                            key: "hapus",
                            label: "Hapus Batch",
                            varian: "merusak",
                            onPilih: () => {
                              setTeksPengumuman("");
                              setIdBatchDiedit(null);
                              aksi.pilihHapus(batch);
                            },
                          },
                        ]}
                      />
                    </li>
                  );
                })}
              </ul>
            )}
          </>
        )}
      </main>

      <DialogKonfirmasi
        terbuka={aksi.dialog?.jenis === "selesaikan"}
        judul={PESAN_KODE.JUDUL_SELESAIKAN_BATCH}
        isi={PESAN_KODE.PESAN_SELESAIKAN_BATCH}
        labelBatal="Batal"
        labelYa="Ya"
        tombolUtama="ya"
        prosesBerjalan={aksi.sedangMemproses}
        onBatal={aksi.batalkan}
        onYa={aksi.konfirmasi}
      />

      <DialogKonfirmasi
        terbuka={aksi.dialog?.jenis === "hapus"}
        judul={PESAN_KODE.JUDUL_HAPUS_BATCH}
        isi={PESAN_KODE.PESAN_HAPUS_BATCH}
        labelBatal="Batal"
        labelYa="Ya"
        variasiYa="merusak"
        prosesBerjalan={aksi.sedangMemproses}
        onBatal={aksi.batalkan}
        onYa={aksi.konfirmasi}
      />
    </>
  );
}

export default Beranda;
