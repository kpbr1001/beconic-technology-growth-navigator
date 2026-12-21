// 규칙 문구 CSV 편집 도구 — 비개발자가 스프레드시트로 문구를 고치고 JSON에 반영한다.
//   node scripts/rules-csv.mjs export [out.csv]   → 편집 가능한 열만 CSV로 내보내기(UTF-8 BOM)
//   node scripts/rules-csv.mjs import <in.csv>    → 같은 ID의 편집 가능한 열만 JSON에 반영(+version 패치 증가)
// 판정 조건(appliesWhen·exceptions)·근거(sources)·상태(status)는 CSV로 바꿀 수 없다(코드 리뷰 필수 영역).
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const FILE = join(ROOT, 'data/rules/rules.json');
export const COLUMNS = [
  ['id', 'ID(수정 금지)'], ['title', '의무명'], ['plain', '한 줄 설명'], ['question.text', '이행 질문'], ['question.help', '질문 도움말'],
  ['why', '왜 중요한가'], ['todo', '해야 할 일(| 구분)'], ['evidence', '확인할 서류(| 구분)'], ['agency', '관할'], ['expert', '권장 전문가'], ['coverageNotes', '범위 메모']
];
const get = (o, p) => p.split('.').reduce((a, k) => a?.[k], o);
const set = (o, p, v) => { const ks = p.split('.'); const last = ks.pop(); ks.reduce((a, k) => (a[k] ??= {}), o)[last] = v; };
const cell = (v) => { const s = Array.isArray(v) ? v.join(' | ') : (v ?? ''); return /[",\n\r]/.test(s) ? `"${String(s).replace(/"/g, '""')}"` : String(s); };
function parseCsv(text) {
  const rows = []; let row = []; let cur = ''; let q = false;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (q) { if (ch === '"' && text[i + 1] === '"') { cur += '"'; i += 1; } else if (ch === '"') q = false; else cur += ch; }
    else if (ch === '"') q = true; else if (ch === ',') { row.push(cur); cur = ''; } else if (ch === '\n') { row.push(cur.replace(/\r$/, '')); rows.push(row); row = []; cur = ''; } else cur += ch;
  }
  if (cur || row.length) { row.push(cur); rows.push(row); }
  return rows;
}

const [cmd, path] = process.argv.slice(2);
const data = JSON.parse(readFileSync(FILE, 'utf8'));
if (cmd === 'export') {
  const out = path || join(ROOT, 'rules-edit.csv');
  const lines = [COLUMNS.map(([, h]) => h).join(','), ...data.rules.map((r) => COLUMNS.map(([k]) => cell(get(r, k))).join(','))];
  writeFileSync(out, `\uFEFF${lines.join('\r\n')}\r\n`);
  console.log(`내보냄: ${out} (${data.rules.length}행)`);
} else if (cmd === 'import' && path) {
  const rows = parseCsv(readFileSync(path, 'utf8').replace(/^\uFEFF/, '')).filter((r) => r.length > 1);
  const head = rows.shift();
  if (head.join() !== COLUMNS.map(([, h]) => h).join()) throw new Error('열 이름이 다릅니다. export로 받은 파일을 그대로 써 주세요.');
  let changed = 0;
  for (const r of rows) {
    const rule = data.rules.find((x) => x.id === r[0]);
    if (!rule) throw new Error(`없는 ID: ${r[0]}`);
    let touched = false;
    COLUMNS.slice(1).forEach(([k], i) => {
      const raw = r[i + 1] ?? '';
      const v = ['todo', 'evidence'].includes(k) ? raw.split('|').map((s) => s.trim()).filter(Boolean) : raw;
      if (JSON.stringify(get(rule, k) ?? '') !== JSON.stringify(v)) { set(rule, k, v); touched = true; }
    });
    if (touched) { const [a, b, c] = rule.version.split('.').map(Number); rule.version = `${a}.${b}.${c + 1}`; changed += 1; }
  }
  writeFileSync(FILE, `${JSON.stringify(data, null, 1)}\n`);
  console.log(`반영: ${changed}개 규칙(버전 패치 증가). 다음: node scripts/validate-rules.mjs && npm test`);
} else {
  console.log('사용: node scripts/rules-csv.mjs export [out.csv] | import <in.csv>');
}
