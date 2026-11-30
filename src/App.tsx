import { useEffect } from "react";
import { BrowserRouter, Route, Routes, useLocation } from "react-router-dom";
import KioskPage from "./kiosk/KioskPage";
import ZoomShell from "./machine/ZoomShell";
import AdminPage from "./pages/AdminPage";
import PilotPage from "./pages/PilotPage";
import ComparePage from "./pages/ComparePage";
import TryDemoPage from "./pages/TryDemoPage";
import VerifyPage from "./pages/VerifyPage";

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return null;
}

export default function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <Routes>
        <Route path="/" element={<ZoomShell />} />
        <Route path="/kiosk" element={<KioskPage />} />
        <Route path="/try" element={<TryDemoPage />} />
        <Route path="/admin" element={<AdminPage />} />
        <Route path="/compare/pilot" element={<PilotPage />} />
        <Route path="/compare" element={<ComparePage />} />
        <Route path="/verify/:id" element={<VerifyPage />} />
        <Route path="*" element={<ZoomShell />} />
      </Routes>
    </BrowserRouter>
  );
}
