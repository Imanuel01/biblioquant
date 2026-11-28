import { describe, expect, it } from 'vitest';
import { addEntry, deleteEntry, freshLibrary, libraryKey, parseLibrary, selectEntry, updateEntry } from './project-library';

describe('project library', () => {
  it('separates storage keys by account', () => expect(libraryKey('a')).not.toBe(libraryKey('b')));
  it('creates an empty project on first access', () => expect(parseLibrary(null, 'a')).toEqual(freshLibrary('a')));
  it('creates a second project without overwriting the first', () => {
    const first = freshLibrary('a');
    const saved = updateEntry(first, { ...first.items[0], project: { ...first.items[0].project, title: 'TCC' }, step: 2, furthest: 3 });
    const second = addEntry(saved, 'b');
    expect(second.items[0]).toEqual(saved.items[0]);
    expect(second.activeId).toBe('b');
    expect(parseLibrary(JSON.stringify(second), 'x')).toEqual(second);
  });
  it('selects an existing project', () => expect(selectEntry(addEntry(freshLibrary('a'), 'b'), 'a').activeId).toBe('a'));
  it('rejects an unknown project', () => expect(() => selectEntry(freshLibrary('a'), 'x')).toThrow());
  it('rejects duplicate identifiers', () => expect(() => addEntry(freshLibrary('a'), 'a')).toThrow());
  it('deletes only the chosen project', () => expect(deleteEntry(addEntry(freshLibrary('a'), 'b'), 'b', 'c')).toEqual(freshLibrary('a')));
  it('creates a blank project after deleting the last one', () => expect(deleteEntry(freshLibrary('a'), 'a', 'b')).toEqual(freshLibrary('b')));
  it('rejects corrupt storage rather than replacing it', () => expect(() => parseLibrary('{', 'a')).toThrow());
  it('rejects invalid active identifiers', () => expect(() => parseLibrary(JSON.stringify({...freshLibrary('a'), activeId:'b'}), 'c')).toThrow());
  it('rejects invalid progress', () => { const value = freshLibrary('a'); value.items[0].step = 9; expect(() => parseLibrary(JSON.stringify(value), 'b')).toThrow(); });
  it('rejects corrupted project records', () => { const value = freshLibrary('a'); expect(() => parseLibrary(JSON.stringify({...value, items:[{...value.items[0], project:{...value.items[0].project, records:null}}]}), 'b')).toThrow(); });
});
