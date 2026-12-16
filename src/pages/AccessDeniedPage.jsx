import { Link } from 'react-router-dom';

export default function AccessDeniedPage() {
  return (
    <div className="card stack" role="alert">
      <p className="eyebrow">Error 403</p>
      <h1 className="h2">Access denied</h1>
      <p>Your role does not have permission to open this page.</p>
      <div>
        <Link className="btn btn-primary" to="/app">
          Go to my dashboard
        </Link>
      </div>
    </div>
  );
}
