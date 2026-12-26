"use client";

import FormDialog, { focusRing, Section } from "./forms/ui/FormDialog";
import { useActionError } from "./forms/ui/useFormAction";
import InputField from "./InputField";
import { recordGroupSession } from "@/lib/actions";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "react-toastify";

// Ghi 1 buổi LỚP NHÓM: nhập ngày + số HS → tự tính tiền (base + (SS−1)×rate), sửa tay được.
const GroupSessionForm = ({
  classId,
  className,
  base,
  rate,
}: {
  classId: string;
  className: string;
  base: number;
  rate: number;
}) => {
  const t = useTranslations("GroupSession");
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [date, setDate] = useState(() => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }));
  const [headcount, setHeadcount] = useState("1");
  const [pay, setPay] = useState(String(base));
  const [edited, setEdited] = useState(false);
  const [busy, setBusy] = useState(false);

  const computed = base + Math.max(0, Number(headcount) - 1) * rate;
  useEffect(() => {
    if (!edited) setPay(String(computed));
  }, [computed, edited]);

  const translate = useActionError();
  const submit = async () => {
    setBusy(true);
    try {
      const res = await recordGroupSession(
        { success: false, error: false },
        { classId, date, headcount: Number(headcount), pay: edited ? Number(pay) : undefined }
      );
      if (res.success) {
        toast(t("saved"));
        setOpen(false);
        setEdited(false);
        router.refresh();
      } else {
        toast.error(translate("message" in res ? res.message : undefined));
      }
    } catch {
      toast.error(t("failed"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <button
        type="button" aria-haspopup="dialog" aria-label={t("title", { name: className })}
        onClick={(event) => { event.currentTarget.focus(); setOpen(true); }}
        className={`${focusRing} min-h-10 whitespace-nowrap rounded-xl bg-lucasSky px-3 text-sm font-medium text-slate-900 hover:brightness-95`}
      >
        {t("record")}
      </button>
      {open && (
        <FormDialog title={t("title", { name: className })} description={t("description")}
          onClose={() => setOpen(false)} pending={busy} submitLabel={t("save")}
          onSubmit={(event) => { event.preventDefault(); submit(); }}>
          <Section title={t("details")}>
            <InputField type="date" label={t("date")} required value={date}
              onChange={(event) => setDate(event.target.value)} />
            <InputField type="number" label={t("headcount")} required min={0} inputMode="numeric"
              value={headcount} onChange={(event) => setHeadcount(event.target.value)} />
            <div className="sm:col-span-2">
              <InputField money required label={t("pay")} helper={t("auto_hint")} min={0} value={pay}
                onChange={(event) => {
                  setEdited(true);
                  setPay(event.target.value);
                }} />
            </div>
          </Section>
        </FormDialog>
      )}
    </>
  );
};

export default GroupSessionForm;
