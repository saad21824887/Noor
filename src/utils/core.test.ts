import test from 'node:test';
import assert from 'node:assert/strict';
import { calculatePrayerTimes, calculateQibla, formatPrayerClock } from './prayerTimes';
import { gregorianToHijri, hijriToGregorian } from './hijri';
import { calculateFidya, calculateInheritance, calculateKaffarah, calculateQurbaniShares, calculateZakat } from './calculators';
import { parseTajweedText } from './tajweed';

test('Makkah Umm al-Qura prayer times match expected seasonal windows', () => {
  const res = calculatePrayerTimes({
    year: 2026,
    month: 3,
    day: 21,
    lat: 21.4225,
    lng: 39.8262,
    tzOffsetMinutes: 180,
    method: 'MAKKAH',
    school: 'shafi',
  });
  // Verify chronological ordering
  assert.ok(res.fajr < res.sunrise);
  assert.ok(res.sunrise < res.ishraq);
  assert.ok(res.ishraq < res.dhuhr);
  assert.ok(res.dhuhr < res.asr);
  assert.ok(res.asr < res.maghrib);
  assert.ok(res.maghrib < res.isha);
  assert.ok(res.maghrib < res.midnight);
  assert.ok(res.midnight < res.tahajjud);
  // Isha is strictly 90 minutes after Maghrib in Umm al-Qura
  assert.equal(Math.round((res.isha.getTime() - res.maghrib.getTime()) / 60000), 90);
  // Check Dhuhr around 12:28 PM AST in Makkah on equinox
  const dhuhrStr = formatPrayerClock(res.dhuhr, 'Asia/Riyadh', 180, true);
  const [h, m] = dhuhrStr.split(':').map(Number);
  assert.equal(h, 12);
  assert.ok(m >= 20 && m <= 35, `Expected Makkah equinox Dhuhr 12:20-12:35, got ${dhuhrStr}`);
});

test('Hanafi Asr is later than Shafi Asr in Karachi', () => {
  const shafi = calculatePrayerTimes({
    year: 2026,
    month: 6,
    day: 21,
    lat: 24.8607,
    lng: 67.0011,
    tzOffsetMinutes: 300,
    method: 'KARACHI',
    school: 'shafi',
  });
  const hanafi = calculatePrayerTimes({
    year: 2026,
    month: 6,
    day: 21,
    lat: 24.8607,
    lng: 67.0011,
    tzOffsetMinutes: 300,
    method: 'KARACHI',
    school: 'hanafi',
  });
  const diffMinutes = (hanafi.asr.getTime() - shafi.asr.getTime()) / 60000;
  assert.ok(diffMinutes >= 40 && diffMinutes <= 90, `Expected Hanafi Asr 40-90m later, got ${diffMinutes}`);
});

test('Qibla bearing from London and New York matches great-circle direction', () => {
  const london = calculateQibla(51.5074, -0.1278);
  assert.ok(london.bearing > 117 && london.bearing < 121, `London bearing ${london.bearing}`);
  assert.ok(london.distanceKm > 4750 && london.distanceKm < 4850, `London distance ${london.distanceKm}`);

  const nyc = calculateQibla(40.7128, -74.006);
  assert.ok(nyc.bearing > 56 && nyc.bearing < 61, `NYC bearing ${nyc.bearing}`);
});

test('Hijri calendar round-trips accurately for core dates', () => {
  const g = new Date(Date.UTC(2026, 2, 20)); // ~1 Shawwal 1447
  const h = gregorianToHijri(g);
  assert.equal(h.year, 1447);
  const back = hijriToGregorian(h.year, h.month, h.day);
  const dayDiff = Math.abs(back.getTime() - g.getTime()) / 86400000;
  assert.ok(dayDiff <= 1, `Round trip drift ${dayDiff} days`);
});

test('Zakat, Fidya, Kaffarah, Qurbani, and Inheritance math', () => {
  const z = calculateZakat({
    cash: 5000,
    bankSavings: 5000,
    goldGrams: 0,
    silverGrams: 0,
    investments: 0,
    businessInventory: 0,
    moneyOwedToYou: 0,
    immediateDebts: 2000,
    goldPricePerGram: 80,
    silverPricePerGram: 1,
    nisabBasis: 'silver',
  });
  assert.equal(z.netZakatable, 8000);
  assert.equal(z.isEligible, true);
  assert.equal(z.zakatDue, 200);

  assert.equal(calculateFidya(10, 5, 2), 100);
  assert.equal(calculateKaffarah({ type: 'oath', mealCost: 5, count: 1 }).peopleToFeed, 10);
  assert.equal(calculateKaffarah({ type: 'fast', mealCost: 5, count: 1 }).altFastingDays, 60);
  assert.equal(calculateQurbaniShares(700, 'large', 2).totalNeeded, 200);

  const inh = calculateInheritance({
    estateValue: 100000,
    deceasedGender: 'male',
    hasSpouse: true,
    sons: 1,
    daughters: 2,
    hasFather: false,
    hasMother: false,
  });
  // Wife = 1/8 = 12500; Remainder = 87500 split 2:1:1 => Son = 43750, Daughters = 43750
  assert.equal(inh.distributedTotal, 100000);
  assert.equal(inh.shares.find((s) => s.heir === 'Wife')?.amount, 12500);
  assert.equal(inh.shares.find((s) => s.heir === 'Son(s)')?.amount, 43750);
  assert.equal(inh.shares.find((s) => s.heir === 'Daughter(s)')?.amount, 43750);
});

test('Tajweed parser converts bracket markers without losing text', () => {
  const segs = parseTajweedText('بِسْمِ [h:1[ٱ]]للَّهِ [g[نّ]]ور');
  assert.equal(segs.map((s) => s.text).join(''), 'بِسْمِ ٱللَّهِ نّور');
  assert.equal(segs.some((s) => s.rule === 'ghunnah' && s.text === 'نّ'), true);
  assert.equal(segs.some((s) => s.rule === 'silent' && s.text === 'ٱ'), true);
});
