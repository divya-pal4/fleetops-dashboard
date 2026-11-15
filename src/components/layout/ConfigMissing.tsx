export function ConfigMissing() {
  return (
    <div className="flex min-h-full items-center justify-center p-4">
      <div className="w-full max-w-lg rounded-lg border bg-panel p-6">
        <h1 className="text-base font-semibold">Supabase isn’t configured</h1>
        <p className="mt-2 text-sm text-muted">
          FleetOps needs a Supabase project for auth and data. Create <code className="font-mono text-fg">.env.local</code> in
          the project root:
        </p>
        <pre className="mt-3 overflow-x-auto rounded border bg-raised p-3 font-mono text-xs">
{`VITE_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=your-publishable-key`}
        </pre>
        <p className="mt-3 text-sm text-muted">Then restart <code className="font-mono text-fg">npm run dev</code>. See the README for the full setup.</p>
      </div>
    </div>
  )
}
