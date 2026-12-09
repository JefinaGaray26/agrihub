import { useAuth } from '../../auth/useAuth.js';

// Placeholder: the real Customer dashboard is built in a later milestone.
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
          Your Customer tools are added in the next milestones. Sign-in, role-based access and your profile are
          already working.
        </p>
      </div>
    </div>
  );
}
