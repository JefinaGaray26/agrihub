import { useAuth } from '../../auth/useAuth.js';

// Placeholder: the real Farmer dashboard is built in a later milestone.
export default function FarmerDashboard() {
  const { profile } = useAuth();

  return (
    <div className="stack-lg">
      <div>
        <p className="eyebrow">Farmer dashboard</p>
        <h1 className="h1">Welcome, {profile.full_name}</h1>
      </div>
      <div className="card stack">
        <h2 className="h3">You are signed in as a Farmer</h2>
        <p>Record harvests, manage products and stock, and fulfil Cash on Delivery orders.</p>
        <p className="muted">
          Your Farmer tools are added in the next milestones. Sign-in, role-based access and your profile are
          already working.
        </p>
      </div>
    </div>
  );
}
