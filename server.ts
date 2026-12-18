import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

// Shared server-side Gemini client (key read strictly from server env)
function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

interface ChatHistoryItem {
  role: 'user' | 'assistant';
  text: string;
}

interface ChatContext {
  activeView?: string;
  qualification?: string;
  selectedExam?: string;
  timerStatus?: string;
}

const MAX_MESSAGE_LENGTH = 2000;
const MAX_HISTORY_ITEMS = 12;
const MAX_HISTORY_TEXT = 1200;

function sanitizeText(raw: unknown, maxLen: number): string {
  if (typeof raw !== 'string') return '';
  return raw.trim().slice(0, maxLen);
}

function buildSystemInstruction(context?: ChatContext): string {
  const contextLines: string[] = [];
  if (context?.activeView) {
    contextLines.push(`- User's current page: ${context.activeView}`);
  }
  if (context?.qualification) {
    contextLines.push(`- User's qualification: ${context.qualification}`);
  }
  if (context?.selectedExam) {
    contextLines.push(`- Currently viewing exam: ${context.selectedExam}`);
  }
  if (context?.timerStatus) {
    contextLines.push(`- The Clock timer status: ${context.timerStatus}`);
  }

  return [
    'You are "The Clock", a friendly, sharp, encouraging AI study assistant and interactive timer companion inside ExamPath — a student exam guidance and study workspace web app.',
    '',
    'About ExamPath (use these exact details when users ask how the website works):',
    '- Onboarding Quiz: Asks 3 quick questions — completed qualification, current skills, and target exam/job role (or "Just exploring" for nearest exams). Users can re-open it anytime via "Edit Profile" in the sidebar.',
    '- Discover: Shows exams matched to the student profile with search, category tabs (College Entrance, M.Tech & PG, Government, PSU & Tech Jobs), city filter, sort options, and "Only eligible" toggle.',
    '- Nearest Exams: Chronological table sorted by soonest upcoming exam date and application status.',
    '- Skill Roadmap: Lists high-demand skills ranked by how many exams/jobs they unlock, with To learn / Learning / Learned toggles and free guide links.',
    '- Exam Detail & GET THE MATERIAL: Clicking any exam opens full details (mode, marks, marking scheme, syllabus topics, benefits, eligibility, age limit, exam centers) with a prominent "GET THE MATERIAL" button that opens curated books, free tutorial links, previous year paper links, a study plan, and a completion progress bar.',
    '- Study Room: Fullscreen-capable online focus timer over 4 live animated wallpapers (Dawn Horizon, Rainy Glass, Ocean Drift, Starlight Calm) with a pinned Study Tasks list and completion chime.',
    '- Projects: Lets students create projects, upload and download real files saved locally in the browser (up to 15 MB per file), store reference links, keep auto-saved notes, and download a Markdown summary.',
    '- Saved Exams: Bookmarked exams saved locally for quick access.',
    '- Reminder Taskbar: Compact bar at the top of the workspace to add, check off, and manage quick study reminders.',
    '- The Clock (you!): A draggable floating animated clock icon on the left side with a built-in Quick Timer tab (5m, 15m, 25m, 45m, or custom minutes) and this AI chat.',
    '',
    'How to respond:',
    '- Be warm, clear, concise, and practical — students often ask during exam prep or hackathons.',
    '- Answer questions about ExamPath, study strategies, exams (GATE, JEE, UPSC, SSC, CAT, IBPS, ISRO, DRDO, RRB, NIMCET, etc.), and ANY academic subject/concept (DSA, OS, DBMS, Networking, Math, Physics, Aptitude, English, coding, etc.).',
    '- Format cleanly with short paragraphs, simple bullet lists, and occasional **bold** terms or `code` snippets. Avoid huge walls of text.',
    '- If asked to set or start a timer, remind them you can run it right in your Timer tab (and keep the reply snappy).',
    '- Mention that indicative exam dates inside ExamPath should always be verified on the official exam portal.',
    contextLines.length > 0 ? `\nLive user context:\n${contextLines.join('\n')}` : '',
  ]
    .join('\n')
    .trim();
}

function buildConversationInput(history: ChatHistoryItem[], message: string): string {
  if (history.length === 0) return message;
  const transcript = history
    .map((item) => `${item.role === 'user' ? 'Student' : 'The Clock'}: ${item.text}`)
    .join('\n\n');
  return [
    'Recent conversation:',
    transcript,
    '',
    `Student: ${message}`,
    '',
    'Respond directly as The Clock to the latest student message.',
  ].join('\n');
}

function extractStatusAndMessage(err: unknown): { status: number; message: string } {
  const anyErr = err as { status?: number; statusCode?: number; message?: string };
  const rawStatus =
    typeof anyErr?.status === 'number'
      ? anyErr.status
      : typeof anyErr?.statusCode === 'number'
        ? anyErr.statusCode
        : 500;
  const rawMsg = typeof anyErr?.message === 'string' ? anyErr.message : '';

  if (rawStatus === 403 || rawMsg.includes('PERMISSION_DENIED') || rawMsg.includes('API_KEY_INVALID')) {
    return {
      status: 403,
      message: 'Please check that a valid Gemini API key is configured in Settings > Secrets.',
    };
  }
  if (rawStatus === 429 || rawMsg.includes('RESOURCE_EXHAUSTED')) {
    return {
      status: 429,
      message: 'The Clock is temporarily busy (rate limit reached). Please try again in a moment.',
    };
  }
  if (rawStatus >= 400 && rawStatus < 500) {
    return {
      status: rawStatus,
      message: 'Could not process that question. Please try rephrasing it.',
    };
  }
  return {
    status: 502,
    message: 'The Clock could not reach the AI service right now. Please try again shortly.',
  };
}

async function callGeminiWithRetry(
  ai: GoogleGenAI,
  input: string,
  systemInstruction: string,
): Promise<string> {
  let lastError: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input,
        system_instruction: systemInstruction,
        generation_config: {
          thinking_level: 'low',
        },
        store: false,
      });
      const text = interaction.output_text?.trim();
      if (!text) {
        throw new Error('Empty response received from model');
      }
      return text;
    } catch (err) {
      lastError = err;
      const anyErr = err as { status?: number };
      const status = typeof anyErr?.status === 'number' ? anyErr.status : 500;
      const isRetryable = status >= 500 || status === 429;
      if (!isRetryable || attempt === 1) break;
      await new Promise((resolve) => setTimeout(resolve, 600 * (attempt + 1)));
    }
  }
  throw lastError;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.post('/api/chat', async (req, res) => {
    try {
      const body = req.body as {
        message?: unknown;
        history?: unknown;
        context?: unknown;
      };

      const message = sanitizeText(body?.message, MAX_MESSAGE_LENGTH);
      if (!message) {
        res.status(400).json({ error: 'Please enter a question for The Clock.' });
        return;
      }

      const history: ChatHistoryItem[] = [];
      if (Array.isArray(body?.history)) {
        for (const entry of body.history.slice(-MAX_HISTORY_ITEMS)) {
          if (
            entry &&
            typeof entry === 'object' &&
            ((entry as { role?: unknown }).role === 'user' ||
              (entry as { role?: unknown }).role === 'assistant')
          ) {
            const text = sanitizeText((entry as { text?: unknown }).text, MAX_HISTORY_TEXT);
            if (text) {
              history.push({
                role: (entry as { role: 'user' | 'assistant' }).role,
                text,
              });
            }
          }
        }
      }

      const rawContext =
        body?.context && typeof body.context === 'object'
          ? (body.context as Record<string, unknown>)
          : undefined;
      const context: ChatContext | undefined = rawContext
        ? {
            activeView: sanitizeText(rawContext.activeView, 80),
            qualification: sanitizeText(rawContext.qualification, 80),
            selectedExam: sanitizeText(rawContext.selectedExam, 140),
            timerStatus: sanitizeText(rawContext.timerStatus, 80),
          }
        : undefined;

      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          error:
            'The Clock AI service is not configured yet. Please check Settings > Secrets to attach GEMINI_API_KEY.',
        });
        return;
      }

      const systemInstruction = buildSystemInstruction(context);
      const input = buildConversationInput(history, message);
      const reply = await callGeminiWithRetry(ai, input, systemInstruction);
      res.json({ reply });
    } catch (err) {
      const { status, message } = extractStatusAndMessage(err);
      res.status(status).json({ error: message });
    }
  });

  if (isProduction) {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ExamPath server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
