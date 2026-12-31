import { useEffect, useMemo, useState } from 'react';
import {
  Bookmark,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  EyeOff,
  Maximize2,
  Minimize2,
  Search,
  StickyNote,
  X,
} from 'lucide-react';
import { AppSettings, UserProfile } from '../types/noor';
import { JUZ_INDEX, SAJDAH_VERSES, SIMILAR_VERSE_PAIRS, SURAHS, TOPIC_INDEX } from '../data/surahs';
import {
  fetchVerifiedPage,
  fetchVerifiedSurah,
  fetchVerifiedTafsir,
  LoadedSurah,
  searchQuranOnline,
} from '../utils/verifiedApi';
import { parseTajweedText, TAJWEED_LEGEND } from '../utils/tajweed';
import { getTranslations } from '../utils/i18n';

interface Props {
  settings: AppSettings;
  profile: UserProfile;
  initialSurah?: number;
  compact: boolean;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onUpdateProfile: (fn: (p: UserProfile) => UserProfile) => void;
}

type QuranSubTab = 'read' | 'surahs' | 'juz' | 'page' | 'topics' | 'saved' | 'khatam';

const TRANSLATION_LABELS: Record<string, string> = {
  'en.sahih': 'English · Saheeh International',
  'en.asad': 'English · Muhammad Asad',
  'ur.jalandhry': 'Urdu · Fateh M. Jalandhry',
  'ur.ahmedali': 'Urdu · Ahmed Ali',
};

const HIGHLIGHT_COLORS: Array<{ id: string; label: string; cls: string }> = [
  { id: 'none', label: 'Clear', cls: '' },
  { id: 'amber', label: 'Gold', cls: 'bg-amber-200/45 dark:bg-amber-500/20' },
  { id: 'emerald', label: 'Sage', cls: 'bg-emerald-200/45 dark:bg-emerald-500/20' },
  { id: 'sky', label: 'Sky', cls: 'bg-sky-200/45 dark:bg-sky-500/20' },
];

export function QuranView({ settings, profile, initialSurah = 1, compact, onUpdateSettings, onUpdateProfile }: Props) {
  const t = getTranslations(settings.language);
  const [subTab, setSubTab] = useState<QuranSubTab>('read');
  const [selectedSurah, setSelectedSurah] = useState(initialSurah);
  const [surahData, setSurahData] = useState<LoadedSurah | null>(null);
  const [loadState, setLoadState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [surahFilter, setSurahFilter] = useState('');
  const [focusMode, setFocusMode] = useState(false);
  const [memorizeMask, setMemorizeMask] = useState(false);
  const [revealedAyahs, setRevealedAyahs] = useState<Record<number, boolean>>({});
  const [noteModal, setNoteModal] = useState<{ key: string; label: string; text: string } | null>(null);
  const [tafsirModal, setTafsirModal] = useState<{ key: string; lang: 'en' | 'ur'; text: string; source: string; state: 'loading' | 'ready' | 'error' } | null>(null);
  const [selectedFolder, setSelectedFolder] = useState('Favorites');
  const [newFolder, setNewFolder] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<Array<{ surah: number; ayah: number; surahName: string; text: string }>>([]);
  const [searching, setSearching] = useState(false);
  const [pageNum, setPageNum] = useState(1);
  const [pageData, setPageData] = useState<{
    page: number;
    ayahs: Array<{ number: number; numberInSurah: number; text: string; surahName: string; surahNumber: number; juz: number }>;
  } | null>(null);
  const [pageLoading, setPageLoading] = useState(false);
  const [pairPreview, setPairPreview] = useState<{ title: string; a: string; b: string; tip: string } | null>(null);

  useEffect(() => {
    setSelectedSurah(initialSurah);
  }, [initialSurah]);

  const loadSurah = (num: number, forceRefresh = false) => {
    setLoadState('loading');
    setRevealedAyahs({});
    fetchVerifiedSurah(num, {
      includeTajweed: settings.showTajweed,
      includeWords: settings.showWordByWord || settings.quranScript === 'indopak',
      forceRefresh,
    })
      .then((res) => {
        setSurahData(res);
        setLoadState('ready');
      })
      .catch(() => setLoadState('error'));
  };

  useEffect(() => {
    if (subTab === 'read') {
      loadSurah(selectedSurah);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedSurah, settings.showTajweed, settings.showWordByWord, settings.quranScript, subTab]);

  useEffect(() => {
    if (subTab === 'page') {
      setPageLoading(true);
      fetchVerifiedPage(pageNum)
        .then((res) => setPageData(res))
        .catch(() => setPageData(null))
        .finally(() => setPageLoading(false));
    }
  }, [subTab, pageNum]);

  const openTafsir = (surah: number, ayah: number, lang: 'en' | 'ur') => {
    const key = `${surah}:${ayah}`;
    setTafsirModal({ key, lang, text: '', source: '', state: 'loading' });
    fetchVerifiedTafsir(key, lang)
      .then((res) => setTafsirModal({ key, lang, text: res.text, source: res.source, state: 'ready' }))
      .catch(() => setTafsirModal({ key, lang, text: '', source: '', state: 'error' }));
  };

  const handleOnlineSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    setSearching(true);
    try {
      const ed = settings.primaryTranslation.startsWith('ur') ? 'ur.jalandhry' : 'en.sahih';
      const rows = await searchQuranOnline(searchQuery, ed);
      setSearchResults(rows);
    } catch {
      setSearchResults([]);
    } finally {
      setSearching(false);
    }
  };

  const toggleBookmark = (surah: number, ayah: number, surahName: string, snippet: string) => {
    const id = `${surah}:${ayah}`;
    onUpdateProfile((p) => {
      const exists = p.bookmarks.some((b) => b.id === id);
      if (exists) {
        return { ...p, bookmarks: p.bookmarks.filter((b) => b.id !== id) };
      }
      return {
        ...p,
        bookmarks: [
          { id, surah, ayah, surahName, snippet: snippet.slice(0, 120), folder: selectedFolder, createdAt: new Date().toISOString() },
          ...p.bookmarks,
        ],
      };
    });
  };

  const cycleHighlight = (key: string) => {
    const order = ['none', 'amber', 'emerald', 'sky'];
    const current = profile.highlights[key] ?? 'none';
    const next = order[(order.indexOf(current) + 1) % order.length];
    onUpdateProfile((p) => {
      const h = { ...p.highlights };
      if (next === 'none') delete h[key];
      else h[key] = next;
      return { ...p, highlights: h };
    });
  };

  const addToHifz = (surah: number, ayah: number, label: string) => {
    const key = `${surah}:${ayah}`;
    onUpdateProfile((p) => {
      if (p.hifzItems.some((i) => i.key === key)) return p;
      const nextDate = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
      return {
        ...p,
        hifzItems: [...p.hifzItems, { key, label, stage: 'new', nextReview: nextDate, streak: 0 }],
      };
    });
  };

  const filteredSurahs = useMemo(() => {
    const q = surahFilter.trim().toLowerCase();
    if (!q) return SURAHS;
    return SURAHS.filter(
      (s) =>
        s.englishName.toLowerCase().includes(q) ||
        s.meaning.toLowerCase().includes(q) ||
        s.name.includes(q) ||
        String(s.number) === q
    );
  }, [surahFilter]);

  const surahMeta = SURAHS[selectedSurah - 1] ?? SURAHS[0];
  const pagesRemaining = Math.max(0, 604 - profile.khatamCurrentPage);
  const dailyPagesGoal = Math.max(1, Math.ceil(pagesRemaining / Math.max(1, profile.khatamTargetDays)));

  const readerContainerCls = focusMode
    ? 'fixed inset-0 z-50 overflow-y-auto bg-white dark:bg-slate-950 p-4 md:p-10'
    : 'space-y-5 noor-enter';

  return (
    <div className={readerContainerCls}>
      {/* Sub-navigation bar */}
      {!focusMode && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1 p-1 rounded-2xl liquid-glass overflow-x-auto max-w-full">
            {(
              [
                ['read', 'Read'],
                ['surahs', '114 Surahs'],
                ['juz', '30 Juz'],
                ['page', 'Page View'],
                ['topics', t.topics],
                ['saved', t.bookmarks],
                ['khatam', `${t.khatam} & Hifz`],
              ] as Array<[QuranSubTab, string]>
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setSubTab(id)}
                className={`px-3.5 py-2 text-xs font-medium rounded-xl whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  subTab === id
                    ? 'bg-[var(--noor-accent)] text-[var(--noor-accent-contrast)] shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-white/40 dark:hover:bg-white/10'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">{t.noAudioNotice}</p>
        </div>
      )}

      {/* READ VIEW */}
      {subTab === 'read' && (
        <div className="space-y-5">
          {/* Reader toolbar */}
          <div className="liquid-glass rounded-3xl p-4 md:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={selectedSurah <= 1}
                  onClick={() => setSelectedSurah((n) => Math.max(1, n - 1))}
                  aria-label="Previous surah"
                  className="p-2 rounded-xl hover:bg-slate-900/5 dark:hover:bg-white/10 disabled:opacity-35 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <select
                  aria-label="Select Surah"
                  value={selectedSurah}
                  onChange={(e) => setSelectedSurah(Number(e.target.value))}
                  className="bg-white/60 dark:bg-white/5 border border-slate-900/10 dark:border-white/10 rounded-xl px-3 py-2 text-sm font-medium outline-none"
                >
                  {SURAHS.map((s) => (
                    <option key={s.number} value={s.number} className="text-slate-900">
                      {s.number}. {s.englishName} — {s.name} ({s.ayahs})
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={selectedSurah >= 114}
                  onClick={() => setSelectedSurah((n) => Math.min(114, n + 1))}
                  aria-label="Next surah"
                  className="p-2 rounded-xl hover:bg-slate-900/5 dark:hover:bg-white/10 disabled:opacity-35 cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setMemorizeMask((v) => !v)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-xl border cursor-pointer ${
                    memorizeMask
                      ? 'bg-[var(--noor-accent)] text-[var(--noor-accent-contrast)] border-transparent'
                      : 'bg-white/50 dark:bg-white/5 border-slate-900/10 dark:border-white/10'
                  }`}
                >
                  {memorizeMask ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  Memorize
                </button>
                <button
                  type="button"
                  onClick={() => loadSurah(selectedSurah, true)}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-xl bg-white/50 dark:bg-white/5 border border-slate-900/10 dark:border-white/10 cursor-pointer"
                  title="Download / refresh for offline cache"
                >
                  <Download className="w-3.5 h-3.5" />
                  Cache
                </button>
                <button
                  type="button"
                  onClick={() => setFocusMode((v) => !v)}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-xl bg-white/50 dark:bg-white/5 border border-slate-900/10 dark:border-white/10 cursor-pointer"
                >
                  {focusMode ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
                  {focusMode ? 'Exit focus' : t.focusMode}
                </button>
              </div>
            </div>

            {!focusMode && (
              <div className="flex flex-wrap items-center justify-between gap-2.5 pt-3 border-t border-slate-900/10 dark:border-white/10 text-xs">
                <div className="flex flex-wrap items-center gap-2.5">
                  <label className="flex items-center gap-1.5">
                    <span className="text-slate-500">Script</span>
                    <select
                      value={settings.quranScript}
                      onChange={(e) => onUpdateSettings({ quranScript: e.target.value as 'uthmani' | 'indopak' })}
                      className="bg-white/60 dark:bg-white/5 border border-slate-900/10 dark:border-white/10 rounded-lg px-2 py-1"
                    >
                      <option value="uthmani" className="text-slate-900">Uthmani</option>
                      <option value="indopak" className="text-slate-900">Indo-Pak</option>
                    </select>
                  </label>

                  <label className="flex items-center gap-1.5 cursor-pointer whitespace-nowrap">
                    <input
                      type="checkbox"
                      checked={settings.showTajweed}
                      onChange={(e) => onUpdateSettings({ showTajweed: e.target.checked })}
                      className="accent-[var(--noor-accent)]"
                    />
                    <span>Tajweed</span>
                  </label>

                  <label className="flex items-center gap-1.5 cursor-pointer whitespace-nowrap">
                    <input
                      type="checkbox"
                      checked={settings.showWordByWord}
                      onChange={(e) => onUpdateSettings({ showWordByWord: e.target.checked })}
                      className="accent-[var(--noor-accent)]"
                    />
                    <span>Word-by-word</span>
                  </label>

                  <label className="flex items-center gap-1.5">
                    <span className="text-slate-500">Primary</span>
                    <select
                      value={settings.primaryTranslation}
                      onChange={(e) => onUpdateSettings({ primaryTranslation: e.target.value as AppSettings['primaryTranslation'] })}
                      className="bg-white/60 dark:bg-white/5 border border-slate-900/10 dark:border-white/10 rounded-lg px-2 py-1 max-w-[170px]"
                    >
                      {Object.entries(TRANSLATION_LABELS).map(([k, lbl]) => (
                        <option key={k} value={k} className="text-slate-900">{lbl}</option>
                      ))}
                    </select>
                  </label>

                  <label className="flex items-center gap-1.5">
                    <span className="text-slate-500">Compare</span>
                    <select
                      value={settings.secondaryTranslation}
                      onChange={(e) => onUpdateSettings({ secondaryTranslation: e.target.value as AppSettings['secondaryTranslation'] })}
                      className="bg-white/60 dark:bg-white/5 border border-slate-900/10 dark:border-white/10 rounded-lg px-2 py-1 max-w-[160px]"
                    >
                      <option value="none" className="text-slate-900">Off</option>
                      {Object.entries(TRANSLATION_LABELS).map(([k, lbl]) => (
                        <option key={k} value={k} className="text-slate-900">{lbl}</option>
                      ))}
                    </select>
                  </label>
                </div>

                <label className="flex items-center gap-2 shrink-0">
                  <span className="text-slate-500">Size</span>
                  <input
                    type="range"
                    min={20}
                    max={44}
                    value={settings.quranFontSize}
                    onChange={(e) => onUpdateSettings({ quranFontSize: Number(e.target.value) })}
                    className="w-20 accent-[var(--noor-accent)]"
                  />
                </label>
              </div>
            )}

            {settings.showTajweed && (
              <div className="flex flex-wrap gap-3 text-[11px] pt-2 border-t border-slate-900/5 dark:border-white/5">
                {TAJWEED_LEGEND.map((item) => (
                  <span key={item.rule} className={`${item.className} font-medium`}>
                    ● {item.label}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Surah heading */}
          <div className="text-center py-4">
            <h2 dir="rtl" lang="ar" className="font-arabic text-3xl md:text-4xl">{surahMeta.name}</h2>
            <p className="font-display text-lg font-medium mt-1">
              {surahMeta.number}. {surahMeta.englishName} · {surahMeta.meaning}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {surahMeta.type} · {surahMeta.ayahs} ayahs · Starts Juz {surahMeta.juzStart}, Page {surahMeta.pageStart}
            </p>
          </div>

          {loadState === 'loading' && (
            <div className="liquid-glass rounded-3xl p-10 text-center text-sm text-slate-500">
              {t.loading}
            </div>
          )}

          {loadState === 'error' && (
            <div className="liquid-glass rounded-3xl p-8 text-center space-y-3">
              <p className="text-sm text-slate-600 dark:text-slate-300">{t.offlineFallback}</p>
              <button
                type="button"
                onClick={() => loadSurah(selectedSurah, true)}
                className="px-4 py-2 text-xs font-medium rounded-xl bg-[var(--noor-accent)] text-[var(--noor-accent-contrast)] cursor-pointer"
              >
                {t.retry}
              </button>
            </div>
          )}

          {loadState === 'ready' && surahData && (
            <div className="space-y-4">
              {surahData.ayahs.map((ayah) => {
                const vKey = `${surahData.number}:${ayah.numberInSurah}`;
                const isBookmarked = profile.bookmarks.some((b) => b.id === vKey);
                const hl = profile.highlights[vKey];
                const hlCls = HIGHLIGHT_COLORS.find((c) => c.id === hl)?.cls ?? '';
                const hasNote = Boolean(profile.notes[vKey]);
                const isMasked = memorizeMask && !revealedAyahs[ayah.numberInSurah];
                const primaryText = ayah.translations[settings.primaryTranslation] ?? '';
                const secondaryText =
                  settings.secondaryTranslation !== 'none' ? ayah.translations[settings.secondaryTranslation] ?? '' : '';

                const tajweedSegs =
                  settings.showTajweed && ayah.arabicTajweed ? parseTajweedText(ayah.arabicTajweed) : null;

                return (
                  <article
                    key={vKey}
                    className={`liquid-glass rounded-3xl p-5 md:p-6 transition-colors ${hlCls}`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-4 border-b border-slate-900/5 dark:border-white/5 text-xs text-slate-500">
                      <span className="font-mono-num">
                        {vKey} · Page {ayah.page} · Juz {ayah.juz}
                        {ayah.sajda && <span className="text-[var(--noor-accent)] font-semibold"> · Sajdah</span>}
                      </span>
                      <div className="flex items-center gap-1">
                        {memorizeMask && (
                          <button
                            type="button"
                            onClick={() => setRevealedAyahs((r) => ({ ...r, [ayah.numberInSurah]: !r[ayah.numberInSurah] }))}
                            className="px-2 py-1 rounded-lg hover:bg-slate-900/5 dark:hover:bg-white/10 cursor-pointer"
                          >
                            {isMasked ? 'Reveal' : 'Hide'}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => openTafsir(surahData.number, ayah.numberInSurah, settings.language === 'ur' ? 'ur' : 'en')}
                          className="px-2 py-1 rounded-lg hover:bg-slate-900/5 dark:hover:bg-white/10 cursor-pointer"
                        >
                          Tafsir
                        </button>
                        <button
                          type="button"
                          onClick={() => cycleHighlight(vKey)}
                          className="px-2 py-1 rounded-lg hover:bg-slate-900/5 dark:hover:bg-white/10 cursor-pointer"
                          title="Cycle highlight"
                        >
                          Highlight
                        </button>
                        <button
                          type="button"
                          onClick={() => addToHifz(surahData.number, ayah.numberInSurah, `${surahData.englishName} ${vKey}`)}
                          className="px-2 py-1 rounded-lg hover:bg-slate-900/5 dark:hover:bg-white/10 cursor-pointer"
                        >
                          +Hifz
                        </button>
                        <button
                          type="button"
                          aria-label={`Note for ${vKey}`}
                          onClick={() => setNoteModal({ key: vKey, label: `${surahData.englishName} ${vKey}`, text: profile.notes[vKey] ?? '' })}
                          className={`p-1.5 rounded-lg hover:bg-slate-900/5 dark:hover:bg-white/10 cursor-pointer ${hasNote ? 'text-[var(--noor-accent)]' : ''}`}
                        >
                          <StickyNote className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          aria-label={isBookmarked ? `Remove bookmark ${vKey}` : `Bookmark ${vKey}`}
                          onClick={() => toggleBookmark(surahData.number, ayah.numberInSurah, surahData.englishName, primaryText)}
                          className={`p-1.5 rounded-lg hover:bg-slate-900/5 dark:hover:bg-white/10 cursor-pointer ${isBookmarked ? 'text-[var(--noor-accent)]' : ''}`}
                        >
                          <Bookmark className="w-4 h-4" fill={isBookmarked ? 'currentColor' : 'none'} />
                        </button>
                      </div>
                    </div>

                    {/* Arabic text */}
                    {isMasked ? (
                      <button
                        type="button"
                        onClick={() => setRevealedAyahs((r) => ({ ...r, [ayah.numberInSurah]: true }))}
                        className="w-full py-6 rounded-2xl border border-dashed border-slate-400/50 text-sm text-slate-500 cursor-pointer"
                      >
                        Tap to reveal ayah {vKey} for memorization check
                      </button>
                    ) : (
                      <div className="space-y-4">
                        <p
                          dir="rtl"
                          lang="ar"
                          style={{ fontSize: `${settings.quranFontSize}px` }}
                          className={`${settings.quranScript === 'indopak' ? 'font-indopak' : 'font-arabic'} text-right`}
                        >
                          {tajweedSegs
                            ? tajweedSegs.map((seg, i) => (
                                <span key={i} className={seg.rule !== 'normal' ? `tj-${seg.rule}` : ''}>
                                  {seg.text}
                                </span>
                              ))
                            : settings.quranScript === 'indopak' && ayah.arabicIndopak
                              ? ayah.arabicIndopak
                              : ayah.arabicUthmani}
                        </p>

                        {settings.showWordByWord && ayah.words && ayah.words.length > 0 && (
                          <div dir="rtl" className="flex flex-wrap gap-2.5 pt-2">
                            {ayah.words.map((w) => (
                              <div
                                key={w.position}
                                className="px-2.5 py-2 rounded-xl bg-white/45 dark:bg-white/5 border border-slate-900/5 dark:border-white/5 text-center min-w-[72px]"
                              >
                                <div className="font-arabic text-lg">{settings.quranScript === 'indopak' && w.indopak ? w.indopak : w.uthmani}</div>
                                <div dir="ltr" className="text-[11px] text-slate-600 dark:text-slate-300">{w.translation}</div>
                              </div>
                            ))}
                          </div>
                        )}

                        {/* Translations side-by-side when comparing */}
                        <div className={`grid gap-4 pt-2 ${secondaryText && !compact ? 'md:grid-cols-2' : 'grid-cols-1'}`}>
                          <div
                            dir={settings.primaryTranslation.startsWith('ur') ? 'rtl' : 'ltr'}
                            className={settings.primaryTranslation.startsWith('ur') ? 'font-urdu text-base text-right' : 'text-sm md:text-base leading-relaxed'}
                          >
                            <div dir="ltr" className="text-[11px] text-slate-400 mb-1">
                              {TRANSLATION_LABELS[settings.primaryTranslation]}
                            </div>
                            {primaryText}
                          </div>
                          {secondaryText && (
                            <div
                              dir={settings.secondaryTranslation.startsWith('ur') ? 'rtl' : 'ltr'}
                              className={
                                settings.secondaryTranslation.startsWith('ur')
                                  ? 'font-urdu text-base text-right md:border-s md:ps-4 border-slate-900/10 dark:border-white/10'
                                  : 'text-sm md:text-base leading-relaxed md:border-s md:ps-4 border-slate-900/10 dark:border-white/10'
                              }
                            >
                              <div dir="ltr" className="text-[11px] text-slate-400 mb-1">
                                {TRANSLATION_LABELS[settings.secondaryTranslation]}
                              </div>
                              {secondaryText}
                            </div>
                          )}
                        </div>

                        {profile.notes[vKey] && (
                          <div className="text-xs text-slate-600 dark:text-slate-300 bg-white/40 dark:bg-white/5 rounded-xl p-3">
                            <strong>Note:</strong> {profile.notes[vKey]}
                          </div>
                        )}
                      </div>
                    )}
                  </article>
                );
              })}

              <p className="text-xs text-center text-slate-500 pt-2">
                Source: {surahData.source} · Cached offline on this device.
              </p>
            </div>
          )}
        </div>
      )}

      {/* 114 SURAHS DIRECTORY & ONLINE SEARCH */}
      {subTab === 'surahs' && (
        <div className="space-y-5">
          <div className="liquid-glass rounded-3xl p-5 space-y-4">
            <div className="grid gap-3 md:grid-cols-2">
              <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-white/60 dark:bg-white/5 border border-slate-900/10 dark:border-white/10">
                <Search className="w-4 h-4 text-slate-400" />
                <input
                  type="search"
                  value={surahFilter}
                  onChange={(e) => setSurahFilter(e.target.value)}
                  placeholder="Filter 114 surahs by name or number..."
                  className="flex-1 bg-transparent outline-none text-sm"
                />
              </div>
              <form onSubmit={handleOnlineSearch} className="flex gap-2">
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search inside translation text..."
                  className="flex-1 px-3.5 py-2.5 rounded-xl bg-white/60 dark:bg-white/5 border border-slate-900/10 dark:border-white/10 outline-none text-sm"
                />
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-medium rounded-xl bg-[var(--noor-accent)] text-[var(--noor-accent-contrast)] cursor-pointer"
                >
                  {searching ? '...' : t.search}
                </button>
              </form>
            </div>

            {searchResults.length > 0 && (
              <div className="space-y-2 pt-3 border-t border-slate-900/10 dark:border-white/10">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>{searchResults.length} verse matches</span>
                  <button type="button" onClick={() => setSearchResults([])} className="underline cursor-pointer">Clear</button>
                </div>
                <div className="grid gap-2 max-h-64 overflow-y-auto">
                  {searchResults.map((m, idx) => (
                    <button
                      key={`${m.surah}:${m.ayah}:${idx}`}
                      type="button"
                      onClick={() => {
                        setSelectedSurah(m.surah);
                        setSubTab('read');
                      }}
                      className="text-start p-3 rounded-xl bg-white/45 dark:bg-white/5 hover:bg-white/75 dark:hover:bg-white/10 text-xs cursor-pointer"
                    >
                      <span className="font-semibold">{m.surahName} {m.surah}:{m.ayah}</span>
                      <p className="text-slate-600 dark:text-slate-300 mt-0.5 line-clamp-2">{m.text}</p>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className={`grid gap-3 ${compact ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'}`}>
            {filteredSurahs.map((s) => (
              <button
                key={s.number}
                type="button"
                onClick={() => {
                  setSelectedSurah(s.number);
                  setSubTab('read');
                }}
                className="liquid-glass rounded-2xl p-4 flex items-center justify-between gap-3 text-start hover:border-[var(--noor-accent)]/50 transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-9 h-9 rounded-xl bg-[var(--noor-accent-soft)] text-[var(--noor-accent)] font-mono-num text-xs font-semibold flex items-center justify-center shrink-0">
                    {s.number}
                  </span>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold truncate">{s.englishName}</div>
                    <div className="text-xs text-slate-500 truncate">{s.meaning} · {s.ayahs} ayahs · {s.type}</div>
                  </div>
                </div>
                <span dir="rtl" lang="ar" className="font-arabic text-xl shrink-0">{s.name}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* 30 JUZ INDEX */}
      {subTab === 'juz' && (
        <div className={`grid gap-3 ${compact ? 'grid-cols-2' : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-5'}`}>
          {JUZ_INDEX.map((j) => {
            const s = SURAHS[j.startSurah - 1];
            return (
              <button
                key={j.juz}
                type="button"
                onClick={() => {
                  setSelectedSurah(j.startSurah);
                  setSubTab('read');
                }}
                className="liquid-glass rounded-2xl p-4 text-start hover:border-[var(--noor-accent)]/50 transition-colors cursor-pointer"
              >
                <div className="font-display text-base font-semibold">Juz {j.juz}</div>
                <div className="text-xs text-slate-500 mt-1">{s.englishName} {j.startSurah}:{j.startAyah}</div>
                <div className="text-[11px] text-slate-400 font-mono-num mt-0.5">Page {j.page}</div>
              </button>
            );
          })}
        </div>
      )}

      {/* 604 PAGE MUSHAF VIEW */}
      {subTab === 'page' && (
        <div className="liquid-glass rounded-3xl p-5 md:p-8 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={pageNum <= 1}
                onClick={() => setPageNum((p) => Math.max(1, p - 1))}
                className="px-3 py-2 rounded-xl bg-white/50 dark:bg-white/5 border border-slate-900/10 dark:border-white/10 text-xs disabled:opacity-40 cursor-pointer"
              >
                Prev page
              </button>
              <input
                type="number"
                min={1}
                max={604}
                aria-label="Mushaf page number"
                value={pageNum}
                onChange={(e) => setPageNum(Math.max(1, Math.min(604, Number(e.target.value) || 1)))}
                className="w-20 text-center font-mono-num px-2 py-2 rounded-xl bg-white/60 dark:bg-white/5 border border-slate-900/10 dark:border-white/10 text-sm"
              />
              <button
                type="button"
                disabled={pageNum >= 604}
                onClick={() => setPageNum((p) => Math.min(604, p + 1))}
                className="px-3 py-2 rounded-xl bg-white/50 dark:bg-white/5 border border-slate-900/10 dark:border-white/10 text-xs disabled:opacity-40 cursor-pointer"
              >
                Next page
              </button>
            </div>
            <button
              type="button"
              onClick={() => onUpdateProfile((p) => ({ ...p, khatamCurrentPage: pageNum }))}
              className="px-3.5 py-2 rounded-xl bg-[var(--noor-accent)] text-[var(--noor-accent-contrast)] text-xs font-medium cursor-pointer"
            >
              Mark Khatam page {pageNum}
            </button>
          </div>

          {pageLoading && <p className="text-center text-sm text-slate-500 py-8">{t.loading}</p>}
          {!pageLoading && !pageData && <p className="text-center text-sm text-slate-500 py-8">{t.offlineFallback}</p>}
          {!pageLoading && pageData && (
            <div dir="rtl" lang="ar" className="font-arabic text-2xl md:text-3xl leading-[2.4] text-justify">
              {pageData.ayahs.map((a) => (
                <span key={a.number}>
                  {a.text}{' '}
                  <span className="inline-block font-mono-num text-sm text-[var(--noor-accent)] mx-1">
                    ({a.numberInSurah})
                  </span>
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TOPICS & SAJDAH MARKERS */}
      {subTab === 'topics' && (
        <div className="grid gap-6 md:grid-cols-2">
          <section className="liquid-glass rounded-3xl p-5 md:p-6 space-y-4">
            <h2 className="font-display text-lg font-semibold">Topic Index</h2>
            <div className="space-y-4">
              {TOPIC_INDEX.map((topic) => (
                <div key={topic.topic} className="space-y-1.5">
                  <h3 className="text-sm font-medium">{topic.topic}</h3>
                  <div className="flex flex-wrap gap-2">
                    {topic.verses.map((v) => (
                      <button
                        key={v.key}
                        type="button"
                        onClick={() => {
                          setSelectedSurah(Number(v.key.split(':')[0]));
                          setSubTab('read');
                        }}
                        className="px-3 py-1.5 rounded-xl bg-white/50 dark:bg-white/5 border border-slate-900/10 dark:border-white/10 text-xs hover:border-[var(--noor-accent)] cursor-pointer"
                      >
                        {v.label}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="liquid-glass rounded-3xl p-5 md:p-6 space-y-4">
            <h2 className="font-display text-lg font-semibold">15 Sajdah Tilawah Markers</h2>
            <div className="divide-y divide-slate-900/5 dark:divide-white/5 max-h-[380px] overflow-y-auto">
              {SAJDAH_VERSES.map((sv) => {
                const s = SURAHS[sv.surah - 1];
                return (
                  <button
                    key={`${sv.surah}:${sv.ayah}`}
                    type="button"
                    onClick={() => {
                      setSelectedSurah(sv.surah);
                      setSubTab('read');
                    }}
                    className="w-full py-2.5 flex items-center justify-between text-start text-sm hover:text-[var(--noor-accent)] cursor-pointer"
                  >
                    <span>{s.englishName} {sv.surah}:{sv.ayah}</span>
                    <span className="text-xs text-slate-500">{sv.type}</span>
                  </button>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* BOOKMARKS, FOLDERS, NOTES & HIGHLIGHTS */}
      {subTab === 'saved' && (
        <div className="liquid-glass rounded-3xl p-5 md:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-lg font-semibold">Bookmarks, Folders & Notes</h2>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={newFolder}
                onChange={(e) => setNewFolder(e.target.value)}
                placeholder="New folder..."
                className="px-3 py-1.5 text-xs rounded-xl bg-white/60 dark:bg-white/5 border border-slate-900/10 dark:border-white/10"
              />
              <button
                type="button"
                onClick={() => {
                  const f = newFolder.trim();
                  if (!f || profile.folders.includes(f)) return;
                  onUpdateProfile((p) => ({ ...p, folders: [...p.folders, f] }));
                  setSelectedFolder(f);
                  setNewFolder('');
                }}
                className="px-3 py-1.5 text-xs rounded-xl bg-[var(--noor-accent)] text-[var(--noor-accent-contrast)] cursor-pointer"
              >
                Add folder
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {profile.folders.map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setSelectedFolder(f)}
                className={`px-3 py-1.5 text-xs rounded-xl border cursor-pointer ${
                  selectedFolder === f
                    ? 'bg-[var(--noor-accent)] text-[var(--noor-accent-contrast)] border-transparent'
                    : 'bg-white/45 dark:bg-white/5 border-slate-900/10 dark:border-white/10'
                }`}
              >
                {f} ({profile.bookmarks.filter((b) => b.folder === f).length})
              </button>
            ))}
          </div>

          <div className="space-y-2.5">
            {profile.bookmarks.filter((b) => b.folder === selectedFolder).length === 0 ? (
              <p className="text-sm text-slate-500 py-6 text-center">
                No bookmarks in &ldquo;{selectedFolder}&rdquo; yet. Tap the bookmark icon on any ayah while reading.
              </p>
            ) : (
              profile.bookmarks
                .filter((b) => b.folder === selectedFolder)
                .map((b) => (
                  <div key={b.id} className="p-4 rounded-2xl bg-white/45 dark:bg-white/5 flex items-start justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedSurah(b.surah);
                        setSubTab('read');
                      }}
                      className="text-start flex-1 cursor-pointer"
                    >
                      <div className="text-sm font-semibold">{b.surahName} {b.surah}:{b.ayah}</div>
                      <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">{b.snippet}</p>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateProfile((p) => ({ ...p, bookmarks: p.bookmarks.filter((x) => x.id !== b.id) }))
                      }
                      className="text-xs text-rose-600 hover:underline cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                ))
            )}
          </div>
        </div>
      )}

      {/* KHATAM PLANNER & HIFZ REVISION */}
      {subTab === 'khatam' && (
        <div className="grid gap-6 md:grid-cols-2">
          <section className="liquid-glass rounded-3xl p-5 md:p-6 space-y-4">
            <h2 className="font-display text-lg font-semibold flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-[var(--noor-accent)]" />
              Khatam Planner
            </h2>
            <div className="grid grid-cols-2 gap-3">
              <label className="text-xs space-y-1">
                <span className="text-slate-500">Current page (1–604)</span>
                <input
                  type="number"
                  min={1}
                  max={604}
                  value={profile.khatamCurrentPage}
                  onChange={(e) => onUpdateProfile((p) => ({ ...p, khatamCurrentPage: Math.max(1, Math.min(604, Number(e.target.value) || 1)) }))}
                  className="w-full px-3 py-2 rounded-xl bg-white/60 dark:bg-white/5 border border-slate-900/10 dark:border-white/10 font-mono-num"
                />
              </label>
              <label className="text-xs space-y-1">
                <span className="text-slate-500">Target days remaining</span>
                <input
                  type="number"
                  min={1}
                  max={365}
                  value={profile.khatamTargetDays}
                  onChange={(e) => onUpdateProfile((p) => ({ ...p, khatamTargetDays: Math.max(1, Number(e.target.value) || 30) }))}
                  className="w-full px-3 py-2 rounded-xl bg-white/60 dark:bg-white/5 border border-slate-900/10 dark:border-white/10 font-mono-num"
                />
              </label>
            </div>
            <div className="h-2.5 rounded-full bg-slate-900/10 dark:bg-white/10 overflow-hidden">
              <div
                className="h-full bg-[var(--noor-accent)] transition-all"
                style={{ width: `${Math.min(100, Math.round((profile.khatamCurrentPage / 604) * 100))}%` }}
              />
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              {pagesRemaining} pages remaining · Goal: <strong className="font-mono-num">{dailyPagesGoal} pages/day</strong>
            </p>
            <button
              type="button"
              onClick={() =>
                onUpdateProfile((p) => ({
                  ...p,
                  khatamCurrentPage: Math.min(604, p.khatamCurrentPage + dailyPagesGoal),
                  quranPagesLog: {
                    ...p.quranPagesLog,
                    [new Date().toISOString().slice(0, 10)]:
                      (p.quranPagesLog[new Date().toISOString().slice(0, 10)] ?? 0) + dailyPagesGoal,
                  },
                }))
              }
              className="px-4 py-2 rounded-xl bg-[var(--noor-accent)] text-[var(--noor-accent-contrast)] text-xs font-medium cursor-pointer"
            >
              Log today&apos;s +{dailyPagesGoal} pages
            </button>
          </section>

          <section className="liquid-glass rounded-3xl p-5 md:p-6 space-y-4">
            <h2 className="font-display text-lg font-semibold">Hifz Revision Schedule</h2>
            {profile.hifzItems.length === 0 ? (
              <p className="text-xs text-slate-500">Tap &ldquo;+Hifz&rdquo; on any ayah while reading to track memorization and revision streaks.</p>
            ) : (
              <div className="space-y-2 max-h-52 overflow-y-auto">
                {profile.hifzItems.map((item) => (
                  <div key={item.key} className="p-3 rounded-xl bg-white/45 dark:bg-white/5 flex items-center justify-between gap-2 text-xs">
                    <div>
                      <div className="font-semibold">{item.label}</div>
                      <div className="text-slate-500">Stage: {item.stage} · Next: {item.nextReview}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const stages: Array<'new' | 'learning' | 'review' | 'mastered'> = ['new', 'learning', 'review', 'mastered'];
                        const nextStage = stages[Math.min(stages.length - 1, stages.indexOf(item.stage) + 1)];
                        const days = nextStage === 'mastered' ? 14 : nextStage === 'review' ? 5 : 2;
                        const nextReview = new Date(Date.now() + days * 86400000).toISOString().slice(0, 10);
                        onUpdateProfile((p) => ({
                          ...p,
                          hifzItems: p.hifzItems.map((x) =>
                            x.key === item.key ? { ...x, stage: nextStage, streak: x.streak + 1, nextReview } : x
                          ),
                        }));
                      }}
                      className="px-2.5 py-1 rounded-lg bg-[var(--noor-accent)] text-[var(--noor-accent-contrast)] cursor-pointer"
                    >
                      Reviewed
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="pt-3 border-t border-slate-900/10 dark:border-white/10 space-y-2">
              <h3 className="text-xs font-semibold text-slate-600 dark:text-slate-300">Similar-Verse Practice (Mutashabihat)</h3>
              {SIMILAR_VERSE_PAIRS.map((pair) => (
                <button
                  key={pair.title}
                  type="button"
                  onClick={() => setPairPreview(pair)}
                  className="w-full text-start p-2.5 rounded-xl bg-white/40 dark:bg-white/5 hover:bg-white/70 dark:hover:bg-white/10 text-xs cursor-pointer"
                >
                  <span className="font-medium">{pair.title}</span>
                  <span className="text-slate-500"> · {pair.a} vs {pair.b}</span>
                </button>
              ))}
              {pairPreview && (
                <div className="p-3 rounded-xl bg-[var(--noor-accent-soft)] text-xs space-y-2">
                  <p>{pairPreview.tip}</p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedSurah(Number(pairPreview.a.split(':')[0]));
                        setSubTab('read');
                      }}
                      className="underline cursor-pointer"
                    >
                      Open {pairPreview.a}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedSurah(Number(pairPreview.b.split(':')[0]));
                        setSubTab('read');
                      }}
                      className="underline cursor-pointer"
                    >
                      Open {pairPreview.b}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </section>
        </div>
      )}

      {/* Note modal */}
      {noteModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/45 backdrop-blur-sm flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="Ayah note">
          <div className="w-full max-w-md liquid-glass-strong rounded-3xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-semibold">Note · {noteModal.label}</h3>
              <button type="button" onClick={() => setNoteModal(null)} aria-label="Close note" className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <textarea
              rows={4}
              value={noteModal.text}
              onChange={(e) => setNoteModal({ ...noteModal, text: e.target.value })}
              placeholder="Write your personal reflection..."
              className="w-full p-3 rounded-2xl bg-white/60 dark:bg-white/5 border border-slate-900/10 dark:border-white/10 text-sm outline-none"
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setNoteModal(null)} className="px-4 py-2 text-xs rounded-xl cursor-pointer">
                {t.cancel}
              </button>
              <button
                type="button"
                onClick={() => {
                  onUpdateProfile((p) => {
                    const next = { ...p.notes };
                    if (noteModal.text.trim()) next[noteModal.key] = noteModal.text.trim();
                    else delete next[noteModal.key];
                    return { ...p, notes: next };
                  });
                  setNoteModal(null);
                }}
                className="px-4 py-2 text-xs rounded-xl bg-[var(--noor-accent)] text-[var(--noor-accent-contrast)] font-medium cursor-pointer"
              >
                {t.save}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Verified Tafsir modal */}
      {tafsirModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/45 backdrop-blur-sm flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="Tafsir">
          <div className="w-full max-w-2xl max-h-[80vh] flex flex-col liquid-glass-strong rounded-3xl p-6 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <h3 className="font-display font-semibold">Tafsir · {tafsirModal.key}</h3>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const [s, a] = tafsirModal.key.split(':').map(Number);
                    openTafsir(s, a, 'en');
                  }}
                  className={`px-2.5 py-1 text-xs rounded-lg cursor-pointer ${tafsirModal.lang === 'en' ? 'bg-[var(--noor-accent)] text-[var(--noor-accent-contrast)]' : 'bg-white/40 dark:bg-white/10'}`}
                >
                  EN
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const [s, a] = tafsirModal.key.split(':').map(Number);
                    openTafsir(s, a, 'ur');
                  }}
                  className={`px-2.5 py-1 text-xs rounded-lg cursor-pointer ${tafsirModal.lang === 'ur' ? 'bg-[var(--noor-accent)] text-[var(--noor-accent-contrast)]' : 'bg-white/40 dark:bg-white/10'}`}
                >
                  اردو
                </button>
                <button type="button" onClick={() => setTafsirModal(null)} aria-label="Close tafsir" className="cursor-pointer">
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="overflow-y-auto text-sm leading-relaxed space-y-3">
              {tafsirModal.state === 'loading' && <p className="text-slate-500">{t.loading}</p>}
              {tafsirModal.state === 'error' && <p className="text-slate-500">{t.offlineFallback}</p>}
              {tafsirModal.state === 'ready' && (
                <>
                  <p dir={tafsirModal.lang === 'ur' ? 'rtl' : 'ltr'} className={tafsirModal.lang === 'ur' ? 'font-urdu text-base text-right whitespace-pre-wrap' : 'whitespace-pre-wrap'}>
                    {tafsirModal.text}
                  </p>
                  <p className="text-xs text-slate-500 pt-2 border-t border-slate-900/10 dark:border-white/10">
                    Source: {tafsirModal.source}
                  </p>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
