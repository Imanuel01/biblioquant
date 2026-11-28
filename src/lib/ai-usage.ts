export const AI_MINUTE_LIMIT = 5;
export const AI_DAY_LIMIT = 30;
export const AI_GLOBAL_LIMIT = 500;
export const MINUTE_MS = 60_000;
export const DAY_MS = 86_400_000;
export const AI_USAGE_CHANGED = 'biblioquant:ai-usage-changed';

export function utcDayStart(now: number) {
  return Math.floor(now / DAY_MS) * DAY_MS;
}

export function summarizeAiUsage(timestamps: number[], now: number, globalUsed: number) {
  const dayStart = utcDayStart(now);
  const recent = timestamps.filter(t => t > now - MINUTE_MS).sort((a, b) => a - b);
  const dayUsed = timestamps.filter(t => t >= dayStart).length;
  const minuteUsed = recent.length;
  return {
    dayUsed, dayLimit: AI_DAY_LIMIT, minuteUsed, minuteLimit: AI_MINUTE_LIMIT,
    globalBlocked: globalUsed >= AI_GLOBAL_LIMIT,
    minuteRetryMs: minuteUsed >= AI_MINUTE_LIMIT ? Math.max(0, recent[minuteUsed - AI_MINUTE_LIMIT] + MINUTE_MS - now) : 0,
    nextExpiryMs: recent.length ? Math.max(1, recent[0] + MINUTE_MS - now) : 0,
    dayResetMs: dayStart + DAY_MS - now,
  };
}
export type AiUsage = ReturnType<typeof summarizeAiUsage>;
