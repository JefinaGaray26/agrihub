// Shown when a list has nothing to display. "action" is an optional button or link.
export default function EmptyState({ title, children, action }) {
  return (
    <div className="empty-state card">
      <h2 className="h3">{title}</h2>
      {children && <p className="muted">{children}</p>}
      {action && <div>{action}</div>}
    </div>
  );
}
