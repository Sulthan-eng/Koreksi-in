import { Outlet } from "react-router-dom";
import Footer from "./Footer.jsx";

function TataLetakPublikKonten({ children }) {
  return (
    <div className="flex min-h-dvh flex-col bg-latar text-teks">
      {children ?? <Outlet />}
      <Footer />
    </div>
  );
}

export default TataLetakPublikKonten;
