// Mọi server action ghi dữ liệu phải gọi denyIfDemo() ngay đầu hàm. Chạy: node scripts/check-demo-guard.mjs
import { readFileSync } from "node:fs";

// Không cần chặn: tự sinh buổi tới hạn, chỉ đọc, đăng ký (đã có org thì bỏ qua), chỉ super-admin.
const EXEMPT = ["ensureDueSessions", "checkTeacherConflict", "provisionAccount", "setOrgSuspended", "setOrgTeacherLimit"];
const src = readFileSync(new URL("../src/lib/actions.ts", import.meta.url), "utf8");
const actions = src.split(/^export const /m).slice(1).map((body) => [body.match(/^\w+/)[0], body]);
const missing = actions.filter(([name, body]) => !EXEMPT.includes(name) && !/=> \{\s*const demo = denyIfDemo\(\);\s*if \(demo\) return demo;/.test(body));
if (missing.length) {
  console.error("Thiếu denyIfDemo():", missing.map(([name]) => name).join(", "));
  process.exit(1);
}
console.log(`OK: ${actions.length - EXEMPT.length} action đã chặn demo`);
