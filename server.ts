import express, { type Request, type Response } from 'express';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import { createServer as createViteServer } from 'vite';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const MODEL = 'gemini-helium';

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
]);

function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY' || apiKey.trim().length === 0) {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function formatAiError(error: unknown): { status: number; message: string } {
  const raw = error instanceof Error ? error.message : String(error);
  const lower = raw.toLowerCase();
  if (lower.includes('api_key_invalid') || lower.includes('permission_denied') || lower.includes('403')) {
    return {
      status: 403,
      message: 'The server Gemini API key is invalid or not permitted. Please check Settings > Secrets.',
    };
  }
  if (lower.includes('resource_exhausted') || lower.includes('429')) {
    return {
      status: 429,
      message: 'AI usage limit reached right now. Please wait a moment and try again.',
    };
  }
  return {
    status: 500,
    message: 'Unable to complete the AI request. Please try again in a moment.',
  };
}

function stripDataUrlPrefix(rawData: string): string {
  const idx = rawData.indexOf('base64,');
  return idx >= 0 ? rawData.slice(idx + 7) : rawData;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '15mb' }));

  // Lightweight health endpoint (never exposes secrets)
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      status: 'ok',
      aiConfigured: getAiClient() !== null,
    });
  });

  // 1. AI Personal Tutor
  app.post('/api/tutor', async (req: Request, res: Response) => {
    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini AI is not configured on this server. Add GEMINI_API_KEY in Settings > Secrets.',
      });
      return;
    }

    try {
      const {
        subject = 'General',
        chapter = 'General Concepts',
        level = 'Intermediate',
        history = [],
        message = '',
        attachment,
      } = req.body as {
        subject?: string;
        chapter?: string;
        level?: string;
        history?: Array<{ role: 'user' | 'assistant'; text: string }>;
        message?: string;
        attachment?: { name: string; mimeType: string; data: string };
      };

      const trimmedMessage = typeof message === 'string' ? message.trim() : '';
      if (!trimmedMessage && !attachment) {
        res.status(400).json({ error: 'Please provide a question or upload a study document.' });
        return;
      }

      if (trimmedMessage.length > 6000) {
        res.status(400).json({ error: 'Message is too long. Please keep prompts under 6,000 characters.' });
        return;
      }

      const systemInstruction = `You are the ACHIEVERS Personal AI Tutor.
Subject focus: ${subject}
Chapter focus: ${chapter}
Teaching level: ${level}

Guidelines:
- Adapt vocabulary, depth, and examples strictly to the "${level}" teaching level.
- Use clear structured sections (Core Idea, Step-by-Step Explanation, Example, Quick Check Question) when teaching concepts.
- Never fabricate exam board citations or official marking schemes.
- Keep explanations concise, mathematically accurate, and easy to revise.
- When helpful, end with one targeted follow-up question to verify understanding.
- Respond in clean Markdown (headings, bullet points, bold key terms, code blocks for equations if needed).`;

      const safeHistory = Array.isArray(history) ? history.slice(-10) : [];
      const inputBlocks: Array<Record<string, unknown>> = [];

      for (const turn of safeHistory) {
        if (!turn || typeof turn.text !== 'string' || !turn.text.trim()) continue;
        if (turn.role === 'user') {
          inputBlocks.push({
            type: 'user_input',
            content: [{ type: 'text', text: turn.text.slice(0, 4000) }],
          });
        } else {
          inputBlocks.push({
            type: 'model_output',
            content: [{ type: 'text', text: turn.text.slice(0, 6000) }],
          });
        }
      }

      const currentContent: Array<Record<string, unknown>> = [];
      if (attachment && attachment.data && attachment.mimeType) {
        if (!ALLOWED_MIME_TYPES.has(attachment.mimeType)) {
          res.status(400).json({ error: 'Unsupported attachment format. Upload PDF, PNG, JPG, or WEBP.' });
          return;
        }
        const b64 = stripDataUrlPrefix(attachment.data);
        if (b64.length > 10_000_000) {
          res.status(400).json({ error: 'Attachment exceeds the 7 MB size limit.' });
          return;
        }
        currentContent.push({
          type: attachment.mimeType === 'application/pdf' ? 'document' : 'image',
          mime_type: attachment.mimeType,
          data: b64,
        });
      }

      currentContent.push({
        type: 'text',
        text: trimmedMessage || 'Please explain the attached study material clearly.',
      });

      inputBlocks.push({
        type: 'user_input',
        content: currentContent,
      });

      const interaction = await ai.interactions.create({
        model: MODEL,
        system_instruction: systemInstruction,
        input: inputBlocks as never,
        store: false,
      });

      res.json({
        reply: interaction.output_text?.trim() || 'I could not generate a response. Please rephrase your question.',
      });
    } catch (error) {
      const formatted = formatAiError(error);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 2. AI Answer Evaluator (Vision + Document + Rubric comparison)
  app.post('/api/evaluate', async (req: Request, res: Response) => {
    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini AI is not configured on this server. Add GEMINI_API_KEY in Settings > Secrets.',
      });
      return;
    }

    try {
      const {
        subject = 'General',
        maxMarks = 10,
        criteria = '',
        questionText = '',
        markingSchemeText = '',
        typedAnswer = '',
        answerFile,
        questionFile,
        schemeFile,
      } = req.body as {
        subject?: string;
        maxMarks?: number;
        criteria?: string;
        questionText?: string;
        markingSchemeText?: string;
        typedAnswer?: string;
        answerFile?: { name: string; mimeType: string; data: string };
        questionFile?: { name: string; mimeType: string; data: string };
        schemeFile?: { name: string; mimeType: string; data: string };
      };

      const numericMaxMarks = Math.max(1, Math.min(200, Number(maxMarks) || 10));
      if (!answerFile && !typedAnswer.trim()) {
        res.status(400).json({ error: 'Upload a handwritten answer image/PDF or enter a typed answer.' });
        return;
      }

      const contentParts: Array<Record<string, unknown>> = [];

      const validateAndPushFile = (
        file: { name: string; mimeType: string; data: string } | undefined,
        label: string
      ): boolean => {
        if (!file || !file.data) return true;
        if (!ALLOWED_MIME_TYPES.has(file.mimeType)) {
          res.status(400).json({ error: `${label} must be a PNG, JPG, WEBP, or PDF file.` });
          return false;
        }
        const b64 = stripDataUrlPrefix(file.data);
        if (b64.length > 10_000_000) {
          res.status(400).json({ error: `${label} exceeds the size limit.` });
          return false;
        }
        contentParts.push({ type: 'text', text: `[Attached ${label}: ${file.name.slice(0, 120)}]` });
        contentParts.push({
          type: file.mimeType === 'application/pdf' ? 'document' : 'image',
          mime_type: file.mimeType,
          data: b64,
        });
        return true;
      };

      if (!validateAndPushFile(questionFile, 'Question Paper')) return;
      if (!validateAndPushFile(schemeFile, 'Official Marking Scheme')) return;
      if (!validateAndPushFile(answerFile, 'Student Handwritten Answer')) return;

      const hasOfficialScheme = Boolean(markingSchemeText.trim() || schemeFile);

      contentParts.push({
        type: 'text',
        text: `Evaluate this student answer carefully.
Subject: ${subject}
Maximum Marks: ${numericMaxMarks}
Question Prompt (if typed): ${questionText.trim() || 'Infer from attached question paper or student answer if visible.'}
Student Typed / Corrected Answer (if provided): ${typedAnswer.trim() || 'Read directly from the attached student answer file.'}
Marking Scheme Provided: ${hasOfficialScheme ? markingSchemeText.trim() || 'See attached official marking scheme document.' : 'NONE PROVIDED — do NOT invent an official marking scheme. Evaluate using general academic standards and state clearly that no official scheme was provided.'}
Additional Evaluation Criteria: ${criteria.trim() || 'Conceptual accuracy, completeness, key terminology, logical structure, presentation.'}

Rules:
1. Transcribe the student answer accurately. Mark any unclear/illegible handwriting explicitly with [unclear] and list uncertain words in unclearSegments.
2. NEVER claim marks are official. All marks are estimated guidance.
3. Do NOT fabricate an official marking scheme when none is provided.
4. Return thorough, constructive, question-wise feedback.`,
      });

      const interaction = await ai.interactions.create({
        model: MODEL,
        system_instruction:
          'You are an exacting, transparent academic answer evaluator for ACHIEVERS. Return strictly structured JSON matching the requested schema.',
        input: contentParts as never,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              identifiedQuestion: { type: 'string' },
              transcription: { type: 'string' },
              transcriptionConfidence: { type: 'string', enum: ['High', 'Medium', 'Low'] },
              unclearSegments: { type: 'array', items: { type: 'string' } },
              estimatedMarks: { type: 'number' },
              maxMarks: { type: 'number' },
              markingSchemeStatus: { type: 'string' },
              conceptualAccuracy: { type: 'string' },
              markingSchemeComparison: { type: 'string' },
              missingKeywords: { type: 'array', items: { type: 'string' } },
              missingPoints: { type: 'array', items: { type: 'string' } },
              incorrectStatements: { type: 'array', items: { type: 'string' } },
              incompleteExplanations: { type: 'array', items: { type: 'string' } },
              modelAnswer: { type: 'string' },
              improvementRecommendations: { type: 'array', items: { type: 'string' } },
              overallSummary: { type: 'string' },
              questionWiseFeedback: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    label: { type: 'string' },
                    estimatedMarks: { type: 'number' },
                    maxMarks: { type: 'number' },
                    feedback: { type: 'string' },
                  },
                  required: ['label', 'estimatedMarks', 'maxMarks', 'feedback'],
                },
              },
            },
            required: [
              'identifiedQuestion',
              'transcription',
              'transcriptionConfidence',
              'unclearSegments',
              'estimatedMarks',
              'maxMarks',
              'markingSchemeStatus',
              'conceptualAccuracy',
              'markingSchemeComparison',
              'missingKeywords',
              'missingPoints',
              'incorrectStatements',
              'incompleteExplanations',
              'modelAnswer',
              'improvementRecommendations',
              'overallSummary',
              'questionWiseFeedback',
            ],
          },
        },
      });

      const parsed = JSON.parse(interaction.output_text?.trim() || '{}');
      res.json({ report: parsed, hasOfficialScheme });
    } catch (error) {
      const formatted = formatAiError(error);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 3. AI Custom Exam Generator
  app.post('/api/generate-quiz', async (req: Request, res: Response) => {
    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini AI is not configured on this server. Add GEMINI_API_KEY in Settings > Secrets.',
      });
      return;
    }

    try {
      const {
        subject = 'Mathematics',
        chapter = 'Mixed Topics',
        questionType = 'MCQ',
        difficulty = 'Intermediate',
        count = 5,
      } = req.body as {
        subject?: string;
        chapter?: string;
        questionType?: string;
        difficulty?: string;
        count?: number;
      };

      const safeCount = Math.max(1, Math.min(10, Math.round(Number(count) || 5)));

      const interaction = await ai.interactions.create({
        model: MODEL,
        system_instruction:
          'Generate accurate, curriculum-appropriate exam practice questions in strict JSON format. Avoid ambiguous answers.',
        input: `Create ${safeCount} ${difficulty} ${questionType} questions for Subject: "${subject}", Chapter: "${chapter}".
For MCQ, Assertion-Reason, or Competency questions, provide 4 distinct options and the 0-based correctIndex.
For Short Answer or Long Answer questions, set options to an empty array [] and correctIndex to -1, and supply a clear modelAnswer.`,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              questions: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    prompt: { type: 'string' },
                    type: {
                      type: 'string',
                      enum: ['MCQ', 'Assertion-Reason', 'Competency', 'Short Answer', 'Long Answer'],
                    },
                    options: { type: 'array', items: { type: 'string' } },
                    correctIndex: { type: 'integer' },
                    modelAnswer: { type: 'string' },
                    explanation: { type: 'string' },
                    marks: { type: 'integer' },
                  },
                  required: ['prompt', 'type', 'options', 'correctIndex', 'modelAnswer', 'explanation', 'marks'],
                },
              },
            },
            required: ['questions'],
          },
        },
      });

      const parsed = JSON.parse(interaction.output_text?.trim() || '{"questions":[]}');
      res.json(parsed);
    } catch (error) {
      const formatted = formatAiError(error);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // Static / Vite frontend handling
  const distPath = path.resolve(__dirname, 'dist');
  const isProd = process.env.NODE_ENV === 'production' && fs.existsSync(distPath);

  if (isProd) {
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ACHIEVERS server running at http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
