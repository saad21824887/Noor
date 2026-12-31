import { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Compass,
  Home,
  LayoutGrid,
  MessageCircle,
  Monitor,
  Search,
  Smartphone,
  Sparkles,
  Tablet,
} from 'lucide-react';
import { AppSettings, AppTab, LayoutMode, NoorState, UserProfile } from './types/noor';
import { createDefaultProfile, createDefaultState, loadState, saveState } from './utils/storage';
import { calculatePrayerTimes, getSkyPhase, getTimeZoneOffsetMinutesForDate } from './utils/prayerTimes';
import { getTranslations, isRtlLanguage } from './utils/i18n';
import { BrandIcon } from './components/AppIcons';
import { GlobalSearchModal } from './components/GlobalSearchModal';
import { AskNoorModal } from './components/AskNoorModal';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PWAInstallButton } from './components/PWAInstallButton';
import { WELCOME_NOTICE_KEY, WelcomeNoticeModal } from './components/WelcomeNoticeModal';
import { HomeView } from './components/HomeView';
import { QuranView } from './components/QuranView';
import { WorshipView } from './components/WorshipView';
import { LearnView } from './components/LearnView';
import { MoreView } from './components/MoreView';

export default function App() {
  const [state, setState] = useState<NoorState>(() => loadState());
  const [activeTab, setActiveTab] = useState<AppTab>('home');
  const [navExtra, setNavExtra] = useState<{ surah?: number; worshipSection?: string; learnSection?: string; moreSection?: string }>({});
  const [searchOpen, setSearchOpen] = useState(false);
  const [askOpen, setAskOpen] = useState(false);
  const [welcomeOpen, setWelcomeOpen] = useState(() => {
    if (typeof window === 'undefined') return false;
    try {
      return window.localStorage.getItem(WELCOME_NOTICE_KEY) !== '1';
    } catch {
      return true;
    }
  });
  const [now, setNow] = useState(() => new Date());
  const [viewportWidth, setViewportWidth] = useState(() => (typeof window !== 'undefined' ? window.innerWidth : 1280));

  const { settings } = state;
  const activeProfile = state.profiles.find((p) => p.id === state.activeProfileId) ?? state.profiles[0];
  const t = getTranslations(settings.language);

  // Save state offline in localStorage on every update
  useEffect(() => {
    saveState(state);
  }, [state]);

  // Live clock tick every second for countdown accuracy
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  // Track window width for Auto responsive mode
  useEffect(() => {
    const onResize = () => setViewportWidth(window.innerWidth);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Sync <html> theme, dark class, RTL dir, lang, accessibility attributes
  useEffect(() => {
    const root = document.documentElement;
    root.lang = settings.language;
    root.dir = isRtlLanguage(settings.language) ? 'rtl' : 'ltr';
    root.setAttribute('data-theme', settings.theme);
    root.setAttribute('data-text-scale', settings.textScale);
    root.setAttribute('data-reduce-transparency', String(settings.reduceTransparency));
    root.setAttribute('data-reduce-motion', String(settings.reduceMotion));

    const prefersDark = window.matchMedia?.('(prefers-color-scheme: dark)').matches;
    const useDark = settings.colorMode === 'dark' || (settings.colorMode === 'system' && prefersDark);
    root.classList.toggle('dark', useDark);
  }, [settings.language, settings.theme, settings.colorMode, settings.textScale, settings.reduceTransparency, settings.reduceMotion]);

  const prayerTimes = useMemo(() => {
    const offset = getTimeZoneOffsetMinutesForDate(now, settings.location.ianaTz, settings.location.tzOffsetMinutes);
    return calculatePrayerTimes({
      year: now.getFullYear(),
      month: now.getMonth() + 1,
      day: now.getDate(),
      lat: settings.location.lat,
      lng: settings.location.lng,
      tzOffsetMinutes: offset,
      method: settings.method,
      school: settings.school,
      highLatRule: settings.highLatRule,
      adjustments: settings.adjustments,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    settings.location,
    settings.method,
    settings.school,
    settings.highLatRule,
    settings.adjustments,
  ]);

  const skyPhase = getSkyPhase(now, prayerTimes);

  const updateSettings = (patch: Partial<AppSettings>) => {
    setState((prev) => ({ ...prev, settings: { ...prev.settings, ...patch } }));
  };

  const updateProfile = (fn: (p: UserProfile) => UserProfile) => {
    setState((prev) => ({
      ...prev,
      profiles: prev.profiles.map((p) => (p.id === activeProfile.id ? fn(p) : p)),
    }));
  };

  const navigate = (tab: AppTab, extra?: { surah?: number; worshipSection?: string; learnSection?: string; moreSection?: string }) => {
    setActiveTab(tab);
    setNavExtra(extra ?? {});
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Determine effective layout version: dedicated Mobile, Tab (Tablet), or PC
  const effectiveLayout: 'mobile' | 'tablet' | 'pc' =
    settings.layoutMode !== 'auto'
      ? settings.layoutMode
      : viewportWidth < 720
        ? 'mobile'
        : viewportWidth < 1100
          ? 'tablet'
          : 'pc';

  const compact = effectiveLayout === 'mobile';

  const navItems: Array<{ id: AppTab; label: string; icon: typeof Home }> = [
    { id: 'home', label: t.tabs.home, icon: Home },
    { id: 'quran', label: t.tabs.quran, icon: BookOpen },
    { id: 'worship', label: t.tabs.worship, icon: Compass },
    { id: 'learn', label: t.tabs.learn, icon: Sparkles },
    { id: 'more', label: t.tabs.more, icon: LayoutGrid },
  ];

  const skyBgClass = settings.skyGradientEnabled ? `sky-${skyPhase}` : 'bg-slate-100 dark:bg-slate-950';

  const shellFrameClass =
    settings.layoutMode === 'mobile'
      ? 'max-w-[430px] mx-auto my-0 sm:my-6 sm:rounded-[36px] sm:border sm:border-slate-900/10 dark:sm:border-white/15 sm:shadow-2xl overflow-hidden min-h-screen sm:min-h-[820px]'
      : settings.layoutMode === 'tablet'
        ? 'max-w-[920px] mx-auto my-0 sm:my-6 sm:rounded-[32px] sm:border sm:border-slate-900/10 dark:sm:border-white/15 sm:shadow-2xl overflow-hidden min-h-screen sm:min-h-[760px]'
        : 'min-h-screen w-full';

  return (
    <div className={`min-h-screen w-full transition-colors duration-700 ${skyBgClass}`}>
      <div className={`relative flex ${effectiveLayout === 'pc' || effectiveLayout === 'tablet' ? 'flex-row' : 'flex-col'} ${shellFrameClass}`}>
        {/* PC SIDEBAR RAIL (full width with labels) */}
        {effectiveLayout === 'pc' && (
          <aside className="hidden lg:flex flex-col justify-between w-64 shrink-0 p-5 border-e border-slate-900/10 dark:border-white/10 liquid-glass sticky top-0 h-screen no-print">
            <div className="space-y-8">
              <div className="flex items-center gap-2.5 px-2">
                <span className="w-9 h-9 rounded-2xl bg-[var(--noor-accent)] text-[var(--noor-accent-contrast)] flex items-center justify-center shadow-sm">
                  <BrandIcon icon={settings.appIcon} className="w-5 h-5" />
                </span>
                <span className="font-display text-xl font-semibold tracking-tight whitespace-nowrap">{t.appName}</span>
              </div>

              <nav className="space-y-1.5" aria-label="Main navigation">
                {navItems.map((item) => {
                  const active = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => navigate(item.id)}
                      className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-medium transition-all cursor-pointer whitespace-nowrap ${
                        active
                          ? 'bg-[var(--noor-accent)] text-[var(--noor-accent-contrast)] shadow-sm'
                          : 'text-slate-600 dark:text-slate-300 hover:bg-white/50 dark:hover:bg-white/10'
                      }`}
                    >
                      <item.icon className="w-5 h-5 shrink-0" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </nav>
            </div>

            <div className="space-y-3">
              {/* Separate Tab / Mobile / PC layout version selector */}
              <div className="p-1 rounded-2xl bg-white/45 dark:bg-white/5 border border-slate-900/10 dark:border-white/10 grid grid-cols-3 gap-1">
                {(
                  [
                    ['mobile', t.layoutMobile, Smartphone],
                    ['tablet', t.layoutTablet, Tablet],
                    ['pc', t.layoutPc, Monitor],
                  ] as Array<[LayoutMode, string, typeof Monitor]>
                ).map(([mode, lbl, Icon]) => {
                  const isActive = effectiveLayout === mode;
                  return (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => updateSettings({ layoutMode: mode })}
                      className={`flex flex-col items-center justify-center py-2 rounded-xl text-[10px] font-medium cursor-pointer transition-colors ${
                        isActive
                          ? 'bg-[var(--noor-accent)] text-[var(--noor-accent-contrast)]'
                          : 'text-slate-600 dark:text-slate-300 hover:bg-white/40 dark:hover:bg-white/10'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 mb-0.5" />
                      {lbl}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => setAskOpen(true)}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl bg-[var(--noor-accent)] text-[var(--noor-accent-contrast)] text-xs font-medium cursor-pointer shadow-sm hover:opacity-90 transition-opacity"
              >
                <MessageCircle className="w-4 h-4" />
                Ask Noor
              </button>
              <PWAInstallButton variant="sidebar" />
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl bg-white/55 dark:bg-white/5 border border-slate-900/10 dark:border-white/10 text-xs font-medium cursor-pointer"
              >
                <Search className="w-4 h-4" />
                {t.search}
              </button>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 px-1 leading-snug">
                {t.offlineReady}
              </p>
            </div>
          </aside>
        )}

        {/* TABLET (TAB) COMPACT ICON RAIL */}
        {effectiveLayout === 'tablet' && (
          <aside className="flex flex-col items-center justify-between w-20 shrink-0 py-5 border-e border-slate-900/10 dark:border-white/10 liquid-glass sticky top-0 h-screen no-print">
            <div className="space-y-6 flex flex-col items-center">
              <span className="w-10 h-10 rounded-2xl bg-[var(--noor-accent)] text-[var(--noor-accent-contrast)] flex items-center justify-center shadow-sm">
                <BrandIcon icon={settings.appIcon} className="w-5 h-5" />
              </span>
              <nav className="space-y-2 flex flex-col items-center" aria-label="Tablet navigation">
                {navItems.map((item) => {
                  const active = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => navigate(item.id)}
                      className={`w-14 h-14 rounded-2xl flex flex-col items-center justify-center text-[10px] font-medium cursor-pointer transition-colors ${
                        active
                          ? 'bg-[var(--noor-accent)] text-[var(--noor-accent-contrast)] shadow-sm'
                          : 'text-slate-600 dark:text-slate-300 hover:bg-white/45 dark:hover:bg-white/10'
                      }`}
                    >
                      <item.icon className="w-5 h-5 mb-0.5" />
                      <span className="truncate max-w-[52px]">{item.label}</span>
                    </button>
                  );
                })}
              </nav>
            </div>

            <div className="flex flex-col gap-1.5">
              <button
                type="button"
                aria-label="Ask Noor"
                onClick={() => setAskOpen(true)}
                className="w-10 h-10 rounded-xl bg-[var(--noor-accent)] text-[var(--noor-accent-contrast)] flex items-center justify-center cursor-pointer shadow-sm"
                title="Ask Noor"
              >
                <MessageCircle className="w-4 h-4" />
              </button>
              <button
                type="button"
                aria-label="Global search"
                onClick={() => setSearchOpen(true)}
                className="w-10 h-10 rounded-xl bg-white/50 dark:bg-white/5 flex items-center justify-center cursor-pointer"
              >
                <Search className="w-4 h-4" />
              </button>
              <button
                type="button"
                aria-label="Switch to PC version"
                onClick={() => updateSettings({ layoutMode: 'pc' })}
                className="w-10 h-10 rounded-xl bg-white/50 dark:bg-white/5 flex items-center justify-center cursor-pointer"
                title="PC version"
              >
                <Monitor className="w-4 h-4" />
              </button>
              <button
                type="button"
                aria-label="Switch to Mobile version"
                onClick={() => updateSettings({ layoutMode: 'mobile' })}
                className="w-10 h-10 rounded-xl bg-white/50 dark:bg-white/5 flex items-center justify-center cursor-pointer"
                title="Mobile version"
              >
                <Smartphone className="w-4 h-4" />
              </button>
            </div>
          </aside>
        )}

        {/* MAIN CONTENT AREA */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Clean Top Bar (Mobile / Tablet / contextual PC header) */}
          <header className="sticky top-0 z-30 flex items-center justify-between gap-4 px-4 md:px-8 h-14 border-b border-slate-900/10 dark:border-white/10 liquid-glass no-print">
            {effectiveLayout === 'pc' ? (
              <span className="font-display text-base font-semibold tracking-tight whitespace-nowrap shrink-0">
                {navItems.find((n) => n.id === activeTab)?.label}
              </span>
            ) : (
              <a
                href="#home"
                onClick={(e) => {
                  e.preventDefault();
                  navigate('home');
                }}
                className="flex items-center gap-2 font-display text-lg font-semibold tracking-tight whitespace-nowrap shrink-0"
              >
                {effectiveLayout === 'mobile' && (
                  <BrandIcon icon={settings.appIcon} className="w-5 h-5 text-[var(--noor-accent)]" />
                )}
                <span>{t.appName}</span>
              </a>
            )}

            <div className="flex items-center gap-2 shrink-0">
              {effectiveLayout === 'mobile' && (
                <button
                  type="button"
                  onClick={() => updateSettings({ layoutMode: 'tablet' })}
                  aria-label="Switch to Tab version"
                  className="p-2 rounded-xl hover:bg-slate-900/5 dark:hover:bg-white/10 cursor-pointer"
                  title="Tab version"
                >
                  <Tablet className="w-4 h-4" />
                </button>
              )}
              {effectiveLayout === 'mobile' && (
                <button
                  type="button"
                  onClick={() => updateSettings({ layoutMode: 'pc' })}
                  aria-label="Switch to PC version"
                  className="p-2 rounded-xl hover:bg-slate-900/5 dark:hover:bg-white/10 cursor-pointer"
                  title="PC version"
                >
                  <Monitor className="w-4 h-4" />
                </button>
              )}
              {effectiveLayout !== 'pc' && (
                <button
                  type="button"
                  onClick={() => setAskOpen(true)}
                  aria-label="Ask Noor"
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--noor-accent)] text-[var(--noor-accent-contrast)] text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer shadow-sm"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Ask Noor</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                aria-label="Open global search"
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/50 dark:bg-white/10 border border-slate-900/10 dark:border-white/10 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Search className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{t.search}</span>
              </button>
            </div>
          </header>

          <main className={`flex-1 w-full max-w-6xl mx-auto px-4 md:px-8 pt-6 ${effectiveLayout === 'mobile' ? 'pb-24' : 'pb-12'}`}>
            {activeTab === 'home' && (
              <HomeView
                settings={settings}
                profile={activeProfile}
                prayerTimes={prayerTimes}
                skyPhase={skyPhase}
                now={now}
                compact={compact}
                onNavigate={navigate}
                onUpdateProfile={updateProfile}
              />
            )}
            {activeTab === 'quran' && (
              <QuranView
                settings={settings}
                profile={activeProfile}
                initialSurah={navExtra.surah ?? 1}
                compact={compact}
                onUpdateSettings={updateSettings}
                onUpdateProfile={updateProfile}
              />
            )}
            {activeTab === 'worship' && (
              <WorshipView
                settings={settings}
                profile={activeProfile}
                initialSection={navExtra.worshipSection}
                compact={compact}
                onUpdateSettings={updateSettings}
                onUpdateProfile={updateProfile}
              />
            )}
            {activeTab === 'learn' && (
              <LearnView
                settings={settings}
                profile={activeProfile}
                initialSection={navExtra.learnSection}
                compact={compact}
                onUpdateProfile={updateProfile}
              />
            )}
            {activeTab === 'more' && (
              <MoreView
                state={state}
                profile={activeProfile}
                prayerTimes={prayerTimes}
                initialSection={navExtra.moreSection}
                onUpdateSettings={updateSettings}
                onUpdateProfile={updateProfile}
                onSelectProfile={(id) => setState((prev) => ({ ...prev, activeProfileId: id }))}
                onAddProfile={(name, isKid) => {
                  const p = createDefaultProfile(name, isKid);
                  setState((prev) => ({ ...prev, profiles: [...prev.profiles, p], activeProfileId: p.id }));
                }}
                onUpdateSharedKhatam={(sharedKhatam) => setState((prev) => ({ ...prev, sharedKhatam }))}
                onReplaceState={(next) => setState(next)}
                onResetAll={() => setState(createDefaultState())}
              />
            )}
          </main>
        </div>

        {/* MOBILE FLOATING LIQUID-GLASS BOTTOM TAB BAR */}
        {effectiveLayout === 'mobile' && (
          <nav
            aria-label="Mobile bottom navigation"
            className="fixed bottom-3 left-1/2 -translate-x-1/2 w-[calc(100%-24px)] max-w-[406px] z-40 liquid-glass-strong rounded-3xl px-2 py-1.5 grid grid-cols-5 items-center no-print"
          >
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigate(item.id)}
                  className={`flex flex-col items-center justify-center min-h-[48px] rounded-2xl transition-all cursor-pointer ${
                    active ? 'text-[var(--noor-accent)] font-semibold' : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <item.icon className="w-5 h-5" />
                  <span className="text-[10px] mt-0.5 truncate max-w-[64px]">{item.label}</span>
                </button>
              );
            })}
          </nav>
        )}
      </div>

      <OfflineIndicator />
      <GlobalSearchModal open={searchOpen} onClose={() => setSearchOpen(false)} onNavigate={navigate} />
      <AskNoorModal open={askOpen} language={settings.language} onClose={() => setAskOpen(false)} />
      <WelcomeNoticeModal
        open={welcomeOpen}
        language={settings.language}
        onDismiss={() => {
          setWelcomeOpen(false);
          try {
            window.localStorage.setItem(WELCOME_NOTICE_KEY, '1');
          } catch {
            // ignore storage errors
          }
        }}
      />
    </div>
  );
}
