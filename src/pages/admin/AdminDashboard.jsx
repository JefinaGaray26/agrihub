import { useAuth } from '../../auth/useAuth.js';

// Placeholder: the real Administrator dashboard is built in a later milestone.
export default function AdminDashboard() {
  const { profile } = useAuth();

  return (
    <div className="stack-lg">
      <div>
        <p className="eyebrow">Administrator dashboard</p>
        <h1 className="h1">Welcome, {profile.full_name}</h1>
      </div>
      <div className="card stack">
        <h2 className="h3">You are signed in as an Administrator</h2>
        <p>Oversee users, categories, products, stock and orders across the platform.</p>
        <p className="muted">
          Your Administrator tools are added in the next milestones. Sign-in, role-based access and your profile are
          already working.
        </p>
      </div>
    </div>
  );
}
