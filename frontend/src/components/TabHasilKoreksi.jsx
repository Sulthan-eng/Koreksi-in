import { useEffect, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  BadgeCheck,
  ChevronDown,
  ListFilter,
  Pencil,
  Users,
} from "lucide-react";
import * as batchApi from "../api/batch.js";
import { PESAN_KODE } from "../api/pesan.js";
import { rapikanTeksOcr, teksUntukDisimpan } from "../lib/teksOcr.js";
import {
  OPSI_URUTAN_HASIL,
  URUTAN_BAWAAN,
  pengumumanUrutan,
  statusHeaderKolom,
  statusKontrolUrutan,
  urutanBerikutnyaDariKolom,
  urutkanHasilKoreksi,
} from "../lib/urutanHasil.js";
import KeadaanData from "./KeadaanData.jsx";
import Lencana from "./Lencana.jsx";
import PesanForm from "./PesanForm.jsx";
import Spinner from "./Spinner.jsx";

const BATAS_PANJANG_TEKS_OCR = 10000;
const KELAS_HEADER_DASAR =
  "border-b border-garis p-4 text-left text-sm font-semibold text-teks-redup lg:sticky lg:top-[var(--tinggi-bilah-atas)] lg:z-10 lg:bg-permukaan lg:shadow-[inset_0_-1px_0_0_var(--color-garis)]";

function HeaderKolomUrut({
  kolom,
  label,
  urutan,
  nonaktif,
  onKlik,
  className,
}) {
  const { aktif, ariaSort, ikon } = statusHeaderKolom(urutan, kolom);
  const IkonArah =
    ikon === "arrow-up"
      ? ArrowUp
      : ikon === "arrow-down"
        ? ArrowDown
        : ArrowUpDown;

  return (
    <th
      role="columnheader"
      scope="col"
      aria-sort={ariaSort}
      className={`${KELAS_HEADER_DASAR} ${className}`}
    >
      <button
        type="button"
        aria-disabled={nonaktif ? "true" : undefined}
        onClick={() => onKlik(kolom)}
        className={`inline-flex items-center gap-1.5 text-left font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-biru-utama aria-disabled:cursor-not-allowed aria-disabled:opacity-50 ${
          aktif ? "text-biru-utama" : "text-teks-redup hover:text-teks"
        }`}
      >
        <span>{label}</span>
        <IkonArah
          className={`size-4 shrink-0 ${
            aktif ? "text-biru-utama" : "opacity-50"
          }`}
          aria-hidden="true"
        />
      </button>
    </th>
  );
}

function TeksOcr({ teks }) {
  const refTeks = useRef(null);
  const [dibuka, setDibuka] = useState(false);
  const [terpotong, setTerpotong] = useState(false);

  useEffect(() => {
    const elemen = refTeks.current;
    if (!elemen || dibuka) return undefined;

    function periksaTerpotong() {
      setTerpotong(elemen.scrollHeight > elemen.clientHeight);
    }

    periksaTerpotong();
    const observer = new ResizeObserver(periksaTerpotong);
    observer.observe(elemen);
    return () => observer.disconnect();
  }, [teks, dibuka]);

  if (!teks) {
    return <span className="text-teks-redup">(jawaban tidak ditemukan)</span>;
  }

  return (
    <div>
      <p
        ref={refTeks}
        className={`whitespace-pre-wrap text-teks ${dibuka ? "" : "line-clamp-3"}`}
      >
        {teks}
      </p>
      {(terpotong || dibuka) && (
        <button
          type="button"
          aria-expanded={dibuka}
          onClick={() => setDibuka((sebelumnya) => !sebelumnya)}
          className="mt-1 inline-flex min-h-11 items-center text-sm font-semibold text-biru-utama underline"
        >
          {dibuka ? "Tampilkan ringkas" : "Tampilkan lengkap"}
        </button>
      )}
    </div>
  );
}

function TabHasilKoreksi({ idBatch, daftarSoal, bacaSaja }) {
  const [status, setStatus] = useState("memuat");
  const [daftarHasil, setDaftarHasil] = useState([]);
  const [noSoalDipilih, setNoSoalDipilih] = useState(
    daftarSoal[0]?.no_soal ?? null,
  );
  const [urutan, setUrutan] = useState(URUTAN_BAWAAN);
  const [teksPengumumanUrutan, setTeksPengumumanUrutan] = useState("");

  const [idKoreksiDiedit, setIdKoreksiDiedit] = useState(null);
  const [modeEdit, setModeEdit] = useState(null); // 'teks' | 'nilai'
  const [teksDraft, setTeksDraft] = useState("");
  const [nilaiDraft, setNilaiDraft] = useState("");
  const [sedangSimpan, setSedangSimpan] = useState(false);
  const [kesalahanEdit, setKesalahanEdit] = useState(null);
  const [kesalahanNilai, setKesalahanNilai] = useState(null);
  const [idBaruGagalHitungUlang, setIdBaruGagalHitungUlang] = useState(null);

  const refTeksarea = useRef(null);
  const refInputNilai = useRef(null);
  const refTombolEdit = useRef({});
  const refTombolNilai = useRef({});
  const refFokusTertunda = useRef(null);

  useEffect(() => {
    let dibatalkan = false;
    (async () => {
      try {
        const hasil = await batchApi.daftarHasilKoreksi(idBatch);
        if (!dibatalkan) {
          setDaftarHasil(hasil);
          setStatus("siap");
        }
      } catch {
        if (!dibatalkan) setStatus("gagal");
      }
    })();
    return () => {
      dibatalkan = true;
    };
  }, [idBatch]);

  useEffect(() => {
    if (idKoreksiDiedit && modeEdit === "teks") refTeksarea.current?.focus();
    if (idKoreksiDiedit && modeEdit === "nilai") refInputNilai.current?.focus();
  }, [idKoreksiDiedit, modeEdit]);

  useEffect(() => {
    if (idKoreksiDiedit !== null || !refFokusTertunda.current) return;
    const { idKoreksi, jenis } = refFokusTertunda.current;
    refFokusTertunda.current = null;
    const petaRef = jenis === "nilai" ? refTombolNilai : refTombolEdit;
    petaRef.current[idKoreksi]?.focus();
  }, [daftarHasil, idKoreksiDiedit]);

  function ubahUrutan(urutanBaru) {
    setUrutan(urutanBaru);
    setTeksPengumumanUrutan(pengumumanUrutan(urutanBaru));
  }

  function tanganiKlikHeaderKolom(kolom) {
    const berikutnya = urutanBerikutnyaDariKolom(
      urutan,
      kolom,
      idKoreksiDiedit !== null,
    );
    if (berikutnya !== urutan) {
      ubahUrutan(berikutnya);
    }
  }

  function mulaiEdit(item) {
    setIdKoreksiDiedit(item.id_koreksi);
    setModeEdit("teks");
    setTeksDraft(rapikanTeksOcr(item.teks_ocr));
    setKesalahanEdit(null);
  }

  function batalEdit(item) {
    setIdKoreksiDiedit(null);
    setModeEdit(null);
    setTeksDraft("");
    setKesalahanEdit(null);
    refTombolEdit.current[item.id_koreksi]?.focus();
  }

  function mulaiEditNilai(item) {
    setIdKoreksiDiedit(item.id_koreksi);
    setModeEdit("nilai");
    setNilaiDraft(String(item.skor_revisi ?? item.skor_sistem ?? ""));
    setKesalahanNilai(null);
  }

  function batalEditNilai(item) {
    setIdKoreksiDiedit(null);
    setModeEdit(null);
    setNilaiDraft("");
    setKesalahanNilai(null);
    refTombolNilai.current[item.id_koreksi]?.focus();
  }

  async function tanganiSimpan(item) {
    if (!teksDraft.trim()) {
      setKesalahanEdit(PESAN_KODE.TEKS_OCR_KOSONG);
      return;
    }
    if (Array.from(teksDraft.trim()).length > BATAS_PANJANG_TEKS_OCR) {
      setKesalahanEdit(PESAN_KODE.TEKS_OCR_TERLALU_PANJANG);
      return;
    }

    setSedangSimpan(true);
    setKesalahanEdit(null);
    try {
      const hasilBaru = await batchApi.ubahTeksOcr(idBatch, item.id_koreksi, {
        teks_ocr: teksUntukDisimpan(teksDraft, item.teks_ocr),
      });
      setDaftarHasil((sebelumnya) =>
        sebelumnya.map((baris) =>
          baris.id_koreksi === hasilBaru.id_koreksi
            ? {
                ...baris,
                teks_ocr: hasilBaru.teks_ocr,
                skor_sistem: hasilBaru.skor_sistem,
                kategori: hasilBaru.kategori,
                skor_hitung_ulang: hasilBaru.skor_hitung_ulang,
              }
            : baris,
        ),
      );
      setIdBaruGagalHitungUlang(
        hasilBaru.skor_hitung_ulang ? hasilBaru.id_koreksi : null,
      );
      setIdKoreksiDiedit(null);
      setModeEdit(null);
      setTeksDraft("");
      refFokusTertunda.current = {
        idKoreksi: item.id_koreksi,
        jenis: "edit",
      };
    } catch (error) {
      setKesalahanEdit(error.pesan);
    } finally {
      setSedangSimpan(false);
    }
  }

  async function tanganiSimpanNilai(item) {
    const teks = nilaiDraft.trim();
    const n = Number(teks);
    const valid =
      teks !== "" &&
      !Number.isNaN(n) &&
      Number.isInteger(n) &&
      String(n) === teks;
    if (!valid || n < 0 || n > 100) {
      setKesalahanNilai(PESAN_KODE.NILAI_AKHIR_TIDAK_VALID);
      return;
    }

    setSedangSimpan(true);
    setKesalahanNilai(null);
    try {
      const hasilBaru = await batchApi.ubahNilaiAkhir(
        idBatch,
        item.id_koreksi,
        {
          skor_revisi: n,
        },
      );
      setDaftarHasil((sebelumnya) =>
        sebelumnya.map((baris) =>
          baris.id_koreksi === hasilBaru.id_koreksi
            ? { ...baris, skor_revisi: hasilBaru.skor_revisi }
            : baris,
        ),
      );
      setIdKoreksiDiedit(null);
      setModeEdit(null);
      setNilaiDraft("");
      refFokusTertunda.current = {
        idKoreksi: item.id_koreksi,
        jenis: "nilai",
      };
    } catch (error) {
      setKesalahanNilai(error.pesan);
    } finally {
      setSedangSimpan(false);
    }
  }

  if (status === "memuat") {
    return <KeadaanData keadaan="memuat" className="p-8" />;
  }

  if (status === "gagal") {
    return <KeadaanData keadaan="gagal" pesan={PESAN_KODE.KONEKSI_TERPUTUS} />;
  }

  const hasilSoalTerpilih = daftarHasil.filter(
    (item) => item.no_soal === noSoalDipilih,
  );
  const hasilDitampilkan = urutkanHasilKoreksi(hasilSoalTerpilih, urutan);
  const { tampil: tampilKontrolUrutan, nonaktif: kunciUrutan } =
    statusKontrolUrutan({
      jumlahHasil: hasilSoalTerpilih.length,
      sedangMengedit: idKoreksiDiedit !== null,
    });

  return (
    <div>
      <div role="status" aria-live="polite" className="sr-only">
        {teksPengumumanUrutan}
      </div>

      {daftarSoal.length > 0 && (
        <div className="mb-4 flex flex-col gap-3 rounded-lg border border-garis bg-permukaan p-4 shadow-sm lg:flex-row lg:items-center lg:gap-4">
          <div className="grid grid-cols-2 gap-2.5 lg:flex lg:flex-row lg:items-center lg:gap-4">
            <div className="flex flex-col gap-1 lg:flex-row lg:items-center lg:gap-2">
              <label
                htmlFor="pilih-soal-hasil"
                className="text-xs font-semibold text-teks-redup lg:text-sm"
              >
                Soal
              </label>
              <div className="relative w-full lg:w-36">
                <select
                  id="pilih-soal-hasil"
                  aria-label="Soal"
                  disabled={idKoreksiDiedit !== null}
                  value={noSoalDipilih ?? ""}
                  onChange={(peristiwa) =>
                    setNoSoalDipilih(Number(peristiwa.target.value))
                  }
                  className="h-11 w-full appearance-none rounded-lg border border-garis bg-latar pl-3 pr-8 text-sm font-medium text-teks disabled:opacity-50"
                >
                  {daftarSoal.map((soal) => (
                    <option key={soal.id_soal} value={soal.no_soal}>
                      Soal {soal.no_soal}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-teks-redup"
                  aria-hidden="true"
                />
              </div>
            </div>

            {tampilKontrolUrutan && (
              <div className="flex flex-col gap-1 lg:flex-row lg:items-center lg:gap-2">
                <label
                  htmlFor="urutkan-hasil-koreksi"
                  className="text-xs font-semibold text-teks-redup lg:text-sm"
                >
                  Urutkan
                </label>
                <div className="relative w-full lg:w-64">
                  <select
                    id="urutkan-hasil-koreksi"
                    disabled={kunciUrutan}
                    value={urutan}
                    onChange={(peristiwa) => ubahUrutan(peristiwa.target.value)}
                    className="h-11 w-full appearance-none rounded-lg border border-garis bg-biru-muda pl-3 pr-9 text-sm font-medium text-biru-utama disabled:opacity-50"
                  >
                    {OPSI_URUTAN_HASIL.map((opsi) => (
                      <option key={opsi.nilai} value={opsi.nilai}>
                        {opsi.label}
                      </option>
                    ))}
                  </select>
                  <ListFilter
                    className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-biru-utama"
                    aria-hidden="true"
                  />
                </div>
              </div>
            )}
          </div>

          {tampilKontrolUrutan && (
            <p className="inline-flex items-center gap-1.5 text-sm font-medium text-teks-redup max-lg:justify-end lg:ml-auto">
              <Users className="size-4 shrink-0" aria-hidden="true" />
              <span>{hasilSoalTerpilih.length} peserta didik</span>
            </p>
          )}
        </div>
      )}

      {hasilDitampilkan.length === 0 ? (
        <KeadaanData keadaan="kosong" pesan={PESAN_KODE.BELUM_ADA_HASIL_SOAL} />
      ) : (
        <div className="overflow-clip rounded-lg border border-garis bg-permukaan max-lg:overflow-visible max-lg:border-0 max-lg:bg-transparent">
          <table
            role="table"
            className="w-full border-collapse max-lg:block lg:table-fixed"
          >
            <thead role="rowgroup" className="max-lg:hidden">
              <tr role="row">
                <HeaderKolomUrut
                  kolom="nama"
                  label="Peserta Didik"
                  urutan={urutan}
                  nonaktif={kunciUrutan}
                  onKlik={tanganiKlikHeaderKolom}
                  className="lg:w-[19%]"
                />
                <th
                  role="columnheader"
                  scope="col"
                  className={`${KELAS_HEADER_DASAR} lg:w-[29%]`}
                >
                  Teks OCR
                </th>
                <HeaderKolomUrut
                  kolom="skor"
                  label="Skor Kemiripan"
                  urutan={urutan}
                  nonaktif={kunciUrutan}
                  onKlik={tanganiKlikHeaderKolom}
                  className="lg:w-[11%]"
                />
                <HeaderKolomUrut
                  kolom="kategori"
                  label="Kategori Kualitatif"
                  urutan={urutan}
                  nonaktif={kunciUrutan}
                  onKlik={tanganiKlikHeaderKolom}
                  className="lg:w-[12%]"
                />
                <HeaderKolomUrut
                  kolom="nilai_akhir"
                  label="Nilai Akhir"
                  urutan={urutan}
                  nonaktif={kunciUrutan}
                  onKlik={tanganiKlikHeaderKolom}
                  className="lg:w-[8%]"
                />
                {!bacaSaja && (
                  <th
                    role="columnheader"
                    scope="col"
                    className={`${KELAS_HEADER_DASAR} lg:w-[21%]`}
                  >
                    Aksi
                  </th>
                )}
              </tr>
            </thead>
            <tbody role="rowgroup" className="max-lg:block">
              {hasilDitampilkan.map((item) => {
                const sedangDiedit =
                  !bacaSaja &&
                  idKoreksiDiedit === item.id_koreksi &&
                  modeEdit === "teks";
                const sedangEditNilai =
                  !bacaSaja &&
                  idKoreksiDiedit === item.id_koreksi &&
                  modeEdit === "nilai";
                const kunciBarisLain =
                  idKoreksiDiedit !== null &&
                  idKoreksiDiedit !== item.id_koreksi;
                const kunciEdit = kunciBarisLain || sedangEditNilai;
                const kunciNilai = kunciBarisLain || sedangDiedit;

                return (
                  <tr
                    key={item.id_koreksi}
                    role="row"
                    className="border-b border-garis last:border-b-0 max-lg:mb-3 max-lg:grid max-lg:grid-cols-2 max-lg:gap-x-3 max-lg:gap-y-3 max-lg:rounded-lg max-lg:border max-lg:border-garis max-lg:bg-permukaan max-lg:p-4 max-lg:shadow-sm max-lg:last:mb-0"
                  >
                    <td
                      role="cell"
                      className="p-4 align-top max-lg:col-start-1 max-lg:row-start-1 max-lg:self-center max-lg:p-0"
                    >
                      <span className="wrap-anywhere text-teks max-lg:text-base max-lg:font-semibold">
                        {item.nama_peserta_didik}
                      </span>
                    </td>
                    <td
                      role="cell"
                      className="p-4 align-top max-lg:col-span-2 max-lg:row-start-2 max-lg:p-0"
                    >
                      {sedangDiedit ? (
                        <form
                          onSubmit={(peristiwa) => {
                            peristiwa.preventDefault();
                            tanganiSimpan(item);
                          }}
                          noValidate
                          className="flex flex-col gap-2"
                        >
                          <label className="flex flex-col gap-1.5">
                            <span className="sr-only">
                              Teks OCR untuk {item.nama_peserta_didik}
                            </span>
                            <textarea
                              ref={refTeksarea}
                              rows={4}
                              value={teksDraft}
                              onChange={(peristiwa) =>
                                setTeksDraft(peristiwa.target.value)
                              }
                              onKeyDown={(peristiwa) => {
                                if (
                                  peristiwa.key === "Escape" &&
                                  !sedangSimpan
                                ) {
                                  peristiwa.preventDefault();
                                  batalEdit(item);
                                }
                              }}
                              aria-invalid={kesalahanEdit ? "true" : undefined}
                              aria-describedby={
                                kesalahanEdit
                                  ? `galat-edit-${item.id_koreksi}`
                                  : undefined
                              }
                              className="w-full rounded-lg border border-garis bg-permukaan p-3 text-teks aria-invalid:border-kurang-mirip"
                            />
                          </label>
                          {kesalahanEdit && (
                            <PesanForm
                              varian="galat"
                              id={`galat-edit-${item.id_koreksi}`}
                              pesan={kesalahanEdit}
                              className="text-sm leading-5"
                            />
                          )}
                          <div className="flex flex-wrap gap-2">
                            <button
                              type="submit"
                              aria-disabled={sedangSimpan ? "true" : undefined}
                              onClick={(peristiwa) => {
                                if (sedangSimpan) peristiwa.preventDefault();
                              }}
                              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-biru-utama bg-biru-utama px-4 text-sm font-semibold text-permukaan aria-disabled:opacity-50"
                            >
                              {sedangSimpan && <Spinner ukuran="size-4" />}
                              Simpan
                            </button>
                            <button
                              type="button"
                              aria-disabled={sedangSimpan ? "true" : undefined}
                              onClick={() => {
                                if (sedangSimpan) return;
                                batalEdit(item);
                              }}
                              className="inline-flex min-h-11 items-center justify-center rounded-lg border border-garis bg-permukaan px-4 text-sm font-semibold text-teks aria-disabled:opacity-50"
                            >
                              Batal
                            </button>
                          </div>
                        </form>
                      ) : (
                        <TeksOcr teks={rapikanTeksOcr(item.teks_ocr)} />
                      )}
                    </td>
                    <td
                      role="cell"
                      className="p-4 align-top max-lg:col-start-1 max-lg:row-start-3 max-lg:border-t max-lg:border-garis max-lg:p-0 max-lg:pt-3"
                    >
                      <span className="hidden text-xs font-semibold text-teks-redup max-lg:mb-1 max-lg:block">
                        Skor Kemiripan
                      </span>
                      <span className="text-teks max-lg:text-lg max-lg:font-bold">
                        {item.skor_sistem}
                      </span>
                    </td>
                    <td
                      role="cell"
                      className="p-4 align-top max-lg:col-start-2 max-lg:row-start-1 max-lg:flex max-lg:flex-col max-lg:items-end max-lg:justify-self-end max-lg:p-0"
                    >
                      <Lencana varian={item.kategori} />
                      {item.skor_hitung_ulang &&
                        (idBaruGagalHitungUlang === item.id_koreksi ? (
                          <PesanForm
                            varian="galat"
                            pesan="Teks tersimpan, tetapi skor belum berhasil dihitung ulang. Coba lagi."
                            className="mt-1 text-sm leading-5 max-lg:text-right"
                          />
                        ) : (
                          <p className="mt-1 text-sm leading-5 text-kurang-mirip max-lg:text-right">
                            Teks tersimpan, tetapi skor belum berhasil dihitung
                            ulang. Coba lagi.
                          </p>
                        ))}
                    </td>
                    <td
                      role="cell"
                      className={`p-4 align-top max-lg:p-0 ${
                        sedangEditNilai
                          ? "max-lg:col-span-2 max-lg:row-start-4"
                          : "max-lg:col-start-2 max-lg:row-start-3 max-lg:border-t max-lg:border-garis max-lg:pt-3"
                      }`}
                    >
                      <span className="hidden text-xs font-semibold text-teks-redup max-lg:mb-1 max-lg:block">
                        Nilai Akhir
                      </span>
                      {sedangEditNilai ? (
                        <form
                          onSubmit={(peristiwa) => {
                            peristiwa.preventDefault();
                            tanganiSimpanNilai(item);
                          }}
                          noValidate
                          className="flex flex-col gap-2"
                        >
                          <label className="flex flex-col gap-1.5">
                            <span className="sr-only">
                              Nilai Akhir untuk {item.nama_peserta_didik}
                            </span>
                            <input
                              ref={refInputNilai}
                              type="number"
                              inputMode="numeric"
                              min={0}
                              max={100}
                              step={1}
                              value={nilaiDraft}
                              onChange={(peristiwa) =>
                                setNilaiDraft(peristiwa.target.value)
                              }
                              onKeyDown={(peristiwa) => {
                                if (
                                  peristiwa.key === "Escape" &&
                                  !sedangSimpan
                                ) {
                                  peristiwa.preventDefault();
                                  batalEditNilai(item);
                                }
                              }}
                              aria-invalid={kesalahanNilai ? "true" : undefined}
                              aria-describedby={
                                kesalahanNilai
                                  ? `galat-nilai-${item.id_koreksi}`
                                  : undefined
                              }
                              className="w-24 rounded-lg border border-garis bg-permukaan p-2 text-teks aria-invalid:border-kurang-mirip"
                            />
                          </label>
                          {kesalahanNilai && (
                            <PesanForm
                              varian="galat"
                              id={`galat-nilai-${item.id_koreksi}`}
                              pesan={kesalahanNilai}
                              className="text-sm leading-5"
                            />
                          )}
                          <div className="flex flex-wrap gap-2">
                            <button
                              type="submit"
                              aria-disabled={sedangSimpan ? "true" : undefined}
                              onClick={(peristiwa) => {
                                if (sedangSimpan) peristiwa.preventDefault();
                              }}
                              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-biru-utama bg-biru-utama px-4 text-sm font-semibold text-permukaan aria-disabled:opacity-50"
                            >
                              {sedangSimpan && <Spinner ukuran="size-4" />}
                              Simpan
                            </button>
                            <button
                              type="button"
                              aria-disabled={sedangSimpan ? "true" : undefined}
                              onClick={() => {
                                if (sedangSimpan) return;
                                batalEditNilai(item);
                              }}
                              className="inline-flex min-h-11 items-center justify-center rounded-lg border border-garis bg-permukaan px-4 text-sm font-semibold text-teks aria-disabled:opacity-50"
                            >
                              Batal
                            </button>
                          </div>
                        </form>
                      ) : item.skor_revisi != null ? (
                        <span className="font-semibold text-teks max-lg:inline-block max-lg:rounded-md max-lg:bg-biru-muda max-lg:px-2 max-lg:py-0.5 max-lg:text-base max-lg:font-bold max-lg:text-biru-utama">
                          {item.skor_revisi}
                        </span>
                      ) : (
                        <>
                          <span aria-hidden="true">—</span>
                          <span className="sr-only">Belum diisi</span>
                        </>
                      )}
                    </td>
                    {!bacaSaja && (
                      <td
                        role="cell"
                        className="p-4 align-top max-lg:col-span-2 max-lg:p-0"
                      >
                        <div className="flex flex-col gap-2 max-lg:grid max-lg:grid-cols-5">
                          <button
                            type="button"
                            ref={(el) => {
                              refTombolEdit.current[item.id_koreksi] = el;
                            }}
                            aria-label={`Edit jawaban ${item.nama_peserta_didik}`}
                            aria-disabled={kunciEdit ? "true" : undefined}
                            onClick={() => {
                              if (kunciEdit) return;
                              mulaiEdit(item);
                            }}
                            className="inline-flex min-h-11 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-garis bg-latar px-3 text-sm font-semibold text-teks aria-disabled:opacity-50 max-lg:col-span-2 lg:justify-start"
                          >
                            <Pencil
                              className="size-4 shrink-0"
                              aria-hidden="true"
                            />
                            Edit
                          </button>
                          <button
                            type="button"
                            ref={(el) => {
                              refTombolNilai.current[item.id_koreksi] = el;
                            }}
                            aria-label={`Ubah Nilai Akhir ${item.nama_peserta_didik}`}
                            aria-disabled={kunciNilai ? "true" : undefined}
                            onClick={() => {
                              if (kunciNilai) return;
                              mulaiEditNilai(item);
                            }}
                            className="inline-flex min-h-11 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-biru-muda bg-biru-muda px-3 text-sm font-semibold text-biru-utama aria-disabled:opacity-50 max-lg:col-span-3 lg:justify-start"
                          >
                            <BadgeCheck
                              className="size-4 shrink-0"
                              aria-hidden="true"
                            />
                            Ubah Nilai Akhir
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default TabHasilKoreksi;
