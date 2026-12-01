// 규칙 데이터 검증(CI 차단) — 스키마 필수값·enum, DSL 연산자·필드, 출처 교차 참조, 법정의무의 원문 근거 100%.
// 사용: node scripts/validate-rules.mjs  (실패 시 exit 1)
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { OPS, fieldsOf } from '../src/engine.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => JSON.parse(readFileSync(join(ROOT, p), 'utf8'));
const schema = read('schemas/rule.schema.json');
const { rules } = read('data/rules/rules.json');
const { questions } = read('data/questions.json');
const excerpts = read('data/sources/excerpts.json');

const errors = [];
const err = (id, msg) => errors.push(`${id}: ${msg}`);
const FIELDS = new Set(questions.flatMap((q) => (q.type === 'multi' ? Object.values(q.fields) : [q.id])));
const ENUMS = Object.fromEntries(Object.entries(schema.properties).filter(([, v]) => v.enum).map(([k, v]) => [k, v.enum]));
const ACTIONS = schema.properties.actionTypes.items.enum;
const optionValues = Object.fromEntries(questions.filter((q) => q.type !== 'multi').map((q) => [q.id, new Set(q.options.map((o) => o.value))]));

function checkExpr(id, expr, where) {
  if (!expr || typeof expr !== 'object') return err(id, `${where}: 식이 비어 있음`);
  if (expr.all || expr.any) return (expr.all || expr.any).forEach((e, i) => checkExpr(id, e, `${where}[${i}]`));
  if (expr.not !== undefined) return checkExpr(id, expr.not, `${where}.not`);
  if (!OPS.includes(expr.op)) err(id, `${where}: 허용되지 않은 연산자 ${expr.op}`);
  if (!FIELDS.has(expr.field)) err(id, `${where}: 질문에 없는 필드 ${expr.field}`);
  if (optionValues[expr.field] && expr.field !== 'employees' && ['eq', 'ne', 'in', 'nin'].includes(expr.op)) {
    for (const v of [].concat(expr.value)) if (!optionValues[expr.field].has(v)) err(id, `${where}: ${expr.field}에 없는 값 ${v}`);
  }
  return null;
}

const ids = new Set();
for (const r of rules) {
  const id = r.id || '(id 없음)';
  for (const k of schema.required) if (r[k] === undefined) err(id, `필수 필드 없음: ${k}`);
  if (!new RegExp(schema.properties.id.pattern).test(r.id)) err(id, 'ID 형식');
  if (ids.has(r.id)) err(id, 'ID 중복'); ids.add(r.id);
  for (const [k, list] of Object.entries(ENUMS)) if (r[k] !== undefined && !list.includes(r[k])) err(id, `${k} 값 오류: ${r[k]}`);
  (r.actionTypes || []).forEach((a) => { if (!ACTIONS.includes(a)) err(id, `actionType 오류: ${a}`); });
  checkExpr(id, r.appliesWhen, 'appliesWhen');
  if (r.reviewWhen) { checkExpr(id, r.reviewWhen, 'reviewWhen'); if (!r.reviewNote) err(id, 'reviewWhen에는 reviewNote 필요'); }
  (r.exceptions || []).forEach((ex, i) => { checkExpr(id, ex.when, `exceptions[${i}]`); if (!ex.note) err(id, `exceptions[${i}] note 없음`); });
  if (!r.todo?.length) err(id, 'todo 비어 있음');
  if (!r.question?.text) err(id, '이행 질문 없음');
  const variantKeys = new Set([...optionValues.industry, ...optionValues.foodType]);
  for (const [k, v] of Object.entries(r.question?.variants || {})) {
    if (!variantKeys.has(k)) err(id, `질문 변형 키가 업종·식품형태 값이 아님: ${k}`);
    if (!v?.text || !/\?$/.test(v.text.trim())) err(id, `질문 변형 ${k}: 문장이 비었거나 물음표로 끝나지 않음`);
  }
  // G1: 운영 판정에 쓰는 법정의무는 공식 근거·버전·시행일·확인일 100%
  const active = ['verified', 'approved'].includes(r.status);
  if (r.obligationType === 'RECOMMENDED') {
    if (!r.basis) err(id, '권장 항목은 basis(권장 근거) 필요');
  } else if (active) {
    if (!r.sources.length) err(id, '법정의무인데 근거 조문 없음');
    for (const s of r.sources) {
      const ex = excerpts.excerpts[`${s.sourceId}:${s.article}`];
      const law = excerpts.laws[s.sourceId];
      if (!ex) err(id, `근거 원문 스냅샷 없음: ${s.sourceId}:${s.article}`);
      else if (!ex.sha256 || !ex.retrievedAt || !ex.text) err(id, `원문 스냅샷 불완전: ${s.sourceId}:${s.article}`);
      if (!law?.effectiveFrom) err(id, `시행일 없음: ${s.sourceId}`);
    }
    if (!r.review?.verifiedAt) err(id, 'verifiedAt 없음');
  }
  if (r.deadline?.statutory && !r.deadline.ref) err(id, '법정 기한에는 근거(ref) 필요');
  if (r.deadline?.ref && !r.sources.some((s) => `${s.sourceId}:${s.article}` === r.deadline.ref)) err(id, `기한 근거 ${r.deadline.ref}가 sources에 없음`);
  if (r.retention?.statutory && !r.retention.ref) err(id, '법정 보존기간에는 근거(ref) 필요');
  if (r.review?.ownerReviewedAt && !/^\d{4}-\d{2}-\d{2}$/.test(r.review.ownerReviewedAt)) err(id, '대표 검토일 형식(YYYY-MM-DD)');
  if (r.review?.approvedAt && !r.review.reviewerRole) err(id, '승인일이 있으면 검토자 역할 필요');
  if (r.status === 'approved' && !r.review?.approvedAt) err(id, 'approved 상태인데 승인일 없음');
  for (const l of r.links || []) if (!/^https:\/\//.test(l.url)) err(id, `링크는 https만: ${l.url}`);
  fieldsOf(r.appliesWhen);
}

const legal = rules.filter((r) => r.obligationType !== 'RECOMMENDED');
const approved = legal.filter((r) => r.status === 'approved').length;
if (errors.length) { console.error(`✗ 규칙 검증 실패 ${errors.length}건\n${errors.map((e) => `  - ${e}`).join('\n')}`); process.exit(1); }
console.log(`✓ 규칙 ${rules.length}개(법정 ${legal.length} · 권장 ${rules.length - legal.length}) 검증 통과 · 원문 대조 ${legal.filter((r) => r.review.verifiedAt).length}/${legal.length} · 대표 검토 ${legal.filter((r) => r.review.ownerReviewedAt).length}/${legal.length} · 전문가 승인 ${approved}/${legal.length}`);
