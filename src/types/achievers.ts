export type ViewId =
  | 'dashboard'
  | 'tutor'
  | 'evaluator'
  | 'exams'
  | 'revision'
  | 'focus'
  | 'planner'
  | 'library'
  | 'analytics'
  | 'achievements'
  | 'profile'
  | 'about';

export type TeachingLevel = 'Beginner' | 'Intermediate' | 'Advanced';

export type MistakeCategory =
  | 'Conceptual'
  | 'Calculation'
  | 'Memory'
  | 'Keyword'
  | 'Presentation'
  | 'Incomplete Answer'
  | 'Careless';

export const MISTAKE_CATEGORIES: MistakeCategory[] = [
  'Conceptual',
  'Calculation',
  'Memory',
  'Keyword',
  'Presentation',
  'Incomplete Answer',
  'Careless',
];

export type QuestionType =
  | 'MCQ'
  | 'Assertion-Reason'
  | 'Competency'
  | 'Short Answer'
  | 'Long Answer';

export interface UserProfile {
  name: string;
  email: string;
  educationLevel: string;
  preferredSubjects: string[];
  dailyGoalMinutes: number;
  learningStyle: 'Visual & Structured' | 'Step-by-Step' | 'Practice-First' | 'Concise Summary';
  avatarDataUrl: string | null;
  notificationsEnabled: boolean;
  examRemindersEnabled: boolean;
  revisionRemindersEnabled: boolean;
  dashboardWidgets: {
    dailyGoal: boolean;
    subjectProgress: boolean;
    timetable: boolean;
    revisionReminders: boolean;
    recentActivity: boolean;
    upcomingExams: boolean;
  };
}

export interface StudyNote {
  id: string;
  title: string;
  subject: string;
  chapter: string;
  content: string;
  tags: string[];
  bookmarked: boolean;
  revisionStatus: 'pending' | 'in-progress' | 'mastered';
  updatedAt: string;
}

export interface StudyDocument {
  id: string;
  name: string;
  subject: string;
  chapter: string;
  mimeType: string;
  sizeBytes: number;
  uploadedAt: string;
  dataUrl?: string;
}

export interface Flashcard {
  id: string;
  subject: string;
  chapter: string;
  front: string;
  back: string;
  easeFactor: number;
  intervalDays: number;
  repetitions: number;
  nextReviewDate: string; // YYYY-MM-DD
}

export interface ExamQuestion {
  id: string;
  prompt: string;
  type: QuestionType;
  options: string[];
  correctIndex: number; // -1 for descriptive questions
  modelAnswer: string;
  explanation: string;
  marks: number;
}

export interface ExamDefinition {
  id: string;
  title: string;
  subject: string;
  chapter: string;
  mode: 'Subject' | 'Chapter' | 'Mock' | 'Custom';
  durationMinutes: number;
  questions: ExamQuestion[];
  createdAt: string;
}

export interface ExamAttempt {
  id: string;
  examId: string;
  examTitle: string;
  subject: string;
  chapter: string;
  score: number;
  maxScore: number;
  correctCount: number;
  totalQuestions: number;
  durationSeconds: number;
  completedAt: string;
  answers: Record<string, string | number>;
}

export interface MistakeEntry {
  id: string;
  subject: string;
  chapter: string;
  topic: string;
  category: MistakeCategory;
  description: string;
  correction: string;
  resolved: boolean;
  intervalDays: number;
  nextReviewDate: string; // YYYY-MM-DD
  createdAt: string;
}

export interface FocusSession {
  id: string;
  subject: string;
  mode: 'pomodoro' | 'stopwatch' | 'custom';
  durationMinutes: number;
  distractions: number;
  notes: string;
  completedAt: string; // ISO string
}

export interface PlannerTask {
  id: string;
  title: string;
  subject: string;
  dueDate: string; // YYYY-MM-DD
  priority: 'high' | 'medium' | 'low';
  recurring: 'none' | 'daily' | 'weekly';
  completed: boolean;
  type: 'task' | 'assignment' | 'revision';
}

export interface TimetableSlot {
  id: string;
  day: 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat' | 'Sun';
  startTime: string;
  endTime: string;
  subject: string;
  topic: string;
}

export interface UpcomingExam {
  id: string;
  title: string;
  subject: string;
  date: string; // YYYY-MM-DD
  syllabusNote: string;
}

export interface TutorMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  attachmentName?: string;
  timestamp: string;
}

export interface TutorThread {
  id: string;
  title: string;
  subject: string;
  chapter: string;
  level: TeachingLevel;
  messages: TutorMessage[];
  updatedAt: string;
}

export interface EvaluationQuestionFeedback {
  label: string;
  estimatedMarks: number;
  maxMarks: number;
  feedback: string;
}

export interface EvaluationReport {
  identifiedQuestion: string;
  transcription: string;
  transcriptionConfidence: 'High' | 'Medium' | 'Low';
  unclearSegments: string[];
  estimatedMarks: number;
  maxMarks: number;
  markingSchemeStatus: string;
  conceptualAccuracy: string;
  markingSchemeComparison: string;
  missingKeywords: string[];
  missingPoints: string[];
  incorrectStatements: string[];
  incompleteExplanations: string[];
  modelAnswer: string;
  improvementRecommendations: string[];
  overallSummary: string;
  questionWiseFeedback: EvaluationQuestionFeedback[];
}

export interface EvaluationRecord {
  id: string;
  subject: string;
  maxMarks: number;
  hasOfficialScheme: boolean;
  createdAt: string;
  report: EvaluationReport;
}

export interface ActivityEntry {
  id: string;
  action: string;
  detail: string;
  category: 'tutor' | 'evaluator' | 'exam' | 'revision' | 'focus' | 'planner' | 'library';
  timestamp: string;
}

export interface AppDataState {
  theme: 'dark' | 'light';
  profile: UserProfile;
  notes: StudyNote[];
  documents: StudyDocument[];
  flashcards: Flashcard[];
  exams: ExamDefinition[];
  examAttempts: ExamAttempt[];
  mistakes: MistakeEntry[];
  focusSessions: FocusSession[];
  tasks: PlannerTask[];
  timetable: TimetableSlot[];
  upcomingExams: UpcomingExam[];
  tutorThreads: TutorThread[];
  evaluations: EvaluationRecord[];
  activities: ActivityEntry[];
  revisionsCompleted: number;
  dismissedNotificationIds: string[];
}

export interface PersistentTimerState {
  mode: 'pomodoro' | 'stopwatch' | 'custom';
  phase: 'focus' | 'shortBreak' | 'longBreak';
  isRunning: boolean;
  startedAtMs: number | null;
  accumulatedSeconds: number;
  targetSeconds: number;
  customFocusMinutes: number;
  shortBreakMinutes: number;
  longBreakMinutes: number;
  subject: string;
  distractions: number;
}
