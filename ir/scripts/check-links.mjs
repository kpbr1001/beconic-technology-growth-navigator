// 연결 주소 응답 확인 — 다음 진단(BECONIC 31)·평가 기준 출처. 네트워크가 필요해 CI에서는 돌리지 않고 주소를 바꿀 때 직접 실행한다(npm run links).
import { TOOLS } from '../src/beconic31.js';
import { SOURCES } from '../src/model.js';
const urls = [...Object.values(TOOLS).map((t) => [t.name, t.url]), ...Object.values(SOURCES).map((s) => [`${s.publisher} ${s.title}`, s.url])];
let bad = 0;
for (const [name, url] of urls) {
  let code = 0; try { code = (await fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(15000) })).status; } catch { code = 0; }
  const ok = code >= 200 && code < 400; if (!ok) bad++;
  console.log(`${ok ? '✅' : '⚠️'} ${code || '응답 없음'} ${name} — ${url}`);
}
console.log(bad ? `\n⚠️ ${bad}개 응답 확인 실패 — 출처는 checked를 비우고, 진단 연결은 빼세요.` : '\n✅ 모든 주소 응답 확인');
