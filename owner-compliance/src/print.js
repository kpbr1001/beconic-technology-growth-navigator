// 인쇄 보고서 렌더러 — 화면과 같은 뷰모델로 A4 세로 보고서 DOM을 만든다(화면 카드 CSS와 분리).
import { h } from './dom.js';
import { TYPE_LABEL, PRIORITY_LABEL, DOMAINS } from './model.js';
import { donut, donutLegend, domainBars, legendRow, growthBars } from './charts.js';
import { CONTACT, PRODUCT, SCOPE, DISCLAIMER, disclaimerItems } from './site.js';
import { REDIAGNOSE_DAYS } from './history.js';

const td = (v, cls) => h('td', { class: cls || null }, v);
const th = (v, cls) => h('th', { scope: 'col', class: cls || null }, v);
/** PDF 상세 카드 최대 개수 — 넘는 항목은 제목만 적고 6장 로드맵(할 일·기한·기관)으로 안내(인쇄 쪽수 관리) */
export const DETAIL_MAX = 8;

function detailCard(x, n) {
  const r = x.rule;
  const row = (k, v) => (v ? h('tr', null, h('th', { scope: 'row' }, k), td(v)) : null);
  return h('div', { class: 'p-card' },
    h('p', { class: 'p-card-h' }, h('span', { class: 'p-n' }, `${n}`), h('b', null, `[${PRIORITY_LABEL[r.priority]}] ${r.title}`), h('span', { class: 'p-card-st' }, ` ${x.statusText} · ${x.domainLabel} · ${x.id}`)),
    h('p', { class: 'p-card-plain' }, r.plain),
    h('table', { class: 'p-kv p-card-t' }, h('tbody', null,
      x.outcome === 'review' ? row('확인이 필요한 이유', x.why.join(' ')) : row('적용 이유', x.reasons.join(' / ')),
      row('해야 할 일', h('ol', { class: 'p-todo' }, r.todo.map((t) => h('li', null, t)))),
      row('확인할 서류', r.evidence.join(', ')),
      row(r.deadline?.statutory ? '⚖ 법정 기한' : '기한', r.deadline?.text),
      row(r.retention?.statutory ? '⚖ 보존 기간' : '보존 기간', r.retention?.text),
      row('관할·공식 경로', h('span', null, r.agency, r.links.map((l) => [h('br'), h('small', { class: 'url' }, `${l.label} ${l.url}`)]))),
      row('근거', x.sources.map((src) => `${src.law} ${src.article}`).join(', ')))));
}

export function renderReport(model, extras = {}) {
  const cmp = extras.cmp; const sign = (n) => (n > 0 ? `+${n}` : `${n}`);
  const c = model.counts; const pre = model.mode === 'pre';
  const legal = model.items.filter((x) => x.legal && (x.outcome === 'applies' || x.outcome === 'review'));
  const guide = [...model.groups.urgent, ...model.groups.next, ...model.groups.check];
  const doc = h('div', { class: 'report', lang: 'ko' });

  // 1. Executive Summary
  doc.append(h('section', { class: 'p-sec p-exec' },
    extras.sample ? h('p', { class: 'p-sample' }, h('b', null, '샘플 보고서 '), '가상의 회사와 가상의 응답으로 만든 예시예요. 실제 회사·실제 진단 결과와 관계없어요. 내 회사 결과는 진단을 마치면 같은 형식으로 받을 수 있어요.') : null,
    h('header', { class: 'p-head' },
      h('img', { src: '/assets/growth-ventures-shield.png', alt: '', width: 34, height: 34 }),
      h('div', null, h('p', { class: 'p-kicker' }, `BECONIC ${PRODUCT.code} · ${PRODUCT.name} 보고서`),
        h('h1', null, model.meta.companyName ? `${model.meta.companyName} 필수의무 진단 결과` : '우리 회사 필수의무 진단 결과'),
        h('p', { class: 'p-meta' }, `진단일 ${model.meta.today} · 법령 기준일 ${model.meta.lawBaseDate} · 규칙 v${model.meta.rulesetVersion} · 앱 v${model.meta.appVersion}`))),
    h('p', { class: 'p-key' }, c.A ? (pre ? `개업 전 준비할 법정 항목 ${c.A}건 중 ${c.C}건 준비 완료.` : `적용 법정의무 ${c.A}건 중 ${c.C}건 이행 확인.`)
      + ` ${c.N ? `${pre ? '미준비' : '미이행'} ${c.N}건, ` : ''}${c.P ? `일부 ${c.P}건, ` : ''}모름·미응답 ${c.U}건, ${c.D ? `심화 미점검 ${c.D}건, ` : ''}적용 확인 필요 ${c.review}건.`
      : `적용이 확정된 법정의무가 없습니다. 적용 확인 필요 ${c.review}건을 먼저 확인하세요.`),
    c.D ? h('p', { class: 'p-small' }, `기본진단(긴급·우선 법정의무)만 답한 결과입니다. 나머지 법정의무 ${c.D}건은 심화 점검 전이라 "심화 미점검"으로 표시했습니다.`) : null,
    model.licenseGap ? h('p', { class: 'p-warn' }, model.limits.find((t) => t.startsWith('선택하신 업종'))) : null,
    model.outOfScope ? h('p', { class: 'p-warn' }, `${SCOPE.maxEmployees}명 초과 사업장 — ${SCOPE.maxEmployees}명 초과에만 적용되는 의무는 확인하지 않았습니다.`) : null,
    h('div', { class: 'p-grid2 compact-card' },
      h('div', null, h('h2', { class: 'p-h3' }, '기업 프로필(입력값)'),
        h('table', { class: 'p-table p-kv p-profile' }, h('tbody', null, model.profileSummary.map((p) => h('tr', null, h('th', { scope: 'row' }, p.label), td(p.value)))))),
      h('div', { class: 'chart' }, h('h2', { class: 'p-h3' }, pre ? '준비 상태(A 기준)' : '응답 상태(A 기준)'), h('div', { class: 'p-donut' }, donut(c, { mode: model.mode }), donutLegend(c, model.mode)),
        h('p', { class: 'p-small' }, c.A ? `${pre ? '준비 완료율' : '이행확인율'} ${model.rates.confirm}% (C÷A=${c.C}÷${c.A}) · 응답완료율 ${model.rates.response}% ((A−U−D)÷A)` : '분모 A=0 → 비율 N/A'))),
    h('table', { class: 'p-table p-kpi' },
      h('thead', null, h('tr', null, [pre ? '개업 전 법정 항목(A)' : '적용 법정의무(A)', pre ? '준비 완료(C)' : '했어요(C)', '일부(P)', pre ? '아직' : '안 했어요', '모름·미응답(U)', '심화 미점검(D)', '적용 확인 필요', '경영 권장', '앞으로 생길 의무'].map((t) => th(t, 'numeric')))),
      h('tbody', null, h('tr', null, [c.A, c.C, c.P, c.N, c.U, c.D, c.review, c.recommended, c.upcoming].map((v) => td(`${v}건`, 'numeric'))))),
    cmp ? h('p', { class: 'p-small p-cmp' }, h('b', null, `지난 진단(${cmp.prevDate}) 대비: `), `이행확인율 ${cmp.delta.confirm === null ? 'N/A' : `${sign(cmp.delta.confirm)}%p`} · 했어요 ${sign(cmp.delta.C)}건 · 안 했어요 ${sign(cmp.delta.N)}건 · 적용 의무 ${sign(cmp.delta.A)}건`, cmp.improved.length ? ` · 새로 이행 확인 ${cmp.improved.length}건` : '', cmp.worse.length ? ` · 나빠진 항목 ${cmp.worse.length}건: ${cmp.worse.slice(0, 6).join(', ')}${cmp.worse.length > 6 ? ' 외' : ''}` : '') : null,
    h('h2', { class: 'p-h3' }, '먼저 할 일'),
    model.highlights.length ? h('ol', { class: 'p-list' }, model.highlights.map((x) => h('li', null, h('b', null, `[${PRIORITY_LABEL[x.rule.priority]}] ${x.rule.title}`), ` — ${x.statusText}. ${x.rule.todo[0]}`, h('span', { class: 'p-ref' }, ` (${x.id})`))))
      : h('p', null, '긴급·우선 보완으로 분류된 항목이 없습니다.'),
    model.firstTasks.length ? h('p', { class: 'p-small' }, '기관·신청 경로와 기한은 다음 쪽 "먼저 할 일" 표에 정리했습니다.') : null,
    h('p', { class: 'p-disclaimer' }, h('b', null, '면책 안내 '), '본 보고서는 대표자가 입력한 정보에 기반한 참고용 진단이며 법률·세무·노무 자문이나 행정기관의 판단을 대신하지 않습니다. 법적 적합성이나 처분 면제를 보증하지 않으며, 결과 활용에 따른 책임은 이용자에게 있습니다. 규칙은 국가법령정보센터 법령 원문과 대조했습니다(전문은 부록).')));

  // 1-2. 먼저 할 일 + 공식 기관·신청 경로
  doc.append(h('section', { class: 'p-sec long-section' },
    h('h2', { class: 'p-h2' }, '먼저 할 일'),
    h('p', { class: 'p-small' }, '긴급·우선 순위에서 "안 했어요·일부만"이거나 적용 확인이 필요한 항목입니다. 법정 기한이 있으면 그 기한이 우선합니다.'),
    model.firstTasks.length ? h('table', { class: 'p-table p-first' },
      h('thead', null, h('tr', null, th('순위'), th('할 일'), th('상태'), th('법정 기한'), th('관할 기관'), th('공식 경로'))),
      h('tbody', null, model.firstTasks.map((x, i) => h('tr', null,
        td(`${i + 1}`, 'numeric'), td(h('span', null, h('b', null, `[${PRIORITY_LABEL[x.rule.priority]}] ${x.rule.title}`), h('br'), h('small', null, x.rule.todo[0]))),
        td(x.statusText), td(x.rule.deadline?.statutory ? x.rule.deadline.text : '—'), td(x.rule.agency),
        td(x.rule.links.length ? x.rule.links.map((l) => `${l.label} ${l.url}`).join(' / ') : '—', 'url')))))
      : h('p', null, '긴급·우선 보완으로 분류된 항목이 없습니다.'),
    h('h2', { class: 'p-h3' }, '공식 기관·신청 경로'),
    model.agencies.length ? h('table', { class: 'p-table p-agency' },
      h('thead', null, h('tr', null, th('기관·서비스'), th('주소'), th('관련 의무'))),
      h('tbody', null, model.agencies.map((a) => h('tr', { class: 'short-row' }, td(h('b', null, a.label)), td(a.url, 'url'), td(a.rules.join(', '))))))
      : h('p', null, '해당 항목이 없습니다.')));

  // 2. Scorecard
  doc.append(h('section', { class: 'p-sec' },
    h('h2', { class: 'p-h2' }, '2. 영역별 현황'),
    h('p', { class: 'p-small' }, `${DOMAINS.length}개 영역 중 이번 버전이 판정하는 영역과 범위 밖 영역을 함께 표시합니다. 권장 항목은 제외, 적용 확인 필요는 따로 셉니다.`),
    h('div', { class: 'chart' }, legendRow(), domainBars(model.byDomain)),
    h('div', { class: 'print-table-wrap' }, h('table', { class: 'p-table' },
      h('thead', null, h('tr', null, ['영역', '적용', '했어요', '일부', '안 했어요', '모름·미응답', '심화 미점검', '확인 필요'].map((t, i) => th(t, i ? 'numeric' : null)))),
      h('tbody', null, model.byDomain.map((d) => h('tr', { class: 'short-row' }, h('th', { scope: 'row' }, d.label),
        ...(d.covered ? [d.applies, d.done, d.partial, d.no, d.unknown, d.deep, d.review].map((v) => td(String(v), 'numeric')) : [h('td', { colspan: 7 }, '판정 범위 밖(이번 버전 미판정)')]))))))));

  // 3. 법정의무 체크리스트
  doc.append(h('section', { class: 'p-sec long-section' },
    h('h2', { class: 'p-h2' }, '3. 필수·조건부 법정의무 체크리스트'),
    legal.length ? h('div', { class: 'print-table-wrap' }, h('table', { class: 'p-table p-check' },
      h('thead', null, h('tr', null, th('규칙ID'), th('의무'), th('적용 이유·확인 사유'), th('상태'), th('근거'), th('다음 조치'))),
      h('tbody', null, legal.map((x) => h('tr', null,
        td(x.id, 'mono'), td(h('span', null, h('b', null, x.rule.title), h('br'), h('small', null, TYPE_LABEL[x.rule.obligationType]))),
        td(x.outcome === 'review' ? x.why.join(' ') : x.reasons.join(' / ')),
        td(x.statusText), td(x.sources.map((s) => `${s.law} ${s.article}`).join(', ')), td(x.rule.todo[0])))))) : h('p', null, '해당 항목이 없습니다.')));

  // 4. 의무별 상세 — 보완이 필요한 의무만(핵심 위주). 상세 카드는 우선순위 순 DETAIL_MAX개, 나머지는 요약 표.
  const detail = guide.slice(0, DETAIL_MAX); const rest = guide.slice(DETAIL_MAX);
  doc.append(h('section', { class: 'p-sec long-section' },
    h('h2', { class: 'p-h2' }, '4. 의무별 상세(보완이 필요한 의무)'),
    h('p', { class: 'p-small' }, `"안 했어요·일부만·모름"이거나 적용 확인이 필요한 법정의무 ${guide.length}건입니다.${rest.length ? ` 쪽수를 줄이려고 우선순위가 높은 ${detail.length}건만 상세로 싣고, 나머지 ${rest.length}건의 할 일·기한·기관은 6장 실행 로드맵에 정리했습니다.` : ''} 회사별 세부 작성·신고는 분야별 전문가 상담을 권장합니다.`),
    guide.length ? detail.map((x, i) => detailCard(x, i + 1)) : h('p', null, '보완이 필요한 항목이 없습니다.'),
    rest.length ? h('p', { class: 'p-small' }, h('b', null, `상세 생략 ${rest.length}건(6장 참조): `), rest.map((x) => x.rule.title).join(', ')) : null,
    model.groups.good.length ? h('p', { class: 'p-small p-good' }, h('b', null, `이행 확인 ${model.groups.good.length}건: `), model.groups.good.map((x) => x.rule.title).join(', ')) : null,
    model.groups.deep.length ? h('p', { class: 'p-small' }, h('b', null, `심화 미점검 ${model.groups.deep.length}건: `), model.groups.deep.map((x) => x.rule.title).join(', '), ' — 결과 화면의 "심화 점검"에서 답하면 이 보고서에 반영됩니다.') : null));

  // 5. 경영 권장 + 앞으로 생길 의무
  doc.append(h('section', { class: 'p-sec p-flow' },
    h('h2', { class: 'p-h2' }, '5. 경영 권장 과제(법정 분모 제외)'),
    model.groups.recommended.length ? h('table', { class: 'p-table' },
      h('thead', null, h('tr', null, th('ID'), th('과제'), th('권장 이유'), th('응답'), th('검토'))),
      h('tbody', null, model.groups.recommended.map((x) => h('tr', { class: 'short-row' }, td(x.id, 'mono'), td(x.rule.title), td(x.rule.basis), td(x.statusText), td(x.rule.expert)))))
      : h('p', null, '해당 항목이 없습니다.'),
    model.upcoming.length ? [h('h2', { class: 'p-h3' }, '회사가 커지면 생기는 의무(현재 집계 제외)'),
      h('div', { class: 'chart' }, growthBars(model)),
      h('table', { class: 'p-table' }, h('thead', null, h('tr', null, th('시점'), th('새로 생기는 의무'))),
        h('tbody', null, model.upcoming.map((s) => h('tr', { class: 'short-row' }, td(s.label), td(s.items.map((x) => x.rule.title).join(', '))))))] : null,
    extras.next?.length ? h('div', { class: 'p-keep' }, h('h2', { class: 'p-h3' }, '이어서 하면 좋은 진단(BECONIC 31)'),
      h('table', { class: 'p-table p-next' }, h('thead', null, h('tr', null, th('진단'), th('추천 이유'), th('주소'))),
        h('tbody', null, extras.next.map((n) => h('tr', { class: 'short-row' }, td(h('b', null, n.name)), td(n.why), td(n.url, 'url'))))),
      extras.rediagnose ? h('p', { class: 'p-small' }, h('b', null, `재진단 권장일 ${extras.rediagnose}`), ` — ${REDIAGNOSE_DAYS}일 뒤 같은 조건으로 다시 진단해 변화를 확인하세요(권장 주기이며 법정 주기가 아닙니다). 직원 수·업종·판매 방식이 바뀌면 바로 다시 진단하세요.`) : null) : null));

  // 6. 실행 로드맵(상세)
  doc.append(h('section', { class: 'p-sec p-flow long-section' },
    h('h2', { class: 'p-h2' }, '6. 실행 로드맵(상세)'),
    h('p', { class: 'p-small' }, '먼저·다음·그다음은 우선순위에 따른 실행 순서이며 날짜 약속이 아닙니다. ⚖ 표시는 법에 정해진 기한이며 순서보다 우선합니다.'),
    model.roadmap.map((col) => h('div', { class: 'p-road' },
      h('h3', { class: 'p-h3' }, `${col.label} · ${col.items.length}건`, h('small', null, ` — ${col.note}`)),
      col.extra ? h('p', { class: 'p-small' }, `+ ${col.extra} — 결과 화면의 "심화 점검 이어서 하기"에서 답하면 반영됩니다.`) : null,
      col.items.length ? h('table', { class: 'p-table p-road-t' },
        h('thead', null, h('tr', null, th('과제'), th('현재 상태'), th('이번에 할 일'), th('완료 조건'), th('기한'), th('관할 기관'))),
        h('tbody', null, col.items.map((x) => h('tr', { class: 'short-row' },
          td(h('span', null, h('b', null, `[${PRIORITY_LABEL[x.rule.priority]}] ${x.rule.title}`), h('br'), h('small', null, x.id))),
          td(x.statusText), td(x.rule.todo.slice(0, 2).join(' → ')), td(x.rule.evidence[0] || '—'),
          td(x.rule.deadline?.statutory ? `⚖ ${x.rule.deadline.text}` : '—'), td(x.rule.agency)))))
        : h('p', { class: 'p-small' }, '해당 없음')))));

  // 7. Appendix
  doc.append(h('section', { class: 'p-sec long-section' },
    h('h2', { class: 'p-h2' }, '7. 부록 — 법령 근거·기준일·한계'),
    h('div', { class: 'print-table-wrap' }, h('table', { class: 'p-table p-src' },
      h('thead', null, h('tr', null, th('법령'), th('조문'), th('시행일'), th('원문 확인일'), th('관련 규칙'), th('출처'))),
      h('tbody', null, model.sources.map((s) => h('tr', null, td(s.law), td(s.article), td(s.effectiveFrom || '확인 필요', 'numeric'), td(s.retrievedAt || '-', 'numeric'), td(s.ruleIds.join(', '), 'mono ids'), td(s.url || '-', 'url')))))),
    h('div', { class: 'p-tail' },
    h('h3', { class: 'p-h3' }, '판단의 한계'),
    h('ul', { class: 'p-list' }, model.limits.map((t) => h('li', null, t))),
    h('div', { class: 'p-disclaim' }, h('h3', { class: 'p-h3' }, DISCLAIMER.title), h('ol', { class: 'p-list' }, disclaimerItems(model.meta.lawBaseDate).map((t) => h('li', null, t)))),
    h('h3', { class: 'p-h3' }, '개인정보 처리 안내'),
    h('p', { class: 'p-small' }, '입력값은 이용자의 브라우저 안에서만 계산되며 서버로 전송되지 않습니다. 이 보고서에는 회사명(선택 입력) 외 개인 식별 정보가 포함되지 않습니다. 결과 기록(재진단 비교)은 대표님이 켠 경우에만 이 브라우저에 진단일·집계·의무별 상태만 남깁니다.'),
    h('p', { class: 'p-small' }, `${CONTACT.company} · ${CONTACT.address} · ${CONTACT.tel} · ${CONTACT.email} · ${CONTACT.site} · ${CONTACT.registration}`))));
  return doc;
}
