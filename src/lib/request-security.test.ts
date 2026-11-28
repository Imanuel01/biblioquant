import { describe, expect, it } from "vitest";
import { createRateLimiter, isSameOrigin, MAX_BODY_BYTES, readLimitedBody } from "./request-security";

describe("request security", () => {
  it("limita requisições por cliente", () => {
    const allow = createRateLimiter(1, 3, 100);
    expect(allow("a", 100)).toBe(true);
    expect(allow("a", 101)).toBe(false);
  });
  it("limita o total mesmo com clientes diferentes e reinicia a janela", () => {
    const allow = createRateLimiter(2, 2, 100);
    expect(allow("a", 100)).toBe(true);
    expect(allow("b", 101)).toBe(true);
    expect(allow("c", 102)).toBe(false);
    expect(allow("c", 200)).toBe(true);
  });
  it("rejeita origem externa", () => {
    expect(isSameOrigin(new Request("https://example.org/api", { headers: { origin: "https://other.org" } }))).toBe(false);
  });
  it("aceita a mesma origem", () => {
    expect(isSameOrigin(new Request("https://example.org/api", { headers: { origin: "https://example.org" } }))).toBe(true);
  });
  it("lê UTF-8 válido", async () => {
    expect(await readLimitedBody(new Request("https://example.org", { method: "POST", body: "ação" }))).toBe("ação");
  });
  it("rejeita corpo excessivo mesmo sem content-length", async () => {
    expect(await readLimitedBody(new Request("https://example.org", { method: "POST", body: "x".repeat(MAX_BODY_BYTES + 1) }))).toBeNull();
  });
});
