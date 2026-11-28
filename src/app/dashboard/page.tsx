import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { connection } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { getSupabaseConfig } from '@/lib/supabase/config';
import { initializeProfile, logout } from './actions';
import styles from '@/components/auth/auth.module.css';

async function Workspace({ searchParams }: {searchParams: Promise<{profile?:string;logout?:string}>}) {
  // Authentication must run per request, outside the prerendered shell.
  await connection();
  const params = await searchParams;
  if (!getSupabaseConfig()) redirect('/login');
  const supabase = await createClient();
  const {data,error} = await supabase.auth.getUser();
  if (error || !data.user || data.user.is_anonymous) redirect('/login');
  const {data:profile,error:profileError} = await supabase.from('profiles').select('full_name').eq('user_id',data.user.id).maybeSingle();
  return <main className={styles.workspace}>
    <p className={styles.eyebrow}>BIBLIOQUANT · ÁREA AUTENTICADA</p>
    <h1>Bem-vindo{profile?.full_name ? `, ${profile.full_name}` : ''}.</h1>
    <p>Conta: {data.user.email}</p>
    {profileError ? <p role="alert">Não foi possível consultar o perfil. Atualize a página.</p> : !profile && <form action={initializeProfile}><p>Inicialize seu perfil acadêmico para continuar.</p><button className="btn btn-primary" type="submit">Criar meu perfil</button></form>}
    {params.profile==='error' && <p role="alert">Não foi possível criar o perfil. Tente novamente.</p>}
    {params.logout==='error' && <p role="alert">Não foi possível encerrar a sessão. Tente novamente.</p>}
    <p>Seu acesso está autenticado. O gerenciamento de projetos em nuvem será disponibilizado na próxima etapa.</p>
    <form action={logout}><button type="submit" className="btn btn-secondary">Sair da conta</button></form>
  </main>;
}
export default function DashboardPage({searchParams}: {searchParams:Promise<{profile?:string;logout?:string}>}) {return <Suspense fallback={<main className={styles.workspace}>Verificando sessão…</main>}><Workspace searchParams={searchParams}/></Suspense>;}
