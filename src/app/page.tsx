import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { connection } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { getSupabaseConfig } from '@/lib/supabase/config';
import { ProjectWorkspace } from '@/components/ProjectWorkspace';

async function AuthenticatedWorkspace() {
  await connection();
  if (!getSupabaseConfig()) redirect('/login');
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user || data.user.is_anonymous) redirect('/login');
  return <ProjectWorkspace key={data.user.id} userId={data.user.id} email={data.user.email ?? ''} />;
}
export default function Home() {
  return <Suspense fallback={<main className="workspace-loading">Verificando sessão…</main>}><AuthenticatedWorkspace /></Suspense>;
}
