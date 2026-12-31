import { AsrSchool, CalcMethodId, HighLatRule, PrayerAdjustments, PrayerTimesResult, SkyPhase } from '../types/noor';

export interface CalcMethodParams {
  id: CalcMethodId;
  name: string;
  fajrAngle: number;
  ishaAngle?: number;
  ishaMinutes?: number;
  maghribMinutes?: number;
  maghribAngle?: number;
}

export const CALC_METHODS: Record<CalcMethodId, CalcMethodParams> = {
  MWL: { id: 'MWL', name: 'Muslim World League', fajrAngle: 18, ishaAngle: 17 },
  ISNA: { id: 'ISNA', name: 'Islamic Society of North America', fajrAngle: 15, ishaAngle: 15 },
  EGYPT: { id: 'EGYPT', name: 'Egyptian General Authority', fajrAngle: 19.5, ishaAngle: 17.5 },
  MAKKAH: { id: 'MAKKAH', name: 'Umm al-Qura (Makkah)', fajrAngle: 18.5, ishaMinutes: 90 },
  KARACHI: { id: 'KARACHI', name: 'Univ. of Islamic Sciences, Karachi', fajrAngle: 18, ishaAngle: 18 },
  TEHRAN: { id: 'TEHRAN', name: 'Institute of Geophysics, Tehran', fajrAngle: 17.7, ishaAngle: 14, maghribAngle: 4.5 },
  JAFARI: { id: 'JAFARI', name: 'Shia Ithna-Ashari (Leva Qum)', fajrAngle: 16, ishaAngle: 14, maghribAngle: 4 },
  SINGAPORE: { id: 'SINGAPORE', name: 'MUIS Singapore / JAKIM', fajrAngle: 20, ishaAngle: 18 },
  DIYANET: { id: 'DIYANET', name: 'Diyanet İşleri Başkanlığı', fajrAngle: 18, ishaAngle: 17 },
};

const dtr = (d: number) => (d * Math.PI) / 180;
const rtd = (r: number) => (r * 180) / Math.PI;
const fixAngle = (a: number) => a - 360 * Math.floor(a / 360);
const fixHour = (h: number) => h - 24 * Math.floor(h / 24);

function julianDate(year: number, month: number, day: number): number {
  let y = year;
  let m = month;
  if (m <= 2) {
    y -= 1;
    m += 12;
  }
  const A = Math.floor(y / 100);
  const B = 2 - A + Math.floor(A / 4);
  return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + day + B - 1524.5;
}

/** Sun declination (degrees) & equation of time (hours) via Meeus approximation */
function sunPosition(jd: number): { declination: number; eqTime: number } {
  const D = jd - 2451545.0;
  const g = fixAngle(357.529 + 0.98560028 * D);
  const q = fixAngle(280.459 + 0.98564736 * D);
  const L = fixAngle(q + 1.915 * Math.sin(dtr(g)) + 0.020 * Math.sin(dtr(2 * g)));
  const e = 23.439 - 0.00000036 * D;
  const RA = rtd(Math.atan2(Math.cos(dtr(e)) * Math.sin(dtr(L)), Math.cos(dtr(L)))) / 15;
  const eqTime = q / 15 - fixHour(RA);
  const declination = rtd(Math.asin(Math.sin(dtr(e)) * Math.sin(dtr(L))));
  return { declination, eqTime };
}

function sunAngleTime(jd: number, lat: number, angle: number, direction: 'ccw' | 'cw', transit: number): number | null {
  const { declination } = sunPosition(jd);
  const cosH =
    (-Math.sin(dtr(angle)) - Math.sin(dtr(lat)) * Math.sin(dtr(declination))) /
    (Math.cos(dtr(lat)) * Math.cos(dtr(declination)));
  if (cosH < -1 || cosH > 1) return null;
  const t = rtd(Math.acos(cosH)) / 15;
  return transit + (direction === 'ccw' ? -t : t);
}

function asrTime(jd: number, lat: number, factor: number, transit: number): number {
  const { declination } = sunPosition(jd);
  const angle = -rtd(Math.atan(1 / (factor + Math.tan(dtr(Math.abs(lat - declination))))));
  const res = sunAngleTime(jd, lat, angle, 'cw', transit);
  return res ?? transit + 4;
}

function applyHighLat(
  baseTime: number | null,
  angle: number,
  nightDuration: number,
  reference: number,
  direction: 'ccw' | 'cw',
  rule: HighLatRule
): number {
  let portion = 0.5;
  if (rule === 'oneSeventh') portion = 1 / 7;
  else if (rule === 'angle') portion = angle / 60;
  else if (rule === 'none') return baseTime ?? reference;

  const limit = portion * nightDuration;
  if (baseTime === null) {
    return direction === 'ccw' ? reference - limit : reference + limit;
  }
  const diff = direction === 'ccw' ? fixHour(reference - baseTime) : fixHour(baseTime - reference);
  if (Number.isNaN(diff) || diff > limit) {
    return direction === 'ccw' ? reference - limit : reference + limit;
  }
  return baseTime;
}

export function getTimeZoneOffsetMinutesForDate(date: Date, ianaTz?: string, fallbackOffsetMinutes = 0): number {
  if (!ianaTz) return fallbackOffsetMinutes;
  try {
    const utcDate = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate(), 12, 0, 0));
    const fmt = new Intl.DateTimeFormat('en-US', {
      timeZone: ianaTz,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    });
    const parts = Object.fromEntries(fmt.formatToParts(utcDate).map((p) => [p.type, p.value]));
    const localAsUtc = Date.UTC(
      Number(parts.year),
      Number(parts.month) - 1,
      Number(parts.day),
      Number(parts.hour === '24' ? '0' : parts.hour),
      Number(parts.minute),
      Number(parts.second)
    );
    return Math.round((localAsUtc - utcDate.getTime()) / 60000);
  } catch {
    return fallbackOffsetMinutes;
  }
}

function hoursToDate(year: number, month: number, day: number, hours: number, tzOffsetMinutes: number, adjustMinutes: number): Date {
  // Construct UTC instant corresponding to local clock hour in target timezone
  const localMidnightUtc = Date.UTC(year, month - 1, day, 0, 0, 0);
  const totalMinutes = Math.round(hours * 60 + adjustMinutes);
  return new Date(localMidnightUtc + (totalMinutes - tzOffsetMinutes) * 60000);
}

export function calculatePrayerTimes(params: {
  year: number;
  month: number; // 1-12
  day: number; // 1-31
  lat: number;
  lng: number;
  tzOffsetMinutes: number;
  method: CalcMethodId;
  school: AsrSchool;
  highLatRule?: HighLatRule;
  adjustments?: Partial<PrayerAdjustments>;
}): PrayerTimesResult {
  const { year, month, day, lat, lng, tzOffsetMinutes, method, school, highLatRule = 'angle', adjustments = {} } = params;
  const m = CALC_METHODS[method];
  const tzHours = tzOffsetMinutes / 60;
  const jd = julianDate(year, month, day) - lng / (15 * 24);

  const midDay = (fraction: number) => {
    const { eqTime } = sunPosition(jd + fraction);
    return fixHour(12 - eqTime) + tzHours - lng / 15;
  };

  const dhuhrRaw = midDay(0.5);
  const sunriseRaw = sunAngleTime(jd + 0.25, lat, 0.833, 'ccw', midDay(0.25)) ?? dhuhrRaw - 6;
  const sunsetRaw = sunAngleTime(jd + 0.75, lat, 0.833, 'cw', midDay(0.75)) ?? dhuhrRaw + 6;
  const nightDuration = fixHour(sunriseRaw - sunsetRaw);

  let fajrRaw = sunAngleTime(jd + 0.2, lat, m.fajrAngle, 'ccw', midDay(0.2));
  fajrRaw = applyHighLat(fajrRaw, m.fajrAngle, nightDuration, sunriseRaw, 'ccw', highLatRule);

  const asrFactor = school === 'hanafi' ? 2 : 1;
  const asrRaw = asrTime(jd + 0.625, lat, asrFactor, midDay(0.625));

  let maghribRaw = sunsetRaw;
  if (m.maghribAngle) {
    maghribRaw = sunAngleTime(jd + 0.77, lat, m.maghribAngle, 'cw', midDay(0.77)) ?? sunsetRaw + 0.2;
  } else if (m.maghribMinutes) {
    maghribRaw = sunsetRaw + m.maghribMinutes / 60;
  }

  let ishaRaw: number;
  if (m.ishaMinutes) {
    ishaRaw = maghribRaw + m.ishaMinutes / 60;
  } else {
    const ishaAngle = m.ishaAngle ?? 17;
    const raw = sunAngleTime(jd + 0.82, lat, ishaAngle, 'cw', midDay(0.82));
    ishaRaw = applyHighLat(raw, ishaAngle, nightDuration, sunsetRaw, 'cw', highLatRule);
  }

  const fajr = hoursToDate(year, month, day, fajrRaw, tzOffsetMinutes, adjustments.fajr ?? 0);
  const sunrise = hoursToDate(year, month, day, sunriseRaw, tzOffsetMinutes, adjustments.sunrise ?? 0);
  const dhuhr = hoursToDate(year, month, day, dhuhrRaw, tzOffsetMinutes, adjustments.dhuhr ?? 0);
  const asr = hoursToDate(year, month, day, asrRaw, tzOffsetMinutes, adjustments.asr ?? 0);
  const maghrib = hoursToDate(year, month, day, maghribRaw, tzOffsetMinutes, adjustments.maghrib ?? 0);
  const isha = hoursToDate(year, month, day, ishaRaw, tzOffsetMinutes, adjustments.isha ?? 0);

  // Derived Islamic night and sunnah timings
  const ishraq = new Date(sunrise.getTime() + 15 * 60000);
  const duhaStart = new Date(sunrise.getTime() + 20 * 60000);

  // Next day Fajr approximation for exact midnight & last-third (Tahajjud)
  const nextFajrMs = fajr.getTime() + 24 * 3600000;
  const nightMs = Math.max(0, nextFajrMs - maghrib.getTime());
  const midnight = new Date(maghrib.getTime() + nightMs / 2);
  const tahajjud = new Date(maghrib.getTime() + (nightMs * 2) / 3);

  const forbidden = [
    { label: 'At sunrise (until ~15 min after)', start: sunrise, end: new Date(sunrise.getTime() + 15 * 60000) },
    { label: 'Solar zenith (Zawal, before Dhuhr)', start: new Date(dhuhr.getTime() - 10 * 60000), end: dhuhr },
    { label: 'At sunset (until Maghrib)', start: new Date(maghrib.getTime() - 15 * 60000), end: maghrib },
  ];

  return {
    date: new Date(Date.UTC(year, month - 1, day)),
    fajr,
    sunrise,
    dhuhr,
    asr,
    maghrib,
    isha,
    ishraq,
    duhaStart,
    midnight,
    tahajjud,
    forbidden,
  };
}

export function formatPrayerClock(date: Date, ianaTz: string | undefined, tzOffsetMinutes: number, use24Hour: boolean): string {
  if (ianaTz) {
    try {
      return new Intl.DateTimeFormat('en-US', {
        timeZone: ianaTz,
        hour: '2-digit',
        minute: '2-digit',
        hour12: !use24Hour,
      }).format(date);
    } catch {
      // fall through to numeric offset formatting
    }
  }
  const shifted = new Date(date.getTime() + tzOffsetMinutes * 60000);
  const h24 = shifted.getUTCHours();
  const min = String(shifted.getUTCMinutes()).padStart(2, '0');
  if (use24Hour) return `${String(h24).padStart(2, '0')}:${min}`;
  const period = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${min} ${period}`;
}

export function getSkyPhase(now: Date, times: PrayerTimesResult): SkyPhase {
  const t = now.getTime();
  if (t >= times.isha.getTime() || t < times.fajr.getTime()) return 'isha';
  if (t < times.sunrise.getTime()) return 'fajr';
  if (t < times.sunrise.getTime() + 90 * 60000) return 'sunrise';
  if (t < times.asr.getTime()) return 'dhuhr';
  if (t < times.maghrib.getTime() - 25 * 60000) return 'asr';
  return 'maghrib';
}

export function getNextPrayer(now: Date, times: PrayerTimesResult): {
  key: 'fajr' | 'sunrise' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';
  name: string;
  time: Date;
  remainingMs: number;
} {
  const list: Array<{ key: 'fajr' | 'sunrise' | 'dhuhr' | 'asr' | 'maghrib' | 'isha'; name: string; time: Date }> = [
    { key: 'fajr', name: 'Fajr', time: times.fajr },
    { key: 'sunrise', name: 'Sunrise', time: times.sunrise },
    { key: 'dhuhr', name: 'Dhuhr', time: times.dhuhr },
    { key: 'asr', name: 'Asr', time: times.asr },
    { key: 'maghrib', name: 'Maghrib', time: times.maghrib },
    { key: 'isha', name: 'Isha', time: times.isha },
  ];
  const nowMs = now.getTime();
  for (const p of list) {
    if (p.time.getTime() > nowMs) {
      return { ...p, remainingMs: p.time.getTime() - nowMs };
    }
  }
  const tomorrowFajr = new Date(times.fajr.getTime() + 24 * 3600000);
  return { key: 'fajr', name: 'Fajr', time: tomorrowFajr, remainingMs: tomorrowFajr.getTime() - nowMs };
}

export function formatCountdown(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

/** Great-circle bearing (degrees clockwise from North) & distance (km) to the Kaaba in Makkah */
export function calculateQibla(lat: number, lng: number): { bearing: number; distanceKm: number } {
  const KAABA_LAT = 21.422487;
  const KAABA_LNG = 39.826206;
  const φ1 = dtr(lat);
  const φ2 = dtr(KAABA_LAT);
  const Δλ = dtr(KAABA_LNG - lng);

  const y = Math.sin(Δλ) * Math.cos(φ2);
  const x = Math.cos(φ1) * Math.sin(φ2) - Math.sin(φ1) * Math.cos(φ2) * Math.cos(Δλ);
  const bearing = fixAngle(rtd(Math.atan2(y, x)));

  const R = 6371;
  const Δφ = φ2 - φ1;
  const a = Math.sin(Δφ / 2) ** 2 + Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) ** 2;
  const distanceKm = Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
  return { bearing: Math.round(bearing * 10) / 10, distanceKm };
}

export function generateMonthlyTimetable(params: {
  year: number;
  month: number;
  lat: number;
  lng: number;
  ianaTz?: string;
  fallbackTzOffsetMinutes: number;
  method: CalcMethodId;
  school: AsrSchool;
  highLatRule?: HighLatRule;
  adjustments?: Partial<PrayerAdjustments>;
}): PrayerTimesResult[] {
  const daysInMonth = new Date(Date.UTC(params.year, params.month, 0)).getUTCDate();
  const rows: PrayerTimesResult[] = [];
  for (let d = 1; d <= daysInMonth; d++) {
    const sampleDate = new Date(Date.UTC(params.year, params.month - 1, d, 12, 0, 0));
    const offset = getTimeZoneOffsetMinutesForDate(sampleDate, params.ianaTz, params.fallbackTzOffsetMinutes);
    rows.push(
      calculatePrayerTimes({
        year: params.year,
        month: params.month,
        day: d,
        lat: params.lat,
        lng: params.lng,
        tzOffsetMinutes: offset,
        method: params.method,
        school: params.school,
        highLatRule: params.highLatRule,
        adjustments: params.adjustments,
      })
    );
  }
  return rows;
}
