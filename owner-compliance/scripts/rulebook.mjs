// docs/LEGAL_RULEBOOK.md 생성 — 규칙·근거·시행일·확인일·해시·검토 상태 대조표(규칙 수정 후 재생성).
// 사용: node scripts/rulebook.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DOMAINS, TYPE_LABEL, PRIORITY_LABEL } from '../src/model.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const { rules, rulesetVersion, lawBaseDate } = JSON.parse(readFileSync(join(ROOT, 'data/rules/rules.json'), 'utf8'));
const ex = JSON.parse(readFileSync(join(ROOT, 'data/sources/excerpts.json'), 'utf8'));
const esc = (s) => String(s ?? '').replace(/\|/g, '\\|').replace(/\n/g, ' ');
const cond = (e) => (!e ? '—' : e.all ? `(${e.all.map(cond).join(' AND ')})` : e.any ? `(${e.any.map(cond).join(' OR ')})` : e.not ? `NOT ${cond(e.not)}` : `${e.field} ${e.op} ${Array.isArray(e.value) ? `[${e.value.join(',')}]` : e.value}`);

const L = [];
L.push('# LEGAL_RULEBOOK — 규칙·근거 대조표', '');
L.push(`> 자동 생성(scripts/rulebook.mjs). 규칙 v${rulesetVersion} · 법령 기준일 ${lawBaseDate} · 원문 스냅샷 ${ex.generatedAt}`, '');
L.push('- **verified** = 개발팀이 국가법령정보센터 현행 원문과 조문을 대조함. **approved** = 전문가(또는 지정 검토자) 승인. 현재 approved 0건 — 전문가 검토는 대표 결정으로 범위 제외(2026-11-30).');
L.push(`- **대표 검토** = 대표가 규칙을 읽고 확인한 날짜(\`npm run review:export\` → 시트 기입 → \`npm run review:import\`). 현재 ${rules.filter((r) => r.obligationType !== 'RECOMMENDED' && r.review.ownerReviewedAt).length}/${rules.filter((r) => r.obligationType !== 'RECOMMENDED').length}건.`);
L.push('- 판정 조건(DSL)은 `field op value` 형태이며, 입력이 없거나 "모름"이면 UNKNOWN → "적용 확인 필요"로 처리합니다.', '');
L.push('## 1. 법령 스냅샷', '', '| ID | 법령 | 시행일 | 공포 | 원문 확인일 |', '|---|---|---|---|---|');
for (const [id, l] of Object.entries(ex.laws)) L.push(`| ${id} | ${esc(l.law)} | ${l.effectiveFrom} | ${esc(l.promulgation)} | ${l.retrievedAt} |`);
L.push('', '## 2. 규칙 요약', '', `법정 ${rules.filter((r) => r.obligationType !== 'RECOMMENDED').length}개 · 권장 ${rules.filter((r) => r.obligationType === 'RECOMMENDED').length}개`, '');
for (const d of DOMAINS) {
  const list = rules.filter((r) => r.domain === d.id);
  L.push(`### ${d.label} (${list.length})`, '');
  if (!list.length) { L.push('이번 버전 판정 범위 밖.', ''); continue; }
  L.push('| ID | 의무 | 성격 | 우선 | 적용 조건 | 확인 필요 조건 | 예외 | 근거(원문 해시 앞 8자리) | 법정 기한 | 상태 |', '|---|---|---|---|---|---|---|---|---|---|');
  for (const r of list) {
    const src = r.sources.map((s) => { const e = ex.excerpts[`${s.sourceId}:${s.article}`]; return `${ex.laws[s.sourceId]?.law || s.sourceId} ${s.article}${s.paragraph ? ` ${s.paragraph}` : ''} \`${e?.sha256?.slice(0, 8) || '없음'}\``; }).join('<br>') || esc(r.basis);
    L.push(`| ${r.id} | ${esc(r.title)} | ${TYPE_LABEL[r.obligationType]} | ${PRIORITY_LABEL[r.priority]} | ${esc(cond(r.appliesWhen))} | ${esc(r.reviewWhen ? `${cond(r.reviewWhen)} — ${r.reviewNote}` : '—')} | ${esc(r.exceptions.map((x) => `${cond(x.when)}→${x.outcome}`).join('; ') || '—')} | ${src} | ${esc(r.deadline?.statutory ? r.deadline.text : '—')} | ${r.status} · 원문대조 ${r.review.verifiedAt || '—'} · 승인 ${r.review.approvedAt || '미수행'} |`);
  }
  L.push('');
}
L.push('## 3. 범위 메모(규칙별)', '');
for (const r of rules.filter((x) => x.coverageNotes)) L.push(`- **${r.id}** ${r.coverageNotes}`);
writeFileSync(join(ROOT, 'docs/LEGAL_RULEBOOK.md'), `${L.join('\n')}\n`);
console.log('docs/LEGAL_RULEBOOK.md 생성');
