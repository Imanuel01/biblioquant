import type { NextRequest } from 'next/server';
import { updateSession } from '@/lib/supabase/session';

export function proxy(request: NextRequest) {
  return updateSession(request);
}

// Existing public workspace stays unchanged until cloud persistence is ready.
export const config = {
  matcher: ['/login', '/register', '/forgot-password', '/reset-password', '/auth/:path*', '/dashboard/:path*', '/projects/:path*', '/settings/:path*', '/api/auth/:path*'],
};
