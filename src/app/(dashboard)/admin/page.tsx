import Announcements from "@/components/Announcements";
import AttendanceChartContainer from "@/components/AttendanceChartContainer";
import CountChartContainer from "@/components/CountChartContainer";
import EventCalendarContainer from "@/components/EventCalendarContainer";
import FinanceChartContainer from "@/components/FinanceChartContainer";
import UserCard from "@/components/UserCard";
import RevenueCard from "@/components/RevenueCard";
import Skeleton from "@/components/Skeleton";
import WeatherCard from "@/components/WeatherCard";
import prisma from "@/lib/prisma";
import { getScope } from "@/lib/scope";
import { isSoloAdmin } from "@/lib/solo";
import { computeSoloIncome } from "@/lib/finance";
import { dailyThemedBgImage, vnNow } from "@/lib/utils";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";

// Hàng thẻ trên: tách riêng để nằm trong <Suspense>, không chặn khung trang.
const TopCards = async () => {
  // Solo = admin CÓ hồ sơ Teacher + là GV duy nhất (D1). Center admin → dashboard tổng.
  const { userId, orgId } = getScope();
  const isSolo = await isSoloAdmin(userId);
  const t = await getTranslations("Dashboard");

  let myStudents = 0;
  let income = 0;
  if (isSolo && userId) {
    const now = vnNow();
    myStudents = await prisma.student.count({ where: { ownerTeacherId: userId } });
    const inc = await computeSoloIncome(
      userId,
      now.getFullYear(),
      now.getMonth() + 1,
      orgId ?? undefined
    );
    income = inc.total;
  }

  return isSolo ? (
      <>
        <WeatherCard />
        <div
          className="relative overflow-hidden rounded-2xl bg-lucasPurple bg-cover bg-center p-4 flex-1 min-w-[130px] flex flex-col justify-center"
          style={{ backgroundImage: `url(${dailyThemedBgImage("musiclesson")})` }}
        >
          <div className="absolute inset-0 z-0 bg-black/20" />
          <div className="relative z-10 text-white">
            <h1 className="text-2xl font-semibold">{myStudents}</h1>
            <h2 className="text-sm font-medium text-white/70 mt-2">{t("solo_my_students")}</h2>
          </div>
        </div>
        <div
          className="relative overflow-hidden rounded-2xl bg-lucasYellow bg-cover bg-center p-4 flex-1 min-w-[130px] flex flex-col justify-center"
          style={{ backgroundImage: `url(${dailyThemedBgImage("dollarbills")})` }}
        >
          <div className="absolute inset-0 z-0 bg-black/20" />
          <div className="relative z-10 text-white">
            <h1 className="text-2xl font-semibold">{income.toLocaleString("vi-VN")}₫</h1>
            <h2 className="text-sm font-medium text-white/70 mt-2">{t("solo_income")}</h2>
          </div>
        </div>
      </>
    ) : (
      <>
        <UserCard type="admin" />
        <UserCard type="teacher" />
        <UserCard type="student" />
        <RevenueCard />
      </>
    );
};

const TopCardsSkeleton = () => (
  <>
    {[0, 1, 2, 3].map((i) => (
      <Skeleton key={i} className="h-36 flex-1 min-w-[130px]" />
    ))}
  </>
);

// Trang chỉ dựng khung; mỗi khối tự tải số liệu trong <Suspense> riêng nên hiện dần.
const AdminPage = ({
  searchParams,
}: {
  searchParams: { [keys: string]: string | undefined };
}) => {
  const week = Number(searchParams.week) || 0;
  const year = Number(searchParams.year) || 0;
  const month = Number(searchParams.month) || 0;

  return (
    <div className="p-4 flex gap-4 flex-col lg:flex-row">
      {/* LEFT */}
      <div className="w-full lg:w-2/3 flex flex-col gap-8">
        {/* HÀNG THẺ TRÊN — solo: thời tiết + HS/thu nhập của tôi; center: tổng quan trung tâm */}
        <div className="flex gap-4 justify-between flex-wrap">
          <Suspense fallback={<TopCardsSkeleton />}>
            <TopCards />
          </Suspense>
        </div>
        {/* MIDDLE CHARTS */}
        <div className="flex gap-4 flex-col lg:flex-row">
          {/* COUNT CHART */}
          <div className="w-full lg:w-1/3 h-[450px]">
            <Suspense fallback={<Skeleton className="w-full h-full" />}>
              <CountChartContainer month={month} />
            </Suspense>
          </div>
          {/* ATTENDANCE CHART */}
          <div className="w-full lg:w-2/3 h-[450px]">
            <Suspense fallback={<Skeleton className="w-full h-full" />}>
              <AttendanceChartContainer week={week} />
            </Suspense>
          </div>
        </div>
        {/* BOTTOM CHART */}
        <div className="w-full h-[500px]">
          <Suspense fallback={<Skeleton className="w-full h-full" />}>
            <FinanceChartContainer year={year} />
          </Suspense>
        </div>
      </div>
      {/* RIGHT */}
      <div className="w-full lg:w-1/3 flex flex-col gap-8">
        <Suspense fallback={<Skeleton className="h-80" />}>
          <EventCalendarContainer />
        </Suspense>
        <Suspense fallback={<Skeleton className="h-64" />}>
          <Announcements />
        </Suspense>
      </div>
    </div>
  );
};

export default AdminPage;
