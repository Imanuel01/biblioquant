import { NextResponse } from 'next/server';
import { getSupabaseConfig } from '@/lib/supabase/config';
import { createClient } from '@/lib/supabase/server';

export async function GET() {
  const headers = { 'Cache-Control': 'private, no-store' };
  if (!getSupabaseConfig()) return NextResponse.json({ configured: false, authenticated: false }, { status: 503, headers });
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();
  return NextResponse.json({ configured: true, authenticated: !error && !!data.user && !data.user.is_anonymous }, { headers });
}
