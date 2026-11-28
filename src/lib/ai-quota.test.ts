import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { authorizeAiRequest } from './ai-quota.server';

const mocks = vi.hoisted(() => ({ getUser: vi.fn(), rpc: vi.fn(), createServer: vi.fn() }));
vi.mock('@/lib/supabase/server', () => ({ createClient: async () => ({ auth: { getUser: mocks.getUser } }) }));
vi.mock('@/lib/supabase/config', () => ({ requireSupabaseConfig: () => ({ url: 'https://example.supabase.co' }) }));
vi.mock('@supabase/supabase-js', () => ({ createClient: mocks.createServer }));
const user = { id: 'user-1', is_anonymous: false };
beforeEach(() => {
  vi.resetAllMocks();
  vi.stubEnv('OPENAI_API_KEY', 'test-only');
  vi.stubEnv('SUPABASE_SECRET_KEY', 'sb_secret_test_only');
  mocks.getUser.mockResolvedValue({ data: { user }, error: null });
  mocks.createServer.mockReturnValue({ rpc: mocks.rpc });
  mocks.rpc.mockResolvedValue({ data: 'allowed', error: null });
});
afterEach(() => vi.unstubAllEnvs());
describe('AI quota authorization', () => {
  it('reserves for the verified user', async () => {
    expect(await authorizeAiRequest()).toBeNull();
    expect(mocks.rpc).toHaveBeenCalledWith('reserve_ai_request', { p_user_id: user.id });
  });
  it('rejects a missing user without reserving', async () => {
    mocks.getUser.mockResolvedValue({ data: { user: null }, error: null });
    expect(await authorizeAiRequest()).toBe('unauthenticated');
    expect(mocks.rpc).not.toHaveBeenCalled();
  });
  it('rejects an invalid session', async () => {
    mocks.getUser.mockResolvedValue({ data: { user }, error: new Error('invalid') });
    expect(await authorizeAiRequest()).toBe('unauthenticated');
    expect(mocks.rpc).not.toHaveBeenCalled();
  });
  it('rejects anonymous auth users', async () => {
    mocks.getUser.mockResolvedValue({ data: { user: { ...user, is_anonymous: true } }, error: null });
    expect(await authorizeAiRequest()).toBe('unauthenticated');
  });
  it('does not reserve without an OpenAI key', async () => {
    vi.stubEnv('OPENAI_API_KEY', '');
    expect(await authorizeAiRequest()).toBe('not_configured');
    expect(mocks.rpc).not.toHaveBeenCalled();
  });
  it('fails closed without a secret key', async () => {
    vi.stubEnv('SUPABASE_SECRET_KEY', '');
    expect(await authorizeAiRequest()).toBe('quota_unavailable');
    expect(mocks.createServer).not.toHaveBeenCalled();
  });
  it('rejects publishable keys for privileged calls', async () => {
    vi.stubEnv('SUPABASE_SECRET_KEY', 'sb_publishable_test');
    expect(await authorizeAiRequest()).toBe('quota_unavailable');
  });
  it.each([['minute', 'rate_limited'], ['user_day', 'daily_quota'], ['global_day', 'global_quota'], ['unknown', 'quota_unavailable']])('maps %s to %s', async (decision, expected) => {
    mocks.rpc.mockResolvedValue({ data: decision, error: null });
    expect(await authorizeAiRequest()).toBe(expected);
  });
  it('fails closed when RPC fails', async () => {
    mocks.rpc.mockResolvedValue({ data: null, error: new Error('db') });
    expect(await authorizeAiRequest()).toBe('quota_unavailable');
  });
  it('fails closed when the network throws', async () => {
    mocks.rpc.mockRejectedValue(new Error('network'));
    expect(await authorizeAiRequest()).toBe('quota_unavailable');
  });
});
