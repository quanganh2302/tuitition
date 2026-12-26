// Dựng lại "Trung tâm Demo" (tài khoản dùng thử công khai, chỉ xem) với dữ liệu giả của 12 tháng gần nhất.
// Chỉ đụng dữ liệu của org có publicMetadata.demo = true. Chạy lại bất kỳ lúc nào để làm mới + đặt lại mật khẩu:
//   node --env-file=.env -r ts-node/register/transpile-only prisma/seed-demo.ts
//   (cần TS_NODE_COMPILER_OPTIONS='{"module":"CommonJS","moduleResolution":"node"}')
import { createClerkClient } from "@clerk/backend";
import type { Day } from "@prisma/client";
import prisma from "../src/lib/prisma";
import { generateMonthlyTuition } from "../src/lib/finance";
import { weekdayOccurrences } from "../src/lib/scheduling";
import { normalizeVN } from "../src/lib/utils";

// Mật khẩu này CÔNG KHAI: hiện trên thẻ dự án của kat-solutions.net.
const DEMO_PASSWORD = "KatDemo2026";
const clerk = createClerkClient({ secretKey: process.env.CLERK_SECRET_KEY });

const upsertUser = async (username: string, firstName: string) => {
  const { data } = await clerk.users.getUserList({ username: [username] });
  const user = data[0] ?? (await clerk.users.createUser({ username, firstName, password: DEMO_PASSWORD, skipPasswordChecks: true, publicMetadata: { demo: true } }));
  if (user.publicMetadata.demo !== true) throw new Error(`${username} đã tồn tại và không phải tài khoản demo`);
  return user;
};

const teachers = [
  { username: "demo-giaovien", teacherName: "Nguyễn Minh Anh", sex: "FEMALE", subject: "Tiếng Anh" },
  { username: "demo-gv-toan", teacherName: "Trần Quốc Bảo", sex: "MALE", subject: "Toán" },
  { username: "demo-gv-ve", teacherName: "Lê Thu Hà", sex: "FEMALE", subject: "Vẽ, Piano" },
] as const;

const studentNames = [
  "Phạm Gia Hân", "Đỗ Minh Khôi", "Vũ Bảo Ngọc", "Hoàng Đức Anh", "Bùi Khánh Linh", "Ngô Tuấn Kiệt",
  "Đặng Phương Thảo", "Lý Nhật Minh", "Mai Thanh Trúc", "Trịnh Hải Nam", "Phan Ngọc Diệp", "Dương Gia Bảo",
  "Hồ Quỳnh Chi", "Võ Hoàng Long", "Tạ Minh Châu", "Đinh Anh Thư", "Cao Thiên Phúc", "Lương Hà My",
];

// Học viên thứ i vào học từ tháng thứ mấy (0 = tháng đầu của 12 tháng), để doanh thu tăng dần.
const joinMonth = [0, 0, 2, 4, 7, 0, 3, 8, 0, 1, 5, 9, 1, 2, 6, 9, 3, 7];

// [tên lớp, giáo viên, loại, thứ, giờ, học viên, màu]
const classes: [string, number, "CENTER" | "PRIVATE", Day, string, string, number[], string?][] = [
  ["Tiếng Anh cơ bản", 0, "CENTER", "SATURDAY", "09:00", "10:30", [0, 1, 2, 3, 4]],
  ["Tiếng Anh giao tiếp", 0, "CENTER", "WEDNESDAY", "18:00", "19:30", [5, 6, 7]],
  ["Tiếng Anh 1-1 Gia Hân", 0, "PRIVATE", "TUESDAY", "17:30", "18:30", [0], "sky"],
  ["Tiếng Anh 1-1 Tuấn Kiệt", 0, "PRIVATE", "THURSDAY", "19:00", "20:00", [5], "pink"],
  ["Toán tư duy", 1, "CENTER", "SUNDAY", "14:00", "15:30", [8, 9, 10, 11]],
  ["Toán 1-1 Hải Nam", 1, "PRIVATE", "MONDAY", "18:00", "19:00", [9], "green"],
  ["Vẽ thiếu nhi", 2, "CENTER", "SATURDAY", "15:00", "16:30", [12, 13, 14, 15]],
  ["Piano 1-1 Thiên Phúc", 2, "PRIVATE", "FRIDAY", "17:30", "18:30", [16], "yellow"],
  ["Piano 1-1 Hà My", 2, "PRIVATE", "MONDAY", "19:00", "20:00", [17], "sky"],
];

async function main() {
  const admin = await upsertUser("demo-admin", "Quản trị Demo");
  const teacherUser = await upsertUser("demo-giaovien", "Nguyễn Minh Anh");

  const memberships = await clerk.users.getOrganizationMembershipList({ userId: admin.id });
  const org = memberships.data[0]?.organization
    ?? (await clerk.organizations.createOrganization({ name: "Trung tâm Demo", createdBy: admin.id, publicMetadata: { orgType: "center", demo: true } }));
  if (org.publicMetadata?.demo !== true) throw new Error("Org không phải org demo, dừng để không xoá nhầm dữ liệu");
  const orgId = org.id;
  if (!memberships.data[0] || !(await clerk.users.getOrganizationMembershipList({ userId: teacherUser.id })).totalCount) {
    await clerk.organizations.createOrganizationMembership({ organizationId: orgId, userId: teacherUser.id, role: "org:member" });
  }
  // Đặt lại mật khẩu phòng khi có người đổi; không cho tự xoá tài khoản / tạo org.
  for (const [user, role] of [[admin, "admin"], [teacherUser, "teacher"]] as const) {
    await clerk.users.updateUser(user.id, {
      password: DEMO_PASSWORD, skipPasswordChecks: true, deleteSelfEnabled: false, createOrganizationEnabled: false,
      publicMetadata: { role, orgId, demo: true },
    } as Parameters<typeof clerk.users.updateUser>[1]);
  }

  await prisma.$transaction([
    prisma.monthlyTuition.deleteMany({ where: { orgId } }),
    prisma.classSession.deleteMany({ where: { orgId } }), // kéo theo Attendance
    prisma.class.deleteMany({ where: { orgId } }),
    prisma.student.deleteMany({ where: { orgId } }),
    prisma.parent.deleteMany({ where: { orgId } }),
    prisma.teacher.deleteMany({ where: { orgId } }),
  ]);

  const teacherIds = teachers.map((t, i) => (i === 0 ? teacherUser.id : t.username));
  await prisma.teacher.createMany({
    data: teachers.map((t, i) => ({
      ...t, id: teacherIds[i], orgId, searchName: normalizeVN(t.teacherName),
      privateRatePerSession: 200_000, centerBasePerSession: 150_000, centerRatePerStudent: 30_000,
    })),
  });

  const parentIds = Array.from({ length: 6 }, (_, i) => `demo-ph-${i + 1}`);
  await prisma.parent.createMany({
    data: parentIds.map((id, i) => {
      const parentName = `Phụ huynh em ${studentNames[i * 3]}`;
      return { id, orgId, parentName, searchName: normalizeVN(parentName), sex: i % 2 ? "MALE" as const : "FEMALE" as const };
    }),
  });

  const studentIds = studentNames.map((_, i) => `demo-hs-${String(i + 1).padStart(2, "0")}`);
  await prisma.student.createMany({
    data: studentNames.map((studentName, i) => {
      const inCenter = classes.some(([, , type, , , , list]) => type === "CENTER" && list.includes(i));
      return {
        id: studentIds[i], username: studentIds[i], orgId, studentName, searchName: normalizeVN(studentName),
        address: "Hà Nội", isStudying: true, sex: i % 2 ? "MALE" as const : "FEMALE" as const,
        tuition: inCenter ? 150_000 : 300_000, lessonType: inCenter ? "CENTER" as const : "HOME" as const,
        ownerTeacherId: teacherIds[classes.find(([, , , , , , list]) => list.includes(i))![1]],
        parentId: i % 3 === 0 ? parentIds[i / 3] : null,
      };
    }),
  });

  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth() - 11, 1);
  const joinDate = joinMonth.map((m) => new Date(now.getFullYear(), now.getMonth() - 11 + m, 1));
  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  let n = 0;
  for (const [className, teacher, type, date, from, to, list, color] of classes) {
    const { id: classId } = await prisma.class.create({
      data: {
        orgId, className, searchName: normalizeVN(className), type, date, teacherId: teacherIds[teacher], color,
        startTime: new Date(`2025-01-01T${from}:00Z`), endTime: new Date(`2025-01-01T${to}:00Z`),
        students: { connect: list.map((i) => ({ id: studentIds[i] })) },
      },
    });
    const sessions = await prisma.classSession.createManyAndReturn({
      data: weekdayOccurrences(date, start, yesterday)
        .filter((d) => list.some((i) => d >= joinDate[i]))
        .map((d) => ({ classId, orgId, date: d, status: "TAUGHT" as const, taughtById: teacherIds[teacher] })),
    });
    await prisma.attendance.createMany({
      data: sessions.flatMap((s) => list.filter((i) => s.date >= joinDate[i]).map((i) => ({ classSessionId: s.id, studentId: studentIds[i], status: ++n % 9 === 0 ? "ABSENT" as const : "PRESENT" as const }))),
    });
  }

  // Chốt học phí 11 tháng trước; tháng gần nhất để vài khoản chưa đóng cho có thông báo.
  for (let back = 11; back >= 1; back--) {
    const d = new Date(now.getFullYear(), now.getMonth() - back, 1);
    const period = { year: d.getFullYear(), month: d.getMonth() + 1 };
    await generateMonthlyTuition(period.year, period.month, undefined, orgId);
    await prisma.monthlyTuition.updateMany({
      where: { orgId, ...period, ...(back === 1 ? { studentId: { notIn: [1, 6, 9, 13].map((i) => studentIds[i]) } } : {}) },
      data: { paidStatus: "PAID" },
    });
  }
  console.log("Demo OK", {
    orgId, students: await prisma.student.count({ where: { orgId } }), classes: await prisma.class.count({ where: { orgId } }),
    sessions: await prisma.classSession.count({ where: { orgId } }), tuition: await prisma.monthlyTuition.count({ where: { orgId } }),
  });
}

main().catch((e) => { console.error(e.errors ?? e); process.exitCode = 1; }).finally(() => prisma.$disconnect());
