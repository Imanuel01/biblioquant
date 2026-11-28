import { AI_USAGE_CHANGED } from "./ai-usage";
import type { SuggestRequest, SuggestResponse } from "./ai";

export async function requestSuggestions(body: SuggestRequest): Promise<SuggestResponse> {
  const notify = () => { if (typeof window !== "undefined") window.dispatchEvent(new Event(AI_USAGE_CHANGED)); };
  const timer = typeof window !== "undefined" ? window.setInterval(notify, 1000) : undefined;
  try {
    const response = await fetch("/api/suggest", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = (await response.json()) as SuggestResponse;
    if (typeof data === "object" && data !== null && "ok" in data) return data;
    throw new Error("resposta inválida");
  } catch {
    return {
      ok: false,
      code: "network",
      message: "Não foi possível falar com o servidor. Verifique sua conexão e tente de novo.",
    };
  } finally {
    if (timer !== undefined) window.clearInterval(timer);
    notify();
  }
}

export function newRunId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}
