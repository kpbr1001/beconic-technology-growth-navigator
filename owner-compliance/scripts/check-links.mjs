// 외부 링크 실제 접속 점검 — 규칙의 기관·서식 링크, 법령 조문 링크, 푸터 링크를 모아 응답 코드를 확인한다.
// 사용: node scripts/check-links.mjs [--json out.json]  (네트워크 필요. 일부 기관은 자동 요청을 막아 4xx/연결 실패가 날 수 있어 사람 확인과 함께 판단)
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { TOOLS } from '../src/beconic31.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const { rules } = JSON.parse(readFileSync(join(ROOT, 'data/rules/rules.json'), 'utf8'));
const ex = JSON.parse(readFileSync(join(ROOT, 'data/sources/excerpts.json'), 'utf8'));
const urls = new Map();
const add = (u, where) => { if (!urls.has(u)) urls.set(u, new Set()); urls.get(u).add(where); };
rules.forEach((r) => r.links.forEach((l) => add(l.url, `${r.id} ${l.label}`)));
Object.values(ex.excerpts).forEach((e) => add(e.url, `조문 ${e.sourceId}:${e.article}`));
['https://www.beconic.kr', 'https://labor.moel.go.kr/jido/self-check.do'].forEach((u) => add(u, '화면 고정 링크'));
Object.values(TOOLS).forEach((t) => add(t.url, `BECONIC 31 ${t.code}`));

async function probe(u) {
  for (const method of ['HEAD', 'GET']) {
    try {
      const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 15000);
      const r = await fetch(encodeURI(decodeURI(u)), { method, redirect: 'follow', signal: ctl.signal, headers: { 'User-Agent': 'Mozilla/5.0 (link-check; BECONIC L4)' } });
      clearTimeout(t);
      if (method === 'HEAD' && r.status >= 400) continue; // 일부 기관(국가법령정보센터 등)은 HEAD에만 404 — GET으로 재확인
      return { status: r.status, final: r.url };
    } catch (e) { if (method === 'GET') return { status: 0, error: String(e.cause?.code || e.name) }; }
  }
  return { status: 0 };
}
const results = [];
const list = [...urls.keys()];
for (let i = 0; i < list.length; i += 8) {
  const part = await Promise.all(list.slice(i, i + 8).map(async (u) => ({ url: u, used: [...urls.get(u)].slice(0, 3), ...(await probe(u)) })));
  results.push(...part);
}
const ok = results.filter((r) => r.status >= 200 && r.status < 400);
console.log(`링크 ${results.length}개 · 정상 ${ok.length} · 확인 필요 ${results.length - ok.length}`);
results.filter((r) => !(r.status >= 200 && r.status < 400)).forEach((r) => console.log(`  ${r.status || r.error} ${r.url}  (${r.used.join(' / ')})`));
const i = process.argv.indexOf('--json');
if (i > 0) writeFileSync(process.argv[i + 1], JSON.stringify({ checkedAt: new Date().toISOString(), results }, null, 1));
