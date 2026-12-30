import { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Clock,
  Flag,
  ChevronLeft,
  ChevronRight,
  Plus,
  Loader2,
  AlertCircle,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import { makeId, todayIsoDate } from '../../store/useAchieversStore';
import type {
  ExamAttempt,
  ExamDefinition,
  ExamQuestion,
  MistakeEntry,
  QuestionType,
} from '../../types/achievers';

const QUESTION_TYPES: QuestionType[] = [
  'MCQ',
  'Assertion-Reason',
  'Competency',
  'Short Answer',
  'Long Answer',
];

interface ExamCentreViewProps {
  exams: ExamDefinition[];
  attempts: ExamAttempt[];
  preferredSubjects: string[];
  onAddExam: (exam: ExamDefinition) => void;
  onRecordAttempt: (attempt: ExamAttempt) => void;
  onAddMistake: (mistake: MistakeEntry) => void;
}

export function ExamCentreView({
  exams,
  attempts,
  preferredSubjects,
  onAddExam,
  onRecordAttempt,
  onAddMistake,
}: ExamCentreViewProps) {
  const [tab, setTab] = useState<'available' | 'create' | 'history'>('available');
  const [subjectFilter, setSubjectFilter] = useState('All');

  // Running exam state
  const [activeExam, setActiveExam] = useState<ExamDefinition | null>(null);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string | number>>({});
  const [flagged, setFlagged] = useState<Record<string, boolean>>({});
  const [remainingSeconds, setRemainingSeconds] = useState(0);
  const [startedAtMs, setStartedAtMs] = useState(0);
  const [finishedAttempt, setFinishedAttempt] = useState<ExamAttempt | null>(null);
  const [loggedMistakes, setLoggedMistakes] = useState<Record<string, boolean>>({});

  // Custom / AI exam builder state
  const subjects = Array.from(
    new Set([...preferredSubjects, 'Mathematics', 'Physics', 'Chemistry', 'Biology', 'Computer Science'])
  );
  const [genSubject, setGenSubject] = useState(subjects[0] ?? 'Mathematics');
  const [genChapter, setGenChapter] = useState('Core Concepts');
  const [genType, setGenType] = useState<QuestionType>('MCQ');
  const [genDifficulty, setGenDifficulty] = useState<'Beginner' | 'Intermediate' | 'Advanced'>('Intermediate');
  const [genCount, setGenCount] = useState(4);
  const [genDuration, setGenDuration] = useState(12);
  const [generating, setGenerating] = useState(false);
  const [genError, setGenError] = useState<string | null>(null);

  const submitExam = useCallback(
    (exam: ExamDefinition, currentAnswers: Record<string, string | number>, startTime: number) => {
      let score = 0;
      let maxScore = 0;
      let correctCount = 0;
      let gradedCount = 0;

      exam.questions.forEach((q) => {
        if (q.correctIndex >= 0) {
          gradedCount += 1;
          maxScore += q.marks;
          if (currentAnswers[q.id] === q.correctIndex) {
            score += q.marks;
            correctCount += 1;
          }
        }
      });

      const attempt: ExamAttempt = {
        id: makeId('att'),
        examId: exam.id,
        examTitle: exam.title,
        subject: exam.subject,
        chapter: exam.chapter,
        score,
        maxScore: maxScore || exam.questions.reduce((s, q) => s + q.marks, 0),
        correctCount,
        totalQuestions: gradedCount || exam.questions.length,
        durationSeconds: Math.max(1, Math.round((Date.now() - startTime) / 1000)),
        completedAt: new Date().toISOString(),
        answers: currentAnswers,
      };
      onRecordAttempt(attempt);
      setFinishedAttempt(attempt);
      setLoggedMistakes({});
    },
    [onRecordAttempt]
  );

  // Countdown timer with automatic submission at 00:00
  useEffect(() => {
    if (!activeExam || finishedAttempt) return;
    const interval = window.setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          window.clearInterval(interval);
          submitExam(activeExam, answers, startedAtMs);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [activeExam, finishedAttempt, answers, startedAtMs, submitExam]);

  const startExam = (exam: ExamDefinition) => {
    setActiveExam(exam);
    setCurrentIdx(0);
    setAnswers({});
    setFlagged({});
    setRemainingSeconds(exam.durationMinutes * 60);
    setStartedAtMs(Date.now());
    setFinishedAttempt(null);
    setLoggedMistakes({});
  };

  const handleGenerateExam = async () => {
    setGenError(null);
    setGenerating(true);
    try {
      const res = await fetch('/api/generate-quiz', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subject: genSubject,
          chapter: genChapter,
          questionType: genType,
          difficulty: genDifficulty,
          count: genCount,
        }),
      });
      const data = (await res.json()) as {
        questions?: Array<Omit<ExamQuestion, 'id'>>;
        error?: string;
      };
      if (!res.ok || !data.questions?.length) {
        throw new Error(data.error || 'Could not generate questions right now.');
      }

      const newExam: ExamDefinition = {
        id: makeId('exam'),
        title: `${genSubject} — ${genChapter} (${genType})`,
        subject: genSubject,
        chapter: genChapter,
        mode: 'Custom',
        durationMinutes: genDuration,
        createdAt: todayIsoDate(),
        questions: data.questions.map((q) => ({ ...q, id: makeId('q') })),
      };
      onAddExam(newExam);
      setTab('available');
      startExam(newExam);
    } catch (err) {
      setGenError(err instanceof Error ? err.message : 'Unable to generate custom exam.');
    } finally {
      setGenerating(false);
    }
  };

  const filteredExams = useMemo(() => {
    if (subjectFilter === 'All') return exams;
    return exams.filter((e) => e.subject === subjectFilter);
  }, [exams, subjectFilter]);

  const formatClock = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  // Exam Runner View
  if (activeExam && !finishedAttempt) {
    const q = activeExam.questions[currentIdx];
    const isAnswered = answers[q.id] !== undefined && answers[q.id] !== '';
    return (
      <div className="max-w-5xl mx-auto space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1221] px-6 py-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              {activeExam.title}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {activeExam.subject} · {activeExam.chapter} · Question {currentIdx + 1} of{' '}
              {activeExam.questions.length}
            </p>
          </div>
          <div className="flex items-center gap-4">
            <span
              className={`inline-flex items-center gap-1.5 font-mono text-base font-semibold tabular-nums ${
                remainingSeconds < 60
                  ? 'text-rose-600 dark:text-rose-400'
                  : 'text-slate-900 dark:text-cyan-400'
              }`}
            >
              <Clock className="h-4 w-4" />
              {formatClock(remainingSeconds)}
            </span>
            <button
              type="button"
              onClick={() => submitExam(activeExam, answers, startedAtMs)}
              className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500 transition-colors"
            >
              Submit Exam
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-5">
          <div className="lg:col-span-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1221] p-6 space-y-5">
            <div className="flex items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
              <span>
                {q.type} · {q.marks} mark{q.marks === 1 ? '' : 's'}
              </span>
              <button
                type="button"
                onClick={() => setFlagged((prev) => ({ ...prev, [q.id]: !prev[q.id] }))}
                className={`inline-flex items-center gap-1.5 font-medium transition-colors ${
                  flagged[q.id] ? 'text-amber-600 dark:text-amber-400' : 'hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Flag className="h-3.5 w-3.5" />
                {flagged[q.id] ? 'Marked for Review' : 'Mark for Review'}
              </button>
            </div>

            <p className="text-base leading-relaxed font-medium text-slate-900 dark:text-slate-100 whitespace-pre-wrap">
              {q.prompt}
            </p>

            {q.options.length > 0 ? (
              <div className="space-y-2.5">
                {q.options.map((opt, idx) => {
                  const selected = answers[q.id] === idx;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: idx }))}
                      className={`w-full rounded-xl border px-4 py-3 text-left text-sm transition-colors ${
                        selected
                          ? 'border-blue-600 bg-blue-600/10 text-blue-700 dark:text-blue-200 font-medium'
                          : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0F172A] text-slate-700 dark:text-slate-300 hover:border-blue-500/40'
                      }`}
                    >
                      <span className="mr-2 font-mono text-xs opacity-75">
                        {String.fromCharCode(65 + idx)}.
                      </span>
                      {opt}
                    </button>
                  );
                })}
              </div>
            ) : (
              <textarea
                rows={5}
                value={typeof answers[q.id] === 'string' ? answers[q.id] : ''}
                onChange={(e) => setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))}
                placeholder="Write your answer here..."
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0F172A] p-3.5 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-500 focus:outline-none"
              />
            )}

            <div className="flex items-center justify-between pt-4 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                disabled={currentIdx === 0}
                onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" />
                Previous
              </button>
              <div className="flex items-center gap-2">
                {isAnswered && (
                  <button
                    type="button"
                    onClick={() =>
                      setAnswers((prev) => {
                        const copy = { ...prev };
                        delete copy[q.id];
                        return copy;
                      })
                    }
                    className="text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 px-2"
                  >
                    Clear
                  </button>
                )}
                <button
                  type="button"
                  disabled={currentIdx === activeExam.questions.length - 1}
                  onClick={() =>
                    setCurrentIdx((i) => Math.min(activeExam.questions.length - 1, i + 1))
                  }
                  className="inline-flex items-center gap-1 rounded-lg bg-slate-900 dark:bg-slate-100 px-3.5 py-2 text-xs font-semibold text-white dark:text-slate-900 disabled:opacity-40"
                >
                  Next
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Question Palette */}
          <aside className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1221] p-5 space-y-4">
            <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Question Palette
            </h3>
            <div className="grid grid-cols-5 gap-2">
              {activeExam.questions.map((item, idx) => {
                const answered = answers[item.id] !== undefined && answers[item.id] !== '';
                const isFlagged = flagged[item.id];
                const isCurrent = idx === currentIdx;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setCurrentIdx(idx)}
                    className={`h-9 rounded-lg font-mono text-xs font-semibold tabular-nums border transition-colors ${
                      isCurrent
                        ? 'border-blue-600 ring-2 ring-blue-500/30'
                        : 'border-slate-200 dark:border-slate-800'
                    } ${
                      isFlagged
                        ? 'bg-amber-500/20 text-amber-700 dark:text-amber-300'
                        : answered
                        ? 'bg-blue-600 text-white'
                        : 'bg-slate-50 dark:bg-[#0F172A] text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
            <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400">
              <p>Blue: Answered · Amber: Marked for review</p>
              <button
                type="button"
                onClick={() => setActiveExam(null)}
                className="mt-2 text-xs text-rose-600 dark:text-rose-400 hover:underline"
              >
                Exit without saving
              </button>
            </div>
          </aside>
        </div>
      </div>
    );
  }

  // Results & Explanations View
  if (activeExam && finishedAttempt) {
    const pct = Math.round(
      (finishedAttempt.score / Math.max(1, finishedAttempt.maxScore)) * 100
    );
    return (
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1221] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Assessment Complete · {finishedAttempt.subject} · {finishedAttempt.durationSeconds}s
            </p>
            <h2 className="mt-1 text-xl font-bold text-slate-900 dark:text-white">
              {finishedAttempt.examTitle}
            </h2>
          </div>
          <div className="flex items-center gap-6">
            <div className="text-right">
              <p className="font-mono text-3xl font-bold text-blue-600 dark:text-cyan-400 tabular-nums">
                {finishedAttempt.score}/{finishedAttempt.maxScore}
              </p>
              <p className="text-xs text-slate-500 tabular-nums">
                Objective accuracy: {pct}%
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setActiveExam(null);
                setFinishedAttempt(null);
              }}
              className="rounded-lg bg-slate-900 dark:bg-blue-600 px-4 py-2 text-xs font-semibold text-white whitespace-nowrap"
            >
              Done
            </button>
          </div>
        </div>

        <div className="space-y-3">
          {activeExam.questions.map((q, idx) => {
            const userAns = finishedAttempt.answers[q.id];
            const isObj = q.correctIndex >= 0;
            const correct = isObj && userAns === q.correctIndex;
            return (
              <div
                key={q.id}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1221] p-5 space-y-2.5"
              >
                <div className="flex items-start justify-between gap-3">
                  <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                    {idx + 1}. {q.prompt}
                  </p>
                  {isObj ? (
                    correct ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400 shrink-0">
                        <CheckCircle2 className="h-4 w-4" />
                        Correct
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 dark:text-rose-400 shrink-0">
                        <XCircle className="h-4 w-4" />
                        Review
                      </span>
                    )
                  ) : (
                    <span className="text-xs text-amber-600 dark:text-amber-400 shrink-0">
                      Self-Check
                    </span>
                  )}
                </div>

                {isObj ? (
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    Your answer:{' '}
                    {typeof userAns === 'number' ? q.options[userAns] : 'Not answered'} · Correct:{' '}
                    <span className="font-medium text-slate-900 dark:text-slate-200">
                      {q.options[q.correctIndex]}
                    </span>
                  </p>
                ) : (
                  <div className="text-xs text-slate-600 dark:text-slate-400 space-y-1">
                    <p>Your response: {userAns ? String(userAns) : 'Not answered'}</p>
                    <p>
                      <span className="font-semibold text-slate-800 dark:text-slate-200">
                        Model answer:
                      </span>{' '}
                      {q.modelAnswer}
                    </p>
                  </div>
                )}

                <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400 border-t border-slate-100 dark:border-slate-800 pt-2">
                  Explanation: {q.explanation}
                </p>

                {isObj && !correct && (
                  <button
                    type="button"
                    disabled={loggedMistakes[q.id]}
                    onClick={() => {
                      onAddMistake({
                        id: makeId('mis'),
                        subject: activeExam.subject,
                        chapter: activeExam.chapter,
                        topic: q.prompt.slice(0, 60),
                        category: 'Conceptual',
                        description: `Missed in "${activeExam.title}".`,
                        correction: q.explanation,
                        resolved: false,
                        intervalDays: 1,
                        nextReviewDate: todayIsoDate(),
                        createdAt: todayIsoDate(),
                      });
                      setLoggedMistakes((prev) => ({ ...prev, [q.id]: true }));
                    }}
                    className="text-xs font-medium text-blue-600 dark:text-cyan-400 hover:underline disabled:text-emerald-500"
                  >
                    {loggedMistakes[q.id]
                      ? 'Added to Revision Engine'
                      : 'Add to Revision Engine mistake log'}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[1400px] mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-1 rounded-xl bg-slate-100 dark:bg-[#0B1221] border border-slate-200 dark:border-slate-800 p-1">
          {(
            [
              ['available', 'Examinations'],
              ['create', 'AI Quiz Builder'],
              ['history', `Attempt History (${attempts.length})`],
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

        {tab === 'available' && (
          <select
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value)}
            className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1221] px-3 py-1.5 text-xs text-slate-800 dark:text-slate-200 focus:outline-none"
          >
            <option value="All">All Subjects</option>
            {subjects.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        )}
      </div>

      {tab === 'available' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredExams.length === 0 ? (
            <div className="md:col-span-2 lg:col-span-3 rounded-2xl border border-dashed border-slate-300 dark:border-slate-800 p-10 text-center">
              <p className="text-sm text-slate-500">
                No exams match this filter yet. Create a custom test in the AI Quiz Builder.
              </p>
            </div>
          ) : (
            filteredExams.map((exam) => (
              <div
                key={exam.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1221] p-5"
              >
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {exam.subject} · {exam.mode} · {exam.durationMinutes} min
                  </p>
                  <h3 className="mt-1.5 text-base font-semibold text-slate-900 dark:text-white">
                    {exam.title}
                  </h3>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    {exam.chapter} · {exam.questions.length} question
                    {exam.questions.length === 1 ? '' : 's'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => startExam(exam)}
                  className="mt-5 w-full rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500 transition-colors"
                >
                  Start Timed Exam
                </button>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'create' && (
        <div className="max-w-2xl rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1221] p-6 space-y-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              Generate Custom Examination with AI
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Choose subject, chapter, question pattern, and timer. Powered by the server-side Gemini API.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Subject
              </label>
              <select
                value={genSubject}
                onChange={(e) => setGenSubject(e.target.value)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0F172A] px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
              >
                {subjects.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Chapter / Topic
              </label>
              <input
                type="text"
                value={genChapter}
                onChange={(e) => setGenChapter(e.target.value)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0F172A] px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Question Type
              </label>
              <select
                value={genType}
                onChange={(e) => setGenType(e.target.value as QuestionType)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0F172A] px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
              >
                {QUESTION_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Difficulty
              </label>
              <select
                value={genDifficulty}
                onChange={(e) =>
                  setGenDifficulty(e.target.value as 'Beginner' | 'Intermediate' | 'Advanced')
                }
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0F172A] px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
              >
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Questions (1–10)
              </label>
              <input
                type="number"
                min={1}
                max={10}
                value={genCount}
                onChange={(e) => setGenCount(Math.max(1, Math.min(10, Number(e.target.value) || 1)))}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0F172A] px-3 py-2 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Duration (Minutes)
              </label>
              <input
                type="number"
                min={3}
                max={180}
                value={genDuration}
                onChange={(e) => setGenDuration(Math.max(3, Number(e.target.value) || 10))}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0F172A] px-3 py-2 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          {genError && (
            <div className="flex items-start gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-700 dark:text-rose-300">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{genError}</span>
            </div>
          )}

          <button
            type="button"
            disabled={generating}
            onClick={() => void handleGenerateExam()}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-500 disabled:opacity-50 transition-colors"
          >
            {generating ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Generating Exam...
              </>
            ) : (
              <>
                <Plus className="h-4 w-4" />
                Generate & Start Exam
              </>
            )}
          </button>
        </div>
      )}

      {tab === 'history' && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1221] overflow-x-auto">
          {attempts.length === 0 ? (
            <p className="p-8 text-center text-sm text-slate-500">
              No exam attempts recorded yet. Complete an assessment to see your history.
            </p>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="px-5 py-3 font-medium">Exam</th>
                  <th className="px-5 py-3 font-medium">Subject</th>
                  <th className="px-5 py-3 font-medium">Date</th>
                  <th className="px-5 py-3 font-medium text-right">Time</th>
                  <th className="px-5 py-3 font-medium text-right">Score</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                {attempts.map((a) => (
                  <tr key={a.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="px-5 py-3 font-medium text-slate-900 dark:text-slate-100">
                      {a.examTitle}
                    </td>
                    <td className="px-5 py-3 text-slate-600 dark:text-slate-400">{a.subject}</td>
                    <td className="px-5 py-3 text-xs text-slate-500 tabular-nums">
                      {a.completedAt.slice(0, 10)}
                    </td>
                    <td className="px-5 py-3 text-right font-mono text-xs text-slate-600 dark:text-slate-400 tabular-nums">
                      {Math.round(a.durationSeconds / 60)}m {a.durationSeconds % 60}s
                    </td>
                    <td className="px-5 py-3 text-right font-mono font-semibold text-blue-600 dark:text-cyan-400 tabular-nums">
                      {a.score}/{a.maxScore}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  );
}
