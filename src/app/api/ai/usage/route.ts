import { createClient as createSupabaseClient } from '@supabase/supabase-js';
import { createClient } from '@/lib/supabase/server';
import { requireSupabaseConfig } from '@/lib/supabase/config';
import { MINUTE_MS, summarizeAiUsage, utcDayStart } from '@/lib/ai-usage';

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
    const now = Date.now();
    const day = utcDayStart(now);
    const [own, global] = await Promise.all([
      server.from('ai_request_usage').select('requested_at').eq('user_id', data.user.id)
        .gte('requested_at', new Date(Math.min(day, now - MINUTE_MS)).toISOString()),
      server.from('ai_request_usage').select('id', { count: 'exact', head: true })
        .gte('requested_at', new Date(day).toISOString()),
    ]);
    if (own.error || global.error || global.count === null || !own.data) return unavailable();
    const times = own.data.map(row => Date.parse(row.requested_at));
    if (times.some(t => !Number.isFinite(t))) return unavailable();
    return Response.json({ ok: true, usage: summarizeAiUsage(times, now, global.count) }, { headers });
  } catch { return unavailable(); }
}
