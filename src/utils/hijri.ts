export interface HijriDate {
  year: number;
  month: number; // 1-12
  day: number; // 1-30
  monthName: string;
  monthNameAr: string;
}

export const HIJRI_MONTHS = [
  { en: 'Muharram', ar: 'محرم' },
  { en: 'Safar', ar: 'صفر' },
  { en: "Rabi' al-Awwal", ar: 'ربيع الأول' },
  { en: "Rabi' al-Thani", ar: 'ربيع الثاني' },
  { en: 'Jumada al-Ula', ar: 'جمادى الأولى' },
  { en: 'Jumada al-Thaniyah', ar: 'جمادى الآخرة' },
  { en: 'Rajab', ar: 'رجب' },
  { en: "Sha'ban", ar: 'شعبان' },
  { en: 'Ramadan', ar: 'رمضان' },
  { en: 'Shawwal', ar: 'شوال' },
  { en: "Dhu al-Qi'dah", ar: 'ذو القعدة' },
  { en: 'Dhu al-Hijjah', ar: 'ذو الحجة' },
];

/** Kuwaiti / Tabular Islamic calendar conversion (deterministic, works 100% offline) */
export function gregorianToHijri(date: Date, offsetDays = 0): HijriDate {
  const adj = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate() + offsetDays));
  let y = adj.getUTCFullYear();
  let m = adj.getUTCMonth() + 1;
  const d = adj.getUTCDate();

  if (m < 3) {
    y -= 1;
    m += 12;
  }
  const a = Math.floor(y / 100);
  const b = 2 - a + Math.floor(a / 4);
  const jd = Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + b - 1524;

  const l = jd - 1948440 + 10632;
  const n = Math.floor((l - 1) / 10631);
  const l1 = l - 10631 * n + 354;
  const j =
    Math.floor((10985 - l1) / 5316) * Math.floor((50 * l1) / 17719) +
    Math.floor(l1 / 5670) * Math.floor((43 * l1) / 15238);
  const l2 =
    l1 -
    Math.floor((30 - j) / 15) * Math.floor((17719 * j) / 50) -
    Math.floor(j / 16) * Math.floor((15238 * j) / 43) +
    29;
  const month = Math.floor((24 * l2) / 709);
  const day = l2 - Math.floor((709 * month) / 24);
  const year = 30 * n + j - 30;

  const info = HIJRI_MONTHS[Math.max(0, Math.min(11, month - 1))];
  return { year, month, day, monthName: info.en, monthNameAr: info.ar };
}

export function hijriToGregorian(hYear: number, hMonth: number, hDay: number): Date {
  const jd =
    Math.floor((11 * hYear + 3) / 30) +
    354 * hYear +
    30 * hMonth -
    Math.floor((hMonth - 1) / 2) +
    hDay +
    1948440 -
    385;

  const l = jd + 68569;
  const n = Math.floor((4 * l) / 146097);
  const l1 = l - Math.floor((146097 * n + 3) / 4);
  const i = Math.floor((4000 * (l1 + 1)) / 1461001);
  const l2 = l1 - Math.floor((1461 * i) / 4) + 31;
  const j = Math.floor((80 * l2) / 2447);
  const day = l2 - Math.floor((2447 * j) / 80);
  const l3 = Math.floor(j / 11);
  const month = j + 2 - 12 * l3;
  const year = 100 * (n - 49) + i + l3;

  return new Date(Date.UTC(year, month - 1, day));
}

export interface IslamicEvent {
  month: number;
  day: number;
  title: string;
  note: string;
  kind: 'major' | 'fasting' | 'historic';
}

export const ISLAMIC_EVENTS: IslamicEvent[] = [
  { month: 1, day: 1, title: 'Islamic New Year', note: 'Start of Muharram', kind: 'major' },
  { month: 1, day: 9, title: "Tasu'a", note: 'Recommended fast alongside Ashura', kind: 'fasting' },
  { month: 1, day: 10, title: 'Day of Ashura', note: 'Sunnah fast expiating the previous year (Sahih Muslim 1162)', kind: 'fasting' },
  { month: 3, day: 12, title: "Rabi' al-Awwal 12", note: 'Commonly remembered date of the Prophet’s birth (sallallahu alayhi wa sallam)', kind: 'historic' },
  { month: 7, day: 27, title: "Isra' and Mi'raj (remembered)", note: 'Night Journey commonly commemorated on 27 Rajab', kind: 'historic' },
  { month: 8, day: 15, title: "Mid-Sha'ban", note: 'Middle of Sha‘ban (Ayyam al-Beed)', kind: 'fasting' },
  { month: 9, day: 1, title: 'First Day of Ramadan', note: 'Beginning of obligatory fasting', kind: 'major' },
  { month: 9, day: 21, title: 'Last Ten Nights Begin', note: 'Seek Laylat al-Qadr on the odd nights', kind: 'major' },
  { month: 9, day: 27, title: '27th Night of Ramadan', note: 'One of the odd nights to seek Laylat al-Qadr', kind: 'major' },
  { month: 10, day: 1, title: 'Eid al-Fitr', note: 'Festival of Breaking the Fast (fasting prohibited)', kind: 'major' },
  { month: 12, day: 1, title: 'First Ten Days of Dhu al-Hijjah', note: 'Days of increased dhikr and righteous deeds', kind: 'major' },
  { month: 12, day: 9, title: 'Day of Arafah', note: 'Sunnah fast for non-pilgrims (Sahih Muslim 1162)', kind: 'fasting' },
  { month: 12, day: 10, title: 'Eid al-Adha', note: 'Festival of Sacrifice (fasting prohibited)', kind: 'major' },
];

export function isWhiteFastDay(hijriDay: number): boolean {
  return hijriDay === 13 || hijriDay === 14 || hijriDay === 15;
}

export function getEventsForHijri(month: number, day: number): IslamicEvent[] {
  return ISLAMIC_EVENTS.filter((e) => e.month === month && e.day === day);
}
