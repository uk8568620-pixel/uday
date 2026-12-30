import { useState, useMemo, type ChangeEvent, type FormEvent } from 'react';
import {
  Plus,
  Bookmark,
  Trash2,
  Upload,
  FileText,
  Search,
  Bold,
  Italic,
  List,
  Heading2,
} from 'lucide-react';
import { makeId, todayIsoDate } from '../../store/useAchieversStore';
import { SafeMarkdown } from '../common/SafeMarkdown';
import type { Flashcard, StudyDocument, StudyNote } from '../../types/achievers';

interface LibraryViewProps {
  notes: StudyNote[];
  documents: StudyDocument[];
  flashcards: Flashcard[];
  preferredSubjects: string[];
  onSaveNote: (note: StudyNote) => void;
  onDeleteNote: (id: string) => void;
  onAddDocument: (doc: StudyDocument) => void;
  onDeleteDocument: (id: string) => void;
  onSaveFlashcard: (card: Flashcard) => void;
  onDeleteFlashcard: (id: string) => void;
}

export function LibraryView({
  notes,
  documents,
  flashcards,
  preferredSubjects,
  onSaveNote,
  onDeleteNote,
  onAddDocument,
  onDeleteDocument,
  onSaveFlashcard,
  onDeleteFlashcard,
}: LibraryViewProps) {
  const [tab, setTab] = useState<'notes' | 'flashcards' | 'documents'>('notes');
  const [query, setQuery] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('All');
  const [onlyBookmarked, setOnlyBookmarked] = useState(false);

  const subjects = Array.from(
    new Set([...preferredSubjects, 'Mathematics', 'Physics', 'Chemistry', 'Computer Science'])
  );

  // Notes editor state
  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(notes[0]?.id ?? null);
  const [previewMode, setPreviewMode] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const activeNote = notes.find((n) => n.id === selectedNoteId) ?? null;

  // Flashcard creation form
  const [fcSubject, setFcSubject] = useState(subjects[0] ?? 'Physics');
  const [fcChapter, setFcChapter] = useState('');
  const [fcFront, setFcFront] = useState('');
  const [fcBack, setFcBack] = useState('');

  // Document upload subject
  const [docSubject, setDocSubject] = useState(subjects[0] ?? 'Physics');

  const filteredNotes = useMemo(() => {
    const q = query.trim().toLowerCase();
    return notes.filter((n) => {
      if (subjectFilter !== 'All' && n.subject !== subjectFilter) return false;
      if (onlyBookmarked && !n.bookmarked) return false;
      if (
        q &&
        !n.title.toLowerCase().includes(q) &&
        !n.content.toLowerCase().includes(q) &&
        !n.tags.join(' ').toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [notes, query, subjectFilter, onlyBookmarked]);

  const handleCreateNote = () => {
    const newNote: StudyNote = {
      id: makeId('note'),
      title: 'Untitled Study Note',
      subject: subjects[0] ?? 'Mathematics',
      chapter: 'General',
      content: '',
      tags: [],
      bookmarked: false,
      revisionStatus: 'pending',
      updatedAt: new Date().toISOString(),
    };
    onSaveNote(newNote);
    setSelectedNoteId(newNote.id);
    setPreviewMode(false);
  };

  const appendFormatting = (snippet: string) => {
    if (!activeNote) return;
    onSaveNote({
      ...activeNote,
      content: `${activeNote.content}${activeNote.content ? '\n' : ''}${snippet}`,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleAddFlashcard = (e: FormEvent) => {
    e.preventDefault();
    if (!fcFront.trim() || !fcBack.trim()) return;
    onSaveFlashcard({
      id: makeId('fc'),
      subject: fcSubject,
      chapter: fcChapter.trim() || 'General',
      front: fcFront.trim(),
      back: fcBack.trim(),
      easeFactor: 2.5,
      intervalDays: 1,
      repetitions: 0,
      nextReviewDate: todayIsoDate(),
    });
    setFcFront('');
    setFcBack('');
  };

  const handleDocumentUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    onAddDocument({
      id: makeId('doc'),
      name: file.name,
      subject: docSubject,
      chapter: 'Uploads',
      mimeType: file.type || 'application/octet-stream',
      sizeBytes: file.size,
      uploadedAt: new Date().toISOString(),
    });
    e.target.value = '';
  };

  return (
    <div className="max-w-[1400px] mx-auto space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-1 rounded-xl bg-slate-100 dark:bg-[#0B1221] border border-slate-200 dark:border-slate-800 p-1">
          {(
            [
              ['notes', `Notes (${notes.length})`],
              ['flashcards', `Flashcards (${flashcards.length})`],
              ['documents', `Documents (${documents.length})`],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                tab === key
                  ? 'bg-white dark:bg-blue-600 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search library..."
              className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1221] pl-8 pr-3 py-1.5 text-xs text-slate-900 dark:text-slate-100"
            />
          </div>
          <select
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value)}
            className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1221] px-2.5 py-1.5 text-xs text-slate-800 dark:text-slate-200"
          >
            <option value="All">All Subjects</option>
            {subjects.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
      </div>

      {tab === 'notes' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 min-h-[540px]">
          <aside className="lg:col-span-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1221] flex flex-col overflow-hidden">
            <div className="p-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={handleCreateNote}
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-500"
              >
                <Plus className="h-3.5 w-3.5" />
                New Note
              </button>
              <button
                type="button"
                onClick={() => setOnlyBookmarked((b) => !b)}
                className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium ${
                  onlyBookmarked
                    ? 'border-amber-500/60 bg-amber-500/10 text-amber-600 dark:text-amber-400'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                }`}
              >
                <Bookmark className="h-3.5 w-3.5" />
                Saved
              </button>
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/70">
              {filteredNotes.length === 0 ? (
                <p className="p-6 text-center text-xs text-slate-500">
                  No notes found. Create one to start organizing your subjects.
                </p>
              ) : (
                filteredNotes.map((n) => (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => {
                      setSelectedNoteId(n.id);
                      setPreviewMode(false);
                    }}
                    className={`w-full px-4 py-3 text-left transition-colors ${
                      activeNote?.id === n.id
                        ? 'bg-blue-600/10'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                    }`}
                  >
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                      {n.title}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 truncate">
                      {n.subject} · {n.chapter} · {n.revisionStatus}
                    </p>
                  </button>
                ))
              )}
            </div>
          </aside>

          <section className="lg:col-span-8 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1221] p-6 flex flex-col gap-4">
            {!activeNote ? (
              <div className="flex-1 flex items-center justify-center text-sm text-slate-500">
                Select a note or create a new one to begin writing.
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <input
                    type="text"
                    value={activeNote.title}
                    onChange={(e) =>
                      onSaveNote({ ...activeNote, title: e.target.value, updatedAt: new Date().toISOString() })
                    }
                    className="flex-1 min-w-[200px] bg-transparent font-display text-xl font-bold text-slate-900 dark:text-white focus:outline-none"
                  />
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        onSaveNote({
                          ...activeNote,
                          bookmarked: !activeNote.bookmarked,
                          updatedAt: new Date().toISOString(),
                        })
                      }
                      aria-label="Toggle bookmark"
                      className={`rounded-lg border p-2 ${
                        activeNote.bookmarked
                          ? 'border-amber-500 text-amber-500'
                          : 'border-slate-200 dark:border-slate-700 text-slate-500'
                      }`}
                    >
                      <Bookmark className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewMode((p) => !p)}
                      className="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300"
                    >
                      {previewMode ? 'Edit' : 'Preview'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(activeNote.id)}
                      aria-label="Delete note"
                      className="rounded-lg border border-rose-500/30 p-2 text-rose-500 hover:bg-rose-500/10"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <select
                    value={activeNote.subject}
                    onChange={(e) =>
                      onSaveNote({ ...activeNote, subject: e.target.value, updatedAt: new Date().toISOString() })
                    }
                    className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0F172A] px-2.5 py-2 text-slate-900 dark:text-slate-100"
                  >
                    {subjects.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={activeNote.chapter}
                    onChange={(e) =>
                      onSaveNote({ ...activeNote, chapter: e.target.value, updatedAt: new Date().toISOString() })
                    }
                    placeholder="Chapter folder"
                    className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0F172A] px-2.5 py-2 text-slate-900 dark:text-slate-100"
                  />
                  <select
                    value={activeNote.revisionStatus}
                    onChange={(e) =>
                      onSaveNote({
                        ...activeNote,
                        revisionStatus: e.target.value as StudyNote['revisionStatus'],
                        updatedAt: new Date().toISOString(),
                      })
                    }
                    className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0F172A] px-2.5 py-2 text-slate-900 dark:text-slate-100"
                  >
                    <option value="pending">Status: Pending</option>
                    <option value="in-progress">Status: In Progress</option>
                    <option value="mastered">Status: Mastered</option>
                  </select>
                </div>

                {!previewMode && (
                  <div className="flex items-center gap-1 border-y border-slate-200 dark:border-slate-800 py-1.5">
                    <button
                      type="button"
                      onClick={() => appendFormatting('## Heading')}
                      className="rounded p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                      title="Insert Heading"
                    >
                      <Heading2 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => appendFormatting('**Key Concept**')}
                      className="rounded p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                      title="Insert Bold"
                    >
                      <Bold className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => appendFormatting('`Formula`')}
                      className="rounded p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                      title="Insert Formula / Code"
                    >
                      <Italic className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => appendFormatting('- Point 1\n- Point 2')}
                      className="rounded p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                      title="Insert Bullet List"
                    >
                      <List className="h-4 w-4" />
                    </button>
                  </div>
                )}

                {previewMode ? (
                  <div className="flex-1 overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0F172A] p-4 text-slate-700 dark:text-slate-200">
                    <SafeMarkdown content={activeNote.content || 'Nothing written yet.'} />
                  </div>
                ) : (
                  <textarea
                    value={activeNote.content}
                    onChange={(e) =>
                      onSaveNote({
                        ...activeNote,
                        content: e.target.value,
                        updatedAt: new Date().toISOString(),
                      })
                    }
                    placeholder="Write structured study notes, formulas, and revision summaries..."
                    className="flex-1 min-h-[260px] w-full resize-none rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0F172A] p-4 text-sm leading-relaxed text-slate-900 dark:text-slate-100 focus:border-blue-500 focus:outline-none"
                  />
                )}

                <input
                  type="text"
                  value={activeNote.tags.join(', ')}
                  onChange={(e) =>
                    onSaveNote({
                      ...activeNote,
                      tags: e.target.value
                        .split(',')
                        .map((t) => t.trim())
                        .filter(Boolean),
                      updatedAt: new Date().toISOString(),
                    })
                  }
                  placeholder="Tags (comma-separated, e.g. calculus, formula)"
                  className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0F172A] px-3 py-1.5 text-xs text-slate-800 dark:text-slate-200"
                />
              </>
            )}
          </section>
        </div>
      )}

      {tab === 'flashcards' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleAddFlashcard}
            className="lg:col-span-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1221] p-5 space-y-3 h-fit"
          >
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Create Flashcard
            </h3>
            <select
              value={fcSubject}
              onChange={(e) => setFcSubject(e.target.value)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0F172A] px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
            >
              {subjects.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={fcChapter}
              onChange={(e) => setFcChapter(e.target.value)}
              placeholder="Chapter"
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0F172A] px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
            />
            <textarea
              required
              rows={2}
              value={fcFront}
              onChange={(e) => setFcFront(e.target.value)}
              placeholder="Front: Question or concept prompt"
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0F172A] px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
            />
            <textarea
              required
              rows={3}
              value={fcBack}
              onChange={(e) => setFcBack(e.target.value)}
              placeholder="Back: Answer or definition"
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0F172A] px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
            />
            <button
              type="submit"
              className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500"
            >
              <Plus className="h-4 w-4" />
              Save Flashcard
            </button>
          </form>

          <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4 h-fit">
            {flashcards.length === 0 ? (
              <p className="sm:col-span-2 text-sm text-slate-500 p-8 text-center rounded-2xl border border-dashed border-slate-300 dark:border-slate-800">
                No flashcards yet. Add cards to fuel spaced repetition in the Revision Engine.
              </p>
            ) : (
              flashcards
                .filter((c) => subjectFilter === 'All' || c.subject === subjectFilter)
                .map((c) => (
                  <div
                    key={c.id}
                    className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1221] p-5 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-[11px] text-slate-500">
                        {c.subject} · {c.chapter} · Review {c.nextReviewDate}
                      </p>
                      <button
                        type="button"
                        onClick={() => onDeleteFlashcard(c.id)}
                        aria-label="Delete flashcard"
                        className="text-slate-400 hover:text-rose-500"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <p className="text-sm font-medium text-slate-900 dark:text-white">{c.front}</p>
                    <p className="text-xs text-slate-600 dark:text-slate-400 border-t border-slate-100 dark:border-slate-800 pt-2">
                      {c.back}
                    </p>
                  </div>
                ))
            )}
          </div>
        </div>
      )}

      {tab === 'documents' && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1221] p-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Document & PDF Reference Shelf
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Catalog your study PDFs locally. Connect Supabase Storage for cross-device cloud file sync.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <select
                value={docSubject}
                onChange={(e) => setDocSubject(e.target.value)}
                className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0F172A] px-2.5 py-2 text-xs text-slate-900 dark:text-slate-100"
              >
                {subjects.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              <label className="cursor-pointer inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500">
                <Upload className="h-4 w-4" />
                Add PDF / File
                <input
                  type="file"
                  accept=".pdf,.doc,.docx,.png,.jpg,.jpeg"
                  onChange={handleDocumentUpload}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          {documents.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-800 p-10 text-center">
              <FileText className="mx-auto h-9 w-9 text-slate-400 mb-2" />
              <p className="text-sm text-slate-500">No documents catalogued yet.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {documents.map((doc) => (
                <div
                  key={doc.id}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1221] p-4 flex items-start justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 dark:text-white truncate">
                      {doc.name}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
                      {doc.subject} · {(doc.sizeBytes / 1024).toFixed(1)} KB · {doc.uploadedAt.slice(0, 10)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteDocument(doc.id)}
                    aria-label="Remove document"
                    className="text-slate-400 hover:text-rose-500 shrink-0"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Confirmation dialog for note deletion */}
      {confirmDeleteId && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1221] p-6 space-y-4">
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              Delete this note?
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              This action removes the study note from your library permanently.
            </p>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteId(null)}
                className="rounded-lg border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-300"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteNote(confirmDeleteId);
                  if (selectedNoteId === confirmDeleteId) setSelectedNoteId(null);
                  setConfirmDeleteId(null);
                }}
                className="rounded-lg bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-rose-500"
              >
                Delete Note
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
