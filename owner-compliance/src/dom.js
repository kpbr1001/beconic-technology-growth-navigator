// 안전한 DOM 생성 도우미 — 문자열은 항상 textContent로 넣는다(innerHTML 미사용 → XSS 방지).
const SVG_NS = 'http://www.w3.org/2000/svg';
const SVG_TAGS = new Set(['svg', 'g', 'path', 'circle', 'rect', 'line', 'text', 'title', 'desc', 'defs', 'pattern', 'polyline', 'tspan']);

export function h(tag, attrs, ...children) {
  const isSvg = SVG_TAGS.has(tag);
  const el = isSvg ? document.createElementNS(SVG_NS, tag) : document.createElement(tag);
  if (attrs) {
    for (const [k, v] of Object.entries(attrs)) {
      if (v === undefined || v === null || v === false) continue;
      if (k === 'class') el.setAttribute('class', v);
      else if (k === 'dataset') Object.entries(v).forEach(([dk, dv]) => { el.dataset[dk] = dv; });
      else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
      else if (k === 'text') el.textContent = v;
      else if (k === 'style') el.style.cssText = v; // CSSOM — CSP style-src 'unsafe-inline' 불필요
      else if (v === true) el.setAttribute(k, '');
      else el.setAttribute(k, String(v));
    }
  }
  append(el, children);
  return el;
}

export function append(el, children) {
  for (const c of children.flat(Infinity)) {
    if (c === null || c === undefined || c === false) continue;
    el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return el;
}

export const clear = (el) => { while (el.firstChild) el.removeChild(el.firstChild); return el; };

/** 상태 아이콘(색상 외 모양으로도 구분) */
export function statusIcon(kind) {
  const paths = {
    done: [h('circle', { cx: 12, cy: 12, r: 10, fill: 'none', stroke: 'currentColor', 'stroke-width': 2 }), h('path', { d: 'M7 12.5l3.2 3.2L17 9', fill: 'none', stroke: 'currentColor', 'stroke-width': 2.2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' })],
    partial: [h('circle', { cx: 12, cy: 12, r: 10, fill: 'none', stroke: 'currentColor', 'stroke-width': 2 }), h('path', { d: 'M12 2a10 10 0 0 1 0 20z', fill: 'currentColor' })],
    no: [h('circle', { cx: 12, cy: 12, r: 10, fill: 'none', stroke: 'currentColor', 'stroke-width': 2 }), h('path', { d: 'M8.5 8.5l7 7M15.5 8.5l-7 7', stroke: 'currentColor', 'stroke-width': 2.2, 'stroke-linecap': 'round' })],
    unknown: [h('circle', { cx: 12, cy: 12, r: 10, fill: 'none', stroke: 'currentColor', 'stroke-width': 2, 'stroke-dasharray': '3 2.5' }), h('path', { d: 'M9.6 9.3a2.5 2.5 0 1 1 3.4 2.3c-.7.3-1 .8-1 1.5v.4', fill: 'none', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round' }), h('circle', { cx: 12, cy: 16.6, r: 1.2, fill: 'currentColor' })],
    review: [h('path', { d: 'M12 2.5l9.5 17H2.5z', fill: 'none', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linejoin': 'round' }), h('path', { d: 'M12 9v5', stroke: 'currentColor', 'stroke-width': 2.2, 'stroke-linecap': 'round' }), h('circle', { cx: 12, cy: 16.8, r: 1.2, fill: 'currentColor' })],
    deep: [h('circle', { cx: 12, cy: 12, r: 10, fill: 'none', stroke: 'currentColor', 'stroke-width': 2 }), h('path', { d: 'M8 10.5l4 3.5 4-3.5M8 6.5l4 3.5 4-3.5', fill: 'none', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' })],
    na: [h('circle', { cx: 12, cy: 12, r: 10, fill: 'none', stroke: 'currentColor', 'stroke-width': 2 }), h('path', { d: 'M7.5 12h9', stroke: 'currentColor', 'stroke-width': 2.2, 'stroke-linecap': 'round' })]
  };
  return h('svg', { class: 'st-ico', viewBox: '0 0 24 24', 'aria-hidden': 'true', focusable: 'false' }, paths[kind] || paths.unknown);
}

export const statusKind = (item) => (item.outcome === 'review' ? 'review' : item.deepPending ? 'deep' : item.outcome === 'not_applicable' ? 'na' : (item.status || 'unknown'));
