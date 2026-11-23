import { describe, expect, it } from "vitest";
import { cleanTerm, cleanTerms, suggestRequestSchema } from "./ai";

describe("cleanTerm", () => {
  it("remove aspas, parênteses e curingas que quebrariam a consulta", () => {
    expect(cleanTerm('"generative AI"')).toBe("generative AI");
    expect(cleanTerm("machine (learning)")).toBe("machine learning");
    expect(cleanTerm("bibliometr*")).toBe("bibliometr");
    expect(cleanTerm("TS=foo")).toBe("TS foo");
  });

  it("descarta operadores soltos e termos curtos demais ou longos demais", () => {
    expect(cleanTerm("AND")).toBe("");
    expect(cleanTerm("or")).toBe("");
    expect(cleanTerm("NEAR")).toBe("");
    expect(cleanTerm("a")).toBe("");
    expect(cleanTerm("x".repeat(81))).toBe("");
  });

  it("mantém expressões legítimas com 'and' no meio", () => {
    expect(cleanTerm("research and development")).toBe("research and development");
  });

  it("remove caracteres de controle e pontuação nas pontas", () => {
    expect(cleanTerm("  -large language model.  ")).toBe("large language model");
    expect(cleanTerm("tutoring\u0000system")).toBe("tutoring system");
  });
});

describe("cleanTerms", () => {
  it("remove duplicatas sem diferenciar maiúsculas e respeita termos existentes", () => {
    const result = cleanTerms(["LLM", "llm", "Chatbots", "generative AI"], ["Generative AI"]);
    expect(result).toEqual(["LLM", "Chatbots"]);
  });

  it("respeita o limite máximo", () => {
    const many = Array.from({ length: 30 }, (_, index) => `termo ${index}`);
    expect(cleanTerms(many, [], 5)).toHaveLength(5);
  });
});

describe("suggestRequestSchema", () => {
  it("aceita pedidos válidos", () => {
    expect(
      suggestRequestSchema.safeParse({ mode: "concepts", question: "Como a IA é usada na educação?" })
        .success,
    ).toBe(true);
    expect(
      suggestRequestSchema.safeParse({
        mode: "terms",
        question: "Como a IA é usada na educação?",
        label: "Inteligência artificial",
        terms: ["AI"],
      }).success,
    ).toBe(true);
  });

  it("rejeita perguntas curtas, modos desconhecidos e listas gigantes", () => {
    expect(suggestRequestSchema.safeParse({ mode: "concepts", question: "curta" }).success).toBe(false);
    expect(suggestRequestSchema.safeParse({ mode: "outro", question: "x".repeat(20) }).success).toBe(false);
    expect(
      suggestRequestSchema.safeParse({
        mode: "terms",
        question: "Como a IA é usada na educação?",
        label: "IA",
        terms: Array.from({ length: 41 }, () => "x"),
      }).success,
    ).toBe(false);
  });
});
