import { useEffect, useRef, useState } from 'react';
import { MessageCircle, RotateCcw, Send, Square, X } from 'lucide-react';
import { Language } from '../types/noor';
import { isRtlLanguage } from '../utils/i18n';

interface AskNoorModalProps {
  open: boolean;
  language: Language;
  onClose: () => void;
}

interface QaItem {
  id: string;
  question: string;
  answer: string;
  status: 'streaming' | 'done' | 'error';
  elapsedMs?: number;
  error?: string;
}

const STARTER_PROMPTS = [
  'Compare Shafi‘i and Hanafi Asr times',
  'Explain Zakat Nisab simply',
  'Main themes of Surah Al-Kahf',
  'Draft a warm Eid Mubarak message',
];

const CLIENT_TIMEOUT_MS = 28000;

function renderInlineBold(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <span key={idx}>{part.replace(/\*/g, '')}</span>;
  });
}

function renderPlainOrSimpleRich(text: string) {
  const lines = text.split('\n');
  return lines.map((rawLine, idx) => {
    const trimmed = rawLine.trim();
    if (!trimmed) return <div key={idx} className="h-1" />;
    const cleanedHeading = trimmed.replace(/^#{1,4}\s+/, '');
    if (/^[*-]\s+/.test(cleanedHeading)) {
      return (
        <div key={idx} className="flex gap-2 ps-1">
          <span className="text-[var(--noor-accent)] shrink-0">•</span>
          <span>{renderInlineBold(cleanedHeading.replace(/^[*-]\s+/, ''))}</span>
        </div>
      );
    }
    return <p key={idx}>{renderInlineBold(cleanedHeading)}</p>;
  });
}

export function AskNoorModal({ open, language, onClose }: AskNoorModalProps) {
  const [input, setInput] = useState('');
  const [items, setItems] = useState<QaItem[]>([]);
  const [busy, setBusy] = useState(false);
  const [liveMs, setLiveMs] = useState(0);
  const abortRef = useRef<AbortController | null>(null);
  const startedRef = useRef<number>(0);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const rtl = isRtlLanguage(language);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  useEffect(() => {
    if (!busy) return;
    const id = setInterval(() => {
      setLiveMs(Date.now() - startedRef.current);
    }, 100);
    return () => clearInterval(id);
  }, [busy]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [items]);

  const stopStream = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setBusy(false);
  };

  const ask = async (rawQuestion: string) => {
    const question = rawQuestion.trim();
    if (!question || busy) return;

    const id = `qa_${Date.now()}`;
    setInput('');
    setBusy(true);
    startedRef.current = Date.now();
    setLiveMs(0);

    setItems((prev) => [
      ...prev,
      { id, question, answer: '', status: 'streaming' },
    ]);

    const controller = new AbortController();
    abortRef.current = controller;
    let timedOut = false;
    const clientTimer = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, CLIENT_TIMEOUT_MS);

    try {
      const response = await fetch('/api/ask-noor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question, language }),
        signal: controller.signal,
      });

      if (!response.ok) {
        let msg = `Request failed (${response.status})`;
        try {
          const errJson = (await response.json()) as { error?: string };
          if (errJson.error) msg = errJson.error;
        } catch {
          // ignore non-JSON body
        }
        setItems((prev) =>
          prev.map((it) =>
            it.id === id
              ? { ...it, status: 'error', error: msg, elapsedMs: Date.now() - startedRef.current }
              : it
          )
        );
        return;
      }

      if (!response.body) {
        throw new Error('No response stream received.');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let answer = '';
      let completed = false;
      let streamErr = '';
      let serverElapsed = 0;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split('\n\n');
        buffer = events.pop() ?? '';

        for (const chunk of events) {
          const line = chunk
            .split('\n')
            .find((l) => l.startsWith('data:'));
          if (!line) continue;
          const jsonStr = line.slice(5).trim();
          if (!jsonStr) continue;

          try {
            const payload = JSON.parse(jsonStr) as {
              type?: string;
              text?: string;
              error?: string;
              elapsedMs?: number;
            };
            if (payload.type === 'delta' && payload.text) {
              answer += payload.text;
              setItems((prev) =>
                prev.map((it) => (it.id === id ? { ...it, answer } : it))
              );
            } else if (payload.type === 'error' && payload.error) {
              streamErr = payload.error;
            } else if (payload.type === 'done') {
              completed = true;
              serverElapsed = payload.elapsedMs ?? 0;
            }
          } catch {
            // ignore malformed event fragment
          }
        }
      }

      const elapsedMs = serverElapsed || Date.now() - startedRef.current;
      if (streamErr) {
        setItems((prev) =>
          prev.map((it) =>
            it.id === id ? { ...it, answer, status: 'error', error: streamErr, elapsedMs } : it
          )
        );
      } else if (completed || answer) {
        setItems((prev) =>
          prev.map((it) => (it.id === id ? { ...it, answer, status: 'done', elapsedMs } : it))
        );
      } else {
        setItems((prev) =>
          prev.map((it) =>
            it.id === id
              ? { ...it, status: 'error', error: 'No response was returned. Please try again.', elapsedMs }
              : it
          )
        );
      }
    } catch (err) {
      const elapsedMs = Date.now() - startedRef.current;
      const msg = timedOut
        ? 'Timed out waiting for a reply within 30 seconds. Please try a shorter question.'
        : controller.signal.aborted
          ? 'Stopped.'
          : err instanceof Error
            ? err.message
            : 'Could not reach the assistant.';
      setItems((prev) =>
        prev.map((it) =>
          it.id === id
            ? {
                ...it,
                status: it.answer && !timedOut ? 'done' : 'error',
                error: it.answer && !timedOut ? undefined : msg,
                elapsedMs,
              }
            : it
        )
      );
    } finally {
      clearTimeout(clientTimer);
      abortRef.current = null;
      setBusy(false);
    }
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/55 backdrop-blur-sm no-print"
      role="dialog"
      aria-modal="true"
      aria-label="Ask Noor"
      onClick={onClose}
    >
      <div
        dir={rtl ? 'rtl' : 'ltr'}
        className="w-full max-w-2xl h-[82vh] max-h-[680px] liquid-glass-strong rounded-3xl flex flex-col overflow-hidden shadow-2xl border border-white/25"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-slate-900/10 dark:border-white/10">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-9 h-9 rounded-2xl bg-[var(--noor-accent)] text-[var(--noor-accent-contrast)] flex items-center justify-center shrink-0">
              <MessageCircle className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <h2 className="font-display text-base font-semibold truncate">Ask Noor</h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                Gemini 3.5 Flash Lite · Fast answers under 30 seconds
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {items.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  stopStream();
                  setItems([]);
                }}
                aria-label="Clear conversation"
                className="p-2 rounded-xl hover:bg-slate-900/5 dark:hover:bg-white/10 text-slate-500 cursor-pointer"
                title="Clear"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Ask Noor"
              className="p-2 rounded-xl hover:bg-slate-900/5 dark:hover:bg-white/10 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div ref={scrollRef} className="flex-1 overflow-y-auto p-5 space-y-4">
          {items.length === 0 && (
            <div className="space-y-4 py-4">
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Ask quick questions about Islamic concepts, fiqh differences, Zakat math, or drafting Eid greetings. Exact Quran ayahs and graded hadith remain in Noor&apos;s verified tabs — never generated here.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {STARTER_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => ask(prompt)}
                    className="text-start px-3.5 py-2.5 rounded-2xl bg-white/55 dark:bg-white/5 border border-slate-900/10 dark:border-white/10 hover:bg-white/85 dark:hover:bg-white/10 text-xs font-medium cursor-pointer transition-colors"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          )}

          {items.map((item) => (
            <div key={item.id} className="space-y-2.5 flex flex-col">
              <div className="ms-auto w-fit max-w-[85%] rounded-2xl bg-[var(--noor-accent)] text-[var(--noor-accent-contrast)] px-4 py-2.5 text-sm">
                {item.question}
              </div>

              <div className="me-auto w-fit max-w-[92%] rounded-2xl bg-white/75 dark:bg-white/5 border border-slate-900/10 dark:border-white/10 px-4 py-3 space-y-2">
                {item.answer ? (
                  <div className="text-sm leading-relaxed space-y-1.5 text-slate-800 dark:text-slate-100">
                    {renderPlainOrSimpleRich(item.answer)}
                  </div>
                ) : item.status === 'streaming' ? (
                  <p className="text-xs text-slate-500">
                    Answering... <span className="font-mono-num">{(liveMs / 1000).toFixed(1)}s</span>
                  </p>
                ) : null}

                {item.status === 'error' && item.error && (
                  <p className="text-xs text-rose-600 dark:text-rose-400">{item.error}</p>
                )}

                {item.status !== 'streaming' && item.elapsedMs !== undefined && (
                  <div className="text-[10px] font-mono-num text-slate-400 pt-1 border-t border-slate-900/5 dark:border-white/5">
                    {(item.elapsedMs / 1000).toFixed(1)}s · gemini-3.5-flash-lite
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            ask(input);
          }}
          className="p-4 border-t border-slate-900/10 dark:border-white/10 space-y-2"
        >
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              maxLength={2000}
              placeholder="Ask a question..."
              aria-label="Ask Noor question"
              className="flex-1 px-4 py-2.5 text-sm rounded-2xl bg-white/70 dark:bg-white/5 border border-slate-900/10 dark:border-white/10 outline-none focus:border-[var(--noor-accent)]"
            />
            {busy ? (
              <button
                type="button"
                onClick={stopStream}
                aria-label="Stop response"
                className="p-2.5 rounded-2xl bg-rose-600 text-white cursor-pointer shrink-0"
              >
                <Square className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="submit"
                disabled={!input.trim()}
                aria-label="Send question"
                className="p-2.5 rounded-2xl bg-[var(--noor-accent)] text-[var(--noor-accent-contrast)] disabled:opacity-40 cursor-pointer shrink-0"
              >
                <Send className="w-4 h-4" />
              </button>
            )}
          </div>
          <p className="text-[10px] text-slate-500 dark:text-slate-400 px-1">
            Educational summaries only — verify rulings with a scholar and read exact Quran &amp; hadith text inside Noor&apos;s verified tabs.
          </p>
        </form>
      </div>
    </div>
  );
}
