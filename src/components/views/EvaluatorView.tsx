import { useState, type ChangeEvent } from 'react';
import {
  Upload,
  Loader2,
  AlertCircle,
  CheckCircle2,
  FileText,
  X,
  RotateCcw,
} from 'lucide-react';
import { makeId } from '../../store/useAchieversStore';
import type { EvaluationRecord } from '../../types/achievers';

interface UploadedFile {
  name: string;
  mimeType: string;
  data: string;
}

interface EvaluatorViewProps {
  evaluations: EvaluationRecord[];
  preferredSubjects: string[];
  onAddEvaluation: (record: EvaluationRecord) => void;
  onUpdateTranscription: (id: string, transcription: string) => void;
}

function readAsFilePayload(file: File): Promise<UploadedFile> {
  return new Promise((resolve, reject) => {
    const allowed = ['image/png', 'image/jpeg', 'image/webp', 'application/pdf'];
    if (!allowed.includes(file.type)) {
      reject(new Error('Supported file formats: PNG, JPG, WEBP, or PDF.'));
      return;
    }
    if (file.size > 6 * 1024 * 1024) {
      reject(new Error('File must be under 6 MB.'));
      return;
    }
    const reader = new FileReader();
    reader.onload = () =>
      resolve({
        name: file.name,
        mimeType: file.type,
        data: String(reader.result || ''),
      });
    reader.onerror = () => reject(new Error('Failed to read selected file.'));
    reader.readAsDataURL(file);
  });
}

export function EvaluatorView({
  evaluations,
  preferredSubjects,
  onAddEvaluation,
  onUpdateTranscription,
}: EvaluatorViewProps) {
  const subjects = Array.from(
    new Set([...preferredSubjects, 'Mathematics', 'Physics', 'Chemistry', 'Biology', 'Computer Science', 'English', 'History'])
  );

  const [subject, setSubject] = useState(subjects[0] ?? 'Physics');
  const [maxMarks, setMaxMarks] = useState(10);
  const [criteria, setCriteria] = useState('');
  const [questionText, setQuestionText] = useState('');
  const [markingSchemeText, setMarkingSchemeText] = useState('');
  const [typedAnswer, setTypedAnswer] = useState('');

  const [answerFile, setAnswerFile] = useState<UploadedFile | null>(null);
  const [questionFile, setQuestionFile] = useState<UploadedFile | null>(null);
  const [schemeFile, setSchemeFile] = useState<UploadedFile | null>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeId, setActiveId] = useState<string | null>(evaluations[0]?.id ?? null);
  const [editingTranscript, setEditingTranscript] = useState(false);
  const [draftTranscript, setDraftTranscript] = useState('');

  const activeRecord = evaluations.find((e) => e.id === activeId) ?? evaluations[0] ?? null;

  const handleFilePick =
    (setter: (f: UploadedFile | null) => void) => async (e: ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      setError(null);
      try {
        const payload = await readAsFilePayload(file);
        setter(payload);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to load file.');
      }
      e.target.value = '';
    };

  const runEvaluation = async (overrideTypedAnswer?: string) => {
    setError(null);
    const effectiveAnswer = overrideTypedAnswer ?? typedAnswer;
    if (!answerFile && !effectiveAnswer.trim()) {
      setError('Upload a handwritten answer image/PDF or paste a typed answer to evaluate.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/evaluate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subject,
          maxMarks,
          criteria,
          questionText,
          markingSchemeText,
          typedAnswer: effectiveAnswer,
          answerFile: overrideTypedAnswer ? undefined : answerFile ?? undefined,
          questionFile: questionFile ?? undefined,
          schemeFile: schemeFile ?? undefined,
        }),
      });
      const data = (await res.json()) as {
        report?: EvaluationRecord['report'];
        hasOfficialScheme?: boolean;
        error?: string;
      };
      if (!res.ok || !data.report) {
        throw new Error(data.error || 'Evaluation request failed.');
      }

      const record: EvaluationRecord = {
        id: makeId('eval'),
        subject,
        maxMarks,
        hasOfficialScheme: Boolean(data.hasOfficialScheme),
        createdAt: new Date().toISOString(),
        report: data.report,
      };
      onAddEvaluation(record);
      setActiveId(record.id);
      setEditingTranscript(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to evaluate answer.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-[1400px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Submission Form */}
      <section className="lg:col-span-5 space-y-5">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1221] p-6 space-y-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              Submit Answer for Evaluation
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Estimated marks are guidance only and never replace officially awarded marks. Official marking schemes are never invented when omitted.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Subject
              </label>
              <select
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0F172A] px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-500 focus:outline-none"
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
                Maximum Marks
              </label>
              <input
                type="number"
                min={1}
                max={200}
                value={maxMarks}
                onChange={(e) => setMaxMarks(Math.max(1, Number(e.target.value) || 1))}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0F172A] px-3 py-2 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100 focus:border-blue-500 focus:outline-none"
              />
            </div>
          </div>

          {/* File Upload Slots */}
          <div className="space-y-2.5">
            <FileSlot
              label="Handwritten Answer (Image or PDF)"
              requiredHint="Required if no typed answer"
              file={answerFile}
              onPick={handleFilePick(setAnswerFile)}
              onClear={() => setAnswerFile(null)}
            />
            <FileSlot
              label="Question Paper (Optional)"
              file={questionFile}
              onPick={handleFilePick(setQuestionFile)}
              onClear={() => setQuestionFile(null)}
            />
            <FileSlot
              label="Official Marking Scheme (Optional)"
              file={schemeFile}
              onPick={handleFilePick(setSchemeFile)}
              onClear={() => setSchemeFile(null)}
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Question Text (optional)
            </label>
            <textarea
              rows={2}
              value={questionText}
              onChange={(e) => setQuestionText(e.target.value)}
              placeholder="Paste the question prompt if not uploaded as a file..."
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0F172A] px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Typed Answer or OCR Override (optional)
            </label>
            <textarea
              rows={3}
              value={typedAnswer}
              onChange={(e) => setTypedAnswer(e.target.value)}
              placeholder="Type your answer directly or leave blank when uploading handwriting..."
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0F172A] px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Marking Scheme Notes (optional)
            </label>
            <textarea
              rows={2}
              value={markingSchemeText}
              onChange={(e) => setMarkingSchemeText(e.target.value)}
              placeholder="e.g. 2 marks formula, 2 marks substitution, 1 mark final unit..."
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0F172A] px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Evaluation Criteria (optional)
            </label>
            <input
              type="text"
              value={criteria}
              onChange={(e) => setCriteria(e.target.value)}
              placeholder="e.g. Focus on scientific terminology and neat steps"
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0F172A] px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none"
            />
          </div>

          {error && (
            <div className="flex items-start gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-700 dark:text-rose-300">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="button"
            disabled={loading}
            onClick={() => void runEvaluation()}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-500 disabled:opacity-50 transition-colors"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Evaluating Answer...
              </>
            ) : (
              'Evaluate Answer'
            )}
          </button>
        </div>

        {/* Saved Evaluation History */}
        {evaluations.length > 0 && (
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1221] p-5">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-3">
              Evaluation History
            </h3>
            <ul className="divide-y divide-slate-100 dark:divide-slate-800/70">
              {evaluations.slice(0, 6).map((ev) => (
                <li key={ev.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveId(ev.id);
                      setEditingTranscript(false);
                    }}
                    className={`w-full py-2.5 flex items-center justify-between gap-3 text-left transition-colors ${
                      activeRecord?.id === ev.id
                        ? 'text-blue-600 dark:text-cyan-400'
                        : 'text-slate-700 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-medium truncate">
                        {ev.report.identifiedQuestion || ev.subject}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {ev.subject} · {ev.createdAt.slice(0, 10)}
                      </p>
                    </div>
                    <span className="font-mono text-xs font-semibold tabular-nums shrink-0">
                      Est. {ev.report.estimatedMarks}/{ev.maxMarks}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {/* Evaluation Report Pane */}
      <section className="lg:col-span-7">
        {!activeRecord ? (
          <div className="flex h-full min-h-[420px] flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 dark:border-slate-800 bg-white dark:bg-[#0B1221] p-8 text-center">
            <FileText className="h-10 w-10 text-slate-400 mb-3" />
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              Evaluation report will appear here
            </h3>
            <p className="mt-1.5 max-w-md text-sm text-slate-500 dark:text-slate-400">
              Upload a handwritten sheet or enter a written response to receive transcription, conceptual checks, missing keywords, estimated marks, and a model answer.
            </p>
          </div>
        ) : (
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1221] p-6 space-y-6">
            {/* Header Score Block */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
              <div>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {activeRecord.subject} · {activeRecord.hasOfficialScheme ? 'Compared against provided marking scheme' : 'No official marking scheme provided'}
                </p>
                <h3 className="mt-1 text-lg font-semibold text-slate-900 dark:text-white">
                  {activeRecord.report.identifiedQuestion}
                </h3>
              </div>
              <div className="text-left sm:text-right shrink-0">
                <p className="text-[11px] font-medium text-amber-600 dark:text-amber-400">
                  Estimated (Not Official)
                </p>
                <p className="font-mono text-3xl font-semibold text-slate-900 dark:text-white tabular-nums">
                  {activeRecord.report.estimatedMarks}
                  <span className="text-lg text-slate-400">/{activeRecord.maxMarks}</span>
                </p>
              </div>
            </div>

            {/* Editable Transcription & Uncertainty Warning */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Answer Transcription · Clarity: {activeRecord.report.transcriptionConfidence}
                </h4>
                {!editingTranscript ? (
                  <button
                    type="button"
                    onClick={() => {
                      setDraftTranscript(activeRecord.report.transcription);
                      setEditingTranscript(true);
                    }}
                    className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline"
                  >
                    Correct transcription
                  </button>
                ) : (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onUpdateTranscription(activeRecord.id, draftTranscript);
                        setEditingTranscript(false);
                      }}
                      className="text-xs font-medium text-emerald-600 dark:text-emerald-400 hover:underline"
                    >
                      Save edit
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onUpdateTranscription(activeRecord.id, draftTranscript);
                        setEditingTranscript(false);
                        void runEvaluation(draftTranscript);
                      }}
                      className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 dark:text-cyan-400 hover:underline"
                    >
                      <RotateCcw className="h-3 w-3" />
                      Re-evaluate
                    </button>
                  </div>
                )}
              </div>

              {editingTranscript ? (
                <textarea
                  rows={4}
                  value={draftTranscript}
                  onChange={(e) => setDraftTranscript(e.target.value)}
                  className="w-full rounded-xl border border-blue-500/50 bg-slate-50 dark:bg-[#0F172A] p-3 text-sm text-slate-900 dark:text-slate-100 focus:outline-none"
                />
              ) : (
                <p className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0F172A] p-3.5 text-sm leading-relaxed text-slate-700 dark:text-slate-300 whitespace-pre-wrap">
                  {activeRecord.report.transcription}
                </p>
              )}

              {activeRecord.report.unclearSegments.length > 0 && (
                <p className="text-xs text-amber-700 dark:text-amber-400">
                  Unclear handwriting flagged: {activeRecord.report.unclearSegments.join(', ')}. Please verify and correct before re-evaluating.
                </p>
              )}
            </div>

            {/* Summary & Scheme Comparison */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <h4 className="text-xs font-semibold text-slate-900 dark:text-white">
                  Conceptual Accuracy
                </h4>
                <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  {activeRecord.report.conceptualAccuracy}
                </p>
              </div>
              <div className="space-y-1">
                <h4 className="text-xs font-semibold text-slate-900 dark:text-white">
                  Marking Scheme Status
                </h4>
                <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  {activeRecord.report.markingSchemeComparison}
                </p>
              </div>
            </div>

            {/* Structured Diagnostic Lists */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-slate-200 dark:border-slate-800 pt-5">
              <DiagnosticList title="Missing Keywords" items={activeRecord.report.missingKeywords} />
              <DiagnosticList title="Missing Points" items={activeRecord.report.missingPoints} />
              <DiagnosticList title="Incorrect Statements" items={activeRecord.report.incorrectStatements} />
              <DiagnosticList title="Incomplete Explanations" items={activeRecord.report.incompleteExplanations} />
            </div>

            {/* Question-wise Breakdown */}
            {activeRecord.report.questionWiseFeedback.length > 0 && (
              <div className="border-t border-slate-200 dark:border-slate-800 pt-5 space-y-2.5">
                <h4 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Question-Wise Feedback
                </h4>
                <div className="divide-y divide-slate-100 dark:divide-slate-800/70">
                  {activeRecord.report.questionWiseFeedback.map((qf, idx) => (
                    <div key={idx} className="py-2.5 first:pt-0 last:pb-0">
                      <div className="flex items-center justify-between gap-2 text-xs font-medium text-slate-900 dark:text-slate-100">
                        <span>{qf.label}</span>
                        <span className="font-mono tabular-nums text-blue-600 dark:text-cyan-400">
                          Est. {qf.estimatedMarks}/{qf.maxMarks}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                        {qf.feedback}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Model Answer */}
            <div className="border-t border-slate-200 dark:border-slate-800 pt-5 space-y-2">
              <h4 className="text-sm font-semibold text-slate-900 dark:text-white">
                Model Reference Answer
              </h4>
              <p className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0F172A] p-4 text-sm leading-relaxed text-slate-700 dark:text-slate-300 whitespace-pre-wrap">
                {activeRecord.report.modelAnswer}
              </p>
            </div>

            {/* Recommendations */}
            <div className="border-t border-slate-200 dark:border-slate-800 pt-5">
              <h4 className="text-sm font-semibold text-slate-900 dark:text-white mb-2">
                Improvement Recommendations
              </h4>
              <ul className="space-y-1.5">
                {activeRecord.report.improvementRecommendations.map((rec, i) => (
                  <li key={i} className="flex items-start gap-2 text-xs text-slate-600 dark:text-slate-400">
                    <CheckCircle2 className="h-3.5 w-3.5 text-blue-500 shrink-0 mt-0.5" />
                    <span>{rec}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

function FileSlot({
  label,
  requiredHint,
  file,
  onPick,
  onClear,
}: {
  label: string;
  requiredHint?: string;
  file: UploadedFile | null;
  onPick: (e: ChangeEvent<HTMLInputElement>) => void;
  onClear: () => void;
}) {
  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0F172A] px-3.5 py-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="text-xs font-medium text-slate-800 dark:text-slate-200 truncate">
            {label}
          </p>
          {file ? (
            <p className="text-[11px] text-blue-600 dark:text-cyan-400 truncate">
              {file.name}
            </p>
          ) : (
            requiredHint && (
              <p className="text-[11px] text-slate-500">{requiredHint}</p>
            )
          )}
        </div>
        {file ? (
          <button
            type="button"
            onClick={onClear}
            aria-label={`Remove ${label}`}
            className="rounded-md p-1 text-slate-400 hover:text-rose-500 shrink-0"
          >
            <X className="h-4 w-4" />
          </button>
        ) : (
          <label className="cursor-pointer inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1221] px-2.5 py-1 text-[11px] font-medium text-slate-700 dark:text-slate-200 hover:border-blue-500 shrink-0">
            <Upload className="h-3 w-3" />
            Upload
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp,application/pdf"
              onChange={onPick}
              className="hidden"
            />
          </label>
        )}
      </div>
    </div>
  );
}

function DiagnosticList({ title, items }: { title: string; items: string[] }) {
  return (
    <div>
      <h4 className="text-xs font-semibold text-slate-900 dark:text-white mb-1.5">
        {title}
      </h4>
      {items.length === 0 ? (
        <p className="text-xs text-slate-500">None flagged.</p>
      ) : (
        <ul className="list-disc pl-4 space-y-1 text-xs text-slate-600 dark:text-slate-400">
          {items.map((item, idx) => (
            <li key={idx}>{item}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
