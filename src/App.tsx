import { BrowserRouter, Route, Routes } from "react-router-dom";
import KioskPage from "./kiosk/KioskPage";
import AdminPage from "./pages/AdminPage";
import ComparePage from "./pages/ComparePage";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<KioskPage />} />
        <Route path="/admin" element={<AdminPage />} />
        <Route path="/compare" element={<ComparePage />} />
        <Route path="*" element={<KioskPage />} />
      </Routes>
    </BrowserRouter>
  );
}
