"use client";

import { deleteClass, deleteClassSession, deleteParent, deleteStudent, deleteTeacher } from "@/lib/actions";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { lazy, Suspense, useState } from "react";
import type { FormContainerProps } from "./FormContainer";
import FormDialog, { focusRing } from "./forms/ui/FormDialog";
import useFormAction from "./forms/ui/useFormAction";

const deleteAction = {
  teacher: deleteTeacher,
  student: deleteStudent,
  parent: deleteParent,
  class: deleteClass,
  lesson: deleteClassSession,
};

const forms = {
  teacher: lazy(() => import("./forms/TeacherForm")),
  student: lazy(() => import("./forms/StudentForm")),
  parent: lazy(() => import("./forms/ParentForm")),
  class: lazy(() => import("./forms/ClassForm")),
  lesson: lazy(() => import("./forms/LessonForm")),
};

function DeleteForm({ table, id, setOpen }: {
  table: FormContainerProps["table"];
  id: string | number;
  setOpen: (open: boolean) => void;
}) {
  const t = useTranslations("Forms");
  const tc = useTranslations("Common");
  const item = t(`items.${table}`);
  const { submit, pending, error } = useFormAction(deleteAction[table], t("deleted", { item }), setOpen);
  return (
    <FormDialog
      compact danger title={t("delete_title", { item })} description={t("irreversible")}
      submitLabel={tc("delete")} onClose={() => setOpen(false)} pending={pending} error={error}
      onSubmit={(event) => {
        event.preventDefault();
        submit(new FormData(event.currentTarget));
      }}
    >
      <input type="hidden" name="id" value={id} />
      <p>{t("delete_confirm", { item })}</p>
    </FormDialog>
  );
}

export default function FormModal({
  table, type, data, id, relatedData, plain,
}: FormContainerProps & { relatedData: any }) {
  const [open, setOpen] = useState(false);
  const t = useTranslations("Forms");
  const Form = forms[table];
  const title = type === "delete"
    ? t("delete_title", { item: t(`items.${table}`) })
    : table === "lesson" ? t("attendance_title") : t(`${table}_${type}`);
  const bgColor = plain ? "" : type === "create" ? "bg-lucasYellow"
    : type === "update" ? "bg-lucasSky" : "bg-lucasPurple";

  return (
    <>
      <button
        type="button" aria-label={title} title={title} aria-haspopup="dialog"
        className={`${focusRing} flex h-10 w-10 items-center justify-center rounded-full hover:brightness-95 ${bgColor}`}
        onClick={(event) => {
          event.currentTarget.focus();
          setOpen(true);
        }}
      >
        <Image src={`/${type}.png`} alt="" width={18} height={18} />
      </button>
      {open && (type === "delete" ? (
        id != null && <DeleteForm table={table} id={id} setOpen={setOpen} />
      ) : (
        <Suspense fallback={
          <FormDialog title={title} description={t("attendance_loading")} disabled
            onClose={() => setOpen(false)} submitLabel={t("attendance_loading")}>
            <div role="status" className="h-16 animate-pulse rounded-xl bg-slate-100" />
          </FormDialog>
        }>
          <Form type={type} data={data} relatedData={relatedData} setOpen={setOpen} />
        </Suspense>
      ))}
    </>
  );
}
