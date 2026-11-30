// 회사·연락처 정보 — 한 곳에서만 관리한다(화면·PDF·푸터 공용). 게시 전 현행 정보 재확인 필요.
export const CONTACT = Object.freeze({
  company: '그로스벤처스 주식회사',
  address: '서울시 구로구 디지털로27길 24, 209호',
  tel: '02-6124-5960',
  telHref: '0261245960',
  email: 'start@gven.kr',
  site: 'https://www.beconic.kr',
  registration: '중소기업상담회사 등록 제2025-684호'
});
export const PRODUCT = Object.freeze({ code: 'L4', name: '대표님 필수의무 체크', url: 'https://beconic-diagnosis-owner-compliance.netlify.app/' });
/** 진단 범위·운영 기준값 — 화면·PDF·모델이 모두 여기서 가져온다(하드코딩 금지). */
export const SCOPE = Object.freeze({
  maxEmployees: 300, // 상시근로자 상한(포함). 초과는 범위 밖 안내 — engine.EMPLOYEE_BANDS의 '300'·'over300'과 일치
  estMinutes: 10, // 예상 소요시간(실측 전 예상값)
  staleDays: 90, // 법령 기준일 최신성 경고 기준
  draftDays: 30, // 임시저장 자동 삭제
  basicPriorities: ['P0', 'P1'] // 기본진단에서 묻는 법정의무 우선순위(나머지 법정 P2·P3와 경영 권장은 심화 점검)
});
