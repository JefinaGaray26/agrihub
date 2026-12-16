export default function ConfigErrorPage() {
  return (
    <div className="page-center">
      <div className="card card-narrow">
        <h1 className="h2">Supabase is not configured</h1>
        <p>
          The app could not find <code>VITE_SUPABASE_URL</code> and{' '}
          <code>VITE_SUPABASE_PUBLISHABLE_KEY</code>.
        </p>
        <ol className="plain-list">
          <li>Open the file <code>.env.local</code> in the project root.</li>
          <li>Add both variables with the values from Supabase (Project Settings, API Keys).</li>
          <li>Stop the dev server and run <code>npm run dev</code> again.</li>
        </ol>
        <p className="muted">On Vercel, add the same two variables in Project Settings, then redeploy.</p>
      </div>
    </div>
  );
}
