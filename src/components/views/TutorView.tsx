import { useState, useRef, useEffect, type ChangeEvent, type FormEvent } from 'react';
import {
  Send,
  Paperclip,
  X,
  Plus,
  Trash2,
  BookmarkPlus,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import { SafeMarkdown } from '../common/SafeMarkdown';
import { makeId } from '../../store/useAchieversStore';
import type { StudyNote, TeachingLevel, TutorMessage, TutorThread } from '../../types/achievers';

const TUTOR_IMAGE = '/src/assets/images/achievers_tutor_visual_1798649256199.jpg';

const SUBJECTS = [
  'Mathematics',
  'Physics',
  'Chemistry',
  'Biology',
  'Computer Science',
  'Economics',
  'English Literature',
  'History',
];

const LEVELS: TeachingLevel[] = ['Beginner', 'Intermediate', 'Advanced'];

const STARTER_PROMPTS = [
  'Explain this chapter step by step with a simple analogy',
  'Give me 3 exam-style practice questions with solutions',
  'What are the most common mistakes students make in this chapter?',
  'Quiz me interactively on one concept at a time',
];

interface TutorViewProps {
  threads: TutorThread[];
  preferredSubjects: string[];
  onSaveThread: (thread: TutorThread) => void;
  onDeleteThread: (id: string) => void;
  onSaveNote: (note: StudyNote) => void;
}

export function TutorView({
  threads,
  preferredSubjects,
  onSaveThread,
  onDeleteThread,
  onSaveNote,
}: TutorViewProps) {
  const subjectOptions = Array.from(new Set([...preferredSubjects, ...SUBJECTS]));

  const [activeThreadId, setActiveThreadId] = useState<string | null>(threads[0]?.id ?? null);
  const [subject, setSubject] = useState<string>(subjectOptions[0] ?? 'Mathematics');
  const [chapter, setChapter] = useState<string>('Core Concepts');
  const [level, setLevel] = useState<TeachingLevel>('Intermediate');
  const [input, setInput] = useState('');
  const [attachment, setAttachment] = useState<{
    name: string;
    mimeType: string;
    data: string;
  } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const endRef = useRef<HTMLDivElement>(null);

  const activeThread = threads.find((t) => t.id === activeThreadId) ?? null;

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeThread?.messages.length, loading]);

  const handleSelectThread = (t: TutorThread) => {
    setActiveThreadId(t.id);
    setSubject(t.subject);
    setChapter(t.chapter);
    setLevel(t.level);
    setError(null);
  };

  const handleNewChat = () => {
    setActiveThreadId(null);
    setInput('');
    setAttachment(null);
    setError(null);
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 6 * 1024 * 1024) {
      setError('Please upload a PDF or image under 6 MB.');
      return;
    }
    const allowed = ['image/png', 'image/jpeg', 'image/webp', 'application/pdf'];
    if (!allowed.includes(file.type)) {
      setError('Supported formats: PNG, JPG, WEBP, or PDF.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setAttachment({
        name: file.name,
        mimeType: file.type,
        data: String(reader.result || ''),
      });
      setError(null);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const sendMessage = async (promptText?: string) => {
    const message = (promptText ?? input).trim();
    if (!message && !attachment) return;
    if (loading) return;

    setError(null);
    setLoading(true);

    const userMsg: TutorMessage = {
      id: makeId('msg'),
      role: 'user',
      text: message || `Explain attached file: ${attachment?.name}`,
      attachmentName: attachment?.name,
      timestamp: new Date().toISOString(),
    };

    const existingMessages = activeThread?.messages ?? [];
    const threadId = activeThread?.id ?? makeId('thr');
    const threadTitle =
      activeThread?.title || (message ? message.slice(0, 48) : attachment?.name || 'Study Session');

    const optimisticThread: TutorThread = {
      id: threadId,
      title: threadTitle,
      subject,
      chapter,
      level,
      messages: [...existingMessages, userMsg],
      updatedAt: new Date().toISOString(),
    };

    onSaveThread(optimisticThread);
    setActiveThreadId(threadId);
    setInput('');
    const fileToSend = attachment;
    setAttachment(null);

    try {
      const response = await fetch('/api/tutor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subject,
          chapter,
          level,
          message,
          attachment: fileToSend ?? undefined,
          history: existingMessages.slice(-8).map((m) => ({ role: m.role, text: m.text })),
        }),
      });
      const data = (await response.json()) as { reply?: string; error?: string };
      if (!response.ok || !data.reply) {
        throw new Error(data.error || 'Could not reach the AI Tutor service.');
      }

      const assistantMsg: TutorMessage = {
        id: makeId('msg'),
        role: 'assistant',
        text: data.reply,
        timestamp: new Date().toISOString(),
      };

      onSaveThread({
        ...optimisticThread,
        messages: [...optimisticThread.messages, assistantMsg],
        updatedAt: new Date().toISOString(),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate tutor response.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendMessage();
  };

  const handleSaveReplyToLibrary = (text: string) => {
    onSaveNote({
      id: makeId('note'),
      title: `${subject}: ${chapter} (Tutor Note)`,
      subject,
      chapter,
      content: text,
      tags: ['ai-tutor', level.toLowerCase()],
      bookmarked: false,
      revisionStatus: 'pending',
      updatedAt: new Date().toISOString(),
    });
    setSavedNotice('Saved explanation to Study Library.');
    setTimeout(() => setSavedNotice(null), 2600);
  };

  return (
    <div className="max-w-[1400px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-5 h-[calc(100vh-8rem)] min-h-[600px]">
      {/* Left History & Config Rail */}
      <aside className="lg:col-span-3 flex flex-col rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1221] overflow-hidden">
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 space-y-3">
          <button
            type="button"
            onClick={handleNewChat}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-500 transition-colors"
          >
            <Plus className="h-4 w-4" />
            New Tutoring Session
          </button>

          <div className="space-y-2.5 pt-1">
            <div>
              <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                Subject
              </label>
              <select
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0F172A] px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100 focus:border-blue-500 focus:outline-none"
              >
                {subjectOptions.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                Chapter / Topic
              </label>
              <input
                type="text"
                value={chapter}
                onChange={(e) => setChapter(e.target.value)}
                placeholder="e.g. Thermodynamics"
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0F172A] px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100 focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                Teaching Level
              </label>
              <div className="grid grid-cols-3 gap-1 rounded-lg bg-slate-100 dark:bg-slate-900 p-1">
                {LEVELS.map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setLevel(lvl)}
                    className={`rounded-md py-1 text-[11px] font-medium transition-colors ${
                      level === lvl
                        ? 'bg-white dark:bg-blue-600 text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-3">
          <p className="px-2 mb-2 text-[11px] font-medium text-slate-500">
            Conversation History
          </p>
          {threads.length === 0 ? (
            <p className="px-2 py-4 text-xs text-slate-500 dark:text-slate-400">
              Your past tutoring conversations will be saved here.
            </p>
          ) : (
            <ul className="space-y-1">
              {threads.map((t) => {
                const isSelected = t.id === activeThreadId;
                return (
                  <li
                    key={t.id}
                    className={`group flex items-center justify-between gap-1 rounded-lg px-2.5 py-2 transition-colors ${
                      isSelected
                        ? 'bg-blue-600/10 text-blue-700 dark:text-blue-300'
                        : 'hover:bg-slate-100 dark:hover:bg-slate-800/60 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => handleSelectThread(t)}
                      className="min-w-0 flex-1 text-left"
                    >
                      <p className="text-xs font-medium truncate">{t.title}</p>
                      <p className="text-[11px] text-slate-500 truncate">
                        {t.subject} · {t.level}
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onDeleteThread(t.id);
                        if (activeThreadId === t.id) setActiveThreadId(null);
                      }}
                      aria-label={`Delete ${t.title}`}
                      className="p-1 text-slate-400 opacity-70 hover:text-rose-500 hover:opacity-100 shrink-0"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </aside>

      {/* Main Conversational Stage */}
      <section className="lg:col-span-9 flex flex-col rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1221] overflow-hidden">
        <div className="flex items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 px-5 py-3.5">
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white truncate">
              {activeThread ? activeThread.title : 'AI Personal Tutor'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
              {subject} · {chapter} · {level} Level
            </p>
          </div>
          {savedNotice && (
            <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
              {savedNotice}
            </span>
          )}
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-4">
          {!activeThread || activeThread.messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center max-w-xl mx-auto py-6">
              <div className="w-full max-w-xs overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800 mb-5 bg-[#050914]">
                <img
                  src={TUTOR_IMAGE}
                  alt="Refracting knowledge prism representing structured AI learning"
                  referrerPolicy="no-referrer"
                  className="h-40 w-full object-cover"
                />
              </div>
              <h3 className="text-xl font-bold text-slate-900 dark:text-white">
                Learn from foundations to mastery
              </h3>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                Ask any doubt about <span className="font-medium text-slate-900 dark:text-slate-200">{subject}</span>, upload textbook pages or PDFs, and choose your preferred depth level on the left.
              </p>
              <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-2.5 w-full">
                {STARTER_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => void sendMessage(prompt)}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0F172A] px-3.5 py-2.5 text-left text-xs font-medium text-slate-700 dark:text-slate-300 hover:border-blue-500/60 transition-colors"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            activeThread.messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-3 ${
                    msg.role === 'user'
                      ? 'bg-blue-600 text-white'
                      : 'border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0F172A] text-slate-800 dark:text-slate-200'
                  }`}
                >
                  {msg.attachmentName && (
                    <p className="mb-1.5 text-[11px] opacity-85">
                      Attached: {msg.attachmentName}
                    </p>
                  )}
                  {msg.role === 'user' ? (
                    <p className="text-sm whitespace-pre-wrap leading-relaxed">{msg.text}</p>
                  ) : (
                    <>
                      <SafeMarkdown content={msg.text} />
                      <div className="mt-3 pt-2 border-t border-slate-200/70 dark:border-slate-800 flex items-center justify-end">
                        <button
                          type="button"
                          onClick={() => handleSaveReplyToLibrary(msg.text)}
                          className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-500 hover:text-blue-600 dark:text-slate-400 dark:hover:text-cyan-400 transition-colors"
                        >
                          <BookmarkPlus className="h-3.5 w-3.5" />
                          Save to Library
                        </button>
                      </div>
                    </>
                  )}
                </div>
              </div>
            ))
          )}

          {loading && (
            <div className="flex items-center gap-2.5 text-xs text-slate-500 dark:text-slate-400 px-2">
              <Loader2 className="h-4 w-4 animate-spin text-blue-500" />
              Preparing {level.toLowerCase()} explanation for {subject}...
            </div>
          )}

          {error && (
            <div className="flex items-start gap-2.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-700 dark:text-rose-300">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div ref={endRef} />
        </div>

        {/* Composer */}
        <form
          onSubmit={handleSubmit}
          className="border-t border-slate-200 dark:border-slate-800 p-4 space-y-2.5"
        >
          {attachment && (
            <div className="flex items-center justify-between rounded-lg border border-blue-500/30 bg-blue-500/10 px-3 py-1.5 text-xs text-blue-700 dark:text-blue-300">
              <span className="truncate">Document attached: {attachment.name}</span>
              <button
                type="button"
                onClick={() => setAttachment(null)}
                aria-label="Remove attachment"
                className="ml-2 hover:text-rose-500"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          <div className="flex items-end gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,application/pdf"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              title="Attach study PDF or image"
              aria-label="Attach study document"
              className="rounded-xl border border-slate-200 dark:border-slate-700 p-2.5 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
            >
              <Paperclip className="h-4 w-4" />
            </button>

            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  void sendMessage();
                }
              }}
              rows={2}
              placeholder="Ask a doubt, request a derivation, or upload notes to explore..."
              className="flex-1 resize-none rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0F172A] px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none"
            />

            <button
              type="submit"
              disabled={loading || (!input.trim() && !attachment)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shrink-0"
            >
              <Send className="h-4 w-4" />
              <span className="hidden sm:inline">Send</span>
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
