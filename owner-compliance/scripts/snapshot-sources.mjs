// 공식 근거 스냅샷 — 국가법령정보센터 현행 법령 원문을 받아 조문별 원문과 SHA-256을 저장한다.
//   node owner-compliance/scripts/snapshot-sources.mjs           → data/sources/excerpts.json 갱신
//   node owner-compliance/scripts/snapshot-sources.mjs --check   → 저장된 원문과 비교만(변경 감지, 파일 미변경)
//   --only=ID,ID  → 지정한 법령만 받아 병합(나머지 스냅샷은 그대로)
// 네트워크(www.law.go.kr)와 Chromium이 필요하다(CHROME_PATH로 실행 파일 지정 가능).
// 이 스크립트는 규칙(rules.json)을 절대 자동으로 바꾸지 않는다. 변경이 감지되면 영향 규칙 ID만 보고한다.
import { chromium } from 'playwright';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = join(ROOT, 'data/sources/sources.json');
const OUT = join(ROOT, 'data/sources/excerpts.json');
const RULES = join(ROOT, 'data/rules/rules.json');
const CHECK = process.argv.includes('--check');
const ONLY = (process.argv.find((a) => a.startsWith('--only=')) || '').slice(7).split(',').filter(Boolean); // 일부 법령만(예: --only=PHA,HAG)
const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul' }).format(new Date());

const registry = JSON.parse(readFileSync(SRC, 'utf8'));
const prev = existsSync(OUT) ? JSON.parse(readFileSync(OUT, 'utf8')) : { laws: {}, excerpts: {} };
const sha = (s) => createHash('sha256').update(s, 'utf8').digest('hex');

function extractArticle(text, art) {
  const esc = art.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp(`^[ \\t]*${esc}\\(.*?(?=^[ \\t]*제\\d+조(?:의\\d+)?\\(|^[ \\t]*제\\d+장|^[ \\t]*부\\s*칙|\\Z)`, 'ms');
  const m = text.match(re);
  if (!m) return null;
  return m[0].split('\n').map((l) => l.trim()).filter(Boolean).join('\n');
}

const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
const page = await browser.newPage();
const laws = {}; const excerpts = {}; const changes = []; const failures = [];
for (const s of registry.sources.filter((x) => !ONLY.length || ONLY.includes(x.id))) {
  const url = `https://www.law.go.kr/법령/${encodeURIComponent(s.law)}`;
  let text = '';
  for (let attempt = 0; attempt < 3 && text.length < 1000; attempt += 1) {
    try {
      await page.goto(url, { waitUntil: 'networkidle', timeout: 60000 });
      await page.waitForTimeout(1500);
      for (const f of page.frames()) {
        try { const t = await f.evaluate(() => document.body.innerText); if (t.length > text.length) text = t; } catch { /* 프레임 접근 불가 */ }
      }
    } catch (e) { text = ''; console.error(`재시도 ${attempt + 1}: ${s.law} — ${e.message.split('\n')[0]}`); }
  }
  const head = text.match(new RegExp(`${s.law.replace(/[()ㆍ]/g, '.')}\\s*\\[시행 (\\d{4})\\. (\\d{1,2})\\. (\\d{1,2})\\.\\]\\s*\\[([^\\]]+)\\]`));
  if (!head) { failures.push(s.id); console.error(`✗ ${s.law}: 원문 머리말을 찾지 못함(접속 실패 가능)`); continue; }
  const effectiveFrom = `${head[1]}-${head[2].padStart(2, '0')}-${head[3].padStart(2, '0')}`;
  laws[s.id] = { law: s.law, kind: s.kind, effectiveFrom, promulgation: head[4], url: `https://www.law.go.kr/법령/${s.law}`, retrievedAt: today };
  for (const art of s.articles) {
    const body = extractArticle(text, art);
    const key = `${s.id}:${art}`;
    if (!body) { failures.push(key); console.error(`✗ ${key}: 조문을 찾지 못함`); continue; }
    const hash = sha(body);
    excerpts[key] = { sourceId: s.id, article: art, url: `https://www.law.go.kr/법령/${s.law}/${art}`, text: body, sha256: hash, retrievedAt: today };
    const old = prev.excerpts?.[key];
    if (old && old.sha256 !== hash) changes.push(key);
  }
  console.log(`✓ ${s.law} [시행 ${effectiveFrom}] 조문 ${s.articles.length}개`);
}
await browser.close();

const rules = existsSync(RULES) ? JSON.parse(readFileSync(RULES, 'utf8')).rules : [];
const affected = (key) => rules.filter((r) => (r.sources || []).some((x) => `${x.sourceId}:${x.article}` === key)).map((r) => r.id);
if (changes.length) {
  console.log('\n⚠ 원문 변경 감지 — 아래 규칙을 검토하세요(자동 수정하지 않음):');
  for (const k of changes) console.log(`  ${k} → ${affected(k).join(', ') || '(연결 규칙 없음)'}`);
}
if (failures.length) console.log(`\n⚠ 가져오지 못한 항목 ${failures.length}건: ${failures.join(', ')} — 이전 스냅샷을 유지합니다.`);

if (!CHECK) {
  // 실패한 항목은 이전 스냅샷을 그대로 둔다(신뢰 불가 상태를 덮어쓰지 않음)
  const allLaws = { ...prev.laws, ...laws };
  // 법령 기준일 = 모든 법령 중 가장 오래된 원문 확인일(일부만 새로 받아도 전체를 최신으로 과장하지 않음)
  const baseDate = Object.values(allLaws).map((l) => l.retrievedAt).filter(Boolean).sort()[0] || today;
  const merged = { generatedAt: baseDate, laws: allLaws, excerpts: { ...prev.excerpts, ...excerpts } };
  writeFileSync(OUT, `${JSON.stringify(merged, null, 1)}\n`);
  console.log(`\n저장: ${OUT} (법령 ${Object.keys(merged.laws).length} · 조문 ${Object.keys(merged.excerpts).length})`);
}
process.exit(CHECK && (changes.length || failures.length) ? 1 : 0);
