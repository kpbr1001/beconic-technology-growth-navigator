// 제도 검색 — 한글/영문/약어/별칭/목적어. 등록된 제도·별칭만 결과·제안으로 쓴다(새 제도 생성 금지).
export function normalize(s) {
  return String(s || '').normalize('NFKC').toLowerCase().replace(/[\s\-_·.()/&,]+/g, '');
}

const PURPOSE_WORDS = {
  rnd: ['r&d', 'rnd', '연구', '연구개발', '세액공제', '연구인력'],
  finance: ['정책자금', '보증', '투자', '자금', '대출'],
  procurement: ['조달', '입찰', '공공구매', '가점'],
  export: ['수출', '해외', '글로벌'],
  quality: ['품질', '안전'],
  security: ['보안', '정보보호'],
  customer: ['거래처', '고객사', '납품'],
  brand: ['신뢰', '홍보', '브랜드'],
};

function levenshtein(a, b) {
  if (Math.abs(a.length - b.length) > 2) return 9;
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
    dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  }
  return dp[a.length][b.length];
}

// 영문·숫자로 시작하는 검색어(AI·CE·IT·R&D 등)는 단어 첫머리에서만 맞춘다.
// 'AI'가 'Mainbiz'·'Health Canada' 안쪽 글자에 걸리던 오검색 방지. 한글은 기존처럼 부분일치.
const LATIN = /[a-z0-9]/;
const isLatinQuery = (q) => LATIN.test(q.charAt(0));
function wordStarts(raw) {
  const t = String(raw || '').normalize('NFKC').toLowerCase();
  const out = [];
  for (let i = 0; i < t.length; i++) if (LATIN.test(t[i]) && (i === 0 || !LATIN.test(t[i - 1]))) out.push(normalize(t.slice(i)));
  return out;
}
// 영문 단어 목록('R&D'는 한 단어 rd, 'ISO/IEC'는 iso·iec)
const wordsOf = (raw) => (String(raw || '').normalize('NFKC').toLowerCase().match(/[a-z0-9]+(?:&[a-z0-9]+)*/g) || []).map(normalize);
// 이름 안에 q가 있는가 — 영문 검색어는 단어 첫머리 일치, 2자 이하 약어(CE·IT·AI)는 단어 전체 일치(복수형 s 허용)
function hit(entry, q) {
  if (!isLatinQuery(q)) return entry.n.includes(q);
  if (q.length <= 2) return entry.words.some((w) => w === q || w === `${q}s`);
  return entry.starts.some((w) => w.startsWith(q));
}
const entryOf = (raw) => ({ n: normalize(raw), starts: wordStarts(raw), words: wordsOf(raw) });

function fieldsOf(s) {
  const names = [s.name_ko, s.official_name, ...(s.aliases || [])].filter(Boolean).map(entryOf);
  const purpose = (s.purpose_tags || []).flatMap((p) => PURPOSE_WORDS[p] || []).map(entryOf);
  const field = s.field ? [entryOf(s.field)] : [];
  return { names, purpose, field };
}

export function filterSchemes(schemes, f = {}) {
  return schemes.filter((s) => {
    if (f.group && f.group !== 'all' && s.display_group !== f.group) return false;
    if (f.target && f.target !== 'all' && !(s.target === f.target || s.target === 'both')) return false;
    if (f.mandatory && f.mandatory !== 'all' && s.mandatory_status !== f.mandatory) return false;
    if (f.diagnosable === true && !s.diagnosable) return false;
    if (f.purpose && f.purpose !== 'all' && !(s.purpose_tags || []).includes(f.purpose)) return false;
    return true;
  });
}

export function searchSchemes(schemes, query, f = {}) {
  const pool = filterSchemes(schemes, f);
  const q = normalize(query);
  if (!q) return pool.map((s) => ({ scheme: s, score: 0 }));
  const tokens = String(query).normalize('NFKC').toLowerCase().split(/\s+/).map(normalize).filter(Boolean);
  const qe = entryOf(query);
  const out = [];
  for (const s of pool) {
    const { names, purpose, field } = fieldsOf(s);
    let score = 0;
    if (names.some((e) => e.n === q)) score = 100;
    else if (names.some((e) => e.n.startsWith(q) && (!isLatinQuery(q) || hit(e, q)))) score = 60;
    else if (names.some((e) => hit(e, q))) score = 40;
    else if (q.length >= 2 && names.some((e) => e.n.length >= 2 && hit(qe, e.n))) score = 30; // '유럽수출인증' ⊃ '유럽수출'
    else if (tokens.length > 1 && tokens.every((t) => names.some((e) => hit(e, t)) || purpose.some((e) => hit(e, t) || hit(entryOf(t), e.n)))) score = 20;
    else if (field.some((e) => q.length >= 2 && hit(e, q))) score = 15; // 분야 이름(예: ESG·사회적가치)
    else if (purpose.some((e) => e.n === q || (q.length >= 2 && hit(e, q)))) score = 10;
    if (score) out.push({ scheme: s, score });
  }
  return out.sort((a, b) => b.score - a.score || Number(b.scheme.diagnosable) - Number(a.scheme.diagnosable));
}

// 0건일 때 '혹시 …를 찾으시나요?' — 등록된 별칭과 편집거리 1(5자 이상은 2) 이내만
export function suggest(schemes, query) {
  const q = normalize(query);
  if (q.length < 2) return [];
  const hits = [];
  for (const s of schemes) {
    for (const alias of [s.name_ko, ...(s.aliases || [])]) {
      const n = normalize(alias);
      const lim = n.length >= 5 ? 2 : 1;
      if (n.length >= 2 && levenshtein(q, n) <= lim) { hits.push(s); break; }
    }
  }
  return hits.slice(0, 3);
}
