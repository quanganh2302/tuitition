import { getTranslations } from "next-intl/server";
import Link from "next/link";

const DashboardNotFound = async () => {
  const t = await getTranslations("Common");
  return (
    <div className="flex-1 flex flex-col items-center justify-center gap-3 p-6 text-center">
      <h1 className="text-lg font-semibold">{t("not_found_title")}</h1>
      <p className="text-sm text-gray-500">{t("not_found_hint")}</p>
      <Link href="/" className="px-4 py-2 rounded-md bg-lucasYellow text-sm font-medium">
        {t("back_home")}
      </Link>
    </div>
  );
};

export default DashboardNotFound;
