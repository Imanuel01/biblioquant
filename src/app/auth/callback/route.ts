import { NextResponse, type NextRequest } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { getSupabaseConfig } from '@/lib/supabase/config';
export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get('code');
  if (code && getSupabaseConfig()) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL('/dashboard',request.url), {headers:{'Cache-Control':'private, no-store'}});
  }
  return NextResponse.redirect(new URL('/auth/confirmation-error',request.url), {headers:{'Cache-Control':'private, no-store'}});
}
