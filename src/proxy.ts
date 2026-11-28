import type { NextRequest } from 'next/server';
import { updateSession } from '@/lib/supabase/session';

export function proxy(request: NextRequest) {
  return updateSession(request);
}

// Refresh authentication cookies for the workspace and auth routes.
export const config = {
  matcher: ['/', '/login', '/register', '/forgot-password', '/reset-password', '/auth/:path*', '/dashboard/:path*', '/projects/:path*', '/settings/:path*', '/api/auth/:path*', '/api/suggest', '/api/ai/usage'],
};
