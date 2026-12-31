import { idbGet, idbSet } from './storage';

export interface LoadedAyah {
  numberInSurah: number;
  globalNumber: number;
  page: number;
  juz: number;
  arabicUthmani: string;
  arabicIndopak?: string;
  arabicTajweed?: string;
  translations: Record<string, string>;
  words?: Array<{ position: number; uthmani: string; indopak?: string; translation: string; transliteration?: string }>;
  sajda?: boolean;
}

export interface LoadedSurah {
  number: number;
  name: string;
  englishName: string;
  englishNameTranslation: string;
  revelationType: string;
  ayahs: LoadedAyah[];
  source: string;
  fetchedAt: string;
}

async function fetchJsonWithTimeout(url: string, timeoutMs = 12000): Promise<unknown> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchVerifiedSurah(
  surahNumber: number,
  options?: { includeTajweed?: boolean; includeWords?: boolean; forceRefresh?: boolean }
): Promise<LoadedSurah> {
  const cacheKey = `quran_surah_${surahNumber}`;
  const cached = await idbGet<LoadedSurah>(cacheKey);

  let base = cached && !options?.forceRefresh ? cached : null;

  if (!base) {
    const editions = 'quran-uthmani,en.sahih,en.asad,ur.jalandhry,ur.ahmedali';
    const url = `https://api.alquran.cloud/v1/surah/${surahNumber}/editions/${editions}`;
    const json = (await fetchJsonWithTimeout(url)) as {
      data?: Array<{
        number: number;
        name: string;
        englishName: string;
        englishNameTranslation: string;
        revelationType: string;
        edition: { identifier: string };
        ayahs: Array<{
          number: number;
          numberInSurah: number;
          text: string;
          page: number;
          juz: number;
          sajda?: boolean | { id: number };
        }>;
      }>;
    };
    const arr = json.data;
    if (!arr || !arr.length) throw new Error('Invalid response from Al-Quran Cloud API');
    const uth = arr.find((e) => e.edition.identifier === 'quran-uthmani') ?? arr[0];

    const ayahs: LoadedAyah[] = uth.ayahs.map((a, idx) => {
      const translations: Record<string, string> = {};
      for (const ed of arr) {
        if (ed.edition.identifier !== 'quran-uthmani') {
          translations[ed.edition.identifier] = ed.ayahs[idx]?.text ?? '';
        }
      }
      return {
        numberInSurah: a.numberInSurah,
        globalNumber: a.number,
        page: a.page,
        juz: a.juz,
        arabicUthmani: a.text,
        translations,
        sajda: Boolean(a.sajda),
      };
    });

    base = {
      number: uth.number,
      name: uth.name,
      englishName: uth.englishName,
      englishNameTranslation: uth.englishNameTranslation,
      revelationType: uth.revelationType,
      ayahs,
      source: 'Al-Quran Cloud (Tanzil Uthmani · Saheeh International · Muhammad Asad · Fateh Muhammad Jalandhry · Ahmed Ali)',
      fetchedAt: new Date().toISOString(),
    };
    await idbSet(cacheKey, base);
  }

  // Optionally hydrate tajweed text
  if (options?.includeTajweed && !base.ayahs[0]?.arabicTajweed) {
    try {
      const tjJson = (await fetchJsonWithTimeout(
        `https://api.alquran.cloud/v1/surah/${surahNumber}/quran-tajweed`
      )) as { data?: { ayahs: Array<{ text: string }> } };
      if (tjJson.data?.ayahs) {
        base = {
          ...base,
          ayahs: base.ayahs.map((a, idx) => ({ ...a, arabicTajweed: tjJson.data!.ayahs[idx]?.text ?? a.arabicUthmani })),
        };
        await idbSet(cacheKey, base);
      }
    } catch {
      // non-fatal; keep base Uthmani text
    }
  }

  // Optionally hydrate Indo-Pak script & word-by-word meanings from Quran.com v4
  if (options?.includeWords && !base.ayahs[0]?.words?.length) {
    try {
      const wJson = (await fetchJsonWithTimeout(
        `https://api.quran.com/api/v4/verses/by_chapter/${surahNumber}?words=true&word_fields=text_uthmani,text_indopak&per_page=300`
      )) as {
        verses?: Array<{
          verse_number: number;
          text_indopak?: string;
          words?: Array<{
            position: number;
            char_type_name: string;
            text_uthmani?: string;
            text_indopak?: string;
            translation?: { text?: string };
            transliteration?: { text?: string };
          }>;
        }>;
      };
      if (wJson.verses?.length) {
        const byNum = new Map(wJson.verses.map((v) => [v.verse_number, v]));
        base = {
          ...base,
          ayahs: base.ayahs.map((a) => {
            const v = byNum.get(a.numberInSurah);
            if (!v) return a;
            const words = (v.words ?? [])
              .filter((w) => w.char_type_name === 'word')
              .map((w) => ({
                position: w.position,
                uthmani: w.text_uthmani ?? '',
                indopak: w.text_indopak,
                translation: w.translation?.text ?? '',
                transliteration: w.transliteration?.text ?? '',
              }));
            return {
              ...a,
              arabicIndopak: v.text_indopak ?? words.map((w) => w.indopak ?? w.uthmani).join(' '),
              words,
            };
          }),
        };
        await idbSet(cacheKey, base);
      }
    } catch {
      // non-fatal
    }
  }

  return base;
}

export async function fetchVerifiedAyah(verseKey: string): Promise<{
  arabic: string;
  en: string;
  ur: string;
  surahName: string;
  reference: string;
}> {
  const cacheKey = `quran_ayah_${verseKey}`;
  const cached = await idbGet<{ arabic: string; en: string; ur: string; surahName: string; reference: string }>(cacheKey);
  if (cached) return cached;

  const json = (await fetchJsonWithTimeout(
    `https://api.alquran.cloud/v1/ayah/${verseKey}/editions/quran-uthmani,en.sahih,ur.jalandhry`
  )) as {
    data?: Array<{
      text: string;
      numberInSurah: number;
      surah: { number: number; englishName: string };
      edition: { identifier: string };
    }>;
  };
  const arr = json.data;
  if (!arr || arr.length < 3) throw new Error('Unable to load ayah');
  const uth = arr.find((e) => e.edition.identifier === 'quran-uthmani')!;
  const en = arr.find((e) => e.edition.identifier === 'en.sahih')!;
  const ur = arr.find((e) => e.edition.identifier === 'ur.jalandhry')!;
  const result = {
    arabic: uth.text,
    en: en.text,
    ur: ur.text,
    surahName: uth.surah.englishName,
    reference: `Quran ${uth.surah.number}:${uth.numberInSurah} (${uth.surah.englishName}) · Saheeh International & Fateh Muhammad Jalandhry`,
  };
  await idbSet(cacheKey, result);
  return result;
}

export async function fetchVerifiedPage(pageNum: number): Promise<{
  page: number;
  ayahs: Array<{ number: number; numberInSurah: number; text: string; surahName: string; surahNumber: number; juz: number }>;
}> {
  const cacheKey = `quran_page_${pageNum}`;
  const cached = await idbGet<{
    page: number;
    ayahs: Array<{ number: number; numberInSurah: number; text: string; surahName: string; surahNumber: number; juz: number }>;
  }>(cacheKey);
  if (cached) return cached;

  const json = (await fetchJsonWithTimeout(`https://api.alquran.cloud/v1/page/${pageNum}/quran-uthmani`)) as {
    data?: {
      ayahs: Array<{
        number: number;
        numberInSurah: number;
        text: string;
        juz: number;
        surah: { number: number; englishName: string; name: string };
      }>;
    };
  };
  if (!json.data?.ayahs) throw new Error('Unable to load page');
  const result = {
    page: pageNum,
    ayahs: json.data.ayahs.map((a) => ({
      number: a.number,
      numberInSurah: a.numberInSurah,
      text: a.text,
      surahName: `${a.surah.englishName} (${a.surah.name})`,
      surahNumber: a.surah.number,
      juz: a.juz,
    })),
  };
  await idbSet(cacheKey, result);
  return result;
}

export async function fetchVerifiedTafsir(
  verseKey: string,
  lang: 'en' | 'ur'
): Promise<{ text: string; source: string }> {
  const cacheKey = `tafsir_${lang}_${verseKey}`;
  const cached = await idbGet<{ text: string; source: string }>(cacheKey);
  if (cached) return cached;

  if (lang === 'en') {
    const json = (await fetchJsonWithTimeout(
      `https://api.quran.com/api/v4/tafsirs/169/by_ayah/${verseKey}`
    )) as { tafsir?: { text?: string; resource_name?: string } };
    const raw = json.tafsir?.text ?? '';
    // Strip HTML safely via DOMParser textContent
    const plain = stripHtmlTags(raw);
    if (!plain) throw new Error('Tafsir unavailable for this ayah');
    const result = {
      text: plain,
      source: 'Tafsir Ibn Kathir (Abridged) via Quran.com API v4',
    };
    await idbSet(cacheKey, result);
    return result;
  } else {
    const [s, a] = verseKey.split(':');
    const json = (await fetchJsonWithTimeout(
      `https://cdn.jsdelivr.net/gh/spa5k/tafsir_api@main/tafsir/ur-tafseer-ibn-e-kaseer/${s}/${a}.json`
    )) as { text?: string };
    const plain = stripHtmlTags(json.text ?? '');
    if (!plain) throw new Error('Urdu Tafsir unavailable for this ayah');
    const result = {
      text: plain,
      source: 'Tafsir Ibn Kathir (Urdu) via spa5k/tafsir_api',
    };
    await idbSet(cacheKey, result);
    return result;
  }
}

export async function searchQuranOnline(query: string, edition = 'en.sahih'): Promise<
  Array<{ surah: number; ayah: number; surahName: string; text: string }>
> {
  const encoded = encodeURIComponent(query.trim());
  const json = (await fetchJsonWithTimeout(
    `https://api.alquran.cloud/v1/search/${encoded}/all/${edition}`
  )) as {
    data?: {
      matches?: Array<{
        numberInSurah: number;
        text: string;
        surah: { number: number; englishName: string };
      }>;
    };
  };
  return (json.data?.matches ?? []).slice(0, 40).map((m) => ({
    surah: m.surah.number,
    ayah: m.numberInSurah,
    surahName: m.surah.englishName,
    text: m.text,
  }));
}

export interface HadithEntry {
  number: number;
  arabic: string;
  english: string;
  urdu?: string;
  grades?: string;
  reference: string;
}

export async function fetchHadithCollection(collection: 'nawawi' | 'qudsi' | 'bukhari' | 'muslim' | 'riyadussalihin'): Promise<{
  title: string;
  source: string;
  entries: HadithEntry[];
}> {
  const cacheKey = `hadith_${collection}`;
  const cached = await idbGet<{ title: string; source: string; entries: HadithEntry[] }>(cacheKey);
  if (cached) return cached;

  const editionMeta: Record<typeof collection, { title: string; ar: string; en: string; ur?: string }> = {
    nawawi: { title: "Imam al-Nawawi's Forty Hadith", ar: 'ara-nawawi', en: 'eng-nawawi' },
    qudsi: { title: 'Forty Hadith Qudsi', ar: 'ara-qudsi', en: 'eng-qudsi' },
    bukhari: { title: 'Sahih al-Bukhari (first 80 entries)', ar: 'ara-bukhari', en: 'eng-bukhari' },
    muslim: { title: 'Sahih Muslim (first 80 entries)', ar: 'ara-muslim', en: 'eng-muslim' },
    riyadussalihin: { title: 'Riyad as-Salihin (first 80 entries)', ar: 'ara-riyadussalihin', en: 'eng-riyadussalihin' },
  };
  const meta = editionMeta[collection];
  const base = 'https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions';

  const [arJson, enJson] = await Promise.all([
    fetchJsonWithTimeout(`${base}/${meta.ar}.min.json`, 18000) as Promise<{
      hadiths: Array<{ hadithnumber: number; text: string; grades?: Array<{ grade: string }> }>;
    }>,
    fetchJsonWithTimeout(`${base}/${meta.en}.min.json`, 18000) as Promise<{
      hadiths: Array<{ hadithnumber: number; text: string; grades?: Array<{ grade: string }> }>;
    }>,
  ]);

  let urMap: Map<number, string> = new Map();
  if (meta.ur) {
    try {
      const urJson = (await fetchJsonWithTimeout(`${base}/${meta.ur}.min.json`, 15000)) as {
        hadiths: Array<{ hadithnumber: number; text: string }>;
      };
      urMap = new Map(urJson.hadiths.map((h) => [h.hadithnumber, h.text]));
    } catch {
      // optional Urdu edition
    }
  }

  const arMap = new Map(arJson.hadiths.map((h) => [h.hadithnumber, h.text]));
  const limit = collection === 'nawawi' || collection === 'qudsi' ? 100 : 80;
  const entries: HadithEntry[] = enJson.hadiths.slice(0, limit).map((h) => ({
    number: h.hadithnumber,
    arabic: arMap.get(h.hadithnumber) ?? '',
    english: h.text,
    urdu: urMap.get(h.hadithnumber),
    grades: h.grades?.map((g) => g.grade).filter(Boolean).join(', ') || (collection === 'bukhari' || collection === 'muslim' ? 'Sahih (by collection)' : 'Refer to collection grading'),
    reference: `${meta.title} #${h.hadithnumber}`,
  }));

  const result = {
    title: meta.title,
    source: `fawazahmed0/hadith-api (${meta.en} / ${meta.ar})`,
    entries,
  };
  await idbSet(cacheKey, result);
  return result;
}

export interface NearbyMosque {
  id: number;
  name: string;
  lat: number;
  lng: number;
  distanceKm: number;
  address?: string;
}

export async function findNearbyMosques(lat: number, lng: number, radiusMeters = 5000): Promise<NearbyMosque[]> {
  const query = `[out:json][timeout:10];(node["amenity"="place_of_worship"]["religion"="muslim"](around:${radiusMeters},${lat},${lng});way["amenity"="place_of_worship"]["religion"="muslim"](around:${radiusMeters},${lat},${lng}););out center 25;`;
  const url = `https://overpass-api.de/api/interpreter?data=${encodeURIComponent(query)}`;
  const json = (await fetchJsonWithTimeout(url, 15000)) as {
    elements?: Array<{
      id: number;
      lat?: number;
      lon?: number;
      center?: { lat: number; lon: number };
      tags?: Record<string, string>;
    }>;
  };
  const items: NearbyMosque[] = [];
  for (const el of json.elements ?? []) {
    const mLat = el.lat ?? el.center?.lat;
    const mLng = el.lon ?? el.center?.lon;
    if (mLat === undefined || mLng === undefined) continue;
    items.push({
      id: el.id,
      name: el.tags?.name || el.tags?.['name:en'] || 'Unnamed Masjid (OpenStreetMap)',
      lat: mLat,
      lng: mLng,
      distanceKm: Math.round(haversineKm(lat, lng, mLat, mLng) * 10) / 10,
      address: [el.tags?.['addr:street'], el.tags?.['addr:city']].filter(Boolean).join(', ') || undefined,
    });
  }
  return items.sort((a, b) => a.distanceKm - b.distanceKm);
}

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function stripHtmlTags(html: string): string {
  if (typeof DOMParser !== 'undefined') {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    return (doc.body.textContent ?? '').trim();
  }
  return html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
}
