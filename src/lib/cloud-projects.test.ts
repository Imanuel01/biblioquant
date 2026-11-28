import { describe, expect, it, vi } from 'vitest';
import { CloudConflict, CloudProjects, entryFromRow, migrationEntries, rowFromEntry, sameEntry, type CloudRow, type ProjectRepository } from './cloud-projects';
import { addEntry, freshLibrary, updateEntry } from './project-library';
const first = freshLibrary('a');
const changed = updateEntry(first, {...first.items[0],project:{...first.items[0].project,title:'TCC'},step:1,furthest:2});
const row = (revision=0): CloudRow => ({...rowFromEntry(first.items[0]),revision});
function repo(rows: CloudRow[] = [row()]) {
  return {list:vi.fn(async()=>rows), insert:vi.fn(async()=>0), update:vi.fn(async(_entry: Parameters<ProjectRepository['update']>[0],_revision:number)=>_revision+1), remove:vi.fn(async()=>{})} satisfies ProjectRepository;
}
describe('cloud projects',()=>{
  it('round trips project and progress',()=>expect(entryFromRow({...rowFromEntry(changed.items[0]),revision:1})).toEqual(changed.items[0]));
  it('keeps title and question outside payload',()=>expect(rowFromEntry(changed.items[0]).payload).not.toHaveProperty('title'));
  it('rejects invalid revision',()=>expect(()=>entryFromRow(row(-1))).toThrow());
  it('rejects oversized title',()=>expect(()=>rowFromEntry({...first.items[0],project:{...first.items[0].project,title:'x'.repeat(501)}})).toThrow());
  it('compares JSONB independent of key order',()=>expect(sameEntry(first.items[0],{...first.items[0],project:{...first.items[0].project,hitCounts:{}}})).toBe(true));
  it('imports only missing local IDs',()=>expect(migrationEntries(addEntry(first,'b'),first).map(x=>x.id)).toEqual(['b']));
  it('does not write unchanged projects',async()=>{const r=repo();const c=new CloudProjects(r);await c.load('x');await c.save(first);expect(r.update).not.toHaveBeenCalled();});
  it('uses current revision for updates',async()=>{const r=repo([row(3)]);const c=new CloudProjects(r);await c.load('x');await c.save(changed);expect(r.update).toHaveBeenCalledWith(changed.items[0],3);});
  it('serializes writes with acknowledged revision',async()=>{const r=repo();const c=new CloudProjects(r);await c.load('x');await Promise.all([c.save(changed),c.save(first)]);expect(r.update.mock.calls.map(x=>x[1])).toEqual([0,1]);});
  it('inserts new project and deletes only known IDs',async()=>{const r=repo();const c=new CloudProjects(r);await c.load('x');await c.save(freshLibrary('b'));expect(r.insert).toHaveBeenCalled();expect(r.remove).toHaveBeenCalledWith('a',0);});
  it('blocks queued writes after a conflict',async()=>{const r=repo();r.update.mockRejectedValueOnce(new CloudConflict());const c=new CloudProjects(r);await c.load('x');const a=c.save(changed),b=c.save(first);await expect(a).rejects.toBeInstanceOf(CloudConflict);await expect(b).rejects.toBeInstanceOf(CloudConflict);expect(r.update).toHaveBeenCalledTimes(1);});
  it('can retry ordinary failed writes',async()=>{const r=repo();r.update.mockRejectedValueOnce(new Error('network'));const c=new CloudProjects(r);await c.load('x');await expect(c.save(changed)).rejects.toThrow();await c.save(changed);expect(r.update).toHaveBeenCalledTimes(2);});
  it('creates blank library when database is empty',async()=>{const c=new CloudProjects(repo([]));expect(await c.load('x')).toEqual(freshLibrary('x'));});
});
