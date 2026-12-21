// 인라인 SVG 차트 — 같은 뷰모델에서 그리고, 모든 차트에 텍스트 대체(표·요약)를 함께 둔다.
import { h } from './dom.js';

export const SERIES = [
  { key: 'done', label: '했어요', cls: 's-done' },
  { key: 'partial', label: '일부만', cls: 's-partial' },
  { key: 'no', label: '안 했어요', cls: 's-no' },
  { key: 'unknown', label: '모름·미응답', cls: 's-unknown' },
  { key: 'deep', label: '심화 미점검', cls: 's-deep' }
];

let uid = 0;
function patterns(id) {
  return h('defs', null,
    h('pattern', { id: `${id}-hatch`, width: 6, height: 6, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(45)' },
      h('rect', { width: 6, height: 6, class: 'pat-bg-partial' }), h('line', { x1: 0, y1: 0, x2: 0, y2: 6, class: 'pat-line', 'stroke-width': 2.2 })),
    h('pattern', { id: `${id}-dots`, width: 6, height: 6, patternUnits: 'userSpaceOnUse' },
      h('rect', { width: 6, height: 6, class: 'pat-bg-unknown' }), h('circle', { cx: 3, cy: 3, r: 1.2, class: 'pat-dot' })),
    h('pattern', { id: `${id}-review`, width: 8, height: 8, patternUnits: 'userSpaceOnUse' },
      h('rect', { width: 8, height: 8, class: 'pat-bg-review' }), h('path', { d: 'M0 8L8 0', class: 'pat-line', 'stroke-width': 1.6 })));
}
const fillOf = (id, key) => (key === 'partial' ? `url(#${id}-hatch)` : key === 'unknown' ? `url(#${id}-dots)` : key === 'review' ? `url(#${id}-review)` : null);
// 심화 미점검은 단색 연회색(.s-deep)

/** 도넛 — 적용 확정 법정의무 A 중 자가응답 상태 분포. A=0이면 N/A */
export function donut(counts, { mode } = {}) {
  const id = `ch${(uid += 1)}`;
  const A = counts.A;
  const vals = { done: counts.C, partial: counts.P, no: counts.N, unknown: counts.U, deep: counts.D };
  const title = `적용 확정 법정의무 ${A}건의 응답 분포`;
  const desc = A ? SERIES.map((s) => `${s.label} ${vals[s.key]}건`).join(', ') : '적용 확정 법정의무가 없어 비율을 계산하지 않아요(N/A).';
  const size = 180; const r = 70; const c = 2 * Math.PI * r; const cx = size / 2;
  const svg = h('svg', { viewBox: `0 0 ${size} ${size}`, class: 'donut', role: 'img', 'aria-labelledby': `${id}-t ${id}-d` },
    h('title', { id: `${id}-t` }, title), h('desc', { id: `${id}-d` }, desc), patterns(id),
    h('circle', { cx, cy: cx, r, class: 'donut-track', fill: 'none', 'stroke-width': 26 }));
  if (A) {
    let off = 0;
    for (const s of SERIES) {
      const v = vals[s.key]; if (!v) continue;
      const len = (v / A) * c;
      const seg = h('circle', { cx, cy: cx, r, fill: 'none', 'stroke-width': 26, class: `donut-seg ${s.cls}`, 'stroke-dasharray': `${len} ${c - len}`, 'stroke-dashoffset': -off, transform: `rotate(-90 ${cx} ${cx})` });
      const pat = fillOf(id, s.key); if (pat) seg.setAttribute('stroke', pat);
      svg.append(seg); off += len;
    }
  }
  svg.append(h('text', { x: cx, y: cx - 4, 'text-anchor': 'middle', class: 'donut-num' }, A ? String(A) : 'N/A'),
    h('text', { x: cx, y: cx + 18, 'text-anchor': 'middle', class: 'donut-cap' }, mode === 'pre' ? '준비 항목' : '법정의무'));
  return svg;
}

/** 도넛 범례 겸 대체 표 */
export function donutLegend(counts, mode) {
  const A = counts.A;
  const vals = { done: counts.C, partial: counts.P, no: counts.N, unknown: counts.U, deep: counts.D };
  const labels = mode === 'pre' ? { done: '준비 완료', partial: '일부 준비', no: '아직', unknown: '모름·미응답', deep: '심화 미점검' } : null;
  return h('table', { class: 'legend-table' },
    h('caption', { class: 'sr-only' }, '응답 상태별 건수와 비율'),
    h('thead', null, h('tr', null, h('th', { scope: 'col' }, '상태'), h('th', { scope: 'col', class: 'num' }, '건수'), h('th', { scope: 'col', class: 'num' }, '비율'))),
    h('tbody', null, SERIES.map((s) => h('tr', null,
      h('th', { scope: 'row' }, h('span', { class: `swatch ${s.cls}`, 'aria-hidden': 'true' }), labels ? labels[s.key] : s.label),
      h('td', { class: 'num' }, `${vals[s.key]}건`),
      h('td', { class: 'num' }, A ? `${(Math.round((vals[s.key] / A) * 1000) / 10).toFixed(1)}%` : 'N/A')))),
    h('tfoot', null, h('tr', null, h('th', { scope: 'row' }, '합계(A)'), h('td', { class: 'num' }, `${A}건`), h('td', { class: 'num' }, A ? '100%' : 'N/A'))));
}

/** 영역별 가로 누적 막대 + 같은 내용의 표 */
export function domainBars(byDomain) {
  const id = `ch${(uid += 1)}`;
  const rows = byDomain.filter((d) => d.applies || d.review);
  const keys = [...SERIES, { key: 'review', label: '적용 확인 필요', cls: 's-review' }];
  const W = 640; const labelW = 150; const rowH = 30; const barW = W - labelW - 60;
  const max = Math.max(1, ...rows.map((d) => d.applies + d.review));
  const svg = h('svg', { viewBox: `0 0 ${W} ${Math.max(rowH, rows.length * rowH) + 8}`, class: 'bars', role: 'img', 'aria-labelledby': `${id}-t ${id}-d` },
    h('title', { id: `${id}-t` }, '영역별 의무 상태'),
    h('desc', { id: `${id}-d` }, rows.length ? rows.map((d) => `${d.label}: 적용 ${d.applies}건(했어요 ${d.done}, 일부 ${d.partial}, 안 했어요 ${d.no}, 모름·미응답 ${d.unknown}, 심화 미점검 ${d.deep || 0}), 확인 필요 ${d.review}건`).join('. ') : '적용되거나 확인이 필요한 영역이 없어요.'),
    patterns(id));
  rows.forEach((d, i) => {
    const y = i * rowH + 4;
    svg.append(h('text', { x: labelW - 8, y: y + 17, 'text-anchor': 'end', class: 'bar-label' }, d.label));
    let x = labelW;
    for (const s of keys) {
      const v = d[s.key]; if (!v) continue;
      const w = (v / max) * barW;
      const rect = h('rect', { x, y, width: Math.max(w - 1, 1), height: rowH - 10, rx: 3, class: `bar-seg ${s.cls}` });
      const pat = fillOf(id, s.key); if (pat) rect.setAttribute('fill', pat);
      svg.append(rect); x += w;
    }
    svg.append(h('text', { x: x + 6, y: y + 17, class: 'bar-total' }, `${d.applies + d.review}`));
  });
  return svg;
}

export function domainTable(byDomain) {
  return h('table', { class: 'data-table domain-table' },
    h('caption', null, '영역별 현황(적용 확정 법정의무 기준, 권장 제외)'),
    h('thead', null, h('tr', null, ['영역', '적용', '했어요', '일부', '안 했어요', '모름·미응답', '심화 미점검', '확인 필요'].map((t, i) => h('th', { scope: 'col', class: i ? 'num' : null }, t)))),
    h('tbody', null, byDomain.map((d) => h('tr', { class: d.covered ? null : 'is-out' },
      h('th', { scope: 'row' }, d.label, d.covered ? null : h('small', { class: 'out-note' }, ' 판정 범위 밖')),
      ...(d.covered ? [d.applies, d.done, d.partial, d.no, d.unknown, d.deep, d.review].map((v) => h('td', { class: 'num' }, String(v))) : [h('td', { class: 'num', colspan: 7 }, '이번 버전에서 판정하지 않아요')])))));
}

export function legendRow() {
  return h('ul', { class: 'legend-row', 'aria-label': '차트 범례' },
    [...SERIES, { key: 'review', label: '적용 확인 필요', cls: 's-review' }].map((s) => h('li', null, h('span', { class: `swatch ${s.cls}`, 'aria-hidden': 'true' }), s.label)));
}

export const GROWTH_SHORT = { open: '개업', hire: '첫 채용', 5: '5명 이상', 10: '10명 이상', 30: '30명 이상', 50: '50명 이상', 100: '100명 이상' };

/** 성장 단계 인포그래픽 — 지금 적용 의무에서 시작해, 단계마다 새로 생기는 법정의무(+n)와 누적 수를 막대로 보여 준다.
 *  HTML/CSS(화면·인쇄 공용). 막대 높이 = 그 단계에서 새로 생기는 의무 수(최댓값 기준). */
export function growthBars(model) {
  const base = model.counts.A;
  let cum = base;
  const steps = model.upcoming.map((s) => { cum += s.items.length; return { key: s.key, label: GROWTH_SHORT[s.key] || s.label, full: s.label, add: s.items.length, total: cum }; });
  const max = Math.max(1, ...steps.map((s) => s.add));
  return h('div', { class: 'gb', role: 'img', 'aria-label': `지금 적용 법정의무 ${base}개. ${steps.map((s) => `${s.full} ${s.add}개 추가, 누적 ${s.total}개`).join('. ')}` },
    h('div', { class: 'gb-now', 'aria-hidden': 'true' }, h('small', null, '지금 적용'), h('b', null, `${base}`, h('span', null, '개'))),
    h('ol', { class: 'gb-cols', 'aria-hidden': 'true' }, steps.map((s, i) => h('li', { class: 'gb-col' },
      h('span', { class: 'gb-add' }, `+${s.add}`),
      h('span', { class: 'gb-track' }, h('span', { class: 'gb-bar', style: `--h:${Math.max(8, Math.round((s.add / max) * 100))}%`, dataset: { step: String(i + 1) } })),
      h('span', { class: 'gb-label' }, s.label),
      h('span', { class: 'gb-total' }, `누적 ${s.total}개`)))));
}

const DOMAIN_GROUPS = [
  ['dm-tax', '세무·등록'], ['dm-labor', '노무·근로환경'], ['dm-payroll', '급여·사회보험'], ['dm-safety', '산업안전'],
  ['dm-privacy', '개인정보·전자상거래'], ['dm-food', '위생·인허가'], ['dm-corporate', '법인·계약']
];
const GROUP_OF = { tax: 'dm-tax', registration: 'dm-tax', labor: 'dm-labor', welfare: 'dm-labor', payroll: 'dm-payroll', safety: 'dm-safety', privacy: 'dm-privacy', ecommerce: 'dm-privacy', food: 'dm-food', license: 'dm-food', corporate: 'dm-corporate', contract: 'dm-corporate', ip: 'dm-corporate', investment: 'dm-corporate' };
/** 단계 카드 칩 색 범례(실제로 나온 영역만) */
export function domainLegend(upcoming) {
  const used = new Set(upcoming.flatMap((s) => s.items.map((x) => GROUP_OF[x.rule.domain])));
  return h('ul', { class: 'dm-legend', 'aria-label': '영역 색 범례' }, DOMAIN_GROUPS.filter(([k]) => used.has(k)).map(([k, t]) => h('li', { class: `dm ${k}` }, t)));
}
