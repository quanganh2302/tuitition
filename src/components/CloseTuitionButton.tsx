"use client";

import { useFormState } from "react-dom";
import { useEffect, useRef } from "react";
import { toast } from "react-toastify";
import { useTranslations } from "next-intl";
import { useRouter, useSearchParams } from "next/navigation";
import { closeMonthlyTuition } from "@/lib/actions";

// Nút chốt học phí — chốt tháng đang lọc ở MonthFilter (?month=YYYY-MM), không lọc → tháng hiện tại.
// Chỉ sinh khoản cho HV/lớp chưa chốt tháng đó.
const CloseTuitionButton = () => {
  const t = useTranslations("Dashboard");
  const tt = useTranslations("Tuition");
  const [state, formAction] = useFormState(closeMonthlyTuition, {
    success: false,
    error: false,
    message: "",
  });
  const router = useRouter();
  const picked = /^(\d{4})-(\d{2})$/.exec(useSearchParams().get("month") ?? "");
  const now = new Date();
  const year = picked ? Number(picked[1]) : now.getFullYear();
  const month = picked ? Number(picked[2]) : now.getMonth() + 1;
  const diff = year * 12 + month - (now.getFullYear() * 12 + now.getMonth() + 1); // 0 = tháng này, >0 = tương lai

  // router/t đổi tham chiếu sau router.refresh() → effect chạy lại; mỗi kết quả chỉ xử lý 1 lần.
  const handled = useRef(state);

  useEffect(() => {
    if (handled.current === state) return;
    handled.current = state;
    if (state.success) {
      toast.success((state as any).message || t("close_tuition_done"));
      router.refresh();
    } else if (state.error) {
      toast.error((state as any).message || t("close_tuition_failed"));
    }
  }, [state, router, t]);

  const onClick = () => {
    // Tháng chưa kết thúc → buổi dạy sau khi chốt sẽ không tự vào khoản này.
    if (diff === 0 && !window.confirm(tt("close_current_confirm", { month, year: String(year) }))) return;
    formAction({ year, month });
  };

  return (
    <button
      onClick={onClick}
      disabled={diff > 0}
      className="disabled:opacity-50 px-3 py-1.5 rounded-md bg-lucasYellow text-sm font-medium whitespace-nowrap"
    >
      {tt("close_month", { month, year: String(year) })}
    </button>
  );
};

export default CloseTuitionButton;
