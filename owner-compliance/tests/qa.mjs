// E2E QA — 실제 Chromium으로 사용자 플로우·반응형·접근성 기본·저장·오류·보안을 검사한다.
// 사용: node tests/qa.mjs [http://127.0.0.1:8798/]  → qa-out/qa-summary.json, qa-out/shots/*.png
import { mkdirSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { launch, openWith, PROFILES, answersFor, STORE_KEY } from './helpers.mjs';
import { buildModel, complianceQueue, reportFileBase } from '../src/model.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const BASE = process.argv[2] || 'http://127.0.0.1:8798/';
const OUT = join(ROOT, 'qa-out'); const SHOTS = join(OUT, 'shots');
rmSync(SHOTS, { recursive: true, force: true }); mkdirSync(SHOTS, { recursive: true });
const rulesFile = JSON.parse(readFileSync(join(ROOT, 'data/rules/rules.json'), 'utf8'));
const questions = JSON.parse(readFileSync(join(ROOT, 'data/questions.json'), 'utf8')).questions;
const excerpts = JSON.parse(readFileSync(join(ROOT, 'data/sources/excerpts.json'), 'utf8'));
const ids = rulesFile.rules.map((r) => r.id);

const results = []; let fail = 0;
async function step(name, fn) {
  try { await fn(); results.push({ name, ok: true }); console.log(`✓ ${name}`); } catch (e) { fail += 1; results.push({ name, ok: false, error: String(e.message || e).split('\n')[0] }); console.log(`✗ ${name}\n    ${String(e.message || e).split('\n')[0]}`); }
}
const assert = (c, m) => { if (!c) throw new Error(m); };
const noHScroll = (p) => p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
const browser = await launch();

async function fresh(width = 390, hash = '') {
  const ctx = await browser.newContext({ viewport: { width, height: 860 } });
  const page = await ctx.newPage(); const errors = [];
  page.on('pageerror', (e) => errors.push(String(e))); page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(BASE + hash); await page.waitForFunction(() => document.getElementById('app').getAttribute('aria-busy') === 'false');
  return { page, ctx, errors };
}
const pick = (p, q, v) => p.locator(`input[name="q-${q}"][value="${v}"]`).check();

// 1. 메인
await step('메인: 정적 메타·카피·CTA·콘솔 오류 없음', async () => {
  const { page, ctx, errors } = await fresh(1280);
  assert((await page.title()) === 'BECONIC L4 | 기업운영 필수의무 진단', '제목');
  assert(await page.locator('h1').innerText() === '우리 회사에 적용되는 법적 의무를 확인하세요.', 'H1 카피');
  assert(await page.locator('a[data-act="start"]').innerText() === '10분 기본진단 시작', 'CTA');
  assert((await page.locator('meta[property="og:image"]').getAttribute('content')).startsWith('https://'), 'OG 절대 URL');
  assert(await page.locator('footer').innerText().then((t) => t.includes('02-6124-5960') && t.includes('제2025-684호') && t.includes('2026-11-30')), '푸터 정보·기준일');
  await page.screenshot({ path: join(SHOTS, 'home-1280.png'), fullPage: true });
  assert(!errors.length, errors.join('|')); await ctx.close();
});

// 2. 전체 플로우(클릭) — 여러 폭
for (const w of [320, 360, 390, 768, 1024, 1440]) {
  await step(`플로우 ${w}px: 질문→이행 점검→결과, 가로 스크롤 없음`, async () => {
    const { page, ctx, errors } = await fresh(w);
    assert(await noHScroll(page), '메인 가로 스크롤');
    await page.click('a[data-act="start"]'); await page.waitForSelector('form[data-form="step-1"]');
    await pick(page, 'stage', 'operating'); await pick(page, 'entity', 'individual'); await pick(page, 'industry', 'food_service');
    assert(await page.locator('#fs-foodType').count() === 1, '식품 형태 분기 질문');
    await pick(page, 'foodType', 'rest_light'); await pick(page, 'taxType', 'general');
    assert(await noHScroll(page), '1단계 가로 스크롤');
    await page.click('a[data-act="next"]'); await page.waitForSelector('form[data-form="step-2"]');
    assert(await page.locator('#fs-familyOnly').count() === 0, '직원 0명 전 가족 질문 숨김');
    await pick(page, 'employees', '5-9'); await pick(page, 'familyOnly', 'no'); await pick(page, 'longTenure', 'yes'); await pick(page, 'freelancers', 'no');
    await page.click('a[data-act="next"]'); await page.waitForSelector('form[data-form="step-3"]');
    await page.locator('input[name="q-sales"][value="b2c"]').check(); await page.locator('input[name="q-sales"][value="online"]').check();
    await pick(page, 'ecomTx', 'under50'); await pick(page, 'customerPI', 'yes'); await pick(page, 'cctv', 'yes'); await pick(page, 'piOutsource', 'no');
    await page.click('a[data-act="next"]'); await page.waitForSelector('.answer-card');
    const n = await page.locator('.answer-card').count();
    const cards = await page.locator('.answer-card').all();
    for (let i = 0; i < cards.length; i += 1) await cards[i].locator(`input[value="${['done', 'no', 'partial', 'unknown'][i % 4]}"]`).check();
    assert((await page.locator('#check-count').innerText()) === `응답 ${n} / ${n}`, '응답 카운터');
    assert(await noHScroll(page), '이행 점검 가로 스크롤');
    if (w === 390) await page.screenshot({ path: join(SHOTS, 'check-390.png'), fullPage: true });
    await page.click('a[data-act="to-result"]');
    if (page.url().includes('/extra')) await page.click('a[href="/result"]');
    await page.waitForSelector('#item-list');
    assert(!page.url().includes('#') && page.url().endsWith('/result'), `주소에 # 없음: ${page.url()}`);
    assert(await noHScroll(page), '결과 가로 스크롤');
    const btns = await page.$$eval('.btn, .tab, .chip-body', (els) => els.filter((e) => e.offsetParent).map((e) => e.getBoundingClientRect().height));
    assert(btns.every((hh) => hh >= 43.5), `터치 영역 44px 미만 ${Math.min(...btns)}`);
    await page.screenshot({ path: join(SHOTS, `result-${w}.png`), fullPage: true });
    assert(!errors.length, errors.join('|')); await ctx.close();
  });
}

// 3. 결과 수치 = 뷰모델
await step('결과 KPI·탭 건수 = 뷰모델(필터는 집계 불변)', async () => {
  const answers = answersFor(ids);
  const { page, ctx, errors } = await openWith(browser, BASE, { profile: PROFILES.saas, answers });
  const m = buildModel({ rules: rulesFile.rules, rulesetVersion: rulesFile.rulesetVersion, questions, excerpts, profile: PROFILES.saas, answers, today: '2026-11-30' });
  const kpis = await page.$$eval('.kpi-v', (els) => els.map((e) => parseInt(e.textContent, 10)));
  const c = m.counts;
  assert(JSON.stringify(kpis) === JSON.stringify([c.A, c.C, c.P, c.N, c.U, c.D, c.review, c.recommended]), `KPI ${kpis} vs ${[c.A, c.C, c.P, c.N, c.U, c.D, c.review, c.recommended]}`);
  for (const g of ['urgent', 'next', 'check', 'good', 'deep', 'recommended', 'notApplicable']) {
    const n = await page.locator(`#tab-${g} .tab-n`).innerText();
    assert(Number(n) === m.groups[g].length, `탭 ${g}`);
  }
  await page.click('#tab-check'); assert(await page.locator('#item-list .item').count() === m.groups.check.length, '확인 필요 목록 수');
  await page.fill('#f-search', '개인정보'); await page.waitForTimeout(100);
  const after = await page.$$eval('.kpi-v', (els) => els.map((e) => parseInt(e.textContent, 10)));
  assert(JSON.stringify(after) === JSON.stringify(kpis), '검색이 KPI를 바꿈');
  await page.fill('#f-search', 'zzzz없는항목'); assert(await page.locator('#item-list .empty').count() === 1, '빈 검색 안내');
  assert(!errors.length, errors.join('|')); await ctx.close();
});

// 4. 결과 화면에서 응답 바꾸기 → 재계산
await step('결과 카드에서 응답 수정 → KPI 재계산', async () => {
  const { page, ctx } = await openWith(browser, BASE, { profile: PROFILES.rest3, answers: answersFor(ids, ['done']) });
  const before = await page.$$eval('.kpi-v', (els) => els.map((e) => parseInt(e.textContent, 10)));
  await page.click('#tab-good'); const first = page.locator('#item-list .item').first();
  await first.locator('.item-d > summary').click(); await first.locator('.answer-inline label.chip-no').click();
  await page.waitForTimeout(150);
  const after = await page.$$eval('.kpi-v', (els) => els.map((e) => parseInt(e.textContent, 10)));
  assert(after[1] === before[1] - 1 && after[3] === before[3] + 1, `C/N 변화 ${before} → ${after}`);
  await ctx.close();
});

// 5. CSV 다운로드 정합
await step('CSV 다운로드: 규칙ID·건수 = 화면', async () => {
  const answers = answersFor(ids);
  const { page, ctx } = await openWith(browser, BASE, { profile: PROFILES.max, answers });
  await page.evaluate(() => { const orig = HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click = function c() { if (this.dataset.csv) window.__dlName = this.download; return orig.call(this); }; });
  const [dl] = await Promise.all([page.waitForEvent('download'), page.click('[data-act="csv"]')]);
  const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul' }).format(new Date());
  const name = await page.evaluate(() => window.__dlName);
  assert(name === `${reportFileBase(PROFILES.max.companyName, today)}.csv`, `CSV 파일명 ${name}`);
  assert(name.startsWith('대표님필수의무체크_주식회사_아주긴') && name.endsWith(`_${today}.csv`), `진단명_기업명_일자 ${name}`);
  const text = readFileSync(await dl.path(), 'utf8');
  const m = buildModel({ rules: rulesFile.rules, rulesetVersion: rulesFile.rulesetVersion, questions, excerpts, profile: PROFILES.max, answers, today: '2026-11-30' });
  const expected = m.items.filter((x) => x.group !== 'notApplicable');
  const lines = text.trim().split('\r\n').slice(2);
  assert(lines.length === expected.length, `CSV 행 ${lines.length} vs ${expected.length}`);
  for (const x of expected) assert(text.includes(x.id), x.id);
  assert(text.startsWith('\uFEFF'), 'BOM');
  await ctx.close();
});

// 6. 인쇄·공유·초기화 버튼 실작동
await step('PDF 버튼 → print 호출·보고서 DOM 생성 / 공유 → 링크 복사 / 초기화', async () => {
  const { page, ctx } = await openWith(browser, BASE, { profile: PROFILES.rest3, answers: answersFor(ids) });
  await ctx.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.evaluate(() => { window.__printed = 0; window.print = () => { window.__printed += 1; window.__printTitle = document.title; }; Object.defineProperty(navigator, 'share', { value: undefined, configurable: true }); });
  assert(await page.locator('[data-act="print"]').count() === 2, 'PDF 버튼 상단·하단 2개');
  await page.locator('[data-act="print"]').last().click(); await page.waitForFunction(() => window.__printed === 1);
  const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul' }).format(new Date());
  const pt = await page.evaluate(() => window.__printTitle);
  assert(pt === reportFileBase(PROFILES.rest3.companyName, today), `PDF 파일명(문서 제목) ${pt}`);
  assert(await page.locator('#print-root .report .p-sec').count() >= 6, '보고서 섹션');
  await page.click('[data-act="share"]'); await page.waitForTimeout(200);
  const clip = await page.evaluate(() => navigator.clipboard.readText());
  assert(clip.startsWith('http') && !clip.includes('result') && !clip.includes('식당'), `공유 링크 ${clip}`);
  page.once('dialog', (d) => d.accept());
  await page.click('[data-act="reset"]'); await page.waitForFunction(() => location.hash === '');
  assert(await page.evaluate((k) => localStorage.getItem(k), STORE_KEY) === null, '저장 삭제');
  await ctx.close();
});

// 7. 키보드
await step('키보드: CTA 진입·라디오 선택·탭 화살표 이동·포커스 표시', async () => {
  const { page, ctx } = await fresh(1280);
  await page.keyboard.press('Tab'); await page.keyboard.press('Tab');
  let found = false;
  for (let i = 0; i < 8 && !found; i += 1) { if (await page.evaluate(() => document.activeElement?.dataset?.act === 'start')) found = true; else await page.keyboard.press('Tab'); }
  assert(found, 'CTA에 Tab으로 도달'); await page.keyboard.press('Enter'); await page.waitForSelector('form[data-form="step-1"]');
  await page.focus('input[name="q-stage"][value="pre"]'); await page.keyboard.press('Space');
  assert(await page.locator('input[name="q-stage"][value="pre"]').isChecked(), '스페이스 선택');
  const outline = await page.evaluate(() => getComputedStyle(document.activeElement.nextElementSibling).outlineStyle);
  assert(outline !== 'none', '포커스 표시'); await ctx.close();
  const r = await openWith(browser, BASE, { profile: PROFILES.saas, answers: {} });
  await r.page.focus('#tab-urgent'); await r.page.keyboard.press('ArrowRight');
  assert(await r.page.evaluate(() => document.activeElement.id) === 'tab-next', '탭 화살표'); await r.ctx.close();
});

// 8. 새로고침·뒤로가기·저장
await step('저장 끔: 새로고침하면 답변 없음 / 저장 켬: 유지 / 30일 지난 저장은 삭제', async () => {
  const { page, ctx } = await fresh(390, 'step/1');
  await pick(page, 'stage', 'operating'); await page.reload(); await page.waitForSelector('form[data-form="step-1"]');
  assert(!(await page.locator('input[name="q-stage"][value="operating"]').isChecked()), '저장 끔인데 유지됨');
  await page.check('#save-local'); await pick(page, 'stage', 'operating'); await page.reload(); await page.waitForSelector('form[data-form="step-1"]');
  assert(await page.locator('input[name="q-stage"][value="operating"]').isChecked(), '저장 켬인데 사라짐');
  await page.goBack(); await page.waitForTimeout(200); await ctx.close();
  const ctx2 = await browser.newContext(); await ctx2.addInitScript(([k]) => localStorage.setItem(k, JSON.stringify({ savedAt: Date.now() - 31 * 864e5, profile: { stage: 'operating' }, answers: {} })), [STORE_KEY]);
  const p2 = await ctx2.newPage(); await p2.goto(`${BASE}step/1`); await p2.waitForSelector('form[data-form="step-1"]');
  assert(!(await p2.locator('input[name="q-stage"][value="operating"]').isChecked()) && (await p2.evaluate((k) => localStorage.getItem(k), STORE_KEY)) === null, '만료 저장 삭제');
  await ctx2.close();
});

await step('답 없이 결과 주소로 들어오면 1단계로 안내', async () => {
  const { page, ctx } = await fresh(390, 'result');
  await page.waitForSelector('form[data-form="step-1"]'); await ctx.close();
});

// 9. 보안·오류
await step('XSS: 회사명에 HTML을 넣어도 텍스트로만 표시', async () => {
  const evil = '<img src=x onerror="window.__x=1">';
  const { page, ctx } = await openWith(browser, BASE, { profile: { ...PROFILES.rest3, companyName: evil }, answers: {} });
  await page.evaluate(() => window.__beconicPrepareReport());
  assert(await page.evaluate(() => !window.__x && !document.querySelector('img[src="x"]')), 'XSS 실행됨');
  assert((await page.locator('.eyebrow').first().innerText()).includes('<img'), '텍스트 표시'); await ctx.close();
});

await step('규칙 데이터 로드 실패 → 결과를 만들지 않고 안내', async () => {
  const ctx = await browser.newContext(); const page = await ctx.newPage();
  await page.route('**/data/rules/rules.json', (r) => r.fulfill({ status: 500, body: 'x' }));
  await page.goto(BASE); await page.waitForFunction(() => document.getElementById('app').getAttribute('aria-busy') === 'false');
  assert((await page.locator('h1').innerText()).includes('불러오지 못했어요'), '오류 안내'); await ctx.close();
});

await step('외부 전송 없음: 진단 중 다른 출처 요청 0건', async () => {
  const ctx = await browser.newContext(); const page = await ctx.newPage(); const ext = [];
  page.on('request', (r) => { if (!r.url().startsWith(BASE.replace(/\/$/, '')) && !r.url().startsWith('data:') && !r.url().startsWith('blob:')) ext.push(r.url()); });
  await page.goto(`${BASE}step/1`); await page.waitForSelector('form[data-form="step-1"]'); await pick(page, 'stage', 'operating');
  await page.goto(`${BASE}result`); await page.waitForTimeout(300);
  assert(!ext.length, ext.join(', ')); await ctx.close();
});

await step('렌더된 화면 문구 금칙어 없음(NFKC·공백 제거)', async () => {
  const { page, ctx } = await openWith(browser, BASE, { profile: PROFILES.max, answers: answersFor(ids) });
  await page.evaluate(() => { document.querySelectorAll('details').forEach((d) => { d.open = true; }); return window.__beconicPrepareReport(); });
  const t = await page.evaluate(() => document.body.innerText + [...document.querySelectorAll('[aria-label],[alt],title,meta[content]')].map((e) => e.getAttribute('aria-label') || e.getAttribute('alt') || e.getAttribute('content') || e.textContent).join(' '));
  const flat = t.normalize('NFKC').replace(/\s+/g, '');
  // 법령 원문 인용(blockquote)은 변조하지 않으므로 제외하지 않고 검사 — 원문에 해당 어휘가 있으면 별도 판단
  assert(!/무료/.test(flat), '한글 금칙어'); assert(!/\bfree\b/i.test(t), '영문 금칙어'); await ctx.close();
});

await step('접근성 기본: 모든 입력에 이름, 이미지 alt, 단일 h1, lang', async () => {
  for (const hash of ['', 'step/1', 'step/2', 'step/3', 'check', 'deep', 'result', 'method']) {
    const { page, ctx } = await openWith(browser, BASE, { profile: PROFILES.rest3, answers: answersFor(ids), hash });
    const r = await page.evaluate(() => ({
      h1: document.querySelectorAll('#app h1').length,
      unnamed: [...document.querySelectorAll('#app input, #app select, #app button')].filter((el) => {
        if (el.type === 'radio' || el.type === 'checkbox') return !el.closest('label') && !el.labels?.length;
        return !(el.labels?.length || el.getAttribute('aria-label') || el.textContent.trim());
      }).length,
      noAlt: [...document.querySelectorAll('img')].filter((i) => !i.hasAttribute('alt')).length,
      lang: document.documentElement.lang
    }));
    assert(r.h1 === 1, `${hash} h1 ${r.h1}`); assert(r.unnamed === 0, `${hash} 이름 없는 입력 ${r.unnamed}`); assert(r.noAlt === 0, `${hash} alt`); assert(r.lang === 'ko', 'lang');
    await ctx.close();
  }
});

await step('이행 질문 수 = 적용 항목 수(기본 + 심화 = 전체, 엔진과 동일)', async () => {
  const { page, ctx } = await openWith(browser, BASE, { profile: PROFILES.saas, answers: {}, hash: 'check' });
  const basicN = complianceQueue(rulesFile.rules, PROFILES.saas, 'basic').length; const deepN = complianceQueue(rulesFile.rules, PROFILES.saas, 'deep').length;
  assert(await page.locator('.answer-card').count() === basicN, '기본진단 질문 수');
  assert(basicN + deepN === complianceQueue(rulesFile.rules, PROFILES.saas).length, '기본+심화=전체');
  assert((await page.locator('.tier-note').innerText()).includes(`${deepN}개`), '심화 안내 문구');
  await page.goto(`${BASE}deep`); await page.waitForFunction(() => document.getElementById('app').getAttribute('aria-busy') === 'false');
  assert(await page.locator('.answer-card').count() === deepN, '심화 질문 수'); await ctx.close();
});

await step('이행 점검: 클릭하면 다음 미응답 문항으로 이동, 키보드 화살표는 이동 안 함', async () => {
  const { page, ctx, errors } = await openWith(browser, BASE, { profile: PROFILES.rest3, answers: {}, hash: 'check', width: 390 });
  const ids = await page.$$eval('.answer-card', (els) => els.map((e) => e.id));
  await page.locator(`#${ids[0]} label.chip-done`).click();
  await page.waitForFunction((id) => document.activeElement?.closest('.answer-card')?.id === id, ids[1], { timeout: 3000 });
  await page.waitForFunction((id) => { const t = document.getElementById(id).getBoundingClientRect().top; return t >= 0 && t < 500; }, ids[1], { timeout: 3000 }).catch(() => {});
  const box = await page.locator(`#${ids[1]}`).boundingBox();
  assert(box.y >= 0 && box.y < 500, `다음 문항이 화면 안에 보임 y=${box.y}`);
  assert(await page.locator(`#${ids[0]}.is-answered`).count() === 1, '응답 표시');
  // 키보드: 화살표로 답을 바꿔도 포커스는 그 문항에 머문다
  await page.locator(`#${ids[1]} input[value="done"]`).focus(); await page.keyboard.press('ArrowRight'); await page.waitForTimeout(500);
  const kbAt = await page.evaluate(() => document.activeElement?.closest('.answer-card')?.id || document.activeElement?.tagName);
  assert(kbAt === ids[1], `키보드 선택 시 이동하지 않음: ${kbAt} vs ${ids[1]}`);
  // 마지막 문항까지 답하면 결과 보기 버튼으로
  for (const id of ids.slice(2)) await page.locator(`#${id} label.chip-done`).click();
  await page.waitForFunction(() => document.activeElement?.dataset?.act === 'to-result', null, { timeout: 3000 });
  assert(!errors.length, errors.join('|')); await ctx.close();
});

await step('업종 세부 질문: 교육 → 학원 형태·유아 교습 질문이 나오고 문항 수 안내가 바뀜', async () => {
  const { page, ctx, errors } = await openWith(browser, BASE, { profile: { stage: 'operating', entity: 'individual' }, answers: {}, hash: 'step/1', width: 390 });
  const before = await page.locator('.q-count').innerText();
  await page.locator('input[name="q-industry"][value="education"]').check();
  await page.waitForSelector('#fs-eduType');
  await page.locator('input[name="q-eduType"][value="academy"]').check();
  await page.waitForSelector('#fs-eduMinors');
  const after = await page.locator('.q-count').innerText();
  assert(before !== after && /이행 점검 기본 \d+개/.test(after), `문항 수 안내 갱신: ${before} → ${after}`);
  assert(await page.locator('#fs-svcType').count() === 0, '다른 업종 질문 숨김');
  assert(await noHScroll(page), '가로 스크롤');
  assert(!errors.length, errors.join('|')); await ctx.close();
});

await step('도소매 취급 품목: 여러 개 선택·"해당 없음"은 단독 선택', async () => {
  const { page, ctx, errors } = await openWith(browser, BASE, { profile: { stage: 'operating', entity: 'individual', industry: 'retail_ecom' }, answers: {}, hash: 'step/1', width: 390 });
  await page.waitForSelector('#fs-retailItems');
  await page.locator('input[name="q-retailItems"][value="hfood"]').check();
  await page.locator('input[name="q-retailItems"][value="tobacco"]').check();
  let st = await page.evaluate(() => JSON.parse(localStorage.getItem('beconic-l4-draft-v1') || 'null'));
  await page.locator('input[name="q-retailItems"][value="none"]').check();
  const checked = await page.$$eval('input[name="q-retailItems"]:checked', (els) => els.map((e) => e.value));
  assert(JSON.stringify(checked) === '["none"]', `해당 없음 단독 ${checked}`);
  await page.locator('input[name="q-retailItems"][value="meddev"]').check();
  const c2 = await page.$$eval('input[name="q-retailItems"]:checked', (els) => els.map((e) => e.value));
  assert(JSON.stringify(c2) === '["meddev"]', `품목 고르면 해당 없음 해제 ${c2}`);
  assert(await noHScroll(page), '가로 스크롤'); void st;
  assert(!errors.length, errors.join('|')); await ctx.close();
});

await step('면책 안내: 결과 상단 요약·하단 전문(기준일 표기), 진단 방법 화면', async () => {
  const { page, ctx, errors } = await openWith(browser, BASE, { profile: PROFILES.rest3, answers: answersFor(ids) });
  assert((await page.locator('.self-note').innerText()).includes('대신하지 않'), '상단 요약');
  const txt = await page.locator('#disclaimer').innerText();
  assert(txt.includes('면책 안내') && txt.includes(excerpts.generatedAt) && txt.includes('책임은 이용자에게'), '전문·기준일');
  await page.click('[data-act="to-disclaimer"]'); await page.waitForTimeout(200);
  assert(page.url().endsWith('/result'), '주소에 # 없음');
  await page.goto(`${BASE}method`); await page.waitForFunction(() => document.getElementById('app').getAttribute('aria-busy') === 'false');
  assert(await page.locator('#disclaimer').count() === 1, '진단 방법 화면');
  assert(!errors.length, errors.join('|')); await ctx.close();
});

await step('PDF 샘플 보기: 홈 버튼·예시 카드 링크(새 창), 파일 응답 PDF', async () => {
  const { page, ctx, errors } = await fresh(390);
  const links = await page.$$eval('a[href="/assets/sample-report.pdf"]', (els) => els.map((e) => [e.target, e.rel, e.textContent.trim()]));
  assert(links.length >= 2 && links.every(([t, r]) => t === '_blank' && r.includes('noopener')), `링크 ${JSON.stringify(links)}`);
  assert(links.some(([, , t]) => t === 'PDF 샘플 보기'), '히어로 버튼');
  assert(await page.locator('.hero a.hero-link[href="/method"]').isVisible(), '휴대폰에서도 진단 방법 링크 보임');
  const res = await page.request.get(`${BASE}assets/sample-report.pdf`);
  assert(res.status() === 200 && (res.headers()['content-type'] || '').includes('pdf') && (await res.body()).length > 100000, `응답 ${res.status()} ${res.headers()['content-type']}`);
  const btn = await page.locator('.hero .cta-row').boundingBox();
  assert(await noHScroll(page) && btn.width <= 390, '히어로 버튼 줄 넘침');
  assert(!errors.length, errors.join('|')); await ctx.close();
});

await step('홈: 다른 도구 비교표(창업 준비 가이드 새 창 링크), 모바일 카드형', async () => {
  const { page, ctx } = await fresh(390);
  assert(await page.locator('#cmp-title').count() === 1, '비교 섹션');
  const a = page.locator('.cmp-table a[href^="https://beconic-diagnosis-pre-startup"]');
  assert(await a.getAttribute('target') === '_blank' && (await a.getAttribute('rel')).includes('noopener'), '새 창·noopener');
  assert(await page.locator('.cmp-table thead').evaluate((el) => el.getBoundingClientRect().height <= 1), '모바일에서 표 머리 숨김(카드형)');
  assert(await noHScroll(page), '가로 스크롤'); await ctx.close();
});

await step('결과: 다음 진단 추천·MATCH 링크(입력값 미전달)·재진단 기록 비교·일정 파일', async () => {
  const answers = answersFor(ids, ['no']);
  const { page, ctx, errors } = await openWith(browser, BASE, { profile: PROFILES.rest3, answers });
  const codes = await page.$$eval('.next-grid a', (els) => els.map((e) => e.dataset.next));
  assert(JSON.stringify(codes) === JSON.stringify(['L1', 'M6', 'MATCH']), `추천 ${codes}`);
  const hrefs = await page.$$eval('.next-grid a, a[href*="grant-matching"]', (els) => els.map((e) => [e.href, e.target, e.rel]));
  assert(hrefs.every(([u, t, r]) => u.startsWith('https://') && t === '_blank' && r.includes('noopener')), '새 창·noopener');
  assert(hrefs.every(([u]) => !decodeURIComponent(u).includes('가상')), '회사명 미전달');
  // 기록 켜기 → 지난 기록과 비교
  await page.evaluate(() => localStorage.setItem('beconic-l4-history-v1', JSON.stringify({ on: true, list: [] })));
  await page.locator('input[data-act="toggle-history"]').check();
  await page.waitForTimeout(150);
  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('beconic-l4-history-v1')));
  assert(stored.on && stored.list.length === 1 && !JSON.stringify(stored).includes('가상 식당'), '기록 1건·회사명 없음');
  // 90일 전 기록을 넣고 다시 열면 비교가 보임
  const prev = { ...stored.list[0], date: '2026-09-01', counts: { ...stored.list[0].counts, C: 0 }, confirm: 0, status: Object.fromEntries(Object.keys(stored.list[0].status).map((k) => [k, 'no'])) };
  await page.evaluate((v) => localStorage.setItem('beconic-l4-history-v1', JSON.stringify(v)), { on: true, list: [prev] });
  await page.reload(); await page.waitForFunction(() => document.getElementById('app').getAttribute('aria-busy') === 'false');
  assert((await page.locator('.hist-lead').innerText()).includes('2026-09-01'), '지난 진단 날짜');
  // 끄면 바로 삭제
  await page.locator('input[data-act="toggle-history"]').uncheck(); await page.waitForTimeout(150);
  assert(await page.evaluate(() => localStorage.getItem('beconic-l4-history-v1')) === null, '끄면 삭제');
  // 재진단 일정 파일
  await page.evaluate(() => { const o = HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click = function c() { if (this.dataset.ics) window.__ics = this.download; return o.call(this); }; });
  const [dl] = await Promise.all([page.waitForEvent('download'), page.click('[data-act="ics"]')]);
  const name = await page.evaluate(() => window.__ics);
  assert(/^대표님필수의무체크_재진단_\d{4}-\d{2}-\d{2}\.ics$/.test(name), `ics 이름 ${name}`);
  const body = readFileSync(await dl.path(), 'utf8'); assert(body.includes('BEGIN:VEVENT') && !body.includes('가상'), 'ics 내용');
  assert(await noHScroll(page), '가로 스크롤');
  assert(!errors.length, errors.join('|')); await ctx.close();
});

await step('질문 문구: 일반 직원 질문은 긍정형, 부정형 의무 질문 없음', async () => {
  const fam = questions.find((q) => q.id === 'familyOnly');
  assert(fam.label === '가족이 아닌 일반 직원이 있나요?' && fam.options[0].value === 'no' && fam.options[0].label === '있어요', '일반 직원 질문');
  const texts = rulesFile.rules.flatMap((r) => [r.question.text, ...Object.values(r.question.variants || {}).map((v) => (typeof v === 'string' ? v : v.text))]);
  const bad = texts.filter((t) => /(않나요|안 하나요|없나요)\??$/.test(t) || /인가요\?$/.test(t));
  assert(!bad.length, `"했어요/안 했어요"와 맞지 않는 질문형: ${bad.join(' | ')}`);
});

await step('기본진단만 답한 결과 → 심화 배너 → 심화 점검 → 결과 갱신', async () => {
  const basicIds = complianceQueue(rulesFile.rules, PROFILES.rest3, 'basic').map((r) => r.id);
  const answers = Object.fromEntries(basicIds.map((id) => [id, 'done']));
  const { page, ctx, errors } = await openWith(browser, BASE, { profile: PROFILES.rest3, answers, width: 390 });
  const m = buildModel({ rules: rulesFile.rules, rulesetVersion: rulesFile.rulesetVersion, questions, excerpts, profile: PROFILES.rest3, answers, today: '2026-11-30' });
  assert(m.counts.D > 0 && m.counts.U === 0, `시나리오 D=${m.counts.D} U=${m.counts.U}`);
  const kpis = await page.$$eval('.kpi-v', (els) => els.map((e) => parseInt(e.textContent, 10)));
  assert(kpis[5] === m.counts.D, `KPI 심화 미점검 ${kpis[5]} vs ${m.counts.D}`);
  assert(await page.locator('.deep-banner').isVisible(), '심화 배너');
  assert(await noHScroll(page), '배너 가로 스크롤');
  await page.screenshot({ path: join(SHOTS, 'result-basic-390.png'), fullPage: false });
  await page.click('.deep-banner a[href="/deep"]'); await page.waitForSelector('.answer-card');
  assert(page.url().endsWith('/deep'), '심화 경로');
  const cards = await page.locator('.answer-card').all();
  for (const card of cards) await card.locator('input[value="done"]').check();
  assert(await noHScroll(page), '심화 가로 스크롤');
  await page.screenshot({ path: join(SHOTS, 'deep-390.png'), fullPage: false });
  await page.click('a[data-act="to-result"]'); await page.waitForSelector('#item-list');
  const after = await page.$$eval('.kpi-v', (els) => els.map((e) => parseInt(e.textContent, 10)));
  assert(after[5] === 0 && after[1] === after[0], `심화 후 D=0·전부 했어요 ${after}`);
  assert(await page.locator('.deep-banner.is-done').count() === 1, '심화 완료 배너');
  assert(!errors.length, errors.join('|')); await ctx.close();
});

await step('Pretendard 글꼴 실제 로드·적용(화면)', async () => {
  const { page, ctx } = await fresh(1280);
  await page.evaluate(() => document.fonts.ready);
  const r = await page.evaluate(() => ({ check: document.fonts.check('700 16px "Pretendard Variable"', '가나다'), loaded: [...document.fonts].filter((f) => f.family.includes('Pretendard') && f.status === 'loaded').length, family: getComputedStyle(document.body).fontFamily }));
  assert(r.check && r.loaded > 0 && r.family.startsWith('"Pretendard Variable"'), JSON.stringify(r)); await ctx.close();
});

await step('헤더 진단명·주소 # 없음·딥링크 새로고침', async () => {
  const { page, ctx } = await openWith(browser, BASE, { profile: PROFILES.rest3, answers: answersFor(ids), hash: 'result' });
  assert((await page.locator('.brand-t b').innerText()) === '대표님 필수의무 체크', '헤더 진단명');
  await page.reload(); await page.waitForSelector('#item-list');
  assert(page.url().endsWith('/result'), '새로고침 후 결과 유지');
  await page.goBack(); await page.waitForTimeout(200); await ctx.close();
  const c2 = await browser.newContext(); const p2 = await c2.newPage(); await p2.goto(`${BASE}#/method`); await p2.waitForFunction(() => document.getElementById('app').getAttribute('aria-busy') === 'false');
  assert(!p2.url().includes('#') && p2.url().endsWith('/method'), `예전 #/ 주소 전환: ${p2.url()}`); await c2.close();
});

await step('결과: 공식 기관 URL 표기·성장 단계 인포그래픽', async () => {
  const { page, ctx } = await openWith(browser, BASE, { profile: PROFILES.rest3, answers: answersFor(ids) });
  const ag = await page.$$eval('.agency-grid a', (els) => els.map((a) => ({ href: a.href, url: a.querySelector('.ag-url').textContent })));
  assert(ag.length >= 3 && ag.every((a) => a.href.startsWith('https://') && a.href.includes(a.url.split('/')[0])), JSON.stringify(ag.slice(0, 2)));
  assert(await page.locator('.gb .gb-col').count() >= 3 && await page.locator('.gm-stage').count() >= 3 && (await page.locator('.gb').getAttribute('aria-label')).includes('누적'), '성장 단계 시각화');
  await ctx.close();
});

await step('모바일 헤더 한 줄(320·360·390px): 진단명·전화·진단 시작이 줄바꿈되지 않음', async () => {
  for (const w of [320, 360, 390]) {
    const { page, ctx } = await fresh(w);
    const r = await page.evaluate(() => ({
      hdr: document.querySelector('.top-in').getBoundingClientRect().height,
      nav: [...document.querySelectorAll('.nav a')].filter((a) => a.offsetParent).map((a) => a.getBoundingClientRect().height),
      brand: document.querySelector('.brand-t b').getBoundingClientRect().height
    }));
    assert(r.hdr <= 64 && r.nav.every((hh) => hh <= 48) && r.brand <= 24, `${w}px ${JSON.stringify(r)}`);
    assert(await page.locator('.nav-call').getAttribute('aria-label') === '상담전화 02-6124-5960', '전화 버튼 이름');
    await ctx.close();
  }
});

await step('업종별 질문 문구: 음식점은 알바·주방, 건설은 일용직 문장', async () => {
  const a = await openWith(browser, BASE, { profile: { ...PROFILES.rest3, industry: 'food_service' }, answers: {}, hash: 'check' });
  assert((await a.page.locator('#card-HR-001 .answer-q').innerText()).includes('알바'), '음식점 문구'); await a.ctx.close();
  const b = await openWith(browser, BASE, { profile: { ...PROFILES.rest3, industry: 'construction', foodType: undefined, employees: '5-9' }, answers: {}, hash: 'check' });
  assert((await b.page.locator('#card-HR-001 .answer-q').innerText()).includes('일용직'), '건설 문구'); await b.ctx.close();
});

await browser.close();
writeFileSync(join(OUT, 'qa-summary.json'), JSON.stringify({ date: new Date().toISOString(), base: BASE, pass: results.filter((r) => r.ok).length, fail, results }, null, 1));
console.log(`\nE2E ${results.length}개 중 통과 ${results.length - fail}, 실패 ${fail}`);
process.exit(fail ? 1 : 0);
