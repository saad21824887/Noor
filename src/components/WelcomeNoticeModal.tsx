import { useEffect } from 'react';
import { X } from 'lucide-react';
import { Language } from '../types/noor';
import { isRtlLanguage } from '../utils/i18n';

export const WELCOME_NOTICE_KEY = 'noor_welcome_notice_seen_v1';

interface WelcomeNoticeModalProps {
  open: boolean;
  language: Language;
  onDismiss: () => void;
}

export function WelcomeNoticeModal({ open, language, onDismiss }: WelcomeNoticeModalProps) {
  const rtl = isRtlLanguage(language);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onDismiss();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onDismiss]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/55 backdrop-blur-md no-print"
      role="dialog"
      aria-modal="true"
      aria-labelledby="noor-welcome-title"
      onClick={onDismiss}
    >
      <div
        dir={rtl ? 'rtl' : 'ltr'}
        className="relative w-full max-w-md liquid-glass-strong rounded-3xl p-7 sm:p-8 shadow-2xl border border-white/30 text-center space-y-5 noor-enter"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Close notice"
          className="absolute top-4 end-4 p-2 rounded-xl hover:bg-slate-900/10 dark:hover:bg-white/10 text-slate-500 cursor-pointer transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        <img
          src="/pwa-192x192.png"
          alt="Noor"
          className="w-16 h-16 rounded-2xl mx-auto shadow-lg"
        />

        <div className="space-y-3">
          <h2
            id="noor-welcome-title"
            className="font-display text-xl sm:text-2xl font-semibold leading-snug tracking-tight text-slate-900 dark:text-white"
          >
            Tired of ads in apps like Noor? It&apos;s enough. We have built Noor. No ads, just peace.
          </h2>
          <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            No pop-ups interrupting your prayer times, no banners beside the Quran, and no tracking following you around. Just accurate prayer schedules, verified Quran text, daily worship guides, and quiet learning tools that stay privately offline on your device whenever you need a calm moment of focus, reflection, and sincere remembrance.
          </p>
        </div>

        <button
          type="button"
          onClick={onDismiss}
          className="w-full py-3 rounded-2xl bg-[var(--noor-accent)] text-[var(--noor-accent-contrast)] text-sm font-medium shadow-sm hover:opacity-90 transition-opacity cursor-pointer"
        >
          Enter Noor
        </button>
      </div>
    </div>
  );
}
