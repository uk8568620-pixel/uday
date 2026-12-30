import { useMemo } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  BarChart,
  Bar,
  LineChart,
  Line,
} from 'recharts';
import { offsetIsoDate, computeTotalHours, computeStudyStreak } from '../../store/useAchieversStore';
import { MISTAKE_CATEGORIES, type AppDataState } from '../../types/achievers';

interface AnalyticsViewProps {
  state: AppDataState;
}

export function AnalyticsView({ state }: AnalyticsViewProps) {
  const isDark = state.theme === 'dark';
  const gridStroke = isDark ? '#1E293B' : '#E2E8F0';
  const axisTick = isDark ? '#94A3B8' : '#64748B';
  const tooltipStyle = {
    backgroundColor: isDark ? '#0B1221' : '#FFFFFF',
    borderColor: isDark ? '#1E293B' : '#CBD5E1',
    borderRadius: '10px',
    fontSize: '12px',
    color: isDark ? '#F1F5F9' : '#0F172A',
  };

  // Last 7 days focus minutes computed from actual records
  const dailyTrend = useMemo(() => {
    const out: Array<{ label: string; minutes: number }> = [];
    for (let i = -6; i <= 0; i++) {
      const iso = offsetIsoDate(i);
      const mins = state.focusSessions
        .filter((s) => s.completedAt.slice(0, 10) === iso)
        .reduce((sum, s) => sum + s.durationMinutes, 0);
      out.push({ label: iso.slice(5), minutes: mins });
    }
    return out;
  }, [state.focusSessions]);

  // Subject-wise study minutes & average exam score
  const subjectData = useMemo(() => {
    const allSubjects = new Set<string>(state.profile.preferredSubjects);
    state.focusSessions.forEach((s) => allSubjects.add(s.subject));
    state.examAttempts.forEach((a) => allSubjects.add(a.subject));

    return Array.from(allSubjects).map((subject) => {
      const minutes = state.focusSessions
        .filter((s) => s.subject === subject)
        .reduce((sum, s) => sum + s.durationMinutes, 0);
      const attempts = state.examAttempts.filter((a) => a.subject === subject);
      const avgAccuracy = attempts.length
        ? Math.round(
            (attempts.reduce((s, a) => s + a.score / Math.max(1, a.maxScore), 0) /
              attempts.length) *
              100
          )
        : 0;
      return { subject, minutes, avgAccuracy };
    });
  }, [state]);

  // Test score history
  const scoreHistory = useMemo(() => {
    return [...state.examAttempts]
      .sort((a, b) => a.completedAt.localeCompare(b.completedAt))
      .map((a) => ({
        date: a.completedAt.slice(5, 10),
        title: a.examTitle,
        pct: Math.round((a.score / Math.max(1, a.maxScore)) * 100),
      }));
  }, [state.examAttempts]);

  // Mistake categories frequency
  const mistakeBreakdown = useMemo(() => {
    return MISTAKE_CATEGORIES.map((category) => ({
      category,
      count: state.mistakes.filter((m) => m.category === category).length,
    })).filter((item) => item.count > 0);
  }, [state.mistakes]);

  const totalHours = computeTotalHours(state);
  const streak = computeStudyStreak(state);
  const completedTasks = state.tasks.filter((t) => t.completed).length;
  const taskRate = state.tasks.length
    ? Math.round((completedTasks / state.tasks.length) * 100)
    : 0;

  return (
    <div className="max-w-[1400px] mx-auto space-y-6">
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1221] p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">Logged Study Hours</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-slate-900 dark:text-white tabular-nums">
            {totalHours} hrs
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1221] p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">Task Completion Rate</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-slate-900 dark:text-white tabular-nums">
            {taskRate}%
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1221] p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">Current Streak</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-slate-900 dark:text-white tabular-nums">
            {streak} day{streak === 1 ? '' : 's'}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1221] p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">Revisions Completed</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-slate-900 dark:text-white tabular-nums">
            {state.revisionsCompleted}
          </p>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1221] p-6">
          <h3 className="text-base font-semibold text-slate-900 dark:text-white mb-1">
            Daily Study Trend (Last 7 Days)
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-5">
            Focus minutes recorded directly from your Focus Room sessions.
          </p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={dailyTrend}>
                <CartesianGrid stroke={gridStroke} strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="label" tick={{ fill: axisTick, fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: axisTick, fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Area
                  type="monotone"
                  dataKey="minutes"
                  name="Minutes"
                  stroke="#3B82F6"
                  strokeWidth={2}
                  fill="#3B82F6"
                  fillOpacity={0.18}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1221] p-6">
          <h3 className="text-base font-semibold text-slate-900 dark:text-white mb-1">
            Subject-Wise Focus Time
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-5">
            Total minutes allocated per subject.
          </p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={subjectData}>
                <CartesianGrid stroke={gridStroke} strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="subject" tick={{ fill: axisTick, fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: axisTick, fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="minutes" name="Minutes" fill="#6366F1" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1221] p-6">
          <h3 className="text-base font-semibold text-slate-900 dark:text-white mb-1">
            Exam Score History
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-5">
            Objective accuracy percentage across completed exams.
          </p>
          {scoreHistory.length === 0 ? (
            <div className="h-64 flex items-center justify-center text-sm text-slate-500">
              Complete an assessment to visualize your score progression.
            </div>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={scoreHistory}>
                  <CartesianGrid stroke={gridStroke} strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="date" tick={{ fill: axisTick, fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis domain={[0, 100]} tick={{ fill: axisTick, fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Line
                    type="monotone"
                    dataKey="pct"
                    name="Accuracy %"
                    stroke="#06B6D4"
                    strokeWidth={2.5}
                    dot={{ r: 4, fill: '#06B6D4' }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1221] p-6">
          <h3 className="text-base font-semibold text-slate-900 dark:text-white mb-1">
            Mistake Frequency by Category
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-5">
            Pattern distribution from your Revision Engine mistake log.
          </p>
          {mistakeBreakdown.length === 0 ? (
            <div className="h-64 flex items-center justify-center text-sm text-slate-500">
              Log mistakes in the Revision Engine to detect recurring patterns.
            </div>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={mistakeBreakdown} layout="vertical">
                  <CartesianGrid stroke={gridStroke} strokeDasharray="3 3" horizontal={false} />
                  <XAxis type="number" allowDecimals={false} tick={{ fill: axisTick, fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis type="category" dataKey="category" width={115} tick={{ fill: axisTick, fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar dataKey="count" name="Entries" fill="#3B82F6" radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      <p className="text-xs text-slate-500 dark:text-slate-400">
        All analytics above are calculated dynamically from records currently stored in your workspace. You can clear starter sample data anytime in Profile & Settings.
      </p>
    </div>
  );
}
