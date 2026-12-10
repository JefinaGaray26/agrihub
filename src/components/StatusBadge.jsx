// A small coloured label, for example "Listed" or "Low stock".
// kind: "success" | "warning" | "danger" | "neutral"
export default function StatusBadge({ kind = 'neutral', children }) {
  return <span className={`status status-${kind}`}>{children}</span>;
}
