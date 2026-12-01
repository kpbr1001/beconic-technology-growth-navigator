// 판정 엔진 단위 테스트 — 삼값 논리 진리표, 범위 비교, 예외·확인 필요 우선순위
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { evaluate, compare, judgeRule, activeRules, T, F, U, OUTCOME } from '../src/engine.js';

const t = { field: 'x', op: 'eq', value: 'yes' };
const P = { T: { x: 'yes' }, F: { x: 'no' }, U: {} };

test('삼값 AND/OR/NOT 진리표', () => {
  const lit = { T: { field: 'a', op: 'eq', value: 1 }, F: { field: 'b', op: 'eq', value: 1 }, U: { field: 'c', op: 'eq', value: 1 } };
  const prof = { a: 1, b: 2 }; // c 없음 → UNKNOWN
  const v = (k) => ({ T, F, U })[k];
  for (const x of ['T', 'F', 'U']) for (const y of ['T', 'F', 'U']) {
    const and = evaluate({ all: [lit[x], lit[y]] }, prof);
    const or = evaluate({ any: [lit[x], lit[y]] }, prof);
    const expAnd = x === 'F' || y === 'F' ? F : x === 'U' || y === 'U' ? U : T;
    const expOr = x === 'T' || y === 'T' ? T : x === 'U' || y === 'U' ? U : F;
    assert.equal(and, expAnd, `${x} AND ${y}`); assert.equal(or, expOr, `${x} OR ${y}`);
  }
  assert.equal(evaluate({ not: lit.T }, prof), F); assert.equal(evaluate({ not: lit.F }, prof), T); assert.equal(evaluate({ not: lit.U }, prof), U);
  void v;
});

test('입력 부재·모름은 FALSE가 아니라 UNKNOWN', () => {
  assert.equal(compare(P.U, t), U);
  assert.equal(compare({ x: 'unknown' }, t), U);
  assert.equal(compare({ x: '' }, t), U);
  assert.equal(compare(P.F, t), F);
});

test('허용되지 않은 연산자는 거부(eval 없음)', () => {
  assert.throws(() => compare({ x: 1 }, { field: 'x', op: 'regex', value: '.*' }));
  assert.throws(() => evaluate({ foo: 1 }, {}));
});

test('인원 구간 비교 — 경계 4→5, 9→10, 29→30, 49→50, 99→100, 299→300', () => {
  const cases = [['1-4', 5, F], ['5-9', 5, T], ['5-9', 10, F], ['10-29', 10, T], ['10-29', 30, F], ['30-49', 30, T], ['30-49', 50, F], ['50-99', 50, T], ['50-99', 100, F], ['100-299', 100, T], ['100-299', 300, F], ['300', 300, T], ['over300', 300, T], ['0', 1, F], ['1-4', 1, T]];
  for (const [band, n, exp] of cases) assert.equal(compare({ employees: band }, { field: 'employees', op: 'gte', value: n }), exp, `${band} >= ${n}`);
  assert.equal(compare({ employees: 'unknown' }, { field: 'employees', op: 'gte', value: 5 }), U);
  assert.equal(compare({ employees: '1-4' }, { field: 'employees', op: 'lt', value: 10 }), T);
  assert.equal(compare({ employees: '0' }, { field: 'employees', op: 'eq', value: 0 }), T);
  assert.equal(compare({ employees: '1-4' }, { field: 'employees', op: 'eq', value: 0 }), F);
});

const base = { id: 'X-001', status: 'verified', obligationType: 'LEGAL_CONDITIONAL', appliesWhen: { field: 'employees', op: 'gte', value: 1 }, exceptions: [{ when: { field: 'familyOnly', op: 'eq', value: 'yes' }, outcome: 'not_applicable', note: '동거 친족만' }] };

test('명확한 예외는 미적용, 불명확한 예외는 확인 필요', () => {
  assert.equal(judgeRule(base, { employees: '1-4', familyOnly: 'yes' }).outcome, OUTCOME.NOT_APPLICABLE);
  assert.equal(judgeRule(base, { employees: '1-4', familyOnly: 'no' }).outcome, OUTCOME.APPLIES);
  const r = judgeRule(base, { employees: '1-4' });
  assert.equal(r.outcome, OUTCOME.REVIEW); assert.deepEqual(r.missing, ['familyOnly']);
});

test('적용 조건 UNKNOWN → 확인 필요(누락 필드 반환), FALSE → 해당 없음', () => {
  const r = judgeRule(base, {});
  assert.equal(r.outcome, OUTCOME.REVIEW); assert.ok(r.missing.includes('employees'));
  assert.equal(judgeRule(base, { employees: '0' }).outcome, OUTCOME.NOT_APPLICABLE);
});

test('reviewWhen이 TRUE면 적용 조건과 무관하게 확인 필요', () => {
  const r = { ...base, exceptions: [], reviewWhen: { field: 'industry', op: 'eq', value: 'it_saas' }, reviewNote: '업종 예외 확인' };
  assert.equal(judgeRule(r, { employees: '5-9', industry: 'it_saas' }).outcome, OUTCOME.REVIEW);
  assert.equal(judgeRule(r, { employees: '5-9', industry: 'manufacturing' }).outcome, OUTCOME.APPLIES);
});

test('NEEDS_REVIEW 유형은 적용돼도 확정하지 않음', () => {
  assert.equal(judgeRule({ ...base, exceptions: [], obligationType: 'NEEDS_REVIEW' }, { employees: '50-99' }).outcome, OUTCOME.REVIEW);
});

test('초안·만료 규칙은 판정 경로에서 제외', () => {
  const list = activeRules([{ ...base, status: 'draft' }, { ...base, id: 'X-002', status: 'expired' }, { ...base, id: 'X-003' }]);
  assert.deepEqual(list.map((r) => r.id), ['X-003']);
});
