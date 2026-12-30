import { useState, useEffect, useMemo } from 'react';
import { Search, X, ArrowRight } from 'lucide-react';
import { NAV_ITEMS } from './Sidebar';
import type { AppDataState, ViewId } from '../../types/achievers';

interface SearchResult {
  id: string;
  title: string;
  subtitle: string;
  view: ViewId;
}

interface GlobalSearchModalProps {
  open: boolean;
  state: AppDataState;
  onClose: () => void;
  onNavigate: (view: ViewId) => void;
}

export function GlobalSearchModal({
  open,
  state,
  onClose,
  onNavigate,
}: GlobalSearchModalProps) {
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (!open) setQuery('');
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const results = useMemo<SearchResult[]>(() => {
    const q = query.trim().toLowerCase();
    const list: SearchResult[] = [];

    NAV_ITEMS.forEach((item) => {
      if (!q || item.label.toLowerCase().includes(q) || item.group.toLowerCase().includes(q)) {
        list.push({ id: `nav_${item.id}`, title: item.label, subtitle: `Section · ${item.group}`, view: item.id });
      }
    });

    if (q) {
      state.notes.forEach((n) => {
        if (
          n.title.toLowerCase().includes(q) ||
          n.subject.toLowerCase().includes(q) ||
          n.content.toLowerCase().includes(q)
        ) {
          list.push({ id: n.id, title: n.title, subtitle: `Note · ${n.subject} · ${n.chapter}`, view: 'library' });
        }
      });
      state.tasks.forEach((t) => {
        if (t.title.toLowerCase().includes(q) || t.subject.toLowerCase().includes(q)) {
          list.push({ id: t.id, title: t.title, subtitle: `Task · ${t.subject} · Due ${t.dueDate}`, view: 'planner' });
        }
      });
      state.exams.forEach((e) => {
        if (e.title.toLowerCase().includes(q) || e.subject.toLowerCase().includes(q)) {
          list.push({ id: e.id, title: e.title, subtitle: `Exam · ${e.subject}`, view: 'exams' });
        }
      });
      state.mistakes.forEach((m) => {
        if (m.topic.toLowerCase().includes(q) || m.category.toLowerCase().includes(q)) {
          list.push({ id: m.id, title: m.topic, subtitle: `Mistake · ${m.category} · ${m.subject}`, view: 'revision' });
        }
      });
      state.flashcards.forEach((f) => {
        if (f.front.toLowerCase().includes(q) || f.subject.toLowerCase().includes(q)) {
          list.push({ id: f.id, title: f.front, subtitle: `Flashcard · ${f.subject}`, view: 'library' });
        }
      });
    }

    return list.slice(0, 12);
  }, [query, state]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/65 backdrop-blur-sm pt-20 px-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Global search"
    >
      <div
        className="w-full max-w-xl rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1221] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-slate-200 dark:border-slate-800 px-4 py-3.5">
          <Search className="h-4 w-4 text-slate-400 shrink-0" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search sections, notes, tasks, exams, flashcards..."
            className="w-full bg-transparent text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="rounded-md p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-80 overflow-y-auto py-2">
          {results.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-slate-500">
              No matching records found for “{query}”.
            </p>
          ) : (
            results.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => {
                  onNavigate(r.view);
                  onClose();
                }}
                className="flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left hover:bg-slate-100 dark:hover:bg-slate-800/60 transition-colors"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                    {r.title}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                    {r.subtitle}
                  </p>
                </div>
                <ArrowRight className="h-3.5 w-3.5 text-slate-400 shrink-0" />
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
