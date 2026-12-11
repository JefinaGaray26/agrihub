import { Route, Routes } from 'react-router-dom';
import { isSupabaseConfigured } from './lib/supabaseClient.js';
import RequireAuth from './auth/RequireAuth.jsx';
import RequireRole from './auth/RequireRole.jsx';
import RoleRedirect from './auth/RoleRedirect.jsx';
import AppShell from './components/AppShell.jsx';
import LandingPage from './pages/LandingPage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';
import ProfilePage from './pages/ProfilePage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';
import ConfigErrorPage from './pages/ConfigErrorPage.jsx';
import AdminDashboard from './pages/admin/AdminDashboard.jsx';
import FarmerDashboard from './pages/farmer/FarmerDashboard.jsx';
import ProductsPage from './pages/farmer/ProductsPage.jsx';
import ProductFormPage from './pages/farmer/ProductFormPage.jsx';
import HarvestsPage from './pages/farmer/HarvestsPage.jsx';
import HarvestFormPage from './pages/farmer/HarvestFormPage.jsx';
import InventoryPage from './pages/farmer/InventoryPage.jsx';
import StockHistoryPage from './pages/farmer/StockHistoryPage.jsx';
import CustomerDashboard from './pages/customer/CustomerDashboard.jsx';
import MarketplacePage from './pages/customer/MarketplacePage.jsx';

export default function App() {
  if (!isSupabaseConfigured) {
    return <ConfigErrorPage />;
  }

  return (
    <Routes>
      {/* Public pages */}
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      {/* Pages that need a logged-in, active user */}
      <Route element={<RequireAuth />}>
        <Route element={<AppShell />}>
          <Route path="/app" element={<RoleRedirect />} />
          <Route path="/profile" element={<ProfilePage />} />

          <Route element={<RequireRole allow={['admin']} />}>
            <Route path="/admin" element={<AdminDashboard />} />
          </Route>
          <Route element={<RequireRole allow={['farmer']} />}>
            <Route path="/farmer" element={<FarmerDashboard />} />
            <Route path="/farmer/products" element={<ProductsPage />} />
            <Route path="/farmer/products/new" element={<ProductFormPage />} />
            <Route path="/farmer/products/:id/edit" element={<ProductFormPage />} />
            <Route path="/farmer/harvests" element={<HarvestsPage />} />
            <Route path="/farmer/harvests/new" element={<HarvestFormPage />} />
            <Route path="/farmer/harvests/:id/edit" element={<HarvestFormPage />} />
            <Route path="/farmer/inventory" element={<InventoryPage />} />
            <Route path="/farmer/stock-history" element={<StockHistoryPage />} />
          </Route>
          <Route element={<RequireRole allow={['customer']} />}>
            <Route path="/customer" element={<CustomerDashboard />} />
            <Route path="/customer/marketplace" element={<MarketplacePage />} />
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
