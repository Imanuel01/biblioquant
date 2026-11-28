import { blankProject, type Project } from './bibliometrics';
import { parseSaved } from './storage';
import { LAST_STEP } from './wizard';

export type Entry = { id: string; project: Project; step: number; furthest: number };
export type Library = { activeId: string; items: Entry[] };
export const libraryKey = (userId: string) => `biblioquant-workspace-v1:${userId}`;
export function emptyEntry(id: string): Entry {
  return { id, project: blankProject, step: 0, furthest: 0 };
}
export function freshLibrary(id: string): Library {
  return { activeId: id, items: [emptyEntry(id)] };
}
export function parseLibrary(raw: string | null, fallbackId: string): Library {
  if (raw === null) return freshLibrary(fallbackId);
  const value = JSON.parse(raw) as Library;
  if (!value || !Array.isArray(value.items) || !value.items.length || typeof value.activeId !== 'string') throw new Error('Biblioteca inválida');
  const ids = new Set<string>();
  const items = value.items.map(item => {
    if (!item || typeof item.id !== 'string' || !item.id || ids.has(item.id) || !Number.isInteger(item.step) || !Number.isInteger(item.furthest) || item.step < 0 || item.furthest < item.step || item.furthest > LAST_STEP) throw new Error('Projeto inválido');
    ids.add(item.id);
    const restored = parseSaved(JSON.stringify({ project: item.project, step: item.step, furthest: item.furthest }));
    if (restored.error) throw new Error(restored.error);
    return { id: item.id, project: restored.project, step: restored.step, furthest: restored.furthest };
  });
  if (!ids.has(value.activeId)) throw new Error('Projeto ativo inválido');
  return { activeId: value.activeId, items };
}
export function updateEntry(library: Library, entry: Entry): Library {
  if (!library.items.some(item => item.id === entry.id)) throw new Error('Projeto não encontrado');
  return { ...library, items: library.items.map(item => item.id === entry.id ? entry : item) };
}
export function addEntry(library: Library, id: string): Library {
  if (library.items.some(item => item.id === id)) throw new Error('ID duplicado');
  return { activeId: id, items: [...library.items, emptyEntry(id)] };
}
export function selectEntry(library: Library, id: string): Library {
  if (!library.items.some(item => item.id === id)) throw new Error('Projeto não encontrado');
  return { ...library, activeId: id };
}
export function deleteEntry(library: Library, id: string, fallbackId: string): Library {
  const items = library.items.filter(item => item.id !== id);
  if (!items.length) return freshLibrary(fallbackId);
  return { items, activeId: library.activeId === id ? items[0].id : library.activeId };
}
