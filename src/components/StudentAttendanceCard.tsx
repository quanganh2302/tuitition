import prisma from "@/lib/prisma";
import { toVietnamMidnightUTC, vnNow } from "@/lib/utils";
import { getTranslations } from "next-intl/server";

const StudentAttendanceCard = async ({ id }: { id: string }) => {
  const t = await getTranslations("Dashboard");
  const attendance = await prisma.attendance.findMany({
    where: {
      studentId: id,
      createdAt: {
        gte: toVietnamMidnightUTC(new Date(vnNow().getFullYear(), 0, 1)),
      },
    },
  });

  const totalDays = attendance.length;
  const presentDays = attendance.filter(
    (day) => day.status === "PRESENT"
  ).length;
  const percentage = (presentDays / totalDays) * 100;
  return (
    <div className="">
      <h1 className="text-xl font-semibold">{percentage || "-"}%</h1>
      <span className="text-sm text-gray-400">{t("attendance")}</span>
    </div>
  );
};

export default StudentAttendanceCard;
