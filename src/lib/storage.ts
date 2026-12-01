import { z } from "zod";
import { blankProject, STORAGE_KEY, type Project } from "./bibliometrics";
import { LAST_STEP } from "./wizard";

export const LIBRARY_KEY = "biblioquant-projects-v1";

export function readSaved() {
  try {
    return localStorage.getItem(STORAGE_KEY) ?? localStorage.getItem(LIBRARY_KEY) ?? "";
  } catch {
    return "";
  }
}

export type Restored = { project: Project; step: number; furthest: number; error: string };

const strings = z.array(z.string());
const projectSchema = z.object({
  title: z.string(), question: z.string(),
  sources: z.array(z.enum(["wos", "scopus", "scienceDirect", "pubmed"])),
  concepts: z.array(z.object({ id: z.string(), label: z.string(), terms: z.string(), included: z.boolean().optional() })),
  searchesConfirmed: z.boolean(),
  records: z.array(z.object({ title: z.string(), authors: strings, year: z.string(), journal: z.string(), keywords: strings, doi: z.string() })),
  importedFiles: strings,
  aiLog: z.array(z.object({ id: z.string(), kind: z.enum(["concepts", "terms"]), input: z.string(), summary: z.string(), model: z.string(), at: z.string(), promptVersion: z.string() })),
  hitCounts: z.record(z.string(), z.number().finite().nonnegative()),
});

export function parseSaved(saved: string | undefined): Restored {
  const blank = { project: blankProject, step: 0, furthest: 0, error: "" };
  if (!saved) return blank;
  try {
    const parsed = JSON.parse(saved) as {
      project?: Project;
      step?: number;
      furthest?: number;
      activeId?: string;
      items?: { id: string; project: Project; step?: number; furthest?: number }[];
    };
    const clamp = (value: unknown) =>
      typeof value === "number" ? Math.min(LAST_STEP, Math.max(0, Math.trunc(value))) : 0;

    // Compatível com o formato antigo de um único projeto e com a biblioteca multi-projeto.
    const fromLibrary =
      Array.isArray(parsed.items) && parsed.items.length > 0
        ? (parsed.items.find((item) => item.id === parsed.activeId) ?? parsed.items[0])
        : null;
    const project = fromLibrary?.project ?? parsed.project;
    if (!project) throw new Error("Projeto ausente");
    if (typeof project !== "object" || Array.isArray(project)) throw new Error("Projeto inválido");
    const restored = { ...blankProject, ...project };
    if (!projectSchema.safeParse(restored).success) throw new Error("Projeto inválido");
    const step = clamp(fromLibrary?.step ?? parsed.step);
    return {
      project: restored,
      step,
      furthest: Math.max(step, clamp(fromLibrary?.furthest ?? parsed.furthest)),
      error: "",
    };
  } catch {
    return { ...blank, error: "Não foi possível restaurar o progresso salvo neste navegador." };
  }
}

export function persistSaved(project: Project, step: number, furthest: number) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify({ project, step, furthest }));
  localStorage.removeItem(LIBRARY_KEY);
}
