import { useState, useEffect, useMemo, useCallback } from 'react';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { OnboardingModal } from './components/common/OnboardingModal';
import { Sidebar } from './components/Shell/Sidebar';
import { TopBar, type NotificationItem } from './components/Shell/TopBar';
import { GlobalSearchModal } from './components/Shell/GlobalSearchModal';
import { DashboardView } from './components/views/DashboardView';
import { TutorView } from './components/views/TutorView';
import { EvaluatorView } from './components/views/EvaluatorView';
import { ExamCentreView } from './components/views/ExamCentreView';
import { RevisionEngineView } from './components/views/RevisionEngineView';
import { FocusRoomView } from './components/views/FocusRoomView';
import { PlannerView } from './components/views/PlannerView';
import { LibraryView } from './components/views/LibraryView';
import { AnalyticsView } from './components/views/AnalyticsView';
import { AchievementsView } from './components/views/AchievementsView';
import { ProfileSettingsView } from './components/views/ProfileSettingsView';
import { AboutView } from './components/views/AboutView';
import {
  computeDaysUntil,
  makeId,
  todayIsoDate,
  useAchieversStore,
} from './store/useAchieversStore';
import { PLATFORM_CONFIG } from './config/creator';
import type { PersistentTimerState, ViewId } from './types/achievers';

export default function App() {
  const store = useAchieversStore();
  const { state } = store;

  const [activeView, setActiveView] = useState<ViewId>('dashboard');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);

  // Persistent timer lifted to root so it keeps running seamlessly across view changes
  const [timer, setTimer] = useState<PersistentTimerState>({
    mode: 'pomodoro',
    phase: 'focus',
    isRunning: false,
    startedAtMs: null,
    accumulatedSeconds: 0,
    targetSeconds: 25 * 60,
    customFocusMinutes: 45,
    shortBreakMinutes: 5,
    longBreakMinutes: 15,
    subject: state.profile.preferredSubjects[0] ?? 'Mathematics',
    distractions: 0,
  });

  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    if (!timer.isRunning) return;
    const id = window.setInterval(() => setNowMs(Date.now()), 500);
    return () => window.clearInterval(id);
  }, [timer.isRunning]);

  const elapsedSeconds = useMemo(() => {
    const runningExtra =
      timer.isRunning && timer.startedAtMs
        ? Math.max(0, Math.floor((nowMs - timer.startedAtMs) / 1000))
        : 0;
    return timer.accumulatedSeconds + runningExtra;
  }, [timer.isRunning, timer.startedAtMs, timer.accumulatedSeconds, nowMs]);

  // Auto-stop countdown timer cleanly when target reached
  useEffect(() => {
    if (
      timer.isRunning &&
      timer.mode !== 'stopwatch' &&
      elapsedSeconds >= timer.targetSeconds
    ) {
      const completedMins = Math.max(1, Math.round(timer.targetSeconds / 60));
      if (timer.phase === 'focus') {
        store.addFocusSession({
          id: makeId('fs'),
          subject: timer.subject,
          mode: timer.mode,
          durationMinutes: completedMins,
          distractions: timer.distractions,
          notes: `Completed ${timer.mode} focus block`,
          completedAt: new Date().toISOString(),
        });
      }
      setTimer((prev) => ({
        ...prev,
        isRunning: false,
        startedAtMs: null,
        accumulatedSeconds: 0,
        distractions: 0,
      }));
    }
  }, [elapsedSeconds, timer, store]);

  const sidebarTimerLabel = useMemo(() => {
    const secs =
      timer.mode === 'stopwatch'
        ? elapsedSeconds
        : Math.max(0, timer.targetSeconds - elapsedSeconds);
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }, [timer.mode, timer.targetSeconds, elapsedSeconds]);

  const handleStartPauseTimer = useCallback(() => {
    const currentNow = Date.now();
    setNowMs(currentNow);
    setTimer((prev) => {
      if (prev.isRunning) {
        const extra = prev.startedAtMs
          ? Math.max(0, Math.floor((currentNow - prev.startedAtMs) / 1000))
          : 0;
        return {
          ...prev,
          isRunning: false,
          startedAtMs: null,
          accumulatedSeconds: prev.accumulatedSeconds + extra,
        };
      }
      return {
        ...prev,
        isRunning: true,
        startedAtMs: currentNow,
      };
    });
  }, []);

  const handleResetTimer = useCallback(() => {
    setTimer((prev) => ({
      ...prev,
      isRunning: false,
      startedAtMs: null,
      accumulatedSeconds: 0,
      distractions: 0,
    }));
  }, []);

  const handleLogFocusSession = useCallback(
    (notes: string) => {
      const mins = Math.max(1, Math.round(elapsedSeconds / 60));
      store.addFocusSession({
        id: makeId('fs'),
        subject: timer.subject,
        mode: timer.mode,
        durationMinutes: mins,
        distractions: timer.distractions,
        notes: notes.trim(),
        completedAt: new Date().toISOString(),
      });
      handleResetTimer();
    },
    [elapsedSeconds, timer.subject, timer.mode, timer.distractions, store, handleResetTimer]
  );

  // Global keyboard shortcut: Ctrl/Cmd + K for Search
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Compute real actionable notifications from workspace state
  const notifications = useMemo<NotificationItem[]>(() => {
    const today = todayIsoDate();
    const list: NotificationItem[] = [];

    if (state.profile.notificationsEnabled) {
      state.tasks
        .filter((t) => !t.completed && t.dueDate <= today)
        .forEach((t) => {
          const id = `notif_task_${t.id}`;
          if (!state.dismissedNotificationIds.includes(id)) {
            list.push({
              id,
              title: `Task due: ${t.title}`,
              detail: `${t.subject} · Priority: ${t.priority}`,
              targetView: 'planner',
            });
          }
        });
    }

    if (state.profile.examRemindersEnabled) {
      state.upcomingExams.forEach((exam) => {
        const days = computeDaysUntil(exam.date);
        const id = `notif_exam_${exam.id}`;
        if (days >= 0 && days <= 7 && !state.dismissedNotificationIds.includes(id)) {
          list.push({
            id,
            title: `Upcoming exam in ${days}d: ${exam.title}`,
            detail: `${exam.subject} · Scheduled ${exam.date}`,
            targetView: 'planner',
          });
        }
      });
    }

    if (state.profile.revisionRemindersEnabled) {
      const dueCards = state.flashcards.filter((f) => f.nextReviewDate <= today).length;
      if (dueCards > 0 && !state.dismissedNotificationIds.includes(`notif_fc_${today}`)) {
        list.push({
          id: `notif_fc_${today}`,
          title: `${dueCards} flashcard${dueCards === 1 ? '' : 's'} ready for review`,
          detail: 'Spaced repetition keeps retention high.',
          targetView: 'revision',
        });
      }
    }

    return list;
  }, [state]);

  return (
    <ErrorBoundary>
      <div className="flex min-h-screen bg-slate-50 dark:bg-[#050914] text-slate-900 dark:text-slate-100">
        <Sidebar
          activeView={activeView}
          onNavigate={setActiveView}
          collapsed={sidebarCollapsed}
          onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
          mobileOpen={mobileMenuOpen}
          onCloseMobile={() => setMobileMenuOpen(false)}
          timerRunning={timer.isRunning}
          timerLabel={sidebarTimerLabel}
        />

        <div className="flex min-w-0 flex-1 flex-col">
          <TopBar
            activeView={activeView}
            theme={state.theme}
            profile={state.profile}
            notifications={notifications}
            onToggleTheme={store.toggleTheme}
            onOpenMobileMenu={() => setMobileMenuOpen(true)}
            onOpenSearch={() => setSearchOpen(true)}
            onOpenGuide={() => setGuideOpen(true)}
            onNavigate={setActiveView}
            onDismissNotification={store.dismissNotification}
          />

          <main className="flex-1 p-4 sm:p-6 lg:p-8">
            {activeView === 'dashboard' && (
              <DashboardView
                state={state}
                onNavigate={setActiveView}
                onToggleTask={store.toggleTask}
                onUpdateWidgets={(dashboardWidgets) =>
                  store.updateProfile({ dashboardWidgets })
                }
              />
            )}

            {activeView === 'tutor' && (
              <TutorView
                threads={state.tutorThreads}
                preferredSubjects={state.profile.preferredSubjects}
                onSaveThread={store.saveTutorThread}
                onDeleteThread={store.deleteTutorThread}
                onSaveNote={store.saveNote}
              />
            )}

            {activeView === 'evaluator' && (
              <EvaluatorView
                evaluations={state.evaluations}
                preferredSubjects={state.profile.preferredSubjects}
                onAddEvaluation={store.addEvaluation}
                onUpdateTranscription={store.updateEvaluationTranscription}
              />
            )}

            {activeView === 'exams' && (
              <ExamCentreView
                exams={state.exams}
                attempts={state.examAttempts}
                preferredSubjects={state.profile.preferredSubjects}
                onAddExam={store.addExam}
                onRecordAttempt={store.recordExamAttempt}
                onAddMistake={store.addMistake}
              />
            )}

            {activeView === 'revision' && (
              <RevisionEngineView
                flashcards={state.flashcards}
                mistakes={state.mistakes}
                examAttempts={state.examAttempts}
                revisionsCompleted={state.revisionsCompleted}
                preferredSubjects={state.profile.preferredSubjects}
                onReviewFlashcard={store.reviewFlashcard}
                onAddMistake={store.addMistake}
                onUpdateMistake={store.updateMistake}
                onDeleteMistake={store.deleteMistake}
              />
            )}

            {activeView === 'focus' && (
              <FocusRoomView
                state={state}
                timer={timer}
                elapsedSeconds={elapsedSeconds}
                onUpdateTimer={(patch) => setTimer((prev) => ({ ...prev, ...patch }))}
                onStartPause={handleStartPauseTimer}
                onResetTimer={handleResetTimer}
                onLogSession={handleLogFocusSession}
                onLogDistraction={() =>
                  setTimer((prev) => ({ ...prev, distractions: prev.distractions + 1 }))
                }
              />
            )}

            {activeView === 'planner' && (
              <PlannerView
                tasks={state.tasks}
                timetable={state.timetable}
                upcomingExams={state.upcomingExams}
                preferredSubjects={state.profile.preferredSubjects}
                onSaveTask={store.saveTask}
                onToggleTask={store.toggleTask}
                onDeleteTask={store.deleteTask}
                onAddTimetableSlot={store.addTimetableSlot}
                onDeleteTimetableSlot={store.deleteTimetableSlot}
                onAddUpcomingExam={store.addUpcomingExam}
                onDeleteUpcomingExam={store.deleteUpcomingExam}
              />
            )}

            {activeView === 'library' && (
              <LibraryView
                notes={state.notes}
                documents={state.documents}
                flashcards={state.flashcards}
                preferredSubjects={state.profile.preferredSubjects}
                onSaveNote={store.saveNote}
                onDeleteNote={store.deleteNote}
                onAddDocument={store.addDocument}
                onDeleteDocument={store.deleteDocument}
                onSaveFlashcard={store.saveFlashcard}
                onDeleteFlashcard={store.deleteFlashcard}
              />
            )}

            {activeView === 'analytics' && <AnalyticsView state={state} />}

            {activeView === 'achievements' && <AchievementsView state={state} />}

            {activeView === 'profile' && (
              <ProfileSettingsView
                state={state}
                onUpdateProfile={store.updateProfile}
                onToggleTheme={store.toggleTheme}
                onExportData={store.exportData}
                onClearAllData={store.clearAllData}
                onRestoreStarterData={store.restoreStarterData}
                onOpenGuide={() => setGuideOpen(true)}
              />
            )}

            {activeView === 'about' && <AboutView />}
          </main>

          <footer className="border-t border-slate-200 dark:border-slate-800/80 px-6 py-3.5 text-center text-xs text-slate-500 dark:text-slate-500">
            {PLATFORM_CONFIG.footerCredit}
          </footer>
        </div>

        <GlobalSearchModal
          open={searchOpen}
          state={state}
          onClose={() => setSearchOpen(false)}
          onNavigate={setActiveView}
        />

        <OnboardingModal
          open={guideOpen}
          onClose={() => setGuideOpen(false)}
          onNavigate={setActiveView}
        />
      </div>
    </ErrorBoundary>
  );
}
