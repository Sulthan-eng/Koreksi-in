import { useEffect, useRef, useState } from "react";
import * as batchApi from "../api/batch.js";
import {
  MAKS_PANJANG_NAMA_BATCH,
  pesanGalatUbahNamaBatch,
  siapkanSimpanNamaBatch,
} from "../lib/namaBatch.js";
import PesanForm from "./PesanForm.jsx";
import Spinner from "./Spinner.jsx";

function FormEditNamaBatch({
  idBatch,
  namaAwal,
  ukuran = "standar",
  onSukses,
  onBatal,
  onSedangSimpan,
}) {
  const [namaDraft, setNamaDraft] = useState(namaAwal ?? "");
  const [galat, setGalat] = useState(null);
  const [sedangSimpan, setSedangSimpan] = useState(false);
  const inputRef = useRef(null);
  const idGalat = `galat-nama-batch-${idBatch}`;

  useEffect(() => {
    const elemen = inputRef.current;
    if (!elemen) return;
    elemen.focus();
    elemen.select();
  }, []);

  function perbaruiSedangSimpan(berjalan) {
    setSedangSimpan(berjalan);
    onSedangSimpan?.(berjalan);
  }

  function tanganiBatal() {
    if (sedangSimpan) return;
    onBatal();
  }

  async function tanganiSubmit(peristiwa) {
    peristiwa.preventDefault();
    if (sedangSimpan) return;

    const persiapan = siapkanSimpanNamaBatch(namaDraft, namaAwal);
    if (persiapan.status === "galat") {
      setGalat(persiapan.pesan);
      inputRef.current?.focus();
      return;
    }
    if (persiapan.status === "tidak_berubah") {
      onBatal();
      return;
    }

    perbaruiSedangSimpan(true);
    setGalat(null);
    try {
      const batchTerbaru = await batchApi.ubahNamaBatch(idBatch, {
        nama_batch: persiapan.nama_batch,
      });
      perbaruiSedangSimpan(false);
      onSukses(batchTerbaru);
    } catch (error) {
      perbaruiSedangSimpan(false);
      if (error?.kode !== "SESI_BERAKHIR") {
        setGalat(pesanGalatUbahNamaBatch(error));
        inputRef.current?.focus();
      }
    }
  }

  return (
    <form
      noValidate
      onSubmit={tanganiSubmit}
      className="flex flex-col gap-2 md:flex-row md:items-start"
    >
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <label className="min-w-0">
          <span className="sr-only">Nama batch</span>
          <input
            ref={inputRef}
            type="text"
            maxLength={MAKS_PANJANG_NAMA_BATCH}
            value={namaDraft}
            readOnly={sedangSimpan}
            aria-disabled={sedangSimpan ? "true" : undefined}
            aria-invalid={galat ? "true" : undefined}
            aria-describedby={galat ? idGalat : undefined}
            onChange={(peristiwa) => {
              setNamaDraft(peristiwa.target.value);
              if (galat) setGalat(null);
            }}
            onKeyDown={(peristiwa) => {
              if (peristiwa.key === "Escape" && !sedangSimpan) {
                peristiwa.preventDefault();
                tanganiBatal();
              }
            }}
            className={
              ukuran === "judul"
                ? "min-h-11 w-full rounded-lg border border-garis bg-permukaan px-3 py-1 text-3xl font-bold leading-9 text-teks aria-disabled:opacity-50 aria-invalid:border-kurang-mirip"
                : "h-11 w-full rounded-lg border border-garis bg-permukaan px-3 text-base font-normal text-teks aria-disabled:opacity-50 aria-invalid:border-kurang-mirip"
            }
          />
        </label>
        {galat && (
          <PesanForm
            varian="galat"
            id={idGalat}
            pesan={galat}
            className="text-sm leading-5"
          />
        )}
      </div>
      <div className="flex shrink-0 flex-wrap gap-2">
        <button
          type="submit"
          aria-disabled={sedangSimpan ? "true" : undefined}
          onClick={(peristiwa) => {
            if (sedangSimpan) peristiwa.preventDefault();
          }}
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-biru-utama bg-biru-utama px-4 text-sm font-semibold text-permukaan aria-disabled:opacity-50"
        >
          {sedangSimpan && <Spinner ukuran="size-4" />}
          Simpan Perubahan
        </button>
        <button
          type="button"
          aria-disabled={sedangSimpan ? "true" : undefined}
          onClick={tanganiBatal}
          className="inline-flex min-h-11 items-center justify-center rounded-lg border border-garis bg-permukaan px-4 text-sm font-semibold text-teks aria-disabled:opacity-50"
        >
          Batal
        </button>
      </div>
    </form>
  );
}

export default FormEditNamaBatch;
