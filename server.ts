import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';
const REQUEST_TIMEOUT_MS = 25000;
const MODEL_ID = 'gemini-3.5-flash-lite';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: { 'User-Agent': 'aistudio-build' },
  },
});

const LANG_LABEL: Record<string, string> = {
  en: 'English',
  ur: 'Urdu',
  ar: 'Arabic',
};

function buildSystemInstruction(language: string): string {
  const targetLang = LANG_LABEL[language] ?? 'English';
  return [
    `You are Noor's fast, respectful educational assistant. Respond clearly and concisely in ${targetLang}.`,
    'Aim for a crisp, helpful answer in under 140 words unless the user explicitly requests a detailed breakdown.',
    'Write in clean plain text (no Markdown symbols like **, *, or #).',
    'Core integrity rules:',
    '1. Never invent, alter, or quote verbatim Quran ayahs, hadith chains/texts, or duas from memory; instead summarize the concept and point the user to Noor’s verified Quran or Graded Hadith tabs for exact referenced text.',
    '2. Never issue personal fatwas or binding religious rulings. Summarize mainstream Sunni scholarly positions neutrally (noting Hanafi/Shafi‘i/Maliki/Hanbali differences where helpful) and recommend consulting a qualified local scholar for personal rulings.',
    '3. Respect Noor’s text-only approach: never suggest azan audio or Quran recitation audio features.',
  ].join('\n');
}

function formatApiError(err: unknown): { status: number; message: string } {
  const msg = err instanceof Error ? err.message : String(err);
  const lower = msg.toLowerCase();
  if (lower.includes('abort') || lower.includes('timeout')) {
    return { status: 504, message: 'The response took too long (over 25 seconds). Please try a shorter question.' };
  }
  if (lower.includes('429') || lower.includes('quota') || lower.includes('rate')) {
    return { status: 429, message: 'Rate limit reached. Please wait a moment and try again.' };
  }
  if (lower.includes('api key') || lower.includes('401') || lower.includes('403') || lower.includes('unauthorized')) {
    return { status: 500, message: 'Assistant service authentication failed. Please check the configured key in Settings > Secrets.' };
  }
  return { status: 502, message: `Assistant error: ${msg.slice(0, 220)}` };
}

function sendSse(res: Response, payload: Record<string, unknown>): void {
  if (!res.writableEnded) {
    res.write(`data: ${JSON.stringify(payload)}\n\n`);
  }
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, model: MODEL_ID, configured: Boolean(process.env.GEMINI_API_KEY) });
  });

  app.post('/api/ask-noor', async (req: Request, res: Response) => {
    const body = req.body as { question?: unknown; language?: unknown } | undefined;
    const question = typeof body?.question === 'string' ? body.question.trim() : '';
    const language = typeof body?.language === 'string' && body.language in LANG_LABEL ? body.language : 'en';

    if (!question) {
      res.status(400).json({ error: 'Please enter a question.' });
      return;
    }
    if (question.length > 2000) {
      res.status(400).json({ error: 'Please keep your question under 2,000 characters.' });
      return;
    }
    if (!process.env.GEMINI_API_KEY) {
      res.status(500).json({ error: 'GEMINI_API_KEY is not configured in Settings > Secrets.' });
      return;
    }

    const startedAt = Date.now();
    const controller = new AbortController();
    let timedOut = false;
    const timeoutId = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, REQUEST_TIMEOUT_MS);

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();

    const onClose = () => {
      if (!res.writableEnded) {
        controller.abort();
      }
    };
    res.on('close', onClose);

    try {
      sendSse(res, { type: 'meta', model: MODEL_ID, startedAt });

      const stream = await ai.interactions.create(
        {
          model: MODEL_ID,
          input: question,
          system_instruction: buildSystemInstruction(language),
          generation_config: {
            thinking_level: 'minimal',
          },
          stream: true,
          store: false,
        },
        { signal: controller.signal }
      );

      let emittedAny = false;
      for await (const event of stream) {
        if (controller.signal.aborted) break;
        if (event.event_type === 'step.delta' && event.delta?.type === 'text' && event.delta.text) {
          emittedAny = true;
          sendSse(res, { type: 'delta', text: event.delta.text });
        }
      }

      if (timedOut) {
        sendSse(res, {
          type: 'error',
          error: 'The response took longer than 25 seconds and was stopped so you are not kept waiting. Please try again.',
        });
      } else if (!emittedAny && !controller.signal.aborted) {
        sendSse(res, {
          type: 'error',
          error: 'No answer was returned. Please try rephrasing your question.',
        });
      } else if (!controller.signal.aborted) {
        sendSse(res, { type: 'done', elapsedMs: Date.now() - startedAt, model: MODEL_ID });
      }
    } catch (err) {
      if (timedOut) {
        sendSse(res, {
          type: 'error',
          error: 'The response took longer than 25 seconds and was stopped so you are not kept waiting. Please try again.',
        });
      } else if (!controller.signal.aborted) {
        const formatted = formatApiError(err);
        sendSse(res, { type: 'error', error: formatted.message });
      }
    } finally {
      clearTimeout(timeoutId);
      res.off('close', onClose);
      if (!res.writableEnded) {
        res.end();
      }
    }
  });

  if (IS_PROD) {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.use((req: Request, res: Response, next) => {
      if (req.path.startsWith('/api/')) {
        res.status(404).json({ error: 'API route not found.' });
        return;
      }
      if (req.method !== 'GET') {
        next();
        return;
      }
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(503).send('Production build not found. Run npm run build first.');
      }
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Noor server running on http://0.0.0.0:${PORT} (${IS_PROD ? 'production' : 'development'})`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Noor server:', err);
  process.exit(1);
});
