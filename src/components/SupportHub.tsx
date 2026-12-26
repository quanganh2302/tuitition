"use client";

import { useTranslations } from "next-intl";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import guideImages from "@/lib/guideImages.json";

// Nút hỗ trợ nổi góc phải-dưới (Figma "Library / Support Channels"): đóng = 1 nút tròn icon chat,
// mở = panel 380px chọn kênh (khung chat phóng to được 640px). Icon lấy nguyên từ Figma → public/support/*.
// Chatbot mở khung chat trong panel (→ /api/chat → n8n); 2 kênh chat mở link ngoài — điền link thật ở đây.
const LINKS = {
  // Để trống = ẩn kênh đó.
  messenger: "https://m.me/quanganh.dev",
  zalo: "", // TODO: https://zalo.me/<số điện thoại hoặc OA id>
  hotline: "", // TODO: tel:+84...
};

// Token màu/đổ bóng lấy từ biến Figma.
const BRAND = "#FDDA0D";
// Panel mở nằm đè lên nội dung trang (cũng nền trắng) nên cần bóng đậm.
const PANEL_SHADOW = "0 16px 48px #00000038, 0 4px 12px #0000001F";

// Hình học đúng theo Figma trong khung chuẩn 56px, quy ra % để dùng lại được cho cả nút 56px
// lẫn icon 44px trong panel. Mascot chatbot CỐ TÌNH tràn khỏi vòng tròn (lệch phải–dưới).
const pct = (v: number) => `${(v / 56) * 100}%`;
const CIRCLE = { left: pct(5), top: pct(5), width: pct(46), height: pct(46) };
const LOGO = { left: pct(4), top: pct(4), width: pct(48), height: pct(48) };
const HEADPHONES = { left: pct(18.25), top: pct(18.8), width: pct(19.5), height: pct(18.4) };

const CHANNELS = [
  {
    key: "chatbot",
    src: "/support/chatbot.png",
    bg: "#000000",
    art: { left: pct(15), top: pct(10), width: pct(52), height: pct(52) },
    href: undefined as string | undefined,
  },
  { key: "messenger", src: "/support/messenger.png", bg: "", art: LOGO, href: LINKS.messenger },
  { key: "zalo", src: "/support/zalo.png", bg: "", art: LOGO, href: LINKS.zalo },
  { key: "hotline", src: "/support/headphones.svg", bg: BRAND, art: HEADPHONES, href: LINKS.hotline },
].filter((c) => c.href !== "");

const ChannelIcon = ({ c, size }: { c: (typeof CHANNELS)[number]; size: number }) => (
  <span className="relative block shrink-0" style={{ width: size, height: size }}>
    {c.bg && <span className="absolute rounded-full" style={{ background: c.bg, ...CIRCLE }} />}
    <Image src={c.src} alt="" width={size} height={size} className="absolute object-contain" style={c.art} />
  </span>
);

// Bot chèn ảnh hướng dẫn bằng mã [[anh:key]]. Chỉ hiện key có trong guideImages.json (ảnh ở public/guide/<key>.png),
// mã lạ thì bỏ đi. Thêm ảnh: xem đầu file scripts/build-chatbot-workflow.mjs.
const BotText = ({ text }: { text: string }) => (
  <>
    {text.split(/\s*\[\[anh:([^\]]*)\]\]\s*/).map((part, i) => {
      if (i % 2 === 0) return part && <span key={i} className="block">{part}</span>;
      const img = (guideImages as { key: string; desc: string }[]).find((g) => g.key === part);
      if (!img) return null;
      const src = `/guide/${img.key}.png`;
      return (
        <a key={i} href={`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}${src}`} target="_blank" rel="noopener noreferrer">
          <Image src={src} alt={img.desc} width={640} height={400} className="my-2 w-full h-auto rounded-lg border border-gray-300" />
        </a>
      );
    })}
  </>
);

type Msg = { from: "user" | "bot"; text: string };

// Khung chat với trợ lý ảo — gọi /api/chat (route này proxy sang n8n, xem src/app/api/chat/route.ts).
const ChatView = ({ msgs, setMsgs, big }: { msgs: Msg[]; setMsgs: (fn: (m: Msg[]) => Msg[]) => void; big: boolean }) => {
  const t = useTranslations("Support");
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const lastRef = useRef<HTMLDivElement>(null);
  const endRef = useRef<HTMLDivElement>(null);

  // Giữ dấu ngoặc nhọn: Chrome mới cho scrollIntoView trả Promise, React sẽ hiểu nhầm là hàm cleanup.
  useEffect(() => {
    // Có câu trả lời → cuộn tới ĐẦU câu đó để đọc từ trên xuống; còn lại cuộn xuống cuối.
    if (!loading && msgs[msgs.length - 1]?.from === "bot") lastRef.current?.scrollIntoView({ block: "start" });
    else endRef.current?.scrollIntoView({ block: "end" });
  }, [msgs, loading]);

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = input.trim();
    if (!text || loading) return;
    setInput("");
    setMsgs((m) => [...m, { from: "user", text }]);
    setLoading(true);
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text }),
      });
      const data = await res.json().catch(() => ({}));
      const reply = res.ok ? data.reply : t(`chat_error_${data.error ?? "failed"}`);
      setMsgs((m) => [...m, { from: "bot", text: reply }]);
    } catch {
      setMsgs((m) => [...m, { from: "bot", text: t("chat_error_failed") }]);
    } finally {
      setLoading(false);
    }
  };

  const bubble = "max-w-[85%] px-3 py-2 rounded-2xl text-[13px] whitespace-pre-wrap break-words";
  return (
    <>
      <div
        className={`mt-4 max-h-[calc(100vh-220px)] overflow-y-auto flex flex-col gap-2 ${big ? "h-[720px]" : "h-[400px]"}`}
      >
        {[{ from: "bot" as const, text: t("chat_greeting") }, ...msgs].map((m, i) => (
          <div
            key={i}
            ref={i === msgs.length ? lastRef : undefined}
            className={
              m.from === "user"
                ? `${bubble} self-end text-[#141414]`
                : `${bubble} self-start bg-[#f7f7f7] text-[#141414]`
            }
            style={m.from === "user" ? { background: BRAND } : undefined}
          >
            {m.from === "bot" ? <BotText text={m.text} /> : m.text}
          </div>
        ))}
        {loading && <div className={`${bubble} self-start bg-[#f7f7f7] text-[#595959]`}>{t("chat_typing")}</div>}
        <div ref={endRef} />
      </div>
      <form onSubmit={send} className="mt-3 flex gap-2">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          maxLength={1000}
          placeholder={t("chat_placeholder")}
          className="flex-1 min-w-0 h-10 px-3 rounded-lg bg-[#f7f7f7] text-[13px] outline-none focus:ring-2 focus:ring-[#FDDA0D]"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="h-10 px-4 rounded-lg text-[13px] font-semibold text-[#141414] disabled:opacity-50"
          style={{ background: BRAND }}
        >
          {t("chat_send")}
        </button>
      </form>
    </>
  );
};

const SupportHub = () => {
  const [open, setOpen] = useState(false);
  const [chat, setChat] = useState(false);
  const [big, setBig] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const t = useTranslations("Support");

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    // Nút đóng: căn thẳng hàng thanh chuyển trang và mép trong của card danh sách.
    <div className={`fixed z-50 ${open ? "right-4 bottom-4" : "right-8 bottom-9"}`}>
      {open ? (
        <div
          className={`${chat && big ? "w-[640px]" : "w-[380px]"} max-w-[calc(100vw-2rem)] bg-white rounded-2xl p-6 border border-gray-300`}
          style={{ boxShadow: PANEL_SHADOW }}
        >
          <div className="flex items-start justify-between gap-2">
            {chat ? (
              <div className="flex items-center gap-2 min-w-0">
                <button
                  onClick={() => setChat(false)}
                  aria-label={t("chat_back")}
                  className="w-10 h-10 shrink-0 flex items-center justify-center rounded-full hover:bg-[#f7f7f7] text-[#141414] text-lg"
                >
                  ←
                </button>
                <ChannelIcon c={CHANNELS[0]} size={36} />
                <h2 className="text-[17px] font-bold leading-6 text-[#141414] truncate">{t("chatbot_name")}</h2>
              </div>
            ) : (
              <div>
                <h2 className="text-[17px] font-bold leading-6 text-[#141414]">{t("title")}</h2>
                <p className="text-xs text-[#595959] mt-1">{t("subtitle")}</p>
              </div>
            )}
            <div className="flex shrink-0">
              {chat && (
                <button
                  onClick={() => setBig(!big)}
                  aria-label={t(big ? "chat_shrink" : "chat_expand")}
                  title={t(big ? "chat_shrink" : "chat_expand")}
                  className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-[#f7f7f7]"
                >
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="#141414" strokeWidth="1.5" aria-hidden>
                    <path d={big ? "M14 2 9 7m0-4v4h4M2 14l5-5m-4 0h4v4" : "M9 7l5-5m-4 0h4v4M7 9l-5 5m0-4v4h4"} />
                  </svg>
                </button>
              )}
              <button
                onClick={() => setOpen(false)}
                aria-label={t("close")}
                className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-[#f7f7f7]"
              >
                <Image src="/support/close.svg" alt="" width={12} height={12} />
              </button>
            </div>
          </div>
          {chat ? (
            <ChatView msgs={msgs} setMsgs={setMsgs} big={big} />
          ) : (
          <div className="mt-4 flex flex-col gap-2">
            {CHANNELS.map((c) => {
              const inner = (
                <>
                  {/* Trợ lý ảo là kênh chính: nền vàng + mascot nhún 3 nhịp khi mở panel (tắt nếu máy bật giảm chuyển động). */}
                  <span className={c.href ? "" : "motion-safe:animate-[bounce_1s_ease-in-out_3]"}>
                    <ChannelIcon c={c} size={44} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[13px] font-semibold text-[#141414] truncate">
                      {t(`${c.key}_name`)}
                    </span>
                    <span className="block text-[11px] text-[#595959] truncate">{t(`${c.key}_desc`)}</span>
                  </span>
                  {!c.href && <span aria-hidden className="pr-2 text-lg text-[#141414] transition-transform group-hover:translate-x-1">→</span>}
                </>
              );
              const cls = `group flex items-center gap-3 p-2 h-[60px] w-full text-left rounded-lg border transition-colors ${
                c.href
                  ? "border-transparent bg-[#f7f7f7] hover:bg-[#efefef]"
                  : "border-[#FDDA0D] bg-[#FFF9D6] hover:bg-[#FFF1A3]"
              }`;
              return c.href ? (
                <a key={c.key} href={c.href} target="_blank" rel="noopener noreferrer" className={cls}>
                  {inner}
                </a>
              ) : (
                <button key={c.key} type="button" onClick={() => setChat(true)} className={cls}>
                  {inner}
                </button>
              );
            })}
          </div>
          )}
        </div>
      ) : (
        <button
          onClick={() => setOpen(true)}
          aria-label={t("open")}
          title={t("open")}
          className="w-14 h-14 rounded-full flex items-center justify-center shadow-lg hover:scale-105 transition-transform"
          style={{ background: BRAND }}
        >
          <svg width="28" height="28" viewBox="0 0 24 24" aria-hidden>
            <path fill="#141414" d="M12 3C6.5 3 2 6.8 2 11.5c0 2.5 1.3 4.8 3.4 6.3-.1 1.2-.6 2.3-1.4 3.2 1.9-.1 3.6-.8 4.9-1.8 1 .2 2 .3 3.1.3 5.5 0 10-3.6 10-8S17.5 3 12 3Z" />
            <path stroke={BRAND} strokeWidth="2.5" strokeLinecap="round" d="M8 11.5h0M12 11.5h0M16 11.5h0" />
          </svg>
        </button>
      )}
    </div>
  );
};

export default SupportHub;
