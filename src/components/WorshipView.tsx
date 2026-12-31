import { useEffect, useMemo, useState } from 'react';
import { Compass, MapPin, Printer, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { AppSettings, CalcMethodId, HighLatRule, UserProfile } from '../types/noor';
import {
  CALC_METHODS,
  calculateQibla,
  formatPrayerClock,
  generateMonthlyTimetable,
} from '../utils/prayerTimes';
import { CITIES, HAJJ_UMRAH_STEPS, PRAYER_GUIDES, SUNNAH_PRAYER_ITEMS } from '../data/referenceData';
import { findNearbyMosques, NearbyMosque } from '../utils/verifiedApi';
import { playShortGentleTone, todayKey } from '../utils/storage';
import { getTranslations } from '../utils/i18n';

interface Props {
  settings: AppSettings;
  profile: UserProfile;
  initialSection?: string;
  compact: boolean;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onUpdateProfile: (fn: (p: UserProfile) => UserProfile) => void;
}

type WorshipTab = 'timetable' | 'qibla' | 'tasbih' | 'guides' | 'hajj';

const SANCTUARY_IMG = '/src/assets/images/sanctuary_lantern_glass_1798726793863.jpg';

export function WorshipView({ settings, profile, initialSection, compact, onUpdateSettings, onUpdateProfile }: Props) {
  const t = getTranslations(settings.language);
  const [tab, setTab] = useState<WorshipTab>((initialSection as WorshipTab) || 'timetable');
  const [monthDate, setMonthDate] = useState(() => {
    const d = new Date();
    return { year: d.getFullYear(), month: d.getMonth() + 1 };
  });
  const [deviceHeading, setDeviceHeading] = useState<number | null>(null);
  const [compassActive, setCompassActive] = useState(false);
  const [mosques, setMosques] = useState<NearbyMosque[]>([]);
  const [mosqueState, setMosqueState] = useState<'idle' | 'loading' | 'error'>('idle');
  const [geoStatus, setGeoStatus] = useState('');

  useEffect(() => {
    if (initialSection && ['timetable', 'qibla', 'tasbih', 'guides', 'hajj'].includes(initialSection)) {
      setTab(initialSection as WorshipTab);
    }
  }, [initialSection]);

  const timetable = useMemo(
    () =>
      generateMonthlyTimetable({
        year: monthDate.year,
        month: monthDate.month,
        lat: settings.location.lat,
        lng: settings.location.lng,
        ianaTz: settings.location.ianaTz,
        fallbackTzOffsetMinutes: settings.location.tzOffsetMinutes,
        method: settings.method,
        school: settings.school,
        highLatRule: settings.highLatRule,
        adjustments: settings.adjustments,
      }),
    [monthDate, settings.location, settings.method, settings.school, settings.highLatRule, settings.adjustments]
  );

  const qibla = useMemo(
    () => calculateQibla(settings.location.lat, settings.location.lng),
    [settings.location.lat, settings.location.lng]
  );

  const fmt = (d: Date) => formatPrayerClock(d, settings.location.ianaTz, settings.location.tzOffsetMinutes, settings.use24Hour);

  const useGps = () => {
    if (!navigator.geolocation) {
      setGeoStatus('Geolocation is not supported in this browser.');
      return;
    }
    setGeoStatus('Requesting device coordinates (stays on device)...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const tzOffsetMinutes = -new Date().getTimezoneOffset();
        const ianaTz = Intl.DateTimeFormat().resolvedOptions().timeZone;
        onUpdateSettings({
          location: {
            id: 'gps',
            name: 'Current Location',
            country: `${pos.coords.latitude.toFixed(2)}, ${pos.coords.longitude.toFixed(2)}`,
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
            tzOffsetMinutes,
            ianaTz,
            defaultMethod: settings.method,
            defaultSchool: settings.school,
          },
        });
        setGeoStatus('Location updated privately on your device.');
      },
      () => setGeoStatus('Could not access GPS permission. Select a city from the list.')
    );
  };

  const enableCompass = async () => {
    if (typeof window === 'undefined' || !('DeviceOrientationEvent' in window)) {
      setGeoStatus('Device compass sensor unavailable here; bearing angle shown against North.');
      return;
    }
    const handler = (ev: DeviceOrientationEvent) => {
      const webkitHeading = (ev as unknown as { webkitCompassHeading?: number }).webkitCompassHeading;
      if (typeof webkitHeading === 'number') setDeviceHeading(webkitHeading);
      else if (typeof ev.alpha === 'number') setDeviceHeading((360 - ev.alpha) % 360);
    };
    const reqPerm = (DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<string> }).requestPermission;
    if (typeof reqPerm === 'function') {
      try {
        const res = await reqPerm();
        if (res !== 'granted') return;
      } catch {
        return;
      }
    }
    window.addEventListener('deviceorientation', handler, true);
    setCompassActive(true);
  };

  const searchMosques = () => {
    setMosqueState('loading');
    findNearbyMosques(settings.location.lat, settings.location.lng, 6000)
      .then((res) => {
        setMosques(res);
        setMosqueState('idle');
      })
      .catch(() => setMosqueState('error'));
  };

  const tKey = todayKey();
  const todaySunnah = profile.sunnahLog[tKey] ?? {};

  const dialRotation = deviceHeading !== null ? qibla.bearing - deviceHeading : qibla.bearing;
  const dhikrPct = Math.min(100, (profile.dhikrCount / Math.max(1, profile.dhikrTarget)) * 100);
  const ringCircumference = 2 * Math.PI * 68;

  return (
    <div className="space-y-6 noor-enter">
      {/* Section Tabs */}
      <div className="flex items-center gap-1 p-1 rounded-2xl liquid-glass overflow-x-auto max-w-full no-print">
        {(
          [
            ['timetable', 'Timetable & Settings'],
            ['qibla', 'Qibla & Mosques'],
            ['tasbih', 'Tasbih & Sunnah'],
            ['guides', 'Prayer Guides'],
            ['hajj', 'Hajj & Umrah'],
          ] as Array<[WorshipTab, string]>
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

      {/* TIMETABLE, METHODS, MANUAL ADJUSTMENTS, REMINDERS */}
      {tab === 'timetable' && (
        <div className="space-y-6">
          <section className="liquid-glass rounded-3xl p-5 md:p-6 space-y-4 no-print">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-semibold">Prayer Calculation Settings</h2>
                <p className="text-xs text-slate-500">All calculations run offline on your device.</p>
              </div>
              <button
                type="button"
                onClick={useGps}
                className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-xl bg-[var(--noor-accent)] text-[var(--noor-accent-contrast)] cursor-pointer"
              >
                <MapPin className="w-3.5 h-3.5" />
                Use GPS
              </button>
            </div>
            {geoStatus && <p className="text-xs text-[var(--noor-accent)]">{geoStatus}</p>}

            <div className={`grid gap-3 ${compact ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'}`}>
              <label className="text-xs space-y-1">
                <span className="text-slate-500">City</span>
                <select
                  value={settings.location.id}
                  onChange={(e) => {
                    const city = CITIES.find((c) => c.id === e.target.value);
                    if (city) {
                      onUpdateSettings({ location: city, method: city.defaultMethod, school: city.defaultSchool });
                    }
                  }}
                  className="w-full px-3 py-2 rounded-xl bg-white/60 dark:bg-white/5 border border-slate-900/10 dark:border-white/10"
                >
                  {settings.location.id === 'gps' && (
                    <option value="gps" className="text-slate-900">Current GPS ({settings.location.country})</option>
                  )}
                  {CITIES.map((c) => (
                    <option key={c.id} value={c.id} className="text-slate-900">
                      {c.name}, {c.country}
                    </option>
                  ))}
                </select>
              </label>

              <label className="text-xs space-y-1">
                <span className="text-slate-500">Calculation Method</span>
                <select
                  value={settings.method}
                  onChange={(e) => onUpdateSettings({ method: e.target.value as CalcMethodId })}
                  className="w-full px-3 py-2 rounded-xl bg-white/60 dark:bg-white/5 border border-slate-900/10 dark:border-white/10"
                >
                  {Object.values(CALC_METHODS).map((m) => (
                    <option key={m.id} value={m.id} className="text-slate-900">{m.name}</option>
                  ))}
                </select>
              </label>

              <label className="text-xs space-y-1">
                <span className="text-slate-500">Asr School (Madhhab)</span>
                <select
                  value={settings.school}
                  onChange={(e) => onUpdateSettings({ school: e.target.value as 'shafi' | 'hanafi' })}
                  className="w-full px-3 py-2 rounded-xl bg-white/60 dark:bg-white/5 border border-slate-900/10 dark:border-white/10"
                >
                  <option value="shafi" className="text-slate-900">Shafi‘i / Maliki / Hanbali (1x)</option>
                  <option value="hanafi" className="text-slate-900">Hanafi (2x shadow)</option>
                </select>
              </label>

              <label className="text-xs space-y-1">
                <span className="text-slate-500">High Latitude Rule</span>
                <select
                  value={settings.highLatRule}
                  onChange={(e) => onUpdateSettings({ highLatRule: e.target.value as HighLatRule })}
                  className="w-full px-3 py-2 rounded-xl bg-white/60 dark:bg-white/5 border border-slate-900/10 dark:border-white/10"
                >
                  <option value="angle" className="text-slate-900">Angle-based</option>
                  <option value="middle" className="text-slate-900">Middle of night</option>
                  <option value="oneSeventh" className="text-slate-900">One-seventh of night</option>
                  <option value="none" className="text-slate-900">None</option>
                </select>
              </label>
            </div>

            {/* Manual Adjustments & Silent/Short-Tone Reminders */}
            <div className="grid gap-4 md:grid-cols-2 pt-3 border-t border-slate-900/10 dark:border-white/10">
              <div className="space-y-2">
                <p className="text-xs font-medium text-slate-600 dark:text-slate-300">Manual Minute Adjustments (±60 min)</p>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                  {(['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'] as const).map((k) => (
                    <label key={k} className="text-[11px] space-y-1">
                      <span className="capitalize text-slate-500">{k}</span>
                      <input
                        type="number"
                        min={-60}
                        max={60}
                        value={settings.adjustments[k]}
                        onChange={(e) =>
                          onUpdateSettings({
                            adjustments: { ...settings.adjustments, [k]: Number(e.target.value) || 0 },
                          })
                        }
                        className="w-full px-2 py-1.5 rounded-lg bg-white/60 dark:bg-white/5 border border-slate-900/10 dark:border-white/10 font-mono-num"
                      />
                    </label>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-medium text-slate-600 dark:text-slate-300">Reminders (Silent or Short Tone — No Azan)</p>
                  <button
                    type="button"
                    onClick={playShortGentleTone}
                    className="flex items-center gap-1 text-[11px] text-[var(--noor-accent)] hover:underline cursor-pointer"
                  >
                    <Volume2 className="w-3.5 h-3.5" /> Test tone
                  </button>
                </div>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                  {(['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'] as const).map((k) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => {
                        const order: Array<'off' | 'silent' | 'tone'> = ['off', 'silent', 'tone'];
                        const next = order[(order.indexOf(settings.reminders[k]) + 1) % order.length];
                        onUpdateSettings({ reminders: { ...settings.reminders, [k]: next } });
                      }}
                      className="p-2 rounded-xl bg-white/50 dark:bg-white/5 border border-slate-900/10 dark:border-white/10 text-[11px] flex flex-col items-center gap-1 cursor-pointer"
                    >
                      <span className="capitalize font-medium">{k}</span>
                      <span className="opacity-70 flex items-center gap-0.5">
                        {settings.reminders[k] === 'off' ? <VolumeX className="w-3 h-3" /> : settings.reminders[k] === 'tone' ? <Volume2 className="w-3 h-3" /> : null}
                        {settings.reminders[k]}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* Monthly Timetable + Print / PDF */}
          <section className="liquid-glass rounded-3xl p-5 md:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-semibold">
                  Monthly Timetable · {settings.location.name}
                </h2>
                <p className="text-xs text-slate-500">
                  {new Date(monthDate.year, monthDate.month - 1, 1).toLocaleString('en-US', { month: 'long', year: 'numeric' })} · {CALC_METHODS[settings.method].name} · {settings.school === 'hanafi' ? 'Hanafi' : 'Shafi‘i'}
                </p>
              </div>
              <div className="flex items-center gap-2 no-print">
                <input
                  type="month"
                  aria-label="Choose month"
                  value={`${monthDate.year}-${String(monthDate.month).padStart(2, '0')}`}
                  onChange={(e) => {
                    const [y, m] = e.target.value.split('-').map(Number);
                    if (y && m) setMonthDate({ year: y, month: m });
                  }}
                  className="px-3 py-2 text-xs rounded-xl bg-white/60 dark:bg-white/5 border border-slate-900/10 dark:border-white/10"
                />
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-xl bg-[var(--noor-accent)] text-[var(--noor-accent-contrast)] cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  {t.exportPdf}
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs md:text-sm text-start">
                <thead>
                  <tr className="border-b border-slate-900/10 dark:border-white/10 text-slate-500">
                    <th className="py-2.5 px-2 text-start font-medium">Day</th>
                    <th className="py-2.5 px-2 text-start font-medium">{t.fajr}</th>
                    <th className="py-2.5 px-2 text-start font-medium">{t.sunrise}</th>
                    <th className="py-2.5 px-2 text-start font-medium">{t.dhuhr}</th>
                    <th className="py-2.5 px-2 text-start font-medium">{t.asr}</th>
                    <th className="py-2.5 px-2 text-start font-medium">{t.maghrib}</th>
                    <th className="py-2.5 px-2 text-start font-medium">{t.isha}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-900/5 dark:divide-white/5 font-mono-num">
                  {timetable.map((row, idx) => {
                    const today = new Date();
                    const isToday =
                      today.getFullYear() === monthDate.year &&
                      today.getMonth() + 1 === monthDate.month &&
                      today.getDate() === idx + 1;
                    return (
                      <tr key={idx} className={isToday ? 'bg-[var(--noor-accent-soft)] font-semibold' : ''}>
                        <td className="py-2 px-2">{idx + 1}</td>
                        <td className="py-2 px-2 whitespace-nowrap">{fmt(row.fajr)}</td>
                        <td className="py-2 px-2 whitespace-nowrap">{fmt(row.sunrise)}</td>
                        <td className="py-2 px-2 whitespace-nowrap">{fmt(row.dhuhr)}</td>
                        <td className="py-2 px-2 whitespace-nowrap">{fmt(row.asr)}</td>
                        <td className="py-2 px-2 whitespace-nowrap">{fmt(row.maghrib)}</td>
                        <td className="py-2 px-2 whitespace-nowrap">{fmt(row.isha)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* QIBLA COMPASS & OPENSTREETMAP MOSQUE FINDER */}
      {tab === 'qibla' && (
        <div className={`grid gap-6 ${compact ? 'grid-cols-1' : 'grid-cols-1 lg:grid-cols-2'}`}>
          <section className="liquid-glass rounded-3xl p-6 flex flex-col items-center text-center space-y-5">
            <div>
              <h2 className="font-display text-lg font-semibold flex items-center justify-center gap-2">
                <Compass className="w-5 h-5 text-[var(--noor-accent)]" />
                Qibla Direction
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                {qibla.distanceKm < 2 ? (
                  <span>You are in Makkah — face the Kaaba directly.</span>
                ) : (
                  <>
                    {settings.location.name} → Kaaba · <span className="font-mono-num font-semibold">{qibla.bearing}°</span> from True North · <span className="font-mono-num">{qibla.distanceKm.toLocaleString()} km</span>
                  </>
                )}
              </p>
            </div>

            <div className="relative w-64 h-64">
              <svg viewBox="0 0 240 240" className="w-full h-full">
                <circle cx="120" cy="120" r="108" fill="none" stroke="currentColor" strokeOpacity="0.14" strokeWidth="2" />
                <circle cx="120" cy="120" r="88" fill="none" stroke="currentColor" strokeOpacity="0.08" strokeWidth="1" strokeDasharray="4 4" />
                <text x="120" y="28" textAnchor="middle" className="fill-current text-[12px] font-semibold opacity-70">N</text>
                <text x="216" y="124" textAnchor="middle" className="fill-current text-[11px] opacity-55">E</text>
                <text x="120" y="220" textAnchor="middle" className="fill-current text-[11px] opacity-55">S</text>
                <text x="24" y="124" textAnchor="middle" className="fill-current text-[11px] opacity-55">W</text>
                {qibla.distanceKm < 2 ? (
                  <rect x="104" y="104" width="32" height="32" rx="6" fill="var(--noor-accent)" />
                ) : (
                  <g transform={`rotate(${dialRotation} 120 120)`} style={{ transition: 'transform 260ms ease-out' }}>
                    <line x1="120" y1="120" x2="120" y2="38" stroke="var(--noor-accent)" strokeWidth="4" strokeLinecap="round" />
                    <polygon points="120,28 110,48 130,48" fill="var(--noor-accent)" />
                    <rect x="112" y="112" width="16" height="16" rx="3" fill="currentColor" />
                  </g>
                )}
              </svg>
            </div>

            <button
              type="button"
              onClick={enableCompass}
              className="px-4 py-2 text-xs font-medium rounded-xl bg-[var(--noor-accent)] text-[var(--noor-accent-contrast)] cursor-pointer"
            >
              {compassActive ? 'Compass sensor active' : 'Enable live phone compass'}
            </button>
            <p className="text-xs text-slate-500 max-w-sm">
              Calculated locally using great-circle spherical trigonometry against 21.4225° N, 39.8262° E.
            </p>
          </section>

          <section className="liquid-glass rounded-3xl overflow-hidden flex flex-col">
            <div className="relative h-36">
              <img
                src={SANCTUARY_IMG}
                alt="Frosted glass geometric mashrabiya casting soft sunlight across marble"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/25 to-transparent flex items-end p-5">
                <h2 className="font-display text-lg font-semibold text-white">Nearby Mosques (OpenStreetMap)</h2>
              </div>
            </div>

            <div className="p-5 space-y-4 flex-1">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs text-slate-500">Live query within 6 km of {settings.location.name}. No fake entries.</p>
                <button
                  type="button"
                  onClick={searchMosques}
                  className="px-3.5 py-2 text-xs font-medium rounded-xl bg-[var(--noor-accent)] text-[var(--noor-accent-contrast)] whitespace-nowrap cursor-pointer"
                >
                  {mosqueState === 'loading' ? 'Searching...' : 'Find mosques'}
                </button>
              </div>

              {mosqueState === 'error' && (
                <p className="text-xs text-slate-500">Unable to reach OpenStreetMap Overpass API right now. Try again when online.</p>
              )}

              {mosques.length === 0 && mosqueState === 'idle' && (
                <p className="text-xs text-slate-500 py-4 text-center">Tap &ldquo;Find mosques&rdquo; to load real nearby masajid.</p>
              )}

              <div className="divide-y divide-slate-900/5 dark:divide-white/5 max-h-72 overflow-y-auto">
                {mosques.map((m) => (
                  <div key={m.id} className="py-3 flex items-center justify-between gap-3 text-sm">
                    <div className="min-w-0">
                      <div className="font-medium truncate">{m.name}</div>
                      <div className="text-xs text-slate-500 truncate">
                        {m.address ?? `${m.lat.toFixed(4)}, ${m.lng.toFixed(4)}`}
                      </div>
                    </div>
                    <span className="font-mono-num text-xs text-[var(--noor-accent)] shrink-0">{m.distanceKm} km</span>
                  </div>
                ))}
              </div>
            </div>
          </section>
        </div>
      )}

      {/* TASBIH & SUNNAH CHECKLIST */}
      {tab === 'tasbih' && (
        <div className={`grid gap-6 ${compact ? 'grid-cols-1' : 'grid-cols-1 lg:grid-cols-2'}`}>
          <section className="liquid-glass rounded-3xl p-6 flex flex-col items-center text-center space-y-5">
            <div className="flex flex-wrap justify-center gap-2">
              {['SubhanAllah', 'Alhamdulillah', 'Allahu Akbar', 'Astaghfirullah', 'La ilaha illallah'].map((phrase) => (
                <button
                  key={phrase}
                  type="button"
                  onClick={() => onUpdateProfile((p) => ({ ...p, dhikrLabel: phrase }))}
                  className={`px-3 py-1.5 text-xs rounded-xl border cursor-pointer ${
                    profile.dhikrLabel === phrase
                      ? 'bg-[var(--noor-accent)] text-[var(--noor-accent-contrast)] border-transparent'
                      : 'bg-white/45 dark:bg-white/5 border-slate-900/10 dark:border-white/10'
                  }`}
                >
                  {phrase}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() =>
                onUpdateProfile((p) => ({
                  ...p,
                  dhikrCount: p.dhikrCount + 1,
                  dhikrHistory: { ...p.dhikrHistory, [tKey]: (p.dhikrHistory[tKey] ?? 0) + 1 },
                }))
              }
              aria-label={`Count ${profile.dhikrLabel}`}
              className="relative w-48 h-48 rounded-full flex flex-col items-center justify-center active:scale-95 transition-transform cursor-pointer bg-white/50 dark:bg-white/5 border border-slate-900/10 dark:border-white/10 shadow-md"
            >
              <svg viewBox="0 0 160 160" className="absolute inset-0 w-full h-full -rotate-90">
                <circle cx="80" cy="80" r="68" fill="none" stroke="currentColor" strokeOpacity="0.1" strokeWidth="6" />
                <circle
                  cx="80"
                  cy="80"
                  r="68"
                  fill="none"
                  stroke="var(--noor-accent)"
                  strokeWidth="6"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringCircumference * (1 - dhikrPct / 100)}
                  strokeLinecap="round"
                />
              </svg>
              <span className="font-mono-num text-5xl font-semibold">{profile.dhikrCount}</span>
              <span className="text-xs text-slate-500 mt-1">{profile.dhikrLabel}</span>
            </button>

            <div className="flex items-center gap-4 text-xs">
              <label className="flex items-center gap-1.5">
                <span className="text-slate-500">Target</span>
                <select
                  value={profile.dhikrTarget}
                  onChange={(e) => onUpdateProfile((p) => ({ ...p, dhikrTarget: Number(e.target.value) }))}
                  className="bg-white/60 dark:bg-white/5 border border-slate-900/10 dark:border-white/10 rounded-lg px-2 py-1"
                >
                  {[33, 34, 99, 100, 1000].map((v) => (
                    <option key={v} value={v} className="text-slate-900">{v}</option>
                  ))}
                </select>
              </label>
              <button
                type="button"
                onClick={() => onUpdateProfile((p) => ({ ...p, dhikrCount: 0 }))}
                className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white/50 dark:bg-white/5 border border-slate-900/10 dark:border-white/10 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Reset
              </button>
            </div>
            <p className="text-xs text-slate-500 font-mono-num">Today&apos;s total dhikr: {profile.dhikrHistory[tKey] ?? 0}</p>
          </section>

          <section className="liquid-glass rounded-3xl p-6 space-y-3">
            <h2 className="font-display text-lg font-semibold">Sunnah & Nafl Checklist</h2>
            <div className="divide-y divide-slate-900/5 dark:divide-white/5">
              {SUNNAH_PRAYER_ITEMS.map((item) => (
                <label key={item.id} className="flex items-center gap-3 py-3 text-sm cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(todaySunnah[item.id])}
                    onChange={() =>
                      onUpdateProfile((p) => ({
                        ...p,
                        sunnahLog: {
                          ...p.sunnahLog,
                          [tKey]: { ...(p.sunnahLog[tKey] ?? {}), [item.id]: !todaySunnah[item.id] },
                        },
                      }))
                    }
                    className="w-4 h-4 accent-[var(--noor-accent)]"
                  />
                  <span>{item.label}</span>
                </label>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* SPECIAL PRAYER GUIDES */}
      {tab === 'guides' && (
        <div className={`grid gap-5 ${compact ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-2'}`}>
          {PRAYER_GUIDES.map((g) => (
            <section key={g.id} className="liquid-glass rounded-3xl p-6 space-y-3">
              <div>
                <h2 className="font-display text-lg font-semibold">{g.title}</h2>
                <p className="text-xs text-[var(--noor-accent)] mt-0.5">{g.reference}</p>
              </div>
              <ol className="space-y-2 text-sm text-slate-700 dark:text-slate-200 list-decimal list-inside leading-relaxed">
                {g.steps.map((s, idx) => (
                  <li key={idx}>{s}</li>
                ))}
              </ol>
            </section>
          ))}
        </div>
      )}

      {/* HAJJ & UMRAH COUNTERS & CHECKLIST */}
      {tab === 'hajj' && (
        <div className="space-y-6">
          <div className="grid gap-5 sm:grid-cols-2">
            <section className="liquid-glass rounded-3xl p-6 flex flex-col items-center text-center space-y-4">
              <h2 className="font-display text-lg font-semibold">Tawaf Counter (7 circuits)</h2>
              <div className="font-mono-num text-5xl font-semibold">{profile.tawafCount} <span className="text-xl text-slate-400">/ 7</span></div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => onUpdateProfile((p) => ({ ...p, tawafCount: Math.min(7, p.tawafCount + 1) }))}
                  className="px-5 py-2.5 text-sm font-medium rounded-xl bg-[var(--noor-accent)] text-[var(--noor-accent-contrast)] cursor-pointer"
                >
                  +1 Circuit
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateProfile((p) => ({ ...p, tawafCount: 0 }))}
                  className="px-4 py-2.5 text-sm rounded-xl bg-white/50 dark:bg-white/5 border border-slate-900/10 dark:border-white/10 cursor-pointer"
                >
                  Reset
                </button>
              </div>
            </section>

            <section className="liquid-glass rounded-3xl p-6 flex flex-col items-center text-center space-y-4">
              <h2 className="font-display text-lg font-semibold">Sa&apos;i Counter (Safa & Marwah)</h2>
              <div className="font-mono-num text-5xl font-semibold">{profile.saiCount} <span className="text-xl text-slate-400">/ 7</span></div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => onUpdateProfile((p) => ({ ...p, saiCount: Math.min(7, p.saiCount + 1) }))}
                  className="px-5 py-2.5 text-sm font-medium rounded-xl bg-[var(--noor-accent)] text-[var(--noor-accent-contrast)] cursor-pointer"
                >
                  +1 Lap
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateProfile((p) => ({ ...p, saiCount: 0 }))}
                  className="px-4 py-2.5 text-sm rounded-xl bg-white/50 dark:bg-white/5 border border-slate-900/10 dark:border-white/10 cursor-pointer"
                >
                  Reset
                </button>
              </div>
            </section>
          </div>

          <section className="liquid-glass rounded-3xl p-6 space-y-3">
            <h2 className="font-display text-lg font-semibold">Hajj & Umrah Checklist</h2>
            <div className="divide-y divide-slate-900/5 dark:divide-white/5">
              {HAJJ_UMRAH_STEPS.map((st) => (
                <label key={st.id} className="flex items-center justify-between gap-3 py-3 text-sm cursor-pointer">
                  <span className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      checked={Boolean(profile.hajjChecklist[st.id])}
                      onChange={() =>
                        onUpdateProfile((p) => ({
                          ...p,
                          hajjChecklist: { ...p.hajjChecklist, [st.id]: !p.hajjChecklist[st.id] },
                        }))
                      }
                      className="w-4 h-4 accent-[var(--noor-accent)]"
                    />
                    <span>{st.label}</span>
                  </span>
                  <span className="text-xs text-slate-500 shrink-0">{st.phase}</span>
                </label>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
