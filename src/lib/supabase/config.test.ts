import { describe, expect, it } from 'vitest';
import { parseSupabaseConfig } from './config';

describe('Supabase public configuration', () => {
  const url = 'https://example.supabase.co';
  const key = 'sb_publishable_example';
  it('accepts a publishable key', () => expect(parseSupabaseConfig(url, key)).toEqual({ url, key }));
  it('rejects missing config', () => expect(parseSupabaseConfig()).toBeNull());
  it('rejects secret keys', () => expect(parseSupabaseConfig(url, 'sb_secret_example')).toBeNull());
  it('rejects non-HTTPS remote URLs', () => expect(parseSupabaseConfig('http://example.com', key)).toBeNull());
  it('rejects URLs with credentials or paths', () => {
    expect(parseSupabaseConfig('https://user:pass@example.com', key)).toBeNull();
    expect(parseSupabaseConfig(url + '/path', key)).toBeNull();
  });
  it('allows local HTTP for development', () => expect(parseSupabaseConfig('http://127.0.0.1:54321', key)).not.toBeNull());
});
