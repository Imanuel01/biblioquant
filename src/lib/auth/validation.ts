import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().trim().email('Informe um e-mail válido.').max(254),
  password: z.string().min(1, 'Informe sua senha.').max(128),
});

export const registerSchema = loginSchema.extend({
  fullName: z.string().trim().min(2, 'Informe seu nome.').max(200),
  password: z.string().min(8, 'Use pelo menos 8 caracteres.').max(72),
  confirmation: z.string(),
}).refine(value => value.password === value.confirmation, {
  path: ['confirmation'], message: 'As senhas não coincidem.',
});

export function profileName(value: unknown): string {
  return typeof value === 'string' ? value.trim().slice(0, 200) : '';
}
