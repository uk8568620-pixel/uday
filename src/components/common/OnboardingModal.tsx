import { X, ArrowRight, Bot, FileCheck2, Timer, Layers } from 'lucide-react';
import { PLATFORM_CONFIG } from '../../config/creator';
import type { ViewId } from '../../types/achievers';

interface OnboardingModalProps {
  open: boolean;
  onClose: () => void;
  onNavigate: (view: ViewId) => void;
}

const GUIDE_ITEMS: Array<{
  title: string;
  desc: string;
  view: ViewId;
  icon: typeof Bot;
}> = [
  {
    title: '01. AI Personal Tutor',
    desc: 'Pick a subject, chapter, and teaching level (Beginner to Advanced), ask doubts, or upload a study document.',
    view: 'tutor',
    icon: Bot,
  },
  {
    title: '02. AI Answer Evaluator',
    desc: 'Upload handwritten answer images or PDFs with optional question papers and marking schemes for structured feedback.',
    view: 'evaluator',
    icon: FileCheck2,
  },
  {
    title: '03. Exams & Revision Engine',
    desc: 'Take timed assessments, auto-generate practice quizzes, and log mistakes into spaced repetition categories.',
    view: 'exams',
    icon: Layers,
  },
  {
    title: '04. Focus Room & Planner',
    desc: 'Run Pomodoro or stopwatch sessions that keep ticking across views while syncing tasks, timetable, and analytics.',
    view: 'focus',
    icon: Timer,
  },
];

export function OnboardingModal({ open, onClose, onNavigate }: OnboardingModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-label="ACHIEVERS quick start guide"
    >
      <div className="w-full max-w-2xl rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1221] p-6 sm:p-8 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Welcome to {PLATFORM_CONFIG.productName} {PLATFORM_CONFIG.version}
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              {PLATFORM_CONFIG.tagline} — Explore your study workspace below.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close guide"
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          {GUIDE_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.view}
                type="button"
                onClick={() => {
                  onNavigate(item.view);
                  onClose();
                }}
                className="group flex flex-col items-start rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0F172A] p-4 text-left hover:border-blue-500/60 transition-colors"
              >
                <div className="flex w-full items-center justify-between">
                  <Icon className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                  <ArrowRight className="h-4 w-4 text-slate-400 group-hover:text-blue-500 transition-transform group-hover:translate-x-0.5" />
                </div>
                <p className="mt-3 text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {item.title}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  {item.desc}
                </p>
              </button>
            );
          })}
        </div>

        <div className="mt-6 flex items-center justify-between border-t border-slate-200 dark:border-slate-800 pt-4 text-xs text-slate-500 dark:text-slate-400">
          <span>Shortcut: Press Ctrl/⌘ + K anywhere for global search</span>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500 transition-colors whitespace-nowrap shrink-0"
          >
            Start Studying
          </button>
        </div>
      </div>
    </div>
  );
}
