export type Language = 'en' | 'ur' | 'ar';
export type ThemeColor = 'emerald' | 'sapphire' | 'amber' | 'rose' | 'slate';
export type ColorMode = 'light' | 'dark' | 'system';
export type LayoutMode = 'auto' | 'mobile' | 'tablet' | 'pc';
export type AppTab = 'home' | 'quran' | 'worship' | 'learn' | 'more';
export type SkyPhase = 'fajr' | 'sunrise' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';
export type AsrSchool = 'shafi' | 'hanafi';
export type CalcMethodId =
  | 'MWL'
  | 'ISNA'
  | 'EGYPT'
  | 'MAKKAH'
  | 'KARACHI'
  | 'TEHRAN'
  | 'JAFARI'
  | 'SINGAPORE'
  | 'DIYANET';

export type HighLatRule = 'angle' | 'middle' | 'oneSeventh' | 'none';
export type TextScale = 'normal' | 'large' | 'xlarge';
export type AppIconId = 'crescent' | 'arch' | 'star' | 'minimal';
export type QuranScript = 'uthmani' | 'indopak';

export interface CityLocation {
  id: string;
  name: string;
  country: string;
  lat: number;
  lng: number;
  tzOffsetMinutes: number; // standard offset or browser-resolved
  ianaTz?: string;
  defaultMethod: CalcMethodId;
  defaultSchool: AsrSchool;
}

export interface PrayerAdjustments {
  fajr: number;
  sunrise: number;
  dhuhr: number;
  asr: number;
  maghrib: number;
  isha: number;
}

export interface PrayerReminders {
  fajr: 'off' | 'silent' | 'tone';
  sunrise: 'off' | 'silent' | 'tone';
  dhuhr: 'off' | 'silent' | 'tone';
  asr: 'off' | 'silent' | 'tone';
  maghrib: 'off' | 'silent' | 'tone';
  isha: 'off' | 'silent' | 'tone';
}

export interface PrayerTimesResult {
  date: Date;
  fajr: Date;
  sunrise: Date;
  dhuhr: Date;
  asr: Date;
  maghrib: Date;
  isha: Date;
  ishraq: Date;
  duhaStart: Date;
  midnight: Date;
  tahajjud: Date;
  forbidden: Array<{ label: string; start: Date; end: Date }>;
}

export interface UserProfile {
  id: string;
  name: string;
  isKid: boolean;
  avatarIcon: AppIconId;
  createdAt: string;
  prayerLog: Record<string, Record<'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha', boolean>>;
  sunnahLog: Record<string, Record<string, boolean>>;
  qazaCounts: Record<'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha' | 'witr', number>;
  fastingLog: Record<string, 'ramadan' | 'sunnah' | 'qaza' | 'nafl'>;
  dhikrCount: number;
  dhikrHistory: Record<string, number>;
  dhikrTarget: number;
  dhikrLabel: string;
  quranPagesLog: Record<string, number>;
  habits: Array<{ id: string; title: string; target: number; completedDates: string[] }>;
  customChecklist: Array<{ id: string; text: string; done: boolean }>;
  journal: Array<{ id: string; date: string; text: string }>;
  bookmarks: Array<{
    id: string;
    surah: number;
    ayah: number;
    surahName: string;
    snippet: string;
    folder: string;
    createdAt: string;
  }>;
  highlights: Record<string, string>; // "surah:ayah" -> color key
  notes: Record<string, string>; // "surah:ayah" -> note text
  folders: string[];
  hifzItems: Array<{
    key: string; // "surah:ayah"
    label: string;
    stage: 'new' | 'learning' | 'review' | 'mastered';
    nextReview: string;
    streak: number;
  }>;
  khatamTargetDays: number;
  khatamStartDate: string;
  khatamCurrentPage: number;
  ramadan: {
    taraweeh: Record<number, boolean>;
    lastTenChecklist: Record<number, string[]>;
    sehriReminder: boolean;
    iftarReminder: boolean;
    charityGoal: number;
    charityGiven: number;
  };
  hajjChecklist: Record<string, boolean>;
  tawafCount: number;
  saiCount: number;
  nikahChecklist: Record<string, boolean>;
  sadaqahLog: Array<{ id: string; date: string; amount: number; category: string; note: string }>;
  debtsLog: Array<{ id: string; type: 'owed_by_me' | 'owed_to_me'; person: string; amount: number; note: string; settled: boolean }>;
  willNotes: {
    executors: string;
    bequests: string;
    funeralWishes: string;
    updatedAt: string;
  };
  completedLessons: string[];
  quizScores: Record<string, number>;
  kidsRewards: {
    stars: number;
    completedStories: string[];
    dailyGoodDeeds: string[];
  };
}

export interface HomeSectionConfig {
  id: 'nextPrayer' | 'dailyAyah' | 'checklist' | 'nightTimes' | 'quickTools' | 'ramadan';
  visible: boolean;
}

export interface AppSettings {
  language: Language;
  theme: ThemeColor;
  colorMode: ColorMode;
  layoutMode: LayoutMode;
  appIcon: AppIconId;
  textScale: TextScale;
  reduceTransparency: boolean;
  reduceMotion: boolean;
  skyGradientEnabled: boolean;
  location: CityLocation;
  method: CalcMethodId;
  school: AsrSchool;
  highLatRule: HighLatRule;
  adjustments: PrayerAdjustments;
  reminders: PrayerReminders;
  hijriOffset: number;
  quranScript: QuranScript;
  quranFontSize: number;
  showTajweed: boolean;
  showWordByWord: boolean;
  primaryTranslation: 'en.sahih' | 'en.asad' | 'ur.jalandhry' | 'ur.ahmedali';
  secondaryTranslation: 'none' | 'en.sahih' | 'en.asad' | 'ur.jalandhry' | 'ur.ahmedali';
  currencySymbol: string;
  homeSections: HomeSectionConfig[];
  use24Hour: boolean;
}

export interface SharedKhatam {
  title: string;
  juzAssigned: Record<number, { memberName: string; done: boolean }>;
}

export interface NoorState {
  version: number;
  settings: AppSettings;
  profiles: UserProfile[];
  activeProfileId: string;
  sharedKhatam: SharedKhatam;
}
