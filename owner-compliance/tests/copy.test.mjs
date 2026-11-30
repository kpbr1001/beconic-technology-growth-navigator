// 카피 금칙어·과장 표현 회귀 검사(CI·릴리스 차단).
// 사용자 노출 문구(HTML·메타·OG·화면 코드·질문·규칙·CSV/PDF 렌더러)를 NFKC 정규화 + 공백 제거 후 검사한다.
// 외부 법령 원문 스냅샷(excerpts.json)은 변조하지 않으므로 대상에서 제외한다.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const files = ['index.html', 'data/questions.json', 'data/rules/rules.json', 'scripts/og.html', ...readdirSync(join(ROOT, 'src')).filter((f) => /\.(js|css)$/.test(f)).map((f) => `src/${f}`)];
const BANNED = [
  { re: /무료/u, why: '가격 프로모션 금칙어(한글)' },
  { re: /\bfree\b/i, why: '가격 프로모션 금칙어(영문)', raw: true },
  { re: /0원/u, why: '0원 강조' },
  { re: /(최초|유일|독점|국내1위|업계1위)/u, why: '미검증 최상급 표현' },
  { re: /(과태료예방보장|완벽보장|100%보장|법적으로안전|합법인증)/u, why: '보장·인증 오인 표현' },
  { re: /전문가검증완료/u, why: '전문가 검토 미수행인데 완료 표시' },
  { re: /사장님/u, why: '호칭은 대표님으로 통일' },
  { re: /(검토미수행|검토는아직|전문가검토는수행)/u, why: '전문가 검토 관련 문구(2026-11-30 대표 요청으로 화면·PDF에서 제거)' },
  { re: /(회원가입없이|서버로보내지않)/u, why: '진단과 무관한 안내 문구(2026-11-30 대표 요청으로 제거)' }
];
const norm = (s) => s.normalize('NFKC').replace(/\s+/g, '');

for (const f of files) {
  test(`금칙어 없음: ${f}`, () => {
    let text;
    try { text = readFileSync(join(ROOT, f), 'utf8'); } catch { return; }
    const flat = norm(text);
    for (const b of BANNED) {
      const hit = b.raw ? text.normalize('NFKC').match(b.re) : flat.match(b.re);
      assert.equal(hit, null, `${f}: ${b.why} — "${hit?.[0]}"`);
    }
  });
}

test('필수 메타(title·og) 정적 삽입', () => {
  const html = readFileSync(join(ROOT, 'index.html'), 'utf8');
  assert.match(html, /<title>BECONIC L4 \| 기업운영 필수의무 진단<\/title>/);
  assert.match(html, /property="og:title" content="대표님 필수의무 체크 \| BECONIC"/);
  assert.match(html, /property="og:description" content="세금·노무·인허가·안전 등 우리 기업에 적용되는 의무를 확인하고 준비하세요\."/);
  assert.match(html, /property="og:image" content="https:\/\/[^"]+\/assets\/og-owner-compliance(-v\d+)?\.png"/);
  assert.match(html, /property="og:image:width" content="1200"/);
  assert.match(html, /property="og:locale" content="ko_KR"/);
  assert.match(html, /name="twitter:card" content="summary_large_image"/);
});

test('연락처는 site.js·HTML에서 같은 값', () => {
  const site = readFileSync(join(ROOT, 'src/site.js'), 'utf8');
  const html = readFileSync(join(ROOT, 'index.html'), 'utf8');
  const tel = site.match(/tel: '([^']+)'/)[1];
  assert.ok(html.includes(tel)); assert.ok(!html.includes('070-4103-4177'));
});

test('번들·HTML에 비밀값 패턴 없음', () => {
  for (const f of files) {
    let text; try { text = readFileSync(join(ROOT, f), 'utf8'); } catch { continue; }
    assert.ok(!/sk-ant-[A-Za-z0-9]/.test(text) && !/ANTHROPIC_API_KEY\s*=/.test(text) && !/serviceKey=[A-Za-z0-9%]{20,}/.test(text), f);
  }
});
