# DEPLOY — GitHub·Netlify 배포 안내

> **운영 배포 완료(2026-11-30, 대표 요청)** — https://beconic-diagnosis-owner-compliance.netlify.app
> Netlify 프로젝트 `beconic-diagnosis-owner-compliance`(팀 kpbr1001)가 GitHub 저장소와 연결돼 **main 병합 시 자동 배포**돼요(2026-11-30 연결, 첫 자동 배포 커밋 `19263f0`). 전문가 검토는 대표 결정으로 범위에서 제외했어요(2026-11-30). 변경은 PR 미리보기(deploy-preview)에서 E2E·PDF를 검증한 뒤 병합해요.

## 1. 배포 방법(자동)
| 항목 | 값 |
|---|---|
| 저장소 | `kpbr1001/beconic-technology-growth-navigator` |
| Base directory | `owner-compliance` |
| Build command | `npm run build` |
| Publish directory | `owner-compliance/dist` (Base 기준 `dist`) |
| 운영 브랜치 | `main` — 병합하면 운영 반영 |
| 환경변수 | 없음(비밀값을 쓰지 않아요) |

- PR을 열면 Deploy Preview가 만들어지고 CI(아래 3절)가 함께 돌아요. CI 통과 → main 병합 → 자동 운영 배포 순서예요.
- 되돌리기: Netlify 배포 목록에서 이전 배포를 "Publish deploy"하거나, main에서 해당 커밋을 revert해요.
- 법령 규칙을 긴급히 멈춰야 하면 해당 규칙 `status`를 `draft`로 바꿔 병합하면 다음 자동 배포부터 판정에서 빠져요.

### 주소 방식
`/`, `/method`, `/step/1~3`, `/check`, `/extra`, `/result` — 주소에 `#` 없음. `netlify.toml`의 `/* → /index.html 200` 리다이렉트가 새로고침·직접 접속을 처리해요(실제 파일이 우선). 예전 `#/…` 주소로 들어오면 앱이 `#` 없는 주소로 바꿔 줘요.

## 2. 배포 후 확인(G8)
- [x] `https://<사이트>/` 200, `/assets/og-owner-compliance-v2.png` 200 · `Content-Type: image/png` (2026-11-30)
- [x] 응답 헤더 CSP·HSTS·nosniff·Referrer-Policy 적용 (2026-11-30)
- [x] main 자동 배포 연결·첫 자동 배포 성공(커밋 `19263f0`, 2026-11-30)
- [x] 카카오 공유 디버거(https://developers.kakao.com/tool/debugger/sharing)에서 URL 입력 → 캐시 초기화 (2026-11-30 대표 완료). 카카오 크롤러 요청 시 og:title·og:image(v2) 응답 확인
- [ ] 휴대폰 카카오톡으로 링크 전송 미리보기 실측(iOS·Android)
- [x] 결과 화면 공식 기관 링크·법령 조문 링크 실제 접속 — `npm run links` 80개 정상 + 대표 실접속 확인(2026-11-30)
- [ ] 푸터 회사 정보·등록번호 현행성 확인

## 3. CI
`.github/workflows/ci.yml` → PR에서 `owner-compliance/`가 바뀌면 `scripts/ci/app-qa.sh owner-compliance` 실행: 규칙 검증·단위 → 빌드 → E2E → PDF(poppler).

## 4. 법령 갱신 운영
- 주 1회: `npm run sources:check`(변경 감지 시 exit 1, 영향 규칙 ID 출력). 자동화(예약 실행)는 비용·권한 검토 후 별도 승인.
- 변경 감지 → 규칙 draft 수정 → 검토 → `npm test`·QA → 규칙 version 증가 → PR → 배포. 규칙은 자동으로 바꾸지 않아요.
- 긴급 변경: 영향 규칙 `status`를 `draft`로 바꾸면 즉시 판정에서 빠지고 결과에 나오지 않아요(롤백은 git revert).
