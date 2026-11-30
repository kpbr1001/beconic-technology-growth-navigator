// 인라인 SVG 차트 — 같은 뷰모델에서 그리고, 모든 차트에 텍스트 대체(표·요약)를 함께 둔다.
import { h } from './dom.js';

export const SERIES = [
  { key: 'done', label: '했어요', cls: 's-done' },
  { key: 'partial', label: '일부만', cls: 's-partial' },
  { key: 'no', label: '안 했어요', cls: 's-no' },
  { key: 'unknown', label: '모름·미응답', cls: 's-unknown' }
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

/** 도넛 — 적용 확정 법정의무 A 중 자가응답 상태 분포. A=0이면 N/A */
export function donut(counts, { mode } = {}) {
  const id = `ch${(uid += 1)}`;
  const A = counts.A;
  const vals = { done: counts.C, partial: counts.P, no: counts.N, unknown: counts.U };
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
  const vals = { done: counts.C, partial: counts.P, no: counts.N, unknown: counts.U };
  const labels = mode === 'pre' ? { done: '준비 완료', partial: '일부 준비', no: '아직', unknown: '모름·미응답' } : null;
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
    h('desc', { id: `${id}-d` }, rows.length ? rows.map((d) => `${d.label}: 적용 ${d.applies}건(했어요 ${d.done}, 일부 ${d.partial}, 안 했어요 ${d.no}, 모름·미응답 ${d.unknown}), 확인 필요 ${d.review}건`).join('. ') : '적용되거나 확인이 필요한 영역이 없어요.'),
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
    h('thead', null, h('tr', null, ['영역', '적용', '했어요', '일부', '안 했어요', '모름·미응답', '확인 필요'].map((t, i) => h('th', { scope: 'col', class: i ? 'num' : null }, t)))),
    h('tbody', null, byDomain.map((d) => h('tr', { class: d.covered ? null : 'is-out' },
      h('th', { scope: 'row' }, d.label, d.covered ? null : h('small', { class: 'out-note' }, ' 판정 범위 밖')),
      ...(d.covered ? [d.applies, d.done, d.partial, d.no, d.unknown, d.review].map((v) => h('td', { class: 'num' }, String(v))) : [h('td', { class: 'num', colspan: 6 }, '이번 버전에서 판정하지 않아요')])))));
}

export function legendRow() {
  return h('ul', { class: 'legend-row', 'aria-label': '차트 범례' },
    [...SERIES, { key: 'review', label: '적용 확인 필요', cls: 's-review' }].map((s) => h('li', null, h('span', { class: `swatch ${s.cls}`, 'aria-hidden': 'true' }), s.label)));
}
