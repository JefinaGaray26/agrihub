export default function FullPageLoader({ label = 'Loading…' }) {
  return (
    <div className="page-center" role="status" aria-live="polite">
      <span className="spinner" aria-hidden="true" />
      <p className="muted">{label}</p>
    </div>
  );
}
