/* global ESG -- page.evaluate 안에서 앱 테스트 훅(window.ESG)을 호출 */
// BECONIC ESG 경영준비도 진단 QA — 실제 Chromium으로 엔진 원칙·사용자 플로우·레드팀 회귀·이어하기·위임·인쇄·모바일·A4 PDF를 확인한다.
// 실행: node esg/tests/qa.mjs [baseUrl]   (baseUrl 생략 시 esg/index.html 을 file:// 로 연다)
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(here, 'out');
mkdirSync(OUT, { recursive: true });
const BASE = process.argv[2] || pathToFileURL(path.join(here, '..', 'index.html')).href;

const results = [];
const check = (name, pass, detail = '') => { results.push({ name, pass: !!pass, detail }); console.log(`${pass ? '✅' : '❌'} ${name}${detail ? ' — ' + detail : ''}`); };

const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
const errors = [];
const requests = [];
async function fresh(viewport = { width: 1280, height: 900 }) {
  const ctx = await browser.newContext({ viewport });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('request', (r) => requests.push(r.url()));
  await page.goto(BASE);
  return { ctx, page };
}
const PROFILE = { industry: '제조', size: '10~49인', mfg: '예', export: '아니오', big: '예', asked: '예', invest: '아니오' };
async function fillProfile(page, prof) {
  await page.click('#startBtn');
  for (const [k, v] of Object.entries(prof)) await page.click(`.chip[data-k="${k}"][data-v="${v}"]`);
  await page.click('#next');
}
// 질문을 끝까지 응답. ans(n) → 0~3 | 'u' | null(중단). k1(page) → 숫자 문항 처리
async function answerAll(page, ans, k1) {
  let n = 0;
  for (let i = 0; i < 40; i++) {
    if (await page.$('[data-mode]')) { await k1(page); const nx = await page.$('#nxt'); if (nx && await nx.isEnabled()) { await nx.click(); continue; } return 'k1-blocked'; }
    if (!(await page.$('.qhead'))) return 'done';
    const r = ans(n++); if (r === null) return 'stopped';
    await page.click(r === 'u' ? '.alt-btn[data-v="u"]' : `.opt[data-v="${r}"]`);
    await page.click('#nxt');
  }
  return 'loop';
}
const k1Bill = async (p) => { await p.click('[data-mode="bill"]'); await p.click('[data-bill="2"]'); };
const bodyText = (page) => page.locator('body').innerText();

// 1. 홈·표기
{
  const { ctx, page } = await fresh();
  const t = await bodyText(page);
  check('홈 렌더 · 시안 문구 없음', t.includes('진단 시작하기') && !/시안/.test(t));
  const co = await page.evaluate(() => ({ ver: ESG.APP_VERSION, cert: ESG.COMPANY.cert, mail: ESG.COMPANY.mail, tel: ESG.COMPANY.tel }));
  check('푸터: 회사 정보·인증번호·버전 = COMPANY·APP_VERSION', t.includes(co.cert) && t.includes(co.ver) && t.includes(co.mail) && t.includes(co.tel));
  const meta = await page.evaluate(() => ({ core: ESG.Q.filter((q) => !q.kind && !q.cond).length, cond: ESG.Q.filter((q) => q.cond).length, refs: ESG.Q.every((q) => q.r && q.r.length), docs: ESG.Q.filter((q) => !q.kind).every((q) => q.doc && q.s), w: Object.values(ESG.W).every((r) => r.reduce((a, b) => a + b, 0) === 100) }));
  check('문항 수: 핵심 18 · 조건부 6', meta.core === 18 && meta.cond === 6, JSON.stringify(meta));
  check('모든 문항에 참조 기준·준비 서류·짧은 이름', meta.refs && meta.docs);
  check('업종 가중치 합계 = 100 (10개 업종)', meta.w);
  const font = await page.evaluate(async () => { await document.fonts.ready; return { family: getComputedStyle(document.body).fontFamily, loaded: [...document.fonts].some((f) => /Pretendard/.test(f.family) && f.status === 'loaded'), btn: getComputedStyle(document.querySelector('.btn')).fontFamily }; });
  check('글꼴: Pretendard 지정·실제 로드·버튼 상속', /^"?Pretendard Variable/.test(font.family) && font.loaded && /Pretendard/.test(font.btn), font.loaded ? 'loaded' : 'not loaded');
  // 하드코딩 회귀: 화면·메타·패키지 표기가 설정값(RULES·SECTIONS·Q·APP_VERSION·SITE)과 일치
  const cfg = await page.evaluate(() => ({ qMin: ESG.Q.filter((q) => !q.kind && !q.cond).length, qMax: ESG.Q.filter((q) => !q.kind).length, nSec: ESG.SECTIONS.length, est: Math.ceil((ESG.Q.filter((q) => !q.kind).length + 1) * ESG.RULES.SEC_PER_Q / 60), nProf: 2 + ESG.YN.length, ver: ESG.APP_VERSION, site: ESG.SITE, name: ESG.APP_NAME, brand: ESG.COMPANY.brand,
    desc: document.querySelector('meta[name=description]').content, ogUrl: document.querySelector('meta[property="og:url"]').content, ogImg: document.querySelector('meta[property="og:image"]').content, head: document.querySelector('.brand .t').innerText }));
  check('시작 화면 수치 = 설정값(문항 수·섹션 수·소요 시간·기업정보 수)', t.includes(`${cfg.qMin}~${cfg.qMax}`) && t.includes(`${cfg.nSec}개 섹션`) && t.includes(`약 ${cfg.est}분`) && t.includes(`기업정보 ${cfg.nProf}가지`), JSON.stringify(cfg).slice(0, 80));
  check('메타 설명 문항 수 = 문항 데이터', cfg.desc.includes(`${cfg.qMin}~${cfg.qMax}`));
  check('og:url·og:image = SITE', cfg.ogUrl === cfg.site && cfg.ogImg.startsWith(cfg.site));
  const pkg = JSON.parse(readFileSync(path.join(here, '..', 'package.json'), 'utf8'));
  check('package.json 버전 = APP_VERSION', 'v' + pkg.version === cfg.ver, `${pkg.version} / ${cfg.ver}`);
  check('헤더 브랜드·이름 = COMPANY.brand·APP_NAME', cfg.head.includes(cfg.brand) && cfg.head.includes(cfg.name));
  const src = readFileSync(path.join(here, '..', 'index.html'), 'utf8');
  const script = src.slice(src.indexOf('<script>'), src.lastIndexOf('</script>'));
  const lines = script.split('\n').filter((l) => !/^const (COMPANY|TOOLS|APP_|SITE|RULES)|^\s*(tech|finance|growth):|^\s*addr:/.test(l));
  const bad = lines.filter((l) => /BECONIC|070-|02-6124|start@gven|7장/.test(l));
  check('스크립트에 회사명·연락처·잘못된 섹션 수 하드코딩 없음(설정 블록 제외)', bad.length === 0, bad.map((l) => l.trim().slice(0, 50)).join(' | '));
  await ctx.close();
}

// 2. 기본 플로우 → 10개 섹션 리포트
{
  const { ctx, page } = await fresh();
  await fillProfile(page, PROFILE);
  const st = await answerAll(page, (n) => [1, 0, 2, 1][n % 4], k1Bill);
  const t = await bodyText(page);
  check('전체 응답 후 리포트 생성', st === 'done' && !!(await page.$('#s10')), st);
  check('리포트 섹션 수 = SECTIONS(10) · 목차 버튼 일치', (await page.$$('.rsec')).length === 10 && (await page.$$('.rep-nav [data-jump]')).length === 10);
  check('리포트에 null·NaN·undefined 없음', !/\bnull\b|NaN|undefined/.test(t));
  const caps = await page.evaluate(() => { const R = ESG.analyze(); return { len: R.P.map((p) => p.length), proj: R.proj }; });
  check('Phase 용량 4/6/6/5 이하', caps.len.every((n, i) => n <= [4, 6, 6, 5][i]), caps.len.join('/'));
  check('점수 전망 단조 증가(감소 없음)', caps.proj.every((v, i) => !i || v >= caps.proj[i - 1]), caps.proj.join('→'));
  const g = await page.evaluate(() => ESG.analyze().risks.every((r) => r.grade === ESG.gradeOf(r.L, r.S)));
  const mt = await page.evaluate(() => { const tx = document.querySelector('details.fold').textContent; /* 접힌 상태에서도 내용 검사 */ const R = ESG.RULES; return { caps: tx.includes(R.CAPS.join('/')), expo: tx.includes(`× ${R.EXPO_W}`) && tx.includes(`${R.EXPO_TRIG}점`), pts: tx.includes(`관리 ${R.PTS[2]}`) && tx.includes(`잘 모르겠어요 ${R.UNKNOWN}`), risk: tx.includes(`${R.RISK.high} 이상`), valid: tx.includes(`${Math.round(R.VALID_RATIO * 100)}%`) }; });
  check('산출 방식 표 = RULES 상수', Object.values(mt).every(Boolean), JSON.stringify(mt));
  const evc = await page.evaluate(() => { const R = ESG.analyze(), E = ESG.RULES.EV, want = R.evidence >= E.high ? 'good' : R.evidence >= E.mid ? 'warn' : 'bad'; return document.querySelector('.kpis .kpi:nth-child(2) b').getAttribute('style').includes(`--${want}`); });
  check('증빙 신뢰도 색 = 해석 문장 기준(RULES.EV)', evc);
  check('리스크 등급 = 등급 규칙', g);
  check('리포트에 추천 후속 진단 섹션 없음', !(await page.$('.tools')) && !(await bodyText(page)).includes('추천 후속'));
  await page.screenshot({ path: path.join(OUT, 'report-desktop.png'), fullPage: true });
  // 이어하기: 새로고침 후 저장값
  await page.reload();
  check('새로고침 후 완료 진단 → 리포트 보기 안내', (await bodyText(page)).includes('최근 진단 리포트가 저장돼 있어요') && (await page.textContent('#resumeBtn')).includes('리포트 보기'));
  await page.click('#resumeBtn');
  check('이어하기 → 완료 진단은 리포트로', !!(await page.$('#s1')));
  // 인쇄: 참조 숨김, 산출 방식표 펼침, 인쇄 머리말
  await page.emulateMedia({ media: 'print' });
  await page.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
  const pr = await page.evaluate(() => ({ ref: [...document.querySelectorAll('.ref')].filter((e) => getComputedStyle(e).display !== 'none').length, fold: document.querySelector('details.fold').open, head: getComputedStyle(document.querySelector('.print-only')).display, top: getComputedStyle(document.querySelector('.top')).display, law: [...document.querySelectorAll('.ref-line')].filter((e) => getComputedStyle(e).display !== 'none').length }));
  check('인쇄: 참조 기준 제외 · 산출 방식표 포함 · 근거 법령 포함 · 머리말 표시', pr.ref === 0 && pr.fold && pr.head === 'block' && pr.top === 'none' && pr.law > 0, JSON.stringify(pr));
  const pp = await page.evaluate(() => ({
    url: [...document.querySelectorAll('.tool')].every((t) => { const c = getComputedStyle(t, '::after').content; return c === 'none' || c === 'normal' || c === '""'; }),
    tbl: [...document.querySelectorAll('.tbl')].every((t) => t.scrollWidth <= t.clientWidth + 1),
    phases: getComputedStyle(document.querySelector('.phases')).display === 'block',
    matrix: getComputedStyle(document.querySelector('#s3 .two')).gridTemplateColumns.split(' ').length === 1,
    plan90: getComputedStyle(document.querySelector('.plan90').closest('.card')).breakInside === 'auto',
    proj: (() => { const c = document.querySelector('#s8 .card.two'), n = c.querySelector('p.tiny'); return n.getBoundingClientRect().width > c.getBoundingClientRect().width * 0.8; })(),   // 점수 전망 설명은 카드 전체 폭(카드 높이 감소)
    tail: getComputedStyle(document.querySelector('footer.site')).breakBefore === 'avoid' && getComputedStyle(document.querySelector('#app > .disc')).breakBefore === 'avoid' }));   // 마지막 쪽에 푸터만 넘어가지 않게   // 90일 실행표는 행 단위로 나눔(빈 쪽 방지)
  check('인쇄: 추천 진단 주소 미표시 · 표 잘림 없음 · Phase 1열 · 매트릭스 세로 배치 · 90일 실행표 행 단위 분할 · 전망 설명 전체 폭 · 푸터 단독 쪽 방지', Object.values(pp).every(Boolean), JSON.stringify(pp));
  const pdf = await page.pdf({ path: path.join(OUT, 'report-a4.pdf'), format: 'A4', printBackground: true, preferCSSPageSize: true });
  const pages = (pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length;
  check('A4 PDF 생성', pages >= 3, `${pages}쪽`);
  await page.evaluate(() => window.dispatchEvent(new Event('afterprint')));
  await page.emulateMedia({ media: 'screen' });
  await ctx.close();
}

// 2-1. v2.3: 우선 과제 기한·완료 기준, 90일 실행표, 고객사 질의서 대응, 지원사업·상담 신청서, 응답 품질, 재진단 비교
{
  const { ctx, page } = await fresh();
  await fillProfile(page, PROFILE);
  await answerAll(page, (n) => [1, 0, 2, 1][n % 4], k1Bill);
  const v = await page.evaluate(() => ({
    top3: [...document.querySelectorAll('#s1 .act')].map((a) => a.textContent),
    plan: [...document.querySelectorAll('.plan90 tbody tr')].map((r) => [...r.cells].map((c) => c.textContent.trim())),
    scq: document.querySelectorAll('#s7 tbody tr').length, scqTxt: document.querySelector('#s7').textContent,
    progs: document.querySelectorAll('#s9 tbody tr').length, qc: document.querySelectorAll('.qc tbody tr').length,
    code: ESG.analyze().code, code2: ESG.analyze().code, cmp: !!document.querySelector('.cmp'), ics: !!document.querySelector('#ics') }));
  check('우선 실행 3가지: 담당·기한·완료 기준 표시', v.top3.length > 0 && v.top3.every((t) => /담당/.test(t) && /기한 \d{4}\.\d+\.\d+/.test(t) && t.includes('완료 기준')), v.top3.length + '개');
  const P = await page.evaluate(() => { const R = ESG.analyze(); return R.P[0].length + R.P[1].length; });
  check('90일 실행표 = Phase 1·2 과제 수 · 담당·기한·완료 기준·체크칸', v.plan.length === P && v.plan.every((c) => c.length === 6 && c[2] && /\d{4}\.\d+\.\d+/.test(c[3]) && c[4].length > 5 && c[5] === '☐'), `${v.plan.length}/${P}`);
  check('고객사 질의서 대응: 항목별 상태·답변 초안·근거', v.scq >= 7 && /제출 가능|보완 후 제출|준비 필요/.test(v.scqTxt) && v.scqTxt.includes('당사는') && v.scqTxt.includes('공급망 대응 K-ESG'), v.scq + '항목');
  check('지원사업 연계: 결과 기반 제도 유형 · 공고 확인 안내', v.progs >= 2 && (await page.textContent('#s9')).includes('공고'), v.progs + '건');
  check('응답 품질 점검 5항목 · 결과 코드 재계산 동일', v.qc === 5 && v.code === v.code2 && v.code.length >= 6, v.code);
  check('첫 진단: 비교 카드 없음 · 재진단 일정(.ics) 버튼', !v.cmp && v.ics);
  // 상담 신청서: 동의 없으면 차단, 동의 후 메일 작성
  await page.click('#consult');
  check('상담 신청서: 결과 기반 주제 자동 선택 · 동의 안내', (await page.$$('[data-topic][aria-pressed="true"]')).length >= 1 && (await page.textContent('#mBox')).includes('보유 기간'));
  await page.fill('#cName', '홍길동'); await page.fill('#cContact', '010-1234-5678');
  await page.click('[data-mb="0"]');
  check('상담 신청서: 동의 없으면 보내지 않음', (await page.textContent('#cErr')).includes('동의') && !(await page.$eval('#modal', (m) => m.hidden)));
  await page.click('[data-mb="1"]');
  check('상담 신청서: 동의 없으면 복사도 차단', (await page.textContent('#cErr')).includes('동의'));
  await page.check('#cAgree');
  const nav = page.waitForEvent('request', { predicate: (r) => r.url().startsWith('mailto:'), timeout: 3000 }).then((r) => r.url()).catch(() => '');
  await page.click('[data-mb="0"]');
  const mail = decodeURIComponent(await nav);
  check('상담 신청서: 동의 후 진단 요약·동의 기록 포함 메일 작성', (mail === '' && await page.$eval('#modal', (m) => m.hidden)) || (mail.includes('결과 코드') && mail.includes('동의: 예')), mail ? 'mailto' : 'modal closed');
  // 재진단 비교: 100일 전 기록을 넣고 다시 계산
  await page.evaluate(() => { const h = JSON.parse(localStorage.getItem('beconic_esg_hist') || '[]'); const cur = h[h.length - 1]; const old = { ...cur, t: Date.now() - 100 * 864e5, code: 'OLD', overall: cur.overall - 12, evidence: cur.evidence - 10, hi: cur.hi + 1, risks: [...cur.risks, 'R9'], docs: 10, dom: Object.fromEntries(Object.entries(cur.dom).map(([k, x]) => [k, x == null ? null : Math.max(0, x - 10)])) }; localStorage.setItem('beconic_esg_hist', JSON.stringify([old, cur])); });
  await page.click('[data-go="result"]');
  const c = await page.evaluate(() => { const el = document.querySelector('.cmp'); return el ? el.textContent : ''; });
  check('재진단: 지난 진단 대비 종합·영역·증빙·서류·리스크 변화와 해소 리스크', c.includes('+12') && c.includes('100일') && c.includes('해소된 리스크') && c.includes('개인정보 유출'), c.slice(0, 60));
  await page.click('[data-go="result"]');
  check('재진단: 같은 결과 다시 보기는 이력 중복 저장 안 함', (await page.evaluate(() => JSON.parse(localStorage.getItem('beconic_esg_hist')).length)) === 2);
  await page.click('#homeBtn');
  check('시작 화면: 완료 진단은 리포트 보기 + 누적 진단 횟수 안내(중복 카드 없음)', (await bodyText(page)).includes('누적 2회 진단') && !(await bodyText(page)).includes('지난 진단 기록이 있어요'));
  await ctx.close();
}
// 2-2. 일률 응답 경고 · 보안 헤더
{
  const { ctx, page } = await fresh();
  await fillProfile(page, PROFILE);
  await answerAll(page, () => 2, k1Bill);
  check('일률 응답(전부 같은 단계) → 응답 패턴 확인 경고', (await bodyText(page)).includes('응답 패턴 확인'));
  await page.click('#homeBtn'); await page.click('#sampleBtn');
  check('예시 리포트(K1 추정 포함): null·NaN·undefined 없음', !/\bnull\b|NaN|undefined/.test(await bodyText(page)));
  const toml = readFileSync(path.join(here, '..', 'netlify.toml'), 'utf8');
  check('보안 헤더: CSP connect-src none · HSTS · COOP · nosniff · frame DENY', /connect-src 'none'/.test(toml) && /Strict-Transport-Security/.test(toml) && /Cross-Origin-Opener-Policy/.test(toml) && /nosniff/.test(toml) && /X-Frame-Options = "DENY"/.test(toml));
  await ctx.close();
}

// 2-3. 1쪽 핵심 요약: 여러 응답 시나리오에서 A4 정확히 1쪽 · 전체 리포트와 같은 값 · 잘림 없음
{
  const big = { industry: '제조', size: '50~299인', mfg: '예', export: '예', big: '예', asked: '예', invest: '예' };
  const SC = [
    ['예시 리포트', null],
    ['혼합 응답 + 지난 진단', { prof: PROFILE, ans: (n) => [1, 0, 2, 1][n % 4], k1: k1Bill, hist: true }],
    ['최악(전부 미흡·노출 최대·긴 회사명)', { prof: big, ans: () => 0, k1: async (p) => { await p.click('[data-mode="none"]'); await p.click('[data-none="later"]'); }, co: '주식회사 아주아주긴이름의그린에너지정밀산업기술연구소' }],
    ['전부 체계(리스크·과제 없음)', { prof: big, ans: () => 3, k1: async (p) => { await p.click('[data-mode="exact"]'); await p.fill('#kwh', '50000'); } }],
    ['1인 기업', { prof: { industry: '서비스', size: '1인·프리랜서', mfg: '아니오', export: '아니오', big: '예', asked: '아니오', invest: '아니오' }, ans: () => 1, k1: k1Bill }],
  ];
  const fails = [];
  for (const [name, sc] of SC) {
    const { ctx, page } = await fresh();
    if (!sc) { await page.click('#sampleBtn'); }
    else {
      await page.click('#startBtn');
      if (sc.co) await page.fill('#co', sc.co);
      for (const [k, v] of Object.entries(sc.prof)) await page.click(`.chip[data-k="${k}"][data-v="${v}"]`);
      await page.click('#next');
      if (await page.$('#modal:not([hidden])')) await page.click('[data-mb="0"]');
      await answerAll(page, sc.ans, sc.k1);
      if (sc.hist) { await page.evaluate(() => { const h = JSON.parse(localStorage.getItem('beconic_esg_hist')); const c = h[h.length - 1]; localStorage.setItem('beconic_esg_hist', JSON.stringify([{ ...c, t: Date.now() - 90 * 864e5, code: 'O', overall: c.overall - 7 }, c])); }); await page.click('[data-go="result"]'); }
    }
    await page.emulateMedia({ media: 'print' });
    await page.setViewportSize({ width: 703, height: 1000 });   // A4(210mm) − 좌우 여백 24mm = 186mm ≈ 703px: 실제 인쇄 폭에서 잘림 측정
    await page.evaluate(() => { document.body.classList.add('op'); window.dispatchEvent(new Event('beforeprint')); });
    const v = await page.evaluate(() => {
      const R = ESG.analyze(), op = document.getElementById('onepage'), t = op.innerText, r = op.getBoundingClientRect();
      const vis = [...document.querySelectorAll('#app > *, header.top, footer.site')].filter((e) => e.id !== 'onepage' && getComputedStyle(e).display !== 'none').length;
      const clipped = [...op.querySelectorAll('*')].some((e) => e.getBoundingClientRect().bottom > r.bottom + 1 || e.getBoundingClientRect().right > r.right + 1);
      return { score: op.querySelector('.score b').textContent === String(R.overall), proj: t.includes(R.proj[4] + '점'), risks: op.querySelectorAll('.rk tr').length === Math.min(4, R.risks.length), top: op.querySelectorAll('.tp tbody tr').length === Math.min(3, R.P[0].length), scq: op.querySelectorAll('.qg span').length === document.querySelectorAll('#s7 tbody tr').length, code: t.includes(R.code), others: vis === 0, clipped, bad: /\bnull\b|NaN|undefined/.test(t), prev: !!document.querySelector('.cmp') === /지난 진단 \d+점 대비/.test(t) };
    });
    const pdf = await page.pdf({ path: path.join(OUT, `onepage-${SC.findIndex((x) => x[0] === name)}.pdf`), format: 'A4', printBackground: true, preferCSSPageSize: true });
    const pages = (pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length;
    const ok = pages === 1 && v.scq && v.score && v.proj && v.risks && v.top && v.code && v.others && !v.clipped && !v.bad && v.prev;
    if (!ok) fails.push(`${name}: ${pages}쪽 ${JSON.stringify(v)}`);
    await page.evaluate(() => window.dispatchEvent(new Event('afterprint')));
    if (await page.evaluate(() => document.body.classList.contains('op'))) fails.push(name + ': 인쇄 후 op 해제 안 됨');
    await ctx.close();
  }
  check(`1쪽 요약: ${SC.length}개 시나리오 A4 1쪽 · 점수·전망·리스크·과제·질의서·결과 코드 = 전체 리포트 · 잘림·다른 화면 섞임 없음`, fails.length === 0, fails.join(' || ') || SC.map((x) => x[0]).join(', '));
  // 상세 리포트 인쇄에는 1쪽 요약이 섞이지 않음
  const { ctx, page } = await fresh();
  await page.click('#sampleBtn'); await page.emulateMedia({ media: 'print' });
  check('상세 리포트 인쇄에 1쪽 요약 미포함 · 화면에서도 숨김', await page.$eval('#onepage', (e) => getComputedStyle(e).display === 'none'));
  await ctx.close();
}
// 3. 레드팀 회귀
{
  const base = { industry: '서비스', mfg: '아니오', export: '아니오', big: '아니오', asked: '아니오', invest: '아니오' };
  // 1인 기업 + 전부 아니오 → 선행 진단 안내 모달 → 그래도 진행
  let { ctx, page } = await fresh({ width: 390, height: 860 });
  await fillProfile(page, { ...base, size: '1인·프리랜서' });
  check('극초기 1인 기업 → 선행 진단 안내 모달', !(await page.$eval('#modal', (m) => m.hidden)));
  await page.click('[data-mb="0"]');
  await answerAll(page, () => 1, async (p) => { await p.click('[data-mode="none"]'); await p.click('[data-none="guide"]'); });
  let t = await bodyText(page);
  check('1인 기업: 사람·안전 영역 null 노출 없음', !/\bnull\b|NaN/.test(t) && t.includes('해당 없음'));
  check('1인 기업: 높음 없으면 단계적 관리 문장', t.includes('단계적으로 관리'));
  check('모바일 390px 가로 스크롤 없음', await page.evaluate(() => document.documentElement.scrollWidth <= 390));
  await page.screenshot({ path: path.join(OUT, 'report-mobile-solo.png'), fullPage: true });
  await ctx.close();
  // 전부 모름 → 리포트 미생성
  ({ ctx, page } = await fresh());
  await fillProfile(page, { ...base, size: '2~9인' });
  await answerAll(page, () => 'u', async (p) => { await p.click('[data-mode="none"]'); await p.click('[data-none="later"]'); });
  check('전부 모름 → 리포트 미생성', (await bodyText(page)).includes('응답이 부족해요'));
  await ctx.close();
  // 일부만 응답 → 리포트 미생성
  ({ ctx, page } = await fresh());
  await fillProfile(page, { ...base, size: '10~49인' });
  await answerAll(page, (n) => (n < 3 ? 0 : null), async () => {});
  await page.click('[data-go="result"]');
  check('일부 응답(3문항) → 리포트 미생성', (await bodyText(page)).includes('응답이 부족해요'));
  await ctx.close();
  // 전부 최고 + 실측 → 유지 문구, 탄소량
  ({ ctx, page } = await fresh());
  await fillProfile(page, { industry: '제조', size: '50~299인', mfg: '예', export: '예', big: '예', asked: '예', invest: '예' });
  await answerAll(page, () => 3, async (p) => { await p.click('[data-mode="exact"]'); await p.fill('#kwh', '50000'); });
  t = await bodyText(page);
  check('전부 최고 → 100점 · 유지 문구 · 모순 문장 없음', t.includes('100') && t.includes('유지하면서') && !/가장 취약한 곳/.test(t));
  check('실측 50,000kWh → 참고 탄소량 약 272tCO₂e', t.includes('약 272'));
  await ctx.close();
  // 비정상 kWh → 다음 버튼 비활성
  ({ ctx, page } = await fresh());
  await fillProfile(page, { ...base, size: '10~49인' });
  const st = await answerAll(page, () => 2, async (p) => { await p.click('[data-mode="exact"]'); await p.fill('#kwh', '999999999'); });
  check('월 9억 kWh 입력 → 진행 차단', st === 'k1-blocked');
  await ctx.close();
}

// 3-1. 긴 회사명 줄바꿈(320px): 낱말 중간에서 끊겨 1~2글자만 다음 줄로 넘어가지 않게 · 이름 원문 유지 · 이스케이프
{
  const { ctx, page } = await fresh();
  await page.setViewportSize({ width: 320, height: 640 });
  const NM = '주식회사 아주아주긴이름의그린에너지정밀산업기술연구소';
  await page.click('#startBtn'); await page.fill('#co', NM);
  for (const [k, v] of Object.entries(PROFILE)) await page.click(`.chip[data-k="${k}"][data-v="${v}"]`);
  await page.click('#next');
  await answerAll(page, () => 1, async (p) => { await p.click('[data-mode="bill"]'); await p.click('[data-bill="2"]'); });
  const cn = await page.evaluate((NM) => {
    const lines = (el) => { const rg = document.createRange(), L = {}; const tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); let n; while ((n = tw.nextNode())) for (let i = 0; i < n.length; i++) { rg.setStart(n, i); rg.setEnd(n, i + 1); const r = rg.getClientRects()[0]; if (!r) continue; const k = Math.round(r.top); L[k] = (L[k] || '') + n.data[i]; } return Object.values(L).map((x) => x.trim()).filter(Boolean); };
    const els = [...document.querySelectorAll('.co')].filter((e) => e.getClientRects().length);
    return { n: els.length, text: els.every((e) => e.textContent === NM), short: els.flatMap(lines).filter((l) => [...l].length <= 2), over: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1 };
  }, NM);
  check('320px 긴 회사명: 낱말 경계 줄바꿈(1~2글자 줄 없음) · 원문 유지 · 넘침 없음', cn.n >= 2 && cn.text && !cn.short.length && !cn.over, JSON.stringify(cn));
  for (const x of ['<img src=x onerror=window.__x=1>', '<img src=x onerror=window.__x=1>그린에너지정밀산업기술연구소']) {
    await page.evaluate((x) => { ESG.S.p.company = x; }, x); await page.click('[data-go="result"]');
    const xs = await page.evaluate((x) => ({ img: document.querySelectorAll('.co img').length, run: window.__x === 1, text: [...document.querySelectorAll('.co')].every((e) => e.textContent === x) }), x);
    check(`회사명 HTML 이스케이프(${x.length > 40 ? '긴 이름' : '짧은 이름'})`, !xs.img && !xs.run && xs.text, JSON.stringify(xs));
  }
  await ctx.close();
}

// 4. 잠정 → 보완 → 확정, 기한 경과
{
  const { ctx, page } = await fresh();
  await fillProfile(page, PROFILE);
  await answerAll(page, () => 1, async (p) => { await p.click('[data-mode="none"]'); await p.click('[data-none="later"]'); });
  check('나중에 입력 → 잠정 배지', (await page.textContent('.status')).includes('잠정'));
  await page.emulateMedia({ media: 'print' });
  const pv = await page.evaluate(() => { const c = document.querySelector('.card.prov'); return { avoid: getComputedStyle(c).breakInside === 'avoid', input: getComputedStyle(c.querySelector('.kwh.field')).display === 'none', fill: getComputedStyle(c.querySelector('.pfill')).display !== 'none' }; });
  check('인쇄: kWh 보완 카드 한 쪽 유지 · 입력칸 대신 기입란', Object.values(pv).every(Boolean), JSON.stringify(pv));
  await page.emulateMedia({ media: 'screen' });
  check('화면: 기입란 숨김 · 입력칸 표시', await page.evaluate(() => getComputedStyle(document.querySelector('.pfill')).display === 'none' && getComputedStyle(document.querySelector('#fixKwh')).display !== 'none'));
  await page.fill('#fixKwh', '3200'); await page.click('#fixBtn');
  check('보완 입력 → 확정', (await page.textContent('.status')).includes('확정'));
  await page.evaluate(() => { const s = ESG.S; s.k1 = { mode: 'none', kwh: '', bill: -1, none: 'later', contract: 'auto', dueAt: Date.now() - 1000 }; });
  await page.click('[data-go="result"]');
  const t = await bodyText(page);
  check('보완 기한 경과 → 미확보로 확정 + 안내', (await page.textContent('.status')).includes('확정') && t.includes('보완 기한 경과'));
  await ctx.close();
}

// 5. 담당자 위임 화면
{
  const { ctx, page } = await fresh();
  await page.goto(BASE + '#kwh-request');
  await page.reload();
  check('#kwh-request → 담당자 입력 화면', (await bodyText(page)).includes('담당자 확인 요청'));
  await page.fill('#dkwh', '4100');
  check('담당자 입력 → 대표님께 보낼 메시지', (await page.textContent('#dmsg')).includes('4,100 kWh') && await page.isEnabled('#dcopy'));
  await page.click('#dHome');
  check('담당자 화면 → 진단 시작 화면으로 이동', (await bodyText(page)).includes('진단 시작하기'));
  await ctx.close();
}

// 6. 내비게이션: 선택 확인·다음 버튼·이전·뒤로가기·키보드·결과 보기
{
  const { ctx, page } = await fresh({ width: 390, height: 860 });
  await fillProfile(page, PROFILE);
  const q1 = await page.textContent('.qtitle');
  check('첫 문항: 응답 전 다음 버튼 비활성 · 이전 = 기업정보', await page.isDisabled('#nxt') && (await page.textContent('#prev')).includes('기업정보'));
  await page.click('.opt[data-v="2"]'); await page.waitForTimeout(700);
  check('보기 선택 후 자동으로 넘어가지 않음 · 선택 표시(✓) · 다음 활성', (await page.textContent('.qtitle')) === q1 && await page.getAttribute('.opt[data-v="2"]', 'aria-pressed') === 'true' && await page.isEnabled('#nxt'));
  await page.click('#nxt'); const q2 = await page.textContent('.qtitle');
  check('다음 → 다음 문항', q2 !== q1);
  await page.goBack(); await page.waitForTimeout(200);
  check('휴대폰·브라우저 뒤로가기 → 이전 문항(사이트 이탈 없음) · 선택 유지', (await page.textContent('.qtitle')) === q1 && await page.getAttribute('.opt[data-v="2"]', 'aria-pressed') === 'true');
  await page.goForward(); await page.waitForTimeout(200);
  check('앞으로가기 → 다시 다음 문항', (await page.textContent('.qtitle')) === q2);
  await page.click('#prev'); await page.click('#prev');
  check('첫 문항에서 이전 → 기업정보 화면', !!(await page.$('#next')) && (await bodyText(page)).includes('우리 회사에 맞는 질문만'));
  await page.goBack(); await page.waitForTimeout(200);
  check('기업정보에서 뒤로가기 → 첫 문항', (await page.textContent('.qtitle')) === q1);
  await page.keyboard.press('3'); await page.keyboard.press('Enter'); await page.waitForTimeout(150);
  check('키보드: 3 선택 + Enter → 다음 문항', (await page.textContent('.qtitle')) === q2);
  await page.reload(); await page.click('#resumeBtn');
  check('새로고침 후 이어하기 → 고른 문항 다음부터', (await page.textContent('.qtitle')) !== q1);
  // 마지막 문항: '결과 보기' 후 뒤로가기 → 마지막 문항(결과에 갇히지 않음)
  for (let i = 0; i < 40; i++) {
    if (await page.$('[data-mode]')) { await k1Bill(page); }
    else if (await page.$('.qhead')) { if (!(await page.isEnabled('#nxt'))) await page.click('.opt[data-v="1"]'); }
    else break;
    if ((await page.textContent('#nxt')).includes('결과 보기')) break;
    await page.click('#nxt');
  }
  const lastLabel = await page.textContent('#nxt'), lastQ = await page.textContent('.qtitle');
  await page.click('#nxt');
  const atResult = !!(await page.$('#s1'));
  await page.goBack(); await page.waitForTimeout(200);
  check("마지막 문항 버튼 '결과 보기' → 리포트 → 뒤로가기 시 마지막 문항", lastLabel.includes('결과 보기') && atResult && (await page.textContent('.qtitle')) === lastQ);
  await ctx.close();
}

// 7. 모바일 320px(가장 좁은 폰): 가로 스크롤·하단 버튼 한 줄·누름 영역 44px·최소 글자 12px
{
  const { ctx, page } = await fresh({ width: 320, height: 658 });
  const mob = () => page.evaluate(() => {
    const vw = document.documentElement.clientWidth, bad = { scroll: document.documentElement.scrollWidth > vw, small: [], tiny: [] };
    for (const el of document.querySelectorAll('body *')) {
      const cs = getComputedStyle(el); if (cs.display === 'none' || cs.visibility === 'hidden') continue;
      const r = el.getBoundingClientRect(); if (!r.width) continue;
      if (el.matches('button,.chip,.opt,input') && !el.closest('.print-only') && (r.height < 44 || r.width < 44)) bad.small.push((el.id || el.className || el.tagName) + ':' + Math.round(r.width) + 'x' + Math.round(r.height));
      if ([...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && parseFloat(cs.fontSize) < 12 && !el.closest('svg') && !el.closest('.print-only')) bad.tiny.push((el.className || el.tagName) + ':' + cs.fontSize);
    }
    return bad;
  });
  const issues = [];
  const note = async (name) => { const m = await mob(); if (m.scroll) issues.push(name + ':가로스크롤'); if (m.small.length) issues.push(name + ':' + m.small[0]); if (m.tiny.length) issues.push(name + ':' + m.tiny[0]); };
  await note('시작');
  await fillProfile(page, PROFILE); await note('질문');
  for (let i = 0; i < 6 && !(await page.$('[data-mode]')); i++) { await page.click('.opt[data-v="1"]'); await page.click('#nxt'); }
  await page.click('[data-mode="exact"]'); await page.fill('#kwh', '3200'); await note('숫자문항');
  const nav = await page.evaluate(() => { const a = document.getElementById('prev').getBoundingClientRect(), b = document.getElementById('nxt').getBoundingClientRect(); return Math.abs(a.top - b.top) < 2; });
  await page.goto(BASE + '#kwh-request'); await page.reload(); await page.fill('#dkwh', '3200'); await note('담당자');
  await page.goto(BASE); await page.click('#sampleBtn'); await note('리포트');
  check('모바일 320px: 가로 스크롤·작은 버튼(44px 미만)·12px 미만 글자 없음', issues.length === 0, issues.slice(0, 4).join(' | ') || '0건');
  check('모바일 320px: 하단 이전·다음 버튼 한 줄', nav);
  const tb = await page.evaluate(() => ({
    scroll: [...document.querySelectorAll('.tbl')].filter((t) => t.scrollWidth > t.clientWidth + 1).map((t) => (t.closest('.rsec') || {}).id),
    label: [...document.querySelectorAll('table.mcard td:not(.lead-cell)')].filter((td) => getComputedStyle(td).display !== 'none').every((td) => td.dataset.label),
    sum: [...document.querySelectorAll('summary')].filter((s) => s.getBoundingClientRect().height && s.getBoundingClientRect().height < 44).length }));
  check('모바일 320px: 리포트 표 가로 잘림 없음(카드 배치·칸 이름) · 접힘 메뉴 44px', tb.scroll.length === 0 && tb.label && tb.sum === 0, JSON.stringify(tb));
  await ctx.close();
}

// 8. 외부 요청: 폰트 CDN 외 없음
{
  const ext = [...new Set(requests.filter((u) => /^https?:/.test(u)).map((u) => new URL(u).host))];
  const self = /^https?:/.test(BASE) ? new URL(BASE).host : '';   // 배포 주소로 검사할 때 자기 사이트는 제외
  check('외부 요청은 폰트 CDN(cdn.jsdelivr.net)만', ext.every((h) => h === 'cdn.jsdelivr.net' || h === self), ext.filter((h) => h !== self).join(',') || '없음');
}

check('스크립트 오류 0건', errors.length === 0, errors.slice(0, 3).join(' | '));
await browser.close();
const fail = results.filter((r) => !r.pass);
writeFileSync(path.join(OUT, 'qa-result.json'), JSON.stringify(results, null, 2));
console.log(`\n${results.length - fail.length}/${results.length} 통과`);
process.exit(fail.length ? 1 : 0);
