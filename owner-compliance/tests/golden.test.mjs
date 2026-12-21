// 골든 케이스 — 기대값은 개발팀이 법령 원문과 대조해 정한 값이에요(전문가 검토 미수행, docs/QA.md 참고).
// 법정 필수의무 오분류·누락은 치명적 결함으로 본다.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { judgeAll, OUTCOME } from '../src/engine.js';
import { PROFILES } from './helpers.mjs';

const { rules } = JSON.parse(readFileSync(new URL('../data/rules/rules.json', import.meta.url), 'utf8'));
const judge = (profile) => {
  const { current, upcoming } = judgeAll(rules, profile);
  const by = (o) => current.filter((x) => x.outcome === o).map((x) => x.rule.id);
  return { applies: new Set(by(OUTCOME.APPLIES)), review: new Set(by(OUTCOME.REVIEW)), na: new Set(by(OUTCOME.NOT_APPLICABLE)), upcoming };
};
const has = (set, ids, label) => ids.forEach((id) => assert.ok(set.has(id), `${label}: ${id} 기대`));
const hasNot = (set, ids, label) => ids.forEach((id) => assert.ok(!set.has(id), `${label}: ${id}는 없어야 함`));
const op = (p) => ({ stage: 'operating', entity: 'individual', industry: 'manufacturing', taxType: 'general', familyOnly: 'no', longTenure: 'no', freelancers: 'no', b2b: 'yes', b2c: 'no', online: 'no', customerPI: 'no', cctv: 'no', piOutsource: 'no', ...p });

test('1~4명 사업장도 근로계약서·임금명세서·최저임금·휴게는 적용(시행령 별표1)', () => {
  const r = judge(op({ employees: '1-4' }));
  has(r.applies, ['HR-001', 'HR-002', 'HR-003', 'HR-004', 'HR-005', 'HR-007', 'INS-001', 'INS-002', 'INS-003', 'HR-012', 'HR-013'], '1-4명');
  has(r.na, ['HR-008', 'HR-009', 'HR-011', 'HR-010', 'SAF-004'], '1-4명 미적용');
});

test('경계 4→5: 연차·연장근로 한도·괴롭힘 조치·중대재해법이 새로 적용', () => {
  const a = judge(op({ employees: '1-4' })); const b = judge(op({ employees: '5-9' }));
  for (const id of ['HR-008', 'HR-009', 'HR-011', 'SAF-004']) { assert.ok(a.na.has(id)); assert.ok(b.applies.has(id), id); }
});
test('경계 9→10: 취업규칙', () => { assert.ok(judge(op({ employees: '5-9' })).na.has('HR-010')); assert.ok(judge(op({ employees: '10-29' })).applies.has('HR-010')); });
test('경계 29→30: 노사협의회·고충처리위원', () => {
  has(judge(op({ employees: '10-29' })).na, ['HR-015', 'HR-016'], '29'); has(judge(op({ employees: '30-49' })).applies, ['HR-015', 'HR-016'], '30');
});
test('경계 49→50: 장애인 의무고용, 안전·보건관리자는 확인 필요', () => {
  const r = judge(op({ employees: '50-99' }));
  assert.ok(judge(op({ employees: '30-49' })).na.has('HR-017')); assert.ok(r.applies.has('HR-017')); assert.ok(r.review.has('SAF-005'));
});
test('경계 99→100: 장애인 고용부담금', () => { assert.ok(judge(op({ employees: '50-99' })).na.has('HR-018')); assert.ok(judge(op({ employees: '100-299' })).applies.has('HR-018')); });
test('경계 299→300과 300명 초과: 판정은 유지, 범위 밖 안내는 모델에서', () => {
  has(judge(op({ employees: '300' })).applies, ['HR-018', 'HR-015'], '300'); has(judge(op({ employees: 'over300' })).applies, ['HR-018'], 'over300');
});

test('동거 친족만 일하는 사업장: 근로기준법·최저임금·퇴직급여 미적용, 사회보험은 유지', () => {
  const r = judge(op({ employees: '1-4', familyOnly: 'yes', longTenure: 'yes' }));
  has(r.na, ['HR-001', 'HR-004', 'HR-005', 'HR-014', 'HR-012'], '가족');
  has(r.applies, ['INS-001'], '가족');
});

test('0명 예비창업 카페: 개업 전 준비(사업자등록·영업신고·위생교육·보건증)와 채용 시 의무 분리', () => {
  const r = judge(PROFILES.preCafe);
  has(r.applies, ['REG-001', 'FOOD-001', 'FOOD-002', 'FOOD-003'], '예비 카페');
  hasNot(r.applies, ['HR-001', 'TAX-001', 'INS-001'], '예비 카페 현재');
  const hire = r.upcoming.find((s) => s.key === 'hire');
  assert.ok(hire.items.some((x) => x.rule.id === 'HR-001'), '첫 채용 시 근로계약서');
  assert.ok(r.upcoming.find((s) => s.key === 'open').items.some((x) => x.rule.id === 'TAX-001'), '개업 후 부가세');
});

test('1인 전문서비스: 노무·보험 없음, 프리랜서 원천징수는 적용', () => {
  const r = judge(PROFILES.solo);
  has(r.applies, ['TAX-003', 'TAX-004', 'TAX-001', 'TAX-002', 'TAX-005'], '1인');
  hasNot(r.applies, ['HR-001', 'INS-001', 'SAF-001'], '1인');
});

test('SaaS(사무업종)는 산안법 교육·위험성평가를 확인 필요로, 중대재해법은 적용', () => {
  const r = judge(PROFILES.saas);
  has(r.review, ['SAF-001', 'SAF-002', 'SAF-003'], 'SaaS'); has(r.applies, ['SAF-004', 'CORP-001', 'ECOM-002', 'ECOM-003', 'PRV-006'], 'SaaS');
  assert.ok(r.review.has('ECOM-001'), '거래횟수 모름 → 통신판매업 신고 확인 필요');
});

test('온라인몰: 50건 이상 일반과세 → 신고 적용, 50건 미만·간이과세 → 확인 필요(면제 고시 미대조)', () => {
  assert.ok(judge(op({ online: 'yes', b2c: 'yes', ecomTx: 'over50' })).applies.has('ECOM-001'));
  assert.ok(judge(op({ online: 'yes', b2c: 'yes', ecomTx: 'under50' })).review.has('ECOM-001'));
  assert.ok(judge(op({ online: 'yes', b2c: 'yes', ecomTx: 'over50', taxType: 'simple' })).review.has('ECOM-001'));
});

test('간이과세 B2B: 세금계산서 확인 필요, 면세사업자: 부가세 미적용', () => {
  assert.ok(judge(op({ taxType: 'simple', employees: '0' })).review.has('TAX-002'));
  assert.ok(judge(op({ taxType: 'exempt', employees: '0' })).na.has('TAX-001'));
});

test('식품 제조 공장: 영업신고·위생교육은 확인 필요(등록·허가 대상), 건강진단은 적용', () => {
  const r = judge(op({ industry: 'food_mfg', foodType: 'factory', employees: '5-9' }));
  has(r.review, ['FOOD-001', 'FOOD-002'], '공장'); has(r.applies, ['FOOD-003'], '공장');
});

test('비식품 업종은 식품 규칙이 확인 필요로 새지 않음', () => {
  has(judge(PROFILES.saas).na, ['FOOD-001', 'FOOD-002', 'FOOD-003'], 'SaaS 식품');
});

test('대표만 있는 법인: 건강보험·국민연금은 확인 필요', () => {
  const r = judge(op({ entity: 'stock', employees: '0' }));
  has(r.review, ['INS-002', 'INS-003'], '1인 법인'); has(r.na, ['INS-001'], '1인 법인');
});

test('미지원·모름 입력에서 0건을 안전하다고 보지 않음', () => {
  const r = judge(PROFILES.empty);
  assert.equal(r.applies.size, 0); assert.ok(r.review.size > 30);
});

test('복수 판매 방식은 중복 없이 각각 판정', () => {
  const r = judge(op({ b2b: 'yes', b2c: 'yes', online: 'yes', ecomTx: 'over50', employees: '0' }));
  const ids = [...r.applies]; assert.equal(ids.length, new Set(ids).size);
  has(r.applies, ['TAX-002', 'ECOM-001', 'ECOM-003', 'REC-001'], '복수');
});
