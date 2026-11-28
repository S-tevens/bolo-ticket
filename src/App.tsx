import { BrowserRouter, Route, Routes } from "react-router-dom";
import KioskPage from "./kiosk/KioskPage";
import ZoomShell from "./machine/ZoomShell";
import AdminPage from "./pages/AdminPage";
import ComparePage from "./pages/ComparePage";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<ZoomShell />} />
        <Route path="/kiosk" element={<KioskPage />} />
        <Route path="/admin" element={<AdminPage />} />
        <Route path="/compare" element={<ComparePage />} />
        <Route path="*" element={<ZoomShell />} />
      </Routes>
    </BrowserRouter>
  );
}
