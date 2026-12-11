import { Link } from 'react-router-dom';
import { useAuth } from '../../auth/useAuth.js';

// Simple welcome page. The marketplace is open; the cart and orders are added in later steps.
export default function CustomerDashboard() {
  const { profile } = useAuth();

  return (
    <div className="stack-lg">
      <div>
        <p className="eyebrow">Customer dashboard</p>
        <h1 className="h1">Welcome, {profile.full_name}</h1>
      </div>
      <div className="card stack">
        <h2 className="h3">You are signed in as a Customer</h2>
        <p>Browse the marketplace, fill your cart and track your orders.</p>
        <p className="muted">
          The marketplace is open. The cart, checkout and order tracking are added in the next steps.
        </p>
        <div>
          <Link className="btn btn-primary" to="/customer/marketplace">
            Browse marketplace
          </Link>
        </div>
      </div>
    </div>
  );
}
