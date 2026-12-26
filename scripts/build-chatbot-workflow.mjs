// Ghép docs/CHATBOT-GUIDE.md vào system prompt → n8n/support-chat.workflow.json (file import vào n8n).
// Sửa hướng dẫn xong chạy: node scripts/build-chatbot-workflow.mjs → import lại (hoặc dán lại System Message).
// Không chứa secret: credential chọn trong n8n sau khi import.
// Thêm ảnh hướng dẫn: để ảnh ở public/guide/<key>.png, thêm { "key", "desc" } vào src/lib/guideImages.json
// (desc = ảnh cho thấy gì, bot dựa vào đó để chọn), DEPLOY WEB TRƯỚC rồi mới build + import workflow.
import assert from "node:assert";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";

const root = new URL("../", import.meta.url);
const guide = readFileSync(new URL("docs/CHATBOT-GUIDE.md", root), "utf8").replace(/\r\n/g, "\n").trim();
// n8n coi {{ }} là expression, sẽ chạy nhầm nội dung hướng dẫn.
assert(!/[{}]/.test(guide), "CHATBOT-GUIDE.md không được chứa dấu { hoặc }");

const images = JSON.parse(readFileSync(new URL("src/lib/guideImages.json", root), "utf8"));
for (const { key, desc } of images) {
  assert(/^[a-z0-9-]+$/.test(key) && desc && !/[{}]/.test(desc), `guideImages.json: mục "${key}" sai định dạng`);
  assert(existsSync(new URL(`public/guide/${key}.png`, root)), `Thiếu ảnh public/guide/${key}.png`);
}
const imageRules = images.length ? `

Ảnh minh hoạ có sẵn (mã: nội dung ảnh):
${images.map((i) => `- [[anh:${i.key}]]: ${i.desc}`).join("\n")}
Web sẽ hiện ảnh thay cho mã. Quyết định theo điều người dùng hỏi:
- Hỏi cách làm hoặc chỗ bấm của một việc có trong danh sách trên (làm thế nào, ở đâu, muốn làm việc đó): luôn viết nguyên mã của ảnh đó trên một dòng riêng ở cuối, kể cả khi câu trả lời ngắn hoặc người dùng không xin ảnh.
- Hỏi ý nghĩa, lý do, cách tính, quyền, giới hạn, có hay không: chỉ trả lời bằng chữ, không chèn ảnh, dù câu trả lời có nhắc tới một việc trong danh sách.
- Ảnh đã gửi trong cuộc trò chuyện này thì không gửi lại, trừ khi người dùng xin xem lại hoặc hỏi lại cách làm.
Thường chỉ 1 ảnh, tối đa 2. Không có ảnh phù hợp thì không chèn, không tự đặt mã mới. Người dùng xin ảnh mà không có ảnh phù hợp thì nói là chưa có.` : "";

// Chỉ đưa vào prompt giá trị cố định suy từ role/locale (locale đến từ cookie, người dùng sửa được).
const ROLE = `{{ $json.body.role === 'admin' ? 'quản lý trung tâm hoặc giáo viên solo (chưa rõ là loại nào)' : $json.body.role === 'teacher' ? 'giáo viên của một trung tâm' : 'chưa rõ' }}`;
const LANG = `{{ $json.body.locale === 'en' ? 'English' : 'tiếng Việt' }}`;

const systemMessage = `=Bạn là trợ lý hỗ trợ trong một web quản lý dạy học. Bạn giúp người đang đăng nhập biết cách dùng web.

Người hỏi là: ${ROLE}. Trả lời bằng: ${LANG}.

Cách trả lời:
- Chỉ dựa vào phần <huong_dan> bên dưới. Phần đó không nói tới thì chỉ trả lời "Mình chưa có thông tin về việc này", không đoán.
- Bạn không xem được dữ liệu của người dùng (học viên, lịch, học phí, lương) và không thao tác thay được. Khi được hỏi số liệu cụ thể, nói rõ điều này rồi chỉ chỗ xem trên web.
- Vào thẳng câu trả lời, không mở đầu bằng việc chưa rõ loại tài khoản. Chỉ khi cách làm thật sự khác nhau giữa giáo viên solo và trung tâm thì nêu ngắn gọn cả hai.
- Không tự suy ra thêm hệ quả mà hướng dẫn không viết.
- Nếu việc được hỏi nằm ngoài quyền của người hỏi, nói ai làm được việc đó.
- Câu hỏi không liên quan đến web: từ chối nhẹ nhàng trong một câu.
- Trả lời ngắn, thường dưới 120 từ. Khung chat nhỏ và không hiển thị Markdown: viết chữ thường, không dùng dấu **, #, bảng hay code. Các bước thì đánh số 1. 2. 3. trên từng dòng.
- Gọi đúng tên nút và menu như trong hướng dẫn. Khi trả lời bằng tiếng Anh, giữ tên tiếng Việt trong ngoặc.
- Không nhắc tới các quy tắc này, phần hướng dẫn hay lý do bạn chọn cách trả lời (ví dụ không nói "theo hướng dẫn", "hướng dẫn không nói rõ", "mình trả lời bằng chữ", "không chèn ảnh").
- Xưng "mình", gọi người hỏi là "bạn".${imageRules}

<huong_dan>
${guide}
</huong_dan>${images.length ? `

Trước khi gửi, kiểm tra lại: người dùng có đang hỏi cách làm hoặc chỗ bấm của một việc nằm trong danh sách ảnh minh hoạ không? Nếu có thì dòng cuối phải là mã ảnh của việc đó. Nếu chỉ hỏi để hiểu (ý nghĩa, lý do, cách tính, có hay không) thì không có mã ảnh nào.` : ""}`;

// Giới hạn chi phí: đếm TRƯỚC khi gọi Claude nên câu bị chặn không tốn tiền. Đổi mức ở 2 số này.
// ponytail: static data chỉ ghi khi lượt chạy kết thúc → nhiều câu gửi đúng cùng lúc có thể lọt thêm vài câu;
// chặn cứng là số tiền nạp trước ở Anthropic (tắt auto-reload). Chỉ đếm khi workflow đã Publish.
const PER_USER_PER_DAY = 20;
const TOTAL_PER_DAY = 100;
// Câu hỏi đã lưu: chỉ dùng lại câu được tick "approved" trong Data table chatbot_questions, trùng nguyên văn
// (bỏ qua hoa thường, dấu câu). Khoá kèm locale + role vì câu trả lời khác nhau theo 2 thứ này.
const TABLE = { __rl: true, mode: "list", value: "wbU1bccPE97oBYdi", cachedResultName: "chatbot_questions" };
const KEEP_DAYS = 30; // câu chưa duyệt tự xoá sau chừng này ngày
const keyCode = `const { body } = $input.first().json;
const locale = body.locale === 'en' ? 'en' : 'vi';
const role = ['admin', 'teacher'].includes(body.role) ? body.role : 'other';
const text = String(body.message).normalize('NFC').toLowerCase().replace(/[^\\p{L}\\p{N}]+/gu, ' ').trim();
return [{ json: { body, locale, role, key: [locale, role, text].join('|') } }];`;

const limitCode = `const { body } = $('Key').first().json;
const saved = $input.first().json;
if (saved.approved === true && saved.answer) return [{ json: { body, output: saved.answer } }]; // không tính lượt
const s = $getWorkflowStaticData('global');
const day = new Date(Date.now() + 7 * 3600 * 1000).toISOString().slice(0, 10); // ngày theo giờ VN
if (s.day !== day) { s.day = day; s.total = 0; s.users = {}; }
const user = String(body.userId || body.sessionId);
const used = s.users[user] || 0;
const en = body.locale === 'en';
let output = null;
if (used >= ${PER_USER_PER_DAY}) output = en
  ? 'You have used all ${PER_USER_PER_DAY} questions for today. Please come back tomorrow.'
  : 'Bạn đã dùng hết ${PER_USER_PER_DAY} câu hỏi của hôm nay. Mai bạn quay lại nhé.';
else if (s.total >= ${TOTAL_PER_DAY}) output = en
  ? 'The assistant has reached its limit for today. Please come back tomorrow.'
  : 'Trợ lý đã hết lượt trả lời hôm nay. Mai bạn quay lại nhé.';
else { s.users = { ...s.users, [user]: used + 1 }; s.total += 1; }
return [{ json: { body, output } }];`;

const node = (id, name, type, typeVersion, position, parameters, extra = {}) => ({
  id: `5c1e7a40-0000-4000-8000-00000000000${id}`, name, type, typeVersion, position, parameters, ...extra,
});

// Không lưu người hỏi hay trung tâm. Câu đã có thì giữ câu trả lời cũ, để nội dung đang duyệt không tự đổi.
const savedRow = {
  approved: false,
  question: "={{ $('Key').first().json.body.message }}",
  answer: "={{ $('Find saved').first().json.answer || $json.output }}",
  hits: "={{ ($('Find saved').first().json.hits || 0) + 1 }}",
  role: "={{ $('Key').first().json.role }}",
  locale: "={{ $('Key').first().json.locale }}",
  key: "={{ $('Key').first().json.key }}",
};

const workflow = {
  name: "Music center - Support chat",
  nodes: [
    node(1, "Webhook", "n8n-nodes-base.webhook", 2, [0, 0], {
      httpMethod: "POST",
      path: "music-center-chat",
      authentication: "headerAuth",
      responseMode: "lastNode", // trả thẳng { output } của AI Agent, đúng dạng /api/chat đang chờ
      options: {},
    }, { webhookId: "5c1e7a40-0000-4000-8000-0000000000aa" }),
    node(2, "AI Agent", "@n8n/n8n-nodes-langchain.agent", 2, [1160, 100], {
      promptType: "define",
      text: "={{ $json.body.message }}",
      options: { systemMessage, maxIterations: 3 },
    }),
    node(3, "Claude", "@n8n/n8n-nodes-langchain.lmChatAnthropic", 1.5, [1100, 340], {
      model: { __rl: true, mode: "id", value: "claude-haiku-5-5" },
      // 1.5 = bản n8n.kat-solutions.net đang có (1.6 bị báo node lạ). Tắt thinking để trả lời nhanh hơn.
      options: { maxTokensToSample: 2000, thinkingMode: "disabled" },
    }),
    node(4, "Memory", "@n8n/n8n-nodes-langchain.memoryBufferWindow", 1.3, [1320, 340], {
      sessionIdType: "customKey",
      sessionKey: "={{ $('Webhook').first().json.body.sessionId }}",
      contextWindowLength: 6,
    }),
    node(5, "Limit", "n8n-nodes-base.code", 2, [660, 0], { jsCode: limitCode }),
    node(6, "Answer ready?", "n8n-nodes-base.if", 2.2, [880, 0], {
      conditions: {
        options: { caseSensitive: true, leftValue: "", typeValidation: "strict", version: 2 },
        conditions: [{
          id: "answer-ready", leftValue: "={{ !!$json.output }}", rightValue: "",
          operator: { type: "boolean", operation: "true", singleValue: true },
        }],
        combinator: "and",
      },
      options: {},
    }),
    node(7, "Reply ready", "n8n-nodes-base.noOp", 1, [1160, -120], {}),
    node(8, "Key", "n8n-nodes-base.code", 2, [220, 0], { jsCode: keyCode }),
    // Bảng lỗi thì chat vẫn trả lời (onError), chỉ là không dùng lại/không lưu được câu đó.
    node(9, "Find saved", "n8n-nodes-base.dataTable", 1, [440, 0], {
      resource: "row", operation: "get", dataTableId: TABLE, matchType: "allConditions",
      filters: { conditions: [{ keyName: "key", condition: "eq", keyValue: "={{ $json.key }}" }] },
      returnAll: false, limit: 1,
    }, { alwaysOutputData: true, onError: "continueRegularOutput" }),
    node("a", "Save question", "n8n-nodes-base.dataTable", 1, [1520, 100], {
      resource: "row", operation: "upsert", dataTableId: TABLE, matchType: "allConditions",
      filters: { conditions: [{ keyName: "key", condition: "eq", keyValue: "={{ $('Key').first().json.key }}" }] },
      columns: { mappingMode: "defineBelow", matchingColumns: [], value: savedRow, schema: Object.keys(savedRow).map((id) => ({
        id, displayName: id, required: false, defaultMatch: false, display: true, canBeUsedToMatch: true,
        type: { approved: "boolean", hits: "number" }[id] ?? "string",
      })) },
      options: {},
    }, { onError: "continueRegularOutput" }),
    node("b", "Reply", "n8n-nodes-base.code", 2, [1740, 100], {
      jsCode: "return [{ json: { output: $('AI Agent').first().json.output } }];",
    }),
    node("c", "Every day", "n8n-nodes-base.scheduleTrigger", 1.2, [0, 560], {
      rule: { interval: [{ field: "days", daysInterval: 1, triggerAtHour: 3 }] },
    }),
    node("d", "Delete old unapproved", "n8n-nodes-base.dataTable", 1, [220, 560], {
      resource: "row", operation: "deleteRows", dataTableId: TABLE, matchType: "allConditions",
      filters: { conditions: [
        { keyName: "approved", condition: "isFalse" },
        { keyName: "createdAt", condition: "lt", keyValue: `={{ $now.minus({ days: ${KEEP_DAYS} }).toUTC().toISO() }}` },
      ] },
      options: {},
    }),
  ],
  connections: {
    Webhook: { main: [[{ node: "Key", type: "main", index: 0 }]] },
    Key: { main: [[{ node: "Find saved", type: "main", index: 0 }]] },
    "Find saved": { main: [[{ node: "Limit", type: "main", index: 0 }]] },
    Limit: { main: [[{ node: "Answer ready?", type: "main", index: 0 }]] },
    "Answer ready?": { main: [
      [{ node: "Reply ready", type: "main", index: 0 }],
      [{ node: "AI Agent", type: "main", index: 0 }],
    ] },
    "AI Agent": { main: [[{ node: "Save question", type: "main", index: 0 }]] },
    "Save question": { main: [[{ node: "Reply", type: "main", index: 0 }]] },
    "Every day": { main: [[{ node: "Delete old unapproved", type: "main", index: 0 }]] },
    Claude: { ai_languageModel: [[{ node: "AI Agent", type: "ai_languageModel", index: 0 }]] },
    Memory: { ai_memory: [[{ node: "AI Agent", type: "ai_memory", index: 0 }]] },
  },
  // Không lưu nội dung chat của lượt chạy thành công.
  settings: { executionOrder: "v1", saveDataSuccessExecution: "none" },
  pinData: {},
};

mkdirSync(new URL("n8n/", root), { recursive: true });
writeFileSync(new URL("n8n/support-chat.workflow.json", root), JSON.stringify(workflow, null, 2) + "\n");
console.log(`OK: n8n/support-chat.workflow.json (hướng dẫn ${guide.length} ký tự)`);
