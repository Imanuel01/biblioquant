import { describe, expect, it } from "vitest";
import { blankProject } from "./bibliometrics";
import { parseSaved } from "./storage";
import { LAST_STEP } from "./wizard";

describe("parseSaved", () => {
  it("inicia um projeto vazio sem dados salvos", () => {
    expect(parseSaved(undefined)).toEqual({ project: blankProject, step: 0, furthest: 0, error: "" });
  });
  it("restaura o formato atual sem perder os dados", () => {
    const project = { ...blankProject, title: "Meu TCC", hitCounts: { consulta: 123 } };
    expect(parseSaved(JSON.stringify({ project, step: 2, furthest: 3 }))).toEqual({ project, step: 2, furthest: 3, error: "" });
  });
  it("restaura o projeto ativo da biblioteca antiga", () => {
    const project = { ...blankProject, title: "Ativo" };
    const saved = JSON.stringify({ activeId: "b", items: [{ id: "a", project: blankProject }, { id: "b", project, step: 2, furthest: 3 }] });
    expect(parseSaved(saved)).toEqual({ project, step: 2, furthest: 3, error: "" });
  });
  it("usa o primeiro projeto quando o ID ativo não existe", () => {
    expect(parseSaved(JSON.stringify({ activeId: "x", items: [{ id: "a", project: { title: "Primeiro" } }] })).project).toEqual({ ...blankProject, title: "Primeiro" });
  });
  it("limita etapas e mantém o progresso coerente", () => {
    expect(parseSaved(JSON.stringify({ project: blankProject, step: 99, furthest: -1 }))).toMatchObject({ step: LAST_STEP, furthest: LAST_STEP });
    expect(parseSaved(JSON.stringify({ project: blankProject, step: -3, furthest: 2.9 }))).toMatchObject({ step: 0, furthest: 2 });
  });
  it("retorna erro de restauração para JSON inválido", () => {
    expect(parseSaved("{")).toMatchObject({ project: blankProject, step: 0, furthest: 0, error: "Não foi possível restaurar o progresso salvo neste navegador." });
  });
});

it.each(["{}", "null", '{"project":null}'])("rejeita armazenamento sem projeto: %s", (saved) => {
  expect(parseSaved(saved).error).not.toBe("");
});

it("rejeita projeto com campos corrompidos", () => {
  expect(parseSaved(JSON.stringify({ project: { records: null } })).error).not.toBe("");
});
