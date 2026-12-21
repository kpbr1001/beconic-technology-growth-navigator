// PDF QA — 실제 Chromium 인쇄(page.pdf, print CSS)로 시나리오별 A4 PDF를 만들고
// poppler(pdfinfo·pdftotext·pdffonts·pdftoppm)로 페이지 수·한글·면책·수치 일치·폰트·버튼 노출을 검사한다.
// 사용: node tests/pdf.mjs [http://127.0.0.1:8798/]  → qa-out/pdf/*.pdf, *-p*.png, pdf-summary.json
import { mkdirSync, writeFileSync, rmSync, readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { launch, openWith, PROFILES, answersFor } from './helpers.mjs';
import { buildModel } from '../src/model.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const BASE = process.argv[2] || 'http://127.0.0.1:8798/';
const OUT = join(ROOT, 'qa-out', 'pdf');
rmSync(OUT, { recursive: true, force: true }); mkdirSync(OUT, { recursive: true });
const rulesFile = JSON.parse(readFileSync(join(ROOT, 'data/rules/rules.json'), 'utf8'));
const questions = JSON.parse(readFileSync(join(ROOT, 'data/questions.json'), 'utf8')).questions;
const excerpts = JSON.parse(readFileSync(join(ROOT, 'data/sources/excerpts.json'), 'utf8'));
const allIds = rulesFile.rules.map((r) => r.id);

const SCEN = [
  { id: 'P1-zero', title: '적용 확정 0건(단계·인원 모름)', profile: PROFILES.empty, answers: {} },
  { id: 'P2-pre-cafe', title: '예비 카페(개업 전 준비)', profile: PROFILES.preCafe, answers: { 'REG-001': 'done', 'FOOD-003': 'no' } },
  { id: 'P3-rest3', title: '직원 3명 식당·응답 혼합', profile: PROFILES.rest3, answers: answersFor(allIds) },
  { id: 'P4-saas', title: 'SaaS 법인 12명·미응답 포함', profile: PROFILES.saas, answers: answersFor(allIds.slice(0, 20)) },
  { id: 'P5-max', title: '최대 목록·긴 회사명·100명 이상', profile: PROFILES.max, answers: answersFor(allIds, ['no', 'partial', 'unknown']) },
  { id: 'P6-all-done', title: '전부 했어요(100%여도 보증 문구)', profile: PROFILES.rest3, answers: answersFor(allIds, ['done']) },
  { id: 'P7-over300', title: '300명 초과(범위 밖 안내)', profile: PROFILES.over300, answers: {} }
];

const sh = (cmd, args) => execFileSync(cmd, args, { encoding: 'utf8' });
const browser = await launch();
const summary = []; let fail = 0;
const check = (r, name, ok, detail = '') => { r.checks.push({ name, ok, detail }); if (!ok) { fail += 1; console.log(`  ✗ ${name} ${detail}`); } };

for (const s of SCEN) {
  const { page, ctx, errors } = await openWith(browser, BASE, { profile: s.profile, answers: s.answers });
  await page.waitForSelector('#item-list');
  await page.evaluate(() => window.__beconicPrepareReport());
  await page.emulateMedia({ media: 'print' });
  const file = join(OUT, `${s.id}.pdf`);
  await page.pdf({ path: file, format: 'A4', printBackground: true, preferCSSPageSize: true });
  await ctx.close();
  const r = { id: s.id, title: s.title, checks: [] };
  const info = sh('pdfinfo', [file]);
  r.pages = Number(info.match(/Pages:\s+(\d+)/)[1]);
  const size = info.match(/Page size:\s+([\d.]+) x ([\d.]+)/);
  check(r, 'A4 세로(595×842pt)', Math.abs(Number(size[1]) - 595.3) < 2 && Math.abs(Number(size[2]) - 841.9) < 2, `${size[1]}x${size[2]}`);
  const text = sh('pdftotext', ['-layout', file, '-']);
  const flat = text.replace(/\s+/g, '');
  const fonts = sh('pdffonts', [file]);
  check(r, '페이지 1장 이상', r.pages >= 1);
  check(r, '한글 글꼴 임베드(Pretendard)', /Pretendard/i.test(fonts), fonts.split('\n').slice(2, 5).join(' | '));
  check(r, '면책 문구', flat.includes('자문이나행정기관의판단을대신하지않습니다'));
  check(r, '법령 기준일 표기', flat.includes(`법령기준일${excerpts.generatedAt}`));
  check(r, '먼저 할 일 장', flat.includes('먼저할일'));
  check(r, '의무별 상세 장', flat.includes('의무별상세'));
  check(r, '실행 로드맵 상세 장', flat.includes('실행로드맵(상세)'));
  check(r, '면책 안내(1쪽 요약·부록 전문)', flat.includes('면책안내본보고서는') && flat.includes('책임은이용자에게있으며') && flat.includes(`법령기준일(${excerpts.generatedAt})`));
  check(r, '부록 근거 표', flat.includes('부록—법령근거') || flat.includes('부록-법령근거'));
  check(r, '화면 버튼 미노출', !/PDF보고서저장|체크리스트CSV|처음부터다시/.test(flat));
  check(r, '금칙어 없음', !/무료/.test(flat) && !/\bfree\b/i.test(text));
  check(r, '한 글자씩 세로 붕괴 없음', !/(^\s*\S\s*$\n){6,}/m.test(text));
  // 화면·PDF 수치 정합: 같은 뷰모델 계산과 PDF KPI 일치
  const m = buildModel({ rules: rulesFile.rules, rulesetVersion: rulesFile.rulesetVersion, questions, excerpts, profile: s.profile, answers: s.answers, today: '2026-11-30' });
  if (m.agencies.length) check(r, '공식 기관 URL 표기', m.agencies.every((a) => flat.includes(a.url.replace(/\s+/g, '').slice(0, 24))));
  const c = m.counts;
  const kpiStr = [c.A, c.C, c.P, c.N, c.U, c.D, c.review, c.recommended, c.upcoming].map((v) => `${v}건`).join('');
  check(r, 'KPI 수치 = 뷰모델', flat.includes(kpiStr), kpiStr);
  const legalIds = m.items.filter((x) => x.legal && x.outcome !== 'not_applicable' && x.group !== 'upcoming').map((x) => x.id);
  const missing = legalIds.filter((id) => !flat.includes(id));
  check(r, '체크리스트에 모든 규칙ID', !missing.length, missing.join(','));
  const guide = [...m.groups.urgent, ...m.groups.next, ...m.groups.check];
  const cards = guide.slice(0, 8);
  check(r, '상세 카드 = 우선순위 상위(할 일 포함)', cards.every((x) => flat.includes(x.rule.todo[0].replace(/\s+/g, ''))), cards.map((x) => x.id).join(','));
  const roadItems = m.roadmap.flatMap((col) => col.items);
  const roadTxt = flat.slice(flat.indexOf('실행로드맵(상세)'));
  const roadMiss = roadItems.filter((x) => !roadTxt.includes(x.id)).map((x) => x.id);
  check(r, '로드맵 상세에 모든 과제(규칙ID)', !roadMiss.length, roadMiss.join(','));
  check(r, '다음 진단·재진단 권장일', flat.includes('이어서하면좋은진단') && flat.includes('재진단권장일'));
  if (s.id === 'P7-over300') check(r, '300명 초과 안내', flat.includes('300명초과'));
  if (s.id === 'P1-zero') check(r, 'A=0 → N/A', flat.includes('N/A'));
  const pageNo = new RegExp(`(^|\\s)1\\s*/\\s*${r.pages}(\\s|$)`, 'm').test(text) && new RegExp(`(^|\\s)${r.pages}\\s*/\\s*${r.pages}(\\s|$)`, 'm').test(text);
  r.pageNumbers = pageNo;
  check(r, '페이지 번호(n / 전체)', pageNo);
  check(r, '페이지 오류 없음', !errors.length, errors.join(' | '));
  sh('pdftoppm', ['-r', '60', '-png', file, join(OUT, s.id)]);
  r.ok = r.checks.every((x) => x.ok);
  summary.push(r);
  console.log(`${r.ok ? '✓' : '✗'} ${s.id} ${s.title} — ${r.pages}쪽`);
}
await browser.close();
// PDF 샘플(홈 "PDF 샘플 보기") — 현재 앱·규칙·법령 기준일로 만든 것인지 확인(어긋나면 npm run sample:pdf)
{
  const { APP_VERSION } = await import('../src/model.js');
  const r = { id: 'SAMPLE', title: 'PDF 샘플 파일 최신성', checks: [] };
  const f = join(ROOT, 'assets/sample-report.pdf');
  const t = sh('pdftotext', [f, '-']).replace(/\s+/g, '');
  check(r, '샘플 표시', t.includes('샘플보고서') && t.includes('가상의회사'));
  check(r, `앱 v${APP_VERSION}·규칙 v${rulesFile.rulesetVersion}·법령 기준일 ${excerpts.generatedAt}`, t.includes(`앱v${APP_VERSION}`) && t.includes(`규칙v${rulesFile.rulesetVersion}`) && t.includes(`법령기준일${excerpts.generatedAt}`), '→ npm run sample:pdf 로 다시 만드세요');
  check(r, '면책 안내 포함', t.includes('책임은이용자에게있으며'));
  console.log(`${r.checks.every((c) => c.ok) ? '✓' : '✗'} ${r.id} ${r.title}`);
  summary.push(r);
}
writeFileSync(join(OUT, 'pdf-summary.json'), JSON.stringify({ date: new Date().toISOString(), base: BASE, scenarios: summary }, null, 1));
console.log(`\nPDF ${summary.length}종, 검사 실패 ${fail}건`);
process.exit(fail ? 1 : 0);
