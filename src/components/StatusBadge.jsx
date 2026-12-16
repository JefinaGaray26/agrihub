
export default function StatusBadge({
  kind = 'neutral',
  children,
  className = '',
}) {
  return (
    <span className={`status status-${kind} ${className}`.trim()}>
      {children}
    </span>
  );
}
