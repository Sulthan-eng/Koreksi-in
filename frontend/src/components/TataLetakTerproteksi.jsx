import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { berandaUntukPeran } from "../lib/peran.js";
import BilahAtas from "./BilahAtas.jsx";
import Footer from "./Footer.jsx";

function TataLetakTerproteksi({ peran }) {
  const { status, keluarSengaja, peran: peranPengguna } = useAuth();

  if (status !== "terautentikasi") {
    return <Navigate to={keluarSengaja ? "/" : "/masuk"} replace />;
  }

  if (peran && peranPengguna !== peran) {
    return <Navigate to={berandaUntukPeran(peranPengguna)} replace />;
  }

  return (
    <div className="flex min-h-dvh flex-col bg-latar text-teks print:min-h-0 print:bg-permukaan">
      <BilahAtas varian={peran || "pengajar"} />
      <Outlet />
      <Footer />
    </div>
  );
}

export default TataLetakTerproteksi;
