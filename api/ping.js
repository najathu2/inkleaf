// Daily Vercel cron: free Supabase projects pause after a week without activity, which would stop sign-in.
export default async function handler(_req, res) {
  const r = await fetch('https://mphgujdzgnluqkpsilao.supabase.co/rest/v1/rpc/ping', {
    method: 'POST',
    headers: { apikey: 'sb_publishable_2FsoLShUKZtHbEL051EqKg_GajoGhg7', 'Content-Type': 'application/json' },
    body: '{}',
  });
  res.status(r.ok ? 200 : 502).json({ ok: r.ok });
}
