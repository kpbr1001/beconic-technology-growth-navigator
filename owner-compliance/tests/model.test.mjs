// 뷰모델·CSV 테스트 — 분모 규칙, A=0, 권장 분리, 그룹·합계 정합, CSV 수식 주입 방지
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildModel, questionFor, complianceQueue, tierOf } from '../src/model.js';
import { SCOPE } from '../src/site.js';
import { toCsv, toCsvRows, safeCell, CSV_HEADER } from '../src/csv.js';
import { PROFILES, answersFor } from './helpers.mjs';

const load = (p) => JSON.parse(readFileSync(new URL(p, import.meta.url), 'utf8'));
const { rules, rulesetVersion } = load('../data/rules/rules.json');
const { questions } = load('../data/questions.json');
const excerpts = load('../data/sources/excerpts.json');
const ids = rules.map((r) => r.id);
const mk = (profile, answers = {}) => buildModel({ rules, rulesetVersion, questions, excerpts, profile, answers, today: '2026-11-30' });

test('지표: A·C·P·N·U 합계와 비율', () => {
  const m = mk(PROFILES.rest3, answersFor(ids));
  const c = m.counts;
  assert.equal(c.C + c.P + c.N + c.U + c.D, c.A);
  assert.equal(m.rates.confirm, Math.round((c.C / c.A) * 1000) / 10);
  assert.equal(m.rates.response, Math.round(((c.A - c.U - c.D) / c.A) * 1000) / 10);
});

test('A=0이면 비율은 N/A(null)', () => {
  const m = mk(PROFILES.empty);
  assert.equal(m.counts.A, 0); assert.equal(m.rates.confirm, null); assert.equal(m.rates.response, null);
});

test('권장 항목은 법정 분모에 섞이지 않음(권장을 모두 "안 했어요"로 해도 A 불변)', () => {
  const recIds = rules.filter((r) => r.obligationType === 'RECOMMENDED').map((r) => r.id);
  const a = mk(PROFILES.saas, {}); const b = mk(PROFILES.saas, Object.fromEntries(recIds.map((id) => [id, 'no'])));
  assert.equal(a.counts.A, b.counts.A); assert.equal(b.counts.N, 0); assert.ok(b.counts.recommended > 0);
});

test('적용 확인 필요는 미이행과 분리', () => {
  const m = mk(PROFILES.saas, answersFor(ids, ['done']));
  assert.ok(m.counts.review > 0); assert.equal(m.counts.N, 0); assert.equal(m.groups.check.every((x) => x.outcome === 'review' || !x.status || x.status === 'unknown'), true);
});

test('그룹 합계 = 전체 항목 수(중복·누락 없음)', () => {
  const m = mk(PROFILES.max, answersFor(ids));
  const groupTotal = Object.values(m.groups).reduce((n, g) => n + g.length, 0) + m.items.filter((x) => x.group === 'upcoming').length;
  assert.equal(groupTotal, m.items.length);
  assert.equal(new Set(m.items.map((x) => x.id)).size, m.items.length);
});

test('전부 했어요여도 한계 문구 유지(100% ≠ 적법 보증)', () => {
  const m = mk(PROFILES.rest3, answersFor(ids, ['done']));
  assert.equal(m.rates.confirm, 100); assert.ok(m.limits.some((t) => t.includes('보증하지 않아요')));
});

test('300명 초과는 범위 밖 안내, 경계 인원은 산정 확인 안내', () => {
  assert.ok(mk(PROFILES.over300).limits[0].includes('300명'));
  assert.ok(mk({ ...PROFILES.rest3, employees: '5-9' }).limits.some((t) => t.includes('기준선')));
});

test('근거에는 시행일·확인일·원문 해시가 붙음', () => {
  const m = mk(PROFILES.rest3);
  for (const x of m.items.filter((i) => i.legal && i.outcome === 'applies')) for (const s of x.sources) { assert.ok(s.effectiveFrom, x.id); assert.ok(s.retrievedAt, x.id); assert.ok(s.sha256, x.id); }
});

test('로드맵 법정기한과 권장 시점 분리 — 법정기한은 검증된 근거(ref)가 있을 때만', () => {
  const m = mk(PROFILES.rest3, answersFor(ids, ['no']));
  for (const col of m.roadmap) for (const x of col.items) if (x.rule.deadline?.statutory) assert.ok(x.rule.deadline.ref);
});

test('CSV: 화면과 같은 항목, 수식 주입 방지, BOM', () => {
  const m = mk(PROFILES.saas, answersFor(ids));
  const rows = toCsvRows(m);
  assert.equal(rows.length, m.items.filter((x) => x.group !== 'notApplicable').length);
  assert.equal(safeCell('=HYPERLINK("x")'), '"\'=HYPERLINK(""x"")"');
  assert.equal(safeCell('+1'), "'+1"); assert.equal(safeCell('-1'), "'-1"); assert.equal(safeCell('@a'), "'@a");
  const csv = toCsv(m);
  assert.ok(csv.startsWith('\uFEFF')); assert.ok(csv.includes(CSV_HEADER.join(',')));
});

test('회사명 길이 제한·PDF/URL에 개인정보 필드 없음', () => {
  const m = mk({ ...PROFILES.rest3, companyName: 'x'.repeat(100) });
  assert.equal(m.meta.companyName.length, 40);
  assert.ok(!JSON.stringify(m.meta).match(/주민|사업자번호|전화/));
});

test('법령 기준일이 90일을 넘으면 최신성 경고', () => {
  const ok = buildModel({ rules, rulesetVersion, questions, excerpts, profile: PROFILES.rest3, answers: {}, today: '2026-12-30' });
  const old = buildModel({ rules, rulesetVersion, questions, excerpts, profile: PROFILES.rest3, answers: {}, today: '2027-03-15' });
  assert.equal(ok.meta.stale, false); assert.equal(old.meta.stale, true); assert.ok(old.meta.staleNote.includes('지났어요') && old.limits.includes(old.meta.staleNote));
});

test('업종별 질문 문구: 변형이 있으면 업종 문장, 없으면 기본 문장(판정 불변)', () => {
  const hr1 = rules.find((r) => r.id === 'HR-001');
  assert.match(questionFor(hr1, { industry: 'food_service' }).text, /알바/);
  assert.match(questionFor(hr1, { industry: 'construction' }).text, /일용직/);
  assert.equal(questionFor(hr1, { industry: 'other' }).text, hr1.question.text);
  assert.equal(questionFor(hr1, {}).text, hr1.question.text);
  const a = mk({ ...PROFILES.rest3 }); const b = mk({ ...PROFILES.rest3, industry: 'food_service' });
  assert.deepEqual(a.counts, b.counts);
});

test('인허가 규칙이 없는 업종은 범위 밖 안내(업종 목록은 규칙에서 계산)', () => {
  const it = mk({ ...PROFILES.rest3, industry: 'it_saas', foodType: undefined });
  assert.equal(it.licenseGap, true); assert.ok(it.limits.some((t) => t.includes('IT') && t.includes('판정하지 않았어요')));
  assert.equal(mk(PROFILES.rest3).licenseGap, false);
  // 세부 형태가 '기타'라 걸린 인허가가 없으면 안내 유지
  assert.equal(mk({ ...PROFILES.rest3, industry: 'general_service', foodType: undefined, svcType: 'other' }).licenseGap, true);
});

test('업종 인허가 보강: 교육·미용·숙박·건설·물류 세부 형태별 판정', () => {
  const base = { ...PROFILES.rest3, foodType: undefined };
  const out = (p, id) => mk({ ...base, ...p }).items.find((x) => x.id === id)?.outcome;
  assert.equal(out({ industry: 'education', eduType: 'academy' }, 'EDU-001'), 'applies');
  assert.equal(out({ industry: 'education', eduType: 'tutoring_room' }, 'EDU-001'), 'not_applicable');
  assert.equal(out({ industry: 'education', eduType: 'tutoring_room' }, 'EDU-002'), 'applies');
  assert.equal(out({ industry: 'education', eduType: 'unknown' }, 'EDU-001'), 'review');
  assert.equal(out({ industry: 'education', eduType: 'licensed_other' }, 'EDU-001'), 'not_applicable');
  assert.equal(out({ industry: 'education', eduType: 'academy', eduMinors: 'yes' }, 'EDU-004'), 'applies');
  assert.equal(out({ industry: 'education', eduType: 'academy', eduMinors: 'no' }, 'EDU-004'), 'not_applicable');
  assert.equal(out({ industry: 'education', eduType: 'academy', eduMinors: 'yes', employees: '0', freelancers: 'no' }, 'EDU-004'), 'not_applicable');
  assert.equal(out({ industry: 'general_service', svcType: 'beauty' }, 'SVC-003'), 'applies');
  assert.equal(out({ industry: 'general_service', svcType: 'laundry' }, 'SVC-003'), 'not_applicable');
  assert.equal(out({ industry: 'general_service', svcType: 'laundry' }, 'SVC-001'), 'applies');
  assert.equal(out({ industry: 'tourism_lodging', lodgingType: 'lodging' }, 'SVC-001'), 'applies');
  assert.equal(out({ industry: 'tourism_lodging', lodgingType: 'minbak' }, 'SVC-001'), 'review');
  assert.equal(out({ industry: 'tourism_lodging', lodgingType: 'travel' }, 'TOUR-001'), 'applies');
  assert.equal(out({ industry: 'construction', constructionType: 'minor' }, 'CON-001'), 'not_applicable');
  assert.equal(out({ industry: 'construction', constructionType: 'registered' }, 'CON-001'), 'applies');
  assert.equal(out({ industry: 'construction', employees: '0' }, 'CON-002'), 'not_applicable');
  assert.equal(out({ industry: 'construction', dayLabor: 'yes' }, 'CON-002'), 'applies');
  assert.equal(out({ industry: 'logistics', logisticsType: 'truck' }, 'LOG-001'), 'applies');
  assert.equal(out({ industry: 'logistics', logisticsType: 'delivery' }, 'LOG-001'), 'review');
  assert.equal(out({ industry: 'logistics', logisticsType: 'warehouse_small' }, 'LOG-003'), 'not_applicable');
  // 다른 업종에는 새 규칙이 걸리지 않음
  const food = mk(PROFILES.rest3);
  assert.ok(['EDU-001', 'SVC-001', 'CON-001', 'LOG-001', 'TOUR-001'].every((id) => food.items.find((x) => x.id === id).outcome === 'not_applicable'));
});

test('기본+심화: 기본진단은 법정 P0·P1만, 나머지 법정·권장은 심화', () => {
  for (const r of rules) {
    const basic = r.obligationType !== 'RECOMMENDED' && SCOPE.basicPriorities.includes(r.priority);
    assert.equal(tierOf(r), basic ? 'basic' : 'deep', r.id);
  }
  for (const p of Object.values(PROFILES)) {
    const all = complianceQueue(rules, p).map((r) => r.id);
    const b = complianceQueue(rules, p, 'basic').map((r) => r.id); const d = complianceQueue(rules, p, 'deep').map((r) => r.id);
    assert.deepEqual([...b, ...d].sort(), [...all].sort()); // 빠짐·중복 없음
  }
});

test('기본진단만 답하면 남은 법정의무는 "심화 미점검"(D) — 모름·미응답과 분리, 분모 A 불변', () => {
  const basicIds = complianceQueue(rules, PROFILES.max, 'basic').map((r) => r.id);
  const m = mk(PROFILES.max, Object.fromEntries(basicIds.map((id) => [id, 'done'])));
  const full = mk(PROFILES.max, answersFor(ids, ['done']));
  const c = m.counts;
  assert.ok(c.D > 0); assert.equal(c.U, 0); assert.equal(c.A, full.counts.A);
  assert.equal(c.C + c.P + c.N + c.U + c.D, c.A);
  assert.equal(m.rates.response, Math.round(((c.A - c.U - c.D) / c.A) * 1000) / 10);
  assert.equal(m.groups.deep.length, c.D);
  assert.ok(m.groups.deep.every((x) => x.statusText === '심화 미점검' && x.legal));
  assert.equal(m.byDomain.reduce((n, d) => n + d.deep, 0), c.D);
  assert.ok(!m.highlights.some((x) => x.deepPending), '심화 미점검은 "먼저 할 일"에 넣지 않음');
  assert.equal(full.counts.D, 0); assert.equal(full.counts.deepAnswered, full.counts.deepTotal);
});

test('도소매·제조 인허가: 취급·제조 품목별 판정, "해당 없음"은 모두 아니요', () => {
  const base = { ...PROFILES.saas, foodType: undefined };
  const out = (p, id) => mk({ ...base, ...p }).items.find((x) => x.id === id)?.outcome;
  const none = { hfood: 'no', meddev: 'no', cosme: 'no', tobacco: 'no' };
  assert.equal(out({ industry: 'retail_ecom', ...none, hfood: 'yes' }, 'RET-001'), 'applies');
  assert.equal(out({ industry: 'retail_ecom', ...none }, 'RET-001'), 'not_applicable');
  assert.equal(out({ industry: 'retail_ecom' }, 'RET-002'), 'review', '품목 미응답은 확인 필요');
  assert.equal(out({ industry: 'retail_ecom', ...none, tobacco: 'yes' }, 'RET-004'), 'applies');
  assert.equal(out({ industry: 'manufacturing', mfgCosme: 'yes', mfgMeddev: 'no', mfgHfood: 'no' }, 'MFG-001'), 'applies');
  assert.equal(out({ industry: 'manufacturing', mfgCosme: 'yes', mfgMeddev: 'no', mfgHfood: 'no' }, 'RET-003'), 'review', '화장품 제조사는 책임판매업 확인 필요');
  assert.equal(out({ industry: 'manufacturing', mfgCosme: 'no', mfgMeddev: 'yes', mfgHfood: 'no' }, 'MFG-002'), 'applies');
  assert.equal(out({ industry: 'it_saas' }, 'RET-001'), 'not_applicable');
  const m = mk({ ...base, industry: 'retail_ecom', ...none });
  assert.equal(m.profileSummary.find((x) => x.label === '취급 품목').value, '해당 없음(일반 상품)');
  assert.equal(m.licenseGap, true, '일반 상품만 팔면 업종 인허가 미판정 안내 유지');
});

test('면책 안내: 화면·PDF 공용 문장, 기준일 치환·보증 부정·책임 소재', async () => {
  const { DISCLAIMER, disclaimerItems } = await import('../src/site.js');
  const items = disclaimerItems('2026-12-01');
  assert.ok(items.some((t) => t.includes('2026-12-01')) && !items.some((t) => t.includes('{date}')));
  assert.ok(items.some((t) => t.includes('보증하지 않습니다')) && items.some((t) => t.includes('책임은 이용자에게')));
  assert.match(DISCLAIMER.short, /자문.*대신하지 않/);
});
