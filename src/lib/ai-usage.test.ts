import { describe, expect, it } from 'vitest';
import { summarizeAiUsage, utcDayStart } from './ai-usage';
const now = Date.parse('2026-11-28T12:00:00Z');
describe('AI usage display', () => {
  it('shows empty quota', () => expect(summarizeAiUsage([], now, 0)).toMatchObject({ dayUsed:0, minuteUsed:0, minuteRetryMs:0, globalBlocked:false }));
  it('counts rolling minute separately from day', () => expect(summarizeAiUsage([now-60000, now-1000], now, 2)).toMatchObject({ dayUsed:2, minuteUsed:1 }));
  it('returns remaining wait for a full window', () => expect(summarizeAiUsage([50000,40000,30000,20000,10000].map(x=>now-x),now,5).minuteRetryMs).toBe(10000));
  it('keeps prior-day requests in the rolling window', () => expect(summarizeAiUsage([utcDayStart(now)-1000],utcDayStart(now)+1000,0)).toMatchObject({ dayUsed:0, minuteUsed:1 }));
  it('signals global exhaustion', () => expect(summarizeAiUsage([],now,500).globalBlocked).toBe(true));
  it('calculates UTC day reset', () => expect(summarizeAiUsage([],now,0).dayResetMs).toBe(43200000));
});

it('refreshes when a partial rolling window loses its oldest request', () => expect(summarizeAiUsage([now-59000, now-1000], now, 2).nextExpiryMs).toBe(1000));
it('does not schedule minute expiry for an empty rolling window', () => expect(summarizeAiUsage([now-60000], now, 1).nextExpiryMs).toBe(0));
