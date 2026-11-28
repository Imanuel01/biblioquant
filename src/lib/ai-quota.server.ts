import { createClient as createSupabaseClient } from '@supabase/supabase-js';
import { createClient } from '@/lib/supabase/server';
import { requireSupabaseConfig } from '@/lib/supabase/config';
import type { FailureCode } from './ai';

/** Validate the session using Auth, then reserve one attempt with a backend-only key. */
export async function authorizeAiRequest(): Promise<FailureCode | null> {
  try {
    const auth = await createClient();
    const { data, error } = await auth.auth.getUser();
    if (error || !data.user || data.user.is_anonymous) return 'unauthenticated';
    if (!process.env.OPENAI_API_KEY?.trim()) return 'not_configured';
    const secret = process.env.SUPABASE_SECRET_KEY?.trim();
    if (!secret || !/^sb_secret_[A-Za-z0-9_-]+$/.test(secret)) return 'quota_unavailable';
    const { url } = requireSupabaseConfig();
    const server = createSupabaseClient(url, secret, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    });
    const { data: decision, error: quotaError } = await server.rpc('reserve_ai_request', { p_user_id: data.user.id });
    if (quotaError) return 'quota_unavailable';
    switch (decision) {
      case 'allowed': return null;
      case 'minute': return 'rate_limited';
      case 'user_day': return 'daily_quota';
      case 'global_day': return 'global_quota';
      default: return 'quota_unavailable';
    }
  } catch {
    return 'quota_unavailable';
  }
}
