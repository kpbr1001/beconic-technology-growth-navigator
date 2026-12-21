// 대표 검토 기록 시트 — 규칙별로 대표가 읽고 확인한 날짜·의견을 남긴다(전문가 검토가 아님).
//   node scripts/owner-review.mjs export [docs/OWNER_REVIEW.csv]  → 검토 시트(UTF-8 BOM) 만들기. 이미 기록된 값은 채워서 내보냄
//   node scripts/owner-review.mjs import <in.csv>                 → '대표 검토일'(YYYY-MM-DD)이 적힌 행만 review.ownerReviewedAt·ownerNote에 반영
// 판정 조건·근거·상태는 바꾸지 않는다. 빈 칸은 기록하지 않는다(검토하지 않은 규칙을 검토한 것처럼 만들지 않음).
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const FILE = join(ROOT, 'data/rules/rules.json');
const HEAD = ['ID(수정 금지)', '의무명', '한 줄 설명', '근거 조문', '원문 대조일', '대표 검토일(YYYY-MM-DD)', '대표 의견'];
const esc = (v) => { const s = String(v ?? ''); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };

function parse(text) {
  const rows = []; let row = []; let cell = ''; let q = false;
  for (let i = 0; i < text.length; i += 1) {
    const c = text[i];
    if (q) { if (c === '"' && text[i + 1] === '"') { cell += '"'; i += 1; } else if (c === '"') q = false; else cell += c; continue; }
    if (c === '"') q = true; else if (c === ',') { row.push(cell); cell = ''; } else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; } else if (c !== '\r') cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows;
}

const [cmd, path] = process.argv.slice(2);
const data = JSON.parse(readFileSync(FILE, 'utf8'));
const legal = data.rules.filter((r) => r.obligationType !== 'RECOMMENDED');
if (cmd === 'export') {
  const out = path || join(ROOT, 'docs/OWNER_REVIEW.csv');
  const lines = [HEAD, ...legal.map((r) => [r.id, r.title, r.plain, r.sources.map((s) => `${s.sourceId} ${s.article}${s.paragraph ? ` ${s.paragraph}` : ''}`).join('; '), r.review.verifiedAt || '', r.review.ownerReviewedAt || '', r.review.ownerNote || ''])];
  writeFileSync(out, `\ufeff${lines.map((l) => l.map(esc).join(',')).join('\n')}\n`);
  console.log(`검토 시트 ${legal.length}행 → ${out}`);
} else if (cmd === 'import' && path) {
  const rows = parse(readFileSync(path, 'utf8').replace(/^\ufeff/, '')).slice(1).filter((r) => r[0]);
  let n = 0; const bad = [];
  for (const r of rows) {
    const rule = data.rules.find((x) => x.id === r[0]); const date = (r[5] || '').trim();
    if (!rule || !date) continue;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) { bad.push(`${r[0]}: 날짜 형식 ${date}`); continue; }
    rule.review.ownerReviewedAt = date; rule.review.ownerNote = (r[6] || '').trim() || null; n += 1;
  }
  if (bad.length) { console.error(bad.join('\n')); process.exit(1); }
  writeFileSync(FILE, `${JSON.stringify(data, null, 1)}\n`);
  console.log(`대표 검토 기록 ${n}건 반영(빈 칸은 미반영)`);
} else {
  console.log('사용: node scripts/owner-review.mjs export [out.csv] | import <in.csv>');
}
