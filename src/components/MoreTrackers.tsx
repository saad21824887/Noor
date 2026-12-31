import { useState } from 'react';
import { AppSettings, PrayerTimesResult, UserProfile } from '../types/noor';
import { formatPrayerClock } from '../utils/prayerTimes';
import { todayKey } from '../utils/storage';

export function MoreTrackers({
  profile,
  settings,
  prayerTimes,
  mode,
  onUpdateProfile,
}: {
  profile: UserProfile;
  settings: AppSettings;
  prayerTimes: PrayerTimesResult;
  mode: 'trackers' | 'ramadan';
  onUpdateProfile: (fn: (p: UserProfile) => UserProfile) => void;
}) {
  const [newHabit, setNewHabit] = useState('');
  const [journalText, setJournalText] = useState('');
  const [fastType, setFastType] = useState<'ramadan' | 'sunnah' | 'qaza' | 'nafl'>('sunnah');
  const tKey = todayKey();
  const fmt = (d: Date) => formatPrayerClock(d, settings.location.ianaTz, settings.location.tzOffsetMinutes, settings.use24Hour);

  // Build 7-day SVG bar chart series
  const last7 = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const pLog = profile.prayerLog[key];
    const prayers = pLog ? Object.values(pLog).filter(Boolean).length : 0;
    const pages = profile.quranPagesLog[key] ?? 0;
    const dhikr = profile.dhikrHistory[key] ?? 0;
    return { label: d.toLocaleDateString('en-US', { weekday: 'short' }), key, prayers, pages, dhikr };
  });

  if (mode === 'ramadan') {
    const completedTaraweeh = Object.values(profile.ramadan.taraweeh).filter(Boolean).length;
    const charityPct = Math.min(100, Math.round((profile.ramadan.charityGiven / Math.max(1, profile.ramadan.charityGoal)) * 100));

    return (
      <div className="space-y-6">
        <section className="liquid-glass rounded-3xl p-6 space-y-4">
          <h2 className="font-display text-lg font-semibold">Ramadan Daily Planner</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
            <div className="p-4 rounded-2xl bg-white/45 dark:bg-white/5">
              <div className="text-xs text-slate-500">Sehri ends (Fajr)</div>
              <div className="font-mono-num text-lg font-semibold mt-1">{fmt(prayerTimes.fajr)}</div>
            </div>
            <div className="p-4 rounded-2xl bg-white/45 dark:bg-white/5">
              <div className="text-xs text-slate-500">Iftar (Maghrib)</div>
              <div className="font-mono-num text-lg font-semibold mt-1">{fmt(prayerTimes.maghrib)}</div>
            </div>
            <div className="p-4 rounded-2xl bg-white/45 dark:bg-white/5">
              <div className="text-xs text-slate-500">Taraweeh Nights</div>
              <div className="font-mono-num text-lg font-semibold mt-1">{completedTaraweeh} / 30</div>
            </div>
            <div className="p-4 rounded-2xl bg-white/45 dark:bg-white/5">
              <div className="text-xs text-slate-500">Charity Goal</div>
              <div className="font-mono-num text-lg font-semibold mt-1">{charityPct}%</div>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-3 pt-2">
            <label className="text-xs space-y-1">
              <span className="text-slate-500">Charity Goal ({settings.currencySymbol})</span>
              <input
                type="number"
                min={0}
                value={profile.ramadan.charityGoal}
                onChange={(e) =>
                  onUpdateProfile((p) => ({ ...p, ramadan: { ...p.ramadan, charityGoal: Number(e.target.value) || 0 } }))
                }
                className="w-full px-3 py-2 rounded-xl bg-white/60 dark:bg-white/5 border border-slate-900/10 dark:border-white/10 font-mono-num"
              />
            </label>
            <label className="text-xs space-y-1">
              <span className="text-slate-500">Given So Far ({settings.currencySymbol})</span>
              <input
                type="number"
                min={0}
                value={profile.ramadan.charityGiven}
                onChange={(e) =>
                  onUpdateProfile((p) => ({ ...p, ramadan: { ...p.ramadan, charityGiven: Number(e.target.value) || 0 } }))
                }
                className="w-full px-3 py-2 rounded-xl bg-white/60 dark:bg-white/5 border border-slate-900/10 dark:border-white/10 font-mono-num"
              />
            </label>
          </div>
        </section>

        <section className="liquid-glass rounded-3xl p-6 space-y-4">
          <h3 className="font-display text-base font-semibold">30 Nights of Taraweeh & Last Ten Odd Nights</h3>
          <div className="grid grid-cols-5 sm:grid-cols-10 gap-2">
            {Array.from({ length: 30 }, (_, i) => i + 1).map((night) => {
              const done = Boolean(profile.ramadan.taraweeh[night]);
              const isOddLastTen = night >= 21 && night % 2 === 1;
              return (
                <button
                  key={night}
                  type="button"
                  onClick={() =>
                    onUpdateProfile((p) => ({
                      ...p,
                      ramadan: {
                        ...p.ramadan,
                        taraweeh: { ...p.ramadan.taraweeh, [night]: !done },
                      },
                    }))
                  }
                  className={`h-11 rounded-xl border font-mono-num text-xs font-medium cursor-pointer transition-colors ${
                    done
                      ? 'bg-[var(--noor-accent)] text-[var(--noor-accent-contrast)] border-transparent'
                      : isOddLastTen
                        ? 'bg-amber-500/15 border-amber-500/40'
                        : 'bg-white/45 dark:bg-white/5 border-slate-900/10 dark:border-white/10'
                  }`}
                  title={isOddLastTen ? `Night ${night} (Odd night in last 10)` : `Night ${night}`}
                >
                  {night}
                </button>
              );
            })}
          </div>
          <p className="text-xs text-slate-500">Highlighted boxes indicate the odd nights of the last ten nights (21, 23, 25, 27, 29).</p>
        </section>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Charts */}
      <div className="grid gap-6 md:grid-cols-2">
        <section className="liquid-glass rounded-3xl p-6 space-y-4">
          <h2 className="font-display text-lg font-semibold">7-Day Prayer Consistency</h2>
          <svg viewBox="0 0 320 130" className="w-full h-auto" aria-label="Weekly prayers bar chart">
            {last7.map((d, i) => {
              const barH = (d.prayers / 5) * 86;
              const x = 14 + i * 44;
              return (
                <g key={d.key}>
                  <rect x={x} y={14} width={28} height={86} rx={6} fill="currentColor" fillOpacity="0.08" />
                  <rect x={x} y={100 - barH} width={28} height={barH} rx={6} fill="var(--noor-accent)" />
                  <text x={x + 14} y={118} textAnchor="middle" className="fill-current text-[10px] opacity-70">{d.label}</text>
                  <text x={x + 14} y={Math.max(24, 96 - barH)} textAnchor="middle" className="fill-current text-[10px] font-semibold">
                    {d.prayers}
                  </text>
                </g>
              );
            })}
          </svg>
        </section>

        <section className="liquid-glass rounded-3xl p-6 space-y-4">
          <h2 className="font-display text-lg font-semibold">Qaza (Missed Prayers) Counter</h2>
          <div className="grid grid-cols-3 gap-2.5">
            {(['fajr', 'dhuhr', 'asr', 'maghrib', 'isha', 'witr'] as const).map((k) => (
              <div key={k} className="p-3 rounded-2xl bg-white/45 dark:bg-white/5 text-center space-y-1.5">
                <div className="text-xs capitalize text-slate-500">{k}</div>
                <div className="font-mono-num text-xl font-semibold">{profile.qazaCounts[k]}</div>
                <div className="flex justify-center gap-1.5">
                  <button
                    type="button"
                    aria-label={`Decrease ${k} qaza`}
                    onClick={() =>
                      onUpdateProfile((p) => ({
                        ...p,
                        qazaCounts: { ...p.qazaCounts, [k]: Math.max(0, p.qazaCounts[k] - 1) },
                      }))
                    }
                    className="w-7 h-7 rounded-lg bg-white/70 dark:bg-white/10 text-sm cursor-pointer"
                  >
                    −
                  </button>
                  <button
                    type="button"
                    aria-label={`Increase ${k} qaza`}
                    onClick={() =>
                      onUpdateProfile((p) => ({
                        ...p,
                        qazaCounts: { ...p.qazaCounts, [k]: p.qazaCounts[k] + 1 },
                      }))
                    }
                    className="w-7 h-7 rounded-lg bg-[var(--noor-accent)] text-[var(--noor-accent-contrast)] text-sm cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Fasting log & Habits */}
      <div className="grid gap-6 md:grid-cols-2">
        <section className="liquid-glass rounded-3xl p-6 space-y-4">
          <h2 className="font-display text-lg font-semibold">Fasting Log</h2>
          <div className="flex flex-wrap gap-2">
            <select
              value={fastType}
              onChange={(e) => setFastType(e.target.value as typeof fastType)}
              className="px-3 py-2 text-xs rounded-xl bg-white/60 dark:bg-white/5 border border-slate-900/10 dark:border-white/10"
            >
              <option value="sunnah" className="text-slate-900">Sunnah (Mon/Thu / White days)</option>
              <option value="ramadan" className="text-slate-900">Ramadan</option>
              <option value="qaza" className="text-slate-900">Qaza (Make-up)</option>
              <option value="nafl" className="text-slate-900">Nafl (Voluntary)</option>
            </select>
            <button
              type="button"
              onClick={() =>
                onUpdateProfile((p) => ({ ...p, fastingLog: { ...p.fastingLog, [tKey]: fastType } }))
              }
              className="px-4 py-2 text-xs font-medium rounded-xl bg-[var(--noor-accent)] text-[var(--noor-accent-contrast)] cursor-pointer"
            >
              Log today&apos;s fast
            </button>
          </div>
          <p className="text-xs text-slate-500 font-mono-num">
            Total fasts logged: {Object.keys(profile.fastingLog).length}
          </p>
        </section>

        <section className="liquid-glass rounded-3xl p-6 space-y-3">
          <h2 className="font-display text-lg font-semibold">Habit Goals</h2>
          <div className="space-y-2">
            {profile.habits.map((h) => {
              const doneToday = h.completedDates.includes(tKey);
              return (
                <button
                  key={h.id}
                  type="button"
                  onClick={() =>
                    onUpdateProfile((p) => ({
                      ...p,
                      habits: p.habits.map((x) =>
                        x.id === h.id
                          ? {
                              ...x,
                              completedDates: doneToday
                                ? x.completedDates.filter((d) => d !== tKey)
                                : [...x.completedDates, tKey],
                            }
                          : x
                      ),
                    }))
                  }
                  className={`w-full p-3 rounded-xl border text-start flex items-center justify-between text-xs cursor-pointer ${
                    doneToday
                      ? 'bg-[var(--noor-accent-soft)] border-[var(--noor-accent)]'
                      : 'bg-white/45 dark:bg-white/5 border-slate-900/5 dark:border-white/10'
                  }`}
                >
                  <span className="font-medium">{h.title}</span>
                  <span className="font-mono-num">{h.completedDates.length}/{h.target}</span>
                </button>
              );
            })}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newHabit.trim()) return;
              onUpdateProfile((p) => ({
                ...p,
                habits: [...p.habits, { id: `h_${Date.now()}`, title: newHabit.trim(), target: 30, completedDates: [] }],
              }));
              setNewHabit('');
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              value={newHabit}
              onChange={(e) => setNewHabit(e.target.value)}
              placeholder="Add habit..."
              className="flex-1 px-3 py-2 text-xs rounded-xl bg-white/60 dark:bg-white/5 border border-slate-900/10 dark:border-white/10"
            />
            <button type="submit" className="px-3.5 py-2 text-xs rounded-xl bg-[var(--noor-accent)] text-[var(--noor-accent-contrast)] cursor-pointer">
              Add
            </button>
          </form>
        </section>
      </div>

      {/* Private Journal */}
      <section className="liquid-glass rounded-3xl p-6 space-y-3">
        <h2 className="font-display text-lg font-semibold">Private Reflection Journal</h2>
        <div className="flex gap-2">
          <input
            type="text"
            value={journalText}
            onChange={(e) => setJournalText(e.target.value)}
            placeholder="Write a gratitude or spiritual reflection (stays on device)..."
            className="flex-1 px-3.5 py-2.5 text-sm rounded-xl bg-white/60 dark:bg-white/5 border border-slate-900/10 dark:border-white/10"
          />
          <button
            type="button"
            onClick={() => {
              if (!journalText.trim()) return;
              onUpdateProfile((p) => ({
                ...p,
                journal: [{ id: `j_${Date.now()}`, date: tKey, text: journalText.trim() }, ...p.journal],
              }));
              setJournalText('');
            }}
            className="px-4 py-2 text-xs font-medium rounded-xl bg-[var(--noor-accent)] text-[var(--noor-accent-contrast)] cursor-pointer"
          >
            Save
          </button>
        </div>
        <div className="space-y-2 max-h-48 overflow-y-auto">
          {profile.journal.map((j) => (
            <div key={j.id} className="p-3 rounded-xl bg-white/45 dark:bg-white/5 text-sm">
              <div className="text-[11px] font-mono-num text-slate-500">{j.date}</div>
              <p className="mt-0.5">{j.text}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
