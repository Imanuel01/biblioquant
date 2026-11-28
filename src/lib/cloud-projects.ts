import type { SupabaseClient } from '@supabase/supabase-js';
import { freshLibrary, parseLibrary, type Entry, type Library } from './project-library';

export type CloudRow = { id: string; title: string; question: string; payload: Omit<Entry['project'], 'title' | 'question'>; current_step: number; furthest_step: number; revision: number };
const fields = 'id,title,question,payload,current_step,furthest_step,revision';
export function entryFromRow(row: CloudRow): Entry {
  if (!Number.isSafeInteger(row.revision) || row.revision < 0) throw new Error('Revisão inválida');
  return parseLibrary(JSON.stringify({ activeId: row.id, items: [{ id: row.id, project: { ...row.payload, title: row.title, question: row.question }, step: row.current_step, furthest: row.furthest_step }] }), row.id).items[0];
}
export function rowFromEntry(entry: Entry) {
  const { title, question, ...payload } = entry.project;
  if (Array.from(title).length > 500 || Array.from(question).length > 12000) throw new Error('Título ou pergunta excede o limite de armazenamento.');
  return { id: entry.id, title, question, payload, current_step: entry.step, furthest_step: entry.furthest };
}
// JSONB does not preserve object key ordering.
function canonical(value: unknown): string {
  if (Array.isArray(value)) return '[' + value.map(canonical).join(',') + ']';
  if (value && typeof value === 'object') return '{' + Object.entries(value).sort(([a], [b]) => a.localeCompare(b)).map(([k,v]) => JSON.stringify(k)+':'+canonical(v)).join(',') + '}';
  return JSON.stringify(value) ?? 'null';
}
export function sameEntry(a: Entry, b: Entry) { return canonical(rowFromEntry(a)) === canonical(rowFromEntry(b)); }
export function migrationEntries(local: Library, cloud: Library): Entry[] {
  const existing = new Set(cloud.items.map(item => item.id));
  return local.items.filter(item => !existing.has(item.id));
}
export class CloudConflict extends Error { constructor() { super('O projeto mudou em outro dispositivo ou foi excluído. Exporte o rascunho antes de recarregar.'); } }
export interface ProjectRepository {
  list(): Promise<CloudRow[]>;
  insert(entry: Entry): Promise<number>;
  update(entry: Entry, revision: number): Promise<number>;
  remove(id: string, revision: number): Promise<void>;
}
export function supabaseRepository(client: SupabaseClient, userId: string): ProjectRepository {
  return {
    async list() {
      const rows: CloudRow[] = [];
      for (let offset = 0; ; offset += 100) {
        const {data,error} = await client.from('projects').select(fields).eq('user_id', userId).order('id').range(offset, offset+99);
        if (error) throw error;
        rows.push(...(data as CloudRow[]));
        if (data.length < 100) return rows;
      }
    },
    async insert(entry) {
      const {data,error} = await client.from('projects').insert({...rowFromEntry(entry), user_id:userId}).select('revision').single();
      if (error?.code === '23505') throw new CloudConflict();
      if (error) throw error;
      return Number(data.revision);
    },
    async update(entry, revision) {
      const {data,error} = await client.from('projects').update({...rowFromEntry(entry), revision:revision+1, updated_at:new Date().toISOString()}).eq('user_id',userId).eq('id',entry.id).eq('revision',revision).select('revision').maybeSingle();
      if (error) throw error;
      if (!data) throw new CloudConflict();
      return Number(data.revision);
    },
    async remove(id, revision) {
      const {data,error} = await client.from('projects').delete().eq('user_id',userId).eq('id',id).eq('revision',revision).select('id').maybeSingle();
      if (error) throw error;
      if (!data) throw new CloudConflict();
    }
  };
}
// A single queue per mounted account; acknowledge only successful individual writes.
export class CloudProjects {
  private baseline = new Map<string, { entry: Entry; revision: number }>();
  private tail: Promise<void> = Promise.resolve();
  private conflict = false;
  constructor(private repository: ProjectRepository) {}
  async load(fallbackId: string, activeId?: string | null): Promise<Library> {
    const rows = await this.repository.list();
    const items = rows.map(entryFromRow);
    this.baseline = new Map(rows.map((row,i) => [row.id, {entry:items[i],revision:row.revision}]));
    if (!items.length) return freshLibrary(fallbackId);
    return {items, activeId:items.some(item => item.id === activeId) ? activeId! : items[0].id};
  }
  save(library: Library): Promise<void> {
    const run = this.tail.then(async () => {
      if (this.conflict) throw new CloudConflict();
      // Validate all entries before the first write.
      library.items.forEach(rowFromEntry);
      for (const entry of library.items) {
        const known = this.baseline.get(entry.id);
        if (known && sameEntry(known.entry,entry)) continue;
        const revision = known ? await this.repository.update(entry,known.revision) : await this.repository.insert(entry);
        this.baseline.set(entry.id,{entry,revision});
      }
      const ids = new Set(library.items.map(item => item.id));
      for (const [id, known] of this.baseline) {
        if (ids.has(id)) continue;
        await this.repository.remove(id,known.revision);
        this.baseline.delete(id);
      }
    });
    this.tail = run.catch(error => { if (error instanceof CloudConflict) this.conflict = true; });
    return run;
  }
}
