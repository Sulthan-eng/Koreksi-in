import { pesanBerlakuHingga } from "../api/pesan.js";
import { formatTanggalWib } from "../lib/akunPengajar.js";
import Lencana from "./Lencana.jsx";

const KELAS_HEADER_KOLOM = "px-3 py-4 text-sm font-semibold leading-5";
const KELAS_TOMBOL_AKSI =
  "inline-flex min-h-11 items-center justify-center rounded-lg border border-garis bg-permukaan px-3 py-2 text-sm font-semibold whitespace-nowrap";

function SelAkun({ label, className = "", children }) {
  return (
    <td
      className={`px-3 py-4 align-top max-lg:block max-lg:p-0 ${className}`.trim()}
    >
      <span
        aria-hidden="true"
        className="hidden text-xs font-semibold text-teks-redup max-lg:mb-1 max-lg:block"
      >
        {label}
      </span>
      {children}
    </td>
  );
}

function TabelAkunPengajar({
  daftarAkun,
  onBukaUbahLangganan,
  onBukaNonaktifkan,
  onBukaAktifkan,
}) {
  return (
    <div className="rounded-lg border border-garis bg-permukaan shadow-sm max-lg:border-0 max-lg:bg-transparent max-lg:shadow-none">
      <table className="w-full text-left text-base leading-6 max-lg:block lg:table-fixed">
        <thead className="max-lg:sr-only">
          <tr className="border-b border-garis text-teks-redup">
            <th scope="col" className={`${KELAS_HEADER_KOLOM} lg:w-[13%]`}>
              Nama
            </th>
            <th
              scope="col"
              className={`${KELAS_HEADER_KOLOM} lg:w-[24%] lg:pr-5`}
            >
              Email
            </th>
            <th scope="col" className={`${KELAS_HEADER_KOLOM} lg:w-[15%]`}>
              Langganan
            </th>
            <th scope="col" className={`${KELAS_HEADER_KOLOM} lg:w-[11%]`}>
              Status akun
            </th>
            <th scope="col" className={`${KELAS_HEADER_KOLOM} lg:w-[12%]`}>
              Tanggal daftar
            </th>
            <th scope="col" className={`${KELAS_HEADER_KOLOM} lg:w-[8%]`}>
              Jumlah batch
            </th>
            <th scope="col" className={`${KELAS_HEADER_KOLOM} lg:w-[17%]`}>
              Aksi
            </th>
          </tr>
        </thead>
        <tbody className="max-lg:block">
          {daftarAkun.map((akun) => {
            const nonaktif = akun.dinonaktifkan_pada !== null;
            return (
              <tr
                key={akun.id_pengguna}
                className="border-b border-garis last:border-b-0 max-lg:mb-3 max-lg:grid max-lg:grid-cols-2 max-lg:gap-x-3 max-lg:gap-y-3 max-lg:rounded-lg max-lg:border max-lg:border-garis max-lg:bg-permukaan max-lg:p-4 max-lg:shadow-sm max-lg:last:mb-0 sm:max-lg:grid-cols-4 sm:max-lg:gap-x-4"
              >
                <th
                  scope="row"
                  className="px-3 py-4 align-top text-left font-semibold wrap-anywhere text-teks max-lg:col-span-2 max-lg:p-0 max-lg:text-base"
                >
                  {akun.nama}
                </th>
                <SelAkun
                  label="Email"
                  className="wrap-anywhere max-lg:col-span-2 lg:pr-5"
                >
                  {akun.email}
                </SelAkun>
                <SelAkun
                  label="Langganan"
                  className="max-lg:border-t max-lg:border-garis max-lg:pt-3"
                >
                  <Lencana varian={akun.status_langganan} />
                  {akun.status_langganan === "pro" && akun.masa_berlaku_pro && (
                    <span className="mt-1 block text-sm leading-5 text-teks-redup">
                      {pesanBerlakuHingga(
                        formatTanggalWib(akun.masa_berlaku_pro),
                      )}
                    </span>
                  )}
                </SelAkun>
                <SelAkun
                  label="Status akun"
                  className="max-lg:border-t max-lg:border-garis max-lg:pt-3"
                >
                  <Lencana varian={nonaktif ? "nonaktif" : "aktif"} />
                </SelAkun>
                <SelAkun
                  label="Tanggal daftar"
                  className="sm:max-lg:border-t sm:max-lg:border-garis sm:max-lg:pt-3"
                >
                  {formatTanggalWib(akun.dibuat_pada)}
                </SelAkun>
                <SelAkun
                  label="Jumlah batch"
                  className="sm:max-lg:border-t sm:max-lg:border-garis sm:max-lg:pt-3"
                >
                  {akun.jumlah_batch}
                </SelAkun>
                <SelAkun
                  label="Aksi"
                  className="max-lg:col-span-2 max-lg:border-t max-lg:border-garis max-lg:pt-3 sm:max-lg:col-span-4"
                >
                  <div className="flex flex-col items-start gap-2 max-lg:flex-row max-lg:flex-wrap">
                    <button
                      type="button"
                      aria-label={`Ubah Langganan ${akun.nama}`}
                      onClick={(peristiwa) =>
                        onBukaUbahLangganan(akun, peristiwa.currentTarget)
                      }
                      className={`${KELAS_TOMBOL_AKSI} text-teks`}
                    >
                      Ubah Langganan
                    </button>
                    {nonaktif ? (
                      <button
                        type="button"
                        aria-label={`Aktifkan ${akun.nama}`}
                        onClick={(peristiwa) =>
                          onBukaAktifkan(akun, peristiwa.currentTarget)
                        }
                        className={`${KELAS_TOMBOL_AKSI} text-teks`}
                      >
                        Aktifkan
                      </button>
                    ) : (
                      <button
                        type="button"
                        aria-label={`Nonaktifkan ${akun.nama}`}
                        onClick={(peristiwa) =>
                          onBukaNonaktifkan(akun, peristiwa.currentTarget)
                        }
                        className={`${KELAS_TOMBOL_AKSI} text-kurang-mirip`}
                      >
                        Nonaktifkan
                      </button>
                    )}
                  </div>
                </SelAkun>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export default TabelAkunPengajar;
