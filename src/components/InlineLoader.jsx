// A small loading message that sits inside a page (FullPageLoader covers the whole screen).
export default function InlineLoader({ label = 'Loading…' }) {
  return (
    <div className="inline-loader" role="status" aria-live="polite">
      <span className="spinner" aria-hidden="true" />
      <span className="muted">{label}</span>
    </div>
  );
}
