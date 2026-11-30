# LEGAL_RULEBOOK — 규칙·근거 대조표

> 자동 생성(scripts/rulebook.mjs). 규칙 v0.3.0 · 법령 기준일 2026-11-30 · 원문 스냅샷 2026-11-30

- **verified** = 개발팀이 국가법령정보센터 현행 원문과 조문을 대조함. **approved** = 전문가(또는 지정 검토자) 승인. 현재 approved 0건 — 전문가 검토는 대표 결정으로 범위 제외(2026-11-30).
- **대표 검토** = 대표가 규칙을 읽고 확인한 날짜(`npm run review:export` → 시트 기입 → `npm run review:import`). 현재 56/70건.
- 판정 조건(DSL)은 `field op value` 형태이며, 입력이 없거나 "모름"이면 UNKNOWN → "적용 확인 필요"로 처리합니다.

## 1. 법령 스냅샷

| ID | 법령 | 시행일 | 공포 | 원문 확인일 |
|---|---|---|---|---|
| LSA | 근로기준법 | 2026-10-08 | 법률 제21533호, 2026. 4. 7., 일부개정 | 2026-12-01 |
| LSA-D | 근로기준법 시행령 | 2025-10-23 | 대통령령 제35436호, 2025. 4. 8., 일부개정 | 2026-11-30 |
| MWA | 최저임금법 | 2020-05-26 | 법률 제17326호, 2020. 5. 26., 타법개정 | 2026-12-01 |
| RBA | 근로자퇴직급여 보장법 | 2026-09-18 | 법률 제21475호, 2026. 3. 17., 일부개정 | 2026-11-30 |
| EEA | 남녀고용평등과 일ㆍ가정 양립 지원에 관한 법률 | 2026-11-27 | 법률 제21700호, 2026. 5. 26., 일부개정 | 2026-11-30 |
| EEA-D | 남녀고용평등과 일ㆍ가정 양립 지원에 관한 법률 시행령 | 2026-11-27 | 대통령령 제36816호, 2026. 11. 10., 일부개정 | 2026-11-30 |
| DEA | 장애인고용촉진 및 직업재활법 | 2026-05-12 | 법률 제21138호, 2025. 11. 11., 일부개정 | 2026-11-30 |
| DEA-D | 장애인고용촉진 및 직업재활법 시행령 | 2026-05-12 | 대통령령 제36286호, 2026. 4. 28., 일부개정 | 2026-11-30 |
| WPA | 근로자참여 및 협력증진에 관한 법률 | 2022-12-11 | 법률 제18927호, 2022. 6. 10., 일부개정 | 2026-11-30 |
| PIA | 고용보험 및 산업재해보상보험의 보험료징수 등에 관한 법률 | 2026-10-08 | 법률 제21532호, 2026. 4. 7., 일부개정 | 2026-11-30 |
| NPA | 국민연금법 | 2026-10-20 | 법률 제22096호, 2026. 10. 20., 일부개정 | 2026-11-30 |
| NHA | 국민건강보험법 | 2026-11-27 | 법률 제21687호, 2026. 5. 26., 일부개정 | 2026-11-30 |
| OSH | 산업안전보건법 | 2026-10-27 | 법률 제22122호, 2026. 10. 27., 일부개정 | 2026-11-30 |
| SAPA | 중대재해 처벌 등에 관한 법률 | 2022-01-27 | 법률 제17907호, 2021. 1. 26., 제정 | 2026-11-30 |
| VAT | 부가가치세법 | 2026-01-02 | 법률 제21065호, 2025. 10. 1., 타법개정 | 2026-11-30 |
| ITA | 소득세법 | 2026-07-01 | 법률 제21221호, 2025. 12. 23., 일부개정 | 2026-11-30 |
| CTA | 법인세법 | 2026-07-01 | 법률 제21217호, 2025. 12. 23., 일부개정 | 2026-11-30 |
| NTA | 국세기본법 | 2026-10-02 | 법률 제21987호, 2026. 9. 29., 일부개정 | 2026-11-30 |
| COM | 상법 | 2026-09-10 | 법률 제21044호, 2025. 9. 9., 일부개정 | 2026-11-30 |
| PIPA | 개인정보 보호법 | 2026-09-11 | 법률 제21445호, 2026. 3. 10., 일부개정 | 2026-11-30 |
| ECA | 전자상거래 등에서의 소비자보호에 관한 법률 | 2026-07-21 | 법률 제21312호, 2026. 1. 20., 일부개정 | 2026-11-30 |
| FSA | 식품위생법 | 2026-10-08 | 법률 제21525호, 2026. 4. 7., 타법개정 | 2026-11-30 |
| FSA-D | 식품위생법 시행령 | 2026-08-18 | 대통령령 제36593호, 2026. 8. 18., 일부개정 | 2026-11-30 |
| FSA-R | 식품위생법 시행규칙 | 2026-09-01 | 총리령 제2150호, 2026. 9. 1., 일부개정 | 2026-11-30 |
| HAG | 학원의 설립ㆍ운영 및 과외교습에 관한 법률 | 2026-10-01 | 법률 제21501호, 2026. 3. 31., 일부개정 | 2026-11-30 |
| PHA | 공중위생관리법 | 2026-11-12 | 법률 제21098호, 2025. 11. 11., 일부개정 | 2026-11-30 |
| TPA | 관광진흥법 | 2026-10-29 | 법률 제21584호, 2026. 4. 28., 일부개정 | 2026-11-30 |
| CIA | 건설산업기본법 | 2025-11-27 | 법률 제21034호, 2025. 8. 26., 일부개정 | 2026-11-30 |
| CIA-D | 건설산업기본법 시행령 | 2026-06-23 | 대통령령 제36437호, 2026. 6. 23., 일부개정 | 2026-11-30 |
| TRA | 화물자동차 운수사업법 | 2026-07-01 | 법률 제21711호, 2026. 5. 29., 일부개정 | 2026-11-30 |
| LFA | 물류시설의 개발 및 운영에 관한 법률 | 2026-01-02 | 법률 제21065호, 2025. 10. 1., 타법개정 | 2026-11-30 |
| CSP | 아동ㆍ청소년의 성보호에 관한 법률 | 2026-10-02 | 법률 제22027호, 2026. 9. 29., 일부개정 | 2026-11-30 |
| HFA | 건강기능식품에 관한 법률 | 2026-10-08 | 법률 제21525호, 2026. 4. 7., 타법개정 | 2026-12-01 |
| MDA | 의료기기법 | 2026-10-20 | 법률 제22105호, 2026. 10. 20., 일부개정 | 2026-12-01 |
| COS | 화장품법 | 2026-11-27 | 법률 제21709호, 2026. 5. 26., 일부개정 | 2026-12-01 |
| TOB | 담배사업법 | 2026-04-24 | 법률 제21216호, 2025. 12. 23., 일부개정 | 2026-12-01 |
| IIA | 산업집적활성화 및 공장설립에 관한 법률 | 2026-09-18 | 법률 제21467호, 2026. 3. 17., 타법개정 | 2026-12-01 |
| IIA-D | 산업집적활성화 및 공장설립에 관한 법률 시행령 | 2026-09-18 | 대통령령 제36587호, 2026. 8. 18., 타법개정 | 2026-12-01 |

## 2. 규칙 요약

법정 70개 · 권장 5개

### 사업자등록 (1)

| ID | 의무 | 성격 | 우선 | 적용 조건 | 확인 필요 조건 | 예외 | 근거(원문 해시 앞 8자리) | 법정 기한 | 상태 |
|---|---|---|---|---|---|---|---|---|---|
| REG-001 | 사업자등록 신청 | 공통 법정의무 | 긴급 | stage in [pre,operating,closing] | — | — | 부가가치세법 제8조 ① `68e4791a`<br>소득세법 제168조 ①·③ `94045150` | 사업 개시일부터 20일 이내(개시 전에도 신청 가능) | verified · 원문대조 2026-11-30 · 승인 미수행 |

### 법인·지배구조 (2)

| ID | 의무 | 성격 | 우선 | 적용 조건 | 확인 필요 조건 | 예외 | 근거(원문 해시 앞 8자리) | 법정 기한 | 상태 |
|---|---|---|---|---|---|---|---|---|---|
| CORP-001 | 정관·주주총회 의사록·주주명부 비치 | 조건부 법정의무 | 보완 | (stage in [operating,closing] AND entity eq stock) | — | — | 상법 제396조 ① `d8cc891f` | — | verified · 원문대조 2026-11-30 · 승인 미수행 |
| CORP-002 | 등기사항 변경 시 변경등기 | 조건부 법정의무 | 우선 | (entity eq stock AND registryChange eq yes) | — | — | 상법 제317조 ④ `8bad911d`<br>상법 제183조 `a2fc090c` | 변경 사유가 생긴 날부터 본점 소재지 2주 이내 | verified · 원문대조 2026-11-30 · 승인 미수행 |

### 업종 인허가 (18)

| ID | 의무 | 성격 | 우선 | 적용 조건 | 확인 필요 조건 | 예외 | 근거(원문 해시 앞 8자리) | 법정 기한 | 상태 |
|---|---|---|---|---|---|---|---|---|---|
| FOOD-001 | 식품 영업신고 | 조건부 법정의무 | 긴급 | (industry in [food_service,food_mfg] AND foodType in [rest_light,rest_general,bakery,instant]) | (industry in [food_service,food_mfg] AND foodType in [factory,other,unknown]) — 식품제조·가공업은 등록, 일부 영업은 허가 대상이에요. 업종을 확인해야 해요(식품위생법 제37조). | — | 식품위생법 제37조 ④ `903a566a`<br>식품위생법 시행령 제25조 ① `817c6ffe` | — | verified · 원문대조 2026-11-30 · 승인 미수행 |
| EDU-001 | 학원 설립·운영 등록 | 조건부 법정의무 | 긴급 | (industry eq education AND eduType eq academy) | (industry eq education AND eduType in [other,unknown]) — 학원법상 학원·교습소·개인과외 중 무엇에 해당하는지에 따라 등록·신고가 달라요(학원법 제2조). | — | 학원의 설립ㆍ운영 및 과외교습에 관한 법률 제6조 ①④ `f2225de1`<br>학원의 설립ㆍ운영 및 과외교습에 관한 법률 제2조 1호 `d4997f58` | — | verified · 원문대조 2026-11-30 · 승인 미수행 |
| EDU-002 | 교습소 설립·운영 신고 | 조건부 법정의무 | 긴급 | (industry eq education AND eduType eq tutoring_room) | — | — | 학원의 설립ㆍ운영 및 과외교습에 관한 법률 제14조 ①⑤⑦ `f288f526` | — | verified · 원문대조 2026-11-30 · 승인 미수행 |
| EDU-003 | 개인과외교습자 신고 | 조건부 법정의무 | 긴급 | (industry eq education AND eduType eq private_tutor) | — | — | 학원의 설립ㆍ운영 및 과외교습에 관한 법률 제14조의2 ①⑤⑩ `8ec5e247` | — | verified · 원문대조 2026-12-01 · 승인 미수행 |
| SVC-001 | 공중위생영업 신고(미용·이용·세탁·숙박 등) | 조건부 법정의무 | 긴급 | ((industry eq general_service AND svcType in [beauty,barber,laundry,cleaning,bath]) OR (industry eq tourism_lodging AND lodgingType eq lodging)) | ((industry eq general_service AND svcType eq unknown) OR (industry eq tourism_lodging AND lodgingType in [tourist_hotel,minbak,other,unknown])) — 관광호텔·민박은 관광진흥법·농어촌정비법 등 다른 법의 등록·신고 대상일 수 있어 업종 확인이 필요해요(공중위생관리법 제2조). | — | 공중위생관리법 제3조 ①② `a5c0dfd4`<br>공중위생관리법 제2조 ① `0a000877` | — | verified · 원문대조 2026-11-30 · 승인 미수행 |
| SVC-003 | 이용사·미용사 면허 | 조건부 법정의무 | 긴급 | (industry eq general_service AND svcType in [beauty,barber]) | — | — | 공중위생관리법 제8조 ①② `408a38ff`<br>공중위생관리법 제6조 `6eab3c33` | — | verified · 원문대조 2026-11-30 · 승인 미수행 |
| TOUR-001 | 관광사업 등록(여행업·관광숙박업 등) | 조건부 법정의무 | 긴급 | (industry eq tourism_lodging AND lodgingType in [tourist_hotel,travel]) | (industry eq tourism_lodging AND lodgingType in [minbak,other,unknown]) — 외국인관광 도시민박업 등은 관광진흥법상 지정, 농어촌민박은 농어촌정비법상 신고 대상이라 따로 확인해야 해요. | — | 관광진흥법 제4조 ①③④ `307246a0`<br>관광진흥법 제3조 ① `326b0f0a` | — | verified · 원문대조 2026-11-30 · 승인 미수행 |
| CON-001 | 건설업 등록 | 조건부 법정의무 | 긴급 | (industry eq construction AND constructionType eq registered) | (industry eq construction AND constructionType eq unknown) — 1건 공사예정금액과 공사 종류에 따라 등록이 필요한지 달라져요(건설산업기본법 시행령 제8조). | — | 건설산업기본법 제9조 ① `4bb841e1`<br>건설산업기본법 시행령 제8조 ① `13ae5b52` | — | verified · 원문대조 2026-11-30 · 승인 미수행 |
| LOG-001 | 화물자동차 운송사업 허가 | 조건부 법정의무 | 긴급 | (industry eq logistics AND logisticsType eq truck) | (industry eq logistics AND logisticsType in [delivery,other,unknown]) — 자기 화물차로 운임을 받고 배송하면 운송사업 허가 대상일 수 있어요. 운송가맹사업 허가를 받았으면 별도 허가가 필요 없어요(화물자동차 운수사업법 제3조). | — | 화물자동차 운수사업법 제3조 ①⑨ `8477abe8` | — | verified · 원문대조 2026-12-01 · 승인 미수행 |
| LOG-002 | 화물자동차 운송주선사업 허가 | 조건부 법정의무 | 긴급 | (industry eq logistics AND logisticsType eq broker) | — | — | 화물자동차 운수사업법 제24조 ①⑥ `e5449dd2` | — | verified · 원문대조 2026-11-30 · 승인 미수행 |
| LOG-003 | 물류창고업 등록 | 조건부 법정의무 | 우선 | (industry eq logistics AND logisticsType eq warehouse_large) | — | — | 물류시설의 개발 및 운영에 관한 법률 제21조의2 ①②④ `404fb5f2` | — | verified · 원문대조 2026-11-30 · 승인 미수행 |
| RET-001 | 건강기능식품판매업 신고 | 조건부 법정의무 | 긴급 | (industry eq retail_ecom AND hfood eq yes) | (industry eq retail_ecom AND hfood eq unknown) — 건강기능식품을 판매하면 판매업 신고 대상이에요(건강기능식품법 제6조). | — | 건강기능식품에 관한 법률 제6조 ②④ `92c3bdf6`<br>건강기능식품에 관한 법률 제4조 ① `f3082938` | — | verified · 원문대조 2026-12-01 · 승인 미수행 |
| RET-002 | 의료기기 판매업 신고 | 조건부 법정의무 | 긴급 | (industry eq retail_ecom AND meddev eq yes) | (industry eq retail_ecom AND meddev eq unknown) — 의료기기를 판매하면 판매업 신고 대상이에요(의료기기법 제17조). | — | 의료기기법 제17조 ①② `bf272192` | — | verified · 원문대조 2026-12-01 · 승인 미수행 |
| RET-003 | 화장품책임판매업 등록 | 조건부 법정의무 | 긴급 | (industry eq retail_ecom AND cosme eq yes) | ((industry eq retail_ecom AND cosme eq unknown) OR (industry eq manufacturing AND mfgCosme eq yes)) — 화장품을 직접 만들어 자기 이름으로 유통하거나, 브랜드 화장품을 위탁 제조·수입해 판매하면 책임판매업 등록 대상이에요(화장품법 제2조·제3조). | — | 화장품법 제3조 ①③ `55f6e499`<br>화장품법 제2조 11호 `84a5e936` | — | verified · 원문대조 2026-12-01 · 승인 미수행 |
| RET-004 | 담배소매인 지정 | 조건부 법정의무 | 긴급 | (industry eq retail_ecom AND tobacco eq yes) | — | — | 담배사업법 제16조 ① `1b3c74df`<br>담배사업법 제12조 ②④ `1361e7fd` | — | verified · 원문대조 2026-12-01 · 승인 미수행 |
| MFG-001 | 화장품제조업 등록 | 조건부 법정의무 | 긴급 | (industry eq manufacturing AND mfgCosme eq yes) | (industry eq manufacturing AND mfgCosme eq unknown) — 화장품을 제조하면 제조업 등록 대상이에요(화장품법 제3조). | — | 화장품법 제3조 ①② `55f6e499`<br>화장품법 제2조 10호 `84a5e936` | — | verified · 원문대조 2026-12-01 · 승인 미수행 |
| MFG-002 | 의료기기 제조업 허가 | 조건부 법정의무 | 긴급 | (industry eq manufacturing AND mfgMeddev eq yes) | (industry eq manufacturing AND mfgMeddev eq unknown) — 의료기기를 제조하면 제조업 허가 대상이에요(의료기기법 제6조). | — | 의료기기법 제6조 ①②③④ `f9209590` | — | verified · 원문대조 2026-12-01 · 승인 미수행 |
| MFG-003 | 건강기능식품제조업 허가 | 조건부 법정의무 | 긴급 | (industry eq manufacturing AND mfgHfood eq yes) | (industry eq manufacturing AND mfgHfood eq unknown) — 건강기능식품을 제조하면 제조업 허가 대상이에요(건강기능식품법 제5조). | — | 건강기능식품에 관한 법률 제5조 ①③ `c04e7e31`<br>건강기능식품에 관한 법률 제4조 ① `f3082938` | — | verified · 원문대조 2026-12-01 · 승인 미수행 |

### 세무회계 (8)

| ID | 의무 | 성격 | 우선 | 적용 조건 | 확인 필요 조건 | 예외 | 근거(원문 해시 앞 8자리) | 법정 기한 | 상태 |
|---|---|---|---|---|---|---|---|---|---|
| TAX-001 | 부가가치세 신고·납부 | 조건부 법정의무 | 우선 | (stage in [operating,closing] AND taxType in [general,simple]) | — | — | 부가가치세법 제48조 ① `d9de7e9e`<br>부가가치세법 제49조 ① `3782c2f8`<br>부가가치세법 제67조 ① `629ff759` | 일반과세자: 예정·확정 신고기간 종료 후 25일 이내 / 간이과세자: 과세기간 종료 후 25일 이내 | verified · 원문대조 2026-11-30 · 승인 미수행 |
| TAX-002 | 세금계산서 발급 | 조건부 법정의무 | 우선 | (stage in [operating,closing] AND taxType eq general AND b2b eq yes) | (stage in [operating,closing] AND taxType eq simple AND b2b eq yes) — 간이과세자도 직전 연도 공급대가 규모에 따라 세금계산서 발급 의무가 생길 수 있어요(부가가치세법 제36조의2, 이 앱에서 미대조). | — | 부가가치세법 제32조 ① `20a0d7e0` | — | verified · 원문대조 2026-11-30 · 승인 미수행 |
| TAX-003 | 원천징수 신고·납부 | 조건부 법정의무 | 우선 | (stage in [operating,closing] AND (employees gte 1 OR freelancers eq yes)) | — | — | 소득세법 제127조 ① `04b64aa2`<br>소득세법 제128조 ① `4b972236` | 원천징수한 날이 속하는 달의 다음 달 10일까지(반기별 납부 승인 시 예외) | verified · 원문대조 2026-11-30 · 승인 미수행 |
| TAX-004 | 지급명세서 제출 | 조건부 법정의무 | 보완 | (stage in [operating,closing] AND (employees gte 1 OR freelancers eq yes)) | — | — | 소득세법 제164조 ① `e9522627` | — | verified · 원문대조 2026-11-30 · 승인 미수행 |
| TAX-005 | 종합소득세 확정신고 | 조건부 법정의무 | 우선 | (stage in [operating,closing] AND entity eq individual) | — | — | 소득세법 제70조 ① `8246b88c` | 다음 연도 5월 1일 ~ 5월 31일 | verified · 원문대조 2026-11-30 · 승인 미수행 |
| TAX-006 | 법인세 신고 | 조건부 법정의무 | 우선 | (stage in [operating,closing] AND entity in [stock,other_corp]) | — | — | 법인세법 제60조 ① `6521adea` | 사업연도 종료일이 속하는 달의 말일부터 3개월 이내(성실신고확인서 제출 법인은 4개월) | verified · 원문대조 2026-11-30 · 승인 미수행 |
| TAX-007 | 장부 비치·기록 | 조건부 법정의무 | 보완 | stage in [operating,closing] | — | — | 소득세법 제160조 ① `e2cde68e`<br>법인세법 제112조 `2250b2ac` | — | verified · 원문대조 2026-11-30 · 승인 미수행 |
| TAX-008 | 장부·증빙 5년 보존 | 조건부 법정의무 | 보완 | stage in [operating,closing] | — | — | 국세기본법 제85조의3 ①·② `9e97edce` | — | verified · 원문대조 2026-11-30 · 승인 미수행 |

### 인사노무 (9)

| ID | 의무 | 성격 | 우선 | 적용 조건 | 확인 필요 조건 | 예외 | 근거(원문 해시 앞 8자리) | 법정 기한 | 상태 |
|---|---|---|---|---|---|---|---|---|---|
| HR-001 | 근로계약서 작성·교부(근로조건 서면 명시) | 조건부 법정의무 | 긴급 | employees gte 1 | — | familyOnly eq yes→not_applicable | 근로기준법 제17조 ①·② `e34c3328`<br>근로기준법 시행령 제7조 `0919365c` | — | verified · 원문대조 2026-11-30 · 승인 미수행 |
| HR-002 | 근로자 명부 작성 | 조건부 법정의무 | 보완 | employees gte 1 | — | familyOnly eq yes→not_applicable | 근로기준법 제41조 ①·② `f12672af`<br>근로기준법 제42조 `889953ab`<br>근로기준법 시행령 제7조 `0919365c` | — | verified · 원문대조 2026-11-30 · 승인 미수행 |
| HR-010 | 취업규칙 작성·신고 | 조건부 법정의무 | 우선 | employees gte 10 | — | — | 근로기준법 제93조 `0070d3f0` | — | verified · 원문대조 2026-11-30 · 승인 미수행 |
| HR-015 | 노사협의회 설치·운영 | 조건부 법정의무 | 보완 | employees gte 30 | — | — | 근로자참여 및 협력증진에 관한 법률 제4조 ① `a5d81cd5` | — | verified · 원문대조 2026-11-30 · 승인 미수행 |
| HR-016 | 고충처리위원 선임 | 조건부 법정의무 | 개선 | employees gte 30 | — | — | 근로자참여 및 협력증진에 관한 법률 제26조 `0a034594` | — | verified · 원문대조 2026-11-30 · 승인 미수행 |
| HR-017 | 장애인 의무고용 | 조건부 법정의무 | 보완 | employees gte 50 | — | — | 장애인고용촉진 및 직업재활법 제28조 ① `e879eb14` | — | verified · 원문대조 2026-11-30 · 승인 미수행 |
| HR-018 | 장애인 고용부담금 신고·납부 | 조건부 법정의무 | 보완 | employees gte 100 | — | — | 장애인고용촉진 및 직업재활법 제33조 ① `60629867` | — | verified · 원문대조 2026-11-30 · 승인 미수행 |
| REC-005 | 기본 인사규정 마련(10명 미만) | 경영 권장 | 개선 | (employees gte 1 AND employees lt 10) | — | — | 경영 권장(상시 10명 미만은 취업규칙 작성·신고 의무 대상이 아님). | — | verified · 원문대조 — · 승인 미수행 |
| EDU-004 | 강사·직원 성범죄 경력 조회 | 조건부 법정의무 | 우선 | (industry eq education AND ((eduType eq academy AND eduMinors eq yes) OR eduType in [tutoring_room,private_tutor]) AND (employees gte 1 OR freelancers eq yes)) | (industry eq education AND eduType eq academy AND eduMinors eq unknown) — 유아·초중고생을 가르치는 학원이면 성범죄 경력 조회 대상이에요(청소년성보호법 제56조). | — | 아동ㆍ청소년의 성보호에 관한 법률 제56조 ①⑤ `899cc4e4` | — | verified · 원문대조 2026-11-30 · 승인 미수행 |

### 급여·사회보험 (8)

| ID | 의무 | 성격 | 우선 | 적용 조건 | 확인 필요 조건 | 예외 | 근거(원문 해시 앞 8자리) | 법정 기한 | 상태 |
|---|---|---|---|---|---|---|---|---|---|
| HR-003 | 임금대장 작성 | 조건부 법정의무 | 우선 | employees gte 1 | — | familyOnly eq yes→not_applicable | 근로기준법 제48조 ① `b9756554`<br>근로기준법 시행령 제7조 `0919365c` | — | verified · 원문대조 2026-11-30 · 승인 미수행 |
| HR-004 | 임금명세서 교부 | 조건부 법정의무 | 긴급 | employees gte 1 | — | familyOnly eq yes→not_applicable | 근로기준법 제48조 ② `b9756554`<br>근로기준법 시행령 제7조 `0919365c` | — | verified · 원문대조 2026-11-30 · 승인 미수행 |
| HR-005 | 최저임금 이상 지급 | 조건부 법정의무 | 긴급 | employees gte 1 | — | familyOnly eq yes→not_applicable | 최저임금법 제3조 ① `40c96540`<br>최저임금법 제6조 ① `c261279f`<br>최저임금법 제5조 ② `497aabb4` | — | verified · 원문대조 2026-12-01 · 승인 미수행 |
| HR-006 | 최저임금 주지(게시) | 조건부 법정의무 | 개선 | employees gte 1 | — | familyOnly eq yes→not_applicable | 최저임금법 제11조 `78b3b303` | — | verified · 원문대조 2026-11-30 · 승인 미수행 |
| HR-014 | 퇴직급여제도 설정 | 조건부 법정의무 | 우선 | (employees gte 1 AND longTenure eq yes) | — | familyOnly eq yes→not_applicable | 근로자퇴직급여 보장법 제3조 `d3ffeb68`<br>근로자퇴직급여 보장법 제4조 ① `524a9f69` | — | verified · 원문대조 2026-11-30 · 승인 미수행 |
| INS-001 | 고용·산재보험 성립신고 | 조건부 법정의무 | 긴급 | employees gte 1 | — | — | 고용보험 및 산업재해보상보험의 보험료징수 등에 관한 법률 제11조 ① `eb57a91c` | 보험관계가 성립한 날부터 14일 이내 | verified · 원문대조 2026-11-30 · 승인 미수행 |
| INS-002 | 건강보험 사업장 적용 신고 | 조건부 법정의무 | 긴급 | employees gte 1 | (entity in [stock,other_corp] AND employees eq 0) — 직원 없이 대표이사만 보수를 받는 법인도 직장가입자 적용 대상일 수 있어요(국민건강보험법 제6조②). | — | 국민건강보험법 제6조 ② `5bfeb9a8`<br>국민건강보험법 제7조 `01247f6d` | 적용대상사업장이 된 때부터 14일 이내 | verified · 원문대조 2026-11-30 · 승인 미수행 |
| INS-003 | 국민연금 사업장 가입 | 조건부 법정의무 | 긴급 | employees gte 1 | (entity in [stock,other_corp] AND employees eq 0) — 대표이사만 있는 법인도 당연적용사업장 여부를 확인해야 해요(국민연금법 제8조, 시행령 기준 미대조). | — | 국민연금법 제8조 ① `a453d0f5` | — | verified · 원문대조 2026-11-30 · 승인 미수행 |

### 근로환경·의무교육 (6)

| ID | 의무 | 성격 | 우선 | 적용 조건 | 확인 필요 조건 | 예외 | 근거(원문 해시 앞 8자리) | 법정 기한 | 상태 |
|---|---|---|---|---|---|---|---|---|---|
| HR-007 | 휴게시간 부여 | 조건부 법정의무 | 우선 | employees gte 1 | — | familyOnly eq yes→not_applicable | 근로기준법 제54조 ① `f6370c40`<br>근로기준법 시행령 제7조 `0919365c` | — | verified · 원문대조 2026-12-01 · 승인 미수행 |
| HR-008 | 연차 유급휴가 부여 | 조건부 법정의무 | 우선 | employees gte 5 | — | familyOnly eq yes→not_applicable | 근로기준법 제60조 `c2671a53`<br>근로기준법 제11조 ① `587cbf76`<br>근로기준법 제18조 ③ `8b8f5a72` | — | verified · 원문대조 2026-12-01 · 승인 미수행 |
| HR-009 | 연장근로 한도(주 12시간) 준수 | 조건부 법정의무 | 우선 | employees gte 5 | — | familyOnly eq yes→not_applicable | 근로기준법 제53조 ①~④ `a8b3d2a2`<br>근로기준법 제11조 ① `587cbf76` | — | verified · 원문대조 2026-11-30 · 승인 미수행 |
| HR-011 | 직장 내 괴롭힘 신고 시 조사·조치 | 조건부 법정의무 | 보완 | employees gte 5 | — | familyOnly eq yes→not_applicable | 근로기준법 제76조의3 `cfc72cb3`<br>근로기준법 제11조 ① `587cbf76` | — | verified · 원문대조 2026-11-30 · 승인 미수행 |
| HR-012 | 직장 내 성희롱 예방교육(연 1회) | 조건부 법정의무 | 보완 | employees gte 1 | — | familyOnly eq yes→not_applicable | 남녀고용평등과 일ㆍ가정 양립 지원에 관한 법률 제13조 ①·② `bbf1a095`<br>남녀고용평등과 일ㆍ가정 양립 지원에 관한 법률 시행령 제2조 ① `30eaaff9`<br>남녀고용평등과 일ㆍ가정 양립 지원에 관한 법률 시행령 제3조 `1cab443c` | — | verified · 원문대조 2026-11-30 · 승인 미수행 |
| HR-013 | 장애인 인식개선 교육(연 1회) | 조건부 법정의무 | 보완 | employees gte 1 | — | — | 장애인고용촉진 및 직업재활법 제5조의2 ①·② `c449284a`<br>장애인고용촉진 및 직업재활법 시행령 제5조의2 ①·④ `a109f442` | — | verified · 원문대조 2026-11-30 · 승인 미수행 |

### 산업안전·보건 (6)

| ID | 의무 | 성격 | 우선 | 적용 조건 | 확인 필요 조건 | 예외 | 근거(원문 해시 앞 8자리) | 법정 기한 | 상태 |
|---|---|---|---|---|---|---|---|---|---|
| SAF-001 | 위험성평가 실시 | 조건부 법정의무 | 우선 | (employees gte 1 AND NOT industry in [it_saas,professional_service,education]) | (employees gte 1 AND industry in [it_saas,professional_service,education]) — 업종·규모에 따라 산업안전보건법 일부 규정이 적용 제외될 수 있어요(시행령 별표 1, 이 앱에서 미대조). | — | 산업안전보건법 제36조 ① `7e69cf53` | — | verified · 원문대조 2026-11-30 · 승인 미수행 |
| SAF-002 | 근로자 안전보건교육 | 조건부 법정의무 | 우선 | (employees gte 1 AND NOT industry in [it_saas,professional_service,education]) | (employees gte 1 AND industry in [it_saas,professional_service,education]) — 업종·규모에 따라 산업안전보건법 일부 규정이 적용 제외될 수 있어요(시행령 별표 1, 이 앱에서 미대조). | — | 산업안전보건법 제29조 ①·② `632c636f` | — | verified · 원문대조 2026-11-30 · 승인 미수행 |
| SAF-003 | 산업안전보건법 요지 게시 | 조건부 법정의무 | 개선 | (employees gte 1 AND NOT industry in [it_saas,professional_service,education]) | (employees gte 1 AND industry in [it_saas,professional_service,education]) — 업종·규모에 따라 산업안전보건법 일부 규정이 적용 제외될 수 있어요(시행령 별표 1, 이 앱에서 미대조). | — | 산업안전보건법 제34조 `5f460c33` | — | verified · 원문대조 2026-11-30 · 승인 미수행 |
| SAF-004 | 중대재해처벌법 안전보건 확보의무 | 조건부 법정의무 | 우선 | employees gte 5 | — | — | 중대재해 처벌 등에 관한 법률 제3조 `81d2eaaf`<br>중대재해 처벌 등에 관한 법률 제4조 ① `457f6ade` | — | verified · 원문대조 2026-11-30 · 승인 미수행 |
| SAF-005 | 안전관리자·보건관리자 선임 | 적용 확인 필요 | 보완 | employees gte 50 | employees gte 50 — 선임 대상 업종·인원 기준은 산업안전보건법 시행령 별표 3·5에서 정해져요(이 앱에서 미대조). | — | 산업안전보건법 제17조 ①·② `ea1c9342` | — | verified · 원문대조 2026-11-30 · 승인 미수행 |
| CON-002 | 건설업 기초안전보건교육 이수 확인 | 조건부 법정의무 | 우선 | (industry eq construction AND employees gte 1 AND dayLabor eq yes) | (industry eq construction AND employees gte 1 AND dayLabor eq unknown) — 건설 일용근로자를 채용하면 기초안전보건교육 이수를 확인해야 해요(산업안전보건법 제31조). | — | 산업안전보건법 제31조 ① `5aa1742c` | — | verified · 원문대조 2026-11-30 · 승인 미수행 |

### 위생·식품 (3)

| ID | 의무 | 성격 | 우선 | 적용 조건 | 확인 필요 조건 | 예외 | 근거(원문 해시 앞 8자리) | 법정 기한 | 상태 |
|---|---|---|---|---|---|---|---|---|---|
| FOOD-002 | 식품위생교육(신규·매년) | 조건부 법정의무 | 우선 | (industry in [food_service,food_mfg] AND foodType in [rest_light,rest_general,bakery,instant]) | (industry in [food_service,food_mfg] AND foodType in [factory,other,unknown]) — 교육 대상 영업자는 대통령령으로 정해져요 — 업종 확인 필요. | — | 식품위생법 제41조 ①·② `c4b37297` | — | verified · 원문대조 2026-11-30 · 승인 미수행 |
| FOOD-003 | 영업자·종업원 건강진단(보건증) | 조건부 법정의무 | 긴급 | (industry in [food_service,food_mfg] AND foodType in [rest_light,rest_general,bakery,instant,factory]) | (industry in [food_service,food_mfg] AND foodType in [other,unknown]) — 건강진단 대상자는 총리령으로 정해져요 — 업무 내용 확인 필요. | — | 식품위생법 제40조 ① `4b761e30`<br>식품위생법 시행규칙 제49조 ①·② `1f264cf1` | — | verified · 원문대조 2026-11-30 · 승인 미수행 |
| SVC-002 | 공중위생영업자 위생교육(영업 전·매년) | 조건부 법정의무 | 우선 | ((industry eq general_service AND svcType in [beauty,barber,laundry,cleaning,bath]) OR (industry eq tourism_lodging AND lodgingType eq lodging)) | — | — | 공중위생관리법 제17조 ①②③ `63f1a5ce` | — | verified · 원문대조 2026-11-30 · 승인 미수행 |

### 개인정보 (6)

| ID | 의무 | 성격 | 우선 | 적용 조건 | 확인 필요 조건 | 예외 | 근거(원문 해시 앞 8자리) | 법정 기한 | 상태 |
|---|---|---|---|---|---|---|---|---|---|
| PRV-001 | 개인정보 처리방침 수립·공개 | 조건부 법정의무 | 보완 | (stage in [operating,closing] AND (customerPI eq yes OR employees gte 1)) | — | — | 개인정보 보호법 제30조 ① `b2f222af` | — | verified · 원문대조 2026-11-30 · 승인 미수행 |
| PRV-002 | 개인정보 안전성 확보조치 | 조건부 법정의무 | 보완 | (stage in [operating,closing] AND (customerPI eq yes OR employees gte 1)) | — | — | 개인정보 보호법 제29조 `ffaf7d7c` | — | verified · 원문대조 2026-11-30 · 승인 미수행 |
| PRV-003 | 불필요한 개인정보 파기 | 조건부 법정의무 | 개선 | (stage in [operating,closing] AND (customerPI eq yes OR employees gte 1)) | — | — | 개인정보 보호법 제21조 ①·② `cd8d8e8e` | — | verified · 원문대조 2026-11-30 · 승인 미수행 |
| PRV-004 | 개인정보 보호책임자 지정 | 조건부 법정의무 | 개선 | (stage in [operating,closing] AND (customerPI eq yes OR employees gte 1)) | — | — | 개인정보 보호법 제31조 ① `db642866` | — | verified · 원문대조 2026-11-30 · 승인 미수행 |
| PRV-005 | CCTV 설치·운영 기준과 안내판 | 조건부 법정의무 | 보완 | (stage in [operating,closing] AND cctv eq yes) | — | — | 개인정보 보호법 제25조 `48e97839` | — | verified · 원문대조 2026-11-30 · 승인 미수행 |
| PRV-006 | 개인정보 처리위탁 문서화·공개 | 조건부 법정의무 | 보완 | (stage in [operating,closing] AND piOutsource eq yes) | — | — | 개인정보 보호법 제26조 ① `9bc406f7` | — | verified · 원문대조 2026-11-30 · 승인 미수행 |

### 계약·거래 (1)

| ID | 의무 | 성격 | 우선 | 적용 조건 | 확인 필요 조건 | 예외 | 근거(원문 해시 앞 8자리) | 법정 기한 | 상태 |
|---|---|---|---|---|---|---|---|---|---|
| REC-001 | 거래·용역 계약서 정비 | 경영 권장 | 개선 | (stage in [operating,closing] AND b2b eq yes) | — | — | 경영 권장(일반 거래계약서는 일률적 법정 의무가 아님). 하도급 등 특수 거래는 별도 법령 확인. | — | verified · 원문대조 — · 승인 미수행 |

### 지식재산 (2)

| ID | 의무 | 성격 | 우선 | 적용 조건 | 확인 필요 조건 | 예외 | 근거(원문 해시 앞 8자리) | 법정 기한 | 상태 |
|---|---|---|---|---|---|---|---|---|---|
| REC-002 | 상표 출원 검토 | 경영 권장 | 개선 | stage in [pre,operating] | — | — | 경영 권장(상표 등록은 법정 의무가 아님). | — | verified · 원문대조 — · 승인 미수행 |
| REC-003 | 비밀유지·직무발명 규정 | 경영 권장 | 개선 | (employees gte 1 AND industry in [it_saas,manufacturing,food_mfg,professional_service]) | — | — | 경영 권장. | — | verified · 원문대조 — · 승인 미수행 |

### 전자상거래 (4)

| ID | 의무 | 성격 | 우선 | 적용 조건 | 확인 필요 조건 | 예외 | 근거(원문 해시 앞 8자리) | 법정 기한 | 상태 |
|---|---|---|---|---|---|---|---|---|---|
| ECOM-001 | 통신판매업 신고 | 조건부 법정의무 | 우선 | (online eq yes AND ecomTx eq over50 AND taxType ne simple) | (online eq yes AND (ecomTx in [under50,unknown] OR taxType eq simple)) — 거래횟수·규모가 공정거래위원회 고시 기준 이하이면 신고가 면제될 수 있어요(면제 고시는 이 앱에서 미대조). | — | 전자상거래 등에서의 소비자보호에 관한 법률 제12조 ① `0a4d51fc` | — | verified · 원문대조 2026-11-30 · 승인 미수행 |
| ECOM-002 | 판매자 신원·거래조건 표시 | 조건부 법정의무 | 보완 | (stage in [operating,closing] AND online eq yes) | — | — | 전자상거래 등에서의 소비자보호에 관한 법률 제13조 ① `4ce49167` | — | verified · 원문대조 2026-11-30 · 승인 미수행 |
| ECOM-003 | 청약철회(환불) 보장 | 조건부 법정의무 | 보완 | (stage in [operating,closing] AND online eq yes AND b2c eq yes) | — | — | 전자상거래 등에서의 소비자보호에 관한 법률 제17조 ① `9000691e` | — | verified · 원문대조 2026-11-30 · 승인 미수행 |
| ECOM-004 | 전자상거래 거래기록 보존 | 조건부 법정의무 | 개선 | (stage in [operating,closing] AND online eq yes) | — | — | 전자상거래 등에서의 소비자보호에 관한 법률 제6조 ① `09a75a14` | — | verified · 원문대조 2026-11-30 · 승인 미수행 |

### 투자·자본 (1)

| ID | 의무 | 성격 | 우선 | 적용 조건 | 확인 필요 조건 | 예외 | 근거(원문 해시 앞 8자리) | 법정 기한 | 상태 |
|---|---|---|---|---|---|---|---|---|---|
| REC-004 | 주주간계약·투자계약 점검 | 경영 권장 | 개선 | entity in [stock,other_corp] | — | — | 경영 권장(신주·전환사채 발행 시 법정 절차는 별도 확인). | — | verified · 원문대조 — · 승인 미수행 |

### 시설·환경·소방 (0)

이번 버전 판정 범위 밖.

## 3. 범위 메모(규칙별)

- **REG-001** 면세사업자(개인)는 소득세법 제168조, 법인은 법인세법에 따른 등록. 사업자 단위 과세·종된 사업장 특례는 판정하지 않음.
- **TAX-001** 면세사업자는 부가가치세 신고 대상이 아님(사업장현황신고는 별도, 미판정). 예정고지·납부 특례는 판정하지 않음.
- **TAX-003** 반기별 납부 특례(제128조②)는 판정하지 않고 안내만 함.
- **TAX-004** 소득 종류별 기한은 조문 내 세부 규정이 많아 날짜를 만들지 않음.
- **TAX-007** 개인 간편장부대상자 특례(소득세법 제160조②)는 판정하지 않음 — 장부 의무 자체는 공통.
- **CORP-002** 주식회사는 상법 제317조④에 따라 제183조 준용. 그 밖의 회사 형태는 별도 확인.
- **HR-001** 상시 4명 이하 사업장에도 적용(근로기준법 시행령 별표1에 제17조 포함).
- **HR-002** 대통령령으로 정한 일용근로자는 작성 예외 — 판정하지 않음.
- **HR-005** 최저임금액은 매년 고시로 정해짐 — 금액은 앱에서 표시하지 않음.
- **HR-007** 휴게시설 설치(산업안전보건법)는 별도 규칙 후보 — 이번 범위 밖.
- **HR-008** 상시 4명 이하 사업장은 적용 제외(시행령 별표1에 제60조 없음).
- **HR-009** 30명 미만 특별연장(제53조③)·인가연장(④) 해당 여부는 판정하지 않음.
- **HR-011** 상시 4명 이하 사업장은 시행령 별표1에 제76조의3이 없어 적용 제외로 판정.
- **HR-012** 소규모 사업장 교육 방법 특례(시행령 제3조 해당 항)는 판정하지 않음.
- **HR-013** 300명 이상 사업주의 교육 방법 제한(시행령 제5조의2③④)은 안내만 함.
- **HR-017** 의무고용률 수치와 건설업 특례는 판정하지 않음.
- **INS-001** 적용 제외 사업(농업 일부 등)과 건설업 특례는 판정하지 않음.
- **INS-002** 1개월 미만 일용근로자 등 제외 대상(제6조② 각 호)은 판정하지 않음.
- **INS-003** 당연적용사업장의 구체 기준은 대통령령 — 이 앱은 근로자 1명 이상을 적용으로 보고 예외는 확인 필요로 둠.
- **SAF-004** 부칙 제1조: 50명 미만은 2024.1.27.부터 시행(현재 적용). 건설업 공사금액 기준은 판정하지 않음.
- **PRV-001** 직원 정보만 다루는 경우에도 개인정보처리자에 해당할 수 있어 포함. 공개 방법은 시행령에 따름.
- **PRV-004** 제31조① 단서의 종업원 수·매출액 기준 예외는 판정하지 않음.
- **ECOM-001** 면제 기준(고시)은 확인 필요로만 처리.
- **FOOD-001** 건축물 용도·소방·조례 요건은 판정하지 않음.
- **EDU-001** 시설 기준·교습비 조정 기준·시도 조례는 판정하지 않음.
- **EDU-004** 아동학대 범죄 전력 조회 등 다른 법의 조회 의무는 판정하지 않음.
- **SVC-001** 업종별 시설 기준·건축물 용도는 판정하지 않음.
- **TOUR-001** 관광편의시설업 지정·농어촌민박 신고는 판정하지 않음.
- **CON-001** 업종별 등록기준(자본금·기술인력)은 판정하지 않음.
- **LOG-001** 공급기준 고시·위수탁(지입) 계약은 판정하지 않음.
- **RET-001** 시설 기준·표시·광고 규정은 판정하지 않음.
- **RET-002** 면제 품목 목록(총리령)은 판정하지 않음.
- **RET-003** 맞춤형화장품판매업 신고는 판정하지 않음.
- **MFG-002** 등급 분류·임상·GMP 세부는 판정하지 않음.
