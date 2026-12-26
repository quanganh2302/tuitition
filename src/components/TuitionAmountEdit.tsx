"use client";

import { useFormState } from "react-dom";
import { useEffect, useRef, useState } from "react";
import { toast } from "react-toastify";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import FormDialog, { focusRing } from "./forms/ui/FormDialog";
import { useActionError } from "./forms/ui/useFormAction";
import InputField from "./InputField";
import Image from "next/image";
import { updateMonthlyTuitionAmount } from "@/lib/actions";

// Sửa tay số tiền của 1 khoản học phí đã chốt (chốt học phí không tự tính lại khoản đã tồn tại).
// label: hiện nút chữ thay cho icon (dùng cho cảnh báo buổi phát sinh, amount = số tiền gợi ý).
const TuitionAmountEdit = ({
  id,
  amount,
  label,
}: {
  id: string;
  amount: number;
  label?: string;
}) => {
  const t = useTranslations("Common");
  const tt = useTranslations("Tuition");
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState(String(amount)); // giữ chuỗi: Number("-") làm mất dấu trừ
  const [state, formAction] = useFormState(updateMonthlyTuitionAmount, {
    success: false,
    error: false,
  });
  const router = useRouter();
  const translate = useActionError();

  // router/t đổi tham chiếu sau router.refresh() → effect chạy lại; mỗi kết quả chỉ xử lý 1 lần.
  const handled = useRef(state);

  useEffect(() => {
    if (handled.current === state) return;
    handled.current = state;
    if (state.success) {
      toast(tt("updated"));
      setOpen(false);
      router.refresh();
    } else if (state.error) {
      toast.error(translate("message" in state ? state.message : undefined));
    }
  }, [state, router, tt, translate]);

  return (
    <>
      <button
        type="button" aria-haspopup="dialog" aria-label={label ?? tt("edit_title")}
        onClick={(event) => {
          event.currentTarget.focus();
          setValue(String(amount));
          setOpen(true);
        }}
        className={`${focusRing} min-h-10 ${label
          ? "rounded text-left max-lg:text-right text-sm text-red-700 underline underline-offset-2"
          : "flex w-10 items-center justify-center rounded-full bg-lucasSky hover:brightness-95"}`}
      >
        {label ?? <Image src="/update.png" alt="" width={18} height={18} />}
      </button>
      {open && (
        <FormDialog compact title={tt("edit_title")} description={tt("edit_desc")}
          onClose={() => setOpen(false)} action={formAction} submitLabel={t("save")}>
          <input type="hidden" name="id" value={id} />
          <InputField label={tt("amount_label")} money required name="totalAmount" min={0}
            value={value} onChange={(event) => setValue(event.target.value)} />
        </FormDialog>
      )}
    </>
  );
};

export default TuitionAmountEdit;
