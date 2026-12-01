// E2E·PDF 공용 도우미 — 테스트 시나리오(가상 데이터, 개인정보 없음)
import { chromium } from 'playwright';

export const STORE_KEY = 'beconic-l4-draft-v1';
/** Netlify PR 미리보기(deploy-preview-*)는 협업 툴바 <div style=…>를 HTML에 끼워 넣어 CSP(style-src 'self') 오류를 낸다.
 *  운영 주소에는 없으므로, 미리보기 검증 때만 그 블록을 걷어 내고 앱 자체를 검사한다. */
const DRAWER = /<div data-netlify-deploy-id[\s\S]*?<\/div>\s*/;
export async function launch() {
  const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
  const orig = browser.newContext.bind(browser);
  browser.newContext = async (opts) => {
    const ctx = await orig(opts);
    await ctx.route(/deploy-preview-\d+--/, async (route) => {
      if (route.request().resourceType() !== 'document') return route.continue();
      const res = await route.fetch(); const body = await res.text();
      return route.fulfill({ response: res, body: body.replace(DRAWER, '') });
    });
    return ctx;
  };
  return browser;
}

export const PROFILES = {
  // 단계·인원을 모름으로 둔 경우 — 적용 확정 0건(A=0), 모두 확인 필요
  empty: { stage: 'unknown', entity: 'unknown', industry: 'other', taxType: 'unknown', employees: 'unknown' },
  preCafe: { companyName: '가상 카페(테스트)', stage: 'pre', entity: 'individual', industry: 'food_service', foodType: 'rest_light', taxType: 'simple', employees: '0', freelancers: 'no', b2b: 'no', b2c: 'yes', online: 'no', customerPI: 'no', cctv: 'yes', piOutsource: 'no' },
  solo: { stage: 'operating', entity: 'individual', industry: 'professional_service', taxType: 'general', employees: '0', freelancers: 'yes', b2b: 'yes', b2c: 'no', online: 'no', customerPI: 'no', cctv: 'no', piOutsource: 'no' },
  rest3: { companyName: '가상 식당(테스트)', stage: 'operating', entity: 'individual', industry: 'food_service', foodType: 'rest_general', taxType: 'general', employees: '1-4', familyOnly: 'no', longTenure: 'yes', freelancers: 'no', b2b: 'no', b2c: 'yes', online: 'no', customerPI: 'no', cctv: 'yes', piOutsource: 'no' },
  saas: { companyName: '주식회사 가상소프트(테스트)', stage: 'operating', entity: 'stock', industry: 'it_saas', taxType: 'general', employees: '10-29', familyOnly: 'no', longTenure: 'yes', freelancers: 'yes', b2b: 'yes', b2c: 'yes', online: 'yes', ecomTx: 'unknown', customerPI: 'yes', cctv: 'no', piOutsource: 'yes', registryChange: 'no' },
  max: { companyName: '주식회사 아주긴회사이름을가진가상제조식품유통테스트법인(테스트데이터)', stage: 'operating', entity: 'stock', industry: 'food_service', foodType: 'rest_general', taxType: 'general', employees: '100-299', familyOnly: 'no', longTenure: 'yes', freelancers: 'yes', b2b: 'yes', b2c: 'yes', online: 'yes', ecomTx: 'over50', customerPI: 'yes', cctv: 'yes', piOutsource: 'yes', registryChange: 'yes' },
  over300: { stage: 'operating', entity: 'stock', industry: 'manufacturing', taxType: 'general', employees: 'over300', familyOnly: 'no', longTenure: 'yes', freelancers: 'no', b2b: 'yes', b2c: 'no', online: 'no', customerPI: 'yes', cctv: 'yes', piOutsource: 'no', registryChange: 'no' }
};

/** 규칙 ID 목록에 응답을 돌려가며 채운다(결정적) */
export function answersFor(ids, pattern = ['done', 'no', 'partial', 'done', 'unknown']) {
  return Object.fromEntries(ids.map((id, i) => [id, pattern[i % pattern.length]]));
}

/** 저장된 답변(임시저장 기능)으로 상태를 넣고 페이지를 연다 */
export async function openWith(browser, base, { profile = {}, answers = {}, width = 1280, hash = 'result' } = {}) {
  const ctx = await browser.newContext({ viewport: { width, height: 900 } });
  await ctx.addInitScript(([k, v]) => { try { localStorage.setItem(k, v); } catch { /* 무시 */ } }, [STORE_KEY, JSON.stringify({ savedAt: Date.now(), profile, answers })]);
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(base + hash);
  await page.waitForFunction(() => document.getElementById('app').getAttribute('aria-busy') === 'false');
  return { page, ctx, errors };
}
