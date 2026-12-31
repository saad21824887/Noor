import { useState } from 'react';
import { Check, Download, Share, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export function PWAInstallButton({ variant = 'button' }: { variant?: 'button' | 'sidebar' | 'settings' }) {
  const { canPrompt, isInstalled, isIOS, promptInstall } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled && variant !== 'settings') {
    return null;
  }

  const handleClick = async () => {
    if (canPrompt) {
      await promptInstall();
      return;
    }
    setShowGuide(true);
  };

  if (variant === 'settings') {
    return (
      <>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <img
              src="/pwa-192x192.png"
              alt="Noor app icon"
              className="w-14 h-14 rounded-2xl shadow-md shrink-0"
            />
            <div>
              <h2 className="font-display text-lg font-semibold">Install Noor App</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {isInstalled
                  ? 'Noor is installed on this device and opens in standalone mode.'
                  : 'Add Noor to your home screen, dock, or desktop with its own icon for quick offline access.'}
              </p>
            </div>
          </div>

          {isInstalled ? (
            <span className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-xl bg-[var(--noor-accent-soft)] text-[var(--noor-accent)]">
              <Check className="w-4 h-4" />
              Installed
            </span>
          ) : (
            <button
              type="button"
              onClick={handleClick}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium rounded-xl bg-[var(--noor-accent)] text-[var(--noor-accent-contrast)] hover:opacity-90 transition-opacity cursor-pointer whitespace-nowrap"
            >
              <Download className="w-4 h-4" />
              Install Noor
            </button>
          )}
        </div>

        {showGuide && (
          <InstallGuideModal
            isIOS={isIOS}
            onClose={() => setShowGuide(false)}
          />
        )}
      </>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={
          variant === 'sidebar'
            ? 'w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl bg-[var(--noor-accent-soft)] text-[var(--noor-accent)] border border-[var(--noor-accent)]/20 text-xs font-medium cursor-pointer hover:opacity-90 transition-opacity'
            : 'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--noor-accent-soft)] text-[var(--noor-accent)] text-xs font-medium cursor-pointer whitespace-nowrap shrink-0'
        }
      >
        <Download className="w-3.5 h-3.5" />
        <span>Install app</span>
      </button>
      {showGuide && <InstallGuideModal isIOS={isIOS} onClose={() => setShowGuide(false)} />}
    </>
  );
}

function InstallGuideModal({ isIOS, onClose }: { isIOS: boolean; onClose: () => void }) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="How to install Noor"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm liquid-glass-strong rounded-3xl p-6 space-y-4 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <img src="/pwa-192x192.png" alt="Noor app icon" className="w-11 h-11 rounded-xl shadow" />
            <div>
              <h3 className="font-display text-base font-semibold">Install Noor</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">Standalone app with offline cache</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close install instructions"
            className="p-1.5 rounded-lg hover:bg-slate-900/10 dark:hover:bg-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {isIOS ? (
          <ol className="text-xs text-slate-600 dark:text-slate-300 space-y-2.5 list-decimal list-inside">
            <li className="flex items-center gap-1.5">
              <span>Tap the</span>
              <Share className="w-3.5 h-3.5 inline text-[var(--noor-accent)]" />
              <strong>Share</strong>
              <span>button in Safari.</span>
            </li>
            <li>Scroll down and tap <strong>Add to Home Screen</strong>.</li>
            <li>Tap <strong>Add</strong> to launch Noor with its emerald crescent icon.</li>
          </ol>
        ) : (
          <ol className="text-xs text-slate-600 dark:text-slate-300 space-y-2.5 list-decimal list-inside">
            <li>Open your browser menu (⋮ or address bar install icon).</li>
            <li>Choose <strong>Install Noor</strong> or <strong>Add to Home Screen / Apps</strong>.</li>
            <li>Noor opens in its own window with offline support and no browser bars.</li>
          </ol>
        )}

        <button
          type="button"
          onClick={onClose}
          className="w-full py-2.5 rounded-xl bg-[var(--noor-accent)] text-[var(--noor-accent-contrast)] text-xs font-medium cursor-pointer"
        >
          Got it
        </button>
      </div>
    </div>
  );
}
