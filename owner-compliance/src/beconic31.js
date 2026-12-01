// BECONIC 31 연결 — 다음 진단 추천·지원사업 MATCH 연결·다른 도구와의 차이(화면·PDF 공용).
// 원칙: 주소가 열리는(2026-11-30 응답 200 확인) 진단만 연결하고, 이유 문장은 그 진단의 공개 소개와 이 진단 결과에서 확인되는 사실만 쓴다.
// 입력값(회사명 등)은 넘기지 않는다. MATCH에는 유형·업종·사업자 형태만 주소에 담는다(서버 저장 없음).
import { EMPLOYEE_BANDS } from './engine.js';

export const LINKS_CHECKED = '2026-11-30';
export const MAX_NEXT = 3;

export const TOOLS = Object.freeze({
  S5: { code: 'S5', name: '창업 준비 가이드', url: 'https://beconic-diagnosis-pre-startup.netlify.app/' },
  G: { code: 'G', name: '기업성장 종합진단', url: 'https://beconic-diagnosis-business-growth.netlify.app/' },
  L1: { code: 'L1', name: 'AI HR 진단', url: 'https://beconic-diagnosis-hr.netlify.app/' },
  M6: { code: 'M6', name: 'AI 외식업 성장진단', url: 'https://beconic-diagnosis-fnb-growth.netlify.app/' },
  MATCH: { code: 'MATCH', name: '지원사업 MATCH', url: 'https://beconic-grant-matching.netlify.app/' }
});

// 지원사업 MATCH 업종 값(그 서비스의 업종 목록과 같은 글자) — 없으면 넘기지 않는다
const MATCH_INDUSTRY = {
  food_service: '음식점업(F&B)', food_mfg: '제조업', manufacturing: '제조업', retail_ecom: '도소매업', it_saas: 'SW·시스템통합',
  professional_service: '지식서비스(컨설팅·HR)', general_service: '서비스업(기타)', education: '교육(에듀테크)', tourism_lodging: '관광·MICE·숙박',
  construction: '건설·건축', logistics: '물류·유통'
};
const MAKER = new Set(['manufacturing', 'food_mfg']);
const STORE = new Set(['food_service', 'retail_ecom', 'general_service', 'tourism_lodging']);

/** MATCH 유형 — 예비창업자 / 소공인(제조 10명 미만) / 소상인(매장형 5명 미만) / 중소기업. 인원을 모르면 중소기업으로 둔다(과소 판정 방지). */
export function matchPersona(profile) {
  if (profile.stage === 'pre') return 'founder';
  const band = EMPLOYEE_BANDS[profile.employees];
  if (band && MAKER.has(profile.industry) && band[1] < 10) return 'maker';
  if (band && STORE.has(profile.industry) && band[1] < 5) return 'retail';
  return 'sme';
}
export const PERSONA_LABEL = { founder: '예비창업자', maker: '소공인', retail: '소상인', sme: '중소기업' };

export function matchUrl(profile) {
  const q = new URLSearchParams({ t: matchPersona(profile) });
  const ind = MATCH_INDUSTRY[profile.industry]; if (ind) q.set('i', ind);
  if (profile.stage !== 'pre') {
    if (profile.entity === 'individual') q.set('b', '개인사업자');
    else if (['stock', 'other_corp'].includes(profile.entity)) q.set('b', '법인사업자');
  }
  return `${TOOLS.MATCH.url}?${q}`;
}

/** 다음 진단 추천 — 위에서부터 조건이 맞는 것을 최대 MAX_NEXT개(같은 진단 중복 없음) */
const NEXT_RULES = [
  { id: 'N-PRE', tool: 'S5', when: (p) => p.stage === 'pre',
    why: () => '개업 전이에요. 업종별 준비 서류·진행 순서·업종코드·세금 혜택은 창업 준비 가이드가 단계별로 정리해 줘요.' },
  { id: 'N-HR', tool: 'L1', when: (p, m) => p.stage !== 'pre' && (EMPLOYEE_BANDS[p.employees]?.[0] ?? 0) >= 1 && m.items.some((x) => ['labor', 'payroll', 'welfare'].includes(x.rule.domain) && ['urgent', 'next', 'check'].includes(x.group)),
    why: (p, m) => `인사·노무·급여 의무 중 보완하거나 확인할 항목이 ${m.items.filter((x) => ['labor', 'payroll', 'welfare'].includes(x.rule.domain) && ['urgent', 'next', 'check'].includes(x.group)).length}개 있어요. 조직 상태·인사 제도·노무를 더 깊게 진단해요.` },
  { id: 'N-FNB', tool: 'M6', when: (p) => p.stage !== 'pre' && p.industry === 'food_service',
    why: () => '음식점업이에요. 메뉴·원가·인력·마케팅을 외식업 기준으로 진단해요.' },
  { id: 'N-MATCH', tool: 'MATCH', when: () => true,
    why: (p) => `${PERSONA_LABEL[matchPersona(p)]}${MATCH_INDUSTRY[p.industry] ? `·${MATCH_INDUSTRY[p.industry]}` : ''} 조건으로 지금 신청할 수 있는 정부·공공 지원사업을 찾아봐요.` },
  { id: 'N-GROWTH', tool: 'G', when: (p) => p.stage !== 'pre',
    why: () => '법정 의무 말고도 사업·재무·조직 등 회사 성장 단계 전반을 한 번에 점검해요.' }
];

export function nextSteps(profile, model) {
  const out = []; const seen = new Set();
  for (const r of NEXT_RULES) {
    if (out.length >= MAX_NEXT) break;
    if (seen.has(r.tool) || !r.when(profile, model)) continue;
    seen.add(r.tool);
    const t = TOOLS[r.tool];
    out.push({ id: r.id, code: t.code, name: t.name, url: r.tool === 'MATCH' ? matchUrl(profile) : t.url, why: r.why(profile, model) });
  }
  return out;
}

/** 다른 도구와의 차이 — 사실만(각 서비스의 공개 소개 기준) */
export const COMPARE = Object.freeze([
  { name: '대표님 필수의무 체크(이 진단)', who: '개업 준비 중~300명 이하 운영 중', what: '세무·노무·4대보험·안전·개인정보·위생·업종 인허가 법정의무를 한 번에 이행 점검', basis: '조문별 법령 원문(시행일·확인일) 대조', out: '적용 이유·이행 상태·먼저 할 일·로드맵·공식 기관, 회사가 커질 때 생길 의무' },
  { name: '창업 준비 가이드(BECONIC)', who: '사업자등록 전 예비창업자', what: '업종별 준비 서류·진행 순서·인허가 종류·업종코드·세금 혜택 안내(점검 아님)', basis: '업종 자료·국세청 업종코드 연계표', out: '준비 체크리스트·진행 순서' },
  { name: '분야별 공공 자가진단', who: '해당 분야 사업장', what: '노무 등 한 분야씩 점검(예: 고용노동부 노동포털 자가진단)', basis: '각 기관 기준', out: '그 분야 결과만' }
]);
