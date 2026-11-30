# DEPLOY — GitHub·Netlify 배포 안내

> **Gate B(전문가 검토·QA 완료 후 대표 최종 승인) 전에는 운영 배포하지 않아요.** 아래는 승인 후 절차예요. 현재 Netlify 사이트는 만들어지지 않았어요(예정 주소 404, 2026-11-30 확인).

## 1. Netlify 사이트 만들기(대표 작업)
1. Netlify → Add new site → Import an existing project → GitHub `kpbr1001/beconic-technology-growth-navigator`.
2. Site name: `beconic-diagnosis-owner-compliance`(사용 중이면 다른 이름 → `index.html`·`src/site.js`·OG URL 수정 필요).
3. **Base directory: `owner-compliance`**, Build command: `npm run build`, Publish directory: `owner-compliance/dist`(Base 기준 `dist`).
4. Branch to deploy: `main`. 환경변수: **없음**(P0는 비밀값을 쓰지 않아요).
5. PR마다 Deploy Preview로 먼저 확인 → main 병합 시 운영 반영.

## 2. 배포 후 확인(G8)
- [ ] `https://<사이트>/` 200, `/assets/og-owner-compliance.png` 200 · `Content-Type: image/png`
- [ ] 응답 헤더 CSP·HSTS·nosniff·Referrer-Policy 적용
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
