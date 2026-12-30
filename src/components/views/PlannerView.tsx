import { useState, useMemo, type FormEvent } from 'react';
import {
  CheckCircle2,
  Circle,
  Plus,
  Trash2,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import {
  computeDaysUntil,
  makeId,
  todayIsoDate,
} from '../../store/useAchieversStore';
import type {
  PlannerTask,
  TimetableSlot,
  UpcomingExam,
} from '../../types/achievers';

const DAYS: TimetableSlot['day'][] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

interface PlannerViewProps {
  tasks: PlannerTask[];
  timetable: TimetableSlot[];
  upcomingExams: UpcomingExam[];
  preferredSubjects: string[];
  onSaveTask: (task: PlannerTask) => void;
  onToggleTask: (id: string) => void;
  onDeleteTask: (id: string) => void;
  onAddTimetableSlot: (slot: TimetableSlot) => void;
  onDeleteTimetableSlot: (id: string) => void;
  onAddUpcomingExam: (exam: UpcomingExam) => void;
  onDeleteUpcomingExam: (id: string) => void;
}

export function PlannerView({
  tasks,
  timetable,
  upcomingExams,
  preferredSubjects,
  onSaveTask,
  onToggleTask,
  onDeleteTask,
  onAddTimetableSlot,
  onDeleteTimetableSlot,
  onAddUpcomingExam,
  onDeleteUpcomingExam,
}: PlannerViewProps) {
  const [tab, setTab] = useState<'tasks' | 'timetable' | 'calendar' | 'exams'>('tasks');
  const [filterPriority, setFilterPriority] = useState<'all' | 'high' | 'medium' | 'low'>('all');

  const subjects = Array.from(
    new Set([...preferredSubjects, 'Mathematics', 'Physics', 'Chemistry', 'Computer Science'])
  );

  // Task form
  const [tTitle, setTTitle] = useState('');
  const [tSubject, setTSubject] = useState(subjects[0] ?? 'Mathematics');
  const [tDue, setTDue] = useState(todayIsoDate());
  const [tPriority, setTPriority] = useState<PlannerTask['priority']>('medium');
  const [tRecurring, setTRecurring] = useState<PlannerTask['recurring']>('none');
  const [tType, setTType] = useState<PlannerTask['type']>('task');

  // Timetable form
  const [sDay, setSDay] = useState<TimetableSlot['day']>('Mon');
  const [sStart, setSStart] = useState('09:00');
  const [sEnd, setSEnd] = useState('10:00');
  const [sSubject, setSSubject] = useState(subjects[0] ?? 'Mathematics');
  const [sTopic, setSTopic] = useState('');

  // Upcoming exam form
  const [eTitle, setETitle] = useState('');
  const [eSubject, setESubject] = useState(subjects[0] ?? 'Mathematics');
  const [eDate, setEDate] = useState(todayIsoDate());
  const [eNote, setENote] = useState('');

  // Monthly calendar cursor
  const [calMonth, setCalMonth] = useState(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });

  const filteredTasks = useMemo(() => {
    return tasks
      .filter((t) => filterPriority === 'all' || t.priority === filterPriority)
      .sort((a, b) => Number(a.completed) - Number(b.completed) || a.dueDate.localeCompare(b.dueDate));
  }, [tasks, filterPriority]);

  const calendarCells = useMemo(() => {
    const firstDay = new Date(calMonth.year, calMonth.month, 1);
    const daysInMonth = new Date(calMonth.year, calMonth.month + 1, 0).getDate();
    const startOffset = (firstDay.getDay() + 6) % 7; // Monday start
    const cells: Array<{ day: number | null; iso: string }> = [];
    for (let i = 0; i < startOffset; i++) cells.push({ day: null, iso: '' });
    for (let d = 1; d <= daysInMonth; d++) {
      const m = String(calMonth.month + 1).padStart(2, '0');
      const dayStr = String(d).padStart(2, '0');
      cells.push({ day: d, iso: `${calMonth.year}-${m}-${dayStr}` });
    }
    return cells;
  }, [calMonth]);

  const monthLabel = new Date(calMonth.year, calMonth.month, 1).toLocaleString(undefined, {
    month: 'long',
    year: 'numeric',
  });

  const handleTaskSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!tTitle.trim()) return;
    onSaveTask({
      id: makeId('task'),
      title: tTitle.trim(),
      subject: tSubject,
      dueDate: tDue,
      priority: tPriority,
      recurring: tRecurring,
      completed: false,
      type: tType,
    });
    setTTitle('');
  };

  const handleSlotSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!sTopic.trim()) return;
    onAddTimetableSlot({
      id: makeId('tt'),
      day: sDay,
      startTime: sStart,
      endTime: sEnd,
      subject: sSubject,
      topic: sTopic.trim(),
    });
    setSTopic('');
  };

  const handleExamSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!eTitle.trim()) return;
    onAddUpcomingExam({
      id: makeId('ue'),
      title: eTitle.trim(),
      subject: eSubject,
      date: eDate,
      syllabusNote: eNote.trim(),
    });
    setETitle('');
    setENote('');
  };

  return (
    <div className="max-w-[1400px] mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-1 rounded-xl bg-slate-100 dark:bg-[#0B1221] border border-slate-200 dark:border-slate-800 p-1">
          {(
            [
              ['tasks', 'Daily Tasks'],
              ['timetable', 'Weekly Timetable'],
              ['calendar', 'Monthly Calendar'],
              ['exams', 'Exam Countdowns'],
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

        {tab === 'tasks' && (
          <select
            value={filterPriority}
            onChange={(e) => setFilterPriority(e.target.value as typeof filterPriority)}
            className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1221] px-3 py-1.5 text-xs text-slate-800 dark:text-slate-200"
          >
            <option value="all">All Priorities</option>
            <option value="high">High Priority</option>
            <option value="medium">Medium Priority</option>
            <option value="low">Low Priority</option>
          </select>
        )}
      </div>

      {tab === 'tasks' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleTaskSubmit}
            className="lg:col-span-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1221] p-5 space-y-3 h-fit"
          >
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Add Study Task
            </h3>
            <input
              type="text"
              required
              value={tTitle}
              onChange={(e) => setTTitle(e.target.value)}
              placeholder="e.g. Complete Chapter 4 exercises"
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0F172A] px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
            />
            <select
              value={tSubject}
              onChange={(e) => setTSubject(e.target.value)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0F172A] px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
            >
              {subjects.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            <div className="grid grid-cols-2 gap-2.5">
              <input
                type="date"
                value={tDue}
                onChange={(e) => setTDue(e.target.value)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0F172A] px-2.5 py-2 text-xs text-slate-900 dark:text-slate-100"
              />
              <select
                value={tPriority}
                onChange={(e) => setTPriority(e.target.value as PlannerTask['priority'])}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0F172A] px-2.5 py-2 text-xs text-slate-900 dark:text-slate-100"
              >
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
              <select
                value={tType}
                onChange={(e) => setTType(e.target.value as PlannerTask['type'])}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0F172A] px-2.5 py-2 text-xs text-slate-900 dark:text-slate-100"
              >
                <option value="task">Task</option>
                <option value="assignment">Assignment</option>
                <option value="revision">Revision</option>
              </select>
              <select
                value={tRecurring}
                onChange={(e) => setTRecurring(e.target.value as PlannerTask['recurring'])}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0F172A] px-2.5 py-2 text-xs text-slate-900 dark:text-slate-100"
              >
                <option value="none">One-time</option>
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
              </select>
            </div>
            <button
              type="submit"
              className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500"
            >
              <Plus className="h-4 w-4" />
              Add Task
            </button>
          </form>

          <div className="lg:col-span-8 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1221] divide-y divide-slate-100 dark:divide-slate-800/70">
            {filteredTasks.length === 0 ? (
              <p className="p-8 text-center text-sm text-slate-500">
                No tasks yet. Add your first study goal or assignment.
              </p>
            ) : (
              filteredTasks.map((task) => (
                <div
                  key={task.id}
                  className="flex items-center gap-3 px-5 py-3.5 hover:bg-slate-50 dark:hover:bg-slate-800/40"
                >
                  <button
                    type="button"
                    onClick={() => onToggleTask(task.id)}
                    aria-label="Toggle task completion"
                    className="text-slate-400 hover:text-blue-600 shrink-0"
                  >
                    {task.completed ? (
                      <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                    ) : (
                      <Circle className="h-5 w-5" />
                    )}
                  </button>
                  <div className="min-w-0 flex-1">
                    <p
                      className={`text-sm font-medium truncate ${
                        task.completed
                          ? 'line-through text-slate-400'
                          : 'text-slate-900 dark:text-slate-100'
                      }`}
                    >
                      {task.title}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {task.subject} · {task.type} · Due {task.dueDate} · Priority: {task.priority}
                      {task.recurring !== 'none' ? ` · Repeats ${task.recurring}` : ''}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteTask(task.id)}
                    aria-label="Delete task"
                    className="p-1.5 text-slate-400 hover:text-rose-500 shrink-0"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {tab === 'timetable' && (
        <div className="space-y-6">
          <form
            onSubmit={handleSlotSubmit}
            className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1221] p-5 grid grid-cols-1 sm:grid-cols-6 gap-3 items-end"
          >
            <div>
              <label className="block text-[11px] text-slate-500 mb-1">Day</label>
              <select
                value={sDay}
                onChange={(e) => setSDay(e.target.value as TimetableSlot['day'])}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0F172A] px-2.5 py-2 text-xs text-slate-900 dark:text-slate-100"
              >
                {DAYS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] text-slate-500 mb-1">Start</label>
              <input
                type="time"
                value={sStart}
                onChange={(e) => setSStart(e.target.value)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0F172A] px-2.5 py-2 text-xs text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-[11px] text-slate-500 mb-1">End</label>
              <input
                type="time"
                value={sEnd}
                onChange={(e) => setSEnd(e.target.value)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0F172A] px-2.5 py-2 text-xs text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-[11px] text-slate-500 mb-1">Subject</label>
              <select
                value={sSubject}
                onChange={(e) => setSSubject(e.target.value)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0F172A] px-2.5 py-2 text-xs text-slate-900 dark:text-slate-100"
              >
                {subjects.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] text-slate-500 mb-1">Topic</label>
              <input
                type="text"
                required
                value={sTopic}
                onChange={(e) => setSTopic(e.target.value)}
                placeholder="Study focus"
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0F172A] px-2.5 py-2 text-xs text-slate-900 dark:text-slate-100"
              />
            </div>
            <button
              type="submit"
              className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500"
            >
              Add Block
            </button>
          </form>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7 gap-3">
            {DAYS.map((day) => {
              const slots = timetable.filter((s) => s.day === day);
              return (
                <div
                  key={day}
                  className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1221] p-4 min-h-[180px]"
                >
                  <p className="text-xs font-semibold text-slate-900 dark:text-white border-b border-slate-100 dark:border-slate-800 pb-2 mb-3">
                    {day}
                  </p>
                  {slots.length === 0 ? (
                    <p className="text-[11px] text-slate-400">Open day</p>
                  ) : (
                    <div className="space-y-2.5">
                      {slots.map((slot) => (
                        <div
                          key={slot.id}
                          className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0F172A] p-2.5"
                        >
                          <div className="flex items-start justify-between gap-1">
                            <p className="font-mono text-[10px] text-blue-600 dark:text-cyan-400 tabular-nums">
                              {slot.startTime}–{slot.endTime}
                            </p>
                            <button
                              type="button"
                              onClick={() => onDeleteTimetableSlot(slot.id)}
                              aria-label="Delete slot"
                              className="text-slate-400 hover:text-rose-500"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          </div>
                          <p className="mt-1 text-xs font-medium text-slate-900 dark:text-slate-100 truncate">
                            {slot.subject}
                          </p>
                          <p className="text-[11px] text-slate-500 truncate">{slot.topic}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {tab === 'calendar' && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1221] p-6">
          <div className="flex items-center justify-between mb-5">
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              {monthLabel}
            </h3>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() =>
                  setCalMonth((prev) =>
                    prev.month === 0
                      ? { year: prev.year - 1, month: 11 }
                      : { year: prev.year, month: prev.month - 1 }
                  )
                }
                aria-label="Previous month"
                className="rounded-lg p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() =>
                  setCalMonth((prev) =>
                    prev.month === 11
                      ? { year: prev.year + 1, month: 0 }
                      : { year: prev.year, month: prev.month + 1 }
                  )
                }
                aria-label="Next month"
                className="rounded-lg p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-2 text-center text-[11px] font-medium text-slate-500 mb-2">
            {DAYS.map((d) => (
              <div key={d}>{d}</div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-2">
            {calendarCells.map((cell, i) => {
              if (!cell.day) {
                return <div key={i} className="h-20 rounded-xl" />;
              }
              const dayTasks = tasks.filter((t) => t.dueDate === cell.iso);
              const dayExams = upcomingExams.filter((e) => e.date === cell.iso);
              const isToday = cell.iso === todayIsoDate();
              return (
                <div
                  key={cell.iso}
                  className={`h-24 rounded-xl border p-2 overflow-hidden ${
                    isToday
                      ? 'border-blue-600 bg-blue-600/5'
                      : 'border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-[#0F172A]/60'
                  }`}
                >
                  <p className="font-mono text-[11px] font-semibold text-slate-700 dark:text-slate-300 tabular-nums">
                    {cell.day}
                  </p>
                  <div className="mt-1 space-y-0.5 text-[10px] leading-tight">
                    {dayExams.map((e) => (
                      <p key={e.id} className="truncate font-semibold text-rose-600 dark:text-rose-400">
                        Exam: {e.title}
                      </p>
                    ))}
                    {dayTasks.slice(0, 2).map((t) => (
                      <p key={t.id} className="truncate text-blue-700 dark:text-blue-300">
                        {t.title}
                      </p>
                    ))}
                    {dayTasks.length > 2 && (
                      <p className="text-slate-500">+{dayTasks.length - 2} more</p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {tab === 'exams' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleExamSubmit}
            className="lg:col-span-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1221] p-5 space-y-3 h-fit"
          >
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Add Exam Countdown
            </h3>
            <input
              type="text"
              required
              value={eTitle}
              onChange={(e) => setETitle(e.target.value)}
              placeholder="e.g. Chemistry Board Mock"
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0F172A] px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
            />
            <select
              value={eSubject}
              onChange={(e) => setESubject(e.target.value)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0F172A] px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
            >
              {subjects.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            <input
              type="date"
              required
              value={eDate}
              onChange={(e) => setEDate(e.target.value)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0F172A] px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
            />
            <textarea
              rows={2}
              value={eNote}
              onChange={(e) => setENote(e.target.value)}
              placeholder="Syllabus scope notes"
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0F172A] px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
            />
            <button
              type="submit"
              className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500"
            >
              <Plus className="h-4 w-4" />
              Save Countdown
            </button>
          </form>

          <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4 h-fit">
            {upcomingExams.length === 0 ? (
              <div className="sm:col-span-2 rounded-2xl border border-dashed border-slate-300 dark:border-slate-800 p-8 text-center text-sm text-slate-500">
                No exam countdowns scheduled yet.
              </div>
            ) : (
              upcomingExams.map((exam) => {
                const days = computeDaysUntil(exam.date);
                return (
                  <div
                    key={exam.id}
                    className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1221] p-5 flex flex-col justify-between gap-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {exam.subject} · {exam.date}
                        </p>
                        <h4 className="mt-1 text-base font-semibold text-slate-900 dark:text-white">
                          {exam.title}
                        </h4>
                      </div>
                      <button
                        type="button"
                        onClick={() => onDeleteUpcomingExam(exam.id)}
                        aria-label="Delete exam countdown"
                        className="p-1 text-slate-400 hover:text-rose-500"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                    {exam.syllabusNote && (
                      <p className="text-xs text-slate-600 dark:text-slate-400">
                        {exam.syllabusNote}
                      </p>
                    )}
                    <p className="font-mono text-2xl font-semibold text-blue-600 dark:text-cyan-400 tabular-nums">
                      {days < 0 ? 'Completed' : days === 0 ? 'Today' : `${days} days remaining`}
                    </p>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
