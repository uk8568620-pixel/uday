import { useState, useMemo, type FormEvent } from 'react';
import { CheckCircle2, Trash2, Plus, RotateCw } from 'lucide-react';
import { makeId, offsetIsoDate, todayIsoDate } from '../../store/useAchieversStore';
import {
  MISTAKE_CATEGORIES,
  type ExamAttempt,
  type Flashcard,
  type MistakeCategory,
  type MistakeEntry,
} from '../../types/achievers';

interface RevisionEngineViewProps {
  flashcards: Flashcard[];
  mistakes: MistakeEntry[];
  examAttempts: ExamAttempt[];
  revisionsCompleted: number;
  preferredSubjects: string[];
  onReviewFlashcard: (id: string, quality: 'again' | 'hard' | 'good' | 'easy') => void;
  onAddMistake: (entry: MistakeEntry) => void;
  onUpdateMistake: (id: string, patch: Partial<MistakeEntry>) => void;
  onDeleteMistake: (id: string) => void;
}

export function RevisionEngineView({
  flashcards,
  mistakes,
  examAttempts,
  revisionsCompleted,
  preferredSubjects,
  onReviewFlashcard,
  onAddMistake,
  onUpdateMistake,
  onDeleteMistake,
}: RevisionEngineViewProps) {
  const today = todayIsoDate();
  const [section, setSection] = useState<'queue' | 'mistakes' | 'mastery'>('queue');
  const [flippedId, setFlippedId] = useState<string | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<'All' | MistakeCategory>('All');

  const subjects = Array.from(
    new Set([...preferredSubjects, 'Mathematics', 'Physics', 'Chemistry', 'Computer Science'])
  );

  const [mSubject, setMSubject] = useState(subjects[0] ?? 'Physics');
  const [mChapter, setMChapter] = useState('');
  const [mTopic, setMTopic] = useState('');
  const [mCategory, setMCategory] = useState<MistakeCategory>('Conceptual');
  const [mDesc, setMDesc] = useState('');
  const [mCorr, setMCorr] = useState('');

  const dueCards = useMemo(
    () => flashcards.filter((f) => f.nextReviewDate <= today),
    [flashcards, today]
  );

  const filteredMistakes = useMemo(() => {
    if (categoryFilter === 'All') return mistakes;
    return mistakes.filter((m) => m.category === categoryFilter);
  }, [mistakes, categoryFilter]);

  const weakTopics = useMemo(() => {
    const map = new Map<string, { subject: string; totalPct: number; count: number; mistakeCount: number }>();
    examAttempts.forEach((a) => {
      const key = `${a.subject} · ${a.chapter}`;
      const existing = map.get(key) ?? { subject: a.subject, totalPct: 0, count: 0, mistakeCount: 0 };
      existing.totalPct += (a.score / Math.max(1, a.maxScore)) * 100;
      existing.count += 1;
      map.set(key, existing);
    });
    mistakes.filter((m) => !m.resolved).forEach((m) => {
      const key = `${m.subject} · ${m.chapter}`;
      const existing = map.get(key) ?? { subject: m.subject, totalPct: 0, count: 0, mistakeCount: 0 };
      existing.mistakeCount += 1;
      map.set(key, existing);
    });
    return Array.from(map.entries())
      .map(([label, v]) => ({
        label,
        avgPct: v.count ? Math.round(v.totalPct / v.count) : null,
        unresolvedMistakes: v.mistakeCount,
      }))
      .sort((a, b) => (a.avgPct ?? 0) - (b.avgPct ?? 0));
  }, [examAttempts, mistakes]);

  const handleAddMistake = (e: FormEvent) => {
    e.preventDefault();
    if (!mTopic.trim() || !mDesc.trim()) return;
    onAddMistake({
      id: makeId('mis'),
      subject: mSubject,
      chapter: mChapter.trim() || 'General',
      topic: mTopic.trim(),
      category: mCategory,
      description: mDesc.trim(),
      correction: mCorr.trim() || 'Review textbook explanation and retry similar problems.',
      resolved: false,
      intervalDays: 1,
      nextReviewDate: today,
      createdAt: today,
    });
    setMChapter('');
    setMTopic('');
    setMDesc('');
    setMCorr('');
  };

  return (
    <div className="max-w-[1400px] mx-auto space-y-6">
      {/* Summary KPI strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1221] p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">Due Flashcards</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-blue-600 dark:text-cyan-400 tabular-nums">
            {dueCards.length}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1221] p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">Unresolved Mistakes</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-slate-900 dark:text-white tabular-nums">
            {mistakes.filter((m) => !m.resolved).length}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1221] p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">Revisions Completed</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-slate-900 dark:text-white tabular-nums">
            {revisionsCompleted}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1221] p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">Tracked Chapters</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-slate-900 dark:text-white tabular-nums">
            {weakTopics.length}
          </p>
        </div>
      </section>

      {/* Segmented tabs */}
      <div className="flex items-center gap-1 rounded-xl bg-slate-100 dark:bg-[#0B1221] border border-slate-200 dark:border-slate-800 p-1 w-fit">
        {(
          [
            ['queue', 'Spaced Repetition Queue'],
            ['mistakes', 'Mistake Log (7 Categories)'],
            ['mastery', 'Weak Topics & Mastery'],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setSection(key)}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              section === key
                ? 'bg-white dark:bg-blue-600 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {section === 'queue' && (
        <div>
          {dueCards.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-800 bg-white dark:bg-[#0B1221] p-10 text-center">
              <CheckCircle2 className="mx-auto h-9 w-9 text-emerald-500 mb-3" />
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                Daily spaced-repetition queue complete
              </h3>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Add new flashcards in the Study Library to schedule upcoming reviews.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {dueCards.map((card) => {
                const flipped = flippedId === card.id;
                return (
                  <div
                    key={card.id}
                    className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1221] p-6 flex flex-col justify-between min-h-[220px]"
                  >
                    <div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {card.subject} · {card.chapter} · Interval: {card.intervalDays}d
                      </p>
                      <p className="mt-4 text-base font-medium leading-relaxed text-slate-900 dark:text-slate-100">
                        {flipped ? card.back : card.front}
                      </p>
                    </div>

                    <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800">
                      {!flipped ? (
                        <button
                          type="button"
                          onClick={() => setFlippedId(card.id)}
                          className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500"
                        >
                          <RotateCw className="h-3.5 w-3.5" />
                          Reveal Answer
                        </button>
                      ) : (
                        <div className="grid grid-cols-4 gap-2">
                          {(
                            [
                              ['again', 'Again'],
                              ['hard', 'Hard'],
                              ['good', 'Good'],
                              ['easy', 'Easy'],
                            ] as const
                          ).map(([q, label]) => (
                            <button
                              key={q}
                              type="button"
                              onClick={() => {
                                onReviewFlashcard(card.id, q);
                                setFlippedId(null);
                              }}
                              className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0F172A] py-2 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:border-blue-500 hover:text-blue-600 dark:hover:text-cyan-400 transition-colors"
                            >
                              {label}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {section === 'mistakes' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleAddMistake}
            className="lg:col-span-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1221] p-5 space-y-3 h-fit"
          >
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Log a Mistake
            </h3>
            <select
              value={mSubject}
              onChange={(e) => setMSubject(e.target.value)}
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
              value={mChapter}
              onChange={(e) => setMChapter(e.target.value)}
              placeholder="Chapter"
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0F172A] px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
            />
            <input
              type="text"
              required
              value={mTopic}
              onChange={(e) => setMTopic(e.target.value)}
              placeholder="Topic / question summary"
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0F172A] px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
            />
            <select
              value={mCategory}
              onChange={(e) => setMCategory(e.target.value as MistakeCategory)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0F172A] px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
            >
              {MISTAKE_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c} mistake
                </option>
              ))}
            </select>
            <textarea
              rows={2}
              required
              value={mDesc}
              onChange={(e) => setMDesc(e.target.value)}
              placeholder="What went wrong?"
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0F172A] px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
            />
            <textarea
              rows={2}
              value={mCorr}
              onChange={(e) => setMCorr(e.target.value)}
              placeholder="Correct method or takeaway"
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0F172A] px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
            />
            <button
              type="submit"
              className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500"
            >
              <Plus className="h-4 w-4" />
              Save Mistake Entry
            </button>
          </form>

          <div className="lg:col-span-8 space-y-4">
            <div className="flex flex-wrap gap-1.5">
              {(['All', ...MISTAKE_CATEGORIES] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                    categoryFilter === cat
                      ? 'border-blue-600 bg-blue-600/10 text-blue-600 dark:text-cyan-400'
                      : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            {filteredMistakes.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-800 p-8 text-center text-sm text-slate-500">
                No mistakes logged in this category.
              </div>
            ) : (
              <div className="space-y-3">
                {filteredMistakes.map((m) => (
                  <div
                    key={m.id}
                    className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1221] p-5 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {m.category} · {m.subject} · {m.chapter} · Next review: {m.nextReviewDate}
                        </p>
                        <h4 className="mt-1 text-sm font-semibold text-slate-900 dark:text-white">
                          {m.topic}
                        </h4>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateMistake(m.id, {
                              resolved: !m.resolved,
                              intervalDays: m.resolved ? 1 : m.intervalDays * 2,
                              nextReviewDate: m.resolved
                                ? today
                                : offsetIsoDate(m.intervalDays * 2),
                            })
                          }
                          className={`text-xs font-medium hover:underline ${
                            m.resolved
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-blue-600 dark:text-cyan-400'
                          }`}
                        >
                          {m.resolved ? 'Resolved' : 'Mark Resolved'}
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteMistake(m.id)}
                          aria-label="Delete mistake entry"
                          className="p-1 text-slate-400 hover:text-rose-500"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      Issue: {m.description}
                    </p>
                    <p className="text-xs text-slate-700 dark:text-slate-300">
                      Takeaway: {m.correction}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {section === 'mastery' && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1221] p-6">
          <h3 className="text-base font-semibold text-slate-900 dark:text-white mb-4">
            Detected Weak Topics & Chapter Mastery
          </h3>
          {weakTopics.length === 0 ? (
            <p className="text-sm text-slate-500">
              Complete an assessment or log mistakes to generate adaptive topic recommendations.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800/70">
              {weakTopics.map((topic) => (
                <div key={topic.label} className="py-4 first:pt-0 last:pb-0">
                  <div className="flex items-center justify-between gap-4 text-sm">
                    <span className="font-medium text-slate-900 dark:text-slate-100">
                      {topic.label}
                    </span>
                    <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      {topic.avgPct !== null ? `Exam accuracy: ${topic.avgPct}%` : 'No exam yet'}
                      <span className="mx-1.5">·</span>
                      {topic.unresolvedMistakes} open mistake
                      {topic.unresolvedMistakes === 1 ? '' : 's'}
                    </span>
                  </div>
                  <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div
                      className={`h-full rounded-full ${
                        topic.avgPct !== null && topic.avgPct < 65
                          ? 'bg-rose-500'
                          : topic.unresolvedMistakes > 0
                          ? 'bg-amber-500'
                          : 'bg-blue-600'
                      }`}
                      style={{ width: `${topic.avgPct ?? 25}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
