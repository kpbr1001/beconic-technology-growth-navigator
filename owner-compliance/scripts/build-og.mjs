// OG 이미지(1200×630 PNG) 생성 — scripts/og.html(대표 제공 시안 + 문구 보정)을 Chromium으로 캡처해 assets/og-owner-compliance-v2.png 저장.
// 이미지 안에는 점수·인증 표시를 넣지 않는다. 사용: node scripts/build-og.mjs
import { chromium } from 'playwright';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
await page.goto(pathToFileURL(join(ROOT, 'scripts/og.html')).href);
await page.evaluate(() => document.fonts.ready);
await page.waitForFunction(() => document.querySelector('.bg').complete);
await page.waitForTimeout(300);
const out = join(ROOT, 'assets/og-owner-compliance-v2.png');
await page.screenshot({ path: out, type: 'png' });
await browser.close();
console.log(`✅ ${out} (1200×630)`);
