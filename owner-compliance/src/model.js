// 결과 뷰모델 — 화면·PDF·CSV가 모두 이 객체 하나만 쓴다(수치 불일치 방지).
import { judgeAll, evaluate, fieldsOf, isLegal, OUTCOME, EMPLOYEE_BANDS, T } from './engine.js';
import { SCOPE } from './site.js';

export const APP_VERSION = '0.5.2';
/** 업종별 이행 질문 문구 — 업종에 맞는 변형이 있으면 그 문장, 없으면 기본 문장(판정에는 영향 없음) */
export function questionFor(rule, profile = {}) {
  const v = rule.question?.variants || {};
  const pick = v[profile.foodType] || v[profile.industry];
  return { text: pick?.text || rule.question.text, help: pick?.help ?? rule.question.help };
}
/** 업종 인허가를 판정하는 업종 값(규칙 데이터에서 계산 — 하드코딩 금지) */
export function licenseCoveredIndustries(rules) {
  const vals = new Set();
  const walk = (e) => { if (!e) return; if (e.all) e.all.forEach(walk); else if (e.any) e.any.forEach(walk); else if (e.not) walk(e.not); else if (e.field === 'industry') [].concat(e.value).forEach((v) => vals.add(v)); };
  rules.filter((r) => r.domain === 'license').forEach((r) => { walk(r.appliesWhen); walk(r.reviewWhen); });
  return vals;
}
/** 기본진단(basic) / 심화 점검(deep) 구분 — 법정 긴급·우선(P0·P1)만 기본, 나머지 법정·권장은 심화 */
export const tierOf = (rule) => (isLegal(rule) && SCOPE.basicPriorities.includes(rule.priority) ? 'basic' : 'deep');
export const REPORT_NAME = '대표님필수의무체크';
/** 결과 파일명: 진단명_기업명_일자 (파일명에 못 쓰는 문자 제거) */
export function reportFileBase(company, date) {
  const c = String(company || '').normalize('NFC').trim().replace(/[\\/:*?"<>|#%{}~&]/g, '').replace(/\s+/g, '_').slice(0, 40) || '기업명미입력';
  return `${REPORT_NAME}_${c}_${date}`;
}
/** 법령 기준일이 이 일수를 넘으면 최신성 경고(갱신 주기: 주 1회 감지·월 1회 검토) */
export const STALE_DAYS = SCOPE.staleDays;

export const DOMAINS = Object.freeze([
  { id: 'registration', label: '사업자등록' },
  { id: 'corporate', label: '법인·지배구조' },
  { id: 'license', label: '업종 인허가' },
  { id: 'tax', label: '세무회계' },
  { id: 'labor', label: '인사노무' },
  { id: 'payroll', label: '급여·사회보험' },
  { id: 'welfare', label: '근로환경·의무교육' },
  { id: 'safety', label: '산업안전·보건' },
  { id: 'food', label: '위생·식품' },
  { id: 'privacy', label: '개인정보' },
  { id: 'contract', label: '계약·거래' },
  { id: 'ip', label: '지식재산' },
  { id: 'ecommerce', label: '전자상거래' },
  { id: 'investment', label: '투자·자본' },
  { id: 'facility', label: '시설·환경·소방' }
]);
export const domainLabel = (id) => DOMAINS.find((d) => d.id === id)?.label || id;

export const TYPE_LABEL = { LEGAL_COMMON: '공통 법정의무', LEGAL_CONDITIONAL: '조건부 법정의무', NEEDS_REVIEW: '적용 확인 필요', RECOMMENDED: '경영 권장' };
export const ACTION_LABEL = { CREATE: '작성', HOLD: '비치', FILE: '신고', REGISTER: '등록', LICENSE: '인허가', DELIVER: '교부', POST: '게시', TRAIN: '교육', PAY: '지급·납부', RENEW: '갱신', RETAIN: '보존', OPERATE: '운영', OTHER: '기타' };
export const PRIORITY_LABEL = { P0: '긴급', P1: '우선', P2: '보완', P3: '개선' };

export const STATUS = Object.freeze(['done', 'partial', 'no', 'unknown']);
export function statusLabel(s, mode) {
  const pre = mode === 'pre';
  return ({ done: pre ? '준비 완료' : '했어요', partial: pre ? '일부 준비' : '일부만 했어요', no: pre ? '아직이에요' : '안 했어요', unknown: '잘 몰라요' })[s] || '미응답';
}

/** 프로필 값 → 사람이 읽는 문장(적용 이유 표시) */
export function describeField(field, profile, questions) {
  const q = questions.find((x) => x.id === field || (x.fields && Object.values(x.fields).includes(field)));
  if (!q) return null;
  if (q.type === 'multi') {
    const opt = q.options.find((o) => o.value === field);
    const v = profile[field];
    if (!opt) return null;
    return `${q.short || q.label}: ${opt.label.replace(/(팔아요|받아요)$/, '')}${v === 'yes' ? ' 예' : v === 'no' ? ' 아니요' : ' 미정'}`;
  }
  const opt = q.options.find((o) => o.value === profile[field]);
  return opt ? `${q.short || q.label}: ${opt.label}` : null;
}

function reasonsFor(rule, profile, questions) {
  const out = [];
  for (const f of fieldsOf(rule.appliesWhen)) {
    const d = describeField(f, profile, questions);
    if (d && !out.includes(d)) out.push(d);
  }
  return out;
}

const PRI_ORDER = { P0: 0, P1: 1, P2: 2, P3: 3 };
const SEV_ORDER = { high: 0, medium: 1, low: 2 };
const ST_ORDER = { no: 0, partial: 1, unknown: 2, undefined: 3, done: 4 };
const byPriority = (a, b) => (PRI_ORDER[a.rule.priority] - PRI_ORDER[b.rule.priority]) || (SEV_ORDER[a.rule.severity] - SEV_ORDER[b.rule.severity])
  || ((ST_ORDER[a.status] ?? 3) - (ST_ORDER[b.status] ?? 3)) || a.rule.id.localeCompare(b.rule.id);

const pct = (n, d) => (d > 0 ? Math.round((n / d) * 1000) / 10 : null);

/**
 * @param {{rules, questions, excerpts, profile, answers, today}} input
 */
export function buildModel({ rules, rulesetVersion = null, questions, excerpts, profile, answers = {}, today }) {
  const mode = profile.stage === 'pre' ? 'pre' : 'operating';
  const { current, upcoming } = judgeAll(rules, profile);
  const lawOf = (sid) => excerpts?.laws?.[sid];
  const srcList = (rule) => (rule.sources || []).map((s) => {
    const law = lawOf(s.sourceId) || {};
    const ex = excerpts?.excerpts?.[`${s.sourceId}:${s.article}`];
    return { key: `${s.sourceId}:${s.article}`, law: law.law || s.sourceId, article: s.article, paragraph: s.paragraph, url: ex?.url || law.url || null,
      effectiveFrom: law.effectiveFrom || null, promulgation: law.promulgation || null, retrievedAt: ex?.retrievedAt || law.retrievedAt || null, sha256: ex?.sha256 || null, text: ex?.text || null };
  });

  const upcomingIds = new Map(upcoming.flatMap((s) => s.items.map((x) => [x.rule.id, s.label])));
  const items = current.map(({ rule, outcome, why, missing }) => {
    const status = outcome === OUTCOME.APPLIES ? (answers[rule.id] || undefined) : undefined;
    const legal = isLegal(rule);
    const tier = tierOf(rule);
    const deepPending = legal && tier === 'deep' && outcome === OUTCOME.APPLIES && !status; // 심화 점검을 아직 안 한 법정의무
    let group;
    if (outcome === OUTCOME.NOT_APPLICABLE) group = upcomingIds.has(rule.id) ? 'upcoming' : 'notApplicable';
    else if (!legal) group = 'recommended';
    else if (deepPending) group = 'deep';
    else if (outcome === OUTCOME.REVIEW) group = 'check';
    else if (status === 'done') group = 'good';
    else if (status === 'no' || status === 'partial') group = ['P0', 'P1'].includes(rule.priority) ? 'urgent' : 'next';
    else group = 'check';
    return { id: rule.id, rule, legal, tier, deepPending, outcome, status, statusText: deepPending ? '심화 미점검' : outcome === OUTCOME.APPLIES ? statusLabel(status, mode) : (outcome === OUTCOME.REVIEW ? '적용 확인 필요' : '해당 없음'),
      group, upcomingWhen: upcomingIds.get(rule.id) || null, why, missing, reasons: reasonsFor(rule, profile, questions), sources: srcList(rule), domain: rule.domain, domainLabel: domainLabel(rule.domain) };
  }).sort(byPriority);

  const legalApplies = items.filter((x) => x.legal && x.outcome === OUTCOME.APPLIES);
  const A = legalApplies.length;
  const C = legalApplies.filter((x) => x.status === 'done').length;
  const P = legalApplies.filter((x) => x.status === 'partial').length;
  const N = legalApplies.filter((x) => x.status === 'no').length;
  const unknownN = legalApplies.filter((x) => x.status === 'unknown').length;
  const D = legalApplies.filter((x) => x.deepPending).length; // 심화 미점검(분모에는 포함, 미응답과 구분)
  const unanswered = legalApplies.filter((x) => !x.status && !x.deepPending).length;
  const Uc = unknownN + unanswered;
  const deepTotal = items.filter((x) => x.tier === 'deep' && x.outcome === OUTCOME.APPLIES).length; // 권장 포함 심화 문항 수
  const deepAnswered = items.filter((x) => x.tier === 'deep' && x.outcome === OUTCOME.APPLIES && x.status).length;
  const counts = {
    A, C, P, N, unknown: unknownN, unanswered, U: Uc, D, deepTotal, deepAnswered,
    review: items.filter((x) => x.legal && x.outcome === OUTCOME.REVIEW).length,
    recommended: items.filter((x) => !x.legal && x.outcome === OUTCOME.APPLIES).length,
    notApplicable: items.filter((x) => x.group === 'notApplicable').length,
    upcoming: upcoming.reduce((n, s) => n + s.items.length, 0)
  };
  const rates = { confirm: pct(C, A), partial: pct(P, A), response: pct(A - Uc - D, A) };

  const byDomain = DOMAINS.map((d) => {
    const inDomain = items.filter((x) => x.domain === d.id && x.legal);
    const ap = inDomain.filter((x) => x.outcome === OUTCOME.APPLIES);
    const covered = rules.some((r) => r.domain === d.id && isLegal(r));
    return { id: d.id, label: d.label, covered, applies: ap.length,
      done: ap.filter((x) => x.status === 'done').length, partial: ap.filter((x) => x.status === 'partial').length,
      no: ap.filter((x) => x.status === 'no').length, unknown: ap.filter((x) => (!x.status && !x.deepPending) || x.status === 'unknown').length,
      deep: ap.filter((x) => x.deepPending).length,
      review: inDomain.filter((x) => x.outcome === OUTCOME.REVIEW).length };
  });

  const groups = {};
  for (const g of ['urgent', 'next', 'check', 'good', 'deep', 'recommended', 'notApplicable']) groups[g] = items.filter((x) => x.group === g);

  // 실행 로드맵 — 권장 실행 시기(법정기한과 다름). 검증된 법정기한은 항목에 따로 표시.
  const roadmap = [
    { key: 'd7', label: '먼저', note: '긴급 의무 중 안 했거나 일부만 한 항목 — 영업·임금·보험처럼 바로 문제가 되는 일', items: groups.urgent.filter((x) => x.rule.priority === 'P0') },
    { key: 'd30', label: '다음', note: '우선 의무 보완과, 긴급·우선 의무 중 모르거나 적용 확인이 필요한 항목', items: [...groups.urgent.filter((x) => x.rule.priority === 'P1'), ...groups.check.filter((x) => ['P0', 'P1'].includes(x.rule.priority))],
      extra: groups.deep.length ? `심화 점검: 남은 법정의무 ${groups.deep.length}개 답하기` : null },
    { key: 'd90', label: '그다음', note: '나머지 법정 의무 보완과 확인 사항', items: [...groups.next, ...groups.check.filter((x) => ['P2', 'P3'].includes(x.rule.priority))] },
    { key: 'm12', label: '틈틈이', note: '경영 권장 과제(법정 의무 아님)와 연 1회 재점검', items: groups.recommended.filter((x) => x.status !== 'done') }
  ];

  const band = EMPLOYEE_BANDS[profile.employees];
  const limits = [
    '이 결과는 대표님의 자가응답을 바탕으로 한 참고용 진단이에요. 법률 자문이 아니고, 법적 적합성을 보증하지 않아요.',
    `규칙은 국가법령정보센터 현행 원문과 대조했어요(기준일 ${excerpts?.generatedAt || '-'}). 법령이 바뀌면 결과가 달라질 수 있어요.`,
    '업종별 인허가 세부 요건, 지방 조례, 건축물 용도·소방·환경, 사업장별 상세 판정은 이번 범위 밖이에요.',
    '"했어요"는 자가응답이에요. 서류의 내용이 법령에 맞는지까지 확인한 것은 아니에요.'
  ];
  const outOfScope = profile.employees === 'over300';
  const baseDate = excerpts?.generatedAt;
  const staleDays = baseDate && today ? Math.floor((Date.parse(today) - Date.parse(baseDate)) / 864e5) : null;
  const stale = staleDays !== null && staleDays > STALE_DAYS;
  const staleNote = stale ? `법령 기준일(${baseDate})로부터 ${staleDays}일이 지났어요. 그 사이 법령이 바뀌었을 수 있으니 공식 원문을 함께 확인하세요.` : null;
  if (stale) limits.unshift(staleNote);
  // 업종 인허가 미판정 안내: 인허가 규칙이 없는 업종이거나, 세부 형태가 '기타' 등이라 이 회사에 걸린 인허가 항목(적용·확인 필요)이 하나도 없을 때
  const licenseHit = items.some((x) => x.rule.domain === 'license' && x.rule.id !== 'REG-001' && x.outcome !== OUTCOME.NOT_APPLICABLE);
  const licenseGap = Boolean(profile.industry && profile.industry !== 'unknown' && (!licenseCoveredIndustries(rules).has(profile.industry) || !licenseHit));
  if (licenseGap) {
    const label = questions.find((q) => q.id === 'industry')?.options.find((o) => o.value === profile.industry)?.label || profile.industry;
    limits.unshift(`선택하신 업종(${label})에만 해당하는 인허가·등록·신고 요건(취급 품목·시설별 포함)은 이번 버전에서 판정하지 않았어요. 결과에 인허가 항목이 없어도 필요 없다는 뜻이 아니니 관할 기관에 확인하세요.`);
  }
  if (outOfScope) limits.unshift(`${SCOPE.maxEmployees}명 초과 사업장에만 적용되는 의무는 확인하지 않았어요(이 진단은 ${SCOPE.maxEmployees}명 이하 기준).`);
  if (band && [4, 9, 29, 49, 99, 299].some((n) => band[0] <= n + 1 && band[1] >= n)) limits.push('직원 수가 법령 기준선 근처예요. 법령마다 상시근로자 수 산정 방법이 달라 경계에서는 확인이 필요해요.');
  if (current.some((x) => x.rule.domain === 'safety' && x.outcome === OUTCOME.REVIEW)) limits.push('산업안전보건법은 업종·규모별 적용 제외 규정이 있어 일부 항목을 확인 필요로 표시했어요.');

  const srcMap = new Map();
  items.filter((x) => x.outcome !== OUTCOME.NOT_APPLICABLE).forEach((x) => x.sources.forEach((s) => { if (!srcMap.has(s.key)) srcMap.set(s.key, { ...s, ruleIds: [] }); srcMap.get(s.key).ruleIds.push(x.id); }));

  const profileSummary = questions.filter((q) => q.step <= 3 && (!q.showWhen || evaluate(q.showWhen, profile) === T)).map((q) => {
    if (q.type === 'multi') {
      const fields = Object.values(q.fields);
      const picked = q.options.filter((o) => q.fields[o.value] && profile[q.fields[o.value]] === 'yes').map((o) => o.label);
      const none = q.options.find((o) => o.exclusive && o.value !== 'unknown');
      const allNo = fields.every((f) => profile[f] === 'no');
      return { label: q.short || q.label, value: picked.length ? picked.join(', ') : profile[fields[0]] === 'unknown' ? '미정' : allNo ? (none?.label || '해당 없음') : '미응답' };
    }
    return { label: q.short || q.label, value: q.options.find((o) => o.value === profile[q.id])?.label || '미응답' };
  });

  // 공식 기관·신청 경로 — 지금 적용되거나 확인이 필요한 의무에 연결된 공공기관 사이트(중복 제거)
  const agencyMap = new Map();
  items.filter((x) => !['notApplicable', 'upcoming'].includes(x.group)).forEach((x) => x.rule.links.forEach((l) => {
    if (!agencyMap.has(l.url)) agencyMap.set(l.url, { label: l.label, url: l.url, kind: l.kind, rules: [] });
    agencyMap.get(l.url).rules.push(x.rule.title);
  }));
  const agencies = [...agencyMap.values()].sort((a, b) => b.rules.length - a.rules.length || a.label.localeCompare(b.label, 'ko'));

  const firstTasks = [...groups.urgent, ...groups.check.filter((x) => ['P0', 'P1'].includes(x.rule.priority))];
  const highlights = firstTasks.slice(0, 5);

  return {
    meta: { appVersion: APP_VERSION, rulesetVersion, stale, staleDays, staleNote, lawBaseDate: excerpts?.generatedAt || null, today, companyName: (profile.companyName || '').trim().slice(0, 40) },
    mode, outOfScope, licenseGap, profileSummary, items, counts, rates, byDomain, groups, roadmap, upcoming, highlights, firstTasks: firstTasks.slice(0, 12), agencies,
    sources: [...srcMap.values()].sort((a, b) => a.law.localeCompare(b.law, 'ko') || a.article.localeCompare(b.article, 'ko', { numeric: true })),
    limits
  };
}

/** 이행 질문 목록(적용 확정 + 권장) — tier: 'basic'(기본진단) | 'deep'(심화 점검) | 'all' */
export function complianceQueue(rules, profile, tier = 'all') {
  const { current } = judgeAll(rules, profile);
  return current.filter((x) => x.outcome === OUTCOME.APPLIES && (tier === 'all' || tierOf(x.rule) === tier)).map((x) => x.rule)
    .sort((a, b) => (isLegal(a) === isLegal(b) ? 0 : isLegal(a) ? -1 : 1) || DOMAINS.findIndex((d) => d.id === a.domain) - DOMAINS.findIndex((d) => d.id === b.domain) || (PRI_ORDER[a.priority] - PRI_ORDER[b.priority]));
}

/** 적용 판정을 바꿀 수 있는데 답이 없거나 '모름'인 프로필 질문(추가 확인 단계) */
export function missingQuestions(rules, profile, questions) {
  const { current } = judgeAll(rules, profile);
  const fields = new Set(current.filter((x) => x.outcome === OUTCOME.REVIEW).flatMap((x) => x.missing));
  return questions.filter((q) => (q.type === 'multi' ? Object.values(q.fields).some((f) => fields.has(f)) : fields.has(q.id))
    && (!q.showWhen || evaluate(q.showWhen, profile) === T));
}
