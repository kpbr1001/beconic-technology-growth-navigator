// K-ITEM FINDER — Git 연동 배포용 빌드: 공개 파일만 dist/ 로 복사
// (publish="." 이면 docs/·tests/·서버 함수 원본이 공개 URL로 열리므로 화이트리스트 복사)
import { rm, mkdir, cp, stat } from "node:fs/promises";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "dist");
const PUBLIC = ["index.html", "404.html", "app.js", "app-plus.js", "app-result.js", "app-pdf.js", "assets"];
await rm(OUT, { recursive: true, force: true });
await mkdir(OUT, { recursive: true });
for (const f of PUBLIC) {
  await stat(join(ROOT, f)); // 없으면 빌드 실패(누락 배포 방지)
  await cp(join(ROOT, f), join(OUT, f), { recursive: true });
}
console.log("dist:", PUBLIC.join(", "));
