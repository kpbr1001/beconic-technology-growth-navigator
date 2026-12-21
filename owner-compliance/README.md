# BECONIC L4 | 대표님 필수의무 체크

우리 회사에 적용되는 법정의무(세무·노무·사회보험·인허가·안전·개인정보·전자상거래 등)를 찾고, 대표가 직접 이행 여부를 점검해 우선순위·실행 로드맵·근거 조문을 A4 보고서로 받는 자가진단 웹앱이에요.
운영: 그로스벤처스 주식회사 · **운영 주소: https://beconic-diagnosis-owner-compliance.netlify.app** (v0.2.0 · main 병합 시 Netlify 자동 배포)

- 계산은 모두 브라우저 안에서 해요. 서버·DB·AI·분석 도구 없음.
- 주소에 `#`이 없는 경로(`/step/1`, `/result`)를 써요. Netlify가 모든 경로를 `index.html`로 돌려주고(netlify.toml), 로컬은 `npm run serve`(scripts/serve.mjs)가 같은 동작을 해요.
- 법정의무 50개 규칙은 국가법령정보센터 현행 원문 67개 조문(24개 법령)과 대조했어요(2026-11-30). 전문가 검토는 대표 결정으로 범위에서 제외했어요(2026-11-30).
- 대상: 예비창업~상시근로자 300명 이하 사업장.

## 폴더
```text
index.html              정적 head(OG·카카오) + 앱 셸
netlify.toml            Base directory=owner-compliance, publish=dist, CSP(self 전용)
assets/                 원본 방패 로고·파비콘·OG 이미지(1200×630)
fonts/pretendard/       Pretendard 가변 동적 서브셋(OFL-1.1, LICENSE 포함)
data/rules/rules.json   규칙 55개(법정 50·권장 5) — 원본 데이터
data/sources/           sources.json(법령 레지스트리) · excerpts.json(조문 원문·시행일·확인일·SHA-256)
data/questions.json     프로필 질문 15개(분기 조건 포함)
schemas/                rule.schema.json
src/engine.js           삼값(TRUE/FALSE/UNKNOWN) 판정 엔진 — 순수 함수
src/model.js            화면·PDF·CSV 공용 뷰모델(지표·그룹·로드맵·성장 단계)
src/views.js app.js     화면·라우팅·저장 · print.js/print.css 인쇄 보고서 · charts.js SVG 차트 · csv.js
scripts/                build · validate-rules · snapshot-sources(원문 수집·변경 감지) · rules-csv · rulebook · build-og
tests/                  engine/golden/model/copy(단위 57) · qa.mjs(E2E 20) · pdf.mjs(PDF 7종)
docs/                   PLAN · DESIGN_SYSTEM · RESEARCH · LEGAL_RULEBOOK · COVERAGE · QA · PDF_QA · DEPLOY · PRIVACY · RELEASE_GATES · CHANGELOG
```

## 실행
```bash
npm ci                                   # 저장소 루트(Playwright)
cd owner-compliance
npm test && npm run build && npm run serve   # http://127.0.0.1:8798 (SPA 경로 지원)
node tests/qa.mjs http://127.0.0.1:8798/
node tests/pdf.mjs http://127.0.0.1:8798/    # poppler-utils 필요
```
Chromium 경로가 다르면 `CHROME_PATH=/path/to/chrome`을 앞에 붙여요.

## 배포
[docs/DEPLOY.md](docs/DEPLOY.md) — main 병합 시 Netlify 자동 배포. 병합 전 PR 미리보기에서 E2E·PDF 검증.
