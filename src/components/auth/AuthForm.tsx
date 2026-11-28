'use client';
import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { loginSchema, registerSchema } from '@/lib/auth/validation';
import styles from './auth.module.css';

export function AuthForm({ mode }: { mode: 'login' | 'register' }) {
  const router = useRouter();
  const register = mode === 'register';
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setError(''); setNotice('');
    const form = new FormData(event.currentTarget);
    const raw = Object.fromEntries(form);
    const result = (register ? registerSchema : loginSchema).safeParse(raw);
    if (!result.success) { setError(result.error.issues[0].message); return; }
    setBusy(true);
    try {
      const supabase = createClient();
      const { email, password } = result.data;
      if (register) {
        const details = registerSchema.parse(raw);
        const { data, error: failure } = await supabase.auth.signUp({email,password,options:{data:{full_name:details.fullName},emailRedirectTo: `${window.location.origin}/auth/callback`}});
        if (failure) { setError('Não foi possível concluir o cadastro. Confira os dados ou tente novamente mais tarde.'); return; }
        if (data.session) { router.replace('/dashboard'); router.refresh(); return; }
        setNotice('Se o cadastro puder ser realizado, você receberá um e-mail de confirmação. Verifique sua caixa de entrada e spam.');
      } else {
        const { error: failure } = await supabase.auth.signInWithPassword({email,password});
        if (failure) { setError('Não foi possível entrar. Confira o e-mail, a senha e a confirmação da conta.'); return; }
        router.replace('/dashboard'); router.refresh();
      }
    } catch { setError('Não foi possível conectar ao serviço de autenticação. Tente novamente.'); }
    finally { setBusy(false); }
  }
  return <>
    <p className={styles.eyebrow}>BiblioQuant</p>
    <h1>{register ? 'Crie sua conta' : 'Entrar'}</h1>
    <p className={styles.subtitle}>{register ? 'Preencha seus dados para criar uma conta.' : 'Entre na sua conta para continuar.'}</p>
    <form className={styles.form} onSubmit={submit}>
      {register && <label>Nome completo<input name="fullName" autoComplete="name" required maxLength={200} placeholder="Seu nome"/></label>}
      <label>E-mail<input name="email" type="email" autoComplete="email" required maxLength={254} placeholder="pesquisador@email.com"/></label>
      <div className={styles.passwordField}><label htmlFor="auth-password">Senha</label><div className={styles.passwordRow}><input id="auth-password" name="password" type={visible?'text':'password'} autoComplete={register?'new-password':'current-password'} required minLength={register?8:undefined} maxLength={register?72:128} placeholder={register?'Pelo menos 8 caracteres':'Sua senha'}/><button type="button" aria-pressed={visible} onClick={()=>setVisible(v=>!v)}>{visible?'Ocultar':'Mostrar'}</button></div></div>
      {register && <label>Confirme a senha<input name="confirmation" type={visible?'text':'password'} autoComplete="new-password" required maxLength={72}/></label>}
      {error && <p className={styles.error} role="alert">{error}</p>}
      {notice && <p className={styles.notice} role="status">{notice}</p>}
      <button className={styles.primary} disabled={busy} type="submit">{busy?'Aguarde…':register?'Criar conta':'Entrar'}</button>
    </form>
    <p className={styles.switch}>{register?'Já possui uma conta?':'Ainda não tem uma conta?'} <Link href={register?'/login':'/register'}>{register?'Entrar':'Cadastre-se'}</Link></p>
  </>;
}
