import { createClient as createSupabaseClient } from '@supabase/supabase-js';
import { createClient } from '@/lib/supabase/server';
import { requireSupabaseConfig } from '@/lib/supabase/config';
import { summarizeAiUsage } from '@/lib/ai-usage';

export async function GET() {
  const headers = { 'Cache-Control': 'private, no-store' };
  const unavailable = () => Response.json({ ok: false }, { status: 503, headers });
  try {
    const auth = await createClient();
    const { data, error } = await auth.auth.getUser();
    if (error || !data.user || data.user.is_anonymous) return Response.json({ ok: false }, { status: 401, headers });
    const secret = process.env.SUPABASE_SECRET_KEY?.trim();
    if (!secret || !/^sb_secret_[A-Za-z0-9_-]+$/.test(secret)) return unavailable();
    const server = createSupabaseClient(requireSupabaseConfig().url, secret, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    });
    const { data: snapshot, error: snapshotError } = await server.rpc('get_ai_usage_snapshot', { p_user_id: data.user.id });
    if (snapshotError || !snapshot || !Number.isFinite(snapshot.now) || !Number.isInteger(snapshot.globalUsed) || !Array.isArray(snapshot.timestamps) || snapshot.timestamps.some((t: unknown) => typeof t !== 'number' || !Number.isFinite(t))) return unavailable();
    return Response.json({ ok: true, usage: summarizeAiUsage(snapshot.timestamps, snapshot.now, snapshot.globalUsed) }, { headers });
  } catch { return unavailable(); }
}
