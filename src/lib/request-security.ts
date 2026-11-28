const WINDOW_MS = 10 * 60 * 1000;
export const MAX_BODY_BYTES = 32_000;

export function createRateLimiter(perClient = 20, total = 100, windowMs = WINDOW_MS) {
  const hits = new Map<string, number>();
  let start = 0;
  let used = 0;
  return (key: string, now = Date.now()) => {
    if (now - start >= windowMs) {
      start = now;
      used = 0;
      hits.clear();
    }
    const count = hits.get(key) ?? 0;
    if (used >= total || count >= perClient) return false;
    hits.set(key, count + 1);
    used++;
    return true;
  };
}

export function isSameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  return request.headers.get("sec-fetch-site") !== "cross-site" &&
    (!origin || origin === new URL(request.url).origin);
}

export async function readLimitedBody(request: Request): Promise<string | null> {
  const length = Number(request.headers.get("content-length") ?? 0);
  if (length > MAX_BODY_BYTES) return null;
  if (!request.body) return "";
  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let size = 0;
  let text = "";
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) return text + decoder.decode();
      size += value.byteLength;
      if (size > MAX_BODY_BYTES) {
        await reader.cancel();
        return null;
      }
      text += decoder.decode(value, { stream: true });
    }
  } finally {
    reader.releaseLock();
  }
}
