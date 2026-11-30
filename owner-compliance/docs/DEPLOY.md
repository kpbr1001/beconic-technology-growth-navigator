# DEPLOY — GitHub·Netlify 배포 안내

> **운영 배포 완료(2026-11-30, 대표 요청)** — https://beconic-diagnosis-owner-compliance.netlify.app
> Netlify 프로젝트 `beconic-diagnosis-owner-compliance`(팀 kpbr1001). 현재는 **수동 배포**(Netlify MCP로 이 폴더를 업로드 → Netlify가 `npm run build`). 전문가 검토 전이라 화면·PDF에 "전문가 검토 미수행"을 표시해요.

## 1. 배포 방법
### 지금(수동)
`owner-compliance/`에서 Netlify 배포 명령을 실행 → 빌드(`npm run build`) → `dist` 게시. main 병합만으로는 반영되지 않아요.
### 자동 배포로 바꾸기(대표 작업, 권장)
1. Netlify → `beconic-diagnosis-owner-compliance` → Site configuration → Build & deploy → **Link repository** → GitHub `kpbr1001/beconic-technology-growth-navigator`.
2. **Base directory: `owner-compliance`**, Build command: `npm run build`, Publish directory: `owner-compliance/dist`(Base 기준 `dist`), Branch: `main`.
3. 환경변수: **없음**(비밀값을 쓰지 않아요). 이후 PR마다 Deploy Preview, main 병합 시 운영 반영.

### 주소 방식
`/`, `/method`, `/step/1~3`, `/check`, `/extra`, `/result` — 주소에 `#` 없음. `netlify.toml`의 `/* → /index.html 200` 리다이렉트가 새로고침·직접 접속을 처리해요(실제 파일이 우선). 예전 `#/…` 주소로 들어오면 앱이 `#` 없는 주소로 바꿔 줘요.

## 2. 배포 후 확인(G8)
- [x] `https://<사이트>/` 200, `/assets/og-owner-compliance-v2.png` 200 · `Content-Type: image/png` (2026-11-30)
- [x] 응답 헤더 CSP·HSTS·nosniff·Referrer-Policy 적용 (2026-11-30)
- [ ] 카카오 공유 디버거(https://developers.kakao.com/tool/debugger/sharing)에서 URL 입력 → 캐시 초기화 → 제목·설명·이미지 확인
- [ ] 휴대폰 카카오톡으로 링크 전송 미리보기 실측(iOS·Android)
- [ ] 결과 화면 공식 기관 링크(홈택스·4대보험·정부24 등) 실제 접속 확인 — 개발 환경에서는 일부 접속 불가였음
- [ ] 푸터 회사 정보·등록번호 현행성 확인

## 3. CI
`.github/workflows/ci.yml` → PR에서 `owner-compliance/`가 바뀌면 `scripts/ci/app-qa.sh owner-compliance` 실행: 규칙 검증·단위 → 빌드 → E2E → PDF(poppler).

## 4. 법령 갱신 운영
- 주 1회: `npm run sources:check`(변경 감지 시 exit 1, 영향 규칙 ID 출력). 자동화(예약 실행)는 비용·권한 검토 후 별도 승인.
- 변경 감지 → 규칙 draft 수정 → 검토 → `npm test`·QA → 규칙 version 증가 → PR → 배포. 규칙은 자동으로 바꾸지 않아요.
- 긴급 변경: 영향 규칙 `status`를 `draft`로 바꾸면 즉시 판정에서 빠지고 결과에 나오지 않아요(롤백은 git revert).
