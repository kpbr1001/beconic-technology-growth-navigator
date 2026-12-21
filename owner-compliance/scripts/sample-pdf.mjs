// PDF 샘플 만들기 — 가상 회사·가상 응답으로 실제 보고서 렌더러를 그대로 써서 assets/sample-report.pdf를 만든다.
//   npm run sample:pdf   (Chromium 필요. 앱 버전·규칙·법령 기준일이 바뀌면 다시 만든다 — tests/pdf.mjs가 불일치를 막음)
import { spawn, execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { launch, openWith, PROFILES } from '../tests/helpers.mjs';
import { complianceQueue } from '../src/model.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'assets/sample-report.pdf');
const PORT = 8799;
const { rules } = JSON.parse(readFileSync(join(ROOT, 'data/rules/rules.json'), 'utf8'));

// 가상 회사: 직원 3명 일반음식점. 기본진단 항목만 섞어서 답하고 심화 점검은 남겨 둔다(실제 사용 흐름과 같게).
const profile = { ...PROFILES.rest3, companyName: '가상 식당(샘플)' };
const pattern = ['done', 'done', 'no', 'partial', 'done', 'unknown'];
const answers = Object.fromEntries(complianceQueue(rules, profile, 'basic').map((r, i) => [r.id, pattern[i % pattern.length]]));

execFileSync('node', [join(ROOT, 'scripts/build.mjs')], { stdio: 'inherit' });
const server = spawn('node', [join(ROOT, 'scripts/serve.mjs'), String(PORT)], { stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));
try {
  const browser = await launch();
  const { page, ctx, errors } = await openWith(browser, `http://127.0.0.1:${PORT}/`, { profile, answers });
  await page.waitForSelector('#item-list');
  await page.evaluate(() => window.__beconicPrepareReport({ sample: true }));
  await page.emulateMedia({ media: 'print' });
  await page.pdf({ path: OUT, format: 'A4', printBackground: true, preferCSSPageSize: true });
  await ctx.close(); await browser.close();
  if (errors.length) throw new Error(errors.join(' | '));
  console.log(`✅ ${OUT}`);
} finally { server.kill(); }
execFileSync('node', [join(ROOT, 'scripts/build.mjs')], { stdio: 'inherit' }); // 샘플을 dist에 포함
