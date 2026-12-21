// BECONIC 31 연결 — 결과에 맞는 다음 진단 추천·지원사업 MATCH 연결·다른 방법과의 차이(화면·보고서 공용).
// 원칙: 주소 응답을 확인한 진단만 연결(LINKS_CHECKED), 추천 이유는 이 진단 결과에서 확인되는 사실만 쓴다.
// 입력값(회사명·답변)은 넘기지 않는다. MATCH에는 유형·업종만 주소에 담는다(서버 저장 없음).
export const LINKS_CHECKED = '2026-12-21';
export const MAX_NEXT = 3;

export const TOOLS = Object.freeze({
  S5: { name: '창업 준비 가이드', url: 'https://beconic-diagnosis-pre-startup.netlify.app/' },
  PSF: { name: '고객문제·솔루션 적합성 진단', url: 'https://beconic-diagnosis-psf.netlify.app/' },
  BM: { name: 'BM 내비게이터(비즈니스모델 설계·검증)', url: 'https://beconic-diagnosis-business-model.netlify.app/' },
  FIN: { name: '기업 재무진단(3개년 증빙 기반)', url: 'https://beconic-diagnosis-finance.netlify.app/' },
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
const below = (r, id) => r.cats[id]?.score !== null && gapOf(r, id) < 0;
// 추천 규칙 — 조건이 맞는 것 중 단계 기대 미달 폭이 큰 순서(같으면 규칙 순서)로 최대 MAX_NEXT개
const RULES = [
  { tool: 'S5', when: (r) => r.stage === 'pre', gap: () => -100, why: () => '예비창업 단계예요. 업종별 준비 서류·진행 순서·인허가·세금 혜택을 단계별로 정리해요.' },
  { tool: 'FIN', when: (r) => !r.fin.has || r.finAreas.some((a) => a.tone === 'warn') || below(r, 'FN'),
    gap: (r) => (r.fin.has ? Math.min(gapOf(r, 'FN'), -10 * r.finAreas.filter((a) => a.tone === 'warn').length) : -50),
    why: (r) => (!r.fin.has ? '재무제표가 반영되지 않았어요. 3개년 실제 재무자료로 성장성·수익성·안정성·유동성·현금흐름을 진단해요.'
      : r.finAreas.some((a) => a.tone === 'warn') ? `재무 4대 영역 중 주의 영역(${r.finAreas.filter((a) => a.tone === 'warn').map((a) => a.name).join('·')})이 있어요. 원인과 개선 과제를 재무 기준으로 더 깊게 봐요.` : `재무·자금 점수가 단계 기대보다 ${-gapOf(r, 'FN')}점 낮아요. 재무 기준으로 원인과 개선 과제를 더 깊게 봐요.`) },
  { tool: 'PSF', when: (r) => below(r, 'PC') || below(r, 'SP'), gap: (r) => Math.min(gapOf(r, 'PC'), gapOf(r, 'SP')),
    why: (r) => `${[['PC', '문제·고객'], ['SP', '솔루션·제품']].filter(([k]) => below(r, k)).map(([k, n]) => `${n}(${gapOf(r, k)})`).join('·')} 영역이 단계 기대보다 낮아요. 고객 문제와 솔루션이 맞는지 근거를 쌓는 방법을 진단해요.` },
  { tool: 'BM', when: (r) => below(r, 'BM'), gap: (r) => gapOf(r, 'BM'),
    why: (r) => `비즈니스 모델·실적이 단계 기대보다 ${-gapOf(r, 'BM')}점 낮아요. 수익 구조·단위 경제성을 설계·검증해요.` },
  { tool: 'TECH', when: (r) => below(r, 'TC') || (r.techIndustry && r.stage !== 'pre'), gap: (r) => Math.min(gapOf(r, 'TC'), r.techIndustry ? -5 : 0),
    why: (r) => (below(r, 'TC') ? `기술역량이 단계 기대보다 ${-gapOf(r, 'TC')}점 낮아요. 기술 성숙도·지식재산·R&D 체계를 더 깊게 진단해요.` : '기술 집약 업종이에요. 투자자가 묻는 기술 성숙도·지식재산을 따로 점검해요.') },
  { tool: 'HR', when: (r) => below(r, 'TM') && r.stage !== 'pre', gap: (r) => gapOf(r, 'TM'),
    why: (r) => `팀·조직이 단계 기대보다 ${-gapOf(r, 'TM')}점 낮아요. 조직 상태·역할·보상 체계를 진단해요.` },
  { tool: 'CERT', when: (r) => r.stage !== 'pre' && r.cats.TC?.score !== null && gapOf(r, 'TC') >= 0, gap: () => 0,
    why: () => '기술역량이 단계 기대 수준 이상이에요. 기업인증 요건을 점검해 투자자에게 보여 줄 외부 인정을 늘려요.' },
  { tool: 'G', when: (r) => r.stage !== 'pre', gap: () => 1, why: () => 'IR 준비 말고도 사업·재무·조직 등 회사 성장 단계 전반을 한 번에 점검해요.' },
];
export function nextSteps(r) {
  if (r.overall === null) return [];
  return RULES.map((x, i) => ({ x, i })).filter(({ x }) => x.when(r))
    .sort((a, b) => a.x.gap(r) - b.x.gap(r) || a.i - b.i).slice(0, MAX_NEXT)
    .map(({ x }) => ({ code: x.tool, name: TOOLS[x.tool].name, url: TOOLS[x.tool].url, why: x.why(r) }));
}

/** 다른 방법과의 차이 — 사실만(각 방법의 일반적인 형태 기준) */
export const COMPARE = Object.freeze([
  { name: 'BECONIC IR 진단(이 진단)', what: '9개 영역 행동 기준 문항 + 표준재무제표 3개년을 함께 보고, 투자자 질문 6가지·경계 신호·보완 로드맵·준비 서류까지', basis: '문항마다 공개 가이드·법령 출처 표기, 산식 공개, 같은 입력이면 같은 결과', out: '점수·등급, 1쪽 요약·10쪽 보고서 PDF, 재진단 비교' },
  { name: '액셀러레이터·VC 자가진단 체크리스트', what: '투자 검토 항목을 예·아니오로 확인', basis: '기관마다 다른 내부 기준', out: '체크 결과(점수·우선순위·재무 분석은 대개 없음)' },
  { name: 'IR 컨설팅(전문가)', what: '덱·재무·투자 전략을 함께 설계', basis: '컨설턴트 경험', out: '맞춤 자료(시간·비용이 들고, 진단 결과가 있으면 더 빨라요)' },
]);
