"use client";

import { createTeacher, updateTeacher, requestTeacherLimit } from "@/lib/actions";
import { TeacherSchema, teacherSchema } from "@/lib/formValidationSchemas";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "react-toastify";
import InputField, { SexField } from "../InputField";
import AvatarUpload, { Photo } from "./ui/AvatarUpload";
import FormDialog, { secondaryButton, Section } from "./ui/FormDialog";
import useFormAction, { useActionError } from "./ui/useFormAction";

export default function TeacherForm({ type, data, setOpen }: {
  type: "create" | "update";
  data?: Partial<TeacherSchema>;
  setOpen: (open: boolean) => void;
  relatedData?: any;
}) {
  const t = useTranslations("Forms");
  const tc = useTranslations("Common");
  const { register, control, handleSubmit, formState: { errors } } = useForm<TeacherSchema>({
    resolver: zodResolver(teacherSchema),
    defaultValues: { sex: data?.sex ?? "MALE" },
  });
  const { submit, pending, error, limitHit } = useFormAction(
    type === "create" ? createTeacher : updateTeacher,
    t(type === "create" ? "toast_teacher_created" : "toast_teacher_updated"),
    setOpen
  );
  const [img, setImg] = useState<Photo>();
  const [reqBusy, setReqBusy] = useState(false);
  const [reqDone, setReqDone] = useState(false);
  const translate = useActionError();

  const sendUpgradeRequest = async () => {
    setReqBusy(true);
    try {
      const res = await requestTeacherLimit();
      if (res.success) setReqDone(true);
      else toast.error(translate(res.message));
    } catch {
      toast.error(tc("error_generic"));
    } finally {
      setReqBusy(false);
    }
  };

  const onSubmit = handleSubmit((formData) => {
    submit({ ...formData, avatar: img?.secure_url ?? data?.avatar });
  });

  return (
    <FormDialog noValidate title={t(`teacher_${type}`)} description={t("teacher_desc")}
      onClose={() => setOpen(false)} submitLabel={tc(type)} pending={pending}
      disabled={limitHit} error={limitHit ? undefined : error} onSubmit={onSubmit}>
      {data && <input type="hidden" {...register("id")} defaultValue={data.id} />}
      {limitHit && (
        <div role="alert" ref={(node) => node?.scrollIntoView({ block: "nearest" })}
          className="space-y-2 rounded-xl border border-amber-400 bg-lucasYellowLight p-4 text-amber-950">
          <h3 className="font-semibold">{t("limit_title")}</h3>
          <p>{error}</p>
          <p>{t("limit_desc")}</p>
          {reqDone ? (
            <p className="font-medium text-green-800">{t("limit_requested")}</p>
          ) : (
            <button type="button" onClick={sendUpgradeRequest} disabled={reqBusy} className={secondaryButton}>
              {t(reqBusy ? "sending" : "limit_request")}
            </button>
          )}
        </div>
      )}
      <Section title={t("section_personal")}>
        <AvatarUpload src={img?.secure_url ?? data?.avatar} onUpload={setImg} />
        <InputField label={t("teacher_name")} required {...register("teacherName")}
          defaultValue={data?.teacherName} error={errors.teacherName} autoComplete="name" />
        <Controller control={control} name="sex" render={({ field }) => (
          <SexField field={field} error={errors.sex} />
        )} />
        <InputField label={tc("phone")} type="tel" {...register("phone")}
          defaultValue={data?.phone} error={errors.phone} autoComplete="tel" />
        <InputField label={t("subject")} {...register("subject")}
          defaultValue={data?.subject} error={errors.subject} />
      </Section>
      <Section title={t("section_login")}>
        <InputField label={tc("username")} required autoComplete="username" {...register("username")}
          defaultValue={data?.username} error={errors.username} helper={t("username_hint")} />
        <InputField label={tc("password")} type="password" autoComplete="new-password"
          {...register("password")} defaultValue={data?.password} error={errors.password}
          helper={t(type === "update" ? "password_keep" : "password_hint")} />
        <InputField label={tc("email")} type="email" autoComplete="email" {...register("email")}
          defaultValue={data?.email} error={errors.email} />
      </Section>
      <Section title={t("section_salary")}>
        <InputField label={t("rate_private")} money {...register("privateRatePerSession")}
          defaultValue={data?.privateRatePerSession ?? 0} error={errors.privateRatePerSession} />
        <InputField label={t("rate_center_base")} money {...register("centerBasePerSession")}
          defaultValue={data?.centerBasePerSession ?? 0} error={errors.centerBasePerSession} />
        <InputField label={t("rate_center_student")} money {...register("centerRatePerStudent")}
          defaultValue={data?.centerRatePerStudent ?? 0} error={errors.centerRatePerStudent} />
      </Section>
    </FormDialog>
  );
}
