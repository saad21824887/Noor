import { useEffect, useState } from 'react';
import { AppIconId, AppSettings, ColorMode, Language, LayoutMode, NoorState, TextScale, ThemeColor } from '../types/noor';
import { BrandIcon } from './AppIcons';
import { PWAInstallButton } from './PWAInstallButton';
import { clearAllLocalData, getCacheCount } from '../utils/storage';

export function MoreSettings({
  state,
  onUpdateSettings,
  onReplaceState,
  onResetAll,
}: {
  state: NoorState;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onReplaceState: (next: NoorState) => void;
  onResetAll: () => void;
}) {
  const { settings } = state;
  const [cacheCount, setCacheCount] = useState(0);
  const [statusMsg, setStatusMsg] = useState('');

  useEffect(() => {
    getCacheCount().then(setCacheCount);
  }, []);

  const exportBackup = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `noor-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMsg('Backup JSON downloaded to your device.');
  };

  const importBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as NoorState;
        if (parsed.settings && parsed.profiles?.length) {
          onReplaceState(parsed);
          setStatusMsg('Backup restored successfully.');
        } else {
          setStatusMsg('Invalid backup file format.');
        }
      } catch {
        setStatusMsg('Could not parse JSON backup file.');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-6">
      <section className="liquid-glass rounded-3xl p-6 space-y-5">
        <h2 className="font-display text-lg font-semibold">Appearance, Device Layout & Language</h2>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 text-xs">
          <label className="space-y-1.5">
            <span className="text-slate-500">Device Version (Tab / Mobile / PC)</span>
            <select
              value={settings.layoutMode}
              onChange={(e) => onUpdateSettings({ layoutMode: e.target.value as LayoutMode })}
              className="w-full px-3 py-2 rounded-xl bg-white/60 dark:bg-white/5 border border-slate-900/10 dark:border-white/10"
            >
              <option value="auto" className="text-slate-900">Auto (responsive)</option>
              <option value="mobile" className="text-slate-900">Mobile Version</option>
              <option value="tablet" className="text-slate-900">Tab (Tablet) Version</option>
              <option value="pc" className="text-slate-900">PC (Desktop) Version</option>
            </select>
          </label>

          <label className="space-y-1.5">
            <span className="text-slate-500">Language & Layout Direction</span>
            <select
              value={settings.language}
              onChange={(e) => onUpdateSettings({ language: e.target.value as Language })}
              className="w-full px-3 py-2 rounded-xl bg-white/60 dark:bg-white/5 border border-slate-900/10 dark:border-white/10"
            >
              <option value="en" className="text-slate-900">English (LTR)</option>
              <option value="ur" className="text-slate-900">اردو — Urdu (RTL)</option>
              <option value="ar" className="text-slate-900">العربية — Arabic (RTL)</option>
            </select>
          </label>

          <label className="space-y-1.5">
            <span className="text-slate-500">Color Mode</span>
            <select
              value={settings.colorMode}
              onChange={(e) => onUpdateSettings({ colorMode: e.target.value as ColorMode })}
              className="w-full px-3 py-2 rounded-xl bg-white/60 dark:bg-white/5 border border-slate-900/10 dark:border-white/10"
            >
              <option value="light" className="text-slate-900">Light</option>
              <option value="dark" className="text-slate-900">Dark</option>
              <option value="system" className="text-slate-900">Follow system</option>
            </select>
          </label>

          <label className="space-y-1.5">
            <span className="text-slate-500">Theme Accent</span>
            <select
              value={settings.theme}
              onChange={(e) => onUpdateSettings({ theme: e.target.value as ThemeColor })}
              className="w-full px-3 py-2 rounded-xl bg-white/60 dark:bg-white/5 border border-slate-900/10 dark:border-white/10"
            >
              <option value="emerald" className="text-slate-900">Emerald Oasis</option>
              <option value="sapphire" className="text-slate-900">Sapphire Night</option>
              <option value="amber" className="text-slate-900">Desert Amber</option>
              <option value="rose" className="text-slate-900">Rose Limestone</option>
              <option value="slate" className="text-slate-900">Quiet Slate</option>
            </select>
          </label>

          <label className="space-y-1.5">
            <span className="text-slate-500">Text Size (Accessibility)</span>
            <select
              value={settings.textScale}
              onChange={(e) => onUpdateSettings({ textScale: e.target.value as TextScale })}
              className="w-full px-3 py-2 rounded-xl bg-white/60 dark:bg-white/5 border border-slate-900/10 dark:border-white/10"
            >
              <option value="normal" className="text-slate-900">Normal (100%)</option>
              <option value="large" className="text-slate-900">Large (112%)</option>
              <option value="xlarge" className="text-slate-900">Extra Large (125%)</option>
            </select>
          </label>

          <label className="space-y-1.5">
            <span className="text-slate-500">Currency & Hijri Offset</span>
            <div className="flex gap-2">
              <input
                type="text"
                maxLength={4}
                aria-label="Currency symbol"
                value={settings.currencySymbol}
                onChange={(e) => onUpdateSettings({ currencySymbol: e.target.value || '$' })}
                className="w-16 px-2 py-2 rounded-xl bg-white/60 dark:bg-white/5 border border-slate-900/10 dark:border-white/10"
              />
              <input
                type="number"
                min={-3}
                max={3}
                aria-label="Hijri offset days"
                value={settings.hijriOffset}
                onChange={(e) => onUpdateSettings({ hijriOffset: Number(e.target.value) || 0 })}
                className="flex-1 px-2 py-2 rounded-xl bg-white/60 dark:bg-white/5 border border-slate-900/10 dark:border-white/10 font-mono-num"
              />
            </div>
          </label>
        </div>

        {/* Selectable App Icons */}
        <div className="space-y-2 pt-3 border-t border-slate-900/10 dark:border-white/10">
          <span className="text-xs text-slate-500 block">App Icon Style</span>
          <div className="flex flex-wrap gap-2">
            {(['crescent', 'arch', 'star', 'minimal'] as AppIconId[]).map((ic) => (
              <button
                key={ic}
                type="button"
                onClick={() => onUpdateSettings({ appIcon: ic })}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-2xl border text-xs capitalize cursor-pointer ${
                  settings.appIcon === ic
                    ? 'bg-[var(--noor-accent)] text-[var(--noor-accent-contrast)] border-transparent'
                    : 'bg-white/45 dark:bg-white/5 border-slate-900/10 dark:border-white/10'
                }`}
              >
                <BrandIcon icon={ic} className="w-4 h-4" />
                {ic}
              </button>
            ))}
          </div>
        </div>

        {/* Accessibility & Time Format Toggles */}
        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4 pt-3 border-t border-slate-900/10 dark:border-white/10 text-xs">
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={settings.skyGradientEnabled} onChange={(e) => onUpdateSettings({ skyGradientEnabled: e.target.checked })} className="accent-[var(--noor-accent)]" />
            <span>Dynamic sky gradients</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={settings.reduceTransparency} onChange={(e) => onUpdateSettings({ reduceTransparency: e.target.checked })} className="accent-[var(--noor-accent)]" />
            <span>Reduce transparency</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={settings.reduceMotion} onChange={(e) => onUpdateSettings({ reduceMotion: e.target.checked })} className="accent-[var(--noor-accent)]" />
            <span>Reduce motion</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={settings.use24Hour} onChange={(e) => onUpdateSettings({ use24Hour: e.target.checked })} className="accent-[var(--noor-accent)]" />
            <span>24-hour clock</span>
          </label>
        </div>

        {/* Customize Home Sections */}
        <div className="space-y-2 pt-3 border-t border-slate-900/10 dark:border-white/10">
          <span className="text-xs text-slate-500 block">Customize Home Screen Sections</span>
          <div className="flex flex-wrap gap-3 text-xs">
            {settings.homeSections.map((sec) => (
              <label key={sec.id} className="flex items-center gap-1.5 cursor-pointer capitalize">
                <input
                  type="checkbox"
                  checked={sec.visible}
                  onChange={() =>
                    onUpdateSettings({
                      homeSections: settings.homeSections.map((s) => (s.id === sec.id ? { ...s, visible: !s.visible } : s)),
                    })
                  }
                  className="accent-[var(--noor-accent)]"
                />
                <span>{sec.id.replace(/([A-Z])/g, ' $1')}</span>
              </label>
            ))}
          </div>
        </div>
      </section>

      {/* Installable App (PWA) */}
      <section className="liquid-glass rounded-3xl p-6">
        <PWAInstallButton variant="settings" />
      </section>

      {/* Backup, Restore, Export & Delete */}
      <section className="liquid-glass rounded-3xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-semibold">Privacy, Offline Cache & Backup</h2>
            <p className="text-xs text-slate-500">
              All records stay strictly on this device. Cached verified texts in IndexedDB: <strong className="font-mono-num">{cacheCount}</strong>
            </p>
          </div>
        </div>
        {statusMsg && <p className="text-xs text-[var(--noor-accent)]">{statusMsg}</p>}
        <div className="flex flex-wrap gap-3">
          <button type="button" onClick={exportBackup} className="px-4 py-2 text-xs font-medium rounded-xl bg-[var(--noor-accent)] text-[var(--noor-accent-contrast)] cursor-pointer">
            Export JSON Backup
          </button>
          <label className="px-4 py-2 text-xs font-medium rounded-xl bg-white/50 dark:bg-white/5 border border-slate-900/10 dark:border-white/10 cursor-pointer">
            Restore Backup
            <input type="file" accept="application/json" onChange={importBackup} className="sr-only" />
          </label>
          <button
            type="button"
            onClick={() => {
              clearAllLocalData();
              onResetAll();
              setCacheCount(0);
              setStatusMsg('All local data and offline caches cleared.');
            }}
            className="px-4 py-2 text-xs font-medium rounded-xl border border-rose-500/40 text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
          >
            Delete all local data
          </button>
        </div>
      </section>
    </div>
  );
}
