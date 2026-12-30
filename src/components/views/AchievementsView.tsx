import { Award, CheckCircle2, Lock } from 'lucide-react';
import { computeStudyStreak, computeTodayMinutes, computeTotalHours } from '../../store/useAchieversStore';
import type { AppDataState } from '../../types/achievers';

interface AchievementsViewProps {
  state: AppDataState;
}

export function AchievementsView({ state }: AchievementsViewProps) {
  const totalMins = state.focusSessions.reduce((s, f) => s + f.durationMinutes, 0);
  const totalHours = computeTotalHours(state);
  const todayMins = computeTodayMinutes(state);
  const streak = computeStudyStreak(state);
  const completedTasks = state.tasks.filter((t) => t.completed).length;

  // Transparent XP calculation strictly derived from logged study actions
  const xp =
    totalMins +
    completedTasks * 25 +
    state.examAttempts.length * 60 +
    state.notes.length * 20 +
    state.revisionsCompleted * 15 +
    state.evaluations.length * 50;

  const level = Math.floor(xp / 250) + 1;
  const levelProgressPct = Math.round(((xp % 250) / 250) * 100);

  const badges = [
    {
      title: 'First Focus Block',
      requirement: 'Log at least 1 focus session',
      unlocked: state.focusSessions.length >= 1,
      progress: `${Math.min(1, state.focusSessions.length)}/1`,
    },
    {
      title: 'Consistent Learner',
      requirement: 'Maintain a 3-day study streak',
      unlocked: streak >= 3,
      progress: `${Math.min(3, streak)}/3 days`,
    },
    {
      title: 'Deep Work Scholar',
      requirement: 'Accumulate 5 total study hours',
      unlocked: totalHours >= 5,
      progress: `${Math.min(5, totalHours)}/5 hrs`,
    },
    {
      title: 'Active Recall Builder',
      requirement: 'Save 3 study notes in Library',
      unlocked: state.notes.length >= 3,
      progress: `${Math.min(3, state.notes.length)}/3 notes`,
    },
    {
      title: 'Exam Readiness',
      requirement: 'Complete 2 timed assessments',
      unlocked: state.examAttempts.length >= 2,
      progress: `${Math.min(2, state.examAttempts.length)}/2 exams`,
    },
    {
      title: 'Daily Goal Achiever',
      requirement: `Hit your daily target (${state.profile.dailyGoalMinutes} min)`,
      unlocked: todayMins >= state.profile.dailyGoalMinutes,
      progress: `${todayMins}/${state.profile.dailyGoalMinutes} min`,
    },
  ];

  const unlockedCount = badges.filter((b) => b.unlocked).length;

  return (
    <div className="max-w-[1400px] mx-auto space-y-6">
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1221] p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-blue-600/15 text-blue-600 dark:text-cyan-400">
            <Award className="h-7 w-7" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Level {level} · {xp} Learning Points
            </p>
            <h2 className="mt-0.5 text-2xl font-bold text-slate-900 dark:text-white">
              Study Milestones & Progress
            </h2>
          </div>
        </div>
        <div className="w-full sm:w-64">
          <div className="flex justify-between text-xs text-slate-500 dark:text-slate-400 mb-1.5 tabular-nums">
            <span>Progress to Level {level + 1}</span>
            <span>{levelProgressPct}%</span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <div
              className="h-full rounded-full bg-gradient-to-r from-blue-600 to-cyan-400"
              style={{ width: `${levelProgressPct}%` }}
            />
          </div>
        </div>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {badges.map((badge) => (
          <div
            key={badge.title}
            className={`rounded-2xl border p-5 space-y-3 ${
              badge.unlocked
                ? 'border-blue-500/40 bg-white dark:bg-[#0B1221]'
                : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#070D1B] opacity-80'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              {badge.unlocked ? (
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                  <CheckCircle2 className="h-4 w-4" />
                  Unlocked
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
                  <Lock className="h-3.5 w-3.5" />
                  In Progress
                </span>
              )}
              <span className="font-mono text-xs text-slate-500 tabular-nums">
                {badge.progress}
              </span>
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                {badge.title}
              </h3>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                {badge.requirement}
              </p>
            </div>
          </div>
        ))}
      </section>

      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1221] p-6">
        <h3 className="text-base font-semibold text-slate-900 dark:text-white mb-3">
          Personal Summary
        </h3>
        <p className="text-sm text-slate-600 dark:text-slate-400 tabular-nums">
          You have unlocked {unlockedCount} of {badges.length} healthy study milestones, logged{' '}
          {totalHours} hours across {state.focusSessions.length} sessions, completed{' '}
          {completedTasks} tasks, and maintained a {streak}-day streak.
        </p>
      </section>
    </div>
  );
}
