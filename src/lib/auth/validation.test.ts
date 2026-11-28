import { describe, expect, it } from 'vitest';
import { loginSchema, registerSchema, profileName } from './validation';
const valid = { email: 'researcher@example.com', password: 'password123', confirmation: 'password123', fullName: 'Pesquisador' };
describe('auth validation', () => {
  it('accepts valid login', () => expect(loginSchema.safeParse(valid).success).toBe(true));
  it('rejects invalid email', () => expect(loginSchema.safeParse({...valid,email:'invalid'}).success).toBe(false));
  it('rejects empty login password', () => expect(loginSchema.safeParse({...valid,password:''}).success).toBe(false));
  it('accepts valid registration', () => expect(registerSchema.safeParse(valid).success).toBe(true));
  it('rejects short registration password', () => expect(registerSchema.safeParse({...valid,password:'123',confirmation:'123'}).success).toBe(false));
  it('rejects mismatched passwords', () => expect(registerSchema.safeParse({...valid,confirmation:'other'}).success).toBe(false));
  it('rejects blank names', () => expect(registerSchema.safeParse({...valid,fullName:'  '}).success).toBe(false));
  it('sanitizes profile metadata', () => { expect(profileName(null)).toBe(''); expect(profileName('  Ana  ')).toBe('Ana'); expect(profileName('a'.repeat(250))).toHaveLength(200); });
});
