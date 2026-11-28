import Link from 'next/link';
import { AuthShell } from '@/components/auth/AuthShell';
export default function ConfirmationError() { return <AuthShell><h1>Não foi possível confirmar</h1><p>O link pode estar expirado ou ter sido aberto em outro navegador. Tente entrar ou solicite um novo cadastro se necessário.</p><p><Link href="/login">Voltar ao login</Link></p></AuthShell>; }
