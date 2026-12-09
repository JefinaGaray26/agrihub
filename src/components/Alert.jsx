// kind: "error" | "success" | "info"
export default function Alert({ kind = 'error', children }) {
  return (
    <div className={`alert alert-${kind}`} role={kind === 'error' ? 'alert' : 'status'}>
      {children}
    </div>
  );
}
