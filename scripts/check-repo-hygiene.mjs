// 저장소 위생 검사: 커밋된 파일에 .env·비밀키·로드맵 PDF 원본·대용량 파일이 없는지 확인한다.
import { execSync } from 'node:child_process';
import { readFileSync, statSync } from 'node:fs';

// -z: 한글 등 비ASCII 경로를 따옴표·8진수로 바꾸지 않고 그대로 받는다
const files = execSync('git ls-files -z', { encoding: 'utf8' }).split('\0').filter(Boolean);
const MAX_BYTES = 2 * 1024 * 1024;
const SECRET = [
  /sk-ant-[A-Za-z0-9_-]{10,}/, /sk-[A-Za-z0-9]{32,}/, /pa-[A-Za-z0-9_-]{30,}/, /AKIA[0-9A-Z]{16}/,
  /eyJhbGciOi[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}/,
  /^(ANTHROPIC_API_KEY|SUPABASE_SERVICE_ROLE_KEY|SUPABASE_ANON_KEY|EMBEDDING_API_KEY|VOYAGE_API_KEY)=\S+/m,
];
// 예외로 허용한 PDF(대표 승인 2026-12-01) — 가상 회사로 만든 배포용 샘플 보고서. 2MB 상한·비밀키 검사는 그대로 적용.
const PDF_ALLOW = new Set(['owner-compliance/assets/sample-report.pdf']);
const problems = [];
for (const f of files) {
  if (/(^|\/)\.env($|\.)/.test(f) && !f.endsWith('.env.example')) problems.push(`.env 파일 커밋: ${f}`);
  if (/\.(pdf|ai|psd|zip)$/i.test(f) && !PDF_ALLOW.has(f)) problems.push(`원본·대용량 형식 파일 커밋: ${f}`);
  const size = statSync(f).size;
  if (size > MAX_BYTES) problems.push(`2MB 초과 파일: ${f} (${(size / 1048576).toFixed(1)}MB)`);
  if (size < MAX_BYTES && !f.endsWith('package-lock.json') && !/\.(png|jpg|jpeg|webp)$/i.test(f)) {
    const text = readFileSync(f, 'utf8');
    for (const p of SECRET) if (p.test(text)) problems.push(`비밀키 패턴 ${p}: ${f}`);
  }
}
if (problems.length) {
  console.error('❌ 저장소 위생 검사 실패\n- ' + problems.join('\n- '));
  process.exit(1);
}
console.log(`✅ 저장소 위생 검사 통과 (${files.length}개 파일: .env·비밀키·PDF 원본·2MB 초과 없음)`);
