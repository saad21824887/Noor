import { useMemo, useState } from 'react';
import { Search, X, BookOpen, Compass, Sparkles, Settings, Calculator } from 'lucide-react';
import { SURAHS, TOPIC_INDEX } from '../data/surahs';
import { GLOSSARY_TERMS, NAMES_99, VERIFIED_DUA_INDEX } from '../data/referenceData';
import { AppTab } from '../types/noor';

interface Props {
  open: boolean;
  onClose: () => void;
  onNavigate: (tab: AppTab, extra?: { surah?: number; learnSection?: string; moreSection?: string; worshipSection?: string }) => void;
}

export function GlobalSearchModal({ open, onClose, onNavigate }: Props) {
  const [query, setQuery] = useState('');

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const out: Array<{ id: string; title: string; subtitle: string; kind: string; action: () => void }> = [];

    const quickTools = [
      { id: 't_qibla', title: 'Qibla Compass & Mosque Finder', subtitle: 'Worship · Direction to Makkah', tab: 'worship' as AppTab, worshipSection: 'qibla' },
      { id: 't_timetable', title: 'Monthly Prayer Timetable & PDF', subtitle: 'Worship · Print or save PDF', tab: 'worship' as AppTab, worshipSection: 'timetable' },
      { id: 't_tasbih', title: 'Tasbih & Sunnah Checklist', subtitle: 'Worship · Dhikr counter', tab: 'worship' as AppTab, worshipSection: 'tasbih' },
      { id: 't_hajj', title: 'Hajj & Umrah Guide', subtitle: 'Worship · Tawaf & Sa‘i counters', tab: 'worship' as AppTab, worshipSection: 'hajj' },
      { id: 't_zakat', title: 'Zakat, Fidya, Kaffarah & Inheritance', subtitle: 'More · Calculators', tab: 'more' as AppTab, moreSection: 'calculators' },
      { id: 't_ramadan', title: 'Ramadan Planner', subtitle: 'More · Sehri, Iftar, Taraweeh', tab: 'more' as AppTab, moreSection: 'ramadan' },
      { id: 't_eid', title: 'Eid Card Maker & Baby Names', subtitle: 'More · Life & Tools', tab: 'more' as AppTab, moreSection: 'life' },
      { id: 't_family', title: 'Family Profiles, Shared Khatam & Kids Mode', subtitle: 'More · Family', tab: 'more' as AppTab, moreSection: 'family' },
      { id: 't_settings', title: 'Appearance, Language, RTL & Backup', subtitle: 'More · Settings', tab: 'more' as AppTab, moreSection: 'settings' },
    ];

    for (const t of quickTools) {
      if (!q || t.title.toLowerCase().includes(q) || t.subtitle.toLowerCase().includes(q)) {
        out.push({
          id: t.id,
          title: t.title,
          subtitle: t.subtitle,
          kind: 'tool',
          action: () => onNavigate(t.tab, { worshipSection: t.worshipSection, moreSection: t.moreSection }),
        });
      }
    }

    if (q) {
      for (const s of SURAHS) {
        if (
          s.englishName.toLowerCase().includes(q) ||
          s.meaning.toLowerCase().includes(q) ||
          s.name.includes(q) ||
          String(s.number) === q
        ) {
          out.push({
            id: `s_${s.number}`,
            title: `${s.number}. ${s.englishName} (${s.name})`,
            subtitle: `${s.meaning} · ${s.ayahs} ayahs · ${s.type}`,
            kind: 'quran',
            action: () => onNavigate('quran', { surah: s.number }),
          });
        }
      }
      for (const topic of TOPIC_INDEX) {
        if (topic.topic.toLowerCase().includes(q)) {
          const firstSurah = Number(topic.verses[0].key.split(':')[0]);
          out.push({
            id: `tp_${topic.topic}`,
            title: topic.topic,
            subtitle: `Topic · ${topic.verses.map((v) => v.label).join(', ')}`,
            kind: 'quran',
            action: () => onNavigate('quran', { surah: firstSurah }),
          });
        }
      }
      for (const n of NAMES_99) {
        if (n.tr.toLowerCase().includes(q) || n.en.toLowerCase().includes(q) || n.ar.includes(q) || n.ur.includes(q)) {
          out.push({
            id: `n_${n.n}`,
            title: `${n.tr} (${n.ar})`,
            subtitle: `99 Names · ${n.en}`,
            kind: 'learn',
            action: () => onNavigate('learn', { learnSection: 'duas' }),
          });
        }
      }
      for (const d of VERIFIED_DUA_INDEX) {
        if (d.title.toLowerCase().includes(q) || d.category.toLowerCase().includes(q)) {
          out.push({
            id: d.id,
            title: d.title,
            subtitle: `Dua · ${d.reference}`,
            kind: 'learn',
            action: () => onNavigate('learn', { learnSection: 'duas' }),
          });
        }
      }
      for (const g of GLOSSARY_TERMS) {
        if (g.term.toLowerCase().includes(q) || g.def.toLowerCase().includes(q)) {
          out.push({
            id: `g_${g.term}`,
            title: g.term,
            subtitle: `Glossary · ${g.def}`,
            kind: 'learn',
            action: () => onNavigate('learn', { learnSection: 'fiqh' }),
          });
        }
      }
    }

    return out.slice(0, 24);
  }, [query, onNavigate]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center p-4 pt-16 bg-slate-950/45 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Global search"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl liquid-glass-strong rounded-3xl overflow-hidden noor-enter"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-5 py-4 border-b border-slate-900/10 dark:border-white/10">
          <Search className="w-5 h-5 text-slate-500 shrink-0" />
          <input
            type="search"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search surahs, duas, 99 names, glossary, tools..."
            aria-label="Search Noor"
            className="flex-1 bg-transparent outline-none text-base placeholder:text-slate-400"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="p-2 rounded-full hover:bg-slate-900/5 dark:hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto divide-y divide-slate-900/5 dark:divide-white/5">
          {results.length === 0 ? (
            <p className="p-8 text-center text-sm text-slate-500">No matches found for &ldquo;{query}&rdquo;.</p>
          ) : (
            results.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  item.action();
                  onClose();
                }}
                className="w-full text-start flex items-center gap-3 px-5 py-3.5 hover:bg-slate-900/5 dark:hover:bg-white/5 transition-colors cursor-pointer"
              >
                <span className="text-slate-500 shrink-0">
                  {item.kind === 'quran' ? (
                    <BookOpen className="w-4 h-4" />
                  ) : item.kind === 'learn' ? (
                    <Sparkles className="w-4 h-4" />
                  ) : item.id.includes('zakat') ? (
                    <Calculator className="w-4 h-4" />
                  ) : item.id.includes('settings') ? (
                    <Settings className="w-4 h-4" />
                  ) : (
                    <Compass className="w-4 h-4" />
                  )}
                </span>
                <div className="min-w-0">
                  <div className="text-sm font-medium truncate">{item.title}</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 truncate">{item.subtitle}</div>
                </div>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
