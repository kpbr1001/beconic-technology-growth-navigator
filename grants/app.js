/* =====================================================================
   BECONIC 지원사업 MATCH  —  app.js
   규칙엔진(Hard Eligibility) → Fit → Confidence. 계산은 브라우저 안에서만.
   프론트에서 외부 API 직접 호출 금지. 데이터는 ProgramProvider(BFF)를 통해서만.
   기업 입력값은 서버로 보내지 않는다(이 브라우저 localStorage에만 저장).
   ===================================================================== */
'use strict';

/* ---------- 버전 정보 (수정 시마다 갱신) ---------- */
const APP_VERSION = {
  version: 'v3.29.3',
  updated: '2026-11-19',
  changelog: [
    { v:'v3.29.3', d:'2026-12-02', note:'미리보기(OG) 이미지에서 실측이 아닌 예시 숫자(92%·87%·81%) 제거 → 체크 아이콘으로, 가운데 원은 \'자격조건 먼저 판정\' 문구로 교체(캐시 버전 v=301)' },
    { v:'v3.29.2', d:'2026-12-02', note:'카카오톡·SNS 미리보기(OG) 이미지·제목·설명 교체(새 디자인, 캐시 버전 v=300)' },
    { v:'v3.29.1', d:'2026-11-25', note:'K-Startup 공고 API 2.0(kisedKstartupService02) 우선 수집, 2.0 실패 시 1.0 자동 전환, 대상 연령(biz_trgt_age) 반영' },
    { v:'v3.29.0', d:'2026-11-19', note:'오해 방지(B안): 화면 등급 이름을 \'조건부 추천\' → \'확인 후 신청\'으로(정답셋 실측: 추천 75%·조건부 45%), 결과 목록을 \'✅ 추천\' → \'🔎 확인 후 신청\' 두 칸으로 나누고, 첫 화면 대표 숫자를 추천 건수로, 카드에 \'공고에서 확인: …\'(확인할 조건) 표시, 지원별 상위 칸 제목에서 \'추천\' 제거' },
    { v:'v3.28.0', d:'2026-11-19', note:'토스 스타일 리디자인(BECONIC 진단 공통: 회색 바탕·흰 카드·파랑 하나만 강조·56px 버튼·모바일 하단 고정 버튼, 남색 요약·상담·바닥글을 흰 면으로, 글자 대비 AA·터치 40px 이상). 시·군·구 판정 보완: \'공동구매\'의 \'동구\' 같은 오탐 차단, 공고명·기관에 같은 시·도의 다른 시·군·구가 있으면 확인 필요, 기관명 앞머리 약칭(마포·관악 등)으로 지역·내 시·군·구 판정, [광역시] + 자치구 공고는 대상 지역이 둘이어도 그 자치구로' },
    { v:'v3.27.0', d:'2026-11-01', note:'정밀도 개선(상위 10건 42.3% → 51.3%): 예비창업자에게 소상공인 사업·자금만 원하면 행사·교육·투자 연계·유공자 포상 낮춤, 공고명 (법인/개인사업자) 판정, 출산·양육 대상 확인 필요, 업력 8년 이상은 창업 사업 확인 필요, 농식품 사업은 음식점·도소매와 거리, 넷제로·혁신제품·소프트웨어 분야 한정. 결과 링크(조건을 주소에 담아 같은 매칭 다시 열기·링크 복사), 이용 측정(이벤트 이름·건수만), 카카오 챗봇 줄임말 검색(예창패·청창사·소진공 등)' },
    { v:'v3.26.1', d:'2026-11-01', note:'상담 전화번호 변경: 070-4103-4177 → 02-6124-5960(상담 안내·신청 도움받기·인쇄 머리말·푸터·카카오 챗봇 상담 카드·전화 버튼)' },
    { v:'v3.26.0', d:'2026-10-30', note:'공장·설비 투자 자금(에너지이용합리화·산업재해예방시설·구조고도화·오염방지시설·시설자금 등)은 제조·에너지·바이오 등 업종일 때만 추천, 매장형 소상인·서비스업은 확인 필요로(유통·점포 시설자금은 제외). 녹색채권·SW 지식재산(IP) 평가보증도 분야 한정. 결과 첫 화면 최대액은 예비창업자·소상인·소공인이면 10억 초과 한도를 빼고 표시(음식점 소상인에게 최대 300억 표시되던 문제)' },
    { v:'v3.25.0', d:'2026-10-30', note:'모바일 체감 개선: 글꼴을 쓰는 글자만 받는 방식으로(첫 화면 글꼴 약 4.7MB → 수백 KB), 휴대폰 뒤로가기 = 이전 화면·단계·창 닫기(앱 밖으로 나가지 않음), 카카오톡 등 앱 안 브라우저에서는 PDF 저장 대신 결과 요약 복사. 결과 첫 화면은 사업별 최대액을 더한 합계 대신 추천 건수와 1건 기준 최대액. 공고 수를 차수 묶음 기준으로 통일. 안드로이드 홈 화면 아이콘(512·maskable) 추가·아이콘 경로 오류 수정' },
    { v:'v3.24.0', d:'2026-10-30', note:'매칭 단계(깔때기) 표시: 전체 공고 → 1단계 지역·기업규모·업종 → 2단계 사업자 형태·설립연도 → 3단계 세부 자격 → 4단계 필요한 지원 맞춤 건수와 내 지역·시군구 건수, 미입력 정보 안내. 공고문 분석 확대: 신청자격 절을 읽었는데 업력·매출 등 제한이 없으면 그것도 분석 결과로 반영(운영 분석 717건 중 반영 132건 → 약 600건 예상)' },
    { v:'v3.23.0', d:'2026-10-30', note:'업종 판정 추가: 공고명으로 대상 산업(제조·ICT·바이오·에너지·유통서비스 + 방산·소방·환경·원자력·의료헬스 등)을 추론해 귀사 업종과 비교(기술을 도입·활용하는 사업은 제외), 결과 아래 \'조건은 맞는 사업\'(지역·기업형태·업종은 맞고 분야·세부 자격은 확인 필요)을 내 지역 사업 먼저 보여줌. 정밀도 41.0%→42.3%' },
    { v:'v3.22.0', d:'2026-10-30', note:'매칭 정밀도 개선: 대상이 정해진 사업(장애인기업·사회적경제·보훈·재창업·청년·중장년·위기지역·특구·업종 한정)을 해당 여부로 판정하고 모르면 \'확인 필요\'로 내림, 선택 정보 \'해당되는 항목\' 추가, 전국 공고라도 공고명·기관이 다른 지역이면 확인 필요, 차수·변경 공고는 하나로 묶고 지원별 추천에 나온 사업은 전체 목록에서 반복하지 않음. 고정 스냅샷 8개 기업 유형 상위 10건 정밀도 30.8%→41.0%' },
    { v:'v3.21.1', d:'2026-10-30', note:'카카오톡 미리보기 이미지를 Pretendard 글꼴로 다시 제작(원본 HTML 보관·재생성 스크립트), 카카오 챗봇 카드에 썸네일(맞춤 매칭·상담·진단 분야별), 지원사업 MATCH 카드 버튼 \'지원사업 찾기\'' },
    { v:'v3.21.0', d:'2026-10-30', note:'화면 디자인 정리(토스식): 선 대신 면으로 구분·넉넉한 여백·버튼 위계, 단어 단위 줄바꿈(제목·버튼이 한두 글자로 끊기지 않게), 결과 카드 정보 순서 정리(상태·마감 → 사업명 → 지원금·적합도 → 버튼), 모바일 유형 선택 한 줄 목록·입력 다음 버튼 하단 고정·상세는 아래에서 올라오는 창, 글자 대비 접근성 기준 충족' },
    { v:'v3.20.0', d:'2026-10-29', note:'카카오 챗봇 허브 서버(오픈빌더 스킬): 카톡 채널에서 사업명 검색·마감 임박·경영진단 안내·상담 연결, 진단툴 목록 한 곳에서 관리' },
    { v:'v3.19.1', d:'2026-10-29', note:'카카오톡 상담 연결: 신청 도움받기 창 맨 앞에 카카오톡 채널(비코닉) 1:1 채팅 — 누르면 요청 내용이 자동 복사되어 붙여넣기만 하면 됨, 결과 하단 상담 영역에도 카톡 상담 버튼' },
    { v:'v3.19.0', d:'2026-10-29', note:'신청 도움받기 개선: 메일 앱이 바로 열리던 방식 대신 앱 안의 창에서 필요한 도움(사업계획서·자격 확인·서류·발표)을 고르고 전화·메일·내용 복사 중 편한 방법으로 요청, 카드 버튼 디자인 정리' },
    { v:'v3.18.0', d:'2026-10-29', note:'찾은 다음 지원까지: 지금 모집이 없는 대표 사업은 \'다음 공고 예정\'(예년 공고 시기)과 공고 알림 등록(이 브라우저), 기다리던 공고가 올라오면 맨 위 알림, 카드별 \'신청 도움받기\'(사업명 자동 입력 메일), 상세에 신청 준비 체크리스트' },
    { v:'v3.17.0', d:'2026-10-29', note:'원하는 사업을 바로 찾기: 첫 질문 "지금 가장 필요한 지원"(대상별 선택지·최대 3개), 고른 지원으로 관련성 판정·대상별 대표 사업 우선·대상과 성격이 다른 공고 내림, 결과 첫 화면에 지원별 추천 3건, 사업명 검색(대상 아님이면 이유 표시)' },
    { v:'v3.16.1', d:'2026-10-29', note:'모바일에서 이번 주 마감 띠의 긴 공고명 때문에 화면이 옆으로 넘치던 문제 수정' },
    { v:'v3.16.0', d:'2026-10-29', note:'대시보드: 분야별 막대(도넛과 중복) 대신 판정 단계 퍼널(전체 공고 → 자격 대상 → 추천·조건부 → 추천), 추가정보 카드에 입력 시 자격을 확정할 수 있는 사업 수와 항목별 건수 표시' },
    { v:'v3.15.0', d:'2026-10-29', note:'결과 화면 정리: 목록은 추천·조건부만 먼저(확인 필요는 \'더 보기\'로 별도 섹션), 기본 정렬 추천순(같은 등급·적합도대는 마감 빠른 순), 이번 주 마감 띠, 대시보드 숫자 일치(도넛 합계 = 가운데 숫자), 마감임박은 추천·조건부만 집계' },
    { v:'v3.14.0', d:'2026-10-29', note:'공고문의 시·군 나열(예: "신청 가능 지역: 포항시, 경주시, 김천시")을 대상 시·군으로 인식, 3차 검증 세트(규칙 개발에 쓰지 않은 새 표본 60건)로 정확도 확인' },
    { v:'v3.13.0', d:'2026-10-29', note:'2차 검증 세트(새 표본 60건) 기반: 평가 점수표·지원율 구간표·제외 문맥·업종별 기준의 숫자를 자격 조건에서 제외, 업력(사업 개시·운영 연수)·근로자(피보험자·규모 표현·1인 기업)·대표자 연령 범위 표현 확장' },
    { v:'v3.12.0', d:'2026-10-29', note:'정확도 검증 세트(60건) 기반 개선: 우대·선택 요건의 숫자를 필수 조건에서 제외, 공고문 소재지로 여러 시·도 목록 좁히기, 시·군 이름·특례시 표기로 지역 추론' },
    { v:'v3.11.0', d:'2026-10-28', note:'공고문(PDF) 신청자격 분석: 기업마당 본문출력 PDF에서 자격 절을 추출해 업력·근로자·매출·대표자 연령·소재 시군구 판정, 공고별 결과 캐시' },
    { v:'v3.10.0', d:'2026-10-28', note:'지원금 합계는 추천 사업만, 금액 추출 오류(쉼표 숫자·사업 총액) 수정, 광역시 자치구 공고 매칭, 선택 입력(대표자 성별·연령·인증, 소상인·소공인 규모) 추가, 여성기업 전용 공고 판정' },
    { v:'v3.9.0', d:'2026-10-28', note:'매칭 정확도: 공고 본문 정형 문구(업력·매출·근로자·대표자 연령) 규칙 추출, 시·군 기관 공고를 해당 시·군으로 제한, 설립 연·월 입력으로 업력 경계 판정' },
    { v:'v3.8.1', d:'2026-10-28', note:'실시간 공고 수집 정상화: 기업마당 시간 초과(0건)·K-Startup 페이지 파라미터 오류(10건) 수정, 수집을 백그라운드·예약 함수 + Netlify Blobs 스냅샷으로 분리' },
    { v:'v3.8.0', d:'2026-10-28', note:'자가부검·레드팀 점검 반영: 공고 데이터 XSS 차단·CSP, 공개 AI 프록시 제거·비용 보호 캐시, 연령대·매출·업력 경계 판정 수정, 적합도 산식 정상화(추천 등급 복구), 지역 정식명칭 인식, 지원금액 오추출 방지, 지원금/융자 분리 합계, 마감일 한국시간 기준, 데모 날짜 자동 이동, 과장 문구 정리' },
    { v:'v3.7.0', d:'2026-09-14', note:'시군구 매칭 버그 수정: 접미사(시/군/구) 유연 비교로 남양주시=남양주=[남양주] 모두 매칭, 짧은이름(중구 등) 오탐 방지' },
    { v:'v3.6.0', d:'2026-09-14', note:'대상아님 토글 제거, 결과 개수 명확 표시(N건), 후킹 클릭시 결과이동, 필터시 전체보기 버튼' },
    { v:'v3.5.0', d:'2026-09-14', note:'결과화면 사용자중심 전면개편: 도넛을 분야별 건수로, 컨설턴트 삭제, 사업자유형 추가' },
    { v:'v3.4.0', d:'2026-09-14', note:'프로세스 단축: 지원분야 스텝·intro 제거, 결과를 지원분야별 자동 분류, 산업분류 확대' },
    { v:'v3.3.0', d:'2026-09-14', note:'AI 정밀매칭 설계: 엔진 숫자기반 판정(매출·직원·업력·연령·체납), AI스키마 정합화' },
    { v:'v3.2.0', d:'2026-09-14', note:'결과를 니즈 카테고리로 그룹핑, 세금체납 자격항목 추가' },
    { v:'v3.1.0', d:'2026-09-14', note:'지역 매칭 3단계 재설계(전국<광역<시군구)' },
    { v:'v3.0.0', d:'2026-09-14', note:'CTA 퍼널 개선, 카드 신청기간 표시, D-0 오류 수정' },
    { v:'v2.9.0', d:'2026-09-14', note:'공고 대량수집(페이지네이션)·시군구 우선노출' },
    { v:'v2.4.0', d:'2026-09-14', note:'K-Startup 다중소스 연동' },
    { v:'v2.3.0', d:'2026-09-14', note:'기업마당 API 연동: 어댑터·오케스트레이터·자동 mock폴백' },
    { v:'v2.0.0', d:'2026-09-13', note:'총지원규모 대시보드, 페르소나, 무가입 자동 재매칭' },
    { v:'v1.0.0', d:'2026-09-13', note:'초기 릴리스(규칙엔진·Fit·Confidence 분리)' }
  ]
};

/* ---------- 앱 설정 ---------- */
const APP_CONFIG = {
  // 배포 환경(https·localhost 아님)에서는 live 시도, file://·localhost는 mock.
  // BFF가 키 없음·오류·빈 결과를 돌려주면 DEMO 데이터로 폴백하고 화면에 'DEMO'로 표시한다.
  DATA_MODE: (typeof location !== 'undefined' && /^https?:/.test(location.protocol) && !/localhost|127\.0\.0\.1/.test(location.hostname)) ? 'live' : 'mock',
  MATCH_WEIGHTS: {       // 적합도 가중치 — 코드 하드코딩 금지, 여기서만 관리
    purpose: 20, semantic: 20, stage: 15, industry: 15,
    field: 10, capability: 10, amount: 5, readiness: 5
  },
  REGION_BONUS: { district: 8, sido: 5 },   // 내 시군구·내 시도 특화 사업 가점
  CLOSING_SOON_DAYS: 7,
  GROUP_LIMIT: 6,        // 분야 그룹당 처음 보여줄 카드 수
  LIST_LIMIT: 30,        // 필터 목록 처음 보여줄 카드 수
  PRINT_LIMIT: 30        // PDF에 싣는 최대 사업 수(추천순 상위)
};

/* =====================================================================
   날짜 — 모두 사용자 기기의 '달력 날짜' 기준(한국 사용자 = KST).
   v3.7은 'YYYY-MM-DD'를 UTC 자정으로 해석해 오전 9시 전 D-day가 하루 늘어났다.
   ===================================================================== */
const MS_DAY = 86400000;
function startOfToday(){ const d=new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }
let TODAY = startOfToday();
const CURRENT_YEAR = new Date().getFullYear();
function parseYmd(s){
  const m = String(s||'').match(/^(\d{4})-(\d{2})-(\d{2})/);
  if(!m) return null;
  const d = new Date(+m[1], +m[2]-1, +m[3]);
  return isNaN(d.getTime()) ? null : d;
}
function ymd(d){ return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; }
function daysBetween(a,b){ return Math.round((b-a)/MS_DAY); }

/* DEMO 데이터는 _meta.baseDate 기준 날짜를 오늘로 옮겨 쓴다(시간이 지나도 예시가 전부 마감으로 바뀌지 않게). */
function shiftDemoDates(programs, baseDate){
  const base = parseYmd(baseDate); if(!base) return programs;
  const off = daysBetween(base, TODAY);
  const mv = s=>{ const d=parseYmd(s); if(!d) return s; d.setDate(d.getDate()+off); return ymd(d); };
  return programs.map(p=>({ ...p, applicationStart:mv(p.applicationStart), applicationEnd:mv(p.applicationEnd), sourcePublishedAt:mv(p.sourcePublishedAt) }));
}

/* =====================================================================
   출력 안전 — 공고 데이터(외부 API)는 모두 신뢰하지 않는 문자열로 취급
   ===================================================================== */
function esc(s){ return String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function safeUrl(u){
  try{ const x=new URL(String(u||''), 'https://example.invalid/'); return (/^https?:$/.test(x.protocol) && x.hostname!=='example.invalid') ? x.href : ''; }
  catch{ return ''; }
}
const strArr = v => Array.isArray(v) ? v.filter(x=>typeof x==='string') : [];
const finiteOrNull = v => (typeof v==='number' && Number.isFinite(v)) ? v : null;
/* BFF·DEMO 응답을 엔진이 기대하는 모양으로 강제(배열·숫자 타입) */
function normalizeProgram(p){
  if(!p || typeof p!=='object' || typeof p.programName!=='string' || p.sourceProgramId==null) return null;
  const q = { ...p, sourceProgramId:String(p.sourceProgramId) };
  for(const k of ['supportPurposes','targetBusinessType','targetRegions','targetDistricts','targetIndustries','excludedIndustries','certificationConditions','specialRequirements','preferenceConditions']) q[k]=strArr(p[k]);
  for(const k of ['businessAgeMin','businessAgeMax','representativeAgeMin','representativeAgeMax','revenueMin','revenueMax','employeeMin','employeeMax','supportAmountMax']) q[k]=finiteOrNull(p[k]);
  return q;
}

/* =====================================================================
   Adapter Layer — 데이터 출처 추상화
   ===================================================================== */
const ProgramProvider = {
  lastMode: 'mock',      // 마지막 로드의 실제 데이터 소스 (mock | live)
  lastFetchedAt: null,
  lastSourceCounts: {},
  lastEnriched: 0,
  _p: null,
  // 같은 페이지에서 한 번만 불러온다(v3.7은 히어로 숫자용·분석용으로 BFF를 두 번 호출).
  fetchPrograms(){
    if(!this._p) this._p = this._load().catch(e=>{ this._p=null; throw e; });
    return this._p;
  },
  async _load(){
    if(APP_CONFIG.DATA_MODE === 'live'){
      try{
        const r = await fetch('/.netlify/functions/programs');
        const data = await r.json();
        if(data && data.mode==='live' && Array.isArray(data.programs) && data.programs.length){
          const list = data.programs.map(normalizeProgram).filter(Boolean);
          if(list.length){
            this.lastMode='live'; this.lastFetchedAt=data.fetchedAt||new Date().toISOString();
            this.lastSourceCounts=data.sourceCounts||{}; this.lastEnriched=+data.enriched||0;
            return list;
          }
        }
      }catch{ /* 폴백 */ }
    }
    this.lastMode='mock';
    const mock = window.__MOCK_PROGRAMS__;
    if(!mock || !Array.isArray(mock.programs)) throw new Error('DEMO 데이터 없음');
    this.lastFetchedAt = new Date().toISOString();
    return shiftDemoDates(mock.programs, mock._meta && mock._meta.baseDate).map(normalizeProgram).filter(Boolean);
  }
};

/* =====================================================================
   상수 · 선택지 정의
   ===================================================================== */
const REGIONS = ['서울','경기','인천','부산','대구','광주','대전','울산','세종','강원','충북','충남','전북','전남','경북','경남','제주'];

/* 시·도별 시·군·구 (선택 입력 — 안 골라도 시·도 단위 매칭) */
const DISTRICTS = {
  '서울':['강남구','강동구','강북구','강서구','관악구','광진구','구로구','금천구','노원구','도봉구','동대문구','동작구','마포구','서대문구','서초구','성동구','성북구','송파구','양천구','영등포구','용산구','은평구','종로구','중구','중랑구'],
  '경기':['수원시','성남시','고양시','용인시','부천시','안산시','안양시','남양주시','화성시','평택시','의정부시','시흥시','파주시','광명시','김포시','군포시','광주시','이천시','양주시','오산시','구리시','안성시','포천시','의왕시','하남시','여주시','동두천시','과천시','가평군','연천군','양평군'],
  '인천':['중구','동구','미추홀구','연수구','남동구','부평구','계양구','서구','강화군','옹진군'],
  '부산':['중구','서구','동구','영도구','부산진구','동래구','남구','북구','해운대구','사하구','금정구','강서구','연제구','수영구','사상구','기장군'],
  '대구':['중구','동구','서구','남구','북구','수성구','달서구','달성군','군위군'],
  '광주':['동구','서구','남구','북구','광산구'],
  '대전':['동구','중구','서구','유성구','대덕구'],
  '울산':['중구','남구','동구','북구','울주군'],
  '세종':['세종시'],
  '강원':['춘천시','원주시','강릉시','동해시','태백시','속초시','삼척시','홍천군','횡성군','영월군','평창군','정선군','철원군','화천군','양구군','인제군','고성군','양양군'],
  '충북':['청주시','충주시','제천시','보은군','옥천군','영동군','증평군','진천군','괴산군','음성군','단양군'],
  '충남':['천안시','공주시','보령시','아산시','서산시','논산시','계룡시','당진시','금산군','부여군','서천군','청양군','홍성군','예산군','태안군'],
  '전북':['전주시','군산시','익산시','정읍시','남원시','김제시','완주군','진안군','무주군','장수군','임실군','순창군','고창군','부안군'],
  '전남':['목포시','여수시','순천시','나주시','광양시','담양군','곡성군','구례군','고흥군','보성군','화순군','장흥군','강진군','해남군','영암군','무안군','함평군','영광군','장성군','완도군','진도군','신안군'],
  '경북':['포항시','경주시','김천시','안동시','구미시','영주시','영천시','상주시','문경시','경산시','의성군','청송군','영양군','영덕군','청도군','고령군','성주군','칠곡군','예천군','봉화군','울진군','울릉군'],
  '경남':['창원시','진주시','통영시','사천시','김해시','밀양시','거제시','양산시','의령군','함안군','창녕군','고성군','남해군','하동군','산청군','함양군','거창군','합천군'],
  '제주':['제주시','서귀포시']
};

// 산업분류 — 지원사업 공고 기준 (그룹별)
const INDUSTRY_GROUPS = [
  { group:'제조·소재', items:['제조업','금속·소재 성형가공','기계·장비','전기·전자부품','화학·섬유','반도체·디스플레이','미래형선박·조선'] },
  { group:'ICT·SW', items:['정보통신(ICT)','SW·시스템통합','AI·빅데이터','사이버보안','게임·콘텐츠','블록체인·양자'] },
  { group:'바이오·헬스', items:['바이오·제약','의료기기·헬스케어','기능성식품','뷰티·화장품'] },
  { group:'신산업·에너지', items:['신재생에너지·2차전지','자율주행·모빌리티','로봇·드론','우주·항공','스마트시티·IoT'] },
  { group:'유통·서비스', items:['도소매업','음식점업(F&B)','관광·MICE·숙박','물류·유통','교육(에듀테크)','지식서비스(컨설팅·HR)','디자인'] },
  { group:'기타', items:['건설·건축','농림수산업','문화·예술·미디어','부동산(프롭테크)','환경·수자원','서비스업(기타)','해당없음'] }
];
const INDUSTRIES = INDUSTRY_GROUPS.flatMap(g=>g.items.map(v=>({v, group:g.group})));

// 시군구 매칭: 사용자 선택 시군구가 공고 텍스트에 있는지 (접미사 유연 비교)
// 앞 글자가 한글이 아닐 때만(‘공동구매’의 ‘동구’, ‘집중구간’의 ‘중구’ 같은 오탐 방지)
const wordAt = (hay, w) => new RegExp(`(?<![가-힣])${w.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')}`).test(hay);
function districtMatch(district, hay){
  if(!district || !hay) return false;
  if(wordAt(hay, district)) return true;
  const base = district.replace(/(특별자치시|특별자치도|특별시|광역시|시|군|구)$/,'');
  if(base.length < 2) return false;         // 중구·동구 등은 정확일치만(오탐 방지)
  return wordAt(hay, base);
}
/* 공고명·기관명에 나온 같은 시·도의 시·군·구(정식 이름) — 서버가 대상 시·군·구를 못 정한 공고의 보완 */
function namedDistricts(p, sido){
  const t = `${p.programName||''} ${p.agency||''} ${p.executingAgency||''}`;
  return (DISTRICTS[sido]||[]).filter(d=>wordAt(t, d));
}

// 세부산업 → 매칭용 대분류(공고 targetIndustries 값과 호환)
function industryToBroad(ind){
  if(!ind) return null;
  const M = {
    '제조업':'제조업','금속·소재 성형가공':'제조업','기계·장비':'제조업','전기·전자부품':'제조업',
    '화학·섬유':'제조업','반도체·디스플레이':'제조업','미래형선박·조선':'제조업',
    '정보통신(ICT)':'정보통신업','SW·시스템통합':'정보통신업','AI·빅데이터':'정보통신업',
    '사이버보안':'정보통신업','게임·콘텐츠':'정보통신업','블록체인·양자':'정보통신업',
    '바이오·제약':'과학기술','의료기기·헬스케어':'과학기술','기능성식품':'제조업','뷰티·화장품':'제조업',
    '신재생에너지·2차전지':'제조업','자율주행·모빌리티':'제조업','로봇·드론':'제조업',
    '우주·항공':'제조업','스마트시티·IoT':'정보통신업',
    '도소매업':'도소매업','음식점업(F&B)':'음식점업','관광·MICE·숙박':'서비스업',
    '물류·유통':'도소매업','교육(에듀테크)':'서비스업','지식서비스(컨설팅·HR)':'서비스업','디자인':'서비스업',
    '건설·건축':'건설업','농림수산업':'기타','문화·예술·미디어':'서비스업',
    '부동산(프롭테크)':'서비스업','환경·수자원':'기타','서비스업(기타)':'서비스업','해당없음':'기타'
  };
  return M[ind] || ind;
}

const SUPPORT_FIELDS = [
  {v:'정책자금/금융', p:['정책자금/금융']}, {v:'R&D/기술', p:['R&D/기술']}, {v:'창업', p:['창업']},
  {v:'사업화', p:['사업화']}, {v:'판로/유통', p:['판로']}, {v:'마케팅', p:['마케팅']}, {v:'수출', p:['수출']},
  {v:'인력', p:['인력']}, {v:'경영/컨설팅', p:['경영','컨설팅']}, {v:'시설/공간', p:['시설/공간']},
  {v:'디지털전환', p:['디지털전환']}, {v:'제조혁신', p:['제조혁신']}
];
function needToPurposes(need){ const f=SUPPORT_FIELDS.find(x=>x.v===need); return f?f.p:[need]; }

/* 필요 지원(대상별) — 사용자가 고른 '지금 원하는 지원'으로 공고 관련성을 판정한다.
   p: 공고 목록의 지원분야, kw: 공고명·개요 키워드(공고명에 있으면 더 강한 근거) */
const NEEDS = {
  fund:    {label:'운영·사업 자금', sub:'융자·보증·이자지원', p:['정책자금/금융'], kw:/정책자금|육성자금|융자|대출|특례보증|보증|이차보전|이자\s*지원|경영안정자금/},
  grant:   {label:'사업화 자금', sub:'창업 보조금·패키지', p:['사업화','창업'], kw:/사업화|패키지|사관학교|창업중심대학|생애최초|창업지원금|시제품/},
  space:   {label:'공간·멘토링·교육', sub:'입주·보육·액셀러레이팅', p:['시설/공간'], kw:/입주|보육|창업공간|멘토링|액셀러|아카데미|교육생|부트캠프/},
  invest:  {label:'투자 연계', sub:'TIPS·IR·크라우드펀딩', p:[], kw:/투자|TIPS|팁스|\bIR\b|데모데이|크라우드펀딩|엔젤/},
  rnd:     {label:'R&D 과제', sub:'기술개발·실증', p:['R&D/기술'], kw:/R&D|기술개발|연구개발|실증|기술사업화/},
  voucher: {label:'바우처', sub:'혁신·수출·AI·데이터', p:[], kw:/바우처/},
  cert:    {label:'인증·특허·시험', sub:'지식재산·시험인증', p:[], kw:/인증|특허|지식재산|\bIP\b|시험|표준/},
  env:     {label:'가게·시설 개선', sub:'환경개선·간판·인테리어', p:[], kw:/(?<!노동)환경개선|시설개선|점포.*개선|리모델링|간판|인테리어|노후\s*(점포|시설|설비)|에너지\s*효율|고효율/},
  online:  {label:'판로·온라인 판매', sub:'입점·라이브커머스·홍보', p:['판로','마케팅'], kw:/판로|온라인|입점|라이브커머스|쇼핑|배달|홍보|마케팅|박람회|판매/},
  digital: {label:'디지털·스마트 도입', sub:'스마트상점·키오스크', p:['디지털전환'], kw:/디지털|스마트상점|스마트기술|키오스크|스마트오더|DX/},
  smart:   {label:'스마트공장·설비', sub:'제조혁신·자동화', p:['제조혁신'], kw:/스마트공장|스마트\s*제조|제조혁신|설비|공정|자동화|스마트공방/},
  export:  {label:'수출·해외진출', sub:'수출바우처·해외전시', p:['수출'], kw:/수출|해외|글로벌|무역|바이어/},
  hire:    {label:'인력 채용·고용', sub:'인건비·일자리', p:['인력'], kw:/채용|고용|인력|일자리|인건비|근로자/},
  relief:  {label:'경영안정·재기', sub:'희망리턴·폐업·공공요금', p:[], kw:/경영안정|재기|재창업|희망리턴|폐업|재도전|카드수수료|전기요금|공공요금|경영개선/},
};
const PERSONA_NEEDS = {
  '예비창업자':['grant','space','invest','cert'],
  '소상인':['fund','env','online','digital','relief','hire'],
  '소공인':['fund','smart','online','cert','rnd','relief'],
  '중소기업':['fund','rnd','smart','export','hire','voucher','invest','cert']
};
const MAX_NEEDS = 3;
/* 공고가 필요 지원에 맞는 정도: 2 공고명에 키워드 · 1 지원분야 일치 · 0.5 개요에만 키워드 · 0 무관
   (지원별 추천 3건에는 1 이상만 — 개요에 한 번 나온 단어만으로는 고르지 않음) */
function needMatch(p, need){
  const n = NEEDS[need]; if(!n) return 0;
  if(n.kw.test(p.programName||'')) return 2;
  if((p.supportPurposes||[]).some(x=>n.p.includes(x))) return 1;
  if(n.kw.test(p.supportDescription||'')) return 0.5;
  return 0;
}
/* 대상별 대표 사업(공고명 기준) — 같은 조건이면 위로 */
const FLAGSHIP = {
  '예비창업자':/예비창업패키지|청년창업사관학교|신사업창업사관학교|창업중심대학|생애최초/,
  '소상인':/소상공인\s*정책자금|소상공인.*(자금|대출|융자)|희망리턴|스마트상점|스마트기술\s*보급|경영환경개선|카드수수료|소상공인.*(디지털|온라인|판로|경영안정|재기)/,
  '소공인':/소공인|스마트공방|소상공인\s*정책자금|공동기반시설/,
  '중소기업':/스마트공장|스마트\s*제조혁신|수출바우처|혁신바우처|중소기업\s*정책자금|중소기업\s*육성자금|중소기업육성자금|TIPS|팁스|창업성장기술개발|초기창업패키지|창업도약패키지/
};
/* 대표 사업 이름이 들어간 부대 행사(설명회·아카데미·특강 등) — 본 공고로 보지 않음 */
const SIDE_EVENT = /설명회|아카데미|교육생|특강|캠프|IR\s*전략|워크숍/;
/* 행사·교육·참가자 모집 성격 공고 — 자금(운영·사업화·투자·R&D·바우처)만 원하는 기업에는 관련성이 낮다 */
const STARTUP_PROGRAM = /(?<!재)창업(?!\s*(?:도시|진흥원|지원센터|보육센터|경제))|스타트업|딥테크\s*스튜디오/;
/* 지원사업이 아닌 공고(유공자 포상·시상 신청) — 필요한 지원과 상관없이 아래로 */
const NOT_SUPPORT = /유공자|포상\s*(?:신청|계획|공고)|시상식/;
const EVENT_LIKE = /포럼|설명회|세미나|워크숍|박람회|전시회|참가\s*신청|참가자|참여자\s*모집|수강생|교육생|교육\s*프로그램|(?:과정|교육)\s*(?:참여|모집)|아카데미|캠프|특강|공모전|경진대회|판매\s*사이트/;
const MONEY_NEEDS = ['fund','grant','invest','rnd','voucher'];
/* 지분 투자 연계(TIPS·LIPS·투자유치) — 융자·보조금을 원하는 기업에는 다른 성격(크라우드펀딩은 판로·자금 성격이라 제외) */
const INVEST_LINK = /투자\s*연계|투[ㆍ·]?\s*융자\s*연계|투자\s*유치|TIPS|팁스|립스|LIPS|엔젤/;
/* 대상과 성격이 다른 공고(공고명 기준) — 자격에 걸리지 않아도 관련성이 낮아 아래로 */
const MISFIT = {
  // 예비창업자: '소상공인' 대상 사업은 사업자등록 후 대상(예비·창업·재창업을 함께 뽑는 공고는 제외)
  '예비창업자':/융자|대출|특례보증|이차보전|스마트공장|수출바우처|채용|고용장려|딥테크|출연\(연\)|^(?!.*(?:예비|창업|희망리턴)).*소상공인/,
  '소상인':/국제공동|국제협력|딥테크|연구개발|기술개발|R&D|실증|반도체|바이오|양자|우주|스마트공장|TIPS|팁스|IP투자|핀테크|방송영상|MWC|CES|출연\(연\)|수출|중견|중소기업\s*정책자금/,   // 소상공인은 소상공인 정책자금 대상(중진공 정책자금은 중소기업)
  '소공인':/국제공동|국제협력|딥테크|양자|우주|반도체|핀테크|방송영상|MWC|CES/
};

const COMPANY_TYPES = [
  {v:'예비창업자', s:'아직 사업자등록 전'},
  {v:'소상인',     s:'소매·음식·서비스업 소규모'},
  {v:'소공인',     s:'제조업 10인 미만'},
  {v:'중소기업',   s:'법인·개인사업자'}
];
const BIZ_REG_TYPES = ['개인사업자','법인사업자'];
/* 보유 인증(선택 입력). 하나라도 답하면 나머지는 '없음'(false), 답하지 않으면 모름(null) */
const CERTS = [
  {k:'ventureCertified', label:'벤처기업', kw:/벤처기업|벤처\s*확인/},
  {k:'innobiz', label:'이노비즈', kw:/이노비즈|기술혁신형/},
  {k:'mainbiz', label:'메인비즈', kw:/메인비즈|경영혁신형/},
  {k:'researchInstitute', label:'기업부설연구소·연구전담부서', kw:/부설연구소|연구전담부서|연구개발전담/},
  {k:'patentStatus', label:'특허 보유', kw:/특허/}
];
const CERT_KEYS = CERTS.map(c=>c.k);
/* 대상 한정 사업(공고명·기관 기준) — 해당 기업만 신청할 수 있는 사업. 선택 정보 '해당되는 항목'으로 판정한다.
   strict: 답했는데 해당 없으면 대상 아님 / 아니면 확인 필요. notEmp: 고용·채용 사업(장애인 '고용' 지원 등)은 채용 대상이라 제외 */
const SPECIAL_TARGETS = [
  {k:'disabled', label:'장애인기업', re:/장애인/, agency:true, notEmp:true, strict:true},
  {k:'social',   label:'사회적경제기업', sub:'사회적기업·협동조합·마을기업', re:/사회적\s*(?:경제|기업)|협동조합|마을기업|자활기업|소셜\s*벤처/, agency:true, strict:true},
  {k:'veteran',  label:'제대군인·보훈', re:/보훈|국가유공자|제대군인|전역\s*(?:예정\s*)?장병/, notEmp:true, strict:true},
  {k:'restart',  label:'재창업·폐업(예정)', re:/재창업|재도전|재기\s*(?:지원|창업|자금)|폐업|사업\s*정리/, strict:false}
];
const SPECIAL_KEYS = SPECIAL_TARGETS.map(x=>x.k);
const EMPLOY_PROGRAM = /고용|채용|일자리|근로자|인턴|직무|훈련|장려금/;
const ZONE_ONLY = /위기\s*지역|산업위기|고용위기|연구개발특구|규제자유특구/;
const SENIOR_ONLY = /중장년|신중년|시니어/;
const YOUTH_ONLY = /청년(?!몰)/;   // 공고명에 '청년'(대체로 만 39세 이하) — 청년몰은 상가 이름이라 제외
/* 업종이 정해진 사업(공고명 기준) — 업종이 멀면 관련도 낮춤(자격 확정은 공고 확인) */
const TECH_GROUPS = ['제조·소재','ICT·SW','바이오·헬스','신산업·에너지'];
const SECTOR_ONLY = [
  {label:'문화·콘텐츠', re:/문화산업|콘텐츠|게임|웹툰|방송|영상\s*(?:제작|기업)|출판|음악|공연|로케이션/, ok:c=>['게임·콘텐츠','문화·예술·미디어','디자인'].includes(c.industry)},
  {label:'관광', re:/관광(?:진흥|사업|기업|객)|여행업|숙박업|MICE/, ok:c=>['관광·MICE·숙박'].includes(c.industry)},
  {label:'뷰티', re:/K-?뷰티|화장품/, ok:c=>['뷰티·화장품'].includes(c.industry)},
  {label:'핀테크·금융', re:/핀테크|금융\s*테스트베드|마이데이터/, ok:c=>INDUSTRIES.find(i=>i.v===c.industry)?.group==='ICT·SW'},
  {label:'방산', re:/방산|국방|방위산업/, ok:c=>['제조·소재','신산업·에너지','ICT·SW'].includes(industryGroup(c.industry))},
  {label:'소방산업', re:/소방\s*(?:산업|기업|제품)/, ok:c=>industryGroup(c.industry)==='제조·소재'},
  {label:'환경·기후', re:/환경\s*(?:기업|산업)|기후\s*테크|녹색\s*(?:산업|기업|채권)|넷제로|탄소\s*중립/, ok:c=>c.industry==='환경·수자원' || industryGroup(c.industry)==='신산업·에너지'},
  {label:'원자력·방사선', re:/원자력|방사선/, ok:c=>['제조·소재','신산업·에너지','바이오·헬스'].includes(industryGroup(c.industry))},
  {label:'의료·헬스', re:/슬립\s*테크|의료기기|디지털\s*헬스|헬스케어/, ok:c=>industryGroup(c.industry)==='바이오·헬스'},
  // 공장·설비 투자 자금(에너지 절약·산재 예방·오염 방지 시설 등) — 매장형 소상인·서비스업과는 거리가 멀다(정답셋: 음식점 0 · 기계 소공인 1). 유통·점포 시설자금은 제외
  {label:'산업 시설·설비', re:/에너지이용합리화|산업재해예방시설|구조고도화|오염방지시설|시설\s*(?:자금|투자)|설비\s*(?:자금|투자)/, skip:/유통|소상공인|상점|점포|전통시장/,
    ok:c=>['제조·소재','신산업·에너지','바이오·헬스'].includes(industryGroup(c.industry)) || ['건설·건축','환경·수자원','물류·유통','농림수산업','기능성식품'].includes(c.industry)},
  {label:'소프트웨어', re:/소프트웨어\s*(?:기업|산업|지식재산|IP)|(?<![A-Za-z])SW\s*(?:기업|지식재산|IP)/, ok:c=>industryGroup(c.industry)==='ICT·SW'},
  {label:'혁신제품(공공조달)', re:/혁신제품/, ok:c=>TECH_GROUPS.includes(industryGroup(c.industry))},
  {label:'기술기업', re:/기술임치|기술가치평가|기술보호|기술분쟁|IP\)?\s*(?:평가\s*)?(?:보증|담보)|지식재산권?\s*(?:\(IP\)\s*)?평가/, ok:c=>TECH_GROUPS.includes(INDUSTRIES.find(i=>i.v===c.industry)?.group)}
];
/* 공고명으로 대상 산업 추론 — 목록 데이터에 업종 조건이 없어서(운영 0%) 공고명의 산업 표현을 업종 그룹과 비교한다.
   기술을 '도입·활용'하는 사업(AI 바우처·AI 교육 등)은 그 기술 업종 대상이 아니라서 ICT는 '○○ 기업·산업·창업·실증'처럼 업종을 가리킬 때만 */
const PROGRAM_SECTORS = [
  {g:'제조·소재', re:/제조|공장|소공인|기계장비|뿌리\s*(?:기업|산업)|금형|주조|용접|열처리|표면처리|소재|부품|공작기계|섬유|화학|반도체|디스플레이|조선|금속|기계\s*(?:산업|부품|기업)/},
  {g:'ICT·SW', re:/(?:소프트웨어|(?<![A-Za-z])SW|ICT|정보통신|인공지능|(?<![A-Za-z])AI|빅데이터|클라우드|메타버스|블록체인|정보보호|사이버\s*보안|게임)\s*(?:·\s*\S+\s*)?(?:기업|산업|스타트업|창업|분야|전문기업|개발사|실증|융합|센터)/},
  {g:'바이오·헬스', re:/바이오|제약|의약|의료기기|헬스케어|디지털\s*헬스|화장품|뷰티|건강기능/},
  {g:'신산업·에너지', skip:/이용|효율|절감|합리화|보급|바우처|전환|진단|감량/, re:/에너지|태양광|수소|2차\s*전지|이차전지|배터리|모빌리티|자율주행|자동차|드론|로봇|우주|항공|스마트시티|(?<![A-Za-z])IoT/},
  {g:'유통·서비스', re:/전통시장|상점가|상권|골목|외식|음식점|식당|프랜차이즈|도소매|숙박|관광|서비스업/}
];
function programSectors(p){ const n=p.programName||''; return PROGRAM_SECTORS.filter(x=>x.re.test(n) && !(x.skip && x.skip.test(n))).map(x=>x.g); }
function industryGroup(ind){ return INDUSTRIES.find(i=>i.v===ind)?.group || null; }
function sectorMismatch(p, c){ if(!c.industry) return null; const n=p.programName||''; return SECTOR_ONLY.find(x=>x.re.test(n) && !(x.skip && x.skip.test(n)) && !x.ok(c)) || null; }
const AGRI_ONLY = /농업인|어업인|농어업인|귀농|귀어|농식품|농업경영체|해양수산|수산(?!부산물)|축산|임업|산림/;
// 농식품부·해수부 사업은 농업경영체·식품 제조 대상 — 음식점·도소매(매장)는 대체로 대상 밖(정답셋: 농식품 크라우드펀딩·글로벌성장패키지 0)
const AGRI_NEAR = ['농림수산업','기능성식품','물류·유통','바이오·제약','환경·수자원'];
/* 농·수산·식품 분야 사업인데 업종이 멀면 관련도 낮음(자격 확정은 공고 확인) */
function agriMismatch(p, c){ return !!c.industry && AGRI_ONLY.test(p.programName||'') && !AGRI_NEAR.includes(c.industry); }

/* '전국' 공고인데 공고명·기관에 시·도가 있으면(예: 강원창조경제혁신센터) 그 지역 중심 사업일 가능성 — 다른 지역은 '확인 필요' */
const SIDO_LONG = [[/경상남도/,'경남'],[/경상북도/,'경북'],[/전라남도/,'전남'],[/전라북도|전북특별자치도/,'전북'],[/충청남도/,'충남'],[/충청북도/,'충북'],
  [/강원특별자치도|강원도/,'강원'],[/제주특별자치도|제주도/,'제주'],[/세종특별자치시/,'세종']];
const SIDO_TOKEN = new RegExp('(?<![가-힣])('+REGIONS.join('|')+')(?=$|[^가-힣]|특별|광역|도(?![가-힣])|시(?![가-힣])|권|지역|창조|테크노|경제|산업|소재|청(?![가-힣])|센터|신용|정보|글로벌|혁신|중소|형|연구개발특구|특구|바이오|콘텐츠|문화|관광|디자인|과학|일자리|여성|청년|사회)','g');
/* 한 시·도에만 있는 시·군·구 이름(예: 강동구 → 서울, 화성시 → 경기). 중구·동구·고성군처럼 겹치는 이름은 쓰지 않는다 */
const UNIQUE_DISTRICT = (()=>{ const n={}; for(const [sido,ds] of Object.entries(DISTRICTS)) for(const d of ds) (n[d]=n[d]||[]).push(sido);
  return Object.fromEntries(Object.entries(n).filter(([d,s])=>s.length===1 && d.length>=3 && d!=='세종시').map(([d,s])=>[d,s[0]])); })();
const DISTRICT_TOKEN = new RegExp('(?<![가-힣])('+Object.keys(UNIQUE_DISTRICT).join('|')+')','g');
/* 기관명 앞머리의 시·군·구 약칭(예: '마포청년창업센터' → 서울, '해운대구청' 아님 '해운대문화원' → 부산) */
const DISTRICT_BASE = Object.fromEntries(Object.entries(UNIQUE_DISTRICT).map(([d,s])=>[d.replace(/(시|군|구)$/,''),[d,s]]).filter(([b])=>b.length>=2 && !REGIONS.includes(b)));
function agencyDistrict(p){
  for(const raw of [p.agency, p.executingAgency]){ if(!raw) continue;
    const a=String(raw).replace(/^\s*(?:재단법인|사단법인|\((?:재|사)\)|㈔|㈜)\s*/,'');   // '재단법인 관악중소벤처진흥원' → '관악…'
    for(const [b,[d,s]] of Object.entries(DISTRICT_BASE)) if(a.startsWith(b)) return {district:d, sido:s}; }
  return null;
}
function regionHint(p){
  const s=`${p.programName||''} ${p.agency||''} ${p.executingAgency||''}`;
  const out=new Set([...s.matchAll(SIDO_TOKEN)].map(m=>m[1]));
  for(const m of s.matchAll(DISTRICT_TOKEN)) out.add(UNIQUE_DISTRICT[m[1]]);
  const ad=agencyDistrict(p); if(ad) out.add(ad.sido);
  // 개요 첫머리의 '○○도 소재 …' — 전국 공고로 올라왔지만 특정 시·도 기업만 대상인 경우(예: '경상북도 소재 퍼스널케어 기업')
  const lead=String(p.supportDescription||'').slice(0,400);
  for(const m of lead.matchAll(/([가-힣]{2,7})\s*(?:내\s*)?소재\s*[^.☞\n]{0,30}?(?:기업|업체|사업자|소상공인)/g)){
    const w=m[1].replace(/(특별자치도|특별자치시|특별시|광역시|도)$/,'');
    const hit=REGIONS.find(r=>r===w) || (SIDO_LONG.find(([re])=>re.test(m[1]))||[])[1];
    if(hit) out.add(hit);
  }
  for(const [re,k] of SIDO_LONG) if(re.test(s)) out.add(k);
  return out.size>3 ? [] : [...out];   // 여러 시·도를 나열한 공고는 전국으로 둔다
}

/* 구간 입력 → 범위 [하한, 상한]. 구간이 요건을 걸치면 '확인 필요'로 판정한다(중간값 비교 금지). */
const AGE_BANDS = {'20대':[20,29],'30대':[30,39],'40대':[40,49],'50대':[50,59],'60대이상':[60,120]};
const REVENUE_BANDS = {'매출없음':[0,0],'5억미만':[0,4.99],'5-10억':[5,9.99],'10-30억':[10,29.99],'30-50억':[30,49.99],'50-100억':[50,99.99],'100억이상':[100,Infinity]}; // 억 원
const EMPLOYEE_BANDS = {'1-4인':[1,4],'5-9인':[5,9],'10-29인':[10,29],'30-99인':[30,99],'100인이상':[100,Infinity]};

/* 사용자 유형 → 공고 targetBusinessType 후보 (사업자 형태 반영) */
function userTargets(c){
  if(c.companyType==='예비창업자') return ['예비창업자'];
  const out = new Set();
  if(c.companyType==='소상인' || c.companyType==='소공인') out.add('소상공인');
  if(c.bizRegType==='법인사업자') out.add('법인');
  else if(c.bizRegType==='개인사업자') out.add('개인사업자');
  else { out.add('법인'); out.add('개인사업자'); }
  return [...out];
}

/* Company Schema 초기값 — 모르는 값은 null */
function blankCompany(){
  return {
    companyType:null, bizRegType:null,
    region:null, district:null, establishedYear:null, establishedMonth:null, businessAge:null,
    industry:null, businessDescription:null, supportNeeds:[],
    revenueRange:null, employeeCount:null, representativeAge:null,
    representativeGender:null, ventureCertified:null, researchInstitute:null,
    exportHistory:null, patentStatus:null, innobiz:null, mainbiz:null,
    taxArrears:null,  // 국세·지방세 체납 여부
    specialStatus:null   // 해당되는 항목(SPECIAL_TARGETS 키 배열). null=답 안 함, []=해당 없음
  };
}

/* 저장값(localStorage·임시저장)을 다시 쓸 때는 허용 목록 값만 받는다(변조된 값이 화면·판정에 들어가지 않게). */
function sanitizeCompany(raw){
  const c = blankCompany(); if(!raw || typeof raw!=='object') return c;
  const pick = (v,list)=> list.includes(v) ? v : null;
  c.companyType = pick(raw.companyType, COMPANY_TYPES.map(t=>t.v));
  c.bizRegType = pick(raw.bizRegType, BIZ_REG_TYPES);
  c.region = pick(raw.region, REGIONS);
  c.district = c.region ? pick(raw.district, DISTRICTS[c.region]||[]) : null;
  c.industry = pick(raw.industry, INDUSTRIES.map(i=>i.v));
  const y = parseInt(raw.establishedYear,10);
  if(y>=1960 && y<=CURRENT_YEAR){
    c.establishedYear=String(y); c.businessAge=CURRENT_YEAR-y;
    const mo=parseInt(raw.establishedMonth,10);
    if(mo>=1 && mo<=12 && !(y===CURRENT_YEAR && mo>new Date().getMonth()+1)) c.establishedMonth=mo;
  }
  c.revenueRange = pick(raw.revenueRange, Object.keys(REVENUE_BANDS));
  c.employeeCount = pick(raw.employeeCount, Object.keys(EMPLOYEE_BANDS));
  c.representativeAge = pick(raw.representativeAge, Object.keys(AGE_BANDS));
  for(const k of ['exportHistory','taxArrears',...CERT_KEYS]) c[k] = typeof raw[k]==='boolean' ? raw[k] : null;
  c.representativeGender = pick(raw.representativeGender, ['여성','남성']);
  c.specialStatus = Array.isArray(raw.specialStatus) ? [...new Set(raw.specialStatus.filter(x=>SPECIAL_KEYS.includes(x)))] : null;
  const allowed = PERSONA_NEEDS[c.companyType] || Object.keys(NEEDS);
  c.supportNeeds = Array.isArray(raw.supportNeeds) ? [...new Set(raw.supportNeeds.filter(x=>allowed.includes(x)))].slice(0, MAX_NEEDS) : [];
  return c;
}

/* =====================================================================
   Matching Engine — Deadline → HardEligibility → Fit → Confidence → State
   ===================================================================== */

/* ---- 날짜 리스크 ---- */
function deadlineState(p){
  const start = parseYmd(p.applicationStart);
  const end   = parseYmd(p.applicationEnd);
  if(end === null){
    if(p.recruitInProgress === true) return {state:'OPEN', dday:null};
    if(p.recruitInProgress === false) return {state:'CLOSED', dday:null};
    if(start && start > TODAY) return {state:'UPCOMING', dday:daysBetween(TODAY,start)};
    if(p.applicationEndText) return {state:'OPEN', dday:null};   // '예산 소진시까지' 등 상시
    return {state:'UNKNOWN', dday:null};
  }
  const dEnd = daysBetween(TODAY, end);          // 마감 당일 = 0
  if(dEnd < 0) return {state:'CLOSED', dday:dEnd};
  if(p.recruitInProgress === false) return {state:'CLOSED', dday:dEnd};
  if(start && start > TODAY) return {state:'UPCOMING', dday:daysBetween(TODAY,start)};
  if(dEnd <= APP_CONFIG.CLOSING_SOON_DAYS) return {state:'CLOSING_SOON', dday:dEnd};
  return {state:'OPEN', dday:dEnd};
}

/* 구간 [lo,hi] vs 요건 {min,max}: 구간 전체가 요건 안이면 pass, 완전히 밖이면 fail, 걸치면 unknown */
function bandVsRange(lo, hi, min, max){
  if((max!=null && lo>max) || (min!=null && hi<min)) return 'fail';
  if((max==null || hi<=max) && (min==null || lo>=min)) return 'pass';
  return 'unknown';
}
/* '연매출 10억원 이하', '상시근로자 5인 미만', '30억원 이상' → {min,max} */
function parseLimits(text, unitRe, integer){
  let min=null, max=null;
  const re = new RegExp('(\\d+(?:\\.\\d+)?)\\s*(?:'+unitRe+')\\s*원?\\s*(이하|미만|이상|초과)','g');
  for(const m of String(text||'').matchAll(re)){
    const n=parseFloat(m[1]), eps=integer?1:0.01;
    if(m[2]==='이하') max=n; else if(m[2]==='미만') max=n-eps; else if(m[2]==='이상') min=n; else min=n+eps;
  }
  return (min==null && max==null) ? null : {min,max};
}
function rangeLabel(min,max,unit){
  if(min!=null && max!=null) return `${min}~${max}${unit}`;
  if(max!=null) return `${max}${unit} 이하`;
  return `${min}${unit} 이상`;
}

/* 설립 연·월을 알면 경과 개월 수(일 단위 미반영이라 ±1개월 오차) */
function monthsSinceFounding(c){
  if(!c.establishedYear || !c.establishedMonth) return null;
  const now=new Date();
  return (now.getFullYear()-parseInt(c.establishedYear,10))*12 + (now.getMonth()+1-c.establishedMonth);
}
/* 업력: 설립 연·월이 있으면 개월 수로 판정(한도 ±1개월만 '확인 필요').
   연도만 있으면 실제 업력이 (연도 차이 −1, +1) 사이라 경계 연차는 '확인 필요'. */
function businessAgeCond(p, c, add){
  const L='업력 조건';
  const hasAge = p.businessAgeMin!=null || p.businessAgeMax!=null;
  const tbt = p.targetBusinessType||[];
  if(c.companyType==='예비창업자'){
    if(p.preStartupOnly || p.preStartupAllowed===true) return add(L,'pass','예비창업자 신청 가능');
    if(p.preStartupAllowed===false) return add(L,'fail','사업자등록 후 업력 요건(예비창업자 제외)');
    if(p.businessAgeMin) return add(L,'fail',`업력 ${p.businessAgeMin}년 이상 요건`);
    if(!hasAge) return add(L,'na');
    if(tbt.includes('예비창업자') && !p.targetBusinessTypeInferred) return add(L,'pass','예비창업자 대상 포함');
    return add(L,'unknown',`창업 ${p.businessAgeMax}년 이내 요건 — 예비창업자 신청 가능 여부는 공고 확인`);
  }
  if(p.preStartupOnly) return add(L,'fail','예비창업자 전용 사업');
  // 업력 상한을 읽지 못한 '창업(기업)' 사업 — 창업기업은 대체로 7년 이내(중소기업창업 지원법). 8년 이상이면 확인 필요로 낮춤
  if(!hasAge && c.businessAge!=null && c.businessAge>7 && STARTUP_PROGRAM.test(p.programName||''))
    return add(L,'unknown',`창업기업 대상 사업 — 창업 7년 이내 대상인 경우가 많아요(업력 ${c.businessAge}년, 공고 확인)`, true);
  if(!hasAge) return add(L,'na');
  if(c.businessAge==null) return add(L,'unknown','설립연도 미입력');
  const a = c.businessAge;
  const M = monthsSinceFounding(c);
  const parts = [];
  if(p.businessAgeMin) parts.push(`${p.businessAgeMin}년 이상`);
  if(p.businessAgeMax!=null) parts.push(`창업 ${p.businessAgeMax}년 ${p.businessAgeMaxExclusive?'미만':'이내'}`);
  const req = parts.join(' · ') || '제한 없음';
  let r='pass';
  if(M!=null){
    // 'N년 이내'는 N×12개월까지, 'N년 미만'은 그 직전까지. 한도와 1개월 이내 차이는 일 단위로 갈리므로 확인 필요
    if(p.businessAgeMax!=null){ const lim=p.businessAgeMax*12; if(M>lim+1) r='fail'; else if(M>=lim-1) r='unknown'; }
    if(r!=='fail' && p.businessAgeMin){ const lim=p.businessAgeMin*12; if(M<lim-1) r='fail'; else if(M<=lim+1) r='unknown'; }
    return add(L, r, `요건 ${req} · ${c.establishedYear}년 ${c.establishedMonth}월 설립(업력 약 ${(M/12).toFixed(1)}년)${r==='unknown'?' — 한도 1개월 이내라 사업자등록일로 확인':''}`);
  }
  if(p.businessAgeMax!=null){ if(a>p.businessAgeMax) r='fail'; else if(a===p.businessAgeMax) r='unknown'; }
  if(r!=='fail' && p.businessAgeMin){ if(a<p.businessAgeMin) r='fail'; else if(a===p.businessAgeMin) r='unknown'; }
  add(L, r, r==='unknown'
    ? `요건 ${req} · ${c.establishedYear}년 설립 — 경계 연차라 설립 월을 입력하거나 사업자등록일로 확인`
    : `요건 ${req} · 귀사 업력 약 ${a}년`);
}

/* 대표 사업 공고 달력(예년 기준·변동 가능) — 지금 접수 중 공고가 없으면 '다음 공고 예정'으로 보여준다 */
const UPCOMING = [
  {id:'yebi',   name:'예비창업패키지',          org:'중소벤처기업부·창업진흥원',   when:'2~3월', who:['예비창업자'], needs:['grant'], re:/예비창업패키지/},
  {id:'chungsa',name:'청년창업사관학교',        org:'중소벤처기업부·중소벤처기업진흥공단', when:'1~2월', who:['예비창업자','중소기업'], needs:['grant','space'], re:/청년창업사관학교/},
  {id:'sinsa',  name:'신사업창업사관학교',      org:'소상공인시장진흥공단',        when:'1~2월', who:['예비창업자'], needs:['grant','space'], re:/신사업창업사관학교/},
  {id:'univ',   name:'창업중심대학',            org:'중소벤처기업부·창업진흥원',   when:'3월 전후', who:['예비창업자','중소기업'], needs:['grant'], re:/창업중심대학/},
  {id:'chogi',  name:'초기창업패키지',          org:'중소벤처기업부·창업진흥원',   when:'2~3월', who:['중소기업'], needs:['grant','invest'], re:/초기창업패키지/},
  {id:'doyak',  name:'창업도약패키지',          org:'중소벤처기업부·창업진흥원',   when:'2~3월', who:['중소기업'], needs:['grant','invest'], re:/창업도약패키지/},
  {id:'didim',  name:'창업성장기술개발(디딤돌)', org:'중소벤처기업부',             when:'연초 공고, 연중 차수별', who:['중소기업','소공인'], needs:['rnd'], re:/창업성장기술개발|디딤돌\s*(창업|R&D|과제)/},
  {id:'expv',   name:'수출바우처',              org:'중소벤처기업부·산업통상부',   when:'1~2월(추가 모집 수시)', who:['중소기업','소공인'], needs:['export','voucher'], re:/수출\s*바우처/},
  {id:'innov',  name:'중소기업 혁신바우처',     org:'중소벤처기업부',             when:'2~3월', who:['중소기업','소공인'], needs:['voucher','smart'], re:/혁신\s*바우처/},
  {id:'aiv',    name:'AI 바우처',               org:'과학기술정보통신부',         when:'2~3월', who:['중소기업'], needs:['voucher','rnd'], re:/AI\s*바우처/},
  {id:'datav',  name:'데이터바우처',            org:'과학기술정보통신부',         when:'2~3월', who:['중소기업'], needs:['voucher'], re:/데이터\s*바우처/},
  {id:'sshop',  name:'스마트상점 기술보급',     org:'소상공인시장진흥공단',        when:'3~4월', who:['소상인'], needs:['digital'], re:/스마트상점|스마트기술\s*보급/},
  {id:'envimp', name:'소상공인 경영환경개선',   org:'지자체·소상공인시장진흥공단', when:'상반기(지역별)', who:['소상인','소공인'], needs:['env'], re:/경영환경개선/},
  {id:'hope',   name:'희망리턴패키지',          org:'소상공인시장진흥공단',        when:'연초 공고 후 연중 수시', who:['소상인','소공인'], needs:['relief'], re:/희망리턴/},
  {id:'sfac',   name:'스마트공장 구축 지원',    org:'중소벤처기업부',             when:'연초 통합공고·수시', who:['중소기업','소공인'], needs:['smart'], re:/스마트공장|스마트\s*제조혁신/}
];
/* 고른 지원·유형에 맞는 대표 사업 중 지금 신청 가능한 공고가 없는 것 */
function upcomingFor(c, list){
  const needs = c.supportNeeds||[];
  return UPCOMING.filter(u=> u.who.includes(c.companyType) && u.needs.some(n=>needs.includes(n))
    && !list.some(m=> m.state!=='대상 아님' && isMainCall(u, m.program.programName)));
}
/* 대표 사업 본 공고인지(같은 이름이 들어간 설명회·아카데미·특강 등 부대 행사는 제외) */
function isMainCall(u, name){ return u.re.test(name||'') && !SIDE_EVENT.test(name||''); }
/* 신청 준비 체크리스트 — 공고 성격·판정 조건에서 일반적으로 필요한 것(공고별 실제 목록은 공고문 확인) */
function prepChecklist(p, m, c){
  const txt = `${p.programName||''} ${p.supportDescription||''}`;
  const labels = new Set((m.elig.conds||[]).filter(x=>x.result!=='na').map(x=>x.label));
  const out = [];
  if(m.dl.state==='CLOSING_SOON') out.push(`마감이 가까워요(${m.dl.dday===0?'오늘':`D-${m.dl.dday}`}) — 서류부터 바로 준비`);
  else if(m.dl.dday==null && m.dl.state==='OPEN') out.push('예산 소진 시 마감 — 늦을수록 불리해요');
  if(/사업계획서|발표\s*평가|서면\s*평가|심사|평가위원/.test(txt) || /창업|사업화|R&D|기술개발|바우처/.test(p.programName||'')) out.push('사업계획서(신청서) 작성 — 서면·발표 평가가 있는 경우가 많아요');
  if(isLoanProgram(p)) out.push('융자·보증 심사 서류 — 재무제표·부가세 과세표준증명, 신용·담보 확인');
  out.push(c.companyType==='예비창업자' ? '신분증·본인 확인(사업자등록 전)' : '사업자등록증명원');
  out.push('국세·지방세 납세증명서(체납 없음 확인)');
  if(labels.has('매출 조건')) out.push('매출 증빙 — 부가세 과세표준증명 또는 재무제표');
  if(labels.has('상시근로자 조건')) out.push('상시근로자 증빙 — 4대보험 가입자 명부');
  if(labels.has('여성기업 확인')) out.push('여성기업 확인서');
  for(const [k,l] of [['벤처확인','벤처기업 확인서'],['이노비즈 확인','이노비즈 확인서'],['메인비즈 확인','메인비즈 확인서']]) if(labels.has(k)) out.push(l);
  if(labels.has('수출 실적')) out.push('수출 실적 증명(수출실적증명서 등)');
  return out;
}
/* 신청 도움 요청 — 앱 안의 창에서 필요한 도움을 고르고 전화·메일·복사 중 편한 방법으로 연결(서버 전송 없음) */
const HELP_TYPES = [
  {id:'plan',  label:'사업계획서 작성·검토', sub:'평가 기준에 맞춰 완성도 높이기'},
  {id:'elig',  label:'신청 자격 사전 확인',  sub:'우리 회사가 해당되는지'},
  {id:'docs',  label:'제출 서류 준비',       sub:'빠짐없이 갖추기'},
  {id:'pitch', label:'발표·면접 준비',       sub:'평가 대응 전략'}
];
/* 발행사·상담 연락처 — 화면·인쇄의 번호·주소는 모두 여기서([data-ct]·[data-ct-href] 자리에 채움). 소스에 직접 쓰지 않는다.
   카카오 챗봇(netlify/lib/bot/kakao.mjs CONTACT)은 서버 코드라 따로 두되 같은 값인지 서버 테스트가 확인한다 */
const HELP_CONTACT = {tel:'02-6124-5960', email:'start@gven.kr', kakao:'https://pf.kakao.com/_WjMxeG/chat',
  web:'www.beconic.kr', webUrl:'https://www.beconic.kr/', addr:'서울시 구로구 디지털로27길 24, 209호', cert:'제2025-684호'};
/* 이용 측정 — 이벤트 이름만 보낸다(입력한 기업 정보·식별자 없음). 실시간 배포(https)에서만, 실패해도 화면에 영향 없음 */
function track(ev){
  try{ if(APP_CONFIG.DATA_MODE==='live' && location.protocol==='https:' && navigator.sendBeacon) navigator.sendBeacon('/api/e', ev); }catch{ /* 측정 생략 */ }
}
function contactHref(k, subject){
  const c=HELP_CONTACT;
  return k==='tel' ? `tel:${c.tel.replace(/-/g,'')}` : k==='email' ? `mailto:${c.email}${subject?`?subject=${encodeURIComponent(subject)}`:''}` : k==='kakao' ? c.kakao : k==='web' ? c.webUrl : '';
}
function bindContact(root){
  root.querySelectorAll('[data-ct]').forEach(e=>{ e.textContent=HELP_CONTACT[e.dataset.ct]||''; });
  root.querySelectorAll('[data-ct-href]').forEach(e=>{ const h=contactHref(e.dataset.ctHref, e.dataset.subject); if(h) e.setAttribute('href', h); });
}
const svgIcon = (d)=>`<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const ICON = {
  chat:  svgIcon('<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/><path d="M8.5 11h7M8.5 14h4"/>'),
  arrow: svgIcon('<path d="M9 6l6 6-6 6"/>'),
  check: svgIcon('<path d="M5 12.5l4.5 4.5L19 7.5"/>'),
  phone: svgIcon('<path d="M5 4h3.5l1.7 4.3-2.2 1.4a11 11 0 0 0 6.3 6.3l1.4-2.2L20 15.5V19a1.5 1.5 0 0 1-1.6 1.5A16.5 16.5 0 0 1 3.5 5.6 1.5 1.5 0 0 1 5 4z"/>'),
  mail:  svgIcon('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3.5 6.5l8.5 6.5 8.5-6.5"/>'),
  copy:  svgIcon('<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5.5A1.5 1.5 0 0 0 14.5 4h-9A1.5 1.5 0 0 0 4 5.5v9A1.5 1.5 0 0 0 5.5 16H8"/>'),
  kakao: '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M12 3.5c-5 0-9 3.2-9 7.1 0 2.5 1.6 4.7 4.1 6l-.9 3.4c-.1.3.3.6.6.4l4-2.6h1.2c5 0 9-3.2 9-7.2S17 3.5 12 3.5z"/></svg>',
  shield:svgIcon('<path d="M12 3l7 3v5.5c0 4.3-2.9 8.1-7 9.5-4.1-1.4-7-5.2-7-9.5V6z"/><path d="M9 12l2 2 4-4"/>')
};
function helpText(p, c, types){
  const picked = HELP_TYPES.filter(t=>types.includes(t.id)).map(t=>t.label);
  return [
    '[지원사업 신청 도움 요청]',
    `· 사업명: ${p.programName||''}`,
    `· 주관: ${[p.agency,p.executingAgency].filter(Boolean).join(' / ')||'—'}`,
    `· 신청기간: ${[p.applicationStart,p.applicationEnd].filter(Boolean).join(' ~ ')||'공고 확인'}`,
    p.originalUrl ? `· 공고: ${p.originalUrl}` : null,
    `· 필요한 도움: ${picked.length ? picked.join(', ') : '상담 후 결정'}`,
    `· 우리 회사: ${[c.companyType, c.region, c.district, c.industry].filter(Boolean).join(' · ')||'—'}`,
    '· 연락처(이름·전화): ',
    '· 궁금한 점: '
  ].filter(x=>x!==null).join('\n');
}
function helpMailto(p, c, types){
  const subject = `[지원사업 신청 도움] ${p.programName||''}`.slice(0,120);
  return `mailto:${HELP_CONTACT.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(helpText(p, c, types||[]))}`;
}
function isLoanProgram(p){
  const t = `${p.programName||''} ${p.subCategory||''} ${p.supportAmountText||''}`;
  return /융자|보증|대출|이차보전/.test(t) || p.category==='금융';
}
/* 지분 투자 사업(직접투자·투자 대상 모집·펀드)은 보조금이 아니므로 지원금 합계에서 뺀다 */
function isInvestProgram(p){
  if(isLoanProgram(p)) return false;
  return /직접\s*투자|투자\s*대상|투자\s*유치\s*지원|펀드|모태|지분\s*투자|엔젤/.test(`${p.programName||''} ${p.supportDescription||''}`);
}
function amountLabel(p){ return isLoanProgram(p) ? '융자·보증 한도' : isInvestProgram(p) ? '투자 규모' : '최대 지원'; }

/* ---- Hard Eligibility Engine ----
   판정: ELIGIBLE / CONDITIONAL / UNKNOWN / INELIGIBLE
   조건별 결과와 근거(evidence)를 함께 반환 → 화면 설명에 재사용 */
function hardEligibility(p, c){
  const conds = [];
  // restricted: 대상이 한정된 사업인데 해당 여부를 아직 모름 → '확인 필요'로 내린다(fitScore 상한)
  const add=(label,result,evidence,restricted)=>{ conds.push({label,result,evidence:evidence||'',...(restricted&&result==='unknown'?{restricted:true}:{})}); };

  // 1) 사업자 유형
  const tbt = p.targetBusinessType||[];
  if(tbt.length){
    if(!c.companyType) add('지원대상 유형','unknown','기업유형 미입력');
    else if(userTargets(c).some(t=>tbt.includes(t))) add('지원대상 유형','pass',`${c.companyType} 대상 포함`);
    else if(p.targetBusinessTypeInferred) add('지원대상 유형','unknown','공고 목록에 지원대상 표기 없음 — 공식 공고 확인');
    else add('지원대상 유형','fail',`대상: ${tbt.join(', ')} (${c.companyType}${c.bizRegType?'·'+c.bizRegType:''} 미포함)`);
  } else add('지원대상 유형','na');
  // 공고명에 사업자 형태를 못박은 경우(예: '소상공인(법인사업자) …') — 다른 형태면 미충족
  const regOnly = /\(\s*(법인|개인)\s*사업자\s*\)/.exec(p.programName||'');
  if(regOnly && c.bizRegType) add('사업자 형태', c.bizRegType===`${regOnly[1]}사업자` ? 'pass' : 'fail', `${regOnly[1]}사업자 대상(공고명) · ${c.bizRegType}`);

  // 2) 지역 — 3단계 관련도(전국 0 → 광역시도 1 → 시군구 2), 대상 아님 -1
  let regionTier = null;
  const tr = p.targetRegions||[];
  const hint = (!tr.length || tr.includes('전국')) ? regionHint(p) : [];
  if(hint.length && c.region && !hint.includes(c.region)){
    add('사업장 소재지','unknown',`전국 공고이지만 공고명·기관이 ${hint.join('·')} 지역 — ${c.region} 기업도 신청 가능한지 공고 확인`, true);
    regionTier = 0;
  } else if(hint.length && c.region){
    const nameHay=`${p.programName||''} ${p.agency||''} ${p.executingAgency||''}`, ad=agencyDistrict(p);
    const mine = c.district && (districtMatch(c.district, nameHay) || (ad && ad.district===c.district));
    add('사업장 소재지','pass', mine ? `${c.region} ${c.district} 기관·지역 사업(전국 공고)` : `${c.region} 기관·지역 사업(전국 공고)`);
    regionTier = mine ? 2 : 1;
  } else if(!tr.length || tr.includes('전국')){
    add('사업장 소재지','pass', p.targetRegionsInferred ? '공고명·기관에 지역 표기 없음(전국으로 간주)' : '전국 대상');
    regionTier = 0;
  } else if(!c.region){
    add('사업장 소재지','unknown','지역 미입력');
  } else if(tr.includes(c.region) && (p.targetDistricts||[]).length){
    // 시·군 기관(시청·산업진흥원 등) 공고: 그 시·군 기업 대상
    const td = p.targetDistricts;
    if(!c.district){ add('사업장 소재지','unknown',`${td.join('·')} 소재 기업 대상 — 시·군·구를 입력하면 판정`); regionTier = 1; }
    else if(td.includes(c.district)){ add('사업장 소재지','pass',`${c.region} ${c.district} 대상`); regionTier = 2; }
    else { add('사업장 소재지','fail',`대상: ${td.join('/')} (귀사 ${c.district})`); regionTier = -1; }
  } else if(tr.includes(c.region)){
    const hay = `${p.programName||''} ${tr.join(' ')} ${p._suptReginRaw||''} ${p.supportDescription||''}`;
    // 대상 시·군·구가 정해지지 않았어도 공고명·기관에 같은 시·도의 시·군·구가 있으면 그 시·군·구 사업일 가능성이 크다
    const named = tr.length===1 || /^\s*\[/.test(p.programName||'') ? namedDistricts(p, c.region) : [];
    if(c.district && districtMatch(c.district, hay)){ add('사업장 소재지','pass',`${c.region} ${c.district} 대상`); regionTier = 2; }
    else if(named.length && c.district){ add('사업장 소재지','unknown',`공고명·기관이 ${named.join('·')} — ${c.district} 기업도 신청 가능한지 공고 확인`, true); regionTier = 1; }
    else if(named.length){ add('사업장 소재지','unknown',`${named.join('·')} 사업으로 보여요 — 시·군·구를 입력하면 판정`); regionTier = 1; }
    else { add('사업장 소재지','pass',`${c.region} 포함`); regionTier = 1; }
  } else {
    add('사업장 소재지','fail',`대상지역: ${tr.slice(0,4).join('/')}${tr.length>4?'…':''} (${c.region} 미포함)`);
    regionTier = -1;
  }

  // 3) 업력
  businessAgeCond(p, c, add);

  // 4) 업종 & 제외업종
  const cBroad = industryToBroad(c.industry);
  const ti = p.targetIndustries||[], ex = p.excludedIndustries||[];
  if(c.industry && (ex.includes(c.industry) || ex.includes(cBroad))){
    add('업종 제한','fail',`제외업종(${c.industry})`);
  } else if(ti.length && !ti.includes('전업종')){
    if(!c.industry) add('업종 조건','unknown','업종 미입력');
    else if(ti.includes(c.industry) || ti.includes(cBroad)) add('업종 조건','pass',`${c.industry} 대상`);
    else if(p.category==='제조혁신' || p.subCategory==='제조혁신') add('업종 조건', cBroad==='제조업'?'pass':'fail', cBroad==='제조업'?'제조업':'제조업 아님');
    else add('업종 조건','unknown',`대상업종: ${ti.slice(0,3).join('/')}`);
  } else if(c.industry && programSectors(p).length){
    const sec=programSectors(p), g=industryGroup(c.industry);
    if(sec.includes(g)) add('업종 조건','pass',`공고명상 ${sec.join('·')} 분야 · ${c.industry}`);
    else add('업종 조건','unknown',`공고명상 ${sec.join('·')} 분야 사업 — ${c.industry} 기업 신청 가능 여부 공고 확인`, true);
  } else add('업종 조건','na');

  // 5) 매출 — AI 추출 숫자(원) 우선, 없으면 공고 문구
  const revReq = (p.revenueMax!=null || p.revenueMin!=null)
    ? {min:p.revenueMin!=null?p.revenueMin/1e8:null, max:p.revenueMax!=null?p.revenueMax/1e8:null}
    : parseLimits(p.revenueConditions, '억', false);
  if(revReq){
    const label = p.revenueConditions || `매출 ${rangeLabel(revReq.min, revReq.max, '억원')}`;
    const band = REVENUE_BANDS[c.revenueRange];
    if(!band) add('매출 조건','unknown',label);
    else { const r=bandVsRange(band[0],band[1],revReq.min,revReq.max); add('매출 조건', r, `${label} · 귀사 ${c.revenueRange}${r==='unknown'?' (구간이 기준에 걸침)':''}`); }
  } else if(p.revenueConditions){
    add('매출 조건','unknown',p.revenueConditions);
  }

  // 6) 상시근로자
  const empReq = (p.employeeMax!=null || p.employeeMin!=null)
    ? {min:p.employeeMin, max:p.employeeMax}
    : parseLimits(p.employeeConditions, '인|명', true);
  if(empReq){
    const label = p.employeeConditions || `상시근로자 ${rangeLabel(empReq.min, empReq.max, '인')}`;
    const band = EMPLOYEE_BANDS[c.employeeCount];
    if(!band) add('상시근로자 조건','unknown',label);
    else { const r=bandVsRange(band[0],band[1],empReq.min,empReq.max); add('상시근로자 조건', r, `${label} · 귀사 ${c.employeeCount}${r==='unknown'?' (구간이 기준에 걸침)':''}`); }
  } else if(p.employeeConditions){
    add('상시근로자 조건','unknown',p.employeeConditions);
  }

  // 7) 대표자 연령 — 연령대(구간)로 받으므로 걸치면 '확인 필요'
  if(p.representativeAgeMax!=null || p.representativeAgeMin!=null){
    const req = p.representativeAgeMin!=null && p.representativeAgeMax!=null ? `만 ${p.representativeAgeMin}~${p.representativeAgeMax}세`
      : p.representativeAgeMax!=null ? `만 ${p.representativeAgeMax}세 이하` : `만 ${p.representativeAgeMin}세 이상`;
    const band = AGE_BANDS[c.representativeAge];
    if(!band) add('대표자 연령','unknown',`요건 ${req} · 대표자 연령대 미입력`);
    else { const r=bandVsRange(band[0],band[1],p.representativeAgeMin,p.representativeAgeMax);
      add('대표자 연령', r, `요건 ${req} · 대표자 ${c.representativeAge}${r==='unknown'?' (만 나이로 확인)':''}`); }
  }

  // 8) 특수자격 (여성기업·벤처 등)
  const specialReqs = (p.specialRequirements||[]).length ? p.specialRequirements : (p.certificationConditions||[]);
  if(specialReqs.some(x=>x.includes('여성'))){
    if(c.representativeGender==null) add('여성기업 확인','unknown','여성기업(대표자) 요건 — 선택 정보에서 대표자 성별을 입력하면 판정', true);
    else add('여성기업 확인', c.representativeGender==='여성'?'pass':'fail', '여성 대표 요건');
  }
  if(specialReqs.some(x=>x.includes('벤처'))){
    if(c.ventureCertified==null) add('벤처확인','unknown','벤처기업 확인서 요건');
    else add('벤처확인', c.ventureCertified?'pass':'fail','벤처기업 확인 필요');
  }
  if(specialReqs.some(x=>x.includes('이노비즈'))){
    if(c.innobiz==null) add('이노비즈 확인','unknown','이노비즈(기술혁신형) 확인 요건');
    else add('이노비즈 확인', c.innobiz?'pass':'fail','이노비즈 확인 요건');
  }
  if(specialReqs.some(x=>x.includes('메인비즈'))){
    if(c.mainbiz==null) add('메인비즈 확인','unknown','메인비즈(경영혁신형) 확인 요건');
    else add('메인비즈 확인', c.mainbiz?'pass':'fail','메인비즈 확인 요건');
  }
  const exportReq = specialReqs.some(x=>x.includes('수출'));
  if(exportReq){
    if(c.exportHistory==null) add('수출 실적','unknown','수출 실적 요건');
    else add('수출 실적', c.exportHistory?'pass':'fail','수출 실적 요건');
  }

  // 8-1) 대상 한정 사업(장애인기업·사회적경제·보훈·재창업 / 중장년 / 위기지역·특구 / 농·수산·식품)
  specialTargetConds(p, c, add);

  // 9) 수출 조건(문구) — '100만불 미만'처럼 상한이면 실적 없음=충족, 실적 있음=금액 확인
  if(p.exportConditions && !exportReq){
    const capOnly = /미만|이하/.test(p.exportConditions);
    if(c.exportHistory==null) add('수출 조건','unknown',p.exportConditions);
    else if(capOnly) add('수출 조건', c.exportHistory?'unknown':'pass', p.exportConditions + (c.exportHistory?' · 수출액 확인':' · 수출 실적 없음'));
    else add('수출 조건', c.exportHistory?'pass':'fail', p.exportConditions);
  }

  // 10) 세금 체납 — 금전 지원 사업 공통 제한요건
  const isFunding = p.requiresNoTaxArrears===true || isLoanProgram(p)
                    || (p.supportPurposes||[]).includes('정책자금/금융') || (p.supportAmountMax>0);
  if(isFunding && c.taxArrears===true) add('세금 체납','fail','국세·지방세 체납 시 대부분 사업 신청 제한');
  else if(isFunding && c.taxArrears===false) add('세금 체납','pass','체납 없음(정상)');

  // 11) 목록 정보만 있는 실시간 공고 — 본문 자격요건을 읽지 않았다는 사실을 판정에 반영
  if(p.eligibilityDepth==='listing') add('세부 자격요건','unknown','공고문 본문의 업력·매출·업종 제한은 자동 분석 전 — 공식 공고 확인');

  // ---- 종합 판정 ----
  let verdict;
  if(conds.some(x=>x.result==='fail')) verdict='INELIGIBLE';
  else if(conds.some(x=>x.result==='unknown')) verdict='CONDITIONAL';
  else verdict='ELIGIBLE';
  const known = conds.filter(x=>x.result!=='na');
  if(verdict!=='INELIGIBLE' && known.length && known.every(x=>x.result==='unknown')) verdict='UNKNOWN';
  return {verdict, conds, regionTier};
}

function specialTargetConds(p, c, add){
  const name=p.programName||'', withAgency=`${name} ${p.agency||''} ${p.executingAgency||''}`;
  for(const t of SPECIAL_TARGETS){
    if(!t.re.test(t.agency ? withAgency : name) || (t.notEmp && EMPLOY_PROGRAM.test(name))) continue;
    const L=`${t.label} 대상`;
    if(!Array.isArray(c.specialStatus)) add(L,'unknown',`${t.label} 대상 사업 — 선택 정보 '해당되는 항목'에서 고르면 판정`, true);
    else if(c.specialStatus.includes(t.k)) add(L,'pass',`${t.label} 해당`);
    else add(L, t.strict?'fail':'unknown', t.strict ? `${t.label} 대상 사업(해당 없음으로 입력)` : `${t.label} 대상 — 해당 여부 공고 확인`);
  }
  // 출산·양육 중인 대표자 대상(생활 지원) — 해당 여부를 묻지 않으므로 확인 필요
  if(/출산|양육|육아/.test(name) && !EMPLOY_PROGRAM.test(name)) add('대상 한정','unknown','출산·양육 중인 대표자 대상 — 해당 여부 공고 확인', true);
  // 대표자 연령 요건을 따로 읽지 못한 '청년' 사업: 40대 이상이면 미충족, 모르면 확인 필요
  if(YOUTH_ONLY.test(name) && !EMPLOY_PROGRAM.test(name) && p.representativeAgeMax==null){
    const band=AGE_BANDS[c.representativeAge];
    if(band) add('청년 대상', band[0]>=40?'fail':'pass', `청년(대체로 만 39세 이하) 대상 · 대표자 ${c.representativeAge}`);
    else add('청년 대상','unknown','청년(대체로 만 39세 이하) 대상 — 대표자 연령대를 입력하면 판정');
  }
  if(ZONE_ONLY.test(name)) add('소재지 한정','unknown','위기지역·특구 소재 기업 대상 — 사업장이 해당 지역인지 공고 확인', true);
  if(SENIOR_ONLY.test(name) && !EMPLOY_PROGRAM.test(name)){
    const band=AGE_BANDS[c.representativeAge];
    if(!band) add('중장년 대상','unknown','중장년(대체로 만 40·50세 이상) 대상 — 대표자 연령대를 입력하면 판정');
    else add('중장년 대상', band[1]<40?'fail':band[0]>=50?'pass':'unknown', `중장년 대상 · 대표자 ${c.representativeAge}${band[0]>=40&&band[0]<50?' (나이 기준 공고 확인)':''}`);
  }
  const sec=sectorMismatch(p, c);
  if(sec) add('분야 한정','unknown',`${sec.label} 분야 사업 — ${c.industry} 기업 신청 가능 여부 공고 확인`);
  if(AGRI_ONLY.test(name)){
    if(!c.industry) add('분야 한정','unknown','농·수산·식품 분야 사업 — 업종 확인');
    else if(c.industry==='농림수산업') add('분야 한정','pass','농림수산업 대상');
    else add('분야 한정','unknown',`농·수산·식품 분야 사업 — ${c.industry} 기업 신청 가능 여부 공고 확인`);
  }
}

/* 같은 사업의 차수·변경·재공고('1차/2차 …', '… 변경 공고')는 하나로 묶는다.
   판정이 가장 좋은 공고를 대표로 두고 나머지는 variantOf(목록·집계에서 빼고 검색에서만 보임) */
function variantKey(p){
  const n=String(p.programName||'')
    .replace(/(?:제\s*)?\d+\s*차(?![가-힣])/g,'')
    .replace(/(?:변경|수정|정정|재|연장|추가|긴급)\s*(?:공고|모집)/g,'')
    .replace(/(?:모집|지원|계획)?\s*공고/g,'')
    .replace(/[\s·ㆍ,.\-_()「」『』<>]/g,'');
  return `${n}|${p.agency||''}`;
}
function markVariants(results){
  const O={'추천':0,'조건부 추천':1,'확인 필요':2,'대상 아님':3};
  const groups=new Map();
  results.forEach(m=>{ const k=variantKey(m.program); (groups.get(k)||groups.set(k,[]).get(k)).push(m); });
  for(const g of groups.values()){
    if(g.length<2) continue;
    g.sort((a,b)=>(O[a.state]-O[b.state]) || (b.fit-a.fit) || String(b.program.registeredDate||'').localeCompare(String(a.program.registeredDate||'')));
    g[0].variantCount=g.length-1;
    g.slice(1).forEach(m=>{ m.variantOf=g[0].program.sourceProgramId; });
  }
  return results;
}
// 접수 중·예정 공고 수 — 차수·변경 공고는 하나로 센다(첫 화면·매칭 단계·결과 요약이 같은 숫자를 쓰게)
function openProgramCount(programs){ return new Set(programs.filter(p=>deadlineState(p).state!=='CLOSED').map(variantKey)).size; }

/* ---- Fit Score ----
   입력으로 판단 가능한 요소만 가중평균하고, 판단 근거가 적을수록 상한을 낮춘다.
   v3.7은 입력받지 않는 항목(지원목적·사업내용)을 0점 처리해 최대 58점 → '추천'(70+)이 나올 수 없었다. */
function fitScore(p, c, regionTier, elig){
  const W = APP_CONFIG.MATCH_WEIGHTS;
  const totalW = Object.values(W).reduce((a,b)=>a+b,0);
  const parts = {}; let num=0, den=0;
  const use=(k,v)=>{ parts[k]=Math.round(v*W[k]*10)/10; num+=v*W[k]; den+=W[k]; };
  let purposeHit = null;
  const needs = (c.supportNeeds||[]).filter(n=>NEEDS[n]);
  if(needs.length){
    const best = Math.max(...needs.map(n=>needMatch(p,n)));
    purposeHit = best>0;
    parts._needMatch = best;
    use('purpose', best===2?1 : best===1?0.7 : best>0?0.4 : 0); use('field', best===2?1 : best===1?0.8 : best>0?0.6 : 0.3);
  }
  if(c.businessDescription) use('semantic', semanticFit(p,c));
  use('stage', stageFit(p,c));
  const ti = p.targetIndustries||[], cBroad = industryToBroad(c.industry);
  const sec = (!ti.length && c.industry) ? programSectors(p) : [];
  use('industry', sec.length ? (sec.includes(industryGroup(c.industry)) ? 1 : 0.4)
    : (!ti.length || ti.includes('전업종') || ti.includes(c.industry) || ti.includes(cBroad)) ? 1 : 0.4);
  if(sec.length && sec.includes(industryGroup(c.industry))) parts._sectorHit = true;
  // 보유 인증이 공고에 언급되면 관련도 높음(예: 이노비즈 기업이 '이노비즈 기업 대상' 공고)
  const held = CERTS.filter(x=>c[x.k]===true);
  if(CERTS.some(x=>c[x.k]!=null)){
    const txt = `${p.programName||''} ${p.supportDescription||''}`;
    const hit = held.filter(x=>x.kw.test(txt));
    use('capability', hit.length ? 1 : held.length ? 0.6 : 0.5);
    if(hit.length) parts._certHit = hit.map(x=>x.label);
  }
  use('amount', p.supportAmountMax ? 1 : 0.5);
  const dl = deadlineState(p);
  use('readiness', dl.state==='OPEN'?1 : dl.state==='CLOSING_SOON'?0.5 : dl.state==='UPCOMING'?0.8 : 0);
  const coverage = den/totalW;
  let s = (den ? num/den*100 : 50) * (0.6 + 0.4*coverage);
  const B = APP_CONFIG.REGION_BONUS;
  const bonus = regionTier===2 ? B.district : regionTier===1 ? B.sido : 0;
  if(bonus){ parts.regionBonus = bonus; s += bonus; }
  const name = p.programName||'';
  if(needs.length && purposeHit!==false){
    // 공고명에 원하는 지원 키워드가 있으면(예: '예비창업패키지 … 아카데미', '사업화 … 캠프') 행사여도 관련 있음
    if(EVENT_LIKE.test(name) && needs.every(n=>MONEY_NEEDS.includes(n)) && parts._needMatch<2){ purposeHit=false; parts._eventForMoney = true; }
    else if(INVEST_LINK.test(name) && !needs.includes('invest')){ purposeHit=false; parts._investLink = true; }
  }
  if(purposeHit===false){ s = Math.min(s, 48); parts._purposeMismatch = true; }
  if(NOT_SUPPORT.test(name)){ s = Math.min(s, 40); parts._notSupport = true; }
  const misfit = MISFIT[c.companyType];
  if((misfit && misfit.test(name)) || agriMismatch(p, c) || sectorMismatch(p, c)){ s = Math.min(s, 45); parts._misfit = true; }
  else if(elig && elig.conds.some(x=>x.restricted)){ s = Math.min(s, 60); parts._restricted = true; }
  else if(FLAGSHIP[c.companyType] && FLAGSHIP[c.companyType].test(name) && !SIDE_EVENT.test(name) && purposeHit!==false){ s += 8; parts._flagship = true; }
  parts._coverage = Math.round(coverage*100);
  return {score: Math.round(Math.max(0, Math.min(100, s))), parts};
}
function semanticFit(p,c){
  const txt=((p.programName||'')+' '+(p.supportDescription||'')+' '+(p.category||'')).toLowerCase();
  const desc=String(c.businessDescription||'').toLowerCase();
  const kws=['수출','제조','ai','sw','소프트웨어','마케팅','브랜드','r&d','연구','기술','창업','디지털','플랫폼','it','판로','컨설팅'];
  let hit=0,tot=0;
  kws.forEach(k=>{ if(desc.includes(k)){tot++; if(txt.includes(k))hit++;} });
  return tot===0 ? 0.55 : 0.4 + 0.6*(hit/tot);
}
function stageFit(p,c){
  if(c.companyType==='예비창업자'){
    const startup = p.preStartupOnly || p.preStartupAllowed===true || /창업/.test(p.category||'') || (p.supportPurposes||[]).includes('창업');
    return startup ? 1 : 0.3;
  }
  if(p.businessAgeMax!=null && c.businessAge!=null) return c.businessAge<=p.businessAgeMax ? 1 : 0.4;
  return 0.85;   // 업력 제한 없는 사업: 성장단계 무관(중립)
}

/* ---- Confidence Score — Fit과 분리: '판정을 얼마나 확정했는가' ---- */
function confidenceScore(elig, c){
  const total = elig.conds.filter(x=>x.result!=='na').length || 1;
  const unknown = elig.conds.filter(x=>x.result==='unknown').length;
  const base = Math.round(((total-unknown)/total)*100);
  const core = [ c.companyType, c.region, c.industry, (c.companyType==='예비창업자' ? 1 : c.establishedYear) ];
  const coreFill = core.filter(x=>x!=null&&x!=='').length / core.length;
  return Math.max(5, Math.min(100, Math.round(base*0.6 + coreFill*100*0.4)));
}

/* ---- 추천 상태 ---- */
function recommendState(verdict, fit, conf, dl){
  if(dl.state==='CLOSED') return '대상 아님';
  if(verdict==='INELIGIBLE') return '대상 아님';
  if(verdict==='UNKNOWN') return '확인 필요';
  if(verdict==='ELIGIBLE') return fit>=70 ? '추천' : (fit>=50 ? '조건부 추천' : '확인 필요');
  return fit>=65 ? '조건부 추천' : '확인 필요';   // CONDITIONAL: 필수 미충족은 없고 확인할 항목이 있음
}

/* ---- 전체 매칭 실행 ---- */
function runMatching(programs, company){
  return markVariants(programs.map(p=>{
    const dl = deadlineState(p);
    const elig = hardEligibility(p, company);
    const fit = fitScore(p, company, elig.regionTier, elig);
    const conf = confidenceScore(elig, company);
    const state = recommendState(elig.verdict, fit.score, conf, dl);
    const regionTier = elig.regionTier;
    const regionLabel = regionTier===2 ? company.district : regionTier===1 ? company.region : (regionTier===0 ? '전국' : null);
    return {program:p, dl, elig, fit:fit.score, fitParts:fit.parts, conf, state, localMatch:regionTier===2, regionTier, regionLabel};
  }));
}

/* =====================================================================
   Dashboard 집계 — runMatching 결과 입력
   ===================================================================== */
/* 예비창업자·소상인·소공인에게 1건 기준 최대액으로 보여 주기에 비현실적인 금액(공장 설비·중견기업 한도 등) — 카드에는 그대로, 첫 화면 최대액에서만 뺀다 */
const SMALL_AMOUNT_CAP = 1e9;
const SMALL_TYPES = ['예비창업자','소상인','소공인'];
function buildDashboard(all, company){
  const matched = all.filter(m=>!m.variantOf);   // 차수·변경 공고는 대표 공고 하나로 집계
  const considerable = matched.filter(m=> m.state!=='대상 아님');
  const rec = matched.filter(m=> m.state==='추천');
  const cond = matched.filter(m=> m.state==='조건부 추천');
  const check = matched.filter(m=> m.state==='확인 필요');
  // 합계는 '추천'(판정된 자격 모두 충족)만. 조건부·확인 필요는 자격이 확정되지 않아 합산하지 않는다.
  // 보조·출연과 융자·보증은 성격이 달라 따로 합산.
  let grantSum=0, grantCnt=0, loanSum=0, loanCnt=0, grantMax=0, loanMax=0;
  const cap = company && SMALL_TYPES.includes(company.companyType) ? SMALL_AMOUNT_CAP : Infinity;
  rec.forEach(m=>{
    const v = m.program.supportAmountMax;
    if(typeof v!=='number' || !(v>0)) return;
    const shown = v<=cap ? v : 0;
    if(isLoanProgram(m.program)){ loanSum+=v; loanCnt++; loanMax=Math.max(loanMax,shown); } else if(!isInvestProgram(m.program)){ grantSum+=v; grantCnt++; grantMax=Math.max(grantMax,shown); }
  });
  // 마감임박은 바로 행동할 수 있는 추천·조건부만 센다(확인 필요까지 세면 숫자만 커지고 쓸모가 없음)
  const closingSoon = [...rec, ...cond].filter(m=> m.dl.state==='CLOSING_SOON');
  return {
    total: matched.length,
    active: openProgramCount(all.map(m=>m.program)),
    considerable: considerable.length,
    recommend: rec.length, conditional: cond.length, check: check.length, primary: rec.length + cond.length,
    ineligible: matched.length - considerable.length,
    grantSum, grantCnt, loanSum, loanCnt, grantMax, loanMax,
    closingSoon: closingSoon.length,
    avgFit: considerable.length ? Math.round(considerable.reduce((s,m)=>s+m.fit,0)/considerable.length) : 0
  };
}

/* 금액 포맷 (억/만원 한글) */
function fmtKRW(v){
  if(!v || v<=0) return '—';
  if(v>=100000000){ const eok=v/100000000; return (eok%1===0?eok:eok.toFixed(1))+'억원'; }
  if(v>=10000){ return Math.round(v/10000).toLocaleString()+'만원'; }
  return v.toLocaleString()+'원';
}

/* =====================================================================
   App Controller — 4유형 · 대시보드 · 무가입 재매칭
   ===================================================================== */
const App = (function(){
  let persona = null;           // 'founder' | 'retail' | 'maker' | 'sme'
  let company = blankCompany();
  let step = 0;
  let programs = [];
  let matched = [];
  let dash = null;
  let filter = 'all';
  let sortBy = 'fit';
  let fundedOnly = false;
  let showCheck = false;        // '확인 필요' 사업 펼침(기본은 추천·조건부만)
  let query = '';               // 사업명 검색어(자격과 관계없이 전체 공고에서 찾음)
  let helpCtx = null;           // 신청 도움받기 창: {id, types:[]}
  let progressiveDone = false;
  let printMode = false;
  let currentView = 'landing';
  let expanded = new Set();     // 펼친 분야 그룹
  let listLimit = APP_CONFIG.LIST_LIMIT;

  const DRAFT_KEY   = 'beconic_match_draft_v2';
  const PROFILE_KEY = 'beconic_match_profile_v2';   // 무가입 재매칭용
  const LASTSEEN_KEY = 'beconic_lastseen_v2';
  const WATCH_KEY = 'beconic_watch_v1';             // '공고 나오면 알림' 등록한 대표 사업(이 브라우저에만)
  const LEGACY_KEYS = ['beconic_clients_v2'];        // v3.4까지 컨설턴트 고객사 목록(기능 삭제)
  let toastTimer = null;
  let lastFocus = null;          // 모달 닫을 때 포커스 복귀
  const ST_CLS = {'추천':'ok','조건부 추천':'cond','확인 필요':'check','대상 아님':'no'};
  /* 화면 이름: '추천'은 판정된 자격을 모두 충족한 사업에만. 내부 '조건부 추천'(정답셋 실측 맞음 45%)은 '확인 후 신청'으로 —
     추천처럼 읽히지 않게 한다(내부 등급 값·정렬·집계는 그대로) */
  const ST_LABEL = {'추천':'추천','조건부 추천':'확인 후 신청','확인 필요':'확인 필요','대상 아님':'대상 아님'};
  const stLabel = (st) => ST_LABEL[st] || st;
  let ppTmp = {};

  const FIELD_ICON={'정책자금/금융':'💰','R&D/기술':'🔬','창업':'🌱','사업화':'🚀','판로':'🛒',
    '마케팅':'📣','수출':'🌍','인력':'👥','경영':'📊','컨설팅':'📊','시설/공간':'🏭','디지털전환':'💻','제조혁신':'⚙️','행사/네트워크':'🤝'};
  const FIELD_ORDER=['정책자금/금융','창업','R&D/기술','사업화','제조혁신','수출','판로','마케팅','인력','경영','디지털전환','시설/공간'];

  const PERSONA_CFG = {
    founder: { key:'founder', companyType:'예비창업자', label:'예비창업자', icon:'🌱',
      cardDesc:'아직 사업자등록 전이에요. 창업 지원사업부터 쉽게 안내해 드립니다.',
      steps:['creatorBasic','extras'], defaultIndustry:null },
    retail: { key:'retail', companyType:'소상인', label:'소상인', icon:'🏪',
      cardDesc:'소매·음식·서비스업을 운영해요. 경영개선·자금·마케팅 지원 중심.',
      steps:['bizBasic','smeProfile','extras'], defaultIndustry:null },
    maker: { key:'maker', companyType:'소공인', label:'소공인', icon:'🔧',
      cardDesc:'제조업 10인 미만이에요. 소공인특화·제조혁신 지원 중심.',
      steps:['bizBasic','smeProfile','extras'], defaultIndustry:'제조업' },
    sme: { key:'sme', companyType:'중소기업', label:'중소기업', icon:'🏢',
      cardDesc:'법인·개인사업자로 성장 중이에요. R&D·수출·스마트공장·정책자금.',
      steps:['bizBasic','smeProfile','extras'], defaultIndustry:null }
  };
  const personaOf = type => Object.keys(PERSONA_CFG).find(k=>PERSONA_CFG[k].companyType===type) || null;

  const PICKABLE = {
    bizRegType: BIZ_REG_TYPES,
    representativeAge: Object.keys(AGE_BANDS),
    representativeGender: ['여성','남성'],
    revenueRange: Object.keys(REVENUE_BANDS),
    employeeCount: Object.keys(EMPLOYEE_BANDS)
  };

  const STEP_DEFS = {
    creatorBasic: {
      title:'어떤 창업을 준비하세요?',
      desc:'지역과 사업 분야만 고르면 돼요. 창업 전이어도 괜찮습니다.',
      render:()=>`
        ${needsField()}
        ${regionField()}
        ${industrySelect()}
        <div class="field"><label class="q">대표자 연령대 <span class="opt-tag">청년 지원 판정</span></label>
          <div class="opt-grid c3">${Object.keys(AGE_BANDS).map(a=>optBtn('representativeAge',a,a,'',company.representativeAge===a)).join('')}</div></div>`,
      valid:()=>!!company.region && !!company.industry && (company.supportNeeds||[]).length>0
    },
    bizBasic: {
      title:'기업 기본정보',
      desc:'자격 판정에 필요한 정보만 받아요. 오래 안 걸려요.',
      render:()=>`
        ${needsField()}
        <div class="field"><label class="q">사업자 형태<span class="req">*</span></label>
          <div class="opt-grid c2">${[['개인사업자','개인사업자'],['법인사업자','법인사업자']].map(([v,l])=>optBtn('bizRegType',v,l,'',company.bizRegType===v)).join('')}</div>
          <div class="help">아직 사업자등록 전이라면 <button type="button" class="link-btn" onclick="App.pickPersona('founder')">예비창업자로 찾기</button>가 더 정확합니다.</div></div>
        ${regionField()}
        <div class="field"><label class="q" for="f-year">설립 연·월<span class="req">*</span> <span class="opt-tag">월은 선택</span></label>
          <div class="region-row">
            <input type="number" id="f-year" inputmode="numeric" placeholder="연도 (예: 2021)" min="1960" max="${CURRENT_YEAR}" value="${esc(company.establishedYear||'')}">
            <select id="f-month" aria-label="설립 월"><option value="">월 (선택)</option>${Array.from({length:12},(_,i)=>i+1).map(m=>`<option value="${m}" ${company.establishedMonth===m?'selected':''}>${m}월</option>`).join('')}</select>
          </div>
          <div class="help">사업자등록증의 개업연월일 기준. 월까지 넣으면 '창업 7년 이내' 같은 업력 조건을 경계 연차에도 정확히 판정합니다.</div></div>
        ${industrySelect()}`,
      valid:()=>{ const v=parseInt(company.establishedYear,10);
        return !!company.region && v>=1960 && v<=CURRENT_YEAR && !!company.industry && !!company.bizRegType && (company.supportNeeds||[]).length>0; }
    },
    smeProfile: {
      title:'기업 규모·이력 (선택)',
      desc:'입력하면 매출·고용·세금 조건이 있는 사업의 확인도가 올라갑니다. 모르면 건너뛰어도 됩니다.',
      optional:true,
      render:()=>`
        <div class="field"><label class="q">연 매출 규모</label>
          <div class="opt-grid c4">${Object.keys(REVENUE_BANDS).map(v=>optBtn('revenueRange',v,v,'',company.revenueRange===v)).join('')}</div></div>
        <div class="field"><label class="q">상시 근로자 수</label>
          <div class="opt-grid c3">${Object.keys(EMPLOYEE_BANDS).map(v=>optBtn('employeeCount',v,v,'',company.employeeCount===v)).join('')}</div></div>
        <div class="field"><label class="q">수출 실적</label>
          <div class="opt-grid c2">${['있음','없음'].map(v=>optBtn('_exp',v,v,'',(company.exportHistory===true&&v==='있음')||(company.exportHistory===false&&v==='없음'))).join('')}</div></div>
        <div class="field"><label class="q">국세·지방세 체납 <span class="opt-tag">대부분 사업 필수요건</span></label>
          <div class="help">체납이 있으면 대부분의 정부지원사업에서 신청이 제한됩니다.</div>
          <div class="opt-grid c2">${['없음(정상)','체납 있음'].map(v=>optBtn('_tax',v,v,'',(company.taxArrears===false&&v==='없음(정상)')||(company.taxArrears===true&&v==='체납 있음'))).join('')}</div></div>`,
      valid:()=>true
    },
    extras: {
      title:'대표자·인증 정보 (선택)',
      desc:'여성기업·청년·인증 기업 대상 사업을 정확히 판정하는 데 씁니다. 모르면 비워 두고 분석해도 됩니다.',
      optional:true,
      render:()=>`
        <div class="field"><label class="q">대표자 성별 <span class="opt-tag">여성기업 사업 판정</span></label>
          <div class="opt-grid c2">${['여성','남성'].map(v=>optBtn('representativeGender',v,v,'',company.representativeGender===v)).join('')}</div></div>
        <div class="field"><label class="q">해당되는 항목 <span class="opt-tag">복수 선택</span></label>
          <div class="help">장애인기업·사회적경제 등 대상이 정해진 사업을 가려 드려요. 고르면 고르지 않은 항목은 '해당 없음'으로 판정합니다.</div>
          <div class="opt-grid c2">${SPECIAL_TARGETS.map(x=>`<button type="button" class="opt ${(company.specialStatus||[]).includes(x.k)?'sel':''}" aria-pressed="${(company.specialStatus||[]).includes(x.k)}" onclick="App.toggleSpecial('${x.k}')">${x.label}${x.sub?`<small>${x.sub}</small>`:''}</button>`).join('')}
            <button type="button" class="opt ${Array.isArray(company.specialStatus)&&!company.specialStatus.length?'sel':''}" onclick="App.toggleSpecial('none')">해당 없음</button></div></div>
        ${company.companyType==='예비창업자' ? '' : `<div class="field"><label class="q">대표자 연령대 <span class="opt-tag">청년·시니어 사업 판정</span></label>
          <div class="opt-grid c3">${Object.keys(AGE_BANDS).map(a=>optBtn('representativeAge',a,a,'',company.representativeAge===a)).join('')}</div></div>
        <div class="field"><label class="q">보유 인증·조직 <span class="opt-tag">복수 선택</span></label>
          <div class="help">하나라도 고르면 고르지 않은 항목은 '없음'으로 판정합니다.</div>
          <div class="opt-grid c2">${CERTS.map(x=>`<button type="button" class="opt ${company[x.k]===true?'sel':''}" aria-pressed="${company[x.k]===true}" onclick="App.toggleCert('${x.k}')">${x.label}</button>`).join('')}
            <button type="button" class="opt ${CERTS.every(x=>company[x.k]===false)?'sel':''}" onclick="App.toggleCert('none')">해당 없음</button></div></div>`}`,
      valid:()=>true
    }
  };

  /* ---------- view helper ---------- */
  function show(view){
    currentView = view;
    document.querySelectorAll('.view').forEach(v=>v.classList.add('hidden'));
    const el=document.getElementById('view-'+view);
    if(el) el.classList.remove('hidden');
    window.scrollTo({top:0,behavior:'instant'});
    navPush();
  }

  /* ---------- 뒤로가기: 화면·입력 단계·창을 방문 기록에 남겨 휴대폰 뒤로가기 = 이전 화면(앱 밖으로 나가지 않게) ---------- */
  let navPopping=false, navSkipPop=false;   // navSkipPop: 창 기록을 되돌리는 중(그 popstate는 화면을 바꾸지 않음)
  // 카카오톡·네이버·인스타그램 등 앱 안 브라우저 — 인쇄(PDF 저장) 미지원
  const IN_APP = /KAKAOTALK|NAVER\(inapp|Instagram|FBAN|FBAV|Line\/|BAND\/|DaumApps|everytimeApp/i.test(navigator.userAgent||'');
  const MODAL_IDS=['detailModal','helpModal','ppModal'];
  const anyModalOpen=()=>MODAL_IDS.some(id=>{ const e=document.getElementById(id); return e && !e.classList.contains('hidden'); });
  const navKey=()=>({v:currentView, s:currentView==='form'?step:0});
  function navPush(){
    if(navPopping || currentView==='loading') return;
    const cur=history.state||{}, k=navKey();
    if(cur.v===k.v && cur.s===k.s && !cur.m) return;
    try{ history.pushState({...k, pv:cur.v?{v:cur.v,s:cur.s}:null}, ''); }catch{ /* 기록 사용 불가 */ }
  }
  // 창을 열면 기록 1칸 — 뒤로가기는 창만 닫는다. 버튼으로 닫으면 그 칸을 되돌린다(다른 창으로 바로 이어지면 유지)
  // 되돌리기(history.back)는 비동기라 끝나기 전에는 새 기록을 넣거나 또 되돌리지 않고, 끝난 뒤 창 상태에 맞춘다
  function navModalOpen(){ if(navPopping || navSkipPop || (history.state||{}).m) return; try{ history.pushState({...navKey(), m:1}, ''); }catch{ /* 기록 사용 불가 */ } }
  function navModalClosed(){
    if(navPopping) return;
    setTimeout(()=>{ if(!navSkipPop && !anyModalOpen() && (history.state||{}).m){ navSkipPop=true; history.back(); } }, 0);
  }
  function onPopState(e){
    if(navSkipPop){ navSkipPop=false; if(anyModalOpen()) navModalOpen(); return; }
    const st=e.state||{v:'landing', s:0};
    navPopping=true;
    try{
      closeHelp(); closeModal(); closeProgressive();
      if(st.m || (st.v===currentView && (st.v!=='form' || st.s===step))) return;
      if(st.v==='form' && persona){ step=Math.max(0, Math.min(st.s|0, lastStepIdx())); renderStep(); show('form'); }
      else if(st.v==='results' && matched.length) show('results');
      else goHome();
    }finally{ navPopping=false; }
  }

  return {
    company:()=>company, get step(){return step}, get persona(){return persona},
    get matched(){return matched}, get dash(){return dash},
    init, pickPersona, jumpToPersona, next, back, pick, toggleCert, toggleSpecial, toggleNeed,
    analyze, render, setFilter, setSort, toggleFunded, toggleCheck, setQuery, toggleWatch,
    openHelp, closeHelp, toggleHelpType, copyHelp, resetFilter, scrollToResults, expandGroup, showMore,
    openDetail, closeModal, printReport, copyLink, openProgressive, applyProgressive, closeProgressive, showConditionsMet,
    reset, goHome, editInputs,
    saveDraft, clearDraft, resumeDraft, dismissDraft,
    runAutoUpdate, dismissUpdate, forgetProfile,
    _ppset:(k,v)=>{ if(['revenueRange','employeeCount','representativeAge','exportHistory','representativeGender','_special'].includes(k)) ppTmp[k]=v; }
  };

  /* ================= INIT ================= */
  function init(){
    injectVersion();
    bindContact(document);
    renderPersonaCards();
    updateDataSourceUI(true);
    prefetchProgramCount();
    checkAutoUpdate();
    checkDraft();
    try{ LEGACY_KEYS.forEach(k=>localStorage.removeItem(k)); }catch{ /* 저장소 사용 불가 */ }
    try{ history.replaceState({v:'landing', s:0}, ''); }catch{ /* 기록 사용 불가 */ }
    if(IN_APP){ const pb=document.getElementById('pdfBtn'); if(pb) pb.textContent='📋 결과 복사'; }
    track('visit');
    // 전화·카카오톡·메일 연결 클릭(어느 화면에서든)
    document.addEventListener('click', e=>{ const a=e.target.closest && e.target.closest('a[href]'); if(!a) return;
      const h=a.getAttribute('href')||''; if(h.startsWith('tel:')) track('call_click'); else if(h.includes('pf.kakao.com')) track('kakao_click'); else if(h.startsWith('mailto:')) track('mail_click'); });
    openFromLink();
    window.addEventListener('popstate', onPopState);
    document.addEventListener('keydown', e=>{ if(e.key==='Escape'){ closeHelp(); closeModal(); closeProgressive(); } });
    window.addEventListener('beforeprint', ()=>{ if(currentView==='results' && matched.length && !printMode){ printMode=true; render(); } });
    window.addEventListener('afterprint', ()=>{ if(printMode){ printMode=false; render(); } });
  }
  async function prefetchProgramCount(){
    const el=document.getElementById('statPrograms'); if(!el) return;
    try{
      const list = await ProgramProvider.fetchPrograms();
      updateDataSourceUI();
      if(ProgramProvider.lastMode!=='live') return;   // DEMO면 '출처 2곳' 표기 유지(가짜 수치 금지)
      const n = openProgramCount(list);
      if(n>0){
        el.textContent = n.toLocaleString();
        const lab=document.getElementById('statProgramsLabel'); if(lab) lab.textContent='접수 중·예정 공고';
      }
    }catch{ /* 실패 시 기본 표기 유지 */ }
  }
  function renderPersonaCards(){
    const el=document.getElementById('personaGrid'); if(!el) return;
    el.innerHTML=['founder','retail','maker','sme'].map(k=>{
      const c=PERSONA_CFG[k];
      return `<button type="button" class="persona-card ${k}" onclick="App.pickPersona('${k}')">
        <span class="pc-ic" aria-hidden="true">${c.icon}</span>
        <span class="pc-title">${c.label}</span>
        <span class="pc-desc">${c.cardDesc}</span>
        <span class="pc-go">시작하기 →</span>
      </button>`;
    }).join('');
  }
  function jumpToPersona(){
    const grid=document.getElementById('personaGrid');
    const target=document.querySelector('.persona-q')||grid;
    if(!target) return;
    target.scrollIntoView({behavior:'smooth', block:'center'});
    if(grid){ grid.classList.remove('pulse'); void grid.offsetWidth; grid.classList.add('pulse'); setTimeout(()=>grid.classList.remove('pulse'), 2400); }
  }
  function injectVersion(){
    const fv=document.getElementById('footVer');
    if(fv) fv.textContent = '버전 '+APP_VERSION.version+' · 최종 업데이트 '+APP_VERSION.updated;
  }

  /* ================= PERSONA ================= */
  function pickPersona(p){
    if(!Object.prototype.hasOwnProperty.call(PERSONA_CFG, p)) return;
    track('persona_'+p);
    persona = p;
    const cfg = PERSONA_CFG[p];
    const prev = company;
    company = blankCompany();
    company.companyType = cfg.companyType;
    // 다른 유형으로 바꿔도 지역·업종 입력은 유지
    company.region = prev.region; company.district = prev.district;
    company.industry = prev.industry || cfg.defaultIndustry;
    setPersonaBadge();
    matched = []; dash = null; progressiveDone = false;
    step=0; renderStep(); show('form');
  }
  function setPersonaBadge(){ const pb=document.getElementById('personaBadge'); if(pb) pb.textContent = persona ? PERSONA_CFG[persona].label : ''; }

  function activeSteps(){ return PERSONA_CFG[persona].steps; }
  function lastStepIdx(){ return activeSteps().length-1; }

  function goHome(){
    if(currentView==='form' && company.companyType) saveDraft(true);   // 결과를 본 뒤에는 임시저장하지 않음
    show('landing');
    const b=document.getElementById('draftBanner'); if(b) b.remove();
    checkDraft(); checkAutoUpdate();
  }
  function editInputs(){ if(!persona) return goHome(); step=lastStepIdx(); renderStep(); show('form'); }

  /* ================= 입력 스텝 ================= */
  function industrySelect(){
    const opts = INDUSTRY_GROUPS.map(g=>`<optgroup label="${g.group}">${
      g.items.map(v=>`<option ${company.industry===v?'selected':''}>${v}</option>`).join('')
    }</optgroup>`).join('');
    return `<div class="field"><label class="q" for="f-industry">주력 산업<span class="req">*</span></label>
      <select id="f-industry"><option value="">산업을 선택하세요</option>${opts}</select>
      <div class="help">가장 가까운 분야를 고르면 돼요. 없으면 '기타'에서 선택.</div></div>`;
  }
  function regionField(){
    const districts = company.region && DISTRICTS[company.region] ? DISTRICTS[company.region] : [];
    const showDistrict = districts.length > 0;
    return `<div class="field"><label class="q" for="f-region">사업장 소재지<span class="req">*</span></label>
      <div class="region-row">
        <select id="f-region" class="region-sido"><option value="">시·도 선택</option>
        ${REGIONS.map(r=>`<option ${company.region===r?'selected':''}>${r}</option>`).join('')}</select>
        <select id="f-district" class="region-gu" aria-label="시·군·구" ${showDistrict?'':'disabled'}>
          <option value="">${showDistrict?'시·군·구 (선택)':'시·도 먼저 선택'}</option>
          ${districts.map(d=>`<option ${company.district===d?'selected':''}>${d}</option>`).join('')}
        </select>
      </div>
      <div class="help">시·군·구는 선택사항이에요. 고르면 그 지역 이름이 들어간 공고를 위로 올립니다.</div></div>`;
  }

  function renderProgress(){
    const el=document.getElementById('progress'); if(!el) return;
    const labels=activeSteps().map(k=>({creatorBasic:'기본',bizBasic:'기업정보',smeProfile:'규모',extras:'대표·인증'}[k]||k));
    labels.push('분석');
    el.innerHTML = labels.map((s,i)=>{
      const cls = i<step?'done':(i===step?'active':'');
      return `<div class="node ${cls}"><div class="cir">${i<step?'✓':i+1}</div><div class="lbl">${s}</div></div>`;
    }).join('');
  }
  function renderStep(){
    renderProgress();
    const panel=document.getElementById('formPanel'); if(!panel) return;
    const def=STEP_DEFS[activeSteps()[step]];
    panel.innerHTML = head(`STEP ${step+1}`, def.title, def.desc) + def.render() + navBtns(step>0, def.valid(), def.optional);
    bindStepInputs();
  }
  function head(k,t,d){ return `<div class="panel-head"><span class="kicker">${k}</span><h2>${t}</h2><p>${d}</p></div>`; }
  // 첫 질문: 지금 원하는 지원(대상별 선택지, 최대 3개) — 결과를 이 기준으로 고르고 정렬한다
  function needsField(){
    const ids = PERSONA_NEEDS[company.companyType] || Object.keys(NEEDS);
    const sel = company.supportNeeds||[];
    return `<div class="field need-field"><label class="q">지금 가장 필요한 지원<span class="req">*</span> <span class="opt-tag">최대 ${MAX_NEEDS}개</span></label>
      <div class="help">고른 지원에 맞는 사업을 먼저 찾아 드려요.</div>
      <div class="opt-grid c2 need-grid">${ids.map(id=>{ const n=NEEDS[id], on=sel.includes(id);
        return `<button type="button" class="opt ${on?'sel':''}" aria-pressed="${on}" ${!on&&sel.length>=MAX_NEEDS?'disabled':''} onclick="App.toggleNeed('${id}')">${n.label}<small>${n.sub}</small></button>`; }).join('')}</div></div>`;
  }
  function toggleNeed(id){
    const ids = PERSONA_NEEDS[company.companyType] || Object.keys(NEEDS);
    if(!ids.includes(id)) return;
    const cur = company.supportNeeds||[];
    company.supportNeeds = cur.includes(id) ? cur.filter(x=>x!==id) : (cur.length<MAX_NEEDS ? [...cur, id] : cur);
    renderStep();
  }
  function optBtn(field,val,label,sub,sel){
    return `<button type="button" class="opt ${sel?'sel':''}" aria-pressed="${sel?'true':'false'}" onclick="App.pick('${field}','${val}')">${label}${sub?`<small>${sub}</small>`:''}</button>`;
  }
  function navBtns(showBack, canNext, optional){
    const isLast = step===lastStepIdx();
    const label = isLast ? '지원사업 분석하기 →' : '다음 →';
    const enabled = canNext || optional;
    return `<div class="nav-btns">
      ${showBack?`<button type="button" class="btn btn-back" onclick="App.back()">← 이전</button>`:`<button type="button" class="btn btn-back" onclick="App.goHome()">← 처음으로</button>`}
      <button type="button" class="btn btn-primary" id="nextBtn" ${enabled?'':'disabled'} onclick="App.next()">${label}</button></div>`;
  }
  function bindStepInputs(){
    const r=document.getElementById('f-region'); if(r) r.onchange=e=>{
      company.region = REGIONS.includes(e.target.value) ? e.target.value : null;
      company.district=null;
      renderStep();
    };
    const dist=document.getElementById('f-district'); if(dist) dist.onchange=e=>{
      company.district = (DISTRICTS[company.region]||[]).includes(e.target.value) ? e.target.value : null; refreshNext();
    };
    const y=document.getElementById('f-year'); if(y) y.oninput=e=>{
      const v=parseInt(e.target.value,10);
      const ok = v>=1960 && v<=CURRENT_YEAR;
      company.establishedYear = ok ? String(v) : null;
      company.businessAge = ok ? CURRENT_YEAR-v : null;
      let warn=document.getElementById('yearWarn');
      if(e.target.value && !ok && String(v).length>=4){
        if(!warn){ warn=document.createElement('div'); warn.id='yearWarn'; warn.className='field-warn'; warn.setAttribute('role','alert'); e.target.parentNode.appendChild(warn); }
        warn.textContent=`설립연도를 확인해 주세요 (1960~${CURRENT_YEAR})`;
      } else if(warn){ warn.remove(); }
      refreshNext();
    };
    const mo=document.getElementById('f-month'); if(mo) mo.onchange=e=>{
      const m=parseInt(e.target.value,10);
      company.establishedMonth = (m>=1 && m<=12) ? m : null;
      const y=parseInt(company.establishedYear,10);
      if(company.establishedMonth && y===CURRENT_YEAR && company.establishedMonth>new Date().getMonth()+1){ company.establishedMonth=null; e.target.value=''; toast('미래 월은 선택할 수 없습니다.'); }
    };
    const ind=document.getElementById('f-industry'); if(ind) ind.onchange=e=>{ company.industry = INDUSTRIES.some(i=>i.v===e.target.value) ? e.target.value : null; refreshNext(); };
  }
  function refreshNext(){
    const btn=document.getElementById('nextBtn'); if(!btn) return;
    const def=STEP_DEFS[activeSteps()[step]];
    btn.disabled = !(def.optional || def.valid());
  }

  function next(){
    const def=STEP_DEFS[activeSteps()[step]];
    if(!def.optional && !def.valid()) return;
    if(step===lastStepIdx()){ analyze(); return; }
    step++; renderStep(); navPush(); saveDraft(true);
  }
  // '이전' 버튼: 바로 앞 기록이 이전 단계(첫 단계면 첫 화면)면 기록을 되돌려 휴대폰 뒤로가기와 같은 동작
  function back(){
    const pv=(history.state||{}).pv;
    if(pv && (step>0 ? pv.v==='form' && pv.s===step-1 : pv.v==='landing')){ history.back(); return; }
    if(step>0){ step--; renderStep(); navPush(); } else goHome();
  }
  function toggleCert(k){
    if(k==='none'){ const all=CERT_KEYS.every(x=>company[x]===false); CERT_KEYS.forEach(x=>{ company[x]= all ? null : false; }); renderStep(); return; }
    if(!CERT_KEYS.includes(k)) return;
    const turnOn = company[k]!==true;
    CERT_KEYS.forEach(x=>{ if(company[x]==null) company[x]=false; });
    company[k]=turnOn;
    if(CERT_KEYS.every(x=>company[x]===false) && !turnOn) CERT_KEYS.forEach(x=>{ company[x]=null; });
    renderStep();
  }
  function toggleSpecial(k){
    const cur=Array.isArray(company.specialStatus) ? company.specialStatus : null;
    if(k==='none') company.specialStatus = (cur && !cur.length) ? null : [];
    else if(SPECIAL_KEYS.includes(k)){
      const set=new Set(cur||[]); if(set.has(k)) set.delete(k); else set.add(k);
      company.specialStatus = set.size ? [...set] : null;
    }
    renderStep();
  }
  function pick(field,val){
    if(field==='_exp'){ company.exportHistory = (val==='있음'); renderStep(); return; }
    if(field==='_tax'){ company.taxArrears = (val==='체납 있음'); renderStep(); return; }
    if(!PICKABLE[field] || !PICKABLE[field].includes(val)) return;
    company[field] = company[field]===val ? null : val;   // 다시 누르면 해제(선택 항목)
    renderStep();
  }

  /* ================= 분석 ================= */
  async function analyze(via){
    show('loading');
    const steps=['기업조건 확인','지원사업 데이터 조회','자격조건 비교','적합도·확인도 계산','대시보드·리포트 정리'];
    const box=document.getElementById('loadSteps');
    box.innerHTML=steps.map((s,i)=>`<div class="ls" id="ls-${i}"><div class="m">${i+1}</div>${s}</div>`).join('');
    let loadOk=true;
    const load = ProgramProvider.fetchPrograms().then(list=>{ programs=list; }, ()=>{ loadOk=false; });
    for(let i=0;i<steps.length;i++){
      const el=document.getElementById('ls-'+i);
      el.classList.add('on');
      if(i===1) await load; else await wait(260);
      el.classList.remove('on'); el.classList.add('fin'); el.querySelector('.m').textContent='✓';
    }
    updateDataSourceUI();
    if(!loadOk){ renderError(); return; }
    TODAY = startOfToday();
    matched = runMatching(programs, company);
    dash = buildDashboard(matched, company);
    filter='all'; sortBy='fit'; fundedOnly=false; showCheck=false; query=''; expanded=new Set(); listLimit=APP_CONFIG.LIST_LIMIT;
    const qs=document.getElementById('nameSearch'); if(qs) qs.value='';
    const ss=document.getElementById('sortSel'); if(ss) ss.value='fit';
    syncFundedBtn();
    saveProfile();
    clearDraft();
    renderDashboard(); renderPpBanner(); render(); afterRenderMeta();
    show('results');
    track(via==='results_link' ? 'results_link' : 'results');
  }

  function updateDataSourceUI(initial){
    const live = ProgramProvider.lastMode==='live';
    const pending = initial && APP_CONFIG.DATA_MODE==='live';
    const badge = document.querySelector('.badge-demo');
    if(badge){
      badge.textContent = pending ? '공고 불러오는 중' : live ? '실시간 공고' : 'DEMO 데이터';
      badge.classList.toggle('live', live);
    }
    const notice = document.querySelector('.data-notice');
    if(!notice || pending) return;
    if(live){
      const sc = ProgramProvider.lastSourceCounts || {};
      const srcNames = [sc.bizinfo?'기업마당':null, sc.kstartup?'K-Startup':null].filter(Boolean);
      const ai = ProgramProvider.lastEnriched;
      notice.className='data-notice live';
      notice.innerHTML = `✅ <span><b>실시간 공고 기준</b>입니다(${srcNames.join('·')||'공공 API'} · ${esc(fmtStamp(new Date(ProgramProvider.lastFetchedAt)))} 수집). 지원대상·지역·접수기간은 공고 목록 기준으로 판정하며, 본문의 세부 자격요건${ai?`은 ${ai}건만 AI로 분석했고 나머지는`:'은'} 공식 공고에서 확인이 필요합니다.</span>`;
    } else {
      notice.className='data-notice';
      notice.innerHTML = '⚠️ <span><b>DEMO 데이터 기준</b>입니다. 표시된 공고·금액·기간은 동작 확인용 예시(날짜는 오늘 기준으로 이동)이며 실제 공고가 아닙니다. 실제 신청은 공식 공고를 확인하세요.</span>';
    }
  }

  function fmtStamp(d){
    if(!(d instanceof Date) || isNaN(d)) d=new Date();
    return `${d.getFullYear()}.${String(d.getMonth()+1).padStart(2,'0')}.${String(d.getDate()).padStart(2,'0')} ${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`;
  }
  function afterRenderMeta(){
    const stamp=fmtStamp(new Date());
    const live = ProgramProvider.lastMode==='live';
    const rf=document.getElementById('resFoot');
    if(rf) rf.textContent=`조회 ${stamp} · 출처: ${live?'기업마당·K-Startup 공개 API':'DEMO 예시 데이터'} · 접수 중·예정 공고 ${dash.active}건 분석`;
    const pm=document.getElementById('printMeta');
    if(pm) pm.innerHTML=`조회일 ${esc(stamp)}<br>${esc([company.region, company.district, company.industry, company.companyType].filter(Boolean).join(' · '))}`;
  }
  function renderPpBanner(){
    const el=document.getElementById('ppBanner'); if(!el) return;
    const needed=collectNeeded();
    if(!needed.length || progressiveDone){ el.innerHTML=''; return; }
    const labels={revenue:'매출 규모',employee:'상시근로자 수',repAge:'대표자 연령대',export:'수출 실적',gender:'대표자 성별',special:'해당되는 항목'};
    const imp=neededImpact(needed);
    const chips=needed.map(n=>({n, c:imp.per[n]||0})).sort((a,b)=>b.c-a.c)
      .map(x=>`<span class="ppb-chip">${labels[x.n]} <b>${x.c.toLocaleString()}건</b></span>`).join('');
    el.innerHTML=`<div class="pp-banner">
      <div class="ppb-t"><b>${needed.length}가지만 더 알려주시면 사업 <em>${imp.total.toLocaleString()}건</em>의 자격을 확정할 수 있어요</b>
        <span>지금은 이 정보가 없어 '확인 후 신청'이나 '확인 필요'로 남아 있는 사업이에요. 입력 정보는 이 브라우저에만 저장됩니다.</span>
        <div class="ppb-chips">${chips}</div></div>
      <button type="button" class="btn btn-primary" onclick="App.openProgressive()">추가 정보 입력하기 →</button>
    </div>`;
  }
  function wait(ms){ return new Promise(r=>setTimeout(r,ms)); }
  function renderError(){
    show('results');
    document.getElementById('dashboard').innerHTML='';
    document.getElementById('resultCount').innerHTML='';
    document.getElementById('cards').innerHTML=
      `<div class="empty"><h3>데이터를 불러오지 못했습니다</h3><p>잠시 후 다시 시도해 주세요.</p>
       <button type="button" class="btn btn-primary" onclick="App.reset()">처음으로</button></div>`;
  }

  /* ================= 대시보드 ================= */
  /* 매칭 깔때기: 입력을 단계별로 더해 판정했을 때 남는 공고 수(차수·변경 공고는 1건, 마감 제외)
     1단계 지역·기업규모·업종 → 2단계 +사업자 형태·설립연도 → 3단계 +세부 자격(매출·인원·연령 등) → 4단계 필요한 지원 맞춤(추천·조건부) */
  function funnelCounts(){
    const c=company, base={companyType:c.companyType, region:c.region, district:c.district, industry:c.industry};
    const s1=Object.assign(blankCompany(), base);
    const s2=Object.assign(blankCompany(), base, {bizRegType:c.bizRegType, establishedYear:c.establishedYear, establishedMonth:c.establishedMonth, businessAge:c.businessAge});
    const s3=Object.assign({}, c, {supportNeeds:[]});
    const open=programs.filter(p=>deadlineState(p).state!=='CLOSED');
    const alive=co=>runMatching(open, co).filter(m=>!m.variantOf && m.state!=='대상 아님');
    const a1=alive(s1), a2=alive(s2), a3=alive(s3), prim=primaryOf(listed());
    const local=a=>a.filter(m=>m.regionTier>=1).length, dist=a=>a.filter(m=>m.regionTier===2).length;
    return { total:openProgramCount(open), s1:a1.length, s1Local:local(a1), s1Dist:dist(a1), s2:a2.length, s3:a3.length, s4:prim.length };
  }
  function renderFunnel(){
    const el=document.getElementById('funnel'); if(!el) return;
    if(!matched.length){ el.innerHTML=''; return; }
    const f=funnelCounts(), c=company, n=v=>v.toLocaleString();
    const missing3 = ['revenueRange','employeeCount','representativeAge'].filter(k=>!c[k]).length + (Array.isArray(c.specialStatus)?0:1);
    const step=(no,label,val,sub,extra='')=>`<li class="fn-step${no===4?' last':''}"><span class="fn-no">${no}</span>
      <span class="fn-t"><b>${label}</b><small>${sub}</small></span><span class="fn-n">${n(val)}</span>${extra}</li>`;
    el.innerHTML=`<section class="funnel-box" aria-label="매칭 단계">
      <div class="fb-head">매칭 단계 <small>전체 공고 ${n(f.total)}건에서 단계별로 남은 사업</small></div>
      <ol class="fn-steps">
        ${step(1,'지역·기업규모·업종',f.s1,`${esc(c.region||'')}${c.district?' '+esc(c.district):''} · ${esc(c.companyType||'')} · ${esc(c.industry||'')}${f.s1Local?` — 내 지역 ${n(f.s1Local)}${f.s1Dist?` · ${esc(c.district)} ${n(f.s1Dist)}`:''}`:''}`)}
        ${c.companyType==='예비창업자' ? '' : step(2,'사업자 형태·설립연도',f.s2,`${esc(c.bizRegType||'형태 미입력')} · ${c.establishedYear?esc(c.establishedYear)+'년 설립':'설립연도 미입력'}`)}
        ${step(3,'세부 자격',f.s3, missing3?`매출·인원·연령·해당 항목 중 ${missing3}개 미입력`:'매출·인원·연령·인증 반영',
          missing3?`<button type="button" class="fn-more" onclick="App.openProgressive()">입력하면 더 정확</button>`:'')}
        ${step(4,'필요한 지원 맞춤',f.s4,'추천·확인 후 신청 — 아래 목록')}
      </ol>
      ${f.s3>f.s4?`<button type="button" class="fn-link" onclick="App.showConditionsMet()">3단계까지 맞지만 필요한 지원과 덜 맞는 사업은 아래 '조건은 맞는 사업'에서 볼 수 있어요 →</button>`:''}
    </section>`;
  }
  function showConditionsMet(){ if(!showCheck){ showCheck=true; listLimit=APP_CONFIG.LIST_LIMIT; render(); }
    const h=[...document.querySelectorAll('.list-head')].find(x=>/조건은 맞는 사업/.test(x.textContent)) || document.querySelector('.check-row');
    if(h) h.scrollIntoView({behavior:'smooth', block:'start'}); }
  function renderDashboard(){
    renderFunnel();
    const el=document.getElementById('dashboard'); if(!el||!dash) return;
    const d=dash;
    const live = ProgramProvider.lastMode==='live';
    const fieldBuckets = chartBuckets(fieldBucketCounts(primaryOf(listed())));
    const PALETTE=['#3182f6','#00a661','#ffb331','#8b5cf6','#00b8d9','#f04452','#6b7684','#b0d1fb'];   // 토스 계열(파랑 먼저)
    const segs = fieldBuckets.slice(0,8).map((f,i)=>({label:needLabel(f.field), value:f.count, color:PALETTE[i%PALETTE.length]}));
    // 판정 퍼널: 전체 공고가 어디서 걸러졌는지 한눈에(막대 폭은 첫 단계 대비, 너무 작으면 최소 폭)
    const steps = [
      {label: live ? '접수 중·예정 공고' : '예시 공고', n:d.active, cls:'f0'},
      {label:'자격 대상', n:d.considerable, cls:'f1', note:d.active-d.considerable>0?`−${(d.active-d.considerable).toLocaleString()} 자격 미충족·지역·업종 등 대상 아님`:''},
      {label:'추천·확인 후 신청', n:d.primary, cls:'f2', note:d.check?`−${d.check.toLocaleString()} 정보 부족·적합도 낮음`:''},
      {label:'추천', n:d.recommend, cls:'f3'},
    ];
    const top = Math.max(1, d.active);
    const funnel = steps.map(st=>`
      <div class="fn-row">
        <div class="fn-lab"><span>${esc(st.label)}</span><b>${st.n.toLocaleString()}</b></div>
        <div class="fn-track"><span class="fn-bar ${st.cls}" style="width:${st.n?Math.max(4, Math.round(st.n/top*100)):0}%"></span></div>
        ${st.note?`<div class="fn-note">${esc(st.note)}</div>`:''}
      </div>`).join('');

    let heroBody;
    if(!d.considerable){
      heroBody = `<div class="dh-amount dh-amount-sm">지금 딱 맞는 사업은 적어요</div>
         <div class="dh-sub">조건을 바꾸거나, 아래 상담으로 찾아드릴게요.</div>`;
    } else if(d.grantMax>0 || d.loanMax>0){
      // 사업별 최대액을 더한 합계는 실제로 받을 수 없는 금액이라 기대를 부풀린다 → 건수 + 한 사업 기준 최대액
      const maxes = [d.grantMax>0?`<span class="nw">보조·출연 최대 <b>${fmtKRW(d.grantMax)}</b></span>`:'', d.loanMax>0?`<span class="nw">융자·보증 한도 최대 <b>${fmtKRW(d.loanMax)}</b></span>`:''].filter(Boolean).join(' · ');
      heroBody = `<div class="dh-amount">${d.recommend}건</div>
         <div class="dh-sub">금액이 공개된 추천 사업 중 1건 기준 ${maxes}</div>
         <div class="dh-note">여러 사업을 더한 금액이 아니라 한 사업에서 받을 수 있는 최대액이에요. 실제 지원액은 심사·중복수혜 제한에 따라 달라집니다.</div>
         ${d.closingSoon>0?`<div class="dh-chips"><span class="dchip soon">⏰ 마감임박 ${d.closingSoon}건</span></div>`:''}`;
    } else {
      heroBody = d.recommend
        ? `<div class="dh-amount dh-amount-sm">추천 ${d.recommend}건</div>
           <div class="dh-sub">추천 사업의 지원금액은 공고문에서 확인이 필요합니다. 확인 후 신청 ${d.conditional}건은 공고 확인 후 합산 대상이 됩니다.</div>`
        : `<div class="dh-amount dh-amount-sm">추천 확정 사업 없음</div>
           <div class="dh-sub">확인 후 신청 ${d.conditional}건·확인 필요 ${d.check}건은 공고문 확인이 필요해 지원금 합계에 넣지 않았습니다. 선택 정보(설립 월·규모·인증)를 넣으면 추천으로 확정되는 사업이 늘어납니다.</div>`;
      if(d.closingSoon>0) heroBody += `<div class="dh-chips"><span class="dchip soon">⏰ 마감임박 ${d.closingSoon}건</span></div>`;
    }
    const heroLabel = d.grantMax>0 || d.loanMax>0 ? '바로 검토할 추천 사업' : '추천 사업 지원 규모';

    const srcLabel = live ? '현재 접수 중·예정 공고' : 'DEMO 예시 공고';
    const hookBanner = `
      <button type="button" class="hook-banner" onclick="App.scrollToResults()">
        ${srcLabel} <span class="hook-num">${d.active.toLocaleString()}</span>개 중,
        <b>추천 <span class="hook-match">${d.recommend}개</span></b>
        <span class="hook-split">· 확인 후 신청 ${d.conditional}개${d.check?` · 정보가 더 필요한 사업 ${d.check}개`:''}</span>
        <span class="hook-cta">아래에서 확인 ↓</span>
      </button>`;

    el.innerHTML = hookBanner + `
      <div class="dash-grid">
        <div class="dash-hero">
          <div class="dh-label">${heroLabel}</div>
          ${heroBody}
        </div>
        <div class="dash-card">
          <div class="dc-title">분야별 구성 <small>추천·확인 후 신청 · 대표 분야 기준</small></div>
          <div class="donut-wrap">${donutSVG(segs)}
            <div class="donut-center"><b>${d.primary}</b><span>추천·확인 후 신청</span></div>
          </div>
        </div>
        <div class="dash-card">
          <div class="dc-title">판정 단계 <small>공고가 걸러진 과정</small></div>
          <div class="funnel">${funnel}</div>
        </div>
      </div>
      <div class="status-legend" aria-label="판정 범례">
        <span class="lg-item"><i class="lg-dot ok"></i><b>추천</b> 판정된 자격 모두 충족·적합도 높음</span>
        <span class="lg-item"><i class="lg-dot cond"></i><b>확인 후 신청</b> 걸리는 조건은 없지만 공고에서 확인할 조건이 남음</span>
        <span class="lg-item"><i class="lg-dot check"></i><b>확인 필요</b> 고른 지원과 덜 맞거나 정보 부족(목록 아래 '더 보기')</span>
      </div>`;
  }

  function bucketOf(m){
    const purposes=m.program.supportPurposes||[];
    for(const f of FIELD_ORDER){ if(purposes.includes(f)) return f; }
    return purposes[0] || '기타';
  }
  function primaryOf(list){ return list.filter(m=> m.state==='추천' || m.state==='조건부 추천'); }
  function fieldBucketCounts(list){
    const counts={};
    list.forEach(m=>{ const b=bucketOf(m); counts[b]=(counts[b]||0)+1; });
    const ordered=[...FIELD_ORDER.filter(f=>counts[f]), ...Object.keys(counts).filter(f=>!FIELD_ORDER.includes(f))];
    return ordered.map(f=>({field:f, count:counts[f]}));
  }
  // 차트는 8칸: 상위 7개 분야 + 나머지 '기타'로 묶어 합계가 가운데 숫자와 같게
  function chartBuckets(b){
    if(b.length<=8) return b;
    const top=[...b].sort((x,y)=>y.count-x.count).slice(0,7);
    const keep=b.filter(x=>top.includes(x));
    return [...keep, {field:'기타', count:b.filter(x=>!top.includes(x)).reduce((s,x)=>s+x.count,0)}];
  }
  function donutSVG(segs){
    const total=segs.reduce((s,x)=>s+x.value,0)||1;
    const R=52, C=2*Math.PI*R; let off=0;
    const arcs=segs.filter(s=>s.value>0).map(s=>{
      const len=s.value/total*C;
      const el=`<circle cx="70" cy="70" r="${R}" fill="none" stroke="${s.color}" stroke-width="18"
                 stroke-dasharray="${len} ${C-len}" stroke-dashoffset="${-off}" transform="rotate(-90 70 70)"/>`;
      off+=len; return el;
    }).join('');
    const legend=segs.map(s=>`<span class="lg"><i style="background:${s.color}"></i>${esc(s.label)} ${s.value}</span>`).join('');
    return `<svg viewBox="0 0 140 140" width="140" height="140" role="img" aria-label="분야별 구성">${arcs}</svg><div class="donut-legend">${legend}</div>`;
  }

  /* ================= 결과 카드 ================= */
  // 목록 기본은 추천·조건부. '확인 필요'는 펼쳤을 때, 또는 추천·조건부가 하나도 없을 때만
  // 목록·집계는 차수·변경 공고를 대표 하나로(검색·상세는 전체)
  function listed(){ return matched.filter(m=>!m.variantOf); }
  function baseList(){
    const all = listed().filter(m=>m.state!=='대상 아님');
    const prim = primaryOf(all);
    return (showCheck || !prim.length) ? all : prim;
  }
  function hiddenCheckCount(){
    if(showCheck || !primaryOf(listed()).length) return 0;
    let list = listed().filter(m=>m.state==='확인 필요');
    if(fundedOnly) list=list.filter(m=> m.program.supportAmountMax>0);
    if(filter==='마감임박') list=list.filter(m=>m.dl.state==='CLOSING_SOON');
    else if(filter!=='all'){ const ps=needToPurposes(filter); list=list.filter(m=>(m.program.supportPurposes||[]).some(pp=>ps.includes(pp))); }
    return list.length;
  }
  function hiddenCheckLocal(){ return listed().filter(m=>m.state==='확인 필요' && m.regionTier>=1).length; }
  function visibleList(){
    let list = baseList();
    if(fundedOnly) list=list.filter(m=> m.program.supportAmountMax>0);
    if(filter==='마감임박') list=list.filter(m=>m.dl.state==='CLOSING_SOON');
    else if(filter!=='all'){ const ps=needToPurposes(filter); list=list.filter(m=>(m.program.supportPurposes||[]).some(pp=>ps.includes(pp))); }
    sortList(list);
    return list;
  }
  function render(){
    renderNeedFilter();
    const cards=document.getElementById('cards'); if(!cards) return;
    const pn=document.getElementById('printNote');
    if(printMode){
      // PDF: 필터와 관계없이 추천순 상위 N건만(실시간 수백 건이 수십 쪽이 되지 않게)
      const all = listed().filter(m=>m.state!=='대상 아님');
      const order={'추천':0,'조건부 추천':1,'확인 필요':2};
      all.sort((a,b)=>(order[a.state]-order[b.state]) || (b.fit-a.fit));
      const top = all.slice(0, APP_CONFIG.PRINT_LIMIT);
      if(pn) pn.textContent = all.length>top.length ? `추천순 상위 ${top.length}건 수록 (검토 대상 전체 ${all.length}건은 화면에서 확인)` : `검토 대상 ${all.length}건 전체 수록 (추천순)`;
      cards.innerHTML = top.map(cardHTML).join('');
      return;
    }
    if(pn) pn.textContent='';
    if(query.trim()){ renderSearch(cards); return; }
    const list = visibleList();
    renderResultCount(list.length);
    if(!list.length && hiddenCheckCount()){ cards.innerHTML = checkRow(); return; }
    if(!list.length){
      cards.innerHTML=`<div class="empty"><h3>${filter==='all'&&!fundedOnly?'조건에 맞는 사업이 아직 없어요':'이 조건엔 사업이 없어요'}</h3>
        <p>${filter==='all'&&!fundedOnly?'조건을 바꾸거나, 아래 상담으로 맞춤 사업을 찾아드릴게요.':'<button type="button" class="btn btn-ghost btn-sm" onclick="App.resetFilter()">← 전체 보기</button>'}</p></div>`;
      return;
    }
    const useGrouping = filter==='all' && !fundedOnly;
    if(useGrouping){
      // 펼친 '확인 필요'는 분야 그룹에 섞지 않고 맨 아래 별도 섹션으로(그룹당 카드 제한에 가려지지 않게)
      const prim = primaryOf(list);
      if(!prim.length){ cards.innerHTML = renderGroupedByField(list); return; }
      // 위 '지원별 추천'에 나온 사업은 전체 목록에서 다시 보여주지 않는다
      const picks=needPicks(), picked=new Set(picks.flatMap(x=>x.items));
      const rest=prim.filter(m=>!picked.has(m));
      const recRest=rest.filter(m=>m.state==='추천'), condRest=rest.filter(m=>m.state!=='추천');
      const tier=(cls,title,sub,arr)=>arr.length ? `<div class="tier-head ${cls}"><b>${title}</b> <span class="tier-n">${arr.length}건</span><small>${sub}</small></div>` + renderGroupedByField(arr) : '';
      // 확정 추천이 하나도 없으면: 빈 느낌 대신 다음 행동(추가 정보로 확정 · 전문가 확인)
      const firstCond = prim.find(m=>m.state!=='추천');
      const noRec = !prim.some(m=>m.state==='추천') && firstCond ? `<div class="no-rec"><b>자격을 모두 확인한 '추천' 사업은 아직 없어요</b>
        <p>아래는 걸리는 조건은 없지만 공고에서 확인할 조건이 남은 사업이에요. 정보를 더 넣으면 일부가 추천으로 확정되고, 전문가가 신청 가능 여부를 대신 확인해 드릴 수도 있어요.</p>
        <div class="no-rec-btns">${collectNeeded().length?`<button type="button" class="btn btn-primary btn-sm" onclick="App.openProgressive()">추가 정보 넣고 확정하기</button>`:''}
        <button type="button" class="btn btn-ghost btn-sm" onclick="App.openHelp('${esc(firstCond.program.sourceProgramId)}')">전문가 확인 요청</button></div></div>` : '';
      cards.innerHTML = noRec + needPicksHTML(picks) + closingStrip() + `<div class="list-head">전체 목록 <small>분야별${picked.size?` · 위에 나온 ${picked.size}건 제외`:''}</small></div>`
        + tier('ok','✅ 추천','판정된 자격을 모두 충족하고 고르신 지원과 잘 맞아요',recRest)
        + tier('cond','🔎 확인 후 신청','자격에 걸리는 조건은 없지만 공고에서 확인할 조건이 남았어요 — 신청 전 공고를 확인하세요',condRest)
        + (showCheck ? checkSection(list.filter(m=>m.state==='확인 필요')) : '') + checkRow();
      return;
    }
    const shown = list.slice(0, listLimit);
    cards.innerHTML = shown.map(cardHTML).join('')
      + (list.length>shown.length ? `<div class="more-row"><button type="button" class="more-btn" onclick="App.showMore()">${list.length-shown.length}건 더 보기</button></div>` : '')
      + checkRow();
  }
  // 결과 첫 화면: 고른 지원별로 맞는 사업 상위 3건(공고명 일치 → 대표 사업 → 등급 → 내 지역 → 적합도 → 마감)
  function needPicks(){
    const needs=(company.supportNeeds||[]).filter(n=>NEEDS[n]);
    const O={'추천':0,'조건부 추천':1}, dd=m=>m.dl.dday==null?9999:m.dl.dday;
    const used=new Set(), prim=primaryOf(listed());
    return needs.map(n=>{
      const items=prim.filter(m=>!used.has(m) && needMatch(m.program,n)>=1).sort((a,b)=>
        (needMatch(b.program,n)-needMatch(a.program,n)) || ((b.fitParts._flagship?1:0)-(a.fitParts._flagship?1:0))
        || (O[a.state]-O[b.state]) || ((b.regionTier??-1)-(a.regionTier??-1)) || (b.fit-a.fit) || (dd(a)-dd(b))).slice(0,3);
      items.forEach(m=>used.add(m));
      return {n, items};
    });
  }
  // 알림 등록한 대표 사업 중 지금 신청 가능한 공고가 생긴 것
  function watchHitsHTML(){
    const hits=UPCOMING.filter(u=>watchList().includes(u.id) && matched.some(m=>m.state!=='대상 아님' && isMainCall(u, m.program.programName)));
    if(!hits.length) return '';
    return `<section class="watch-hit" aria-label="기다리던 공고">${hits.map(u=>`
      <div class="wh-row">🔔 <b>기다리시던 '${esc(u.name)}' 공고가 올라왔어요</b>
        <button type="button" class="btn btn-primary btn-sm" data-q="${esc(u.name)}" onclick="document.getElementById('nameSearch').value=this.dataset.q;App.setQuery(this.dataset.q)">공고 보기</button></div>`).join('')}</section>`;
  }
  function upcomingHTML(){
    const ups=upcomingFor(company, matched); if(!ups.length) return '';
    const w=watchList();
    return `<div class="np-group upcoming">
      <h3 class="np-title">📅 지금은 모집이 없는 대표 사업 <small>예년 공고 시기 기준 · 실제 일정은 달라질 수 있어요</small></h3>
      <div class="up-list">${ups.map(u=>{ const on=w.includes(u.id); return `
        <div class="up-card">
          <div class="up-name">${esc(u.name)}</div>
          <div class="up-meta">${esc(u.org)} · 예년 <b>${esc(u.when)}</b> 공고</div>
          <button type="button" class="btn btn-sm ${on?'btn-primary':'btn-ghost'}" aria-pressed="${on}" onclick="App.toggleWatch('${u.id}')">${on?'🔔 알림 등록됨':'🔔 공고 나오면 알림'}</button>
        </div>`; }).join('')}</div>
      <p class="up-note">알림은 이 브라우저에 저장돼요. 다시 방문해 '다시 매칭하기'를 누르면 공고가 올라온 경우 맨 위에 알려드려요.</p>
    </div>`;
  }
  function needPicksHTML(picks=needPicks()){
    if(!picks.length) return '';
    return watchHitsHTML() + `<section class="need-picks" aria-label="고르신 지원별 먼저 볼 사업">
      <div class="np-head">📌 고르신 지원별 먼저 볼 사업 <small>지원별 상위 3건 · 카드마다 '추천'(자격 모두 충족)과 '확인 후 신청'(공고 확인 필요)을 구분해 표시</small></div>
      ${picks.map(({n,items})=>`<div class="np-group">
        <h3 class="np-title">${esc(NEEDS[n].label)} <small>${esc(NEEDS[n].sub)}</small></h3>
        ${items.length ? `<div class="need-group-cards">${items.map(cardHTML).join('')}</div>`
          : `<p class="np-empty">지금 접수 중·예정인 공고 중에는 맞는 사업이 없어요. 대표 사업은 보통 1년에 한 번 공고되니, 아래 '모집이 없는 대표 사업'이나 검색창을 확인해 보세요.</p>`}
      </div>`).join('')}
      ${upcomingHTML()}
    </section>`;
  }
  // 사업명 검색: 자격과 관계없이 전체에서 찾고, 대상이 아니면 이유를 보여준다
  function renderSearch(cards){
    const norm=x=>String(x||'').replace(/\s+/g,'').toLowerCase();
    const q=norm(query);
    const O={'추천':0,'조건부 추천':1,'확인 필요':2,'대상 아님':3};
    const list=matched.filter(m=>norm(m.program.programName).includes(q)).sort((a,b)=>(O[a.state]-O[b.state]) || (b.fit-a.fit));
    const el=document.getElementById('resultCount');
    if(el) el.innerHTML=`<div class="rc-count-in"><b>'${esc(query.trim())}' 검색</b> <span class="rc-count-n">${list.length}건</span>
      <button type="button" class="rc-count-reset" onclick="App.setQuery('');document.getElementById('nameSearch').value=''">검색 지우기 ✕</button></div>`;
    if(!list.length){
      cards.innerHTML=`<div class="empty"><h3>'${esc(query.trim())}'(이)가 들어간 공고가 지금은 없어요</h3>
        <p>지금 접수 중·예정인 공고만 모아 둡니다. 이미 마감됐거나 아직 공고 전일 수 있어요. 대표 사업은 보통 1년에 한 번 공고됩니다.</p></div>`;
      return;
    }
    const shown=list.slice(0, listLimit);
    cards.innerHTML = shown.map(cardHTML).join('')
      + (list.length>shown.length ? `<div class="more-row"><button type="button" class="more-btn" onclick="App.showMore()">${list.length-shown.length}건 더 보기</button></div>` : '');
  }
  // 추천순일 때 마감이 묻히지 않게: 추천·조건부 중 마감 7일 이내 상위 5건을 목록 맨 위에 요약
  function closingStrip(){
    if(sortBy!=='fit') return '';
    const order={'추천':0,'조건부 추천':1};
    const soon = primaryOf(listed()).filter(m=>m.dl.state==='CLOSING_SOON')
      .sort((a,b)=>(a.dl.dday-b.dl.dday) || (order[a.state]-order[b.state]) || (b.fit-a.fit));
    if(!soon.length) return '';
    const rows = soon.slice(0,5).map(m=>{ const dl=dlBadge(m.dl); return `
      <button type="button" class="cs-row" data-id="${esc(m.program.sourceProgramId)}" onclick="App.openDetail(this.dataset.id)">
        <span class="rc-state ${ST_CLS[m.state]}">${esc(stLabel(m.state))}</span>
        <span class="cs-name">${esc(m.program.programName)}</span>
        <span class="rc-dl ${dl.cls}">${dl.icon} ${esc(dl.txt)}</span>
      </button>`; }).join('');
    return `<section class="closing-strip" aria-label="이번 주 마감">
      <div class="cs-head">⏰ 이번 주 마감 <small>추천·확인 후 신청 ${soon.length}건${soon.length>5?' 중 마감 빠른 5건':''}</small></div>${rows}</section>`;
  }
  // ② 조건은 맞는 사업: 지역·기업형태·업종에 걸리지 않지만 고른 지원과 덜 맞거나 확인할 정보가 남은 사업 — 내 지역 사업 먼저
  function checkSection(items){
    if(!items.length) return '';
    const byFit=(a,b)=>((b.regionTier??-1)-(a.regionTier??-1)) || (b.fit-a.fit);
    const local=items.filter(m=>m.regionTier>=1).sort(byFit), nation=items.filter(m=>!(m.regionTier>=1)).sort(byFit);
    let left=listLimit;
    const part=(title,icon,list,sub)=>{ if(!list.length) return ''; const shown=list.slice(0, Math.max(0,left)); left-=shown.length;
      return `<div class="need-group check-group">
        <div class="need-group-head">
          <span class="ng-icon" aria-hidden="true">${icon}</span>
          <h3 class="ng-title">${title} <small class="ng-sub">${sub}</small></h3>
          <span class="ng-count">${list.length}건</span>
        </div>
        ${shown.length?`<div class="need-group-cards">${shown.map(cardHTML).join('')}</div>`:''}
      </div>`; };
    const html = `<div class="list-head">조건은 맞는 사업 <small>지역·기업형태·업종은 맞고, 지원 분야나 세부 자격은 공고 확인</small></div>`
      + part(`내 지역 사업`, '📍', local, `${company.district||company.region||''} · 지역 공고는 경쟁이 덜한 경우가 많아요`)
      + part('전국 사업', '🔎', nation, '고른 지원과 덜 맞거나 확인할 정보가 남은 사업');
    const rest = items.length - Math.min(items.length, listLimit);
    return html + (rest>0 ? `<div class="more-row"><button type="button" class="more-btn" onclick="App.showMore()">${rest}건 더 보기</button></div>` : '');
  }
  function checkRow(){
    const n = hiddenCheckCount();
    if(n){ const local=hiddenCheckLocal();
      return `<div class="check-row"><button type="button" class="more-btn" onclick="App.toggleCheck()">조건은 맞는 사업 ${n}건 더 보기${local?` · 내 지역 ${local}건`:''}</button>
      <p>지역·기업형태·업종은 맞지만 고른 지원과 덜 맞거나 확인할 정보가 남은 사업이에요. 선택 정보(해당되는 항목·매출 규모 등)를 넣으면 일부가 추천으로 바뀔 수 있어요.</p></div>`; }
    if(showCheck && primaryOf(listed()).length) return `<div class="check-row"><button type="button" class="more-btn" onclick="App.toggleCheck()">추천·확인 후 신청만 보기</button></div>`;
    return '';
  }
  function renderResultCount(n){
    const el=document.getElementById('resultCount'); if(!el) return;
    const label = filter==='마감임박' ? '마감임박' : filter!=='all' ? needLabel(filter) : '전체';
    const filterActive = filter!=='all' || fundedOnly;
    el.innerHTML = `<div class="rc-count-in">
        <b>${esc(label)}${fundedOnly?' · 지원금액 공개 사업만':''}</b> <span class="rc-count-n">${n}건</span>
        ${filterActive?`<button type="button" class="rc-count-reset" onclick="App.resetFilter()">전체 보기 ✕</button>`:''}
      </div>`;
  }
  function resetFilter(){ filter='all'; fundedOnly=false; listLimit=APP_CONFIG.LIST_LIMIT; syncFundedBtn(); render(); }
  function scrollToResults(){
    const el=document.getElementById('resultCount')||document.getElementById('cards');
    if(el) el.scrollIntoView({behavior:'smooth', block:'start'});
  }
  function expandGroup(f){ expanded.add(f); render(); }
  function showMore(){ listLimit += APP_CONFIG.LIST_LIMIT; render(); }

  function renderGroupedByField(list){
    const buckets={};
    list.forEach(m=>{ const b=bucketOf(m); (buckets[b]=buckets[b]||[]).push(m); });
    const orderedKeys=[...FIELD_ORDER.filter(f=>buckets[f]), ...Object.keys(buckets).filter(f=>!FIELD_ORDER.includes(f))];
    return orderedKeys.map(f=>{
      const items=buckets[f];
      const shown = expanded.has(f) ? items : items.slice(0, APP_CONFIG.GROUP_LIMIT);
      return `
      <div class="need-group">
        <div class="need-group-head">
          <span class="ng-icon" aria-hidden="true">${FIELD_ICON[f]||'📌'}</span>
          <h3 class="ng-title">${esc(needLabel(f))}</h3>
          <span class="ng-count">${items.length}건</span>
        </div>
        <div class="need-group-cards">${shown.map(cardHTML).join('')}</div>
        ${items.length>shown.length?`<div class="more-row"><button type="button" class="more-btn" data-field="${esc(f)}" onclick="App.expandGroup(this.dataset.field)">${esc(needLabel(f))} ${items.length-shown.length}건 더 보기</button></div>`:''}
      </div>`;
    }).join('');
  }
  function needLabel(need){
    const L={'정책자금/금융':'자금·융자','R&D/기술':'R&D·기술개발','창업':'창업·재도전','사업화':'사업화',
      '판로':'판로·유통','판로/유통':'판로·유통','마케팅':'마케팅','수출':'수출','인력':'인력·고용',
      '경영':'경영개선','경영/컨설팅':'경영·컨설팅','컨설팅':'경영·컨설팅','시설/공간':'시설·공간','디지털전환':'디지털전환','제조혁신':'제조혁신·설비','행사/네트워크':'행사·네트워크','기타':'기타 지원'};
    return L[need]||need;
  }

  function sortList(list){
    const order={'추천':0,'조건부 추천':1,'확인 필요':2,'대상 아님':3};
    const grp=m=> (m.dl.state==='CLOSING_SOON'||m.dl.state==='OPEN') ? 0 : m.dl.state==='UPCOMING' ? 1 : 2;
    list.sort((a,b)=>{
      if(sortBy==='deadline'){
        // 마감임박순은 말 그대로 마감일 순(v3.7은 지역 관련도를 먼저 적용해 이름과 순서가 달랐음)
        const ga=grp(a), gb=grp(b); if(ga!==gb) return ga-gb;
        const da=a.dl.dday==null?9999:a.dl.dday, db=b.dl.dday==null?9999:b.dl.dday;
        return (da-db) || ((b.regionTier??-1)-(a.regionTier??-1));
      }
      if(sortBy==='amount') return (b.program.supportAmountMax||0)-(a.program.supportAmountMax||0) || (order[a.state]-order[b.state]);
      // 추천순: 판정 상태 → 내 지역 특화 → 적합도(10점 단위) → 마감 빠른 순 → 적합도
      const band=m=>Math.floor(m.fit/10), dd=m=>(grp(m)===0 && m.dl.dday!=null) ? m.dl.dday : 9999;
      return (order[a.state]-order[b.state]) || ((b.regionTier??-1)-(a.regionTier??-1)) || (band(b)-band(a)) || (dd(a)-dd(b)) || (b.fit-a.fit);
    });
  }

  function renderNeedFilter(){
    const seg=document.getElementById('seg-filter'); if(!seg) return;
    const fieldCount={};
    baseList().forEach(m=>{ (m.program.supportPurposes||[]).forEach(f=>{ fieldCount[f]=(fieldCount[f]||0)+1; }); });
    const fields=FIELD_ORDER.filter(f=>fieldCount[f]);
    const btn=(val,label)=>`<button type="button" data-val="${esc(val)}" class="${filter===val?'on':''}" aria-pressed="${filter===val}" onclick="App.setFilter(this.dataset.val)">${label}</button>`;
    seg.innerHTML = btn('all','전체') + fields.map(f=>btn(f, `${esc(needLabel(f))} <small>${fieldCount[f]}</small>`)).join('') + btn('마감임박','⏰ 마감임박');
    seg.title='분야 숫자는 중복 포함: 여러 분야에 걸친 사업은 각 분야에 모두 셉니다';
  }

  function cardHTML(m){
    const p=m.program, dl=dlBadge(m.dl), url=safeUrl(p.originalUrl);
    const passCount=m.elig.conds.filter(c=>c.result==='pass').length;
    const checkItems=m.elig.conds.filter(c=>c.result==='unknown').map(c=>c.label);
    const amt = p.supportAmountText || fmtKRW(p.supportAmountMax);
    const fail = m.elig.conds.find(c=>c.result==='fail');
    const eligLine = m.state==='대상 아님'
      ? `<span class="chk">대상 아님 · ${esc(m.dl.state==='CLOSED' ? '접수 마감' : fail ? fail.label+(fail.evidence?` — ${fail.evidence}`:'') : '자격 미충족')}</span>`
      : checkItems.length
      ? `자격 ${passCount}개 충족 · <span class="chk">공고에서 확인: ${esc(checkItems.slice(0,2).join('·'))}${checkItems.length>2?` 외 ${checkItems.length-2}`:''}</span>`
      : m.state==='추천' ? `판정된 자격 ${passCount}개 모두 충족`
      : `판정된 자격 ${passCount}개 충족 · <span class="chk">고르신 지원과 관련도 보통</span>`;
    return `<article class="rcard ${ST_CLS[m.state]}" data-id="${esc(p.sourceProgramId)}">
      <div class="rc-line1">
        <span class="rc-state ${ST_CLS[m.state]}">${esc(stLabel(m.state))}</span>
        <span class="rc-dl ${dl.cls}">${dl.icon} ${esc(dl.txt)}</span>
      </div>
      <h3>${esc(p.programName)}</h3>
      <div class="rc-agency">${esc(p.agency||'')}${p.executingAgency?` · ${esc(p.executingAgency)}`:''}</div>
      <div class="rc-tags">${regionBadge(m)}${m.fitParts&&m.fitParts._flagship?`<span class="flag-badge" title="이 유형 기업이 많이 찾는 대표 사업">⭐ 대표 사업</span>`:''}${p._aiEnriched?`<span class="ai-badge" title="공고 본문에서 자격조건을 AI로 추출(근거 문구 대조)한 사업">🤖 AI 본문분석</span>`:p.eligibilityDepth==='doc'?`<span class="ai-badge" title="공고문(PDF)의 신청자격 절을 읽어 판정한 사업">📑 공고문분석</span>`:p.eligibilityDepth==='rule'?`<span class="ai-badge" title="공고 본문의 업력·매출·근로자·연령 문구를 읽어 판정한 사업">📄 본문분석</span>`:''}${m.variantCount?`<span class="var-badge" title="같은 사업의 차수·변경 공고는 하나로 묶었어요(사업명 검색에서 모두 볼 수 있어요)">같은 사업 공고 ${m.variantCount}건 더</span>`:''}</div>
      <div class="rc-amt-row">
        <div class="rc-amt"><span class="rc-amt-l">${amountLabel(p)}</span><b>${esc(amt)}</b></div>
        <div class="rc-fit" title="입력 정보로 계산한 적합도(선정확률 아님)">
          <span class="rc-fit-top"><span class="rc-fit-l">적합도</span><b>${m.fit}</b></span>
          <span class="rc-fit-bar"><span style="width:${m.fit}%"></span></span>
        </div>
      </div>
      <div class="rc-period">📅 ${esc(periodText(p, m.dl))}</div>
      <div class="rc-elig">${eligLine}</div>
      <div class="rc-actions">
        <button type="button" class="btn btn-primary btn-sm" data-id="${esc(p.sourceProgramId)}" onclick="App.openDetail(this.dataset.id)">자세히 보기</button>
        ${url?`<a class="btn btn-ghost btn-sm" href="${esc(url)}" target="_blank" rel="noopener noreferrer">공식 공고 ↗</a>`:''}
      </div>
      ${m.state!=='대상 아님'?`<button type="button" class="rc-help" data-id="${esc(p.sourceProgramId)}" onclick="App.openHelp(this.dataset.id)">
        <span class="rh-ic" aria-hidden="true">${ICON.chat}</span>
        <span class="rh-t"><b>신청 도움받기</b><small>사업계획서·서류를 전문가와 함께 준비해요</small></span>
        <span class="rh-go" aria-hidden="true">${ICON.arrow}</span></button>`:''}
    </article>`;
  }

  function regionBadge(m){
    if(m.regionTier===2) return `<span class="rgn-badge t2">📍 ${esc(m.regionLabel)}</span>`;
    if(m.regionTier===1) return `<span class="rgn-badge t1">${esc(m.regionLabel)}</span>`;
    if(m.regionTier===0) return `<span class="rgn-badge t0">전국</span>`;
    return '';
  }
  function periodText(p, dl){
    const s=p.applicationStart, e=p.applicationEnd;
    if(s && e) return `${fmtDate(s)} ~ ${fmtDate(e)} 마감`;
    if(e) return `~ ${fmtDate(e)} 마감`;
    if(p.applicationEndText) return String(p.applicationEndText).slice(0,60);
    if(dl.state==='OPEN') return '접수중 · 마감일은 공식공고 확인';
    return '신청기간은 공식공고 확인';
  }
  function fmtDate(d){
    const m=String(d||'').match(/(\d{4})-(\d{2})-(\d{2})/);
    return m ? `${m[1].slice(2)}.${m[2]}.${m[3]}` : String(d||'');
  }
  function dlBadge(dl){
    if(dl.state==='CLOSED') return {txt:'마감됨',cls:'no',icon:'✕'};
    if(dl.state==='UNKNOWN') return {txt:'기간 확인',cls:'no',icon:'?'};
    if(dl.state==='UPCOMING') return {txt: dl.dday!=null?`접수 D-${dl.dday}`:'접수 예정',cls:'up',icon:'◷'};
    if(dl.state==='CLOSING_SOON') return {txt: dl.dday===0 ? '오늘 마감' : `마감 D-${dl.dday}`, cls:'soon', icon:'⏰'};
    if(dl.dday==null) return {txt:'접수중', cls:'open', icon:'●'};
    return {txt:`D-${dl.dday}`,cls:'open',icon:'●'};
  }

  function setFilter(f){ filter = typeof f==='string' && f ? f : 'all'; listLimit=APP_CONFIG.LIST_LIMIT; render(); }
  function setSort(s){ sortBy = ['deadline','fit','amount'].includes(s) ? s : 'fit'; render(); }
  function toggleCheck(){ showCheck=!showCheck; listLimit=APP_CONFIG.LIST_LIMIT; render(); }
  /* ---- 신청 도움받기 창 ---- */
  function openHelp(id){
    const m=matched.find(x=>x.program.sourceProgramId===String(id)); if(!m) return;
    track('help_open');
    helpCtx = {id:String(id), types:['plan']};
    lastFocus = document.activeElement;
    renderHelp();
    document.getElementById('helpModal').classList.remove('hidden'); navModalOpen();
    const first=document.querySelector('#helpModal .hp-type'); if(first) first.focus();
  }
  function renderHelp(){
    const m=helpCtx && matched.find(x=>x.program.sourceProgramId===helpCtx.id); if(!m) return;
    const p=m.program, dl=dlBadge(m.dl), t=helpCtx.types;
    document.getElementById('helpBody').innerHTML=`
      <div class="hp-prog">
        <span class="hp-k">신청할 사업</span>
        <b class="hp-name">${esc(p.programName)}</b>
        <span class="hp-meta">${esc(p.agency||'')}<span class="rc-dl ${dl.cls}">${dl.icon} ${esc(dl.txt)}</span></span>
      </div>
      <div class="hp-step"><span class="hp-num">1</span>어떤 도움이 필요하세요? <small>여러 개 고를 수 있어요</small></div>
      <div class="hp-types">${HELP_TYPES.map(x=>{ const on=t.includes(x.id); return `
        <button type="button" class="hp-type ${on?'on':''}" aria-pressed="${on}" onclick="App.toggleHelpType('${x.id}')">
          <span class="hp-chk" aria-hidden="true">${on?ICON.check:''}</span>
          <span><b>${esc(x.label)}</b><small>${esc(x.sub)}</small></span></button>`; }).join('')}</div>
      <div class="hp-step"><span class="hp-num">2</span>편한 방법으로 요청하세요</div>
      <div class="hp-ch">
        <a class="hp-c kakao" href="${HELP_CONTACT.kakao}" target="_blank" rel="noopener noreferrer" onclick="App.copyHelp('kakao')">
          <span class="hp-ci" aria-hidden="true">${ICON.kakao}</span><span><b>카카오톡 상담</b><small>요청 내용이 복사돼요 · 채팅창에 붙여넣기</small></span></a>
        <a class="hp-c" href="${contactHref('tel')}">
          <span class="hp-ci" aria-hidden="true">${ICON.phone}</span><span><b>전화 상담</b><small>${HELP_CONTACT.tel}</small></span></a>
        <a class="hp-c" href="${esc(helpMailto(p, company, t))}">
          <span class="hp-ci" aria-hidden="true">${ICON.mail}</span><span><b>메일로 요청</b><small>내용이 자동으로 채워져요</small></span></a>
        <button type="button" class="hp-c" onclick="App.copyHelp()">
          <span class="hp-ci" aria-hidden="true">${ICON.copy}</span><span><b>요청 내용 복사</b><small>카톡·문자에 붙여넣기</small></span></button>
      </div>
      <details class="hp-preview"><summary>보낼 내용 미리보기</summary><pre>${esc(helpText(p, company, t))}</pre></details>
      <p class="hp-trust">${ICON.shield} 그로스벤처스㈜ · 중기부 인증 중소기업상담회사(${HELP_CONTACT.cert}) · 입력 정보는 서버로 전송되지 않아요</p>`;
  }
  function toggleHelpType(id){
    if(!helpCtx || !HELP_TYPES.some(x=>x.id===id)) return;
    const t=helpCtx.types; helpCtx.types = t.includes(id) ? t.filter(x=>x!==id) : [...t, id];
    renderHelp();
    const btn=[...document.querySelectorAll('#helpModal .hp-type')].find(b=>b.getAttribute('onclick').includes(`'${id}'`)); if(btn) btn.focus();
  }
  async function copyHelp(via){
    const m=helpCtx && matched.find(x=>x.program.sourceProgramId===helpCtx.id); if(!m) return;
    const ok=await copyText(helpText(m.program, company, helpCtx.types)); if(ok) track('help_copy');
    toast(ok ? (via==='kakao' ? '요청 내용을 복사했어요. 열린 카카오톡 채팅창에 붙여넣어 보내세요.' : '요청 내용을 복사했어요. 카톡·문자·메일에 붙여넣어 보내세요.')
             : '복사가 안 되는 환경이에요. 아래 미리보기 내용을 직접 선택해 복사해 주세요.');
    if(!ok){ const d=document.querySelector('#helpModal .hp-preview'); if(d) d.open=true; }
  }
  async function copyText(text){
    try{ await navigator.clipboard.writeText(text); return true; }catch{
      try{ const ta=document.createElement('textarea'); ta.value=text; ta.setAttribute('readonly',''); ta.style.position='fixed'; ta.style.opacity='0';
        document.body.appendChild(ta); ta.select(); const ok=document.execCommand('copy'); ta.remove(); return ok; }catch{ return false; }
    }
  }
  function closeHelp(){
    const el=document.getElementById('helpModal'); if(!el || el.classList.contains('hidden')) return;
    el.classList.add('hidden'); helpCtx=null; navModalClosed();
    if(lastFocus && lastFocus.focus) lastFocus.focus();
  }
  function watchList(){ const w=readJSON(WATCH_KEY); return Array.isArray(w) ? w.filter(id=>UPCOMING.some(u=>u.id===id)) : []; }
  function toggleWatch(id){
    if(!UPCOMING.some(u=>u.id===id)) return;
    const w=watchList(), on=w.includes(id), next=on ? w.filter(x=>x!==id) : [...w, id];
    try{ localStorage.setItem(WATCH_KEY, JSON.stringify(next)); }catch{ toast('이 브라우저에서는 알림 등록을 저장할 수 없어요.'); return; }
    toast(on ? '알림 등록을 해제했어요.' : '등록했어요. 다시 방문해 매칭하면 공고가 올라왔을 때 맨 위에 알려드려요.');
    render();
  }
  function setQuery(q){ const prev=query; query = String(q||'').slice(0,40); if(!prev && query.length>=2) track('search'); listLimit=APP_CONFIG.LIST_LIMIT; render(); }
  function toggleFunded(){ fundedOnly=!fundedOnly; listLimit=APP_CONFIG.LIST_LIMIT; syncFundedBtn(); render(); }
  function syncFundedBtn(){ const btn=document.getElementById('fundedToggle'); if(btn){ btn.classList.toggle('on', fundedOnly); btn.setAttribute('aria-pressed', String(fundedOnly)); } }

  /* ================= 상세 모달 ================= */
  function openDetail(id){
    const m=matched.find(x=>x.program.sourceProgramId===String(id)); if(!m) return;
    track('detail_open');
    const p=m.program, url=safeUrl(p.originalUrl);
    const conds=m.elig.conds.filter(c=>c.result!=='na').map(c=>{
      const ic={pass:'충족',fail:'미충족',unknown:'확인필요'}[c.result];
      const cc={pass:'ok',fail:'no',unknown:'check'}[c.result];
      return `<div class="cond-row"><span class="cbadge ${cc}">${ic}</span>
        <div><b>${esc(c.label)}</b>${c.evidence?`<span class="cond-ev">${esc(c.evidence)}</span>`:''}</div></div>`;
    }).join('') || '<p class="muted">판정할 자격 항목이 공고에 없습니다.</p>';
    const pref=(p.preferenceConditions||[]).map(x=>`<span class="pref">우대 ${esc(x)}</span>`).join('');
    const EV_LABEL={businessAgeMax:'업력 상한',businessAgeMin:'업력 하한',employeeMax:'근로자 상한',employeeMin:'근로자 하한',revenueMax:'매출 상한',revenueMin:'매출 하한',representativeAgeMax:'대표자 연령 상한',representativeAgeMin:'대표자 연령 하한',targetRegions:'대상 지역',targetDistricts:'대상 시·군·구',preStartupAllowed:'예비창업자 신청',targetIndustries:'대상 업종',excludedIndustries:'제외 업종',specialRequirements:'필수 자격',requiresNoTaxArrears:'체납 제한',supportAmountMax:'지원금',eligibility:'신청자격'};
    const evObj = Object.assign({}, p._ruleEvidence||{}, p._docEvidence||{}, p._eligibilityEvidence||{});
    const ev = Object.entries(evObj).filter(([,v])=>typeof v==='string').slice(0,8).map(([k,v])=>`<li><b>${esc(EV_LABEL[k]||k)}</b> “${esc(v)}”</li>`).join('');
    const depth = p._aiEnriched ? 'AI 본문 분석(근거 문구 대조)' : p.eligibilityDepth==='doc' ? '공고문(PDF) 신청자격 분석' : p.eligibilityDepth==='rule' ? '공고 본문 정형 문구 분석' : p.eligibilityDepth==='listing' ? '공고 목록 정보(본문 미분석)' : ProgramProvider.lastMode==='live' ? '공고 정보' : 'DEMO 예시 데이터';
    const period = (p.applicationStart||p.applicationEnd) ? `${p.applicationStart||'—'} ~ ${p.applicationEnd||'—'}` : periodText(p, m.dl);
    document.getElementById('modalBody').innerHTML=`
      <span class="rc-state ${ST_CLS[m.state]}" style="align-self:flex-start">${esc(stLabel(m.state))}</span>
      <h2 id="modalTitle" style="margin:8px 0 4px">${esc(p.programName)}</h2>
      <div class="m-info">
        <div><span>소관기관</span><b>${esc(p.agency||'—')}</b></div>
        <div><span>수행기관</span><b>${esc(p.executingAgency||'—')}</b></div>
        <div><span>지원분야</span><b>${esc(p.category||'—')}${p.subCategory?` / ${esc(p.subCategory)}`:''}</b></div>
        <div><span>${amountLabel(p)}</span><b>${esc(p.supportAmountText||fmtKRW(p.supportAmountMax))}</b></div>
        <div><span>신청기간</span><b>${esc(period)} (${esc(dlBadge(m.dl).txt)})</b></div>
        <div><span>문의</span><b>${esc(p.contact||'—')}</b></div>
      </div>
      <div class="m-sec"><h4>사업 개요</h4><p>${esc(p.supportDescription||'—')}</p></div>
      <div class="m-sec"><h4>자격조건 판정 <span class="muted">(적합도 ${m.fit} · 확인도 ${m.conf} · 근거: ${esc(depth)})</span></h4>${conds}</div>
      ${m.fitParts._certHit?`<div class="m-sec"><h4>보유 인증 관련</h4><p>공고에 귀사 보유 인증(${esc(m.fitParts._certHit.join('·'))})이 언급됩니다. 적합도에 반영했습니다.</p></div>`:''}
      ${ev?`<div class="m-sec"><h4>판정에 쓴 공고 문구</h4><ul class="ev-list">${ev}</ul></div>`:''}
      ${pref?`<div class="m-sec"><h4>우대사항</h4><div class="prefs">${pref}</div></div>`:''}
      ${m.state!=='대상 아님'?`<div class="m-sec m-prep"><h4>📝 신청 준비 체크리스트 <span class="muted">(일반적으로 필요한 것 — 실제 목록은 공고문 확인)</span></h4>
        <ul class="prep-list">${prepChecklist(p,m,company).map(x=>`<li>${esc(x)}</li>`).join('')}</ul>
        <button type="button" class="rc-help m-help" data-id="${esc(p.sourceProgramId)}" onclick="App.closeModal();App.openHelp(this.dataset.id)">
          <span class="rh-ic" aria-hidden="true">${ICON.chat}</span>
          <span class="rh-t"><b>이 사업 신청 도움받기</b><small>사업계획서·자격·서류를 전문가와 함께 준비해요</small></span>
          <span class="rh-go" aria-hidden="true">${ICON.arrow}</span></button></div>`:''}
    `;
    const link=document.getElementById('modalOpenLink');
    if(url){ link.href=url; link.classList.remove('hidden'); } else { link.removeAttribute('href'); link.classList.add('hidden'); }
    lastFocus = document.activeElement;
    document.getElementById('detailModal').classList.remove('hidden'); navModalOpen();
    const close=document.querySelector('#detailModal .modal-close'); if(close) close.focus();
  }
  function closeModal(){
    const md=document.getElementById('detailModal');
    if(!md || md.classList.contains('hidden')) return;
    md.classList.add('hidden'); navModalClosed();
    if(lastFocus && lastFocus.focus) lastFocus.focus();
  }

  /* ================= Progressive Profiling ================= */
  function openProgressive(){
    track('more_info');
    const needed=collectNeeded();
    if(!needed.length){ toast('추가로 확인할 항목이 없습니다.'); return; }
    ppTmp = {};
    document.getElementById('ppBody').innerHTML = needed.map(ppField).join('');
    document.getElementById('ppModal').classList.remove('hidden'); navModalOpen();
  }
  function closeProgressive(){ const el=document.getElementById('ppModal'); if(!el || el.classList.contains('hidden')) return; el.classList.add('hidden'); navModalClosed(); }
  // 선택 정보별로 판정이 '확인 필요'에 머문 사업 수(추천 확정 전인 사업만). total은 중복 제거
  function neededKeys(c){
    const k=[];
    if(/매출/.test(c.label) && !company.revenueRange) k.push('revenue');
    if(/상시/.test(c.label) && !company.employeeCount) k.push('employee');
    if(/대표자|중장년|청년/.test(c.label) && !company.representativeAge) k.push('repAge');
    if(SPECIAL_TARGETS.some(t=>c.label===`${t.label} 대상`) && !Array.isArray(company.specialStatus)) k.push('special');
    if(/수출/.test(c.label) && company.exportHistory==null) k.push('export');
    if(/여성기업/.test(c.label) && !company.representativeGender) k.push('gender');
    return k;
  }
  function neededImpact(needed){
    const per={}; let total=0;
    matched.forEach(m=>{
      if(m.state==='대상 아님' || m.state==='추천') return;
      const ks=new Set(m.elig.conds.filter(c=>c.result==='unknown').flatMap(neededKeys).filter(k=>needed.includes(k)));
      if(!ks.size) return;
      total++; ks.forEach(k=>{ per[k]=(per[k]||0)+1; });
    });
    return {per, total};
  }
  function collectNeeded(){
    const set=new Set();
    matched.forEach(m=>{
      if(m.state==='대상 아님') return;
      m.elig.conds.filter(c=>c.result==='unknown').forEach(c=> neededKeys(c).forEach(k=>set.add(k)));
    });
    return [...set];
  }
  function ppField(n){
    const F={
      revenue:{q:'연 매출 규모',opts:Object.keys(REVENUE_BANDS),key:'revenueRange'},
      employee:{q:'상시 근로자 수',opts:Object.keys(EMPLOYEE_BANDS),key:'employeeCount'},
      repAge:{q:'대표자 연령대',opts:Object.keys(AGE_BANDS),key:'representativeAge'},
      export:{q:'수출 실적',opts:['있음','없음'],key:'exportHistory'},
      gender:{q:'대표자 성별',opts:['여성','남성'],key:'representativeGender'},
      special:{q:'해당되는 항목',opts:[...SPECIAL_TARGETS.map(t=>t.label),'해당 없음'],key:'_special'}
    }[n];
    return `<div class="field"><label class="q">${F.q}</label><div class="opt-grid c3">
      ${F.opts.map(o=>`<button type="button" class="opt"
        onclick="this.parentNode.querySelectorAll('.opt').forEach(b=>b.classList.remove('sel'));this.classList.add('sel');App._ppset('${F.key}','${o}')">${o}</button>`).join('')}
    </div></div>`;
  }
  function applyProgressive(){
    const next = { ...company, ...ppTmp };
    if(ppTmp.exportHistory!=null) next.exportHistory = ppTmp.exportHistory==='있음';
    if(ppTmp._special){ const t=SPECIAL_TARGETS.find(x=>x.label===ppTmp._special); next.specialStatus = t ? [t.k] : []; }
    company = Object.assign(sanitizeCompany(next), {supportNeeds:company.supportNeeds});   // 인증·성별도 sanitizeCompany가 유지
    matched=runMatching(programs,company);
    dash=buildDashboard(matched, company);
    progressiveDone=true;
    closeProgressive();
    saveProfile();
    renderDashboard(); renderPpBanner(); render(); afterRenderMeta();
    toast('추가 정보로 매칭을 다시 계산했습니다.');
  }

  /* ================= 무가입 재매칭 (이 브라우저에만 저장) ================= */
  function readJSON(key){ try{ return JSON.parse(localStorage.getItem(key)||'null'); }catch{ return null; } }
  function saveProfile(){
    try{
      localStorage.setItem(PROFILE_KEY, JSON.stringify({ persona, company, ts:Date.now() }));
      localStorage.setItem(LASTSEEN_KEY, JSON.stringify({ts:Date.now(), programIds: matched.filter(m=>m.state!=='대상 아님').map(m=>m.program.sourceProgramId).slice(0,2000)}));
    }catch{ /* 저장소 사용 불가 */ }
  }
  function loadProfile(){
    const prof=readJSON(PROFILE_KEY);
    if(!prof || typeof prof!=='object') return null;
    const c=sanitizeCompany(prof.company);
    const p = PERSONA_CFG[prof.persona] && PERSONA_CFG[prof.persona].companyType===c.companyType ? prof.persona : personaOf(c.companyType);
    if(!p) return null;
    return {persona:p, company:c, ts:+prof.ts||Date.now()};
  }
  function checkAutoUpdate(){
    const prof=loadProfile(); if(!prof) return;
    const host=document.getElementById('view-landing'); if(!host || document.getElementById('updateBanner')) return;
    const days=Math.max(0, Math.floor((Date.now()-prof.ts)/MS_DAY));
    const agoTxt = days===0?'오늘':days===1?'어제':`${days}일 전`;
    const bn=document.createElement('div');
    bn.id='updateBanner'; bn.className='update-banner';
    bn.innerHTML=`<div class="ub-in">
      <div class="ub-txt">
        <b>🔄 저장한 조건으로 최신 공고를 다시 매칭할 수 있어요</b>
        <span>${agoTxt} 저장 · ${esc([prof.company.region, prof.company.companyType, prof.company.industry].filter(Boolean).join(' · '))} — 지난번 이후 새로 맞는 공고에 NEW 표시. 조건은 이 브라우저에만 저장돼 있습니다.</span>
      </div>
      <div class="ub-btns">
        <button type="button" class="btn btn-primary btn-sm" onclick="App.runAutoUpdate()">다시 매칭하기</button>
        <button type="button" class="btn btn-ghost btn-sm" onclick="App.forgetProfile()">저장 정보 삭제</button>
        <button type="button" class="btn btn-ghost btn-sm" aria-label="배너 닫기" onclick="App.dismissUpdate()">닫기</button>
      </div></div>`;
    host.parentNode.insertBefore(bn, host);
  }
  async function runAutoUpdate(){
    const prof=loadProfile(); if(!prof) return;
    persona=prof.persona; company=prof.company; setPersonaBadge();
    const last=readJSON(LASTSEEN_KEY);
    const prevIds=new Set(last && Array.isArray(last.programIds) ? last.programIds.map(String) : []);
    dismissUpdate();
    await analyze();
    if(!prevIds.size) return;
    const newOnes=matched.filter(m=>m.state!=='대상 아님' && !prevIds.has(m.program.sourceProgramId));
    if(!newOnes.length) return;
    toast(`지난 방문 이후 새로 검토 가능해진 사업 ${newOnes.length}건이 있습니다.`);
    const ids=new Set(newOnes.map(m=>m.program.sourceProgramId));
    document.querySelectorAll('#cards .rcard').forEach(card=>{
      if(ids.has(card.dataset.id) && !card.querySelector('.newbadge')){
        const b=document.createElement('span'); b.className='newbadge'; b.textContent='NEW'; card.querySelector('h3').appendChild(b);
      }
    });
  }
  function dismissUpdate(){ const b=document.getElementById('updateBanner'); if(b) b.remove(); }
  function forgetProfile(){
    try{ [PROFILE_KEY, LASTSEEN_KEY, DRAFT_KEY, WATCH_KEY].forEach(k=>localStorage.removeItem(k)); }catch{ /* 저장소 사용 불가 */ }
    dismissUpdate(); const d=document.getElementById('draftBanner'); if(d) d.remove();
    toast('이 브라우저에 저장된 조건을 삭제했습니다.');
  }

  /* ================= 임시저장 ================= */
  function saveDraft(silent){
    try{ localStorage.setItem(DRAFT_KEY, JSON.stringify({persona,company,step,ts:Date.now()}));
      if(!silent) toast('입력 내용을 임시 저장했습니다.');
    }catch{ if(!silent) toast('임시 저장을 사용할 수 없는 환경입니다.'); }
  }
  function clearDraft(){ try{ localStorage.removeItem(DRAFT_KEY); }catch{ /* 저장소 사용 불가 */ } const b=document.getElementById('draftBanner'); if(b) b.remove(); }
  function loadDraft(){
    const d=readJSON(DRAFT_KEY); if(!d || typeof d!=='object') return null;
    const c=sanitizeCompany(d.company);
    const p = Object.prototype.hasOwnProperty.call(PERSONA_CFG, d.persona) ? d.persona : personaOf(c.companyType);
    if(!p) return null;
    c.companyType = PERSONA_CFG[p].companyType;
    const s = Math.max(0, Math.min(parseInt(d.step,10)||0, PERSONA_CFG[p].steps.length-1));
    return {persona:p, company:c, step:s};
  }
  function checkDraft(){
    if(document.getElementById('draftBanner') || !loadDraft()) return;
    const host=document.getElementById('view-landing'); if(!host) return;
    const bn=document.createElement('div');
    bn.id='draftBanner'; bn.className='draft-banner';
    bn.innerHTML=`<div class="db-in"><span>📝 작성 중이던 입력이 있습니다 — 이어서 진행할까요?</span>
      <span class="db-btns"><button type="button" class="btn btn-primary db-sm" onclick="App.resumeDraft()">이어하기</button>
      <button type="button" class="btn btn-ghost db-sm" onclick="App.dismissDraft()">새로 시작</button></span></div>`;
    host.parentNode.insertBefore(bn, host);
  }
  function resumeDraft(){
    const d=loadDraft(); if(!d) return clearDraft();
    persona=d.persona; company=d.company; step=d.step; setPersonaBadge();
    clearDraft(); renderStep(); show('form');
  }
  function dismissDraft(){ clearDraft(); }

  /* ================= PDF ================= */
  /* ---------- 결과 링크 — 조건(유형·지역·업종·설립연도·사업자 형태·필요한 지원)을 주소에 담아 같은 매칭을 다시 연다.
     서버에는 아무것도 저장하지 않는다. 주소의 값은 허용 목록으로만 받는다(sanitizeCompany) ---------- */
  function shareUrl(){
    const q=new URLSearchParams(), c=company;
    if(persona) q.set('t', persona);
    [['r',c.region],['d',c.district],['i',c.industry],['y',c.establishedYear],['m',c.establishedMonth],['b',c.bizRegType]].forEach(([k,v])=>{ if(v!=null && v!=='') q.set(k, String(v)); });
    if((c.supportNeeds||[]).length) q.set('n', c.supportNeeds.join(','));
    return `${location.origin}${location.pathname}?${q}`;
  }
  function linkFromUrl(){
    const q=new URLSearchParams(location.search), t=q.get('t');
    if(!t || !Object.prototype.hasOwnProperty.call(PERSONA_CFG, t)) return null;   // '__proto__' 같은 키 차단
    return {persona:t, company:sanitizeCompany({companyType:PERSONA_CFG[t].companyType, region:q.get('r'), district:q.get('d'), industry:q.get('i'),
      establishedYear:q.get('y'), establishedMonth:q.get('m'), bizRegType:q.get('b'), supportNeeds:(q.get('n')||'').split(',')})};
  }
  // 링크로 열면: 필수 조건이 다 있으면 바로 결과, 빠졌으면 그 단계부터 입력. 주소의 조건은 지워 새로고침해도 다시 돌지 않게
  function openFromLink(){
    const l=linkFromUrl(); if(!l) return false;
    try{ history.replaceState({v:'landing', s:0}, '', location.pathname); }catch{ /* 기록 사용 불가 */ }
    persona=l.persona; company=l.company; setPersonaBadge();
    const bad=activeSteps().findIndex(k=>{ const d=STEP_DEFS[k]; return !d.optional && !d.valid(); });
    if(bad<0){ step=lastStepIdx(); analyze('results_link'); } else { step=bad; renderStep(); show('form'); }
    return true;
  }
  async function copyLink(){
    const ok=await copyText(shareUrl()); if(ok) track('link_copy');
    toast(ok ? '결과 링크를 복사했어요. 열면 같은 조건으로 바로 매칭돼요(지역·업종·설립연도가 주소에 담겨요).' : '복사가 안 되는 환경이에요.');
  }
  // 앱 안 브라우저(IN_APP)는 인쇄를 지원하지 않는다 → 결과 요약을 복사해 대화방에 보관
  function resultSummary(){
    const top=primaryOf(listed()).sort((a,b)=>(a.state===b.state?0:a.state==='추천'?-1:1) || (b.fit-a.fit)).slice(0,10);
    const dl=m=>m.dl.dday==null ? '상시·예산 소진 시' : m.dl.state==='UPCOMING' ? `접수 예정 D-${m.dl.dday}` : m.dl.dday===0 ? '오늘 마감' : `마감 D-${m.dl.dday}`;
    return [`[BECONIC 지원사업 매칭 결과] ${fmtStamp(new Date())}`,
      [company.region, company.district, company.companyType, company.industry].filter(Boolean).join(' · '),
      `추천 ${dash.recommend}건 · 확인 후 신청 ${dash.conditional}건`, '',
      ...top.map((m,i)=>`${i+1}. [${m.state==='추천'?'추천':'확인 후 신청'}] ${m.program.programName} (${dl(m)})${safeUrl(m.program.originalUrl)?`\n   ${safeUrl(m.program.originalUrl)}`:''}`),
      '', `같은 조건으로 다시 보기: ${shareUrl()}`].join('\n');
  }
  async function printReport(){
    if(IN_APP){
      if(!dash) return;
      const ok=await copyText(resultSummary()); if(ok) track('result_copy');
      toast(ok ? '앱 안 브라우저에서는 PDF 저장이 안 돼요. 결과 요약을 복사했으니 나와의 채팅에 붙여넣어 보관하세요.' : '이 화면에서는 저장·복사가 안 돼요. 오른쪽 위 메뉴의 \'다른 브라우저로 열기\'를 이용해 주세요.');
      return;
    }
    track('pdf');
    printMode=true; render();
    setTimeout(()=>{ window.print(); }, 50);   // afterprint에서 화면 목록 복원
  }

  function reset(){
    company=blankCompany(); persona=null; setPersonaBadge();
    step=0; matched=[]; dash=null; progressiveDone=false;
    show('landing'); checkAutoUpdate(); checkDraft();
  }

  function toast(msg){
    let t=document.getElementById('toast');
    if(!t){ t=document.createElement('div'); t.id='toast'; t.className='toast'; t.setAttribute('role','status'); document.body.appendChild(t); }
    t.textContent=msg; t.classList.add('show');
    clearTimeout(toastTimer); toastTimer=setTimeout(()=>t.classList.remove('show'),2400);
  }
})();
