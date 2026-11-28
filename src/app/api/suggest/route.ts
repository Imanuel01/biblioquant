import { suggestRequestSchema } from "@/lib/ai";
import { failure, runSuggestion } from "@/lib/openai.server";

import { createRateLimiter, isSameOrigin, readLimitedBody } from "@/lib/request-security";

// Limite por instância; não substitui um contador compartilhado em produção.
const allowRequest = createRateLimiter();
const MAX_BODY_CHARS = 8_000;

function reply(result: Awaited<ReturnType<typeof runSuggestion>>) {
  if (result.ok) {
    return Response.json(result, { headers: { "Cache-Control": "no-store" } });
  }
  const { status, ...body } = result;
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return reply(failure("invalid_request"));
  if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") {
    return reply(failure("invalid_request"));
  }
  const client = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim().slice(0, 128) || "local";
  if (!allowRequest(client)) return reply(failure("rate_limited"));

  let raw: string | null;
  try {
    raw = await readLimitedBody(request);
  } catch {
    return reply(failure("invalid_request"));
  }
  if (raw === null || raw.length > MAX_BODY_CHARS) return reply(failure("too_large"));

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
