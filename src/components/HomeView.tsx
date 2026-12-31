import { useEffect, useState } from 'react';
import { BookOpen, Check, Compass, Moon, Plus, Sun, Calculator, Calendar, Clock, Sparkles } from 'lucide-react';
import { AppSettings, AppTab, PrayerTimesResult, SkyPhase, UserProfile } from '../types/noor';
import { CALC_METHODS, formatCountdown, formatPrayerClock, getNextPrayer } from '../utils/prayerTimes';
import { gregorianToHijri } from '../utils/hijri';
import { DAILY_AYAH_KEYS } from '../data/surahs';
import { fetchVerifiedAyah } from '../utils/verifiedApi';
import { todayKey } from '../utils/storage';
import { getTranslations } from '../utils/i18n';

interface HomeViewProps {
  settings: AppSettings;
  profile: UserProfile;
  prayerTimes: PrayerTimesResult;
  skyPhase: SkyPhase;
  now: Date;
  compact: boolean;
  onNavigate: (tab: AppTab, extra?: { surah?: number; worshipSection?: string; moreSection?: string; learnSection?: string }) => void;
  onUpdateProfile: (fn: (p: UserProfile) => UserProfile) => void;
}

const DAWN_HERO = '/src/assets/images/dawn_arch_sky_1798726794559.jpg';

export function HomeView({ settings, profile, prayerTimes, skyPhase, now, compact, onNavigate, onUpdateProfile }: HomeViewProps) {
  const t = getTranslations(settings.language);
  const next = getNextPrayer(now, prayerTimes);
  const hijri = gregorianToHijri(now, settings.hijriOffset);
  const tKey = todayKey();
  const todayPrayers = profile.prayerLog[tKey] ?? { fajr: false, dhuhr: false, asr: false, maghrib: false, isha: false };

  const [ayah, setAyah] = useState<{ arabic: string; en: string; ur: string; reference: string } | null>(null);
  const [ayahState, setAyahState] = useState<'loading' | 'ready' | 'offline'>('loading');
  const [newCheck, setNewCheck] = useState('');

  const dayOfYear = Math.floor((now.getTime() - new Date(now.getFullYear(), 0, 0).getTime()) / 86400000);
  const dailyKey = DAILY_AYAH_KEYS[dayOfYear % DAILY_AYAH_KEYS.length];

  const loadDailyAyah = () => {
    setAyahState('loading');
    fetchVerifiedAyah(dailyKey)
      .then((res) => {
        setAyah(res);
        setAyahState('ready');
      })
      .catch(() => setAyahState('offline'));
  };

  useEffect(() => {
    loadDailyAyah();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dailyKey]);

  const fmt = (d: Date) => formatPrayerClock(d, settings.location.ianaTz, settings.location.tzOffsetMinutes, settings.use24Hour);

  const isVisible = (id: string) => settings.homeSections.find((s) => s.id === id)?.visible ?? true;

  const prayerRows: Array<{ key: 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha'; label: string; time: Date; logged: boolean }> = [
    { key: 'fajr', label: t.fajr, time: prayerTimes.fajr, logged: todayPrayers.fajr },
    { key: 'dhuhr', label: t.dhuhr, time: prayerTimes.dhuhr, logged: todayPrayers.dhuhr },
    { key: 'asr', label: t.asr, time: prayerTimes.asr, logged: todayPrayers.asr },
    { key: 'maghrib', label: t.maghrib, time: prayerTimes.maghrib, logged: todayPrayers.maghrib },
    { key: 'isha', label: t.isha, time: prayerTimes.isha, logged: todayPrayers.isha },
  ];

  const togglePrayer = (key: 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha') => {
    onUpdateProfile((p) => {
      const existing = p.prayerLog[tKey] ?? { fajr: false, dhuhr: false, asr: false, maghrib: false, isha: false };
      return {
        ...p,
        prayerLog: {
          ...p.prayerLog,
          [tKey]: { ...existing, [key]: !existing[key] },
        },
      };
    });
  };

  const addChecklist = (e: React.FormEvent) => {
    e.preventDefault();
    const text = newCheck.trim();
    if (!text) return;
    onUpdateProfile((p) => ({
      ...p,
      customChecklist: [...p.customChecklist, { id: `c_${Date.now()}`, text, done: false }],
    }));
    setNewCheck('');
  };

  const completedCount = prayerRows.filter((r) => r.logged).length;

  return (
    <div className="space-y-6 noor-enter">
      {/* Hero Banner with measured scrim and real architectural photography */}
      {isVisible('nextPrayer') && (
        <section className="relative rounded-3xl overflow-hidden shadow-lg min-h-[260px] flex flex-col justify-between p-6 md:p-8 text-white">
          <img
            src={DAWN_HERO}
            alt="Serene limestone arch looking toward a calm dawn sky over a reflection pool"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/88 via-slate-950/52 to-slate-950/38" />

          <div className="relative z-10 flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs md:text-sm text-white/85 tracking-wide truncate">
                {settings.location.name}, {settings.location.country} · {hijri.day} {hijri.monthName} {hijri.year} AH
              </p>
              <p className="text-xs text-white/70 mt-0.5 capitalize truncate">
                {skyPhase} sky · {CALC_METHODS[settings.method].name} · {settings.school === 'hanafi' ? 'Hanafi' : 'Shafi‘i'} Asr
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('worship', { worshipSection: 'timetable' })}
              className="px-3.5 py-2 text-xs font-medium rounded-full bg-white/15 hover:bg-white/25 backdrop-blur-md border border-white/25 text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t.timetable}
            </button>
          </div>

          <div className="relative z-10 mt-6 flex flex-col xl:flex-row xl:items-end justify-between gap-5">
            <div className="shrink-0">
              <p className="text-xs md:text-sm text-white/80">{t.nextPrayer}</p>
              <div className="flex items-baseline gap-2.5 sm:gap-4 mt-1 flex-wrap">
                <h1 className="font-display text-3xl sm:text-4xl md:text-5xl font-semibold tracking-tight">{next.name}</h1>
                <span className="font-mono-num text-lg sm:text-2xl md:text-3xl text-white/95 whitespace-nowrap">{fmt(next.time)}</span>
              </div>
              <p className="font-mono-num text-sm text-teal-200 mt-1.5">
                {formatCountdown(next.remainingMs)} remaining
              </p>
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 w-full xl:w-auto xl:shrink-0">
              {[
                { label: t.fajr, time: prayerTimes.fajr, key: 'fajr' },
                { label: t.sunrise, time: prayerTimes.sunrise, key: 'sunrise' },
                { label: t.dhuhr, time: prayerTimes.dhuhr, key: 'dhuhr' },
                { label: t.asr, time: prayerTimes.asr, key: 'asr' },
                { label: t.maghrib, time: prayerTimes.maghrib, key: 'maghrib' },
                { label: t.isha, time: prayerTimes.isha, key: 'isha' },
              ].map((item) => {
                const isNext = next.key === item.key;
                return (
                  <div
                    key={item.key}
                    className={`min-w-0 rounded-2xl px-2.5 py-2.5 backdrop-blur-md border transition-colors overflow-hidden ${
                      isNext
                        ? 'bg-white/25 border-white/55 text-white'
                        : 'bg-slate-950/38 border-white/15 text-white/85'
                    }`}
                  >
                    <div className="text-[11px] opacity-80 truncate">{item.label}</div>
                    <div className="font-mono-num text-[11px] md:text-xs font-medium mt-0.5 whitespace-nowrap">{fmt(item.time)}</div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* Main 2-column grid on Tablet/PC */}
      <div className={`grid gap-6 ${compact ? 'grid-cols-1' : 'grid-cols-1 lg:grid-cols-12'}`}>
        {/* Left primary column */}
        <div className={`${compact ? '' : 'lg:col-span-7'} space-y-6`}>
          {/* Prayer log row */}
          <section className="liquid-glass rounded-3xl p-5 md:p-6">
            <div className="flex items-center justify-between gap-4 mb-4">
              <div>
                <h2 className="font-display text-lg font-semibold">Today&apos;s Five Prayers</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {completedCount} of 5 logged · Tap to record
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('more', { moreSection: 'trackers' })}
                className="text-xs font-medium text-[var(--noor-accent)] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                View charts
              </button>
            </div>

            <div className="grid grid-cols-5 gap-2">
              {prayerRows.map((row) => (
                <button
                  key={row.key}
                  type="button"
                  onClick={() => togglePrayer(row.key)}
                  aria-pressed={row.logged}
                  className={`flex flex-col items-center justify-center min-h-[72px] rounded-2xl border transition-all cursor-pointer p-2 ${
                    row.logged
                      ? 'bg-[var(--noor-accent)] text-[var(--noor-accent-contrast)] border-transparent shadow-sm'
                      : 'bg-white/40 dark:bg-white/5 border-slate-900/10 dark:border-white/10 hover:bg-white/70 dark:hover:bg-white/10'
                  }`}
                >
                  <span className="text-xs font-medium">{row.label}</span>
                  <span className="font-mono-num text-[11px] opacity-80 mt-0.5">{fmt(row.time).replace(/ (AM|PM)/, '')}</span>
                  {row.logged && <Check className="w-3.5 h-3.5 mt-1" />}
                </button>
              ))}
            </div>
          </section>

          {/* Daily Ayah (verified text-only from Al-Quran Cloud) */}
          {isVisible('dailyAyah') && (
            <section className="liquid-glass rounded-3xl p-5 md:p-6">
              <div className="flex items-center justify-between gap-4 mb-4">
                <h2 className="font-display text-lg font-semibold">{t.dailyAyah}</h2>
                <button
                  type="button"
                  onClick={() => {
                    const surah = Number(dailyKey.split(':')[0]);
                    onNavigate('quran', { surah });
                  }}
                  className="text-xs font-medium text-[var(--noor-accent)] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {t.openQuran}
                </button>
              </div>

              {ayahState === 'loading' && (
                <p className="text-sm text-slate-500 py-4">{t.loading}</p>
              )}

              {ayahState === 'offline' && (
                <div className="py-3 space-y-2">
                  <p className="text-sm text-slate-600 dark:text-slate-300">{t.offlineFallback}</p>
                  <button
                    type="button"
                    onClick={loadDailyAyah}
                    className="px-4 py-2 text-xs font-medium rounded-xl bg-[var(--noor-accent)] text-[var(--noor-accent-contrast)] cursor-pointer"
                  >
                    {t.retry}
                  </button>
                </div>
              )}

              {ayahState === 'ready' && ayah && (
                <div className="space-y-4">
                  <p dir="rtl" lang="ar" className="font-arabic text-2xl md:text-3xl text-right leading-[2.2]">
                    {ayah.arabic}
                  </p>
                  <p className="text-sm md:text-base leading-relaxed text-slate-700 dark:text-slate-200">
                    {ayah.en}
                  </p>
                  <p dir="rtl" lang="ur" className="font-urdu text-base text-right text-slate-600 dark:text-slate-300">
                    {ayah.ur}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-900/10 dark:border-white/10">
                    {ayah.reference}
                  </p>
                </div>
              )}
            </section>
          )}

          {/* Quick Tools */}
          {isVisible('quickTools') && (
            <section className="liquid-glass rounded-3xl p-5 md:p-6">
              <h2 className="font-display text-lg font-semibold mb-4">{t.quickTools}</h2>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  { label: t.openQuran, icon: BookOpen, action: () => onNavigate('quran') },
                  { label: t.qibla, icon: Compass, action: () => onNavigate('worship', { worshipSection: 'qibla' }) },
                  { label: t.tasbih, icon: Sparkles, action: () => onNavigate('worship', { worshipSection: 'tasbih' }) },
                  { label: t.calculators, icon: Calculator, action: () => onNavigate('more', { moreSection: 'calculators' }) },
                ].map((tool) => (
                  <button
                    key={tool.label}
                    type="button"
                    onClick={tool.action}
                    className="flex flex-col items-start gap-2.5 p-4 rounded-2xl bg-white/50 dark:bg-white/5 border border-slate-900/5 dark:border-white/10 hover:bg-white/80 dark:hover:bg-white/10 transition-colors text-start cursor-pointer min-h-[84px]"
                  >
                    <tool.icon className="w-5 h-5 text-[var(--noor-accent)]" />
                    <span className="text-sm font-medium">{tool.label}</span>
                  </button>
                ))}
              </div>
            </section>
          )}
        </div>

        {/* Right secondary column */}
        <div className={`${compact ? '' : 'lg:col-span-5'} space-y-6`}>
          {/* Night, Ishraq & Forbidden times */}
          {isVisible('nightTimes') && (
            <section className="liquid-glass rounded-3xl p-5 md:p-6 space-y-4">
              <h2 className="font-display text-lg font-semibold flex items-center gap-2">
                <Clock className="w-4 h-4 text-[var(--noor-accent)]" />
                Sunnah & Forbidden Windows
              </h2>
              <div className="grid grid-cols-3 gap-2.5">
                <div className="p-3 rounded-2xl bg-white/45 dark:bg-white/5">
                  <div className="flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                    <Sun className="w-3.5 h-3.5" /> {t.ishraq}
                  </div>
                  <div className="font-mono-num text-sm font-semibold mt-1">{fmt(prayerTimes.ishraq)}</div>
                </div>
                <div className="p-3 rounded-2xl bg-white/45 dark:bg-white/5">
                  <div className="flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                    <Moon className="w-3.5 h-3.5" /> {t.midnight}
                  </div>
                  <div className="font-mono-num text-sm font-semibold mt-1">{fmt(prayerTimes.midnight)}</div>
                </div>
                <div className="p-3 rounded-2xl bg-white/45 dark:bg-white/5">
                  <div className="flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                    <Moon className="w-3.5 h-3.5" /> {t.tahajjud}
                  </div>
                  <div className="font-mono-num text-sm font-semibold mt-1">{fmt(prayerTimes.tahajjud)}</div>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-900/10 dark:border-white/10">
                <p className="text-xs font-medium text-slate-600 dark:text-slate-300 mb-2">{t.forbiddenTimes}</p>
                <div className="space-y-1.5">
                  {prayerTimes.forbidden.map((f) => (
                    <div key={f.label} className="flex items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-300">
                      <span>{f.label}</span>
                      <span className="font-mono-num whitespace-nowrap">{fmt(f.start)} – {fmt(f.end)}</span>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          )}

          {/* Custom daily checklist */}
          {isVisible('checklist') && (
            <section className="liquid-glass rounded-3xl p-5 md:p-6 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-semibold">{t.dailyChecklist}</h2>
                <span className="text-xs text-slate-500 font-mono-num">
                  {profile.customChecklist.filter((c) => c.done).length}/{profile.customChecklist.length}
                </span>
              </div>

              <div className="divide-y divide-slate-900/5 dark:divide-white/5">
                {profile.customChecklist.map((item) => (
                  <label
                    key={item.id}
                    className="flex items-center gap-3 py-2.5 cursor-pointer text-sm"
                  >
                    <input
                      type="checkbox"
                      checked={item.done}
                      onChange={() =>
                        onUpdateProfile((p) => ({
                          ...p,
                          customChecklist: p.customChecklist.map((c) =>
                            c.id === item.id ? { ...c, done: !c.done } : c
                          ),
                        }))
                      }
                      className="w-4 h-4 accent-[var(--noor-accent)] rounded"
                    />
                    <span className={item.done ? 'line-through opacity-55' : ''}>{item.text}</span>
                  </label>
                ))}
              </div>

              <form onSubmit={addChecklist} className="flex gap-2 pt-2">
                <input
                  type="text"
                  value={newCheck}
                  onChange={(e) => setNewCheck(e.target.value)}
                  placeholder="Add daily deed..."
                  aria-label="Add daily checklist item"
                  className="flex-1 px-3.5 py-2 text-sm rounded-xl bg-white/60 dark:bg-white/5 border border-slate-900/10 dark:border-white/10 outline-none focus:border-[var(--noor-accent)]"
                />
                <button
                  type="submit"
                  aria-label="Add item"
                  className="px-3.5 py-2 rounded-xl bg-[var(--noor-accent)] text-[var(--noor-accent-contrast)] hover:opacity-90 transition-opacity cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </form>
            </section>
          )}

          {/* Ramadan spotlight card (shown when enabled or during Ramadan) */}
          {(isVisible('ramadan') || hijri.month === 9) && (
            <section className="liquid-glass rounded-3xl p-5 md:p-6 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-semibold flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-[var(--noor-accent)]" />
                  Ramadan Planner
                </h2>
                <button
                  type="button"
                  onClick={() => onNavigate('more', { moreSection: 'ramadan' })}
                  className="text-xs font-medium text-[var(--noor-accent)] hover:underline cursor-pointer"
                >
                  Open
                </button>
              </div>
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div className="p-3 rounded-2xl bg-white/45 dark:bg-white/5">
                  <div className="text-xs text-slate-500">Sehri ends</div>
                  <div className="font-mono-num font-semibold mt-0.5">{fmt(prayerTimes.fajr)}</div>
                </div>
                <div className="p-3 rounded-2xl bg-white/45 dark:bg-white/5">
                  <div className="text-xs text-slate-500">Iftar time</div>
                  <div className="font-mono-num font-semibold mt-0.5">{fmt(prayerTimes.maghrib)}</div>
                </div>
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
