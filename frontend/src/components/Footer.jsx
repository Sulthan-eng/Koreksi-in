import { Link } from "react-router-dom";
import { MessageCircle } from "lucide-react";
import {
  PESAN_HUBUNGI_KAMI,
  buatTautanWhatsAppAdmin,
} from "../lib/kontakAdmin.js";

const NOMOR_WA_ADMIN = import.meta.env.VITE_NOMOR_WA_ADMIN;

const KELAS_TAUTAN_FOOTER =
  "inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-sm font-semibold leading-5 text-permukaan no-underline hover:text-merek-hijau focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-merek-hijau";

function Footer({ nomorWaAdmin = NOMOR_WA_ADMIN }) {
  const tautanWhatsApp = buatTautanWhatsAppAdmin({
    nomor: nomorWaAdmin,
    pesan: PESAN_HUBUNGI_KAMI,
  });

  return (
    <footer className="mt-auto bg-teks px-4 py-10 text-permukaan print:hidden">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center">
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex shrink-0 items-center justify-center rounded-lg bg-permukaan p-1.5">
                <img src="/logo-ikon.png" alt="" className="h-8 w-auto" />
              </span>
              <span className="text-lg font-bold">Koreksi-in</span>
            </div>
            <p className="text-sm leading-5 text-garis">
              Penilaian jawaban esai otomatis berdasarkan kemiripan makna
            </p>
          </div>

          <nav
            aria-label="Tautan footer"
            className="flex flex-wrap items-center gap-x-4 gap-y-1 lg:flex-1 lg:justify-center"
          >
            <Link to="/kebijakan-privasi" className={KELAS_TAUTAN_FOOTER}>
              Kebijakan Privasi
            </Link>
            {tautanWhatsApp && (
              <a
                href={tautanWhatsApp}
                target="_blank"
                rel="noopener noreferrer"
                className={KELAS_TAUTAN_FOOTER}
              >
                <MessageCircle className="size-4 shrink-0" aria-hidden="true" />
                Hubungi kami
              </a>
            )}
          </nav>
        </div>

        <div className="border-t border-biru-utama pt-6">
          <p className="text-sm leading-5 text-garis">
            © 2026 Koreksi-in · Proyek Informatika Institut Teknologi Kalimantan
          </p>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
