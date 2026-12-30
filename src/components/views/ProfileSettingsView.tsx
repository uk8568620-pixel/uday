import { useState, useEffect, type ChangeEvent } from 'react';
import { Download, RotateCcw, Trash2, Upload, HelpCircle, Check } from 'lucide-react';
import { getSupabaseStatus } from '../../lib/supabaseConfig';
import type { AppDataState, UserProfile } from '../../types/achievers';

interface ProfileSettingsViewProps {
  state: AppDataState;
  onUpdateProfile: (patch: Partial<UserProfile>) => void;
  onToggleTheme: () => void;
  onExportData: () => void;
  onClearAllData: () => void;
  onRestoreStarterData: () => void;
  onOpenGuide: () => void;
}

export function ProfileSettingsView({
  state,
  onUpdateProfile,
  onToggleTheme,
  onExportData,
  onClearAllData,
  onRestoreStarterData,
  onOpenGuide,
}: ProfileSettingsViewProps) {
  const [subjectInput, setSubjectInput] = useState(state.profile.preferredSubjects.join(', '));
  const [savedToast, setSavedToast] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [aiStatus, setAiStatus] = useState<'checking' | 'ready' | 'unconfigured'>('checking');

  const supabaseStatus = getSupabaseStatus();

  useEffect(() => {
    fetch('/api/health')
      .then((r) => r.json())
      .then((d: { aiConfigured?: boolean }) =>
        setAiStatus(d.aiConfigured ? 'ready' : 'unconfigured')
      )
      .catch(() => setAiStatus('unconfigured'));
  }, []);

  const handleAvatarUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || file.size > 2 * 1024 * 1024) return;
    const reader = new FileReader();
    reader.onload = () => onUpdateProfile({ avatarDataUrl: String(reader.result || '') });
    reader.readAsDataURL(file);
  };

  const applySubjects = () => {
    const list = subjectInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    onUpdateProfile({ preferredSubjects: list.length ? list : ['Mathematics'] });
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 2000);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Profile Details */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1221] p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            {state.profile.avatarDataUrl ? (
              <img
                src={state.profile.avatarDataUrl}
                alt={state.profile.name}
                referrerPolicy="no-referrer"
                className="h-16 w-16 rounded-2xl object-cover border border-slate-200 dark:border-slate-700"
              />
            ) : (
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-600/15 text-xl font-bold text-blue-600 dark:text-cyan-400">
                {(state.profile.name || 'S').charAt(0).toUpperCase()}
              </div>
            )}
            <div>
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                {state.profile.name}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {state.profile.educationLevel}
              </p>
            </div>
          </div>

          <label className="cursor-pointer inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-blue-500">
            <Upload className="h-3.5 w-3.5" />
            Upload Photo
            <input type="file" accept="image/*" onChange={handleAvatarUpload} className="hidden" />
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Student Name
            </label>
            <input
              type="text"
              value={state.profile.name}
              onChange={(e) => onUpdateProfile({ name: e.target.value })}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0F172A] px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Email Address
            </label>
            <input
              type="email"
              value={state.profile.email}
              onChange={(e) => onUpdateProfile({ email: e.target.value })}
              placeholder="student@example.com"
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0F172A] px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Education Level
            </label>
            <input
              type="text"
              value={state.profile.educationLevel}
              onChange={(e) => onUpdateProfile({ educationLevel: e.target.value })}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0F172A] px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Daily Study Goal (Minutes)
            </label>
            <input
              type="number"
              min={15}
              max={720}
              value={state.profile.dailyGoalMinutes}
              onChange={(e) =>
                onUpdateProfile({
                  dailyGoalMinutes: Math.max(15, Math.min(720, Number(e.target.value) || 60)),
                })
              }
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0F172A] px-3 py-2 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Preferred Subjects (comma-separated)
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={subjectInput}
                onChange={(e) => setSubjectInput(e.target.value)}
                className="flex-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0F172A] px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
              />
              <button
                type="button"
                onClick={applySubjects}
                className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500 whitespace-nowrap"
              >
                {savedToast ? <Check className="h-4 w-4" /> : null}
                {savedToast ? 'Saved' : 'Update'}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Appearance & Reminders */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1221] p-6 space-y-4">
        <h3 className="text-base font-semibold text-slate-900 dark:text-white">
          Preferences & Notifications
        </h3>

        <div className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-slate-800">
          <div>
            <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
              Interface Theme
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Current mode: {state.theme === 'dark' ? 'Deep Navy Dark' : 'Crisp Light'}
            </p>
          </div>
          <button
            type="button"
            onClick={onToggleTheme}
            className="rounded-lg border border-slate-200 dark:border-slate-700 px-3.5 py-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:border-blue-500"
          >
            Switch to {state.theme === 'dark' ? 'Light' : 'Dark'}
          </button>
        </div>

        {(
          [
            ['notificationsEnabled', 'Task Deadline Reminders', 'Show due tasks inside the top notification bell.'],
            ['examRemindersEnabled', 'Examination Alerts', 'Highlight upcoming exams within 7 days.'],
            ['revisionRemindersEnabled', 'Spaced Repetition Alerts', 'Notify when flashcards or mistakes are due.'],
          ] as const
        ).map(([key, title, desc]) => (
          <div
            key={key}
            className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-slate-800 last:border-0"
          >
            <div>
              <p className="text-sm font-medium text-slate-900 dark:text-slate-100">{title}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">{desc}</p>
            </div>
            <input
              type="checkbox"
              checked={state.profile[key]}
              onChange={(e) => onUpdateProfile({ [key]: e.target.checked })}
              className="h-4 w-4 accent-blue-600 cursor-pointer"
            />
          </div>
        ))}
      </section>

      {/* Backend Readiness Status (Read-Only, zero API key inputs) */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1221] p-6 space-y-3">
        <h3 className="text-base font-semibold text-slate-900 dark:text-white">
          Platform Services Status
        </h3>
        <div className="space-y-2 text-xs text-slate-600 dark:text-slate-400">
          <p>
            <span className="font-semibold text-slate-900 dark:text-slate-100">
              AI Personal Tutor & Evaluator:
            </span>{' '}
            {aiStatus === 'checking'
              ? 'Checking server integration...'
              : aiStatus === 'ready'
              ? 'Connected securely through the server-side Gemini API route.'
              : 'Requires GEMINI_API_KEY configured in server environment secrets.'}
          </p>
          <p>
            <span className="font-semibold text-slate-900 dark:text-slate-100">
              Storage & Authentication:
            </span>{' '}
            {supabaseStatus.isConfigured
              ? 'Supabase environment variables detected.'
              : `Running with persistent local browser storage. To enable multi-user cloud auth and PostgreSQL sync, configure ${supabaseStatus.missingKeys.join(' and ')} and apply ${supabaseStatus.schemaPath}.`}
          </p>
        </div>
      </section>

      {/* Data Management */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1221] p-6 space-y-4">
        <h3 className="text-base font-semibold text-slate-900 dark:text-white">
          Data Export & Workspace Controls
        </h3>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={onExportData}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 px-4 py-2 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:border-blue-500"
          >
            <Download className="h-4 w-4" />
            Export Data (JSON)
          </button>
          <button
            type="button"
            onClick={onOpenGuide}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 px-4 py-2 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:border-blue-500"
          >
            <HelpCircle className="h-4 w-4" />
            Open Onboarding Guide
          </button>
          <button
            type="button"
            onClick={onRestoreStarterData}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 px-4 py-2 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:border-blue-500"
          >
            <RotateCcw className="h-4 w-4" />
            Restore Starter Sample Data
          </button>
          <button
            type="button"
            onClick={() => setConfirmClear(true)}
            className="inline-flex items-center gap-2 rounded-lg border border-rose-500/40 px-4 py-2 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-500/10"
          >
            <Trash2 className="h-4 w-4" />
            Clear Local Workspace
          </button>
        </div>
      </section>

      {confirmClear && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-sm rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1221] p-6 space-y-4">
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              Clear all local workspace records?
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              This removes all notes, tasks, exams, flashcards, and session history from this browser. Export a JSON backup first if needed.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="rounded-lg border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-300"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onClearAllData();
                  setConfirmClear(false);
                }}
                className="rounded-lg bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-rose-500"
              >
                Confirm Clear
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
