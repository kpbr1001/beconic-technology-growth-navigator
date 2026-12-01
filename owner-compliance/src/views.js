// 화면 렌더링 — 모든 텍스트는 textContent(dom.js). 수치는 뷰모델에서만 가져온다.
import { h, statusIcon, statusKind } from './dom.js';
import { evaluate, fieldsOf, T } from './engine.js';
import { DOMAINS, TYPE_LABEL, ACTION_LABEL, PRIORITY_LABEL, statusLabel, complianceQueue, missingQuestions, questionFor } from './model.js';
import { donut, donutLegend, domainBars, domainTable, legendRow, growthBars, domainLegend } from './charts.js';
import { CONTACT, SCOPE, DISCLAIMER, disclaimerItems, SAMPLE_PDF } from './site.js';
import { COMPARE, TOOLS, LINKS_CHECKED, matchUrl } from './beconic31.js';
import { REDIAGNOSE_DAYS, HISTORY_MAX } from './history.js';

const STEP_NAMES = ['회사 정보', '함께 일하는 사람', '영업·정보 관리', '이행 점검', '결과'];

export function stepper(active) {
  return h('nav', { class: 'stepper', 'aria-label': '진단 단계' },
    h('p', { class: 'stepper-count', 'aria-hidden': 'true' }, h('b', null, `${active}`), ` / ${STEP_NAMES.length}단계 · ${STEP_NAMES[active - 1]}`),
    h('ol', null, STEP_NAMES.map((n, i) => h('li', { class: i + 1 < active ? 'is-done' : i + 1 === active ? 'is-active' : null, 'aria-current': i + 1 === active ? 'step' : null },
      h('span', { class: 'stepper-n', 'aria-hidden': 'true' }, String(i + 1)), h('span', { class: 'stepper-t' }, n),
      i + 1 < active ? h('span', { class: 'sr-only' }, ' (완료)') : null))));
}

// ── 메인 ─────────────────────────────────────────────
const ICONS = {
  check: 'M9 11l2 2 4-4M5 4h14v16H5z',
  chart: 'M5 19V11M10 19V6M15 19v-9M20 19V4',
  doc: 'M7 3h7l4 4v14H7zM14 3v4h4M10 12h5M10 16h5',
  bank: 'M3 9l9-5 9 5M5 10v8M9 10v8M15 10v8M19 10v8M3 20h18',
  cal: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4M9 15l2 2 4-4'
};
export const shortUrl = (u) => u.replace(/^https?:\/\//, '').replace(/\/$/, '');
const icon = (k) => h('svg', { class: 'ico', viewBox: '0 0 24 24', 'aria-hidden': 'true', focusable: 'false' }, h('path', { d: ICONS[k], fill: 'none', stroke: 'currentColor', 'stroke-width': 1.8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));

/** 홈 예시 카드의 '먼저 할 일' — 규칙 데이터에서 긴급(P0)·공통/조건부 법정의무 중 앞의 3개(제목 하드코딩 금지) */
export function sampleTasks(rules, n = 3) {
  const generic = (r) => ![...fieldsOf(r.appliesWhen)].some((f) => ['industry', 'foodType', 'online'].includes(f)); // 업종 무관 의무만
  return rules.filter((r) => r.priority === 'P0' && r.obligationType !== 'RECOMMENDED' && r.severity === 'high' && generic(r))
    .sort((a, b) => (a.obligationType === 'LEGAL_COMMON' ? -1 : 0) - (b.obligationType === 'LEGAL_COMMON' ? -1 : 0) || a.id.localeCompare(b.id))
    .slice(0, n).map((r) => r.title.replace(/\(.*\)$/, ''));
}

export function homeView(state) {
  const legal = state.data.rules.filter((r) => r.obligationType !== 'RECOMMENDED');
  const areas = DOMAINS.filter((d) => legal.some((r) => r.domain === d.id)).length;
  return h('div', { class: 'home' },
    h('section', { class: 'hero wrap' },
      h('div', { class: 'hero-text' },
        h('p', { class: 'eyebrow' }, 'BECONIC L4 · 대표님 필수의무 체크'),
        h('h1', { class: 'h1', id: 'page-title', tabindex: '-1' }, '우리 회사에 적용되는 법적 의무를 확인하세요.'),
        h('p', { class: 'lead' }, '사업 형태와 운영 상황에 맞춰 필요한 서류와 이행 과제를 안내합니다.'),
        h('div', { class: 'cta-row' },
          h('a', { class: 'btn btn-primary btn-lg', href: '/step/1', 'data-act': 'start' }, `${SCOPE.estMinutes}분 기본진단 시작`),
          h('a', { class: 'btn btn-ghost btn-lg', href: SAMPLE_PDF, target: '_blank', rel: 'noopener' }, 'PDF 샘플 보기')),
        h('a', { class: 'hero-link', href: '/method' }, '진단 방법·판정 기준 보기'),
        h('ul', { class: 'meta-line' },
          h('li', null, `예상 소요 ${SCOPE.estMinutes}분`), h('li', null, `${areas}개 영역 · 법정의무 ${legal.length}개 점검`),
          h('li', null, '조문 근거·공식 기관 안내'), h('li', null, `법령 기준일 ${state.data.excerpts.generatedAt}`), h('li', null, `상시근로자 ${SCOPE.maxEmployees}명 이하`))),
      h('aside', { class: 'hero-card', 'aria-label': '진단 결과 화면 예시' },
        h('p', { class: 'hc-title' }, icon('check'), '결과는 이렇게 받아요', h('small', null, ' 예시')),
        h('ul', { class: 'hc-status' }, [['done', '했어요'], ['partial', '일부만'], ['no', '안 했어요'], ['unknown', '잘 몰라요'], ['review', '적용 확인 필요']]
          .map(([k, t]) => h('li', { class: `st-${k}` }, statusIcon(k), t))),
        h('p', { class: 'hc-sub' }, '먼저 할 일'),
        h('ol', { class: 'hc-list' }, sampleTasks(state.data.rules).map((t) => h('li', null, t))),
        h('p', { class: 'hc-sub' }, '실행 로드맵'),
        h('ol', { class: 'hc-road' }, ['먼저', '다음', '그다음', '틈틈이'].map((t) => h('li', null, t))),
        h('a', { class: 'hc-sample', href: SAMPLE_PDF, target: '_blank', rel: 'noopener' }, icon('doc'), '가상 회사로 만든 PDF 보고서 샘플 보기'))),
    h('section', { class: 'wrap section' },
      h('h2', { class: 'h2' }, '진단으로 받는 것'),
      h('ul', { class: 'features' }, [
        ['check', '필수의무 점검', '업종·인원·판매 방식에 해당하는 법정의무만 골라요'],
        ['chart', '준비 상태 진단', '했어요·일부·안 했어요·모름과 확인 필요를 나눠 보여 줘요'],
        ['doc', '확인 서류·기한', '준비할 서류와 법에 정해진 기한을 조문과 함께 알려 줘요'],
        ['bank', '공식 기관 안내', '홈택스·4대보험·정부24 등 신청 경로를 바로 연결해요'],
        ['cal', '실행 계획', '먼저·다음·그다음 순서로 할 일을 정리해요']
      ].map(([k, t, d]) => h('li', null, h('span', { class: 'f-ico' }, icon(k)), h('b', null, t), h('p', null, d))))),
    compareSection(),
    h('section', { class: 'wrap section' },
      h('h2', { class: 'h2' }, '이럴 때 진단해 보세요'),
      h('ul', { class: 'moments' }, [
        ['개업을 앞두고 있어요', '사업자등록·영업신고·위생교육처럼 문 열기 전에 끝낼 일'],
        ['첫 직원을 뽑아요', '근로계약서·임금명세서·4대보험처럼 1명부터 생기는 의무'],
        ['직원이 늘어나요', '5·10·30·50·100명을 넘을 때 생기는 연차·취업규칙·노사협의회·장애인 고용 의무'],
        ['온라인 판매를 시작해요', '통신판매업 신고·판매자 표시·청약철회·개인정보 처리방침']
      ].map(([t, d]) => h('li', null, h('a', { href: '/step/1' }, h('b', null, t), h('span', null, d)))))),
    h('section', { class: 'wrap section' },
      h('h2', { class: 'h2' }, '이렇게 진행돼요'),
      h('ol', { class: 'flow' },
        [['회사 정보', '단계·업종·직원 수·판매 방식을 버튼으로 골라요'], ['적용 의무 찾기', `법령 원문과 대조한 ${legal.length}개 법정의무 중 해당 항목을 골라요`],
          ['이행 점검', '의무마다 했어요 / 일부만 / 안 했어요 / 잘 몰라요 중 하나를 골라요'], ['결과·보고서', '먼저 할 일·근거 조문·공식 기관을 PDF 보고서로 받아요']]
          .map(([t, d], i) => h('li', null, h('span', { class: 'flow-n', 'aria-hidden': 'true' }, String(i + 1)), h('div', null, h('b', null, t), h('p', null, d)))))),
    h('section', { class: 'wrap section' },
      h('h2', { class: 'h2' }, '살펴보는 영역'),
      h('p', { class: 'muted' }, '표시된 영역의 법정의무를 판정해요. "범위 밖" 영역은 결과에도 따로 알려 드려요.'),
      h('ul', { class: 'domain-chips' }, DOMAINS.map((d) => {
        const n = legal.filter((r) => r.domain === d.id).length;
        const rec = state.data.rules.some((r) => r.domain === d.id && r.obligationType === 'RECOMMENDED');
        return h('li', { class: n ? 'is-on' : rec ? 'is-rec' : 'is-off' }, d.label, h('small', null, n ? ` 법정 ${n}` : rec ? ' 권장만' : ' 범위 밖'));
      }))),
    h('section', { class: 'wrap section' },
      h('div', { class: 'notice' },
        h('h2', { class: 'h3' }, '진단 결과를 볼 때 알아 두세요'),
        h('ul', null,
          h('li', null, '대표님 자가응답을 바탕으로 한 참고용 진단이에요. 법률 자문이 아니고, 결과가 좋아도 법적 문제가 없다는 보증은 아니에요.'),
          h('li', null, '규칙은 국가법령정보센터 현행 원문과 조문 단위로 대조했어요. 결과의 각 항목에서 근거 조문을 바로 볼 수 있어요.'),
          h('li', null, '모르는 질문은 "잘 모르겠어요"를 고르세요. 감점이 아니라 "확인 필요"로 따로 모아 보여 드려요.')))));
}

export function methodView(state) {
  return h('div', { class: 'wrap narrow section' },
    h('h1', { class: 'h1', id: 'page-title', tabindex: '-1' }, '진단 방법'),
    h('h2', { class: 'h2' }, '1. 적용 여부는 이렇게 판정해요'),
    h('ul', { class: 'plain-list' },
      h('li', null, h('b', null, '적용'), ' — 입력하신 조건이 법령의 적용 조건에 맞아요.'),
      h('li', null, h('b', null, '적용 확인 필요'), ' — 답이 없거나 "모름"이거나, 예외 기준을 이 앱에서 아직 대조하지 않았어요. 해당 없음으로 처리하지 않아요.'),
      h('li', null, h('b', null, '해당 없음'), ' — 입력 조건에서는 적용 대상이 아니에요(예: 4명 이하 사업장의 연차휴가).')),
    h('h2', { class: 'h2' }, '2. 숫자는 이렇게 계산해요'),
    h('table', { class: 'data-table' },
      h('caption', null, '지표 산식(권장 항목·적용 확인 필요 항목은 분모에서 빼요)'),
      h('thead', null, h('tr', null, h('th', { scope: 'col' }, '지표'), h('th', { scope: 'col' }, '산식'))),
      h('tbody', null,
        h('tr', null, h('th', { scope: 'row' }, 'A'), h('td', null, '적용이 확정된 법정의무 수')),
        h('tr', null, h('th', { scope: 'row' }, '이행확인율'), h('td', null, '"했어요" 수 ÷ A')),
        h('tr', null, h('th', { scope: 'row' }, '일부 이행률'), h('td', null, '"일부만" 수 ÷ A')),
        h('tr', null, h('th', { scope: 'row' }, '응답완료율'), h('td', null, '(A − 모름·미응답) ÷ A')),
        h('tr', null, h('th', { scope: 'row' }, 'A가 0일 때'), h('td', null, 'N/A(계산하지 않아요)')))),
    h('p', { class: 'muted' }, '100%여도 법적 적합성을 보증하지 않아요. 과태료 금액이나 위반 확률로 점수를 매기지 않아요.'),
    h('h2', { class: 'h2' }, '3. 우선순위'),
    h('ul', { class: 'plain-list' },
      ['P0 긴급 — 영업 개시·임금·사회보험·근로계약처럼 바로 문제가 되는 항목', 'P1 우선 — 법정 기한이 있거나 위험이 큰 항목', 'P2 보완 — 그 밖의 법정 의무', 'P3 개선 — 게시·보존 같은 관리 항목과 경영 권장']
        .map((t) => h('li', null, t))),
    h('p', { class: 'muted' }, '먼저·다음·그다음은 우선순위에 따른 실행 순서예요(날짜 약속이 아니에요). 법에 정해진 기한이 있으면 항목에 "법정 기한"으로 따로 적어요.'),
    h('h2', { class: 'h2' }, '4. 근거와 기준일'),
    h('p', null, `${state.data.excerpts.generatedAt} 기준 국가법령정보센터 현행 법령 ${Object.keys(state.data.excerpts.laws).length}개, 조문 ${Object.keys(state.data.excerpts.excerpts).length}개의 원문을 저장해 대조했어요. 각 항목의 "근거 보기"에서 조문 원문과 시행일·확인일을 볼 수 있어요.`),
    h('h2', { class: 'h2' }, '5. 답변 저장'),
    h('p', null, '진단 계산은 이 화면 안에서 바로 이뤄져요. "이 기기에 답변 임시저장"을 켜면 이 브라우저에 답변을 남겨 두었다가 이어서 진단할 수 있고, 30일 뒤 자동으로 지워져요. 결과 화면에서 "진단 결과 기록 남기기"를 켜면 다음 진단 때 비교할 수 있도록 진단일·집계·의무별 상태만(회사명·답변 원문 제외) 이 브라우저에 최근 6회·1년까지 남기고, 끄면 바로 지워요.'),
    disclaimerBox(state.data.excerpts.generatedAt),
    h('div', { class: 'cta-row' }, h('a', { class: 'btn btn-primary', href: '/step/1' }, '기본진단 시작')));
}

function disclaimerBox(date) {
  return h('div', { class: 'disclaimer', id: 'disclaimer', role: 'note', 'aria-labelledby': 'disclaimer-title' },
    h('h2', { class: 'h3', id: 'disclaimer-title' }, DISCLAIMER.title),
    h('ol', null, disclaimerItems(date).map((t) => h('li', null, t))));
}

// ── 질문(1~3단계, 추가 확인) ─────────────────────────────
function optionGroup(q, state) {
  const name = `q-${q.id}`;
  if (q.type === 'multi') {
    const fv = Object.values(q.fields).map((f) => state.profile[f]);
    const picked = (v) => (v === 'unknown' ? fv[0] === 'unknown' : q.fields[v] ? state.profile[q.fields[v]] === 'yes' : fv.length > 0 && fv.every((x) => x === 'no')); // '해당 없음' = 모두 아니요
    return h('fieldset', { class: 'q', id: `fs-${q.id}` },
      h('legend', { class: 'q-label' }, q.label),
      q.help ? h('p', { class: 'q-help', id: `${name}-help` }, q.help) : null,
      h('div', { class: 'chips' }, q.options.map((o) => h('label', { class: 'chip' },
        h('input', { type: 'checkbox', name, value: o.value, checked: picked(o.value), dataset: { q: q.id, multi: '1' }, 'aria-describedby': q.help ? `${name}-help` : null }),
        h('span', { class: 'chip-body' }, h('span', { class: 'chip-t' }, o.label), o.hint ? h('small', null, o.hint) : null)))));
  }
  return h('fieldset', { class: 'q', id: `fs-${q.id}` },
    h('legend', { class: 'q-label' }, q.label),
    q.help ? h('p', { class: 'q-help', id: `${name}-help` }, q.help) : null,
    h('div', { class: 'chips' }, q.options.map((o) => h('label', { class: 'chip' },
      h('input', { type: 'radio', name, value: o.value, checked: state.profile[q.id] === o.value, dataset: { q: q.id }, 'aria-describedby': q.help ? `${name}-help` : null }),
      h('span', { class: 'chip-body' }, h('span', { class: 'chip-t' }, o.label), o.hint ? h('small', null, o.hint) : null)))));
}

export const visibleQuestions = (state, step) => state.data.questions.filter((q) => q.step === step && (!q.showWhen || evaluate(q.showWhen, state.profile) === T));

export function isAnswered(q, profile) {
  if (q.type === 'multi') return Object.values(q.fields).some((f) => profile[f] !== undefined);
  return profile[q.id] !== undefined;
}

function saveToggle(state) {
  return h('label', { class: 'save-toggle' },
    h('input', { type: 'checkbox', id: 'save-local', checked: state.save, dataset: { act: 'toggle-save' } }),
    h('span', null, '이 기기에 답변 임시저장', h('small', null, ' (이 브라우저에만, 30일 뒤 자동 삭제)')));
}

export function stepView(state, step) {
  const meta = state.data.steps.find((s) => s.id === step);
  const qs = visibleQuestions(state, step);
  const unanswered = qs.filter((q) => !isAnswered(q, state.profile)).length;
  return h('div', { class: 'wrap narrow section' },
    stepper(step),
    h('h1', { class: 'h2', id: 'page-title', tabindex: '-1' }, `${step}. ${meta.title}`),
    h('p', { class: 'muted' }, meta.lead),
    step === 1 ? h('div', { class: 'q' },
      h('label', { class: 'q-label', for: 'company-name' }, '회사 이름(선택)'),
      h('p', { class: 'q-help', id: 'company-help' }, '보고서 표지에만 써요. 비워 두어도 돼요.'),
      h('input', { class: 'input', id: 'company-name', type: 'text', maxlength: 40, autocomplete: 'organization', value: state.profile.companyName || '', 'aria-describedby': 'company-help', dataset: { act: 'company' } })) : null,
    h('form', { class: 'q-form', dataset: { form: `step-${step}` }, novalidate: true }, qs.map((q) => optionGroup(q, state))),
    h('p', { class: `unanswered${unanswered ? '' : ' is-hidden'}`, id: 'unanswered', 'aria-live': 'polite' }, unanswered ? `답하지 않은 질문 ${unanswered}개 — 그대로 넘어가면 관련 의무는 "적용 확인 필요"로 표시돼요.` : ''),
    qCount(state),
    saveToggle(state),
    h('div', { class: 'nav-row' },
      step > 1 ? h('a', { class: 'btn btn-ghost', href: `/step/${step - 1}` }, '이전') : h('a', { class: 'btn btn-ghost', href: '/' }, '처음으로'),
      h('a', { class: 'btn btn-primary', href: step < 3 ? `/step/${step + 1}` : '/check', 'data-act': 'next' }, '다음')));
}

export function checkView(state) { return queueView(state, 'basic'); }
export function deepView(state) { return queueView(state, 'deep'); }

/** 이행 점검 — basic: 법정 긴급·우선(기본진단), deep: 나머지 법정·경영 권장(심화 점검, 선택) */
function queueView(state, tier) {
  const queue = complianceQueue(state.data.rules, state.profile, tier);
  const deepN = tier === 'basic' ? complianceQueue(state.data.rules, state.profile, 'deep').length : 0;
  const pre = state.profile.stage === 'pre';
  const answered = queue.filter((r) => state.answers[r.id]).length;
  const byDomain = DOMAINS.map((d) => ({ d, list: queue.filter((r) => r.domain === d.id) })).filter((x) => x.list.length);
  const nextHref = missingQuestions(state.data.rules, state.profile, state.data.questions).length ? '/extra' : '/result';
  const basic = tier === 'basic';
  return h('div', { class: 'wrap narrow section' },
    stepper(4),
    h('h1', { class: 'h2', id: 'page-title', tabindex: '-1' }, basic ? (pre ? '4. 개업 전 준비 점검(기본)' : '4. 이행 점검(기본)') : '심화 점검(선택)'),
    h('p', { class: 'muted' }, queue.length
      ? (basic
        ? `먼저 놓치면 안 되는 법정의무 ${queue.length}개만 물어볼게요. 답을 고르면 다음 문항으로 넘어가요. 잘 모르면 "잘 몰라요"를 고르면 돼요.`
        : `나머지 법정의무와 경영 권장 ${queue.length}개예요. 답을 고르면 다음 문항으로 넘어가요. 중간에 결과로 가도 돼요.`)
      : (basic ? '지금 입력하신 조건에서 기본진단으로 물어볼 항목이 없어요.' : '심화 점검으로 물어볼 항목이 없어요.')),
    basic && deepN ? h('p', { class: 'notice tier-note' }, `나머지 ${deepN}개(법정 일반·경영 권장)는 결과 화면에서 "심화 점검"으로 이어서 할 수 있어요.`) : null,
    h('div', { class: 'progress-sticky', role: 'status', 'aria-live': 'polite' },
      h('span', { id: 'check-count' }, `응답 ${answered} / ${queue.length}`),
      h('span', { class: 'bar', 'aria-hidden': 'true' }, h('span', { class: 'bar-fill', style: `width:${queue.length ? Math.round((answered / queue.length) * 100) : 0}%` }))),
    byDomain.map(({ d, list }) => h('section', { class: 'check-group', 'aria-labelledby': `cg-${d.id}` },
      h('h2', { class: 'h3', id: `cg-${d.id}` }, d.label, h('small', null, ` ${list.length}개`)),
      list.map((r) => answerCard(r, state, pre)))),
    saveToggle(state),
    h('div', { class: 'nav-row' },
      h('a', { class: 'btn btn-ghost', href: basic ? '/step/3' : '/result' }, basic ? '이전' : '결과로 돌아가기'),
      h('a', { class: 'btn btn-primary', href: basic ? nextHref : '/result', 'data-act': 'to-result' }, basic ? '결과 보기' : '결과 업데이트')));
}

function answerCard(r, state, pre) {
  const name = `a-${r.id}`;
  const q = questionFor(r, state.profile);
  return h('fieldset', { class: `answer-card${state.answers[r.id] ? ' is-answered' : ''}`, id: `card-${r.id}` },
    h('legend', { class: 'sr-only' }, `${r.title}: ${q.text}`),
    h('div', { class: 'answer-head' },
      h('span', { class: `badge ${r.obligationType === 'RECOMMENDED' ? 'b-rec' : 'b-legal'}` }, TYPE_LABEL[r.obligationType]),
      h('b', { class: 'answer-title', 'aria-hidden': 'true' }, r.title)),
    h('p', { class: 'answer-q', 'aria-hidden': 'true' }, q.text),
    q.help ? h('p', { class: 'q-help' }, q.help) : null,
    h('details', { class: 'why' }, h('summary', null, '이게 뭔가요?'), h('p', null, r.plain), h('p', { class: 'muted' }, r.why)),
    h('div', { class: 'chips chips-4' }, ['done', 'partial', 'no', 'unknown'].map((s) => h('label', { class: `chip chip-${s}` },
      h('input', { type: 'radio', name, value: s, checked: state.answers[r.id] === s, dataset: { rule: r.id } }),
      h('span', { class: 'chip-body' }, statusIcon(s), h('span', { class: 'chip-t' }, statusLabel(s, pre ? 'pre' : 'operating')))))));
}

export function extraView(state) {
  const qs = missingQuestions(state.data.rules, state.profile, state.data.questions);
  return h('div', { class: 'wrap narrow section' },
    stepper(4),
    h('h1', { class: 'h2', id: 'page-title', tabindex: '-1' }, '추가 확인(선택)'),
    h('p', { class: 'muted' }, '아래 질문에 답하면 "적용 확인 필요"로 남은 항목 일부를 판정할 수 있어요. 지금 모르면 그대로 결과를 봐도 돼요.'),
    qs.length ? h('form', { class: 'q-form', dataset: { form: 'extra' }, novalidate: true }, qs.map((q) => optionGroup(q, state)))
      : h('p', { class: 'notice' }, '추가로 물어볼 질문이 없어요.'),
    h('div', { class: 'nav-row' },
      h('a', { class: 'btn btn-ghost', href: '/check' }, '이전'),
      h('a', { class: 'btn btn-primary', href: '/result' }, '결과 보기')));
}

// ── 결과 ─────────────────────────────────────────────
const TABS = [
  ['urgent', '꼭 할 일'], ['next', '다음 할 일'], ['check', '확인 필요'], ['good', '잘하고 있어요'], ['deep', '심화 미점검'], ['recommended', '경영 권장'], ['upcoming', '앞으로 생길 의무'], ['notApplicable', '해당 없음']
];

export function resultView(state, model, extras = {}) {
  const c = model.counts; const pre = model.mode === 'pre';
  const headline = c.A === 0
    ? (c.review ? `적용 여부를 확인해야 할 법정의무가 ${c.review}건 있어요.` : '현재 데이터 범위에서 적용이 확인된 법정의무가 없어요. 추가 확인이 필요해요.')
    : pre ? `개업 전에 준비할 법정 항목 ${c.A}건 중 ${c.C}건을 준비했어요.` : `적용되는 법정의무 ${c.A}건 중 ${c.C}건 이행을 확인했어요.`;
  const sub = c.A ? [c.N ? `${pre ? '아직 준비하지 않은' : '안 한'} 항목 ${c.N}건` : null, c.P ? `일부만 한 항목 ${c.P}건` : null, c.U ? `모름·미응답 ${c.U}건` : null, c.D ? `심화 미점검 ${c.D}건` : null, c.review ? `적용 확인 필요 ${c.review}건` : null].filter(Boolean).join(' · ') : '';
  return h('div', { class: 'result' },
    h('section', { class: 'wrap section' },
      stepper(5),
      h('p', { class: 'eyebrow' }, `${model.meta.companyName ? `${model.meta.companyName} · ` : ''}진단일 ${model.meta.today} · 법령 기준일 ${model.meta.lawBaseDate}`),
      h('h1', { class: 'h1', id: 'page-title', tabindex: '-1' }, headline),
      sub ? h('p', { class: 'lead' }, sub) : null,
      model.meta.stale ? h('p', { class: 'notice warn' }, model.meta.staleNote) : null,
      model.licenseGap ? h('p', { class: 'notice' }, model.limits.find((t) => t.startsWith('선택하신 업종'))) : null,
      model.outOfScope ? h('p', { class: 'notice warn' }, `${SCOPE.maxEmployees}명을 넘는 사업장이에요. 이 진단은 ${SCOPE.maxEmployees}명 이하 기준이라 그보다 큰 사업장에만 적용되는 의무는 확인하지 않았어요.`) : null,
      h('p', { class: 'self-note' }, statusIcon('unknown'), DISCLAIMER.short, ' ', h('a', { href: '#disclaimer', dataset: { act: 'to-disclaimer' } }, '면책 안내 보기')),
      deepBanner(model),
      kpiGrid(model),
      h('div', { class: 'summary-grid' },
        h('div', { class: 'card chart-card' },
          h('h2', { class: 'h3' }, pre ? '준비 상태' : '응답 상태'),
          h('div', { class: 'donut-wrap' }, donut(c, { mode: model.mode }), donutLegend(c, model.mode)),
          h('p', { class: 'formula' }, c.A ? `${pre ? '준비 완료율' : '이행확인율'} ${model.rates.confirm}% (=${c.C}÷${c.A}) · 응답완료율 ${model.rates.response}% (=(${c.A}−${c.U}${c.D ? `−${c.D}` : ''})÷${c.A})` : '분모(A)가 0이라 비율은 N/A예요.'),
          h('p', { class: 'muted small' }, '권장 항목과 적용 확인 필요 항목은 분모에서 빠져요. 100%여도 법적 적합성을 보증하지 않아요.')),
        h('div', { class: 'card' },
          h('h2', { class: 'h3' }, '먼저 할 일'),
          model.highlights.length ? h('ol', { class: 'top-list' }, model.highlights.map((x) => h('li', null,
            h('a', { href: `#item-${x.id}`, dataset: { act: 'jump', id: x.id } }, h('span', { class: `pri pri-${x.rule.priority}` }, PRIORITY_LABEL[x.rule.priority]), ' ', x.rule.title),
            h('small', null, ` · ${x.statusText}`), x.rule.deadline?.statutory ? h('small', { class: 'legal-due' }, `⚖ ${x.rule.deadline.text}`) : null)))
            : h('p', { class: 'muted' }, c.A ? '급하게 보완할 항목이 보이지 않아요. "모름·미응답"과 "확인 필요" 항목을 먼저 확인해 보세요.' : '적용이 확정된 항목이 없어요.'),
          h('div', { class: 'cta-row' },
            h('button', { class: 'btn btn-primary', type: 'button', dataset: { act: 'print' } }, 'PDF 보고서 저장'),
            h('button', { class: 'btn btn-ghost', type: 'button', dataset: { act: 'csv' } }, '체크리스트 CSV'))))),
    historySection(model, extras),
    h('section', { class: 'wrap section', 'aria-labelledby': 'list-title' },
      h('h2', { class: 'h2', id: 'list-title' }, '의무별 상세'),
      h('p', { class: 'muted small' }, '필터와 검색은 아래 목록만 바꿔요. 위 숫자와 PDF·CSV는 항상 전체 기준이에요.'),
      tabs(model, state),
      h('div', { class: 'filters' },
        h('label', { for: 'f-search', class: 'sr-only' }, '의무 이름 검색'),
        h('input', { class: 'input', id: 'f-search', type: 'search', placeholder: '의무 이름으로 찾기', value: state.ui.q || '', dataset: { act: 'search' } }),
        h('label', { for: 'f-domain', class: 'sr-only' }, '영역 필터'),
        h('select', { class: 'input', id: 'f-domain', dataset: { act: 'domain' } },
          h('option', { value: '' }, '모든 영역'), DOMAINS.map((d) => h('option', { value: d.id, selected: state.ui.domain === d.id }, d.label)))),
      h('div', { id: 'item-list', class: 'item-list' }, itemList(model, state))),
    h('section', { class: 'wrap section' },
      h('h2', { class: 'h2' }, '영역별 현황'), legendRow(),
      h('div', { class: 'card' }, domainBars(model.byDomain)),
      h('div', { class: 'table-wrap', tabindex: '0', role: 'region', 'aria-label': '영역별 현황 표' }, domainTable(model.byDomain))),
    h('section', { class: 'wrap section' },
      h('h2', { class: 'h2' }, '실행 로드맵'),
      h('p', { class: 'muted small' }, '먼저·다음·그다음은 우선순위에 따른 실행 순서예요(날짜 약속이 아니에요). ⚖ 표시는 법에 정해진 기한이고 순서보다 우선해요.'),
      h('div', { class: 'roadmap' }, model.roadmap.map((col) => h('div', { class: `road-col road-${col.key}` },
        h('h3', { class: 'h3' }, col.label, h('small', null, ` ${col.items.length}건`)), h('p', { class: 'muted small' }, col.note),
        col.extra ? h('p', { class: 'road-extra small' }, h('a', { href: '/deep' }, col.extra)) : null,
        col.items.length ? h('ul', null, col.items.map((x) => h('li', null, h('a', { href: `#item-${x.id}`, dataset: { act: 'jump', id: x.id } }, x.rule.title),
          x.rule.deadline?.statutory ? h('small', { class: 'legal-due' }, `⚖ ${x.rule.deadline.text}`) : null))) : h('p', { class: 'muted small' }, '해당 없음'))))),
    model.upcoming.length ? h('section', { class: 'wrap section' },
      h('h2', { class: 'h2' }, '회사가 커지면 생기는 의무'),
      h('p', { class: 'muted small' }, '지금 집계에는 넣지 않았어요. 개업·첫 채용·인원 증가 시점마다 새로 생기는 의무를 미리 준비하세요.'),
      h('div', { class: 'card growth-card' }, growthBars(model), domainLegend(model.upcoming)),
      h('ol', { class: 'growth-map' }, model.upcoming.map((s, i) => h('li', { class: 'gm-stage' },
        h('div', { class: 'gm-head' },
          h('span', { class: 'gm-step', 'aria-hidden': 'true' }, String(i + 1)),
          h('b', null, s.label),
          h('span', { class: 'gm-n' }, `+${s.items.length}`, h('small', null, '개'))),
        h('ul', { class: 'gm-chips' }, s.items.map((x) => h('li', { class: `dm dm-${x.rule.domain}` }, h('span', { class: 'sr-only' }, `${x.domainLabel}: `), x.rule.title))))))) : null,
    model.agencies.length ? h('section', { class: 'wrap section', 'aria-labelledby': 'agency-title' },
      h('h2', { class: 'h2', id: 'agency-title' }, '공식 기관·신청 경로'),
      h('p', { class: 'muted small' }, '결과에 나온 의무를 신청·신고·확인하는 공공기관 사이트예요. 새 창으로 열려요.'),
      h('ul', { class: 'agency-grid' }, model.agencies.map((a) => h('li', null,
        h('a', { href: a.url, target: '_blank', rel: 'noopener' },
          h('span', { class: 'ag-ico' }, icon(a.kind === 'form' ? 'doc' : a.kind === 'self_check' ? 'check' : 'bank')),
          h('span', { class: 'ag-body' }, h('b', null, a.label), h('span', { class: 'ag-url' }, shortUrl(a.url)),
            h('small', null, `${a.rules.length}개 의무 · ${a.rules.slice(0, 3).join(', ')}${a.rules.length > 3 ? ' 외' : ''}`))))))) : null,
    nextSection(extras),
    h('section', { class: 'wrap section' },
      h('div', { class: 'card cta-card' },
        h('h2', { class: 'h3' }, '어디서부터 손대야 할지 막막하다면'),
        h('p', null, '결과를 들고 분야별 전문가와 상의하세요. 그로스벤처스는 이 진단 결과를 바탕으로 미비 의무의 우선순위를 정리하고, 서류 정비와 신고 일정을 함께 세워 드려요. PDF 보고서를 준비해 오시면 상담이 빨라져요.'),
        h('p', { class: 'muted small' }, `분야별 검토 권장: ${[...new Set(model.items.filter((x) => x.group === 'urgent' || x.group === 'check').map((x) => x.rule.expert))].join(' · ') || '해당 없음'}`),
        h('div', { class: 'cta-row' },
          h('a', { class: 'btn btn-primary', href: `tel:${CONTACT.telHref}` }, `상담 전화 ${CONTACT.tel}`),
          h('a', { class: 'btn btn-ghost', href: `mailto:${CONTACT.email}` }, '이메일 문의'),
          h('a', { class: 'btn btn-ghost', href: matchUrl(state.profile), target: '_blank', rel: 'noopener' }, '지원사업 찾기(MATCH)'),
          h('a', { class: 'btn btn-ghost', href: 'https://labor.moel.go.kr/jido/self-check.do', target: '_blank', rel: 'noopener' }, '노동포털 자가진단(공공)')))),
    h('section', { class: 'wrap section' },
      h('h2', { class: 'h3' }, '판단의 한계'), h('ul', { class: 'plain-list small' }, model.limits.map((t) => h('li', null, t))),
      disclaimerBox(model.meta.lawBaseDate),
      h('div', { class: 'cta-row' },
        h('button', { class: 'btn btn-primary', type: 'button', dataset: { act: 'print' } }, 'PDF 보고서 저장'),
        h('button', { class: 'btn btn-ghost', type: 'button', dataset: { act: 'csv' } }, '체크리스트 CSV'),
        h('a', { class: 'btn btn-ghost', href: '/step/1' }, '답변 수정하기'),
        h('button', { class: 'btn btn-ghost', type: 'button', dataset: { act: 'share' } }, '진단 링크 공유'),
        h('button', { class: 'btn btn-ghost', type: 'button', dataset: { act: 'reset' } }, '처음부터 다시'))));
}

function deepBanner(model) {
  const c = model.counts; const left = c.deepTotal - c.deepAnswered;
  if (!c.deepTotal) return null;
  return h('div', { class: `deep-banner${left ? '' : ' is-done'}` },
    h('div', null,
      h('b', null, left ? `심화 점검 ${left}개가 남았어요` : '심화 점검까지 마쳤어요'),
      h('p', { class: 'small' }, left
        ? `기본진단은 긴급·우선 법정의무만 물었어요. 나머지 법정의무${c.D ? ` ${c.D}개` : ''}와 경영 권장을 점검하면 결과가 완성돼요.`
        : '모든 법정의무와 경영 권장에 답했어요. 답을 바꾸려면 다시 들어가 수정하세요.')),
    h('a', { class: `btn ${left ? 'btn-primary' : 'btn-ghost'}`, href: '/deep' }, left ? '심화 점검 이어서 하기' : '심화 답변 수정'));
}

/** 지난 진단과 비교 + 재진단 일정 */
const listShort = (arr, n = 6) => (arr.length > n ? `${arr.slice(0, n).join(', ')} 외 ${arr.length - n}건` : arr.join(', '));
function historySection(model, ex) {
  const cmp = ex.cmp; const sign = (n) => (n > 0 ? `+${n}` : `${n}`);
  return h('section', { class: 'wrap section', 'aria-labelledby': 'hist-title' },
    h('div', { class: 'card hist-card' },
      h('h2', { class: 'h3', id: 'hist-title' }, '지난 진단과 비교'),
      ex.historyOn && cmp ? [
        h('p', { class: 'hist-lead' }, `${cmp.prevDate}(${cmp.days}일 전) 진단과 비교했어요.`),
        h('ul', { class: 'hist-kpi' },
          h('li', null, h('small', null, '이행확인율'), h('b', null, cmp.delta.confirm === null ? 'N/A' : `${sign(cmp.delta.confirm)}%p`), h('span', null, cmp.prev.confirm === null ? '' : `${cmp.prev.confirm}% → ${model.rates.confirm ?? 'N/A'}%`)),
          h('li', null, h('small', null, '했어요'), h('b', null, `${sign(cmp.delta.C)}건`), h('span', null, `${cmp.prev.C} → ${model.counts.C}`)),
          h('li', null, h('small', null, '안 했어요'), h('b', null, `${sign(cmp.delta.N)}건`), h('span', null, `${cmp.prev.N} → ${model.counts.N}`)),
          h('li', null, h('small', null, '적용 법정의무'), h('b', null, `${sign(cmp.delta.A)}건`), h('span', null, `${cmp.prev.A} → ${model.counts.A}`))),
        cmp.improved.length ? h('p', { class: 'small hist-up' }, h('b', null, `새로 이행 확인 ${cmp.improved.length}건: `), listShort(cmp.improved)) : null,
        cmp.worse.length ? h('p', { class: 'small hist-down' }, h('b', null, `나빠진 항목 ${cmp.worse.length}건: `), listShort(cmp.worse)) : null,
        cmp.added.length ? h('p', { class: 'small' }, h('b', null, `새로 적용된 의무 ${cmp.added.length}건: `), listShort(cmp.added)) : null,
        cmp.sameRules ? null : h('p', { class: 'muted small' }, '그 사이 규칙 버전이 바뀌어 일부 변화는 규칙 갱신 때문일 수 있어요.')]
        : h('p', { class: 'muted small' }, ex.historyOn ? '기록을 남기고 있어요. 다음 진단부터 이번 결과와 비교해 보여 드려요.' : `기록을 켜면 다음에 다시 진단할 때 이번 결과와 비교해 무엇이 좋아지고 나빠졌는지 보여 드려요.`),
      h('label', { class: 'save-toggle' },
        h('input', { type: 'checkbox', checked: ex.historyOn, dataset: { act: 'toggle-history' } }),
        h('span', null, '이 브라우저에 진단 결과 기록 남기기', h('small', null, ` (최근 ${HISTORY_MAX}회·1년 보관, 회사명·답변 원문 제외, 끄면 바로 삭제)`))),
      h('div', { class: 'cta-row' },
        h('button', { class: 'btn btn-ghost', type: 'button', dataset: { act: 'ics' } }, `${REDIAGNOSE_DAYS}일 뒤 재진단 일정 받기(${ex.rediagnose})`)),
      h('p', { class: 'muted small' }, `${REDIAGNOSE_DAYS}일 주기는 변화를 확인하기 위한 권장 주기예요(법정 주기 아님). 직원 수·업종·판매 방식이 바뀌면 바로 다시 진단하세요.`)));
}

/** 다음에 해 볼 진단(BECONIC 31) */
function nextSection(ex) {
  if (!ex.next?.length) return null;
  return h('section', { class: 'wrap section', 'aria-labelledby': 'next-title' },
    h('h2', { class: 'h2', id: 'next-title' }, '이어서 하면 좋은 진단'),
    h('p', { class: 'muted small' }, `이번 결과와 입력하신 조건으로 골랐어요. 새 창으로 열리고, 입력한 내용은 넘어가지 않아요(지원사업 MATCH에는 유형·업종·사업자 형태만 전달). 주소 확인 ${LINKS_CHECKED}.`),
    h('ul', { class: 'next-grid' }, ex.next.map((n) => h('li', null,
      h('a', { href: n.url, target: '_blank', rel: 'noopener', dataset: { next: n.code } },
        h('span', { class: 'next-code' }, n.code === 'MATCH' ? '지원사업' : `BECONIC ${n.code}`),
        h('b', null, n.name), h('span', { class: 'next-why' }, n.why))))));
}

/** 홈: 다른 도구와 무엇이 다른가요 */
function compareSection() {
  return h('section', { class: 'wrap section', 'aria-labelledby': 'cmp-title' },
    h('h2', { class: 'h2', id: 'cmp-title' }, '다른 도구와 무엇이 다른가요'),
    h('p', { class: 'muted' }, '개업 전 준비 순서가 궁금하면 창업 준비 가이드, 지켜야 할 법정의무를 점검하려면 이 진단을 쓰세요. 둘을 함께 쓰면 준비부터 운영까지 이어져요.'),
    h('div', { class: 'table-wrap', tabindex: '0', role: 'region', 'aria-label': '도구 비교 표' },
      h('table', { class: 'data-table cmp-table' },
        h('caption', { class: 'sr-only' }, '도구별 대상·하는 일·근거·결과 비교'),
        h('thead', null, h('tr', null, ['도구', '대상', '하는 일', '근거', '받는 결과'].map((t) => h('th', { scope: 'col' }, t)))),
        h('tbody', null, COMPARE.map((c, i) => h('tr', { class: i ? null : 'is-self' },
          h('th', { scope: 'row' }, i === 1 ? h('a', { href: TOOLS.S5.url, target: '_blank', rel: 'noopener' }, c.name) : c.name),
          h('td', { dataset: { label: '대상' } }, c.who), h('td', { dataset: { label: '하는 일' } }, c.what), h('td', { dataset: { label: '근거' } }, c.basis), h('td', { dataset: { label: '받는 결과' } }, c.out)))))));
}

/** 단계 화면: 지금 답 기준 문항 수(사전 안내) */
function qCount(state) {
  const basic = complianceQueue(state.data.rules, state.profile, 'basic').length;
  const deep = complianceQueue(state.data.rules, state.profile, 'deep').length;
  const prof = [1, 2, 3].reduce((n, s) => n + visibleQuestions(state, s).length, 0);
  return h('p', { class: 'q-count', 'aria-live': 'polite' }, `지금 답으로 보면 회사 정보 질문 ${prof}개, 이어서 이행 점검 기본 ${basic}개예요${deep ? `(심화 ${deep}개는 선택)` : ''}. 답에 따라 바뀌어요.`);
}

function kpiGrid(model) {
  const c = model.counts; const pre = model.mode === 'pre';
  const cards = [
    ['a', pre ? '개업 전 법정 항목' : '적용 법정의무', c.A, 'A'],
    ['done', pre ? '준비 완료' : '했어요', c.C, 'C'], ['partial', '일부만', c.P, 'P'], ['no', pre ? '아직' : '안 했어요', c.N, 'N'],
    ['unknown', '모름·미응답', c.U, 'U'], ['deep', '심화 미점검', c.D, 'D'], ['review', '적용 확인 필요', c.review, ''], ['rec', '경영 권장', c.recommended, '']
  ];
  return h('ul', { class: 'kpis', 'aria-label': '핵심 수치' }, cards.map(([k, label, v, sym]) => h('li', { class: `kpi kpi-${k}` },
    ['done', 'partial', 'no', 'unknown', 'deep', 'review'].includes(k) ? statusIcon(k) : null,
    h('span', { class: 'kpi-l' }, label, sym ? h('small', null, ` (${sym})`) : null), h('b', { class: 'kpi-v' }, `${v}`, h('small', null, '건')))));
}

function tabs(model, state) {
  const count = (g) => (g === 'upcoming' ? model.counts.upcoming : model.groups[g].length);
  return h('div', { class: 'tabs', role: 'tablist', 'aria-label': '의무 분류' }, TABS.map(([g, label]) => h('button', {
    class: 'tab', role: 'tab', type: 'button', id: `tab-${g}`, 'aria-selected': state.ui.tab === g ? 'true' : 'false', 'aria-controls': 'item-list', tabindex: state.ui.tab === g ? '0' : '-1', dataset: { act: 'tab', tab: g }
  }, label, h('span', { class: 'tab-n' }, String(count(g))))));
}

export function itemList(model, state) {
  const q = (state.ui.q || '').trim();
  let list;
  if (state.ui.tab === 'upcoming') list = model.items.filter((x) => x.group === 'upcoming');
  else list = model.groups[state.ui.tab] || [];
  list = list.filter((x) => (!state.ui.domain || x.domain === state.ui.domain) && (!q || x.rule.title.includes(q) || x.rule.plain.includes(q)));
  if (!list.length) {
    const empty = { urgent: '지금 꼭 할 일로 분류된 항목이 없어요.', check: '확인이 필요한 항목이 없어요.', deep: '심화 점검이 남은 법정의무가 없어요.', notApplicable: '해당 없음으로 판정된 항목이 없어요.' };
    return h('p', { class: 'empty' }, q || state.ui.domain ? '조건에 맞는 항목이 없어요.' : (empty[state.ui.tab] || '이 분류에 해당하는 항목이 없어요.'));
  }
  return list.map((x) => itemCard(x, model));
}

function itemCard(x, model) {
  const r = x.rule; const kind = statusKind(x);
  const pre = model.mode === 'pre';
  return h('article', { class: `item item-${kind}`, id: `item-${x.id}` },
    h('details', { class: 'item-d' },
      h('summary', null,
        h('span', { class: `pri pri-${r.priority}` }, PRIORITY_LABEL[r.priority]),
        h('span', { class: 'item-title' }, r.title),
        h('span', { class: 'item-domain' }, x.domainLabel),
        h('span', { class: `st st-${kind}` }, statusIcon(kind), x.group === 'upcoming' ? `${x.upcomingWhen} 적용` : x.statusText)),
      h('div', { class: 'item-body' },
        h('p', { class: 'item-plain' }, r.plain),
        h('dl', { class: 'facts' },
          h('dt', null, '의무 성격'), h('dd', null, `${TYPE_LABEL[r.obligationType]} · ${r.actionTypes.map((a) => ACTION_LABEL[a]).join('·')}`),
          x.outcome === 'applies' && x.reasons.length ? [h('dt', null, '적용 이유'), h('dd', null, h('ul', null, x.reasons.map((t) => h('li', null, t))))] : null,
          x.outcome === 'review' ? [h('dt', null, '확인이 필요한 이유'), h('dd', null, x.why.join(' '))] : null,
          x.outcome === 'not_applicable' && x.why.length ? [h('dt', null, '해당 없는 이유'), h('dd', null, x.why.join(' '))] : null,
          h('dt', null, '왜 중요한가요'), h('dd', null, r.why),
          r.obligationType !== 'RECOMMENDED' ? null : [h('dt', null, '권장 근거'), h('dd', null, r.basis)],
          h('dt', null, '해야 할 일'), h('dd', null, h('ul', null, r.todo.map((t) => h('li', null, t)))),
          r.evidence.length ? [h('dt', null, '확인할 서류'), h('dd', null, r.evidence.join(', '))] : null,
          r.deadline ? [h('dt', null, r.deadline.statutory ? '⚖ 법정 기한' : '기한'), h('dd', null, r.deadline.text)] : null,
          r.retention ? [h('dt', null, r.retention.statutory ? '⚖ 보존 기간' : '보존 기간'), h('dd', null, r.retention.text)] : null,
          h('dt', null, '관할·공식 경로'), h('dd', null, r.agency, r.links.length ? h('ul', { class: 'links' }, r.links.map((l) => h('li', null, h('a', { href: l.url, target: '_blank', rel: 'noopener' }, l.label), h('span', { class: 'link-url' }, ` ${shortUrl(l.url)}`)))) : null)),
        x.outcome === 'applies' ? h('div', { class: 'answer-inline' },
          h('p', { class: 'small', id: `ai-${x.id}` }, '응답 바꾸기'),
          h('div', { class: 'chips chips-4', role: 'radiogroup', 'aria-labelledby': `ai-${x.id}` }, ['done', 'partial', 'no', 'unknown'].map((s) => h('label', { class: `chip chip-sm chip-${s}` },
            h('input', { type: 'radio', name: `ra-${x.id}`, value: s, checked: x.status === s, dataset: { rule: x.id, inline: '1' } }),
            h('span', { class: 'chip-body' }, statusIcon(s), h('span', { class: 'chip-t' }, statusLabel(s, pre ? 'pre' : 'operating'))))))) : null,
        (x.status && x.status !== 'done') || x.outcome === 'review' ? h('p', { class: 'expert-note' }, `${r.expert} 상담을 권장해요.`) : null,
        x.sources.length ? h('details', { class: 'src' }, h('summary', null, `근거 보기 (${x.sources.map((s) => `${s.law} ${s.article}`).join(', ')})`),
          x.sources.map((s) => h('div', { class: 'src-item' },
            h('p', { class: 'src-head' }, h('b', null, `${s.law} ${s.article}${s.paragraph ? ` ${s.paragraph}` : ''}`), ` · 시행 ${s.effectiveFrom || '확인 필요'} · 원문 확인 ${s.retrievedAt || '-'}`),
            s.text ? h('blockquote', { class: 'src-text' }, s.text) : null,
            s.url ? h('a', { href: s.url, target: '_blank', rel: 'noopener', class: 'small' }, '국가법령정보센터에서 보기') : null))) : null,
        h('p', { class: 'rule-meta' }, `규칙 ${r.id} · v${r.version} · 원문 대조 ${r.review.verifiedAt || '해당 없음'}`))));
}
