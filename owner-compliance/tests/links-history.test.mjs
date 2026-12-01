// BECONIC 31 연결(다음 진단·MATCH)과 재진단 비교 단위 테스트
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildModel } from '../src/model.js';
import { matchPersona, matchUrl, nextSteps, TOOLS, MAX_NEXT, COMPARE } from '../src/beconic31.js';
import { snapshot, addSnapshot, compare, rediagnoseDate, icsText, HISTORY_MAX } from '../src/history.js';
import { PROFILES, answersFor } from './helpers.mjs';

const load = (p) => JSON.parse(readFileSync(new URL(p, import.meta.url), 'utf8'));
const { rules, rulesetVersion } = load('../data/rules/rules.json');
const { questions } = load('../data/questions.json');
const excerpts = load('../data/sources/excerpts.json');
const ids = rules.map((r) => r.id);
const mk = (profile, answers = {}, today = '2026-11-30') => buildModel({ rules, rulesetVersion, questions, excerpts, profile, answers, today });

test('MATCH 유형: 예비창업자·소공인(제조 10명 미만)·소상인(매장 5명 미만)·중소기업, 인원 모르면 중소기업', () => {
  assert.equal(matchPersona(PROFILES.preCafe), 'founder');
  assert.equal(matchPersona({ stage: 'operating', industry: 'manufacturing', employees: '5-9' }), 'maker');
  assert.equal(matchPersona({ stage: 'operating', industry: 'manufacturing', employees: '10-29' }), 'sme');
  assert.equal(matchPersona(PROFILES.rest3), 'retail');
  assert.equal(matchPersona({ stage: 'operating', industry: 'food_service', employees: '5-9' }), 'sme');
  assert.equal(matchPersona({ stage: 'operating', industry: 'food_service', employees: 'unknown' }), 'sme');
});

test('MATCH 주소: 유형·업종·사업자 형태만 담고 회사명은 넣지 않음', () => {
  const u = new URL(matchUrl({ ...PROFILES.rest3 }));
  assert.equal(u.origin + u.pathname, TOOLS.MATCH.url);
  assert.equal(u.searchParams.get('t'), 'retail'); assert.equal(u.searchParams.get('i'), '음식점업(F&B)'); assert.equal(u.searchParams.get('b'), '개인사업자');
  assert.ok(![...u.searchParams.values()].some((v) => v.includes('가상')), '회사명 미포함');
  assert.equal(new URL(matchUrl(PROFILES.preCafe)).searchParams.get('b'), null, '예비창업자는 사업자 형태 미전달');
});

test('다음 진단 추천: 최대 3개·중복 없음·조건별(예비→창업 준비 가이드, 음식점→외식업, 노무 미비→HR)', () => {
  for (const p of Object.values(PROFILES)) {
    const n = nextSteps(p, mk(p, answersFor(ids)));
    assert.ok(n.length >= 1 && n.length <= MAX_NEXT); assert.equal(new Set(n.map((x) => x.code)).size, n.length);
    assert.ok(n.every((x) => x.url.startsWith('https://') && x.why.length > 10));
  }
  assert.equal(nextSteps(PROFILES.preCafe, mk(PROFILES.preCafe))[0].code, 'S5');
  assert.ok(!nextSteps(PROFILES.preCafe, mk(PROFILES.preCafe)).some((x) => x.code === 'G'), '예비창업자에게 종합진단 추천 안 함');
  const rest = nextSteps(PROFILES.rest3, mk(PROFILES.rest3, answersFor(ids, ['no'])));
  assert.deepEqual(rest.map((x) => x.code), ['L1', 'M6', 'MATCH']);
  const allDone = nextSteps(PROFILES.saas, mk(PROFILES.saas, answersFor(ids, ['done'])));
  assert.ok(allDone.some((x) => x.code === 'MATCH'));
});

test('비교표: 이 진단이 첫 줄, 창업 준비 가이드는 점검이 아니라고 명시', () => {
  assert.match(COMPARE[0].name, /이 진단/); assert.match(COMPARE[1].what, /점검 아님/);
});

test('재진단 기록: 회사명·답변 원문 없음, 같은 날 덮어씀, 최대 개수·1년 보관', () => {
  const m = mk(PROFILES.rest3, answersFor(ids));
  const s = snapshot(m);
  assert.ok(!JSON.stringify(s).includes('가상 식당'));
  assert.deepEqual(Object.keys(s).sort(), ['appVersion', 'confirm', 'counts', 'date', 'rulesetVersion', 'status']);
  let list = addSnapshot([], s, '2026-11-30'); list = addSnapshot(list, s, '2026-11-30');
  assert.equal(list.length, 1);
  const old = { ...s, date: '2025-10-01' };
  assert.equal(addSnapshot([old], s, '2026-11-30').length, 1, '1년 지난 기록 삭제');
  const many = Array.from({ length: 10 }, (_, i) => ({ ...s, date: `2026-0${(i % 9) + 1}-1${i}` }));
  assert.ok(addSnapshot(many, s, '2026-11-30').length <= HISTORY_MAX);
});

test('재진단 비교: 좋아진·나빠진 항목과 증감', () => {
  const before = mk(PROFILES.rest3, answersFor(ids, ['no']), '2026-08-30');
  const after = mk(PROFILES.rest3, { ...answersFor(ids, ['no']), 'HR-001': 'done', 'HR-004': 'done' });
  const list = addSnapshot([], snapshot(before), '2026-08-30');
  const c = compare(list, after);
  assert.equal(c.prevDate, '2026-08-30'); assert.equal(c.days, 92);
  assert.equal(c.delta.C, 2); assert.equal(c.delta.N, -2);
  assert.equal(c.improved.length, 2); assert.equal(c.worse.length, 0);
  assert.equal(compare(addSnapshot([], snapshot(after), '2026-11-30'), after), null, '오늘 기록만 있으면 비교 없음');
});

test('재진단 일정: 90일 뒤, ics에 날짜·주소만', () => {
  assert.equal(rediagnoseDate('2026-11-30'), '2027-02-28');
  const t = icsText({ date: '2027-02-28', url: 'https://example.org/', title: '재진단' });
  assert.match(t, /DTSTART;VALUE=DATE:20270228/); assert.match(t, /BEGIN:VEVENT[\s\S]*END:VEVENT/);
});
