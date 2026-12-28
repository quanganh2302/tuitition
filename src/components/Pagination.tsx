"use client";

import { ITEM_PER_PAGE } from "@/lib/settings";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";

// Cửa sổ số trang quanh trang hiện tại + luôn có trang đầu/cuối, chỗ hụt thay bằng "…".
const getPageList = (current: number, total: number): (number | "...")[] => {
  const pages: number[] = [];
  for (let i = 1; i <= total; i++) {
    if (i === 1 || i === total || Math.abs(i - current) <= 1) pages.push(i);
  }
  const result: (number | "...")[] = [];
  let prev = 0;
  for (const p of pages) {
    if (prev && p - prev > 1) result.push("...");
    result.push(p);
    prev = p;
  }
  return result;
};

const Pagination = ({ page, count }: { page: number; count: number }) => {
  const t = useTranslations("Common");
  const router = useRouter();

  const totalPages = Math.ceil(count / ITEM_PER_PAGE);
  const hasPrev = ITEM_PER_PAGE * (page - 1) > 0;
  const hasNext = ITEM_PER_PAGE * (page - 1) + ITEM_PER_PAGE < count;

  const changePage = (newPage: number) => {
    const params = new URLSearchParams(window.location.search);
    params.set("page", newPage.toString());
    // Chỉ đưa query: window.location.pathname đã có basePath, router.push thêm lần nữa là sai trang.
    router.push(`?${params}`);
  };
  return (
    // pr-20: chừa chỗ cho nút hỗ trợ nổi 56px ở góc phải dưới (SupportHub), không thì nó đè nút "Sau".
    <div className="p-4 pr-20 max-lg:pl-0 max-lg:pr-20 max-lg:gap-2 mt-auto shrink-0 flex items-center justify-between text-gray-500">
      <button
        disabled={!hasPrev}
        className="py-2 px-4 max-lg:min-h-10 max-lg:px-3 rounded-md bg-slate-200 text-xs font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
        onClick={() => {
          changePage(page - 1);
        }}
      >
        {t("prev")}
      </button>
      {/* Điện thoại: dãy số trang không đủ chỗ → chỉ hiện "trang / tổng". */}
      <span className="sm:hidden text-sm">
        {page} / {Math.max(1, totalPages)}
      </span>
      <div className="hidden sm:flex items-center gap-2 max-lg:gap-0.5 text-sm">
        {getPageList(page, totalPages).map((p, i) =>
          p === "..." ? (
            <span key={`dots-${i}`} className="px-1 text-gray-400">
              …
            </span>
          ) : (
            <button
              key={p}
              className={`px-2 max-lg:min-w-9 max-lg:min-h-10 rounded-sm ${
                page === p ? "bg-lucasSky" : ""
              }`}
              onClick={() => {
                changePage(p);
              }}
            >
              {p}
            </button>
          )
        )}
      </div>
      <button
        className="py-2 px-4 max-lg:min-h-10 max-lg:px-3 rounded-md bg-slate-200 text-xs font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
        disabled={!hasNext}
        onClick={() => {
          changePage(page + 1);
        }}
      >
        {t("next")}
      </button>
    </div>
  );
};

export default Pagination;
