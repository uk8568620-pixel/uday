import { useMemo, useState } from 'react';
import {
  Bot,
  FileCheck2,
  ClipboardCheck,
  Timer,
  ArrowRight,
  SlidersHorizontal,
  CheckCircle2,
  Circle,
} from 'lucide-react';
import {
  computeDaysUntil,
  computeStudyStreak,
  computeTodayMinutes,
  computeTotalHours,
  computeWeeklyMinutes,
  dayShortFromDate,
  todayIsoDate,
} from '../../store/useAchieversStore';
import { PLATFORM_CONFIG } from '../../config/creator';
import type { AppDataState, UserProfile, ViewId } from '../../types/achievers';

const HERO_IMAGE = '/src/assets/images/achievers_hero_backdrop_1798649255717.jpg';

interface DashboardViewProps {
  state: AppDataState;
  onNavigate: (view: ViewId) => void;
  onToggleTask: (id: string) => void;
  onUpdateWidgets: (widgets: UserProfile['dashboardWidgets']) => void;
}

export function DashboardView({
  state,
  onNavigate,
  onToggleTask,
  onUpdateWidgets,
}: DashboardViewProps) {
  const [customizeOpen, setCustomizeOpen] = useState(false);

  const today = todayIsoDate();
  const todayDay = dayShortFromDate(new Date());
  const todayMinutes = useMemo(() => computeTodayMinutes(state), [state]);
  const weeklyMinutes = useMemo(() => computeWeeklyMinutes(state), [state]);
  const totalHours = useMemo(() => computeTotalHours(state), [state]);
  const streak = useMemo(() => computeStudyStreak(state), [state]);

  const goalPct = Math.min(
    100,
    Math.round((todayMinutes / Math.max(1, state.profile.dailyGoalMinutes)) * 100)
  );

  const pendingTasks = state.tasks.filter((t) => !t.completed);
  const dueFlashcards = state.flashcards.filter((f) => f.nextReviewDate <= today);
  const unresolvedMistakes = state.mistakes.filter((m) => !m.resolved);
  const todaysSchedule = state.timetable.filter((s) => s.day === todayDay);

  const subjectProgress = useMemo(() => {
    const subjects = state.profile.preferredSubjects.length
      ? state.profile.preferredSubjects
      : ['Mathematics', 'Physics', 'Chemistry', 'Computer Science'];

    return subjects.map((subject) => {
      const attempts = state.examAttempts.filter((a) => a.subject === subject);
      const avgPct = attempts.length
        ? Math.round(
            (attempts.reduce((s, a) => s + a.score / Math.max(1, a.maxScore), 0) /
              attempts.length) *
              100
          )
        : null;
      const focusMins = state.focusSessions
        .filter((f) => f.subject === subject)
        .reduce((s, f) => s + f.durationMinutes, 0);
      const notesCount = state.notes.filter((n) => n.subject === subject).length;
      return { subject, avgPct, focusMins, notesCount };
    });
  }, [state]);

  const recommendedTopics = useMemo(() => {
    const items: Array<{ title: string; reason: string; view: ViewId }> = [];
    unresolvedMistakes.slice(0, 2).forEach((m) => {
      items.push({
        title: `${m.topic} (${m.subject})`,
        reason: `${m.category} mistake awaiting review`,
        view: 'revision',
      });
    });
    if (dueFlashcards.length > 0) {
      items.push({
        title: `${dueFlashcards.length} flashcard${dueFlashcards.length === 1 ? '' : 's'} due today`,
        reason: 'Scheduled spaced-repetition session',
        view: 'revision',
      });
    }
    const lowNote = state.notes.find((n) => n.revisionStatus === 'pending');
    if (lowNote) {
      items.push({
        title: lowNote.title,
        reason: `Pending revision · ${lowNote.subject}`,
        view: 'library',
      });
    }
    return items.slice(0, 3);
  }, [unresolvedMistakes, dueFlashcards.length, state.notes]);

  const widgets = state.profile.dashboardWidgets;

  const toggleWidget = (key: keyof UserProfile['dashboardWidgets']) => {
    onUpdateWidgets({ ...widgets, [key]: !widgets[key] });
  };

  return (
    <div className="space-y-6 max-w-[1400px] mx-auto">
      {/* Hero Banner with measured scrim and single primary CTA */}
      <section className="relative overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-[#070D1B]">
        <img
          src={HERO_IMAGE}
          alt="ACHIEVERS minimalist study space"
          referrerPolicy="no-referrer"
          className="h-56 sm:h-64 w-full object-cover object-center opacity-55"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#050914]/95 via-[#070D1B]/80 to-[#070D1B]/35" />
        <div className="absolute inset-0 flex flex-col justify-between p-6 sm:p-8">
          <div className="flex items-start justify-between gap-4">
            <p className="text-xs font-medium text-blue-300 tracking-wide">
              {PLATFORM_CONFIG.productName} {PLATFORM_CONFIG.version} · {PLATFORM_CONFIG.tagline}
            </p>
            <button
              type="button"
              onClick={() => setCustomizeOpen((o) => !o)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-medium text-white hover:bg-white/20 transition-colors whitespace-nowrap shrink-0"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Customize
            </button>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
                Welcome back, {state.profile.name}
              </h2>
              <p className="mt-1.5 text-sm text-slate-300">
                {pendingTasks.length} pending task{pendingTasks.length === 1 ? '' : 's'}
                <span className="mx-2 text-slate-500">·</span>
                {dueFlashcards.length + unresolvedMistakes.length} revision item
                {dueFlashcards.length + unresolvedMistakes.length === 1 ? '' : 's'} due
                <span className="mx-2 text-slate-500">·</span>
                {state.profile.educationLevel}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('tutor')}
              className="inline-flex items-center gap-2 self-start sm:self-auto rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-500 transition-colors whitespace-nowrap shrink-0"
            >
              Open AI Tutor
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </section>

      {customizeOpen && (
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1221] p-4">
          <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-3">
            Toggle dashboard sections
          </p>
          <div className="flex flex-wrap gap-2">
            {(
              [
                ['dailyGoal', 'Daily Goal'],
                ['subjectProgress', 'Subject Progress'],
                ['timetable', 'Today’s Timetable'],
                ['revisionReminders', 'Revision & Recommendations'],
                ['upcomingExams', 'Upcoming Exams'],
                ['recentActivity', 'Recent Activity'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => toggleWidget(key)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${
                  widgets[key]
                    ? 'border-blue-600 bg-blue-600/10 text-blue-600 dark:text-blue-400'
                    : 'border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Full-width 4-column computed KPI row */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1221] p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Weekly Study Time</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-slate-900 dark:text-white tabular-nums">
            {(weeklyMinutes / 60).toFixed(1)} hrs
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {weeklyMinutes} mins in last 7 days
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1221] p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Total Learning Hours</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-slate-900 dark:text-white tabular-nums">
            {totalHours} hrs
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {state.focusSessions.length} logged session{state.focusSessions.length === 1 ? '' : 's'}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1221] p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Study Streak</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-slate-900 dark:text-white tabular-nums">
            {streak} day{streak === 1 ? '' : 's'}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Consecutive active days
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1221] p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Assessments Logged</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-slate-900 dark:text-white tabular-nums">
            {state.examAttempts.length}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {state.notes.length} notes · {state.flashcards.length} cards
          </p>
        </div>
      </section>

      {/* Quick-access shortcuts */}
      <section className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { label: 'AI Personal Tutor', sub: 'Ask or upload notes', icon: Bot, view: 'tutor' as ViewId },
          { label: 'Answer Evaluator', sub: 'Handwritten OCR check', icon: FileCheck2, view: 'evaluator' as ViewId },
          { label: 'Exam Centre', sub: 'Timed tests & mocks', icon: ClipboardCheck, view: 'exams' as ViewId },
          { label: 'Focus Room', sub: 'Pomodoro & stopwatch', icon: Timer, view: 'focus' as ViewId },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.view}
              type="button"
              onClick={() => onNavigate(item.view)}
              className="group flex items-center gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1221] px-4 py-3.5 text-left hover:border-blue-500/60 transition-colors"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-600/10 text-blue-600 dark:text-blue-400">
                <Icon className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                  {item.label}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                  {item.sub}
                </p>
              </div>
            </button>
          );
        })}
      </section>

      {/* Main 2-column dashboard workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          {widgets.dailyGoal && (
            <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1221] p-6">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                    Daily Learning Goal
                  </h3>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    {todayMinutes} / {state.profile.dailyGoalMinutes} minutes completed today
                  </p>
                </div>
                <span className="font-mono text-2xl font-semibold text-blue-600 dark:text-cyan-400 tabular-nums">
                  {goalPct}%
                </span>
              </div>
              <div className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-blue-600 via-indigo-500 to-cyan-400 transition-all duration-300"
                  style={{ width: `${goalPct}%` }}
                />
              </div>
              <div className="mt-4 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <span>
                  {Math.max(0, state.profile.dailyGoalMinutes - todayMinutes)} min remaining to hit target
                </span>
                <button
                  type="button"
                  onClick={() => onNavigate('focus')}
                  className="font-medium text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap"
                >
                  Start focus session
                </button>
              </div>
            </section>
          )}

          {widgets.subjectProgress && (
            <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1221] p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                  Subject-Wise Progress
                </h3>
                <button
                  type="button"
                  onClick={() => onNavigate('analytics')}
                  className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline"
                >
                  Full analytics
                </button>
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800/70">
                {subjectProgress.map((sp) => {
                  const barWidth = sp.avgPct !== null ? sp.avgPct : Math.min(100, sp.focusMins);
                  return (
                    <div key={sp.subject} className="py-3.5 first:pt-0 last:pb-0">
                      <div className="flex items-center justify-between gap-4 text-sm">
                        <span className="font-medium text-slate-900 dark:text-slate-100">
                          {sp.subject}
                        </span>
                        <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                          {sp.avgPct !== null ? `Avg ${sp.avgPct}%` : 'No exam yet'}
                          <span className="mx-1.5">·</span>
                          {sp.focusMins} min focused
                          <span className="mx-1.5">·</span>
                          {sp.notesCount} note{sp.notesCount === 1 ? '' : 's'}
                        </span>
                      </div>
                      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                        <div
                          className="h-full rounded-full bg-blue-600 dark:bg-blue-500"
                          style={{ width: `${barWidth}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Pending Tasks quick toggle */}
          <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1221] p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                Pending Tasks
              </h3>
              <button
                type="button"
                onClick={() => onNavigate('planner')}
                className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline"
              >
                Open planner
              </button>
            </div>
            {pendingTasks.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400 py-3">
                All tasks are complete. Add upcoming goals in the Study Planner.
              </p>
            ) : (
              <ul className="divide-y divide-slate-100 dark:divide-slate-800/70">
                {pendingTasks.slice(0, 5).map((task) => (
                  <li key={task.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                    <button
                      type="button"
                      onClick={() => onToggleTask(task.id)}
                      aria-label={`Mark ${task.title} complete`}
                      className="text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 shrink-0"
                    >
                      {task.completed ? (
                        <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                      ) : (
                        <Circle className="h-5 w-5" />
                      )}
                    </button>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                        {task.title}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {task.subject} · Due {task.dueDate} · Priority: {task.priority}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        {/* Right rail */}
        <div className="space-y-6">
          {widgets.upcomingExams && (
            <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1221] p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                  Upcoming Exams
                </h3>
                <button
                  type="button"
                  onClick={() => onNavigate('planner')}
                  className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline"
                >
                  Manage
                </button>
              </div>
              {state.upcomingExams.length === 0 ? (
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  No examinations scheduled yet.
                </p>
              ) : (
                <ul className="divide-y divide-slate-100 dark:divide-slate-800/70">
                  {state.upcomingExams.slice(0, 4).map((exam) => {
                    const days = computeDaysUntil(exam.date);
                    return (
                      <li key={exam.id} className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                            {exam.title}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {exam.subject} · {exam.date}
                          </p>
                        </div>
                        <span
                          className={`font-mono text-xs font-semibold tabular-nums whitespace-nowrap shrink-0 ${
                            days <= 3
                              ? 'text-rose-600 dark:text-rose-400'
                              : days <= 7
                              ? 'text-amber-600 dark:text-amber-400'
                              : 'text-blue-600 dark:text-cyan-400'
                          }`}
                        >
                          {days < 0 ? 'Past' : days === 0 ? 'Today' : `${days}d left`}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          )}

          {widgets.timetable && (
            <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1221] p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                  Today’s Timetable
                </h3>
                <span className="text-xs text-slate-500 dark:text-slate-400">{todayDay}</span>
              </div>
              {todaysSchedule.length === 0 ? (
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  No blocks planned for {todayDay}. Schedule one in Study Planner.
                </p>
              ) : (
                <ul className="space-y-3">
                  {todaysSchedule.map((slot) => (
                    <li key={slot.id} className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                          {slot.subject}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                          {slot.topic}
                        </p>
                      </div>
                      <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap shrink-0">
                        {slot.startTime}–{slot.endTime}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}

          {widgets.revisionReminders && (
            <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1221] p-6">
              <h3 className="text-base font-semibold text-slate-900 dark:text-white mb-4">
                Recommended Next
              </h3>
              {recommendedTopics.length === 0 ? (
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Great work — no urgent revisions detected right now.
                </p>
              ) : (
                <ul className="space-y-3">
                  {recommendedTopics.map((item, idx) => (
                    <li key={idx}>
                      <button
                        type="button"
                        onClick={() => onNavigate(item.view)}
                        className="group w-full text-left flex items-start justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-slate-900 dark:text-slate-100 group-hover:text-blue-600 dark:group-hover:text-blue-400 truncate">
                            {item.title}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {item.reason}
                          </p>
                        </div>
                        <ArrowRight className="h-4 w-4 text-slate-400 shrink-0 mt-0.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}

          {widgets.recentActivity && (
            <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1221] p-6">
              <h3 className="text-base font-semibold text-slate-900 dark:text-white mb-4">
                Recent Activity
              </h3>
              {state.activities.length === 0 ? (
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Your study actions will appear here automatically.
                </p>
              ) : (
                <ul className="divide-y divide-slate-100 dark:divide-slate-800/70">
                  {state.activities.slice(0, 5).map((act) => (
                    <li key={act.id} className="py-2.5 first:pt-0 last:pb-0">
                      <p className="text-xs font-medium text-slate-900 dark:text-slate-100">
                        {act.action}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 truncate">
                        {act.detail} · {act.timestamp.slice(0, 10)}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
