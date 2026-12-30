import { useState, useRef, useEffect } from 'react';
import { Play, Pause, RotateCcw, Save, Volume2, VolumeX, AlertCircle } from 'lucide-react';
import { computeTodayMinutes } from '../../store/useAchieversStore';
import type { AppDataState, PersistentTimerState } from '../../types/achievers';

const SANCTUARY_IMAGE = '/src/assets/images/achievers_focus_sanctuary_1798649256687.jpg';

type AmbientMode = 'off' | 'rain' | 'brown' | 'wind';

interface FocusRoomViewProps {
  state: AppDataState;
  timer: PersistentTimerState;
  elapsedSeconds: number;
  onUpdateTimer: (patch: Partial<PersistentTimerState>) => void;
  onStartPause: () => void;
  onResetTimer: () => void;
  onLogSession: (notes: string) => void;
  onLogDistraction: () => void;
}

export function FocusRoomView({
  state,
  timer,
  elapsedSeconds,
  onUpdateTimer,
  onStartPause,
  onResetTimer,
  onLogSession,
  onLogDistraction,
}: FocusRoomViewProps) {
  const [notes, setNotes] = useState('');
  const [ambient, setAmbient] = useState<AmbientMode>('off');
  const audioCtxRef = useRef<AudioContext | null>(null);
  const sourceRef = useRef<AudioBufferSourceNode | null>(null);

  const subjects = Array.from(
    new Set([...state.profile.preferredSubjects, 'Mathematics', 'Physics', 'Chemistry', 'Computer Science'])
  );

  // Stop ambient noise cleanly on unmount
  useEffect(() => {
    return () => {
      sourceRef.current?.stop();
      void audioCtxRef.current?.close();
    };
  }, []);

  const toggleAmbient = (mode: AmbientMode) => {
    sourceRef.current?.stop();
    sourceRef.current = null;
    if (mode === 'off' || mode === ambient) {
      setAmbient('off');
      return;
    }

    try {
      if (!audioCtxRef.current) {
        audioCtxRef.current = new AudioContext();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') {
        void ctx.resume();
      }

      const bufferSize = ctx.sampleRate * 2;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const output = buffer.getChannelData(0);

      let lastOut = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        if (mode === 'brown') {
          output[i] = (lastOut + 0.02 * white) / 1.02;
          lastOut = output[i];
          output[i] *= 1.8;
        } else if (mode === 'rain') {
          output[i] = white * 0.22;
        } else {
          output[i] = (lastOut + 0.05 * white) / 1.05;
          lastOut = output[i];
          output[i] *= 0.85;
        }
      }

      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      noise.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = mode === 'rain' ? 'bandpass' : 'lowpass';
      filter.frequency.value = mode === 'rain' ? 1200 : mode === 'wind' ? 420 : 280;

      const gain = ctx.createGain();
      gain.gain.value = mode === 'rain' ? 0.14 : 0.18;

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      noise.start();
      sourceRef.current = noise;
      setAmbient(mode);
    } catch {
      setAmbient('off');
    }
  };

  const displaySeconds =
    timer.mode === 'stopwatch'
      ? elapsedSeconds
      : Math.max(0, timer.targetSeconds - elapsedSeconds);

  const hh = Math.floor(displaySeconds / 3600);
  const mm = Math.floor((displaySeconds % 3600) / 60);
  const ss = displaySeconds % 60;
  const formatted =
    hh > 0
      ? `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`
      : `${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;

  const progressPct =
    timer.mode === 'stopwatch'
      ? Math.min(100, Math.round((elapsedSeconds / 3600) * 100))
      : Math.min(100, Math.round((elapsedSeconds / Math.max(1, timer.targetSeconds)) * 100));

  const todayMinutes = computeTodayMinutes(state);
  const dailyPct = Math.min(
    100,
    Math.round((todayMinutes / Math.max(1, state.profile.dailyGoalMinutes)) * 100)
  );

  return (
    <div className="max-w-[1400px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Main Timer Stage */}
      <section className="lg:col-span-7 relative overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-[#050914] text-white min-h-[480px] flex flex-col justify-between p-6 sm:p-8">
        <img
          src={SANCTUARY_IMAGE}
          alt="Quiet midnight study desk overlooking city dusk"
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover opacity-35"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#050914]/85 via-[#070D1B]/70 to-[#050914]/92" />

        {/* Mode & Phase Controls */}
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1 rounded-xl bg-white/10 p-1 backdrop-blur-xs">
            {(
              [
                ['pomodoro', 'Pomodoro'],
                ['custom', 'Custom'],
                ['stopwatch', 'Stopwatch'],
              ] as const
            ).map(([m, label]) => (
              <button
                key={m}
                type="button"
                onClick={() => {
                  const nextTarget =
                    m === 'pomodoro'
                      ? 25 * 60
                      : m === 'custom'
                      ? timer.customFocusMinutes * 60
                      : 0;
                  onUpdateTimer({
                    mode: m,
                    phase: 'focus',
                    isRunning: false,
                    startedAtMs: null,
                    accumulatedSeconds: 0,
                    targetSeconds: nextTarget,
                  });
                }}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  timer.mode === m
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-200 hover:bg-white/10'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {timer.mode === 'pomodoro' && (
            <div className="flex items-center gap-1.5 text-xs">
              {(
                [
                  ['focus', 'Focus', 25],
                  ['shortBreak', 'Short Break', timer.shortBreakMinutes],
                  ['longBreak', 'Long Break', timer.longBreakMinutes],
                ] as const
              ).map(([phase, label, mins]) => (
                <button
                  key={phase}
                  type="button"
                  onClick={() =>
                    onUpdateTimer({
                      phase,
                      isRunning: false,
                      startedAtMs: null,
                      accumulatedSeconds: 0,
                      targetSeconds: mins * 60,
                    })
                  }
                  className={`rounded-md px-2.5 py-1 transition-colors whitespace-nowrap ${
                    timer.phase === phase
                      ? 'bg-white/20 text-white font-semibold'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Central Clock */}
        <div className="relative z-10 text-center my-8">
          <p className="text-xs font-medium text-blue-300">
            {timer.subject} · {timer.phase === 'focus' ? 'Deep Focus' : 'Recovery Break'}
          </p>
          <p className="mt-3 font-mono text-6xl sm:text-7xl font-semibold tracking-tight tabular-nums text-white">
            {formatted}
          </p>
          <div className="mx-auto mt-6 h-1.5 max-w-sm overflow-hidden rounded-full bg-white/15">
            <div
              className="h-full rounded-full bg-gradient-to-r from-blue-500 to-cyan-400 transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onStartPause}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white hover:bg-blue-500 transition-colors"
            >
              {timer.isRunning ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              {timer.isRunning ? 'Pause' : 'Start Timer'}
            </button>
            <button
              type="button"
              onClick={onResetTimer}
              className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-3 text-sm font-medium text-white hover:bg-white/20 transition-colors"
            >
              <RotateCcw className="h-4 w-4" />
              Reset
            </button>
            <button
              type="button"
              onClick={onLogDistraction}
              className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400/35 bg-amber-500/15 px-4 py-3 text-xs font-medium text-amber-200 hover:bg-amber-500/25 transition-colors tabular-nums"
            >
              <AlertCircle className="h-4 w-4" />
              Distraction ({timer.distractions})
            </button>
          </div>
        </div>

        {/* Ambient Sound Synthesizers */}
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 border-t border-white/15 pt-4 text-xs">
          <span className="inline-flex items-center gap-1.5 text-slate-300">
            {ambient === 'off' ? (
              <VolumeX className="h-4 w-4" />
            ) : (
              <Volume2 className="h-4 w-4 text-cyan-400" />
            )}
            Ambient sound
          </span>
          <div className="flex items-center gap-1.5">
            {(
              [
                ['off', 'Off'],
                ['rain', 'Rain'],
                ['brown', 'Deep Noise'],
                ['wind', 'Soft Wind'],
              ] as const
            ).map(([mode, label]) => (
              <button
                key={mode}
                type="button"
                onClick={() => toggleAmbient(mode)}
                className={`rounded-md px-2.5 py-1 transition-colors ${
                  ambient === mode
                    ? 'bg-cyan-500/25 text-cyan-200 font-semibold'
                    : 'text-slate-300 hover:bg-white/10'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Right Control & History Deck */}
      <aside className="lg:col-span-5 space-y-5">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1221] p-6 space-y-4">
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">
            Session Setup & Log
          </h3>

          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Subject Focus
              </label>
              <select
                value={timer.subject}
                onChange={(e) => onUpdateTimer({ subject: e.target.value })}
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
                Custom Focus (min)
              </label>
              <input
                type="number"
                min={5}
                max={180}
                value={timer.customFocusMinutes}
                onChange={(e) => {
                  const val = Math.max(5, Math.min(180, Number(e.target.value) || 25));
                  onUpdateTimer({
                    customFocusMinutes: val,
                    ...(timer.mode === 'custom' && !timer.isRunning
                      ? { targetSeconds: val * 60, accumulatedSeconds: 0 }
                      : {}),
                  });
                }}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0F172A] px-3 py-2 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Short / Long Break
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={1}
                  max={30}
                  value={timer.shortBreakMinutes}
                  onChange={(e) =>
                    onUpdateTimer({ shortBreakMinutes: Math.max(1, Number(e.target.value) || 5) })
                  }
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0F172A] px-2.5 py-2 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100"
                />
                <input
                  type="number"
                  min={5}
                  max={60}
                  value={timer.longBreakMinutes}
                  onChange={(e) =>
                    onUpdateTimer({ longBreakMinutes: Math.max(5, Number(e.target.value) || 15) })
                  }
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0F172A] px-2.5 py-2 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Session Note
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="What did you finish during this block?"
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0F172A] px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>

          <button
            type="button"
            disabled={elapsedSeconds < 30}
            onClick={() => {
              onLogSession(notes);
              setNotes('');
            }}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 dark:bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-500 disabled:opacity-45 transition-colors"
          >
            <Save className="h-4 w-4" />
            Save Session to History ({Math.max(1, Math.round(elapsedSeconds / 60))} min)
          </button>

          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            The timer stays active in the background even when you switch to another section.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1221] p-6 space-y-4">
          <div className="flex items-center justify-between text-sm">
            <h3 className="font-semibold text-slate-900 dark:text-white">Daily Focus Goal</h3>
            <span className="font-mono text-xs text-blue-600 dark:text-cyan-400 tabular-nums">
              {todayMinutes} / {state.profile.dailyGoalMinutes} min ({dailyPct}%)
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <div
              className="h-full rounded-full bg-blue-600 dark:bg-cyan-400"
              style={{ width: `${dailyPct}%` }}
            />
          </div>

          <div className="pt-2">
            <h4 className="text-xs font-semibold text-slate-600 dark:text-slate-300 mb-2">
              Recent Focus Sessions
            </h4>
            {state.focusSessions.length === 0 ? (
              <p className="text-xs text-slate-500">No completed sessions logged yet.</p>
            ) : (
              <ul className="divide-y divide-slate-100 dark:divide-slate-800/70 max-h-48 overflow-y-auto">
                {state.focusSessions.slice(0, 6).map((s) => (
                  <li key={s.id} className="py-2.5 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate">
                        {s.subject} · {s.mode}
                      </p>
                      <p className="text-[11px] text-slate-500 truncate">
                        {s.notes || 'Focused session'} · {s.distractions} distraction
                        {s.distractions === 1 ? '' : 's'}
                      </p>
                    </div>
                    <span className="font-mono text-xs font-semibold text-slate-700 dark:text-slate-300 tabular-nums shrink-0">
                      {s.durationMinutes}m
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </aside>
    </div>
  );
}
