// 앱 셸 — 상태·라우팅·저장·이벤트. 판정은 engine/model, 그리기는 views/print가 맡는다.
import { clear, h } from './dom.js';
import { buildModel, APP_VERSION } from './model.js';
import { homeView, methodView, stepView, checkView, deepView, extraView, resultView, itemList, visibleQuestions, isAnswered } from './views.js';
import { renderReport } from './print.js';
import { toCsv } from './csv.js';
import { PRODUCT, SCOPE } from './site.js';
import { reportFileBase } from './model.js';
import { HISTORY_KEY, snapshot, addSnapshot, compare, rediagnoseDate, icsText } from './history.js';
import { nextSteps } from './beconic31.js';

const STORE_KEY = 'beconic-l4-draft-v1';
const STORE_DAYS = SCOPE.draftDays;
const app = document.getElementById('app');
const live = document.getElementById('live');

const state = { data: null, profile: {}, answers: {}, save: false, history: { on: false, list: [] }, ui: { tab: 'urgent', q: '', domain: '' } };

const todayKST = () => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul' }).format(new Date());
const announce = (t) => { live.textContent = ''; setTimeout(() => { live.textContent = t; }, 30); };
function toast(t) {
  const el = document.getElementById('toast');
  el.textContent = t; el.hidden = false;
  clearTimeout(toast.t); toast.t = setTimeout(() => { el.hidden = true; }, 2600);
}

// ── 저장(선택, 이 브라우저에만) ───────────────────────────
function loadDraft() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) return;
    const d = JSON.parse(raw);
    if (!d.savedAt || Date.now() - d.savedAt > STORE_DAYS * 864e5) { localStorage.removeItem(STORE_KEY); return; }
    state.profile = d.profile || {}; state.answers = d.answers || {}; state.save = true;
  } catch { /* 저장소 접근 불가 — 저장 없이 동작 */ }
}
// 재진단 기록 — 대표님이 켠 경우만, 이 브라우저에(회사명·답변 원문 제외)
function loadHistory() {
  try { const d = JSON.parse(localStorage.getItem(HISTORY_KEY) || 'null'); if (d && Array.isArray(d.list)) state.history = { on: Boolean(d.on), list: d.list }; } catch { /* 저장소 접근 불가 */ }
}
function saveHistory() {
  try { if (state.history.on || state.history.list.length) localStorage.setItem(HISTORY_KEY, JSON.stringify(state.history)); else localStorage.removeItem(HISTORY_KEY); } catch { /* 무시 */ }
}
/** 결과 화면·PDF 공용 부가 정보(재진단 비교·다음 진단·재진단 날짜) */
function extrasFor(m) {
  return { cmp: state.history.on ? compare(state.history.list, m) : null, historyOn: state.history.on, historyCount: state.history.list.length,
    next: nextSteps(state.profile, m), rediagnose: rediagnoseDate(m.meta.today) };
}
function persist() {
  try {
    if (state.save) localStorage.setItem(STORE_KEY, JSON.stringify({ savedAt: Date.now(), profile: state.profile, answers: state.answers }));
    else localStorage.removeItem(STORE_KEY);
  } catch { /* 무시 */ }
}

// ── 데이터 ─────────────────────────────────────────
async function loadData() {
  const get = async (p) => { const r = await fetch(p, { cache: 'no-cache' }); if (!r.ok) throw new Error(`${p} ${r.status}`); return r.json(); };
  const [rules, q, excerpts] = await Promise.all([get('/data/rules/rules.json'), get('/data/questions.json'), get('/data/sources/excerpts.json')]);
  return { rules: rules.rules, rulesetVersion: rules.rulesetVersion, questions: q.questions, steps: q.steps, excerpts };
}

const model = () => buildModel({ rules: state.data.rules, rulesetVersion: state.data.rulesetVersion, questions: state.data.questions, excerpts: state.data.excerpts, profile: state.profile, answers: state.answers, today: todayKST() });

// ── 라우팅(History API — 주소에 # 없음. 서버는 netlify.toml에서 모든 경로를 index.html로 돌려줌) ──
const currentPath = () => location.pathname.replace(/^\/+|\/+$/g, '');
export function navigate(to, { replace = false } = {}) {
  if (replace) history.replaceState(null, '', to); else history.pushState(null, '', to);
  route();
}
function route(arg) {
  const keep = arg === true;
  const path = currentPath();
  let view; let title = 'BECONIC L4 | 기업운영 필수의무 진단';
  const m = path.match(/^step\/([1-3])$/);
  if (path === '' ) view = homeView(state);
  else if (path === 'method') { view = methodView(state); title = '진단 방법 | BECONIC L4'; }
  else if (m) { view = stepView(state, Number(m[1])); title = `${m[1]}단계 | BECONIC L4`; }
  else if (path === 'check') { view = checkView(state); title = '이행 점검 | BECONIC L4'; }
  else if (path === 'deep') {
    if (!state.profile.stage && !Object.keys(state.answers).length) { navigate('/step/1', { replace: true }); return; }
    view = deepView(state); title = '심화 점검 | BECONIC L4';
  } else if (path === 'extra') { view = extraView(state); title = '추가 확인 | BECONIC L4'; }
  else if (path === 'result') {
    if (!state.profile.stage && !Object.keys(state.answers).length) { navigate('/step/1', { replace: true }); return; }
    const m = model();
    const ex = extrasFor(m);
    if (state.history.on && m.counts.A + m.counts.review > 0) { state.history.list = addSnapshot(state.history.list, snapshot(m), m.meta.today); saveHistory(); }
    view = resultView(state, m, ex); title = '진단 결과 | BECONIC L4';
  } else view = h('div', { class: 'wrap narrow section' }, h('h1', { class: 'h2', id: 'page-title', tabindex: '-1' }, '페이지를 찾을 수 없어요'), h('a', { class: 'btn btn-primary', href: '/' }, '처음으로'));
  const keepY = window.scrollY;
  clear(app).append(view);
  app.setAttribute('aria-busy', 'false');
  document.title = title;
  document.querySelectorAll('.nav a[data-nav]').forEach((a) => { if (a.getAttribute('href') === `/${path}`) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  if (keep) window.scrollTo(0, keepY); else window.scrollTo(0, 0);
  const t = document.getElementById('page-title');
  if (t && route.started && !keep) t.focus({ preventScroll: true });
  route.started = true;
}

function refreshResultList() {
  const box = document.getElementById('item-list');
  if (box) clear(box).append(...[itemList(model(), state)].flat());
}

// ── 이벤트(위임) ───────────────────────────────────
app.addEventListener('change', (e) => {
  const t = e.target;
  if (t.dataset.q) {
    const q = state.data.questions.find((x) => x.id === t.dataset.q);
    if (q.type === 'multi') {
      const boxes = [...app.querySelectorAll(`input[name="q-${q.id}"]`)];
      const excl = new Set(q.options.filter((o) => o.exclusive || o.value === 'unknown').map((o) => o.value)); // '모름'·'해당 없음'은 단독 선택
      if (excl.has(t.value) && t.checked) boxes.forEach((b) => { if (b !== t) b.checked = false; });
      else if (t.checked) boxes.forEach((b) => { if (excl.has(b.value)) b.checked = false; });
      const picked = boxes.filter((b) => b.checked).map((b) => b.value);
      for (const f of Object.values(q.fields)) state.profile[f] = picked.includes('unknown') ? 'unknown' : picked.length ? (picked.includes(f) ? 'yes' : 'no') : undefined;
    } else state.profile[q.id] = t.value;
    persist();
    // 분기 질문이 바뀌면 같은 단계를 다시 그린다(포커스 유지)
    const step = q.step; const before = visibleQuestions(state, step).map((x) => x.id).join();
    const onStep = /^step\/\d$/.test(currentPath());
    if (onStep) {
      const focusName = t.name; const focusVal = t.value;
      route(true);
      const again = app.querySelector(`input[name="${focusName}"][value="${focusVal}"]`);
      if (again) again.focus({ preventScroll: true });
      const after = visibleQuestions(state, step).map((x) => x.id).join();
      if (before !== after) announce('답에 따라 질문이 바뀌었어요.');
    }
    updateUnanswered();
  } else if (t.dataset.rule) {
    state.answers[t.dataset.rule] = t.value; persist();
    if (t.dataset.inline) {
      const id = t.dataset.rule;
      route(true);
      const card = document.getElementById(`item-${id}`);
      if (card) { const d = card.querySelector('details'); if (d) d.open = true; card.querySelector(`input[value="${t.value}"]`)?.focus({ preventScroll: true }); card.scrollIntoView({ block: 'center' }); }
      announce('응답을 바꿨어요. 결과를 다시 계산했어요.');
    } else {
      const n = Object.keys(state.answers).filter((id) => app.querySelector(`input[name="a-${id}"]`)).length;
      const total = app.querySelectorAll('.answer-card').length;
      const c = document.getElementById('check-count'); if (c) c.textContent = `응답 ${n} / ${total}`;
      const fill = app.querySelector('.bar-fill'); if (fill) fill.style.width = `${total ? Math.round((n / total) * 100) : 0}%`;
      const card = t.closest('.answer-card'); if (card) card.classList.add('is-answered');
      // 마우스·터치로 고른 경우에만 다음 미응답 문항으로 이동(키보드 화살표 선택은 그대로 둔다 — 접근성)
      if (card && lastPointer.card === card && Date.now() - lastPointer.at < 800) { lastPointer.card = null; advanceFrom(card); }
    }
  } else if (t.dataset.act === 'toggle-save') {
    state.save = t.checked; persist();
    toast(state.save ? '이 브라우저에 임시저장해요(30일 뒤 자동 삭제).' : '임시저장을 끄고 저장된 답변을 지웠어요.');
  } else if (t.dataset.act === 'toggle-history') {
    state.history.on = t.checked;
    if (!t.checked) state.history.list = [];
    saveHistory(); route(true);
    toast(t.checked ? '이 브라우저에 진단 결과 기록을 남겨요. 다음 진단 때 변화를 비교해 드려요.' : '진단 결과 기록을 끄고 지웠어요.');
  } else if (t.dataset.act === 'domain') { state.ui.domain = t.value; refreshResultList(); }
});

app.addEventListener('input', (e) => {
  const t = e.target;
  if (t.dataset.act === 'company') { state.profile.companyName = t.value.slice(0, 40); persist(); }
  if (t.dataset.act === 'search') { state.ui.q = t.value; refreshResultList(); }
});

// ── 이행 점검 자동 넘김 ─────────────────────────────
let lastPointer = { at: 0, card: null };
app.addEventListener('pointerdown', (e) => { const chip = e.target.closest('.answer-card .chip'); if (chip) lastPointer = { at: Date.now(), card: chip.closest('.answer-card') }; });
const reduceMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
let advanceTimer = 0;
function advanceFrom(card) {
  clearTimeout(advanceTimer);
  const cards = [...app.querySelectorAll('.answer-card')];
  const i = cards.indexOf(card);
  const unanswered = (c) => !c.querySelector('input:checked');
  const next = cards.slice(i + 1).find(unanswered) || cards.slice(0, i).find(unanswered);
  advanceTimer = setTimeout(() => {
    const behavior = reduceMotion() ? 'auto' : 'smooth';
    if (next) {
      const top = next.getBoundingClientRect().top + window.scrollY - (document.querySelector('header.top')?.offsetHeight || 0) - (app.querySelector('.progress-sticky')?.offsetHeight || 0) - 12;
      window.scrollTo({ top, behavior });
      next.querySelector('input')?.focus({ preventScroll: true });
    } else {
      const btn = app.querySelector('a[data-act="to-result"]');
      if (btn) { btn.scrollIntoView({ block: 'center', behavior }); btn.focus({ preventScroll: true }); announce('모든 문항에 답했어요. 결과를 확인하세요.'); }
    }
  }, 280);
}

function updateUnanswered() {
  const m = (currentPath().match(/^step\/(\d)$/) || [])[1];
  const el = document.getElementById('unanswered');
  if (!m || !el) return;
  const n = visibleQuestions(state, Number(m)).filter((q) => !isAnswered(q, state.profile)).length;
  el.textContent = n ? `답하지 않은 질문 ${n}개 — 그대로 넘어가면 관련 의무는 "적용 확인 필요"로 표시돼요.` : '';
  el.classList.toggle('is-hidden', !n);
}

app.addEventListener('click', async (e) => {
  const t = e.target.closest('[data-act]');
  if (!t) return;
  const act = t.dataset.act;
  if (act === 'tab') {
    state.ui.tab = t.dataset.tab;
    app.querySelectorAll('.tab').forEach((b) => { const on = b.dataset.tab === state.ui.tab; b.setAttribute('aria-selected', on ? 'true' : 'false'); b.tabIndex = on ? 0 : -1; });
    refreshResultList();
  } else if (act === 'to-disclaimer') {
    e.preventDefault();
    const d = document.getElementById('disclaimer'); if (d) { d.scrollIntoView({ block: 'start' }); d.setAttribute('tabindex', '-1'); d.focus({ preventScroll: true }); }
  } else if (act === 'jump') {
    e.preventDefault();
    const id = t.dataset.id; const mm = model();
    const item = mm.items.find((x) => x.id === id);
    if (item && state.ui.tab !== item.group) { state.ui.tab = item.group; state.ui.domain = ''; state.ui.q = ''; route(); }
    const card = document.getElementById(`item-${id}`);
    if (card) { card.querySelector('details').open = true; card.scrollIntoView({ block: 'start' }); card.querySelector('summary').focus({ preventScroll: true }); }
  } else if (act === 'print') printReport();
  else if (act === 'csv') downloadCsv();
  else if (act === 'reset') {
    if (!window.confirm('입력한 답변을 모두 지우고 처음부터 다시 시작할까요?')) return;
    state.profile = {}; state.answers = {}; state.ui = { tab: 'urgent', q: '', domain: '' };
    try { localStorage.removeItem(STORE_KEY); } catch { /* 무시 */ }
    state.save = false; navigate('/'); toast('답변을 모두 지웠어요.');
  } else if (act === 'share') share();
  else if (act === 'ics') downloadIcs();
});

// 탭 키보드(좌우 화살표)
app.addEventListener('keydown', (e) => {
  const t = e.target;
  if (!t.classList?.contains('tab') || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
  const tabs = [...app.querySelectorAll('.tab')]; let i = tabs.indexOf(t);
  i = e.key === 'Home' ? 0 : e.key === 'End' ? tabs.length - 1 : (i + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
  tabs[i].focus(); tabs[i].click(); e.preventDefault();
});

// ── 인쇄·CSV·공유 ───────────────────────────────────
export async function prepareReport({ sample = false } = {}) {
  const root = document.getElementById('print-root');
  const m = model();
  clear(root).append(renderReport(m, sample ? { ...extrasFor(m), cmp: null, sample: true } : extrasFor(m)));
  if (document.fonts?.ready) await document.fonts.ready;
  const imgs = [...root.querySelectorAll('img')];
  await Promise.all(imgs.map((im) => (im.complete ? null : new Promise((r) => { im.onload = r; im.onerror = r; }))));
  return root;
}
async function printReport() {
  await prepareReport();
  // 브라우저 'PDF로 저장' 기본 파일명은 문서 제목을 쓴다 → 진단명_기업명_일자
  const prev = document.title;
  document.title = reportFileBase(state.profile.companyName, todayKST());
  const restore = () => { document.title = prev; window.removeEventListener('afterprint', restore); };
  window.addEventListener('afterprint', restore);
  window.print();
  setTimeout(restore, 1500);
}
window.__beconicPrepareReport = prepareReport; // PDF 자동 검수용

function downloadIcs() {
  const date = rediagnoseDate(todayKST());
  const url = PRODUCT.url.startsWith(location.origin) ? PRODUCT.url : `${location.origin}/`;
  const blob = new Blob([icsText({ date, url, title: '대표님 필수의무 체크 재진단' })], { type: 'text/calendar;charset=utf-8' });
  const a = h('a', { href: URL.createObjectURL(blob), download: `대표님필수의무체크_재진단_${date}.ics`, dataset: { ics: '1' } });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  toast(`${date} 재진단 일정을 캘린더 파일로 내려받았어요.`);
}

function downloadCsv() {
  const blob = new Blob([toCsv(model())], { type: 'text/csv;charset=utf-8' });
  const a = h('a', { href: URL.createObjectURL(blob), download: `${reportFileBase(state.profile.companyName, todayKST())}.csv`, dataset: { csv: '1' } });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  toast('체크리스트 CSV를 내려받았어요.');
}

async function share() {
  const url = PRODUCT.url.startsWith(location.origin) ? PRODUCT.url : `${location.origin}/`;
  const data = { title: '대표님 필수의무 체크 | BECONIC', text: '우리 회사에 적용되는 법적 의무를 확인해 보세요.', url };
  try {
    if (navigator.share) { await navigator.share(data); return; }
    await navigator.clipboard.writeText(url);
    toast('진단 링크를 복사했어요(결과·입력값은 포함되지 않아요).');
  } catch (err) {
    if (err?.name === 'AbortError') return;
    toast(`링크 복사에 실패했어요. 주소를 직접 복사해 주세요: ${url}`);
  }
}

window.addEventListener('popstate', () => route());
// 사이트 안 링크(/로 시작)는 새로고침 없이 이동
document.addEventListener('click', (e) => {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  if (e.target.closest('a.skip')) { e.preventDefault(); app.focus(); return; } // 본문 바로가기(주소에 # 남기지 않음)
  const a = e.target.closest('a[href^="/"]');
  if (!a || a.target || a.hasAttribute('download') || !state.data) return;
  const href = a.getAttribute('href');
  if (/\.[a-z0-9]+$/i.test(href)) return; // 파일 링크
  e.preventDefault();
  navigate(href);
});
window.addEventListener('beforeprint', () => { if (!document.getElementById('print-root').firstChild && state.data && currentPath() === 'result') { const m = model(); clear(document.getElementById('print-root')).append(renderReport(m, extrasFor(m))); } });

(async function boot() {
  try {
    // 예전 주소(#/result 등)로 들어오면 # 없는 주소로 바로 바꿔 준다(데이터를 받기 전)
    if (/^#\//.test(location.hash)) history.replaceState(null, '', `/${location.hash.replace(/^#\/?/, '')}`);
    state.data = await loadData();
    loadDraft(); loadHistory();
    document.querySelectorAll('[data-law-date]').forEach((el) => { el.textContent = state.data.excerpts.generatedAt; });
    document.querySelectorAll('[data-rules-ver]').forEach((el) => { el.textContent = state.data.rulesetVersion; });
    document.querySelectorAll('[data-app-ver]').forEach((el) => { el.textContent = APP_VERSION; });
    route();
  } catch (err) {
    clear(app).append(h('div', { class: 'wrap narrow section' }, h('h1', { class: 'h2', id: 'page-title' }, '진단 데이터를 불러오지 못했어요'),
      h('p', null, '네트워크 상태를 확인하고 새로고침해 주세요. 이 진단은 검증된 규칙 파일이 없으면 결과를 만들지 않아요.'),
      h('p', { class: 'muted small' }, String(err.message || err))));
    app.setAttribute('aria-busy', 'false');
  }
}());
