import { useEffect, useRef, useState, type ChangeEvent } from "react";
import type { AiRun, SuggestedConcept } from "@/lib/ai";
import { blankProject, IMPORT_EXTENSIONS, parseBibliographicFile, type BibliographicRecord, type Project, type SourceId } from "@/lib/bibliometrics";

const plural = (count: number, one: string, many: string) => (count === 1 ? one : many);

export function useProject(initial: Project, setError: (message: string) => void, setNotice: (message: string) => void) {
  const [project, setProject] = useState<Project>(initial);
  const focusConceptId = useRef<string | null>(null);

  // Depois de adicionar um conceito, leva o cursor direto ao nome dele.
  useEffect(() => {
    const id = focusConceptId.current;
    if (!id) return;
    focusConceptId.current = null;
    const field = document.getElementById(`concept-label-${id}`);
    field?.focus({ preventScroll: true });
    field?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [project.concepts.length]);

  function updateProject<K extends keyof Project>(field: K, value: Project[K]) {
    setProject((existing) => ({ ...existing, [field]: value }));
  }

  function updateConcept(id: string, field: "label" | "terms", value: string) {
    setProject((existing) => ({
      ...existing,
      concepts: existing.concepts.map((concept) =>
        concept.id === id ? { ...concept, [field]: value } : concept,
      ),
    }));
  }

  function toggleSource(id: SourceId) {
    setProject((existing) => ({
      ...existing,
      sources: existing.sources.includes(id)
        ? existing.sources.filter((source) => source !== id)
        : [...existing.sources, id],
    }));
  }

  function addConcept() {
    const id = `concept-${Date.now()}`;
    focusConceptId.current = id;
    setProject((existing) => ({
      ...existing,
      concepts: [...existing.concepts, { id, label: "", terms: "" }],
    }));
  }

  function removeConcept(id: string) {
    setProject((existing) => ({
      ...existing,
      concepts: existing.concepts.filter((concept) => concept.id !== id),
    }));
  }

  function setHitCount(key: string, value: number | null) {
    setProject((existing) => {
      const hitCounts = { ...existing.hitCounts };
      if (value === null) delete hitCounts[key];
      else hitCounts[key] = value;
      return { ...existing, hitCounts };
    });
  }

  function logAiRun(run: AiRun) {
    setProject((existing) => ({ ...existing, aiLog: [...existing.aiLog, run] }));
  }

  // Usa primeiro os conceitos ainda vazios; só cria novos quando não houver espaço.
  function addSuggestedConcepts(items: SuggestedConcept[]) {
    setProject((existing) => {
      const concepts = [...existing.concepts];
      items.forEach((item, index) => {
        const terms = item.terms.join("; ");
        const emptyAt = concepts.findIndex((c) => !c.label.trim() && !c.terms.trim());
        if (emptyAt >= 0) {
          concepts[emptyAt] = { ...concepts[emptyAt], label: item.label, terms };
        } else {
          concepts.push({ id: `concept-${Date.now()}-${index}`, label: item.label, terms });
        }
      });
      return { ...existing, concepts };
    });
  }

  function appendTerm(id: string, term: string) {
    setProject((existing) => ({
      ...existing,
      concepts: existing.concepts.map((concept) =>
        concept.id === id
          ? {
              ...concept,
              terms: concept.terms.trim()
                ? `${concept.terms.trim().replace(/[;\s]+$/, "")}; ${term}`
                : term,
            }
          : concept,
      ),
    }));
  }

  async function importFiles(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    if (files.length === 0) return;
    setError("");
    setNotice("");
    const incoming: BibliographicRecord[] = [];
    const names: string[] = [];
    let skipped = 0;
    try {
      if (files.length > 20 || files.reduce((sum, file) => sum + file.size, 0) > 10 * 1024 * 1024) {
        throw new Error("Importe até 20 arquivos e 10 MB (MiB) por vez.");
      }
      for (const file of files) {
        if (!IMPORT_EXTENSIONS.test(file.name)) {
          throw new Error(
            `${file.name}: formato não aceito. Importe arquivos .ris (opção “RIS” das bases) ou .nbib (PubMed, “Citation manager”).`,
          );
        }
        const parsed = parseBibliographicFile(await file.text(), file.name);
        for (const record of parsed.records) incoming.push(record);
        skipped += parsed.skipped;
        names.push(file.name);
      }
      if (incoming.length === 0) throw new Error("Os arquivos não contêm registros com título.");
      setProject((existing) => ({
        ...existing,
        records: [...existing.records, ...incoming],
        importedFiles: [...new Set([...existing.importedFiles, ...names])],
      }));
      setNotice(
        `${incoming.length} ${plural(incoming.length, "registro importado", "registros importados")}.${skipped ? ` ${skipped} ${plural(skipped, "registro ignorado por falta de título", "registros ignorados por falta de título")}.` : ""}`,
      );
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Falha inesperada ao ler os arquivos.");
    } finally {
      event.target.value = "";
    }
  }

  function clearImported() {
    if (!window.confirm("Limpar os registros importados deste projeto?")) return;
    setError("");
    setProject((existing) => ({ ...existing, records: [], importedFiles: [] }));
    setNotice("Registros importados removidos.");
  }

  function resetProject() {
    setProject({
      ...blankProject,
      concepts: [{ id: `concept-${Date.now()}`, label: "", terms: "" }],
    });
  }

  return { project, resetProject, updateProject, updateConcept, toggleSource, addConcept, removeConcept, setHitCount, logAiRun, addSuggestedConcepts, appendTerm, importFiles, clearImported };
}
