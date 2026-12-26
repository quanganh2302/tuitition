"use client";

import { useTranslations } from "next-intl";
import { useEffect } from "react";

// Lỗi khi tải 1 trang trong dashboard: giữ menu, cho thử lại thay vì màn trắng.
const DashboardError = ({ error, reset }: { error: Error; reset: () => void }) => {
  const t = useTranslations("Common");
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <div className="flex-1 flex flex-col items-center justify-center gap-3 p-6 text-center">
      <h1 className="text-lg font-semibold">{t("error_title")}</h1>
      <p className="text-sm text-gray-500">{t("error_hint")}</p>
      <button onClick={reset} className="px-4 py-2 rounded-md bg-lucasYellow text-sm font-medium">
        {t("retry")}
      </button>
    </div>
  );
};

export default DashboardError;
