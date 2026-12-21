# CLAUDE.md — BECONIC L4 대표님 필수의무 체크 (owner-compliance/)

이 폴더에서 작업할 때 반드시 지킬 불변 규칙. 기준 요구사항: `BECONIC_L4_Claude_Code_Master_Prompt_v2.0`(사용자 첨부) · Gate A 승인 2026-11-30.

## 승인 범위(Gate A, 2026-11-30 대표 승인)
- D1 연락처: 02-6124-5960(저장소 전체 현행 번호). 070-4103-4177 사용 금지.
- D2 공개 범위: 무엇이 필요한지·왜 적용되는지·공식 서식·기관 링크까지 공개. 회사별 작성 대행·계약서 초안·세부 절차는 전문가 상담 영역으로 남긴다(BECONIC 진단 원칙: 부족함 인식 → 상담 연결).
- D3 검토: 대표 검토 + 국가법령정보센터 원문 대조(verified). **전문가 검토는 범위에서 제외(2026-11-30 대표 결정)** — 화면·PDF에 전문가 검토 관련 문장을 넣지 않는다(카피 검사가 차단). 전문가 검토를 했다는 표현도 금지. `approved`는 실제 검토자·승인일이 있을 때만.
- 문항 구성(2026-11-30 대표 승인): **기본진단** = 법정 P0·P1(`SCOPE.basicPriorities`) / **심화 점검(선택, `/deep`)** = 나머지 법정·경영 권장. 심화 전 법정의무는 "심화 미점검"(D)으로 따로 세고 분모 A에는 남긴다(응답완료율 = (A−U−D)÷A).
- D4 배포: 모노레포 폴더 `owner-compliance/`, Netlify Base directory=`owner-compliance`.
- D5 AI 설명·법령 API: P0 미포함(P1 별도 승인). 국가법령정보센터 Open API 연동은 검토 후 **보류(2026-12-01 대표 결정)** — `docs/PROPOSAL_LAW_API.md`.
- D6 지방 조례·복수 사업장 상세: 판정하지 않고 "확인 필요/범위 밖"으로 표시.
- 대상 인원: 상시근로자 **300명 이하**(300명 포함). 300명 초과는 진단은 허용하되 범위 밖 안내.

## 법률 안전 불변 규칙
1. 법정의무 규칙은 `data/sources/excerpts.json`의 원문 스냅샷(조문·시행일·확인일·SHA-256) 없이 `verified/approved`가 될 수 없다(`npm run validate`가 차단).
2. 입력 부재·"모름"은 FALSE가 아니라 UNKNOWN → "적용 확인 필요". 결과 0건을 "안전"으로 표시 금지.
3. 확인하지 못한 기한·금액·면제 기준은 만들지 않는다(`deadline.statutory=true`는 근거 ref 필수). 과태료 금액·위반 확률로 점수화 금지.
4. 권장(RECOMMENDED)은 법정 분모(A)에서 제외. 적용 확인 필요도 분모 제외·별도 집계.
5. 100%여도 "적법 보증" 표현 금지. "전문가 검증 완료" 표기 금지.
6. 원문 갱신(`npm run sources:check`)은 변경을 보고만 하고 규칙을 자동 수정하지 않는다.
7. 판정은 `src/engine.js`만. 화면·PDF·CSV는 `src/model.js` 뷰모델 하나만 쓴다.

## 제품·보안 불변 규칙
- 회원가입·전화번호 강제·팝업·트래커 금지. 입력값 서버 전송 0(외부 요청 E2E 검사). 저장은 사용자가 켠 경우만: 답변 임시저장 localStorage 30일, 재진단 기록(`src/history.js`) 최근 6회·1년(회사명·답변 원문 제외, 끄면 즉시 삭제).
- BECONIC 31 연결(`src/beconic31.js`): 주소 응답을 확인한 진단만 연결, 추천 이유는 사실만, 입력값 미전달(MATCH에는 유형·업종·사업자 형태만). 새 진단 추가 시 `npm run links`로 확인.
- 업종 인허가 규칙(교육·생활서비스·숙박·건설·물류·도소매 취급 품목·제조 품목)은 세부 형태 질문으로만 판정하고, 모르거나 '기타'면 "확인 필요" 또는 범위 밖 안내.
- 면책 안내는 `src/site.js` `DISCLAIMER` 한 곳에서만 관리(결과·진단 방법 화면, PDF 1쪽 요약·부록 전문).
- PDF 샘플(`assets/sample-report.pdf`)은 가상 회사로만 만든다. 앱 버전·규칙·법령 기준일·보고서 형식을 바꾸면 `npm run sample:pdf`로 다시 만든다(`tests/pdf.mjs`가 불일치를 차단).
- 대표 검토(`review.ownerReviewedAt`)는 대표가 직접 확인한 기록만. "AI 검토안" 표시가 있는 의견은 대표 검토로 기록하지 않고 레드팀 자료로만 쓴다(`docs/REVIEW_DRAFT_*.md`).
- 법령 기준일(`excerpts.generatedAt`)은 모든 법령 중 가장 오래된 원문 확인일(일부만 새로 받아도 최신으로 과장 금지).
- 기본진단에서 실명·주민번호·사업자번호·직원 개인정보·계약 원문 수집 금지. 회사명(선택, 40자)만.
- 모든 문자열은 textContent(`src/dom.js`). innerHTML 금지. CSP는 self 전용(`netlify.toml`).
- 금칙어(가격 프로모션성 표현 `무료`, 영문 free, 0원 강조, 최초·유일·보장 등) 금지 — `tests/copy.test.mjs`·E2E·PDF 검사가 차단.
- 로고는 원본 추출 방패 `assets/growth-ventures-shield.png`만. 새 심볼 제작 금지.
- Toss는 원칙만 참고. 고유 로고·아이콘·문장·코드 복제 금지, 제휴 표현 금지.

## 명령
```bash
cd owner-compliance
npm test                 # 규칙 검증 + 단위·골든·모델·카피 테스트
npm run build            # dist/ (공개 파일만)
npm run serve            # http://127.0.0.1:8798
node tests/qa.mjs        # E2E (저장소 루트 npm ci 후, CHROME_PATH 선택)
node tests/pdf.mjs       # PDF 7종 (poppler-utils 필요)
npm run sources:check    # 법령 원문 변경 감지(네트워크)
node scripts/rulebook.mjs  # docs/LEGAL_RULEBOOK.md 재생성
```
규칙 수정 후: `validate → test → rulebook → qa → pdf` 순서로 확인하고 `docs/CHANGELOG.md`에 기록.
