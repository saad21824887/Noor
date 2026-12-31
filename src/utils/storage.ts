import { NoorState, UserProfile } from '../types/noor';
import { CITIES } from '../data/referenceData';

export const STORAGE_KEY = 'noor_companion_state_v1';
const DB_NAME = 'noor_offline_cache_v1';
const STORE_NAME = 'kv';

export function todayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function createDefaultProfile(name = 'Personal', isKid = false): UserProfile {
  const id = `profile_${Math.random().toString(36).slice(2, 9)}`;
  const today = todayKey();
  return {
    id,
    name,
    isKid,
    avatarIcon: isKid ? 'star' : 'crescent',
    createdAt: new Date().toISOString(),
    prayerLog: {},
    sunnahLog: {},
    qazaCounts: { fajr: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0, witr: 0 },
    fastingLog: {},
    dhikrCount: 0,
    dhikrHistory: {},
    dhikrTarget: 33,
    dhikrLabel: 'SubhanAllah',
    quranPagesLog: {},
    habits: [
      { id: 'h_quran', title: 'Read 2 pages of Quran', target: 30, completedDates: [] },
      { id: 'h_adhkar', title: 'Morning & evening adhkar', target: 30, completedDates: [] },
      { id: 'h_charity', title: 'Daily act of kindness or charity', target: 30, completedDates: [] },
    ],
    customChecklist: [
      { id: 'c_1', text: 'Send salawat on the Prophet (sallallahu alayhi wa sallam)', done: false },
      { id: 'c_2', text: 'Review daily ayah reflection', done: false },
      { id: 'c_3', text: 'Check on a family member', done: false },
    ],
    journal: [],
    bookmarks: [],
    highlights: {},
    notes: {},
    folders: ['Favorites', 'Reflection', 'Memorization'],
    hifzItems: [],
    khatamTargetDays: 30,
    khatamStartDate: today,
    khatamCurrentPage: 1,
    ramadan: {
      taraweeh: {},
      lastTenChecklist: {},
      sehriReminder: true,
      iftarReminder: true,
      charityGoal: 300,
      charityGiven: 0,
    },
    hajjChecklist: {},
    tawafCount: 0,
    saiCount: 0,
    nikahChecklist: {},
    sadaqahLog: [],
    debtsLog: [],
    willNotes: { executors: '', bequests: '', funeralWishes: '', updatedAt: '' },
    completedLessons: [],
    quizScores: {},
    kidsRewards: { stars: 0, completedStories: [], dailyGoodDeeds: [] },
  };
}

export function createDefaultState(): NoorState {
  const defaultProfile = createDefaultProfile('Personal', false);
  const juzAssigned: Record<number, { memberName: string; done: boolean }> = {};
  for (let i = 1; i <= 30; i++) {
    juzAssigned[i] = { memberName: '', done: false };
  }
  return {
    version: 1,
    settings: {
      language: 'en',
      theme: 'emerald',
      colorMode: 'light',
      layoutMode: 'auto',
      appIcon: 'crescent',
      textScale: 'normal',
      reduceTransparency: false,
      reduceMotion: false,
      skyGradientEnabled: true,
      location: CITIES[0], // Makkah default until user picks or uses GPS
      method: CITIES[0].defaultMethod,
      school: CITIES[0].defaultSchool,
      highLatRule: 'angle',
      adjustments: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 },
      reminders: { fajr: 'silent', sunrise: 'off', dhuhr: 'silent', asr: 'silent', maghrib: 'silent', isha: 'silent' },
      hijriOffset: 0,
      quranScript: 'uthmani',
      quranFontSize: 28,
      showTajweed: false,
      showWordByWord: false,
      primaryTranslation: 'en.sahih',
      secondaryTranslation: 'ur.jalandhry',
      currencySymbol: '$',
      use24Hour: false,
      homeSections: [
        { id: 'nextPrayer', visible: true },
        { id: 'dailyAyah', visible: true },
        { id: 'checklist', visible: true },
        { id: 'nightTimes', visible: true },
        { id: 'quickTools', visible: true },
        { id: 'ramadan', visible: false },
      ],
    },
    profiles: [defaultProfile],
    activeProfileId: defaultProfile.id,
    sharedKhatam: {
      title: 'Family Khatam',
      juzAssigned,
    },
  };
}

export function loadState(): NoorState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultState();
    const parsed = JSON.parse(raw) as Partial<NoorState>;
    const fallback = createDefaultState();
    if (!parsed.profiles || !parsed.profiles.length || !parsed.settings) return fallback;
    return {
      version: 1,
      settings: {
        ...fallback.settings,
        ...parsed.settings,
        adjustments: { ...fallback.settings.adjustments, ...(parsed.settings.adjustments ?? {}) },
        reminders: { ...fallback.settings.reminders, ...(parsed.settings.reminders ?? {}) },
        homeSections: parsed.settings.homeSections?.length ? parsed.settings.homeSections : fallback.settings.homeSections,
      },
      profiles: parsed.profiles,
      activeProfileId: parsed.activeProfileId ?? parsed.profiles[0].id,
      sharedKhatam: parsed.sharedKhatam ?? fallback.sharedKhatam,
    };
  } catch {
    return createDefaultState();
  }
}

export function saveState(state: NoorState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Storage quota full — silently keep in memory
  }
}

export function clearAllLocalData(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
    if (typeof indexedDB !== 'undefined') {
      indexedDB.deleteDatabase(DB_NAME);
    }
  } catch {
    // ignore
  }
}

/* IndexedDB helper for large verified Quran & Hadith offline cache */
function openCacheDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => resolve(null);
  });
}

export async function idbGet<T>(key: string): Promise<T | null> {
  const db = await openCacheDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(key);
      req.onsuccess = () => resolve((req.result as T) ?? null);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function idbSet<T>(key: string, value: T): Promise<void> {
  const db = await openCacheDb();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(value, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function getCacheCount(): Promise<number> {
  const db = await openCacheDb();
  if (!db) return 0;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).count();
      req.onsuccess = () => resolve(req.result ?? 0);
      req.onerror = () => resolve(0);
    } catch {
      resolve(0);
    }
  });
}

export function playShortGentleTone(): void {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(528, ctx.currentTime);
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.12, ctx.currentTime + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.65);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.7);
  } catch {
    // Web Audio blocked or unavailable
  }
}
