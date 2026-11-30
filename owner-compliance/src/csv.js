// 체크리스트 CSV — 뷰모델과 같은 항목·상태. 스프레드시트 수식 주입(CSV injection)을 막는다.
import { TYPE_LABEL, PRIORITY_LABEL } from './model.js';

export function safeCell(v) {
  let s = v === null || v === undefined ? '' : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export const CSV_HEADER = ['규칙ID', '영역', '의무', '성격', '판정', '응답', '우선순위', '법정 기한', '관할', '근거 조문', '시행일', '원문 확인일', '다음 할 일'];

export function toCsvRows(model) {
  return model.items.filter((x) => x.group !== 'notApplicable').map((x) => [
    x.id, x.domainLabel, x.rule.title, TYPE_LABEL[x.rule.obligationType],
    x.group === 'upcoming' ? `앞으로 적용(${x.upcomingWhen})` : x.outcome === 'applies' ? '적용' : '적용 확인 필요',
    x.outcome === 'applies' ? x.statusText : '-',
    PRIORITY_LABEL[x.rule.priority], x.rule.deadline?.statutory ? x.rule.deadline.text : '',
    x.rule.agency, x.sources.map((s) => `${s.law} ${s.article}`).join(' / '),
    [...new Set(x.sources.map((s) => s.effectiveFrom).filter(Boolean))].join(' / '),
    [...new Set(x.sources.map((s) => s.retrievedAt).filter(Boolean))].join(' / '),
    x.rule.todo[0] || ''
  ]);
}

export function toCsv(model) {
  const meta = [['BECONIC L4 사장님 필수의무 체크', `진단일 ${model.meta.today}`, `법령 기준일 ${model.meta.lawBaseDate}`, `규칙 v${model.meta.rulesetVersion}`, '자가응답 기준 · 법률 자문 아님']];
  return `\uFEFF${[...meta, CSV_HEADER, ...toCsvRows(model)].map((r) => r.map(safeCell).join(',')).join('\r\n')}\r\n`;
}
