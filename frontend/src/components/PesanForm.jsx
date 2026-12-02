import { Link } from "react-router-dom";
import { pecahPesanPenolakanLangganan } from "../lib/langganan.js";

const VARIAN_PESAN = {
  sukses: {
    role: "status",
    warna: "text-sangat-mirip",
    latar: "bg-sangat-mirip-latar",
  },
  galat: {
    role: "alert",
    warna: "text-kurang-mirip",
    latar: "bg-kurang-mirip-latar",
  },
  netral: {
    warna: "text-teks",
    latar: "bg-biru-muda",
  },
};

function PesanForm({
  varian = "galat",
  pesan,
  kode,
  id,
  className = "",
  kotak = false,
  umumkan = true,
}) {
  if (!pesan) return null;

  const konfigurasi = VARIAN_PESAN[varian] ?? VARIAN_PESAN.galat;
  const pecahanTautan = pecahPesanPenolakanLangganan(kode, pesan);

  const kotakClass = kotak
    ? `rounded-lg px-4 py-3 text-sm leading-5 ${konfigurasi.latar}`
    : "";

  return (
    <p
      id={id}
      role={umumkan ? konfigurasi.role : undefined}
      className={`${konfigurasi.warna} ${kotakClass} ${className}`.trim()}
    >
      {pecahanTautan ? (
        <>
          {pecahanTautan.awalan}
          <Link to="/langganan" className="font-semibold underline">
            {pecahanTautan.teksTautan}
          </Link>
          {pecahanTautan.akhiran}
        </>
      ) : (
        pesan
      )}
    </p>
  );
}

export default PesanForm;
