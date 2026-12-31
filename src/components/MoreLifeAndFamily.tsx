import { useRef, useState } from 'react';
import { Download, Star } from 'lucide-react';
import { AppSettings, SharedKhatam, UserProfile } from '../types/noor';
import { gregorianToHijri, HIJRI_MONTHS, hijriToGregorian, ISLAMIC_EVENTS } from '../utils/hijri';
import { BABY_NAMES, KIDS_GOOD_DEEDS, KIDS_STORIES, NIKAH_CHECKLIST } from '../data/referenceData';
import { todayKey } from '../utils/storage';

const CARD_BG = '/src/assets/images/geometric_star_card_1798726795068.jpg';

export function MoreLife({
  profile,
  settings,
  onUpdateProfile,
}: {
  profile: UserProfile;
  settings: AppSettings;
  onUpdateProfile: (fn: (p: UserProfile) => UserProfile) => void;
}) {
  const sym = settings.currencySymbol;
  const [sadAmount, setSadAmount] = useState('');
  const [sadNote, setSadNote] = useState('');
  const [debtPerson, setDebtPerson] = useState('');
  const [debtAmount, setDebtAmount] = useState('');
  const [debtType, setDebtType] = useState<'owed_by_me' | 'owed_to_me'>('owed_by_me');
  const [gDateInput, setGDateInput] = useState(todayKey());
  const [hYear, setHYear] = useState(gregorianToHijri(new Date()).year);
  const [hMonth, setHMonth] = useState(9);
  const [hDay, setHDay] = useState(1);
  const [babyFilter, setBabyFilter] = useState<'All' | 'Boy' | 'Girl' | 'Unisex'>('All');
  const [eidTo, setEidTo] = useState('Dear Family & Friends');
  const [eidMessage, setEidMessage] = useState('May Allah accept our good deeds and fill your home with peace and blessings.');
  const [eidGreeting, setEidGreeting] = useState('Eid Mubarak');
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const convertedH = (() => {
    const [y, m, d] = gDateInput.split('-').map(Number);
    if (!y || !m || !d) return null;
    return gregorianToHijri(new Date(Date.UTC(y, m - 1, d)), settings.hijriOffset);
  })();

  const convertedG = hijriToGregorian(hYear, hMonth, hDay);

  const downloadEidCard = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    canvas.width = 960;
    canvas.height = 600;
    const grad = ctx.createLinearGradient(0, 0, 960, 600);
    grad.addColorStop(0, '#0f3d3e');
    grad.addColorStop(1, '#1e293b');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 960, 600);

    // Subtle geometric border
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.55)';
    ctx.lineWidth = 3;
    ctx.strokeRect(32, 32, 896, 536);
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.25)';
    ctx.lineWidth = 1;
    ctx.strokeRect(46, 46, 868, 508);

    ctx.fillStyle = '#fde68a';
    ctx.textAlign = 'center';
    ctx.font = '600 58px Georgia, serif';
    ctx.fillText(eidGreeting, 480, 210);

    ctx.fillStyle = '#f8fafc';
    ctx.font = '400 28px system-ui, sans-serif';
    ctx.fillText(eidTo, 480, 290);

    ctx.fillStyle = 'rgba(241, 245, 249, 0.85)';
    ctx.font = '400 22px system-ui, sans-serif';
    const words = eidMessage.split(' ');
    let line = '';
    let y = 365;
    for (const w of words) {
      const test = line ? `${line} ${w}` : w;
      if (ctx.measureText(test).width > 740) {
        ctx.fillText(line, 480, y);
        line = w;
        y += 34;
      } else line = test;
    }
    if (line) ctx.fillText(line, 480, y);

    ctx.fillStyle = 'rgba(253, 230, 138, 0.7)';
    ctx.font = '400 18px system-ui, sans-serif';
    ctx.fillText('Created with Noor', 480, 520);

    const a = document.createElement('a');
    a.href = canvas.toDataURL('image/png');
    a.download = `${eidGreeting.toLowerCase().replace(/\s+/g, '-')}-card.png`;
    a.click();
  };

  return (
    <div className="space-y-6">
      {/* Hijri Date Converter & Upcoming Events */}
      <div className="grid gap-6 md:grid-cols-2">
        <section className="liquid-glass rounded-3xl p-6 space-y-4">
          <h2 className="font-display text-lg font-semibold">Hijri Date Converter</h2>
          <div className="space-y-2 text-xs">
            <label className="block space-y-1">
              <span className="text-slate-500">Gregorian → Hijri</span>
              <input
                type="date"
                value={gDateInput}
                onChange={(e) => setGDateInput(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-white/60 dark:bg-white/5 border border-slate-900/10 dark:border-white/10"
              />
            </label>
            {convertedH && (
              <p className="text-sm font-semibold text-[var(--noor-accent)]">
                {convertedH.day} {convertedH.monthName} ({convertedH.monthNameAr}) {convertedH.year} AH
              </p>
            )}
          </div>

          <div className="space-y-2 pt-3 border-t border-slate-900/10 dark:border-white/10 text-xs">
            <span className="text-slate-500 block">Hijri → Gregorian</span>
            <div className="grid grid-cols-3 gap-2">
              <input type="number" value={hDay} min={1} max={30} onChange={(e) => setHDay(Number(e.target.value) || 1)} className="px-2 py-1.5 rounded-xl bg-white/60 dark:bg-white/5 border border-slate-900/10 dark:border-white/10 font-mono-num" />
              <select value={hMonth} onChange={(e) => setHMonth(Number(e.target.value))} className="px-2 py-1.5 rounded-xl bg-white/60 dark:bg-white/5 border border-slate-900/10 dark:border-white/10">
                {HIJRI_MONTHS.map((m, i) => (
                  <option key={m.en} value={i + 1} className="text-slate-900">{m.en}</option>
                ))}
              </select>
              <input type="number" value={hYear} onChange={(e) => setHYear(Number(e.target.value) || 1447)} className="px-2 py-1.5 rounded-xl bg-white/60 dark:bg-white/5 border border-slate-900/10 dark:border-white/10 font-mono-num" />
            </div>
            <p className="text-sm font-semibold">{convertedG.toISOString().slice(0, 10)}</p>
          </div>
        </section>

        <section className="liquid-glass rounded-3xl p-6 space-y-3">
          <h2 className="font-display text-lg font-semibold">Annual Islamic Events & Fasting Days</h2>
          <div className="divide-y divide-slate-900/5 dark:divide-white/5 max-h-60 overflow-y-auto text-xs">
            {ISLAMIC_EVENTS.map((ev) => (
              <div key={`${ev.month}-${ev.day}`} className="py-2.5 flex items-start justify-between gap-2">
                <div>
                  <div className="font-semibold">{ev.title}</div>
                  <div className="text-slate-500">{ev.note}</div>
                </div>
                <span className="font-mono-num text-[var(--noor-accent)] shrink-0">
                  {ev.day} {HIJRI_MONTHS[ev.month - 1].en.slice(0, 3)}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Sadaqah Log & Debts / Will */}
      <div className="grid gap-6 md:grid-cols-2">
        <section className="liquid-glass rounded-3xl p-6 space-y-4">
          <h2 className="font-display text-lg font-semibold">Sadaqah Log</h2>
          <div className="flex gap-2">
            <input type="number" min={0} placeholder={`Amount (${sym})`} value={sadAmount} onChange={(e) => setSadAmount(e.target.value)} className="w-28 px-3 py-2 text-xs rounded-xl bg-white/60 dark:bg-white/5 border border-slate-900/10 dark:border-white/10 font-mono-num" />
            <input type="text" placeholder="Cause / note" value={sadNote} onChange={(e) => setSadNote(e.target.value)} className="flex-1 px-3 py-2 text-xs rounded-xl bg-white/60 dark:bg-white/5 border border-slate-900/10 dark:border-white/10" />
            <button
              type="button"
              onClick={() => {
                const amt = Number(sadAmount);
                if (!amt || amt <= 0) return;
                onUpdateProfile((p) => ({
                  ...p,
                  sadaqahLog: [{ id: `s_${Date.now()}`, date: todayKey(), amount: amt, category: 'Sadaqah', note: sadNote.trim() || 'Charity' }, ...p.sadaqahLog],
                }));
                setSadAmount('');
                setSadNote('');
              }}
              className="px-3.5 py-2 text-xs rounded-xl bg-[var(--noor-accent)] text-[var(--noor-accent-contrast)] cursor-pointer"
            >
              Add
            </button>
          </div>
          <div className="text-xs font-mono-num text-slate-500">
            Total logged: {sym}{profile.sadaqahLog.reduce((a, b) => a + b.amount, 0).toLocaleString()}
          </div>
          <div className="space-y-1.5 max-h-36 overflow-y-auto text-xs">
            {profile.sadaqahLog.map((s) => (
              <div key={s.id} className="flex justify-between p-2 rounded-lg bg-white/45 dark:bg-white/5">
                <span>{s.date} · {s.note}</span>
                <span className="font-mono-num font-semibold">{sym}{s.amount}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="liquid-glass rounded-3xl p-6 space-y-4">
          <h2 className="font-display text-lg font-semibold">Debts Ledger & Will Notes</h2>
          <div className="flex flex-wrap gap-2">
            <select value={debtType} onChange={(e) => setDebtType(e.target.value as typeof debtType)} className="px-2 py-1.5 text-xs rounded-xl bg-white/60 dark:bg-white/5 border border-slate-900/10 dark:border-white/10">
              <option value="owed_by_me" className="text-slate-900">I owe</option>
              <option value="owed_to_me" className="text-slate-900">Owed to me</option>
            </select>
            <input type="text" placeholder="Person" value={debtPerson} onChange={(e) => setDebtPerson(e.target.value)} className="flex-1 min-w-[100px] px-3 py-1.5 text-xs rounded-xl bg-white/60 dark:bg-white/5 border border-slate-900/10 dark:border-white/10" />
            <input type="number" placeholder={sym} value={debtAmount} onChange={(e) => setDebtAmount(e.target.value)} className="w-20 px-2 py-1.5 text-xs rounded-xl bg-white/60 dark:bg-white/5 border border-slate-900/10 dark:border-white/10 font-mono-num" />
            <button
              type="button"
              onClick={() => {
                if (!debtPerson.trim() || !Number(debtAmount)) return;
                onUpdateProfile((p) => ({
                  ...p,
                  debtsLog: [{ id: `d_${Date.now()}`, type: debtType, person: debtPerson.trim(), amount: Number(debtAmount), note: '', settled: false }, ...p.debtsLog],
                }));
                setDebtPerson('');
                setDebtAmount('');
              }}
              className="px-3 py-1.5 text-xs rounded-xl bg-[var(--noor-accent)] text-[var(--noor-accent-contrast)] cursor-pointer"
            >
              Add
            </button>
          </div>
          <div className="space-y-1.5 max-h-28 overflow-y-auto text-xs">
            {profile.debtsLog.map((d) => (
              <div key={d.id} className="flex items-center justify-between p-2 rounded-lg bg-white/45 dark:bg-white/5">
                <span className={d.settled ? 'line-through opacity-55' : ''}>
                  {d.type === 'owed_by_me' ? 'I owe' : 'Owed by'} {d.person}: <strong className="font-mono-num">{sym}{d.amount}</strong>
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateProfile((p) => ({
                      ...p,
                      debtsLog: p.debtsLog.map((x) => (x.id === d.id ? { ...x, settled: !x.settled } : x)),
                    }))
                  }
                  className="text-[var(--noor-accent)] underline cursor-pointer"
                >
                  {d.settled ? 'Reopen' : 'Settled'}
                </button>
              </div>
            ))}
          </div>
          <textarea
            rows={2}
            placeholder="Personal will (wasiyyah) notes — executors, bequests, funeral wishes (stored only on this device)..."
            value={profile.willNotes.executors}
            onChange={(e) =>
              onUpdateProfile((p) => ({
                ...p,
                willNotes: { ...p.willNotes, executors: e.target.value, updatedAt: todayKey() },
              }))
            }
            className="w-full p-2.5 text-xs rounded-xl bg-white/60 dark:bg-white/5 border border-slate-900/10 dark:border-white/10"
          />
        </section>
      </div>

      {/* Eid Card Maker & Nikah Checklist */}
      <div className="grid gap-6 md:grid-cols-2">
        <section className="liquid-glass rounded-3xl overflow-hidden flex flex-col">
          <div className="relative h-32">
            <img src={CARD_BG} alt="Embossed sage and gold geometric star paper" referrerPolicy="no-referrer" className="w-full h-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/25 to-transparent flex items-end p-5">
              <h2 className="font-display text-lg font-semibold text-white">Eid Card Maker</h2>
            </div>
          </div>
          <div className="p-5 space-y-3 text-xs">
            <select value={eidGreeting} onChange={(e) => setEidGreeting(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-white/60 dark:bg-white/5 border border-slate-900/10 dark:border-white/10">
              <option value="Eid Mubarak" className="text-slate-900">Eid Mubarak</option>
              <option value="Eid al-Fitr Mubarak" className="text-slate-900">Eid al-Fitr Mubarak</option>
              <option value="Eid al-Adha Mubarak" className="text-slate-900">Eid al-Adha Mubarak</option>
              <option value="Ramadan Kareem" className="text-slate-900">Ramadan Kareem</option>
            </select>
            <input type="text" value={eidTo} onChange={(e) => setEidTo(e.target.value)} placeholder="Recipient name" className="w-full px-3 py-2 rounded-xl bg-white/60 dark:bg-white/5 border border-slate-900/10 dark:border-white/10" />
            <textarea rows={2} value={eidMessage} onChange={(e) => setEidMessage(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-white/60 dark:bg-white/5 border border-slate-900/10 dark:border-white/10" />
            <button type="button" onClick={downloadEidCard} className="flex items-center justify-center gap-2 w-full py-2.5 rounded-xl bg-[var(--noor-accent)] text-[var(--noor-accent-contrast)] font-medium cursor-pointer">
              <Download className="w-4 h-4" /> Download PNG Card
            </button>
            <canvas ref={canvasRef} className="hidden" />
          </div>
        </section>

        <section className="liquid-glass rounded-3xl p-6 space-y-3">
          <h2 className="font-display text-lg font-semibold">Nikah Checklist</h2>
          <div className="divide-y divide-slate-900/5 dark:divide-white/5 text-xs md:text-sm">
            {NIKAH_CHECKLIST.map((item) => (
              <label key={item} className="flex items-center gap-3 py-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(profile.nikahChecklist[item])}
                  onChange={() =>
                    onUpdateProfile((p) => ({
                      ...p,
                      nikahChecklist: { ...p.nikahChecklist, [item]: !p.nikahChecklist[item] },
                    }))
                  }
                  className="w-4 h-4 accent-[var(--noor-accent)]"
                />
                <span>{item}</span>
              </label>
            ))}
          </div>
        </section>
      </div>

      {/* Baby Names */}
      <section className="liquid-glass rounded-3xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-lg font-semibold">Baby Names Directory</h2>
          <div className="flex gap-1">
            {(['All', 'Boy', 'Girl', 'Unisex'] as const).map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setBabyFilter(g)}
                className={`px-3 py-1 text-xs rounded-xl cursor-pointer ${babyFilter === g ? 'bg-[var(--noor-accent)] text-[var(--noor-accent-contrast)]' : 'bg-white/45 dark:bg-white/5'}`}
              >
                {g}
              </button>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {BABY_NAMES.filter((n) => babyFilter === 'All' || n.gender === babyFilter).map((n) => (
            <div key={n.name} className="p-3.5 rounded-2xl bg-white/45 dark:bg-white/5 space-y-0.5">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-sm">{n.name}</span>
                <span dir="rtl" lang="ar" className="font-arabic text-lg">{n.ar}</span>
              </div>
              <div className="text-[11px] text-[var(--noor-accent)]">{n.gender} · {n.origin}</div>
              <div className="text-xs text-slate-600 dark:text-slate-300">{n.meaning}</div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

export function MoreFamily({
  profiles,
  activeProfile,
  sharedKhatam,
  onSelectProfile,
  onAddProfile,
  onUpdateProfile,
  onUpdateSharedKhatam,
}: {
  profiles: UserProfile[];
  activeProfile: UserProfile;
  sharedKhatam: SharedKhatam;
  onSelectProfile: (id: string) => void;
  onAddProfile: (name: string, isKid: boolean) => void;
  onUpdateProfile: (fn: (p: UserProfile) => UserProfile) => void;
  onUpdateSharedKhatam: (next: SharedKhatam) => void;
}) {
  const [name, setName] = useState('');
  const [isKid, setIsKid] = useState(false);

  return (
    <div className="space-y-6">
      <section className="liquid-glass rounded-3xl p-6 space-y-4">
        <h2 className="font-display text-lg font-semibold">Household Profiles (On-Device Only)</h2>
        <div className="flex flex-wrap gap-2">
          {profiles.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => onSelectProfile(p.id)}
              className={`px-4 py-2 text-sm rounded-2xl border cursor-pointer ${
                p.id === activeProfile.id
                  ? 'bg-[var(--noor-accent)] text-[var(--noor-accent-contrast)] border-transparent font-medium'
                  : 'bg-white/45 dark:bg-white/5 border-slate-900/10 dark:border-white/10'
              }`}
            >
              {p.name} {p.isKid ? '(Kids)' : ''}
            </button>
          ))}
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!name.trim()) return;
            onAddProfile(name.trim(), isKid);
            setName('');
          }}
          className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-900/10 dark:border-white/10"
        >
          <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="New profile name..." className="px-3 py-2 text-xs rounded-xl bg-white/60 dark:bg-white/5 border border-slate-900/10 dark:border-white/10" />
          <label className="flex items-center gap-1.5 text-xs cursor-pointer">
            <input type="checkbox" checked={isKid} onChange={(e) => setIsKid(e.target.checked)} className="accent-[var(--noor-accent)]" />
            <span>Kids mode</span>
          </label>
          <button type="submit" className="px-4 py-2 text-xs font-medium rounded-xl bg-[var(--noor-accent)] text-[var(--noor-accent-contrast)] cursor-pointer">
            Add profile
          </button>
        </form>
      </section>

      {/* Shared Family Khatam */}
      <section className="liquid-glass rounded-3xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold">Shared Family Khatam (30 Juz)</h2>
          <span className="font-mono-num text-xs text-[var(--noor-accent)]">
            {Object.values(sharedKhatam.juzAssigned).filter((j) => j.done).length} / 30 completed
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-5 lg:grid-cols-6 gap-2.5 text-xs">
          {Array.from({ length: 30 }, (_, i) => i + 1).map((j) => {
            const entry = sharedKhatam.juzAssigned[j] ?? { memberName: '', done: false };
            return (
              <div key={j} className={`p-2.5 rounded-xl border space-y-1.5 ${entry.done ? 'bg-[var(--noor-accent-soft)] border-[var(--noor-accent)]' : 'bg-white/45 dark:bg-white/5 border-slate-900/10 dark:border-white/10'}`}>
                <div className="flex items-center justify-between">
                  <span className="font-mono-num font-semibold">Juz {j}</span>
                  <input
                    type="checkbox"
                    aria-label={`Mark Juz ${j} complete`}
                    checked={entry.done}
                    onChange={() =>
                      onUpdateSharedKhatam({
                        ...sharedKhatam,
                        juzAssigned: { ...sharedKhatam.juzAssigned, [j]: { ...entry, done: !entry.done } },
                      })
                    }
                    className="accent-[var(--noor-accent)]"
                  />
                </div>
                <input
                  type="text"
                  placeholder="Name"
                  value={entry.memberName}
                  onChange={(e) =>
                    onUpdateSharedKhatam({
                      ...sharedKhatam,
                      juzAssigned: { ...sharedKhatam.juzAssigned, [j]: { ...entry, memberName: e.target.value } },
                    })
                  }
                  className="w-full px-2 py-1 text-[11px] rounded-lg bg-white/60 dark:bg-slate-900/40 outline-none"
                />
              </div>
            );
          })}
        </div>
      </section>

      {/* Kids Mode: Stories & Rewards */}
      <section className="liquid-glass rounded-3xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold">Kids Corner · Stories & Rewards</h2>
          <span className="flex items-center gap-1 font-mono-num text-sm font-semibold text-amber-600 dark:text-amber-400">
            <Star className="w-4 h-4 fill-current" /> {activeProfile.kidsRewards.stars} stars
          </span>
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          {KIDS_STORIES.map((st) => {
            const read = activeProfile.kidsRewards.completedStories.includes(st.id);
            return (
              <div key={st.id} className="p-4 rounded-2xl bg-white/45 dark:bg-white/5 space-y-2">
                <div className="font-semibold text-sm">{st.title}</div>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{st.lesson}</p>
                <div className="flex items-center justify-between pt-1">
                  <span className="text-[11px] text-slate-500">{st.ref}</span>
                  <button
                    type="button"
                    disabled={read}
                    onClick={() =>
                      onUpdateProfile((p) => ({
                        ...p,
                        kidsRewards: {
                          ...p.kidsRewards,
                          stars: p.kidsRewards.stars + st.stars,
                          completedStories: [...p.kidsRewards.completedStories, st.id],
                        },
                      }))
                    }
                    className="px-3 py-1 text-xs rounded-xl bg-[var(--noor-accent)] text-[var(--noor-accent-contrast)] disabled:opacity-50 cursor-pointer"
                  >
                    {read ? 'Earned!' : `Finish (+${st.stars} stars)`}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <div className="pt-2 border-t border-slate-900/10 dark:border-white/10 space-y-2">
          <h3 className="text-xs font-semibold text-slate-500">Good Deeds Checklist (+1 star each)</h3>
          <div className="space-y-1.5">
            {KIDS_GOOD_DEEDS.map((deed) => {
              const checked = activeProfile.kidsRewards.dailyGoodDeeds.includes(deed);
              return (
                <label key={deed} className="flex items-center gap-2.5 text-sm cursor-pointer">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() =>
                      onUpdateProfile((p) => ({
                        ...p,
                        kidsRewards: {
                          ...p.kidsRewards,
                          stars: p.kidsRewards.stars + (checked ? -1 : 1),
                          dailyGoodDeeds: checked
                            ? p.kidsRewards.dailyGoodDeeds.filter((d) => d !== deed)
                            : [...p.kidsRewards.dailyGoodDeeds, deed],
                        },
                      }))
                    }
                    className="w-4 h-4 accent-[var(--noor-accent)]"
                  />
                  <span>{deed}</span>
                </label>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
