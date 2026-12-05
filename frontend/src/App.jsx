import {
  Navigate,
  Outlet,
  Route,
  RouterProvider,
  ScrollRestoration,
  createBrowserRouter,
  createRoutesFromElements,
} from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext.jsx";
import { berandaUntukPeran } from "./lib/peran.js";
import KeadaanData from "./components/KeadaanData.jsx";
import TataLetakPublikKonten from "./components/TataLetakPublikKonten.jsx";
import TataLetakTerproteksi from "./components/TataLetakTerproteksi.jsx";
import Masuk from "./pages/Masuk.jsx";
import Daftar from "./pages/Daftar.jsx";
import LupaPassword from "./pages/LupaPassword.jsx";
import VerifikasiEmail from "./pages/VerifikasiEmail.jsx";
import AturUlangPassword from "./pages/AturUlangPassword.jsx";
import Pemasaran from "./pages/Pemasaran.jsx";
import KebijakanPrivasi from "./pages/KebijakanPrivasi.jsx";
import Beranda from "./pages/Beranda.jsx";
import HalamanBatch from "./pages/HalamanBatch.jsx";
import Langganan from "./pages/Langganan.jsx";
import Invoice from "./pages/Invoice.jsx";
import Profil from "./pages/Profil.jsx";
import DashboardPantauan from "./pages/DashboardPantauan.jsx";
import AkunPengajar from "./pages/AkunPengajar.jsx";
import HalamanTidakDitemukan from "./pages/HalamanTidakDitemukan.jsx";

function RouteTamu({ children }) {
  const { status, peran } = useAuth();
  if (status === "terautentikasi") {
    return <Navigate to={berandaUntukPeran(peran)} replace />;
  }
  return children;
}

function RuteUtama() {
  const { status, peran, pesanSesi } = useAuth();
  if (status === "terautentikasi") {
    if (peran === "admin") {
      return <Navigate to="/admin" replace />;
    }
    return <TataLetakTerproteksi peran="pengajar" />;
  }
  if (pesanSesi) {
    return <Navigate to="/masuk" replace />;
  }
  return (
    <TataLetakPublikKonten>
      <Pemasaran />
    </TataLetakPublikKonten>
  );
}

function GerbangAutentikasi() {
  const { status } = useAuth();

  if (status === "memuat") {
    return <KeadaanData keadaan="memuat" className="min-h-screen bg-latar" />;
  }

  return (
    <>
      <Outlet />
      <ScrollRestoration />
    </>
  );
}

const rute = createRoutesFromElements(
  <Route element={<GerbangAutentikasi />}>
    <Route
      path="/masuk"
      element={
        <RouteTamu>
          <Masuk />
        </RouteTamu>
      }
    />
    <Route
      path="/daftar"
      element={
        <RouteTamu>
          <Daftar />
        </RouteTamu>
      }
    />
    <Route
      path="/verifikasi-email"
      element={
        <RouteTamu>
          <VerifikasiEmail />
        </RouteTamu>
      }
    />
    <Route
      path="/lupa-password"
      element={
        <RouteTamu>
          <LupaPassword />
        </RouteTamu>
      }
    />
    <Route path="/atur-ulang-password" element={<AturUlangPassword />} />
    <Route element={<TataLetakPublikKonten />}>
      <Route path="/kebijakan-privasi" element={<KebijakanPrivasi />} />
    </Route>
    <Route element={<RuteUtama />}>
      <Route path="/" element={<Beranda />} />
    </Route>
    <Route element={<TataLetakTerproteksi peran="pengajar" />}>
      <Route path="/batch/:id" element={<HalamanBatch />} />
      <Route path="/langganan" element={<Langganan />} />
      <Route path="/invoice/:idOrder" element={<Invoice />} />
      <Route path="/profil" element={<Profil />} />
    </Route>
    <Route element={<TataLetakTerproteksi peran="admin" />}>
      <Route path="/admin" element={<DashboardPantauan />} />
      <Route path="/admin/akun-pengajar" element={<AkunPengajar />} />
    </Route>
    <Route path="*" element={<HalamanTidakDitemukan />} />
  </Route>,
);

const router = createBrowserRouter(rute);

function App() {
  return (
    <AuthProvider>
      <RouterProvider router={router} />
    </AuthProvider>
  );
}

export default App;
