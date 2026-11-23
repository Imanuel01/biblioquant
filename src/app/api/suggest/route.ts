import { suggestRequestSchema } from "@/lib/ai";
import { failure, runSuggestion } from "@/lib/openai.server";

const MAX_BODY_CHARS = 8_000;
const WINDOW_MS = 10 * 60 * 1000;
const MAX_REQUESTS = 20;

// Limitador em memória: suficiente para um protótipo de instância única. Em produção com várias
// instâncias, troque por um armazenamento compartilhado.
const hits = new Map<string, number[]>();

function isLimited(key: string) {
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((time) => now - time < WINDOW_MS);
  if (recent.length >= MAX_REQUESTS) {
    hits.set(key, recent);
    return true;
  }
  recent.push(now);
  hits.set(key, recent);
  if (hits.size > 1000) {
    for (const [other, times] of hits) {
      if (times.every((time) => now - time >= WINDOW_MS)) hits.delete(other);
    }
  }
  return false;
}

function reply(result: Awaited<ReturnType<typeof runSuggestion>>) {
  if (result.ok) {
    return Response.json(result, { headers: { "Cache-Control": "no-store" } });
  }
  const { status, ...body } = result;
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  const client = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (isLimited(client)) return reply(failure("rate_limited"));

  const raw = await request.text();
  if (raw.length > MAX_BODY_CHARS) return reply(failure("too_large"));

  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    return reply(failure("invalid_request"));
  }
  const parsed = suggestRequestSchema.safeParse(json);
  if (!parsed.success) return reply(failure("invalid_request"));

  return reply(await runSuggestion(parsed.data));
}
