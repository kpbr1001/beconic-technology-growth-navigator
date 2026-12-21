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
/** PDF 샘플(가상 회사로 만든 실제 보고서) — `npm run sample:pdf`로 다시 만든다. */
export const SAMPLE_PDF = '/assets/sample-report.pdf';
export const PRODUCT = Object.freeze({ code: 'L4', name: '대표님 필수의무 체크', url: 'https://beconic-diagnosis-owner-compliance.netlify.app/' });
/** 진단 범위·운영 기준값 — 화면·PDF·모델이 모두 여기서 가져온다(하드코딩 금지). */
export const SCOPE = Object.freeze({
  maxEmployees: 300, // 상시근로자 상한(포함). 초과는 범위 밖 안내 — engine.EMPLOYEE_BANDS의 '300'·'over300'과 일치
  estMinutes: 10, // 예상 소요시간(실측 전 예상값)
  staleDays: 90, // 법령 기준일 최신성 경고 기준
  draftDays: 30, // 임시저장 자동 삭제
  basicPriorities: ['P0', 'P1'] // 기본진단에서 묻는 법정의무 우선순위(나머지 법정 P2·P3와 경영 권장은 심화 점검)
});

/** 면책 안내 — 화면(결과·진단 방법)과 PDF가 같은 문장을 쓴다. {date}는 법령 기준일로 바뀐다. */
export const DISCLAIMER = Object.freeze({
  title: '면책 안내',
  short: '이 결과는 대표님이 입력한 정보를 바탕으로 한 참고용 진단이에요. 법률·세무·노무 자문이나 행정기관의 판단을 대신하지 않고, 법적 적합성이나 처분 면제를 보증하지 않아요.',
  items: [
    '이 진단은 대표님이 입력한 정보와 응답을 바탕으로 법령상 의무를 안내하는 참고 자료이며, 법률·세무·노무 자문이나 행정기관의 판단을 대신하지 않습니다.',
    '결과는 법령 기준일({date}) 현재 국가법령정보센터 원문을 기준으로 하며, 이후 법령 개정·고시·조례·행정해석에 따라 달라질 수 있습니다.',
    '입력한 정보가 사실과 다르거나 빠지면 결과가 달라지며, 입력 정보의 정확성은 이용자에게 있습니다.',
    '업종·사업장별 세부 요건(시설 기준·지방 조례·개별 계약 등)은 판정 범위에 포함되지 않을 수 있습니다.',
    '"했어요"로 응답한 항목도 서류 내용의 적법성까지 확인한 것은 아니며, 결과는 법적 적합성이나 과태료·처벌 등 처분의 면제를 보증하지 않습니다.',
    '이 결과를 근거로 한 의사결정과 그 결과에 대한 책임은 이용자에게 있으며, 그로스벤처스 주식회사는 관련 법령이 허용하는 범위에서 책임을 지지 않습니다. 중요한 결정 전에는 관할 기관이나 해당 분야 전문가에게 확인하세요.'
  ]
});
export const disclaimerItems = (date) => DISCLAIMER.items.map((t) => t.replace('{date}', date || '-'));
