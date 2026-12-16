import { Link } from 'react-router-dom';
import Logo from '../components/Logo.jsx';

export default function NotFoundPage() {
  return (
    <div className="page-center">
      <div className="card card-narrow stack">
        <Logo />
        <p className="eyebrow">Error 404</p>
        <h1 className="h2">Page not found</h1>
        <p>The page you are looking for does not exist.</p>
        <div>
          <Link className="btn btn-primary" to="/">
            Back to the home page
          </Link>
        </div>
      </div>
    </div>
  );
}
