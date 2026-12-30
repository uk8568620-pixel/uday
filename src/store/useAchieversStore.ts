import { useState, useEffect, useCallback } from 'react';
import type {
  AppDataState,
  ActivityEntry,
  EvaluationRecord,
  ExamAttempt,
  ExamDefinition,
  Flashcard,
  FocusSession,
  MistakeEntry,
  PlannerTask,
  StudyDocument,
  StudyNote,
  TimetableSlot,
  TutorThread,
  UpcomingExam,
  UserProfile,
} from '../types/achievers';

const STORAGE_KEY = 'achievers_v3_state';

export function todayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function offsetIsoDate(daysOffset: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function makeId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

export function createStarterState(): AppDataState {
  const today = todayIsoDate();
  const yesterday = offsetIsoDate(-1);
  const twoDaysAgo = offsetIsoDate(-2);
  const fourDaysAgo = offsetIsoDate(-4);

  return {
    theme: 'dark',
    profile: {
      name: 'Scholar',
      email: '',
      educationLevel: 'Senior Secondary / Undergraduate',
      preferredSubjects: ['Mathematics', 'Physics', 'Chemistry', 'Computer Science'],
      dailyGoalMinutes: 180,
      learningStyle: 'Step-by-Step',
      avatarDataUrl: null,
      notificationsEnabled: true,
      examRemindersEnabled: true,
      revisionRemindersEnabled: true,
      dashboardWidgets: {
        dailyGoal: true,
        subjectProgress: true,
        timetable: true,
        revisionReminders: true,
        recentActivity: true,
        upcomingExams: true,
      },
    },
    notes: [
      {
        id: 'note_1',
        title: 'Integration by Parts & Reduction Rules',
        subject: 'Mathematics',
        chapter: 'Integral Calculus',
        content:
          'Rule: ∫ u dv = u·v − ∫ v du\n\nSelection priority (ILATE):\n- Inverse trigonometric\n- Logarithmic\n- Algebraic\n- Trigonometric\n- Exponential\n\nCommon pitfall: Forgetting to apply limits correctly when integrating definite integrals by parts.',
        tags: ['calculus', 'formula', 'high-yield'],
        bookmarked: true,
        revisionStatus: 'in-progress',
        updatedAt: new Date().toISOString(),
      },
      {
        id: 'note_2',
        title: 'Faraday & Lenz Laws of Induction',
        subject: 'Physics',
        chapter: 'Electromagnetic Induction',
        content:
          'Induced EMF: ε = −N (dΦ_B / dt)\n\nLenz’s Law explains the negative sign: the induced current always opposes the change in magnetic flux that produces it, preserving conservation of energy.\n\nChecklist for numericals:\n1. Identify whether flux changes via B, A, or θ.\n2. Track total turns N.\n3. Verify unit conversions (cm² to m²).',
        tags: ['electromagnetism', 'laws', 'numericals'],
        bookmarked: true,
        revisionStatus: 'mastered',
        updatedAt: new Date(Date.now() - 86400000).toISOString(),
      },
      {
        id: 'note_3',
        title: 'Chemical Equilibrium & Le Chatelier Shifts',
        subject: 'Chemistry',
        chapter: 'Equilibrium',
        content:
          'When a system at equilibrium experiences a change in concentration, temperature, or pressure, it shifts to counteract that disturbance.\n\nKey distinction:\n- Catalysts speed up both forward and reverse rates equally; they do not shift Kc.\n- Only temperature alters the equilibrium constant K.',
        tags: ['physical-chemistry', 'concepts'],
        bookmarked: false,
        revisionStatus: 'pending',
        updatedAt: new Date(Date.now() - 172800000).toISOString(),
      },
    ],
    documents: [],
    flashcards: [
      {
        id: 'fc_1',
        subject: 'Physics',
        chapter: 'Electromagnetic Induction',
        front: 'What physical principle does the negative sign in Faraday’s law represent?',
        back: 'Lenz’s Law — induced EMF opposes the change in magnetic flux causing it, conserving energy.',
        easeFactor: 2.5,
        intervalDays: 1,
        repetitions: 1,
        nextReviewDate: today,
      },
      {
        id: 'fc_2',
        subject: 'Mathematics',
        chapter: 'Integral Calculus',
        front: 'What does the ILATE acronym stand for when choosing u in integration by parts?',
        back: 'Inverse trig, Logarithmic, Algebraic, Trigonometric, Exponential.',
        easeFactor: 2.5,
        intervalDays: 1,
        repetitions: 1,
        nextReviewDate: today,
      },
      {
        id: 'fc_3',
        subject: 'Chemistry',
        chapter: 'Equilibrium',
        front: 'Which single external variable changes the value of the equilibrium constant Kc?',
        back: 'Temperature only. Pressure, volume, concentration, and catalysts do not change Kc.',
        easeFactor: 2.6,
        intervalDays: 3,
        repetitions: 2,
        nextReviewDate: offsetIsoDate(2),
      },
      {
        id: 'fc_4',
        subject: 'Computer Science',
        chapter: 'Algorithms',
        front: 'What is the worst-case time complexity of binary search on a sorted array of size n?',
        back: 'O(log n), because the search interval is halved at every comparison.',
        easeFactor: 2.5,
        intervalDays: 1,
        repetitions: 1,
        nextReviewDate: today,
      },
    ],
    exams: [
      {
        id: 'exam_math_calc',
        title: 'Calculus Foundations Check',
        subject: 'Mathematics',
        chapter: 'Integral Calculus',
        mode: 'Chapter',
        durationMinutes: 12,
        createdAt: twoDaysAgo,
        questions: [
          {
            id: 'q_m1',
            prompt: 'What is the integral of 1/x with respect to x (for x > 0)?',
            type: 'MCQ',
            options: ['−1/x² + C', 'ln|x| + C', 'x⁰ + C', 'e^x + C'],
            correctIndex: 1,
            modelAnswer: 'ln|x| + C',
            explanation: 'Since d/dx (ln x) = 1/x for x > 0, the antiderivative is ln|x| + C.',
            marks: 2,
          },
          {
            id: 'q_m2',
            prompt:
              'Assertion (A): The definite integral of an odd function over [−a, a] equals 0.\nReason (R): For an odd function, f(−x) = −f(x), so positive and negative areas cancel.',
            type: 'Assertion-Reason',
            options: [
              'Both A and R are true, and R is the correct explanation of A',
              'Both A and R are true, but R is not the correct explanation of A',
              'A is true, R is false',
              'A is false, R is true',
            ],
            correctIndex: 0,
            modelAnswer: 'Both A and R are true, and R is the correct explanation of A.',
            explanation: 'Splitting [−a, a] into [−a, 0] and [0, a] and substituting u = −x cancels both integrals exactly.',
            marks: 2,
          },
          {
            id: 'q_m3',
            prompt: 'Evaluate ∫₀² (3x²) dx.',
            type: 'Competency',
            options: ['4', '6', '8', '12'],
            correctIndex: 2,
            modelAnswer: '8',
            explanation: 'Antiderivative of 3x² is x³. Evaluating from 0 to 2 gives 2³ − 0³ = 8.',
            marks: 2,
          },
          {
            id: 'q_m4',
            prompt: 'State the Integration by Parts formula and briefly explain when to apply it.',
            type: 'Short Answer',
            options: [],
            correctIndex: -1,
            modelAnswer: '∫ u dv = uv − ∫ v du. Apply it when integrating a product of two functions where choosing u simplifies its derivative.',
            explanation: 'Derived directly from the product rule for differentiation.',
            marks: 4,
          },
        ],
      },
      {
        id: 'exam_phys_emi',
        title: 'Electromagnetism & Induction Quiz',
        subject: 'Physics',
        chapter: 'Electromagnetic Induction',
        mode: 'Subject',
        durationMinutes: 10,
        createdAt: yesterday,
        questions: [
          {
            id: 'q_p1',
            prompt: 'The SI unit of magnetic flux is:',
            type: 'MCQ',
            options: ['Tesla', 'Weber', 'Henry', 'Farad'],
            correctIndex: 1,
            modelAnswer: 'Weber (Wb)',
            explanation: 'Magnetic flux Φ = B·A has SI unit T·m², defined as the Weber (Wb).',
            marks: 2,
          },
          {
            id: 'q_p2',
            prompt: 'If the magnetic flux through a single coil changes from 0.2 Wb to 0.8 Wb in 0.3 s, what is the magnitude of induced EMF?',
            type: 'Competency',
            options: ['1.0 V', '2.0 V', '0.6 V', '3.0 V'],
            correctIndex: 1,
            modelAnswer: '2.0 V',
            explanation: '|ε| = ΔΦ / Δt = (0.8 − 0.2) / 0.3 = 0.6 / 0.3 = 2.0 V.',
            marks: 2,
          },
          {
            id: 'q_p3',
            prompt: 'Which law ensures that electromagnetic induction obeys conservation of energy?',
            type: 'MCQ',
            options: ['Coulomb’s Law', 'Lenz’s Law', 'Ohm’s Law', 'Snell’s Law'],
            correctIndex: 1,
            modelAnswer: 'Lenz’s Law',
            explanation: 'Work must be done against the opposing induced field, converting mechanical energy into electrical energy.',
            marks: 2,
          },
        ],
      },
      {
        id: 'exam_cs_algo',
        title: 'Core Algorithms Assessment',
        subject: 'Computer Science',
        chapter: 'Algorithms',
        mode: 'Chapter',
        durationMinutes: 10,
        createdAt: fourDaysAgo,
        questions: [
          {
            id: 'q_c1',
            prompt: 'Which data structure operates strictly in Last-In, First-Out (LIFO) order?',
            type: 'MCQ',
            options: ['Queue', 'Stack', 'Heap', 'Graph'],
            correctIndex: 1,
            modelAnswer: 'Stack',
            explanation: 'Elements pushed onto a stack are popped in reverse order (LIFO).',
            marks: 2,
          },
          {
            id: 'q_c2',
            prompt: 'Why is binary search faster than linear search on large sorted arrays?',
            type: 'Short Answer',
            options: [],
            correctIndex: -1,
            modelAnswer: 'Binary search discards half of the remaining search space on each comparison, achieving O(log n) time instead of O(n).',
            explanation: 'Divide-and-conquer cuts candidate indices exponentially.',
            marks: 4,
          },
        ],
      },
    ],
    examAttempts: [
      {
        id: 'att_1',
        examId: 'exam_phys_emi',
        examTitle: 'Electromagnetism & Induction Quiz',
        subject: 'Physics',
        chapter: 'Electromagnetic Induction',
        score: 4,
        maxScore: 6,
        correctCount: 2,
        totalQuestions: 3,
        durationSeconds: 310,
        completedAt: `${yesterday}T18:20:00.000Z`,
        answers: { q_p1: 1, q_p2: 0, q_p3: 1 },
      },
      {
        id: 'att_2',
        examId: 'exam_math_calc',
        examTitle: 'Calculus Foundations Check',
        subject: 'Mathematics',
        chapter: 'Integral Calculus',
        score: 6,
        maxScore: 6,
        correctCount: 3,
        totalQuestions: 3,
        durationSeconds: 420,
        completedAt: `${twoDaysAgo}T16:10:00.000Z`,
        answers: { q_m1: 1, q_m2: 0, q_m3: 2 },
      },
    ],
    mistakes: [
      {
        id: 'mis_1',
        subject: 'Physics',
        chapter: 'Electromagnetic Induction',
        topic: 'Faraday EMF Numerical',
        category: 'Calculation',
        description: 'Divided 0.6 Wb by 0.3 s incorrectly as 0.2 V instead of 2.0 V.',
        correction: 'Always verify decimal shifts: 0.6 / 0.3 = 6 / 3 = 2.0 V.',
        resolved: false,
        intervalDays: 1,
        nextReviewDate: today,
        createdAt: yesterday,
      },
      {
        id: 'mis_2',
        subject: 'Chemistry',
        chapter: 'Equilibrium',
        topic: 'Catalyst Effect on Kc',
        category: 'Conceptual',
        description: 'Assumed adding a catalyst increases the equilibrium constant Kc.',
        correction: 'Catalysts accelerate forward and reverse reactions identically; only temperature changes Kc.',
        resolved: false,
        intervalDays: 1,
        nextReviewDate: today,
        createdAt: twoDaysAgo,
      },
    ],
    focusSessions: [
      {
        id: 'fs_1',
        subject: 'Mathematics',
        mode: 'pomodoro',
        durationMinutes: 50,
        distractions: 1,
        notes: 'Completed definite integration worksheet',
        completedAt: `${today}T09:15:00.000Z`,
      },
      {
        id: 'fs_2',
        subject: 'Physics',
        mode: 'pomodoro',
        durationMinutes: 45,
        distractions: 0,
        notes: 'Revised Lenz law derivations',
        completedAt: `${yesterday}T17:30:00.000Z`,
      },
      {
        id: 'fs_3',
        subject: 'Chemistry',
        mode: 'custom',
        durationMinutes: 60,
        distractions: 2,
        notes: 'Equilibrium ICE tables practice',
        completedAt: `${twoDaysAgo}T15:00:00.000Z`,
      },
      {
        id: 'fs_4',
        subject: 'Computer Science',
        mode: 'stopwatch',
        durationMinutes: 40,
        distractions: 0,
        notes: 'Binary search & recursion trace',
        completedAt: `${fourDaysAgo}T19:00:00.000Z`,
      },
    ],
    tasks: [
      {
        id: 'task_1',
        title: 'Solve 10 definite integration problems',
        subject: 'Mathematics',
        dueDate: today,
        priority: 'high',
        recurring: 'none',
        completed: false,
        type: 'assignment',
      },
      {
        id: 'task_2',
        title: 'Review Faraday law numerical mistakes',
        subject: 'Physics',
        dueDate: today,
        priority: 'high',
        recurring: 'none',
        completed: false,
        type: 'revision',
      },
      {
        id: 'task_3',
        title: 'Summarize Le Chatelier pressure rules',
        subject: 'Chemistry',
        dueDate: offsetIsoDate(1),
        priority: 'medium',
        recurring: 'none',
        completed: false,
        type: 'task',
      },
      {
        id: 'task_4',
        title: 'Daily flashcard spaced-repetition review',
        subject: 'Computer Science',
        dueDate: today,
        priority: 'medium',
        recurring: 'daily',
        completed: true,
        type: 'revision',
      },
    ],
    timetable: [
      {
        id: 'tt_1',
        day: dayShortFromDate(new Date()),
        startTime: '08:30',
        endTime: '09:45',
        subject: 'Mathematics',
        topic: 'Integral Calculus Drills',
      },
      {
        id: 'tt_2',
        day: dayShortFromDate(new Date()),
        startTime: '11:00',
        endTime: '12:15',
        subject: 'Physics',
        topic: 'Electromagnetic Induction',
      },
      {
        id: 'tt_3',
        day: dayShortFromDate(new Date()),
        startTime: '16:00',
        endTime: '17:00',
        subject: 'Chemistry',
        topic: 'Chemical Equilibrium Revision',
      },
      {
        id: 'tt_4',
        day: 'Tue',
        startTime: '09:00',
        endTime: '10:30',
        subject: 'Computer Science',
        topic: 'Search & Sort Complexity',
      },
      {
        id: 'tt_5',
        day: 'Thu',
        startTime: '14:00',
        endTime: '15:30',
        subject: 'Physics',
        topic: 'Timed Problem Set',
      },
    ],
    upcomingExams: [
      {
        id: 'ue_1',
        title: 'Unit Test — Integral Calculus',
        subject: 'Mathematics',
        date: offsetIsoDate(6),
        syllabusNote: 'Indefinite, definite integrals, and integration by parts',
      },
      {
        id: 'ue_2',
        title: 'Midterm — Electromagnetism',
        subject: 'Physics',
        date: offsetIsoDate(14),
        syllabusNote: 'Magnetic flux, Faraday’s law, Lenz’s law, self-induction',
      },
    ],
    tutorThreads: [],
    evaluations: [],
    activities: [
      {
        id: 'act_1',
        action: 'Completed focus session',
        detail: '50 min · Mathematics',
        category: 'focus',
        timestamp: `${today}T09:15:00.000Z`,
      },
      {
        id: 'act_2',
        action: 'Finished assessment',
        detail: 'Electromagnetism & Induction Quiz (4/6)',
        category: 'exam',
        timestamp: `${yesterday}T18:20:00.000Z`,
      },
      {
        id: 'act_3',
        action: 'Updated study note',
        detail: 'Integration by Parts & Reduction Rules',
        category: 'library',
        timestamp: new Date().toISOString(),
      },
    ],
    revisionsCompleted: 4,
    dismissedNotificationIds: [],
  };
}

export function createEmptyState(theme: 'dark' | 'light'): AppDataState {
  return {
    theme,
    profile: {
      name: 'Student',
      email: '',
      educationLevel: 'Senior Secondary / Undergraduate',
      preferredSubjects: ['Mathematics', 'Physics', 'Chemistry', 'Computer Science'],
      dailyGoalMinutes: 180,
      learningStyle: 'Step-by-Step',
      avatarDataUrl: null,
      notificationsEnabled: true,
      examRemindersEnabled: true,
      revisionRemindersEnabled: true,
      dashboardWidgets: {
        dailyGoal: true,
        subjectProgress: true,
        timetable: true,
        revisionReminders: true,
        recentActivity: true,
        upcomingExams: true,
      },
    },
    notes: [],
    documents: [],
    flashcards: [],
    exams: [],
    examAttempts: [],
    mistakes: [],
    focusSessions: [],
    tasks: [],
    timetable: [],
    upcomingExams: [],
    tutorThreads: [],
    evaluations: [],
    activities: [],
    revisionsCompleted: 0,
    dismissedNotificationIds: [],
  };
}

export function dayShortFromDate(date: Date): TimetableSlot['day'] {
  const days: TimetableSlot['day'][] = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  return days[date.getDay()];
}

function loadState(): AppDataState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createStarterState();
    const parsed = JSON.parse(raw) as Partial<AppDataState>;
    const starter = createStarterState();
    return {
      ...starter,
      ...parsed,
      profile: {
        ...starter.profile,
        ...(parsed.profile ?? {}),
        dashboardWidgets: {
          ...starter.profile.dashboardWidgets,
          ...(parsed.profile?.dashboardWidgets ?? {}),
        },
      },
    };
  } catch {
    return createStarterState();
  }
}

export function useAchieversStore() {
  const [state, setState] = useState<AppDataState>(loadState);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Storage quota exceeded — ignore gracefully
    }
  }, [state]);

  useEffect(() => {
    const root = document.documentElement;
    if (state.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [state.theme]);

  const pushActivity = (
    activities: ActivityEntry[],
    action: string,
    detail: string,
    category: ActivityEntry['category']
  ): ActivityEntry[] => [
    {
      id: makeId('act'),
      action,
      detail,
      category,
      timestamp: new Date().toISOString(),
    },
    ...activities.slice(0, 39),
  ];

  const toggleTheme = useCallback(() => {
    setState((prev) => ({ ...prev, theme: prev.theme === 'dark' ? 'light' : 'dark' }));
  }, []);

  const updateProfile = useCallback((patch: Partial<UserProfile>) => {
    setState((prev) => ({ ...prev, profile: { ...prev.profile, ...patch } }));
  }, []);

  const saveNote = useCallback((note: StudyNote) => {
    setState((prev) => {
      const exists = prev.notes.some((n) => n.id === note.id);
      const notes = exists
        ? prev.notes.map((n) => (n.id === note.id ? note : n))
        : [note, ...prev.notes];
      return {
        ...prev,
        notes,
        activities: pushActivity(
          prev.activities,
          exists ? 'Updated study note' : 'Created study note',
          note.title,
          'library'
        ),
      };
    });
  }, []);

  const deleteNote = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      notes: prev.notes.filter((n) => n.id !== id),
    }));
  }, []);

  const addDocument = useCallback((doc: StudyDocument) => {
    setState((prev) => ({
      ...prev,
      documents: [doc, ...prev.documents],
      activities: pushActivity(prev.activities, 'Uploaded document', `${doc.name} · ${doc.subject}`, 'library'),
    }));
  }, []);

  const deleteDocument = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      documents: prev.documents.filter((d) => d.id !== id),
    }));
  }, []);

  const saveFlashcard = useCallback((card: Flashcard) => {
    setState((prev) => {
      const exists = prev.flashcards.some((c) => c.id === card.id);
      return {
        ...prev,
        flashcards: exists
          ? prev.flashcards.map((c) => (c.id === card.id ? card : c))
          : [card, ...prev.flashcards],
        activities: exists
          ? prev.activities
          : pushActivity(prev.activities, 'Added flashcard', `${card.subject} · ${card.chapter}`, 'library'),
      };
    });
  }, []);

  const deleteFlashcard = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      flashcards: prev.flashcards.filter((c) => c.id !== id),
    }));
  }, []);

  const reviewFlashcard = useCallback((id: string, quality: 'again' | 'hard' | 'good' | 'easy') => {
    setState((prev) => {
      const flashcards = prev.flashcards.map((c) => {
        if (c.id !== id) return c;
        let ease = c.easeFactor;
        let interval = c.intervalDays;
        let reps = c.repetitions;

        if (quality === 'again') {
          reps = 0;
          interval = 1;
          ease = Math.max(1.3, ease - 0.2);
        } else if (quality === 'hard') {
          reps += 1;
          interval = Math.max(1, Math.round(interval * 1.2));
          ease = Math.max(1.3, ease - 0.1);
        } else if (quality === 'good') {
          reps += 1;
          interval = reps === 1 ? 1 : reps === 2 ? 3 : Math.round(interval * ease);
        } else {
          reps += 1;
          interval = Math.max(4, Math.round(interval * ease * 1.3));
          ease = Math.min(3.0, ease + 0.15);
        }

        return {
          ...c,
          easeFactor: Number(ease.toFixed(2)),
          intervalDays: interval,
          repetitions: reps,
          nextReviewDate: offsetIsoDate(interval),
        };
      });
      return {
        ...prev,
        flashcards,
        revisionsCompleted: prev.revisionsCompleted + 1,
        activities: pushActivity(prev.activities, 'Completed flashcard review', `Marked as ${quality}`, 'revision'),
      };
    });
  }, []);

  const addExam = useCallback((exam: ExamDefinition) => {
    setState((prev) => ({
      ...prev,
      exams: [exam, ...prev.exams],
      activities: pushActivity(prev.activities, 'Created custom exam', `${exam.title} · ${exam.subject}`, 'exam'),
    }));
  }, []);

  const recordExamAttempt = useCallback((attempt: ExamAttempt) => {
    setState((prev) => ({
      ...prev,
      examAttempts: [attempt, ...prev.examAttempts],
      activities: pushActivity(
        prev.activities,
        'Completed examination',
        `${attempt.examTitle} (${attempt.score}/${attempt.maxScore})`,
        'exam'
      ),
    }));
  }, []);

  const addMistake = useCallback((entry: MistakeEntry) => {
    setState((prev) => ({
      ...prev,
      mistakes: [entry, ...prev.mistakes],
      activities: pushActivity(
        prev.activities,
        'Logged mistake',
        `${entry.category} · ${entry.topic}`,
        'revision'
      ),
    }));
  }, []);

  const updateMistake = useCallback((id: string, patch: Partial<MistakeEntry>) => {
    setState((prev) => ({
      ...prev,
      mistakes: prev.mistakes.map((m) => (m.id === id ? { ...m, ...patch } : m)),
      revisionsCompleted: patch.resolved ? prev.revisionsCompleted + 1 : prev.revisionsCompleted,
    }));
  }, []);

  const deleteMistake = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      mistakes: prev.mistakes.filter((m) => m.id !== id),
    }));
  }, []);

  const addFocusSession = useCallback((session: FocusSession) => {
    setState((prev) => ({
      ...prev,
      focusSessions: [session, ...prev.focusSessions],
      activities: pushActivity(
        prev.activities,
        'Completed focus session',
        `${session.durationMinutes} min · ${session.subject}`,
        'focus'
      ),
    }));
  }, []);

  const saveTask = useCallback((task: PlannerTask) => {
    setState((prev) => {
      const exists = prev.tasks.some((t) => t.id === task.id);
      return {
        ...prev,
        tasks: exists ? prev.tasks.map((t) => (t.id === task.id ? task : t)) : [task, ...prev.tasks],
        activities: exists
          ? prev.activities
          : pushActivity(prev.activities, 'Added study task', `${task.title} · ${task.subject}`, 'planner'),
      };
    });
  }, []);

  const toggleTask = useCallback((id: string) => {
    setState((prev) => {
      const target = prev.tasks.find((t) => t.id === id);
      const nextCompleted = target ? !target.completed : false;
      return {
        ...prev,
        tasks: prev.tasks.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t)),
        activities:
          target && nextCompleted
            ? pushActivity(prev.activities, 'Completed task', target.title, 'planner')
            : prev.activities,
      };
    });
  }, []);

  const deleteTask = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.filter((t) => t.id !== id),
    }));
  }, []);

  const addTimetableSlot = useCallback((slot: TimetableSlot) => {
    setState((prev) => ({
      ...prev,
      timetable: [...prev.timetable, slot].sort((a, b) => a.startTime.localeCompare(b.startTime)),
    }));
  }, []);

  const deleteTimetableSlot = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      timetable: prev.timetable.filter((s) => s.id !== id),
    }));
  }, []);

  const addUpcomingExam = useCallback((exam: UpcomingExam) => {
    setState((prev) => ({
      ...prev,
      upcomingExams: [...prev.upcomingExams, exam].sort((a, b) => a.date.localeCompare(b.date)),
      activities: pushActivity(prev.activities, 'Scheduled exam countdown', `${exam.title} (${exam.date})`, 'planner'),
    }));
  }, []);

  const deleteUpcomingExam = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      upcomingExams: prev.upcomingExams.filter((e) => e.id !== id),
    }));
  }, []);

  const saveTutorThread = useCallback((thread: TutorThread) => {
    setState((prev) => {
      const exists = prev.tutorThreads.some((t) => t.id === thread.id);
      const tutorThreads = exists
        ? prev.tutorThreads.map((t) => (t.id === thread.id ? thread : t))
        : [thread, ...prev.tutorThreads];
      return {
        ...prev,
        tutorThreads: tutorThreads.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
        activities: exists
          ? prev.activities
          : pushActivity(prev.activities, 'Started AI Tutor session', `${thread.subject} · ${thread.chapter}`, 'tutor'),
      };
    });
  }, []);

  const deleteTutorThread = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      tutorThreads: prev.tutorThreads.filter((t) => t.id !== id),
    }));
  }, []);

  const addEvaluation = useCallback((record: EvaluationRecord) => {
    setState((prev) => ({
      ...prev,
      evaluations: [record, ...prev.evaluations],
      activities: pushActivity(
        prev.activities,
        'Evaluated written answer',
        `${record.subject} · Est. ${record.report.estimatedMarks}/${record.maxMarks}`,
        'evaluator'
      ),
    }));
  }, []);

  const updateEvaluationTranscription = useCallback((id: string, transcription: string) => {
    setState((prev) => ({
      ...prev,
      evaluations: prev.evaluations.map((ev) =>
        ev.id === id ? { ...ev, report: { ...ev.report, transcription } } : ev
      ),
    }));
  }, []);

  const dismissNotification = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      dismissedNotificationIds: prev.dismissedNotificationIds.includes(id)
        ? prev.dismissedNotificationIds
        : [...prev.dismissedNotificationIds, id],
    }));
  }, []);

  const exportData = useCallback(() => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `achievers-export-${todayIsoDate()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }, [state]);

  const clearAllData = useCallback(() => {
    setState((prev) => createEmptyState(prev.theme));
  }, []);

  const restoreStarterData = useCallback(() => {
    setState((prev) => ({ ...createStarterState(), theme: prev.theme }));
  }, []);

  return {
    state,
    toggleTheme,
    updateProfile,
    saveNote,
    deleteNote,
    addDocument,
    deleteDocument,
    saveFlashcard,
    deleteFlashcard,
    reviewFlashcard,
    addExam,
    recordExamAttempt,
    addMistake,
    updateMistake,
    deleteMistake,
    addFocusSession,
    saveTask,
    toggleTask,
    deleteTask,
    addTimetableSlot,
    deleteTimetableSlot,
    addUpcomingExam,
    deleteUpcomingExam,
    saveTutorThread,
    deleteTutorThread,
    addEvaluation,
    updateEvaluationTranscription,
    dismissNotification,
    exportData,
    clearAllData,
    restoreStarterData,
  };
}

/**
 * Computes real study streak (consecutive days ending today or yesterday with focus or exam activity).
 */
export function computeStudyStreak(state: AppDataState): number {
  const activeDates = new Set<string>();
  for (const s of state.focusSessions) {
    activeDates.add(s.completedAt.slice(0, 10));
  }
  for (const a of state.examAttempts) {
    activeDates.add(a.completedAt.slice(0, 10));
  }
  if (activeDates.size === 0) return 0;

  let streak = 0;
  const cursor = new Date();
  const todayStr = todayIsoDate();
  if (!activeDates.has(todayStr)) {
    cursor.setDate(cursor.getDate() - 1);
  }

  while (true) {
    const y = cursor.getFullYear();
    const m = String(cursor.getMonth() + 1).padStart(2, '0');
    const d = String(cursor.getDate()).padStart(2, '0');
    const key = `${y}-${m}-${d}`;
    if (activeDates.has(key)) {
      streak += 1;
      cursor.setDate(cursor.getDate() - 1);
    } else {
      break;
    }
  }
  return streak;
}

export function computeTodayMinutes(state: AppDataState): number {
  const today = todayIsoDate();
  return state.focusSessions
    .filter((s) => s.completedAt.slice(0, 10) === today)
    .reduce((sum, s) => sum + s.durationMinutes, 0);
}

export function computeWeeklyMinutes(state: AppDataState): number {
  const cutoff = offsetIsoDate(-6);
  return state.focusSessions
    .filter((s) => s.completedAt.slice(0, 10) >= cutoff)
    .reduce((sum, s) => sum + s.durationMinutes, 0);
}

export function computeTotalHours(state: AppDataState): number {
  const mins = state.focusSessions.reduce((sum, s) => sum + s.durationMinutes, 0);
  return Number((mins / 60).toFixed(1));
}

export function computeDaysUntil(targetDate: string): number {
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const target = new Date(`${targetDate}T00:00:00`);
  return Math.ceil((target.getTime() - now.getTime()) / 86400000);
}
