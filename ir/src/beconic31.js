// BECONIC 31 연결 — 결과에 맞는 다음 진단 추천·지원사업 MATCH 연결·다른 방법과의 차이(화면·보고서 공용).
// 원칙: 주소 응답을 확인한 진단만 연결(LINKS_CHECKED), 추천 이유는 이 진단 결과에서 확인되는 사실만 쓴다.
// 입력값(회사명·답변)은 넘기지 않는다. MATCH에는 유형·업종만 주소에 담는다(서버 저장 없음).
import { CATEGORIES, LENSES, CMAP } from './model.js';
import { SLOTS, FIN_AREAS } from './fin.js';

export const LINKS_CHECKED = '2026-12-21';
export const MAX_NEXT = 3;

export const TOOLS = Object.freeze({
  S5: { name: '창업 준비 가이드', url: 'https://beconic-diagnosis-pre-startup.netlify.app/' },
  PSF: { name: '고객문제·솔루션 적합성 진단', url: 'https://beconic-diagnosis-psf.netlify.app/' },
  BM: { name: 'BM 내비게이터(비즈니스모델 설계·검증)', url: 'https://beconic-diagnosis-business-model.netlify.app/' },
  FIN: { name: '기업 재무진단(증빙 기반)', url: 'https://beconic-diagnosis-finance.netlify.app/' },
  TECH: { name: '기업 기술진단', url: 'https://beconic-diagnosis-tech.netlify.app/' },
  HR: { name: '조직건강·HR 진단', url: 'https://beconic-diagnosis-hr.netlify.app/' },
  CERT: { name: '기업인증 진단', url: 'https://beconic-diagnosis-certification.netlify.app/' },
  G: { name: '기업 성장활동 종합진단', url: 'https://beconic-diagnosis-business-growth.netlify.app/' },
  MATCH: { name: '지원사업 MATCH', url: 'https://beconic-grant-matching.netlify.app/' },
});

// 지원사업 MATCH 업종 값(그 서비스의 업종 목록과 같은 글자) — 대응이 분명한 업종만 넘긴다
const MATCH_INDUSTRY = { 'IT·소프트웨어': 'SW·시스템통합', '제조·하드웨어': '제조업', '커머스·유통': '도소매업', '서비스·플랫폼': '서비스업(기타)' };
export const matchPersona = (r) => (r.stage === 'pre' ? 'founder' : 'sme');
export const PERSONA_LABEL = { founder: '예비창업자', sme: '중소기업' };
export function matchUrl(r) {
  const q = new URLSearchParams({ t: matchPersona(r) });
  if (MATCH_INDUSTRY[r.industry]) q.set('i', MATCH_INDUSTRY[r.industry]);
  return `${TOOLS.MATCH.url}?${q}`;
}
export function matchWhy(r) {
  return `${PERSONA_LABEL[matchPersona(r)]}${MATCH_INDUSTRY[r.industry] ? `·${MATCH_INDUSTRY[r.industry]}` : ''} 조건으로 지금 신청할 수 있는 정부·공공 지원사업(투자 연계·R&D·사업화 자금)을 찾아봐요.`;
}

const gapOf = (r, id) => r.cats[id]?.gap ?? 0;
const below = (r, id) => r.cats[id]?.score !== null && r.cats[id] !== undefined && gapOf(r, id) < 0;
const nameOf = (id) => CMAP[id].name;
// 추천 순서 기준(작을수록 먼저): 영역 추천은 그 영역의 단계 기대 미달 폭(음수)을 그대로 쓰고, 아래 값은 영역 점수와 무관한 추천의 자리
export const PRIORITY = Object.freeze({ preStage: -100, noFin: -50, perFinWarn: -10, techIndustry: -5, cert: 0, general: 1 });
// 영역 → 진단 연결표(데이터). cats 중 하나라도 단계 기대 미달이면 추천하고, 이유 문장에 미달 영역·폭을 넣는다
export const CAT_TOOLS = Object.freeze([
  { tool: 'PSF', cats: ['PC', 'SP'], fix: '고객 문제와 솔루션이 맞는지 근거를 쌓는 방법을 진단해요.' },
  { tool: 'BM', cats: ['BM'], fix: '수익 구조·단위 경제성을 설계·검증해요.' },
  { tool: 'TECH', cats: ['TC'], fix: '기술 성숙도·지식재산·R&D 체계를 더 깊게 진단해요.', techIndustry: '기술 집약 업종이에요. 투자자가 묻는 기술 성숙도·지식재산을 따로 점검해요.' },
  { tool: 'HR', cats: ['TM'], fix: '조직 상태·역할·보상 체계를 진단해요.', skipPre: true },
]);
export const FIN_CAT = 'FN'; // 재무·자금 영역
export const CERT_CAT = 'TC'; // 기술역량이 기대 이상이면 기업인증 진단
const lowCats = (r, cats) => cats.filter((k) => below(r, k));
const catRules = CAT_TOOLS.map((t) => ({
  tool: t.tool,
  when: (r) => (!t.skipPre || r.stage !== 'pre') && (lowCats(r, t.cats).length > 0 || (t.techIndustry && r.techIndustry && r.stage !== 'pre')),
  gap: (r) => Math.min(...t.cats.map((k) => gapOf(r, k)), t.techIndustry && r.techIndustry ? PRIORITY.techIndustry : 0),
  why: (r) => { const low = lowCats(r, t.cats); return low.length ? `${low.map((k) => `${nameOf(k)}(${gapOf(r, k)})`).join('·')} 영역이 단계 기대보다 낮아요. ${t.fix}` : t.techIndustry; },
}));
const warnAreas = (r) => r.finAreas.filter((a) => a.tone === 'warn');
const RULES = [
  { tool: 'S5', when: (r) => r.stage === 'pre', gap: () => PRIORITY.preStage, why: () => '예비창업 단계예요. 업종별 준비 서류·진행 순서·인허가·세금 혜택을 단계별로 정리해요.' },
  { tool: 'FIN', when: (r) => !r.fin.has || warnAreas(r).length > 0 || below(r, FIN_CAT),
    gap: (r) => (r.fin.has ? Math.min(gapOf(r, FIN_CAT), PRIORITY.perFinWarn * warnAreas(r).length) : PRIORITY.noFin),
    why: (r) => (!r.fin.has ? `재무제표가 반영되지 않았어요. ${SLOTS.length}개년 실제 재무자료로 ${FIN_AREAS.map((a) => a.name).join('·')}과 현금흐름을 진단해요.`
      : warnAreas(r).length ? `재무 ${FIN_AREAS.length}대 영역 중 주의 영역(${warnAreas(r).map((a) => a.name).join('·')})이 있어요. 원인과 개선 과제를 재무 기준으로 더 깊게 봐요.`
        : `${nameOf(FIN_CAT)} 점수가 단계 기대보다 ${-gapOf(r, FIN_CAT)}점 낮아요. 재무 기준으로 원인과 개선 과제를 더 깊게 봐요.`) },
  ...catRules,
  { tool: 'CERT', when: (r) => r.stage !== 'pre' && r.cats[CERT_CAT]?.score !== null && gapOf(r, CERT_CAT) >= 0, gap: () => PRIORITY.cert,
    why: () => `${nameOf(CERT_CAT)}이 단계 기대 수준 이상이에요. 기업인증 요건을 점검해 투자자에게 보여 줄 외부 인정을 늘려요.` },
  { tool: 'G', when: (r) => r.stage !== 'pre', gap: () => PRIORITY.general, why: () => 'IR 준비 말고도 사업·재무·조직 등 회사 성장 단계 전반을 한 번에 점검해요.' },
];
export function nextSteps(r) {
  if (r.overall === null) return [];
  return RULES.map((x, i) => ({ x, i })).filter(({ x }) => x.when(r))
    .sort((a, b) => a.x.gap(r) - b.x.gap(r) || a.i - b.i).slice(0, MAX_NEXT)
    .map(({ x }) => ({ code: x.tool, name: TOOLS[x.tool].name, url: TOOLS[x.tool].url, why: x.why(r) }));
}

/** 다른 방법과의 차이 — 사실만(각 방법의 일반적인 형태 기준) */
export const COMPARE = Object.freeze([
  { name: 'BECONIC IR 진단(이 진단)', what: `${CATEGORIES.length}개 영역 행동 기준 문항 + 표준재무제표 ${SLOTS.length}개년을 함께 보고, 투자자 질문 ${LENSES.length}가지·경계 신호·보완 로드맵·준비 서류까지`, basis: '문항마다 공개 가이드·법령 출처 표기, 산식 공개, 같은 입력이면 같은 결과', out: '점수·등급, 1쪽 핵심 요약·상세 보고서 PDF, 재진단 비교' },
  { name: '액셀러레이터·VC 자가진단 체크리스트', what: '투자 검토 항목을 예·아니오로 확인', basis: '기관마다 다른 내부 기준', out: '체크 결과(점수·우선순위·재무 분석은 대개 없음)' },
  { name: 'IR 컨설팅(전문가)', what: '덱·재무·투자 전략을 함께 설계', basis: '컨설턴트 경험', out: '맞춤 자료(시간·비용이 들고, 진단 결과가 있으면 더 빨라요)' },
]);
