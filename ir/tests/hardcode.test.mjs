// 하드코딩 재발 방지 — 화면·보고서·엔진 소스에 문항 수·영역 수·판정 기준·재무 참고 구간을 숫자로 고정하지 않는다(모두 model.js·fin.js에서 가져옴).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { N_Q, CATEGORIES, LENSES, estMinutes } from '../src/model.js';

const code = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/\/\/ .*$/gm, '');
const UI = ['src/app.js', 'src/report.js', 'src/score.js', 'index.html'];

test('문항·영역·질문 개수, 소요 시간을 숫자로 쓰지 않음', () => {
  const bad = [];
  for (const f of UI) for (const m of code(f).matchAll(/(?<![\d$.{])\d+\s?문항|(?<![\d$])\d+개 (?:영역|질문|계정)|(?<![\d$])\d+가지|약 \d+분/g)) bad.push(`${f}: ${m[0]}`);
  assert.deepEqual(bad, []);
});
test('점수 기준·막대 색 구간·로드맵 기간을 숫자로 쓰지 않음', () => {
  const bad = [];
  for (const f of ['src/app.js', 'src/report.js', 'src/score.js']) {
    for (const m of code(f).matchAll(/(?:>=|<=|<|>)\s?(?:[1-9]|[1-9]0)\b(?![\d.%])|\*\s?20\b|[1-5]점 (?:이상|이하)|1~5|2주·30일·90일/g)) bad.push(`${f}: ${m[0]}`);
  }
  assert.deepEqual(bad, []);
});
test('재무 참고 구간은 fin.js FIN_BANDS 한 곳에서만', () => {
  for (const f of ['src/app.js', 'src/report.js', 'src/score.js']) assert.doesNotMatch(code(f), /100%\/200%|150%|10% 이상/, f);
  const fin = code('src/fin.js'); const inline = [...fin.matchAll(/band:\s*v\s*[<>]=?/g)]; assert.equal(inline.length, 0, '지표 판정은 bandOf()로');
});
test('모델 값이 화면에 쓰이는 값과 일치', () => {
  assert.ok(N_Q > 0 && CATEGORIES.length > 0 && LENSES.length > 0 && estMinutes() >= 5);
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(html, /\{\{N_Q\}\}문항/); // 빌드 때 채움
});

// v2.4.1 — 점검 범위를 질문·답변·결과·해석·연결 코드 전체로 넓힘
const ALL = ['src/app.js', 'src/report.js', 'src/score.js', 'src/fin.js', 'src/beconic31.js', 'src/history.js', 'src/charts.js', 'src/store.js', 'index.html'];
test('개수·연수·기간 문구(영역·질문·개년·N대 영역·연평균)를 숫자로 쓰지 않음 — 전체 화면·해석·연결 코드', () => {
  const bad = [];
  for (const f of ALL) for (const m of code(f).matchAll(/(?<![\d$.{])\d+\s?문항|(?<![\d$])\d+개 (?:영역|질문|계정)|(?<![\d$])\d+가지|약 \d+분|(?<![\d$])\d+대 영역|(?<![\d$-])\d+개년|(?<![\d$])\d+년 연평균|2주·30일·90일/g)) bad.push(`${f}: ${m[0]}`);
  assert.deepEqual(bad, []);
});
test('보기 점수 범위(1~5)·답변 값을 배열·정규식으로 고정하지 않음(SCALE·ANSWER_VALUES 사용)', () => {
  const bad = [];
  for (const f of ALL) for (const m of code(f).matchAll(/\[0, ?1, ?2, ?3, ?4, ?5\]|\[1, ?2, ?3, ?4, ?5\]|\^\[1-5\]|aria-label="[^"]*\/5"/g)) bad.push(`${f}: ${m[0]}`);
  assert.deepEqual(bad, []);
});
test('화면·보고서·엔진에 문항 id를 직접 쓰지 않음(규칙은 model.js 데이터에서)', () => {
  const bad = [];
  for (const f of ['src/app.js', 'src/report.js', 'src/score.js']) for (const m of code(f).matchAll(/'(?:PC|SP|TC|MK|BM|CO|TM|FN|IR)\d'/g)) bad.push(`${f}: ${m[0]}`);
  assert.deepEqual(bad, []);
});
test('기간·연수 정의는 한 곳에서: EFFORT = 로드맵 칸, 준비 서류 연수 = 재무 칸 수', async () => {
  const m = await import('../src/model.js'); const { SLOTS } = await import('../src/fin.js');
  assert.deepEqual(Object.values(m.EFFORT), m.ROADMAP_BUCKETS.map((b) => b.due));
  assert.equal(m.ROAD_SPAN, m.ROADMAP_BUCKETS.map((b) => b.span).join('·'));
  assert.ok(m.DATAROOM.find((d) => d.fin).name.includes(`${SLOTS.length}개년`));
  assert.deepEqual(m.ANSWER_VALUES, [0, ...Array.from({ length: m.SCALE_MAX }, (_, i) => i + 1)]);
  const { indicators } = await import('../src/fin.js');
  const g = indicators({ cur: { rev: 400 }, prev: {}, pp: { rev: 100 } }).find((x) => x.k === 'cagr');
  assert.equal(g.label, `${SLOTS.length - 1}년 연평균 매출 성장률`); assert.equal(g.value, 100); // (400/100)^(1/2)-1
});
test('다음 진단 연결 규칙: 영역 연결표·우선순위가 데이터로 분리', async () => {
  const b = await import('../src/beconic31.js'); const m = await import('../src/model.js');
  assert.ok(b.CAT_TOOLS.every((t) => t.cats.every((c) => m.CMAP[c]) && b.TOOLS[t.tool]));
  assert.ok(m.CMAP[b.FIN_CAT] && m.CMAP[b.CERT_CAT]);
  assert.ok(Object.values(b.PRIORITY).every(Number.isFinite));
  assert.doesNotMatch(code('src/beconic31.js').replace(/CAT_TOOLS = Object\.freeze\(\[[\s\S]*?\]\);/, '').replace(/FIN_CAT = '\w+'|CERT_CAT = '\w+'/g, ''), /'(?:PC|SP|TC|MK|BM|CO|TM|FN|IR)'/);
});
