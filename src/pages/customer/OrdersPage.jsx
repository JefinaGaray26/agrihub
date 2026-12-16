
import { Link } from 'react-router-dom';
import { useAuth } from '../../auth/useAuth.js';
import OrderList from '../../components/OrderList.jsx';
import PageHero from '../../components/PageHero.jsx';
import './orders-page.css';

export default function OrdersPage() {
  const { profile } = useAuth();

  return (
    <main className="customer-orders-page">
      <PageHero
        eyebrow="AGRIHUB · CUSTOMER CENTER"
        title="My Orders"
        description="Keep track of your purchases, delivery updates, and Cash on Delivery payment status."
        image="https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=1800&q=85"
        imageAlt="Fresh agricultural produce prepared for customer orders"
      >
        <Link
          className="orders-shop-button"
          to="/customer/marketplace"
        >
          <span aria-hidden="true">＋</span> Shop products
        </Link>
      </PageHero>

      <section className="customer-orders-content">
        <div className="orders-section-heading">
          <div className="orders-section-title">
            <span className="orders-section-icon" aria-hidden="true">
              📦
            </span>

            <div>
              <p className="orders-eyebrow">ORDER MANAGEMENT</p>
              <h2>Your purchase history</h2>
              <p className="orders-section-description">
                Review your orders and monitor their latest status.
              </p>
            </div>
          </div>

          <span className="orders-customer-badge">
            Customer account
          </span>
        </div>

        <div className="customer-orders-list">
          <OrderList role="customer" userId={profile.id} />
        </div>
      </section>

      <footer className="customer-orders-footer">
        <span aria-hidden="true">🌾</span>
        Supporting local farmers, one order at a time.
      </footer>
    </main>
  );
}
