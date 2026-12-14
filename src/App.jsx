
import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router-dom';
import { isSupabaseConfigured } from './lib/supabaseClient.js';
import RequireAuth from './auth/RequireAuth.jsx';
import RequireRole from './auth/RequireRole.jsx';
import RoleRedirect from './auth/RoleRedirect.jsx';
import AppShell from './components/AppShell.jsx';
import CartProvider from './cart/CartProvider.jsx';
import ConfigErrorPage from './pages/ConfigErrorPage.jsx';

// Public pages
const LandingPage = lazy(() => import('./pages/LandingPage.jsx'));
const LoginPage = lazy(() => import('./pages/LoginPage.jsx'));
const RegisterPage = lazy(() => import('./pages/RegisterPage.jsx'));

// Shared pages
const ProfilePage = lazy(() => import('./pages/ProfilePage.jsx'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage.jsx'));

// Admin pages
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard.jsx'));
const AdminOrdersPage = lazy(() => import('./pages/admin/AdminOrdersPage.jsx'));
const DeliveryManagementPage = lazy(
  () => import('./pages/admin/DeliveryManagementPage.jsx'),
);

// Farmer pages
const FarmerDashboard = lazy(() => import('./pages/farmer/FarmerDashboard.jsx'));
const FarmerOrdersPage = lazy(() => import('./pages/farmer/FarmerOrdersPage.jsx'));
const FarmLocationPage = lazy(() => import('./pages/farmer/FarmLocationPage.jsx'));
const ProductsPage = lazy(() => import('./pages/farmer/ProductsPage.jsx'));
const ProductFormPage = lazy(() => import('./pages/farmer/ProductFormPage.jsx'));
const HarvestsPage = lazy(() => import('./pages/farmer/HarvestsPage.jsx'));
const HarvestFormPage = lazy(() => import('./pages/farmer/HarvestFormPage.jsx'));
const InventoryPage = lazy(() => import('./pages/farmer/InventoryPage.jsx'));
const StockHistoryPage = lazy(() => import('./pages/farmer/StockHistoryPage.jsx'));

// Customer pages
const CustomerDashboard = lazy(
  () => import('./pages/customer/CustomerDashboard.jsx'),
);
const MarketplacePage = lazy(
  () => import('./pages/customer/MarketplacePage.jsx'),
);
const CartPage = lazy(() => import('./pages/customer/CartPage.jsx'));
const CheckoutPage = lazy(() => import('./pages/customer/CheckoutPage.jsx'));
const AddressesPage = lazy(
  () => import('./pages/customer/AddressesPage.jsx'),
);
const OrdersPage = lazy(() => import('./pages/customer/OrdersPage.jsx'));
const OrderConfirmationPage = lazy(
  () => import('./pages/customer/OrderConfirmationPage.jsx'),
);

function PageLoading() {
  return (
    <div className="page-loading" role="status" aria-live="polite">
      Loading page...
    </div>
  );
}

export default function App() {
  if (!isSupabaseConfigured) {
    return <ConfigErrorPage />;
  }

  return (
    <Suspense fallback={<PageLoading />}>
      <Routes>
        {/* Public pages */}
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        {/* Pages that need a logged-in, active user */}
        <Route element={<RequireAuth />}>
          <Route element={<CartProvider />}>
            <Route element={<AppShell />}>
              <Route path="/app" element={<RoleRedirect />} />
              <Route path="/profile" element={<ProfilePage />} />

              {/* Admin */}
              <Route element={<RequireRole allow={['admin']} />}>
                <Route path="/admin" element={<AdminDashboard />} />
                <Route path="/admin/orders" element={<AdminOrdersPage />} />
                <Route
                  path="/admin/delivery"
                  element={<DeliveryManagementPage />}
                />
              </Route>

              {/* Farmer */}
              <Route element={<RequireRole allow={['farmer']} />}>
                <Route path="/farmer" element={<FarmerDashboard />} />
                <Route path="/farmer/orders" element={<FarmerOrdersPage />} />
                <Route path="/farmer/location" element={<FarmLocationPage />} />
                <Route path="/farmer/products" element={<ProductsPage />} />
                <Route
                  path="/farmer/products/new"
                  element={<ProductFormPage />}
                />
                <Route
                  path="/farmer/products/:id/edit"
                  element={<ProductFormPage />}
                />
                <Route path="/farmer/harvests" element={<HarvestsPage />} />
                <Route
                  path="/farmer/harvests/new"
                  element={<HarvestFormPage />}
                />
                <Route
                  path="/farmer/harvests/:id/edit"
                  element={<HarvestFormPage />}
                />
                <Route path="/farmer/inventory" element={<InventoryPage />} />
                <Route
                  path="/farmer/stock-history"
                  element={<StockHistoryPage />}
                />
              </Route>

              {/* Customer */}
              <Route element={<RequireRole allow={['customer']} />}>
                <Route path="/customer" element={<CustomerDashboard />} />
                <Route
                  path="/customer/marketplace"
                  element={<MarketplacePage />}
                />
                <Route path="/customer/cart" element={<CartPage />} />
                <Route path="/customer/checkout" element={<CheckoutPage />} />
                <Route
                  path="/customer/addresses"
                  element={<AddressesPage />}
                />
                <Route path="/customer/orders" element={<OrdersPage />} />
                <Route
                  path="/customer/order-confirmation"
                  element={<OrderConfirmationPage />}
                />
              </Route>
            </Route>
          </Route>
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  );
}
