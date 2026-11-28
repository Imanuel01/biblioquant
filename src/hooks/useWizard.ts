import { useEffect, useRef, useState } from "react";
import { activeConcepts, type Project } from "@/lib/bibliometrics";
import { LAST_STEP, steps } from "@/lib/wizard";

export function useWizard(initial: { step: number; furthest: number }, project: Project, recordCount: number, setError: (message: string) => void, setNotice: (message: string) => void) {
  const [step, setStep] = useState(initial.step);
  const [furthest, setFurthest] = useState(initial.furthest);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const skipFirstFocus = useRef(true);

  // Leva leitores de tela e teclado ao título da nova etapa.
  useEffect(() => {
    if (skipFirstFocus.current) {
      skipFirstFocus.current = false;
      return;
    }
    headingRef.current?.focus({ preventScroll: true });
  }, [step]);

  const current = steps[step];

  function canAdvance() {
    if (step === 0) {
      if (!project.title.trim() || !project.question.trim()) {
        setError("Preencha o nome do projeto e a pergunta de pesquisa para continuar.");
        return false;
      }
      if (project.sources.length === 0) {
        setError("Selecione ao menos uma fonte de pesquisa.");
        return false;
      }
    }
    if (step === 1) {
      const filled = project.concepts.filter(
        (concept) => concept.label.trim() && concept.terms.trim(),
      );
      if (filled.length < 2) {
        setError("Preencha pelo menos dois conceitos, cada um com seus termos.");
        return false;
      }
      if (activeConcepts(project).length === 0) {
        setError("Preencha os termos de pelo menos um conceito.");
        return false;
      }
    }
    if (step === 2 && !project.searchesConfirmed) {
      setError("Marque a confirmação depois de executar as buscas e exportar os resultados.");
      return false;
    }
    if (step === 3 && recordCount === 0) {
      setError("Importe pelo menos um registro para visualizar os indicadores.");
      return false;
    }
    setError("");
    setNotice("");
    return true;
  }

  function goTo(target: number) {
    setStep(Math.min(LAST_STEP, Math.max(0, target)));
    scrollerRef.current?.scrollTo({ top: 0 });
  }

  function nextStep() {
    if (!canAdvance()) return;
    const target = Math.min(LAST_STEP, step + 1);
    setFurthest((reached) => Math.max(reached, target));
    goTo(target);
  }

  function previousStep() {
    setError("");
    setNotice("");
    goTo(step - 1);
  }

  function selectStep(index: number) {
    setError("");
    setNotice("");
    goTo(index);
  }

  function resetWizard() {
    setStep(0);
    setFurthest(0);
    setError("");
    setNotice("");
  }

  return { step, furthest, current, headingRef, scrollerRef, goTo, nextStep, previousStep, selectStep, resetWizard };
}
