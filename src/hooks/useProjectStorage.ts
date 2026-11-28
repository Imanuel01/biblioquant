import { useEffect, useSyncExternalStore } from "react";
import type { Project } from "@/lib/bibliometrics";
import { persistSaved, readSaved } from "@/lib/storage";

const subscribeNoop = () => () => {};
const getServerSaved = (): string | undefined => undefined;

export function useSavedProject() {
  return useSyncExternalStore(subscribeNoop, readSaved, getServerSaved);
}

export function useProjectStorage(canPersist: boolean, project: Project, step: number, furthest: number, setError: (message: string) => void) {
  useEffect(() => {
    if (!canPersist) return;
    try {
      persistSaved(project, step, furthest);
    } catch {
      queueMicrotask(() =>
        setError("Não foi possível salvar. O armazenamento local pode estar cheio."),
      );
    }
  }, [canPersist, project, step, furthest, setError]);
}
