export interface TajweedSegment {
  text: string;
  rule: 'normal' | 'ghunnah' | 'qalqalah' | 'madd' | 'idgham' | 'ikhfa' | 'silent';
}

const RULE_MAP: Record<string, TajweedSegment['rule']> = {
  g: 'ghunnah',
  n: 'ghunnah', // ghunnah/nasal
  q: 'qalqalah',
  p: 'madd', // permissible prolongation
  m: 'madd', // necessary madd
  o: 'madd', // obligatory madd
  a: 'idgham', // idgham with ghunnah
  u: 'idgham', // idgham without ghunnah
  w: 'idgham', // idgham shafawi
  i: 'idgham', // iqlab
  c: 'ikhfa', // ikhfa shafawi
  f: 'ikhfa', // ikhfa
  h: 'silent', // hamzat wasl
  l: 'silent', // lam shamsiyyah
  s: 'silent', // silent letter
};

/**
 * Safely parses Al-Quran Cloud `quran-tajweed` bracket markup like
 * `[h:1[ٱ]]` or `[g[نّ]]` into plain segments with React-safe classes (zero innerHTML).
 */
export function parseTajweedText(raw: string): TajweedSegment[] {
  const segments: TajweedSegment[] = [];
  const regex = /\[([a-zA-Z])(?::\d+)?\[([^\]]*)\]\]/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(raw)) !== null) {
    if (match.index > lastIndex) {
      segments.push({ text: raw.slice(lastIndex, match.index), rule: 'normal' });
    }
    const code = match[1].toLowerCase();
    segments.push({
      text: match[2],
      rule: RULE_MAP[code] ?? 'normal',
    });
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < raw.length) {
    segments.push({ text: raw.slice(lastIndex), rule: 'normal' });
  }
  return segments;
}

export const TAJWEED_LEGEND: Array<{ rule: TajweedSegment['rule']; label: string; className: string }> = [
  { rule: 'ghunnah', label: 'Ghunnah (nasal)', className: 'tj-ghunnah' },
  { rule: 'qalqalah', label: 'Qalqalah (echo)', className: 'tj-qalqalah' },
  { rule: 'madd', label: 'Madd (elongation)', className: 'tj-madd' },
  { rule: 'idgham', label: 'Idgham / Iqlab', className: 'tj-idgham' },
  { rule: 'ikhfa', label: 'Ikhfa (hidden)', className: 'tj-ikhfa' },
  { rule: 'silent', label: 'Silent / Wasl', className: 'tj-silent' },
];
