import { BrowserRouter, Routes, Route, NavLink } from "react-router-dom";
import ProductsPage from "./pages/ProductsPage";
import PurchasesPage from "./pages/PurchasesPage";
import RulesPage from "./pages/RulesPage";
import DashboardPage from "./pages/DashboardPage";

const NAV = [
  { to: "/", label: "Дашборд" },
  { to: "/products", label: "Продукты" },
  { to: "/purchases", label: "Закупки" },
  { to: "/rules", label: "Правила" },
];

export default function App() {
  return (
    <BrowserRouter>
      <nav className="flex gap-1 p-3 bg-white border-b shadow-sm sticky top-0 z-10">
        {NAV.map(({ to, label }) => (
          <NavLink
            key={to} to={to} end={to === "/"}
            className={({ isActive }) =>
              `px-4 py-2 rounded text-sm font-medium transition-colors ${
                isActive ? "bg-blue-600 text-white" : "text-gray-600 hover:bg-gray-100"
              }`
            }
          >{label}</NavLink>
        ))}
      </nav>
      <div className="min-h-screen bg-gray-50">
        <Routes>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/products" element={<ProductsPage />} />
          <Route path="/purchases" element={<PurchasesPage />} />
          <Route path="/rules" element={<RulesPage />} />
        </Routes>
      </div>
    </BrowserRouter>
  );
}