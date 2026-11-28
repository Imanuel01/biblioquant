'use client';
import { useEffect, useRef } from 'react';
import type { Library } from '@/lib/project-library';
import { steps } from '@/lib/wizard';

type Props = { library: Library; error: string; onClose: () => void; onOpen: (id: string) => void; onDelete: (id: string) => void; onRename: (id: string, title: string) => void; onNew: () => void };
export function ProjectLibraryDialog({ library, error, onClose, onOpen, onDelete, onRename, onNew }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { const dialog = ref.current; dialog?.showModal(); return () => { dialog?.close(); }; }, []);
  return <dialog ref={ref} className="project-library" aria-labelledby="library-heading" onCancel={event => { event.preventDefault(); onClose(); }}>
    <header><h2 id="library-heading">Meus projetos</h2><button className="btn btn-secondary btn-sm" type="button" onClick={onClose}>Fechar</button></header>
    <p className="library-hint">Projetos salvos neste navegador. A sincronização em nuvem ainda não está disponível.</p>
    {error && <p role="alert">{error}</p>}
    <ul>{library.items.map(item => <li key={item.id}>
      <div className="library-info"><strong>{item.project.title.trim() || 'Projeto sem título'}</strong><small>{steps[item.step].label}{item.id === library.activeId ? ' · Atual' : ''}</small></div>
      <div className="library-actions">
        <button type="button" className="btn btn-secondary btn-sm" onClick={() => onOpen(item.id)}>Abrir</button>
        <button type="button" className="btn btn-secondary btn-sm" onClick={() => { const title = window.prompt('Nome do projeto', item.project.title); if (title?.trim()) onRename(item.id, title.trim()); }}>Renomear</button>
        <button type="button" className="btn btn-secondary btn-sm library-delete" onClick={() => onDelete(item.id)}>Excluir</button>
      </div>
    </li>)}</ul>
    <button type="button" className="btn btn-primary" onClick={onNew}>+ Novo projeto</button>
  </dialog>;
}
