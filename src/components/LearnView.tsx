import { useEffect, useState } from 'react';
import { Check, MapPin } from 'lucide-react';
import { AppSettings, UserProfile } from '../types/noor';
import {
  ARABIC_ALPHABET,
  CALIPHS_AND_COMPANIONS,
  COURSES,
  GLOSSARY_TERMS,
  HISTORICAL_PLACES,
  ISLAMIC_TIMELINE,
  NAMES_99,
  PROPHETS_LIST,
  QUIZ_BANK,
  QURANIC_VOCAB,
  SEERAH_TOPICS,
  VERIFIED_DUA_INDEX,
  WUDU_SALAH_FIQH,
} from '../data/referenceData';
import { fetchHadithCollection, fetchVerifiedAyah, HadithEntry } from '../utils/verifiedApi';
import { getTranslations } from '../utils/i18n';

interface Props {
  settings: AppSettings;
  profile: UserProfile;
  initialSection?: string;
  compact: boolean;
  onUpdateProfile: (fn: (p: UserProfile) => UserProfile) => void;
}

type LearnTab = 'hadith' | 'duas' | 'history' | 'fiqh' | 'study';

export function LearnView({ settings, profile, initialSection, compact, onUpdateProfile }: Props) {
  const t = getTranslations(settings.language);
  const [tab, setTab] = useState<LearnTab>((initialSection as LearnTab) || 'hadith');
  const [collection, setCollection] = useState<'nawawi' | 'qudsi' | 'bukhari' | 'muslim' | 'riyadussalihin'>('nawawi');
  const [hadithData, setHadithData] = useState<{ title: string; source: string; entries: HadithEntry[] } | null>(null);
  const [hadithState, setHadithState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [selectedDuaKey, setSelectedDuaKey] = useState<string | null>(null);
  const [duaContent, setDuaContent] = useState<{ arabic: string; en: string; ur: string; reference: string } | null>(null);
  const [duaLoading, setDuaLoading] = useState(false);
  const [activePlace, setActivePlace] = useState(HISTORICAL_PLACES[0]);
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [nameFilter, setNameFilter] = useState('');

  useEffect(() => {
    if (initialSection && ['hadith', 'duas', 'history', 'fiqh', 'study'].includes(initialSection)) {
      setTab(initialSection as LearnTab);
    }
  }, [initialSection]);

  const loadHadith = (col: typeof collection) => {
    setHadithState('loading');
    fetchHadithCollection(col)
      .then((res) => {
        setHadithData(res);
        setHadithState('ready');
      })
      .catch(() => setHadithState('error'));
  };

  useEffect(() => {
    if (tab === 'hadith') loadHadith(collection);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, collection]);

  const openDua = (key: string) => {
    setSelectedDuaKey(key);
    setDuaLoading(true);
    fetchVerifiedAyah(key)
      .then((res) => setDuaContent(res))
      .catch(() => setDuaContent(null))
      .finally(() => setDuaLoading(false));
  };

  const scoreQuiz = () => {
    let correct = 0;
    for (const q of QUIZ_BANK) {
      if (quizAnswers[q.id] === q.answer) correct += 1;
    }
    setQuizSubmitted(true);
    onUpdateProfile((p) => ({
      ...p,
      quizScores: { ...p.quizScores, general: Math.max(p.quizScores.general ?? 0, correct) },
    }));
  };

  const projectCoord = (lat: number, lng: number) => {
    // Simple equirectangular crop over North Africa / Europe / Middle East / Central Asia
    const minLng = -12;
    const maxLng = 75;
    const minLat = 12;
    const maxLat = 46;
    const x = ((lng - minLng) / (maxLng - minLng)) * 640;
    const y = ((maxLat - lat) / (maxLat - minLat)) * 280;
    return { x, y };
  };

  return (
    <div className="space-y-6 noor-enter">
      <div className="flex items-center gap-1 p-1 rounded-2xl liquid-glass overflow-x-auto max-w-full">
        {(
          [
            ['hadith', 'Graded Hadith'],
            ['duas', 'Duas & 99 Names'],
            ['history', 'History & Map'],
            ['fiqh', 'Fiqh & Glossary'],
            ['study', 'Alphabet, Courses & Quiz'],
          ] as Array<[LearnTab, string]>
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`px-3.5 py-2 text-xs font-medium rounded-xl whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              tab === id
                ? 'bg-[var(--noor-accent)] text-[var(--noor-accent-contrast)] shadow-sm'
                : 'text-slate-600 dark:text-slate-300 hover:bg-white/40 dark:hover:bg-white/10'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* GRADED HADITH COLLECTIONS */}
      {tab === 'hadith' && (
        <div className="space-y-5">
          <div className="flex flex-wrap gap-2">
            {(
              [
                ['nawawi', "Nawawi's Forty"],
                ['qudsi', 'Forty Qudsi'],
                ['bukhari', 'Sahih al-Bukhari'],
                ['muslim', 'Sahih Muslim'],
                ['riyadussalihin', 'Riyad as-Salihin'],
              ] as Array<[typeof collection, string]>
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setCollection(id)}
                className={`px-3.5 py-2 text-xs font-medium rounded-xl border cursor-pointer ${
                  collection === id
                    ? 'bg-[var(--noor-accent)] text-[var(--noor-accent-contrast)] border-transparent'
                    : 'liquid-glass border-slate-900/10 dark:border-white/10'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {hadithState === 'loading' && <div className="liquid-glass rounded-3xl p-8 text-center text-sm text-slate-500">{t.loading}</div>}
          {hadithState === 'error' && (
            <div className="liquid-glass rounded-3xl p-8 text-center space-y-3">
              <p className="text-sm text-slate-600 dark:text-slate-300">{t.offlineFallback}</p>
              <button type="button" onClick={() => loadHadith(collection)} className="px-4 py-2 text-xs rounded-xl bg-[var(--noor-accent)] text-[var(--noor-accent-contrast)] cursor-pointer">
                {t.retry}
              </button>
            </div>
          )}

          {hadithState === 'ready' && hadithData && (
            <div className="space-y-4">
              <p className="text-xs text-slate-500">
                {t.verifiedSource}: {hadithData.source} · Cached offline on this device.
              </p>
              {hadithData.entries.map((h) => (
                <article key={h.number} className="liquid-glass rounded-3xl p-5 md:p-6 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 border-b border-slate-900/5 dark:border-white/5 pb-2.5">
                    <span className="font-semibold text-[var(--noor-accent)]">{h.reference}</span>
                    <span>Grade: {h.grades}</span>
                  </div>
                  {h.arabic && (
                    <p dir="rtl" lang="ar" className="font-arabic text-xl md:text-2xl text-right leading-[2.1]">
                      {h.arabic}
                    </p>
                  )}
                  <p className="text-sm md:text-base leading-relaxed text-slate-700 dark:text-slate-200">{h.english}</p>
                  {h.urdu && (
                    <p dir="rtl" lang="ur" className="font-urdu text-base text-right text-slate-600 dark:text-slate-300 pt-2 border-t border-slate-900/5 dark:border-white/5">
                      {h.urdu}
                    </p>
                  )}
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {/* VERIFIED QURANIC DUAS & 99 NAMES OF ALLAH */}
      {tab === 'duas' && (
        <div className="space-y-6">
          <section className="liquid-glass rounded-3xl p-5 md:p-6 space-y-4">
            <div>
              <h2 className="font-display text-lg font-semibold">Quranic Duas (Verified Text)</h2>
              <p className="text-xs text-slate-500">Tap any dua to load the exact Arabic, English, and Urdu text from Al-Quran Cloud.</p>
            </div>
            <div className={`grid gap-3 ${compact ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'}`}>
              {VERIFIED_DUA_INDEX.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => d.ayahKey && openDua(d.ayahKey)}
                  className={`p-4 rounded-2xl border text-start transition-colors cursor-pointer ${
                    selectedDuaKey === d.ayahKey
                      ? 'bg-[var(--noor-accent-soft)] border-[var(--noor-accent)]'
                      : 'bg-white/45 dark:bg-white/5 border-slate-900/5 dark:border-white/10 hover:bg-white/75 dark:hover:bg-white/10'
                  }`}
                >
                  <div className="text-xs text-[var(--noor-accent)]">{d.category} · {d.reference}</div>
                  <div className="text-sm font-semibold mt-1">{d.title}</div>
                  <div className="text-xs text-slate-500 mt-0.5">{d.summary}</div>
                </button>
              ))}
            </div>

            {selectedDuaKey && (
              <div className="p-5 rounded-2xl bg-white/55 dark:bg-white/5 border border-slate-900/10 dark:border-white/10 space-y-3">
                {duaLoading && <p className="text-xs text-slate-500">{t.loading}</p>}
                {!duaLoading && !duaContent && <p className="text-xs text-slate-500">{t.offlineFallback}</p>}
                {!duaLoading && duaContent && (
                  <>
                    <p dir="rtl" lang="ar" className="font-arabic text-2xl md:text-3xl text-right">{duaContent.arabic}</p>
                    <p className="text-sm leading-relaxed">{duaContent.en}</p>
                    <p dir="rtl" lang="ur" className="font-urdu text-base text-right text-slate-600 dark:text-slate-300">{duaContent.ur}</p>
                    <p className="text-xs text-slate-500">{duaContent.reference}</p>
                  </>
                )}
              </div>
            )}
          </section>

          <section className="liquid-glass rounded-3xl p-5 md:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display text-lg font-semibold">99 Names of Allah (Al-Asma ul-Husna)</h2>
              <input
                type="search"
                value={nameFilter}
                onChange={(e) => setNameFilter(e.target.value)}
                placeholder="Filter names..."
                className="px-3 py-1.5 text-xs rounded-xl bg-white/60 dark:bg-white/5 border border-slate-900/10 dark:border-white/10"
              />
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
              {NAMES_99.filter((n) => {
                const q = nameFilter.trim().toLowerCase();
                return !q || n.tr.toLowerCase().includes(q) || n.en.toLowerCase().includes(q) || n.ar.includes(q);
              }).map((n) => (
                <div key={n.n} className="p-4 rounded-2xl bg-white/45 dark:bg-white/5 border border-slate-900/5 dark:border-white/10 text-center space-y-1">
                  <div className="text-[11px] font-mono-num text-slate-400">{n.n}</div>
                  <div dir="rtl" lang="ar" className="font-arabic text-2xl">{n.ar}</div>
                  <div className="text-sm font-semibold">{n.tr}</div>
                  <div className="text-xs text-slate-600 dark:text-slate-300">{n.en}</div>
                  <div dir="rtl" lang="ur" className="font-urdu text-xs text-slate-500">{n.ur}</div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* SEERAH, PROPHETS, CALIPHS, COMPANIONS, TIMELINE & HISTORICAL MAP */}
      {tab === 'history' && (
        <div className="space-y-6">
          {/* Interactive SVG Map */}
          <section className="liquid-glass rounded-3xl p-5 md:p-6 space-y-4">
            <h2 className="font-display text-lg font-semibold flex items-center gap-2">
              <MapPin className="w-4 h-4 text-[var(--noor-accent)]" />
              Historical Places Map
            </h2>
            <div className="rounded-2xl bg-sky-50/70 dark:bg-slate-900/70 border border-slate-900/10 dark:border-white/10 p-3 overflow-x-auto">
              <svg viewBox="0 0 640 280" className="w-full min-w-[460px] h-auto">
                <g stroke="currentColor" strokeOpacity="0.08" strokeWidth="1">
                  {[60, 120, 180, 240].map((y) => (
                    <line key={y} x1="0" y1={y} x2="640" y2={y} />
                  ))}
                  {[128, 256, 384, 512].map((x) => (
                    <line key={x} x1={x} y1="0" x2={x} y2="280" />
                  ))}
                </g>
                {HISTORICAL_PLACES.map((p) => {
                  const pt = projectCoord(p.lat, p.lng);
                  const active = activePlace.name === p.name;
                  return (
                    <g key={p.name} className="cursor-pointer" onClick={() => setActivePlace(p)}>
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r={active ? 9 : 6}
                        fill={active ? 'var(--noor-accent)' : 'currentColor'}
                        fillOpacity={active ? 1 : 0.55}
                      />
                      <text x={pt.x + 10} y={pt.y + 4} className="fill-current text-[10px] font-medium">
                        {p.name.split(' (')[0]}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
            <div className="p-4 rounded-2xl bg-white/45 dark:bg-white/5 text-sm">
              <div className="font-semibold">{activePlace.name}</div>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">{activePlace.note}</p>
              <p className="text-[11px] text-slate-400 font-mono-num mt-1">{activePlace.lat.toFixed(4)}° N, {activePlace.lng.toFixed(4)}° E</p>
            </div>
          </section>

          <div className={`grid gap-6 ${compact ? 'grid-cols-1' : 'grid-cols-1 lg:grid-cols-2'}`}>
            <section className="liquid-glass rounded-3xl p-6 space-y-3">
              <h2 className="font-display text-lg font-semibold">Seerah Overview</h2>
              <div className="space-y-3">
                {SEERAH_TOPICS.map((s) => (
                  <div key={s.era} className="pb-3 border-b border-slate-900/5 dark:border-white/5 last:border-0">
                    <div className="text-xs font-mono-num text-[var(--noor-accent)]">{s.era} · {s.title}</div>
                    <p className="text-sm text-slate-600 dark:text-slate-300 mt-0.5">{s.summary}</p>
                  </div>
                ))}
              </div>
            </section>

            <section className="liquid-glass rounded-3xl p-6 space-y-4">
              <h2 className="font-display text-lg font-semibold">Islamic History Timeline</h2>
              <div className="space-y-2.5 text-sm">
                {ISLAMIC_TIMELINE.map((ev) => (
                  <div key={ev.year} className="flex gap-3">
                    <span className="font-mono-num text-xs text-[var(--noor-accent)] w-20 shrink-0">{ev.year}</span>
                    <span>{ev.title}</span>
                  </div>
                ))}
              </div>
            </section>

            <section className="liquid-glass rounded-3xl p-6 space-y-3">
              <h2 className="font-display text-lg font-semibold">Prophets in the Quran</h2>
              <div className="divide-y divide-slate-900/5 dark:divide-white/5 text-sm">
                {PROPHETS_LIST.map((p) => (
                  <div key={p.name} className="py-2.5">
                    <div className="font-medium">{p.name}</div>
                    <div className="text-xs text-slate-500">{p.mention}</div>
                  </div>
                ))}
              </div>
            </section>

            <section className="liquid-glass rounded-3xl p-6 space-y-3">
              <h2 className="font-display text-lg font-semibold">Caliphs & Companions</h2>
              <div className="divide-y divide-slate-900/5 dark:divide-white/5 text-sm">
                {CALIPHS_AND_COMPANIONS.map((c) => (
                  <div key={c.name} className="py-2.5">
                    <div className="text-xs text-[var(--noor-accent)]">{c.role}</div>
                    <div className="font-medium">{c.name}</div>
                    <div className="text-xs text-slate-500 mt-0.5">{c.note}</div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </div>
      )}

      {/* WUDU & SALAH FIQH DIFFERENCES + GLOSSARY */}
      {tab === 'fiqh' && (
        <div className="space-y-6">
          <section className="liquid-glass rounded-3xl p-5 md:p-6 space-y-4">
            <div>
              <h2 className="font-display text-lg font-semibold">Wudu & Salah — Key Fiqh Differences</h2>
              <p className="text-xs text-slate-500">Educational summary noting mainstream differences across the four Sunni schools.</p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs md:text-sm text-start">
                <thead>
                  <tr className="border-b border-slate-900/10 dark:border-white/10 text-slate-500">
                    <th className="py-2.5 px-2 text-start font-medium">Topic</th>
                    <th className="py-2.5 px-2 text-start font-medium">Hanafi</th>
                    <th className="py-2.5 px-2 text-start font-medium">Shafi&apos;i</th>
                    <th className="py-2.5 px-2 text-start font-medium">Maliki</th>
                    <th className="py-2.5 px-2 text-start font-medium">Hanbali</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-900/5 dark:divide-white/5">
                  {WUDU_SALAH_FIQH.map((row) => (
                    <tr key={row.topic}>
                      <td className="py-3 px-2 font-medium">{row.topic}</td>
                      <td className="py-3 px-2 text-slate-600 dark:text-slate-300">{row.hanafi}</td>
                      <td className="py-3 px-2 text-slate-600 dark:text-slate-300">{row.shafii}</td>
                      <td className="py-3 px-2 text-slate-600 dark:text-slate-300">{row.maliki}</td>
                      <td className="py-3 px-2 text-slate-600 dark:text-slate-300">{row.hanbali}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="liquid-glass rounded-3xl p-5 md:p-6 space-y-3">
            <h2 className="font-display text-lg font-semibold">Islamic Glossary</h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {GLOSSARY_TERMS.map((g) => (
                <div key={g.term} className="p-4 rounded-2xl bg-white/45 dark:bg-white/5">
                  <div className="text-sm font-semibold text-[var(--noor-accent)]">{g.term}</div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">{g.def}</p>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* ALPHABET, VOCAB, COURSES & QUIZZES */}
      {tab === 'study' && (
        <div className="space-y-6">
          <section className="liquid-glass rounded-3xl p-5 md:p-6 space-y-4">
            <h2 className="font-display text-lg font-semibold">Arabic Alphabet & Articulation (Makharij)</h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
              {ARABIC_ALPHABET.map((item) => (
                <div key={item.name} className="p-3 rounded-2xl bg-white/45 dark:bg-white/5 text-center space-y-0.5">
                  <div dir="rtl" lang="ar" className="font-arabic text-3xl">{item.letter}</div>
                  <div className="text-xs font-semibold">{item.name}</div>
                  <div className="text-[10px] text-slate-500">{item.translit}</div>
                  <div className="text-[10px] text-slate-400">{item.makhraj}</div>
                </div>
              ))}
            </div>
          </section>

          <section className="liquid-glass rounded-3xl p-5 md:p-6 space-y-4">
            <h2 className="font-display text-lg font-semibold">Core Quranic Vocabulary</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
              {QURANIC_VOCAB.map((v) => (
                <div key={v.tr} className="p-3.5 rounded-2xl bg-white/45 dark:bg-white/5 space-y-0.5">
                  <div dir="rtl" lang="ar" className="font-arabic text-2xl">{v.ar}</div>
                  <div className="text-sm font-semibold">{v.tr} — {v.en}</div>
                  <div className="text-xs text-slate-500">{v.ur} · {v.note}</div>
                </div>
              ))}
            </div>
          </section>

          <div className={`grid gap-6 ${compact ? 'grid-cols-1' : 'grid-cols-1 lg:grid-cols-2'}`}>
            <section className="liquid-glass rounded-3xl p-6 space-y-4">
              <h2 className="font-display text-lg font-semibold">Structured Courses</h2>
              {COURSES.map((course) => (
                <div key={course.id} className="space-y-2">
                  <h3 className="text-sm font-semibold text-[var(--noor-accent)]">{course.title}</h3>
                  {course.lessons.map((l) => {
                    const done = profile.completedLessons.includes(l.id);
                    return (
                      <button
                        key={l.id}
                        type="button"
                        onClick={() =>
                          onUpdateProfile((p) => ({
                            ...p,
                            completedLessons: done
                              ? p.completedLessons.filter((x) => x !== l.id)
                              : [...p.completedLessons, l.id],
                          }))
                        }
                        className="w-full text-start p-3 rounded-xl bg-white/45 dark:bg-white/5 flex items-start justify-between gap-2 cursor-pointer"
                      >
                        <div>
                          <div className="text-sm font-medium">{l.title}</div>
                          <div className="text-xs text-slate-500">{l.summary}</div>
                        </div>
                        {done && <Check className="w-4 h-4 text-[var(--noor-accent)] shrink-0 mt-0.5" />}
                      </button>
                    );
                  })}
                </div>
              ))}
            </section>

            <section className="liquid-glass rounded-3xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-semibold">Knowledge Quiz</h2>
                {profile.quizScores.general !== undefined && (
                  <span className="text-xs font-mono-num text-[var(--noor-accent)]">
                    Best: {profile.quizScores.general}/{QUIZ_BANK.length}
                  </span>
                )}
              </div>
              <div className="space-y-4 max-h-[420px] overflow-y-auto pe-1">
                {QUIZ_BANK.map((q, idx) => (
                  <div key={q.id} className="space-y-2 text-sm">
                    <div className="font-medium">{idx + 1}. {q.q}</div>
                    <div className="grid grid-cols-2 gap-1.5">
                      {q.options.map((opt, oi) => {
                        const picked = quizAnswers[q.id] === oi;
                        const isCorrect = quizSubmitted && oi === q.answer;
                        const isWrong = quizSubmitted && picked && oi !== q.answer;
                        return (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => !quizSubmitted && setQuizAnswers((a) => ({ ...a, [q.id]: oi }))}
                            className={`px-3 py-2 rounded-xl border text-xs text-start cursor-pointer ${
                              isCorrect
                                ? 'bg-emerald-500/20 border-emerald-500 text-emerald-900 dark:text-emerald-200'
                                : isWrong
                                  ? 'bg-rose-500/20 border-rose-500 text-rose-900 dark:text-rose-200'
                                  : picked
                                    ? 'bg-[var(--noor-accent-soft)] border-[var(--noor-accent)]'
                                    : 'bg-white/40 dark:bg-white/5 border-slate-900/10 dark:border-white/10'
                            }`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={scoreQuiz}
                  className="px-4 py-2 text-xs font-medium rounded-xl bg-[var(--noor-accent)] text-[var(--noor-accent-contrast)] cursor-pointer"
                >
                  Check score
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setQuizAnswers({});
                    setQuizSubmitted(false);
                  }}
                  className="px-4 py-2 text-xs rounded-xl bg-white/50 dark:bg-white/5 border border-slate-900/10 dark:border-white/10 cursor-pointer"
                >
                  Retake
                </button>
              </div>
            </section>
          </div>
        </div>
      )}
    </div>
  );
}
