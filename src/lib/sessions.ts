import type { Prisma } from "@prisma/client";
import prisma from "./prisma";
import { weekdayOccurrences } from "./scheduling";
import { toVietnamMidnightUTC, vnNow } from "./utils";

// Các buổi theo lịch đã tới hạn của 1 lớp trong [đầu tháng, hôm nay].
const dueDates = (c: { date: string; endDate: Date | null }, monthStart: Date, today: Date) =>
  weekdayOccurrences(c.date, monthStart, today).filter((d) => !c.endDate || d <= c.endDate);

// KHÔNG đặt trong actions.ts: export ở file "use server" thành endpoint gọi được từ ngoài.
// Mô hình B: VẬT CHẤT HOÁ QUÁ KHỨ, SUY RA TƯƠNG LAI.
// ensureDueSessions chỉ tạo các buổi ĐÃ TỚI HẠN (date <= hôm nay) cho lớp còn "active"
// (chưa quá endDate + còn ≥1 HS đang học). Tương lai KHÔNG lưu (vẽ ảo ở lịch) → HS nghỉ sớm
// chỉ cần isStudying=false, không phải purge/đồng bộ gì. Gọi on-demand khi mở lessons/lịch.
// Floor = đầu tháng này (không backfill khoảng đã nghỉ ở các tháng trước). Idempotent (skipDuplicates).
export const ensureDueSessions = async (where?: Prisma.ClassWhereInput) => {
  const now = vnNow();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const todayEnc = toVietnamMidnightUTC(today);
  const monthStartEnc = toVietnamMidnightUTC(monthStart);

  // Lớp còn active: chưa quá endDate + còn ≥1 HS đang học.
  const classes = await prisma.class.findMany({
    where: {
      ...(where ?? {}),
      OR: [{ endDate: null }, { endDate: { gte: todayEnc } }],
      students: { some: { isStudying: true } },
    },
    select: { id: true, date: true, endDate: true, orgId: true },
  });
  if (classes.length === 0) return;

  // Buổi đã có trong [đầu tháng, hôm nay] → chỉ tạo phần THIẾU (bình thường 0 → không ghi DB).
  const existing = await prisma.classSession.findMany({
    where: {
      classId: { in: classes.map((c) => c.id) },
      date: { gte: monthStartEnc, lte: todayEnc },
    },
    select: { classId: true, date: true },
  });
  const have = new Set(existing.map((s) => `${s.classId}|${s.date.getTime()}`));

  const toCreate: { classId: string; date: Date; status: "UPCOMING"; orgId: string | null }[] = [];
  for (const c of classes) {
    for (const date of dueDates(c, monthStart, today)) {
      if (!have.has(`${c.id}|${date.getTime()}`)) {
        toCreate.push({ classId: c.id, date, status: "UPCOMING", orgId: c.orgId });
      }
    }
  }
  if (toCreate.length) {
    await prisma.classSession.createMany({ data: toCreate, skipDuplicates: true });
  }
};

// Buổi này xoá đi có bị ensureDueSessions sinh lại không? (cùng điều kiện với hàm trên)
export const isRegenerated = async (sessionId: string) => {
  const now = vnNow();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const s = await prisma.classSession.findFirst({
    where: {
      id: sessionId,
      class: {
        OR: [{ endDate: null }, { endDate: { gte: toVietnamMidnightUTC(today) } }],
        students: { some: { isStudying: true } },
      },
    },
    select: { date: true, class: { select: { date: true, endDate: true } } },
  });
  return (
    !!s &&
    dueDates(s.class, new Date(now.getFullYear(), now.getMonth(), 1), today).some(
      (d) => d.getTime() === s.date.getTime()
    )
  );
};
