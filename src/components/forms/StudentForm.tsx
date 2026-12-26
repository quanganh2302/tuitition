"use client";

import { createStudent, updateStudent } from "@/lib/actions";
import { StudentSchema, studentSchema } from "@/lib/formValidationSchemas";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { useId, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import InputField, { checkRow, checkStyle, FieldErrorText, Segments, SexField, TeacherSelect } from "../InputField";
import AvatarUpload, { Photo } from "./ui/AvatarUpload";
import FormDialog, { Section } from "./ui/FormDialog";
import RelationList, { selectedIds } from "./ui/RelationList";
import useFormAction from "./ui/useFormAction";

export default function StudentForm({ type, data, setOpen, relatedData }: {
  type: "create" | "update";
  data?: Partial<StudentSchema>;
  setOpen: (open: boolean) => void;
  relatedData?: any;
}) {
  const t = useTranslations("Forms");
  const tc = useTranslations("Common");
  const { register, control, handleSubmit, formState: { errors } } = useForm<StudentSchema>({
    resolver: zodResolver(studentSchema),
    defaultValues: {
      sex: data?.sex ?? "MALE",
      lessonType: data?.lessonType ?? "CENTER",
      classes: selectedIds(data?.classes),
    },
  });
  const { submit, pending, error } = useFormAction(
    type === "create" ? createStudent : updateStudent,
    t(type === "create" ? "toast_student_created" : "toast_student_updated"),
    setOpen
  );
  const [img, setImg] = useState<Photo>();
  const studyingId = useId();
  const { classes, teachers } = relatedData;
  // Undefined tells the action to keep the current photo.
  const onSubmit = handleSubmit((formData) => submit({ ...formData, avatar: img?.secure_url }));

  return (
    <FormDialog noValidate title={t(`student_${type}`)} description={t("student_desc")}
      onClose={() => setOpen(false)} submitLabel={tc(type)} pending={pending} error={error}
      onSubmit={onSubmit}>
      {data && <input type="hidden" {...register("id")} defaultValue={data.id} />}
      <Section title={t("section_personal")}>
        <AvatarUpload src={img?.secure_url ?? data?.avatar} onUpload={setImg} />
        <InputField label={t("student_name")} required {...register("studentName")}
          defaultValue={data?.studentName} error={errors.studentName} autoComplete="name" />
        <Controller control={control} name="sex" render={({ field }) => (
          <SexField field={field} error={errors.sex} />
        )} />
        <InputField label={tc("phone")} type="tel" {...register("phone")}
          defaultValue={data?.phone} error={errors.phone} autoComplete="tel" />
        <InputField label={tc("address")} required {...register("address")}
          defaultValue={data?.address} error={errors.address} autoComplete="street-address" />
      </Section>
      <Section title={t("section_class")}>
        <InputField label={t("tuition_per_session")} money required {...register("tuition")}
          defaultValue={data?.tuition?.toString() ?? ""} error={errors.tuition} />
        <Controller control={control} name="lessonType" render={({ field }) => (
          <Segments label={t("lesson_type")} name={field.name} value={field.value}
            onChange={field.onChange} inputRef={field.ref} error={errors.lessonType}
            options={[
              { value: "CENTER", label: t("lesson_type_center") },
              { value: "HOME", label: t("lesson_type_home") },
            ]} />
        )} />
        {teachers && (
          <TeacherSelect label={t("owner_teacher")} teachers={teachers} placeholder={t("select_teacher")}
            {...register("ownerTeacherId")} defaultValue={data?.ownerTeacherId} error={errors.ownerTeacherId} />
        )}
        <div className="self-end">
          <label htmlFor={studyingId} className={checkRow}>
            <input id={studyingId} type="checkbox" {...register("isStudying")} className={checkStyle}
              defaultChecked={data?.isStudying ?? false} aria-invalid={!!errors.isStudying}
              aria-describedby={errors.isStudying ? `${studyingId}-error` : undefined} />
            {t("is_studying")}
          </label>
          <FieldErrorText id={`${studyingId}-error`} error={errors.isStudying} />
        </div>
        <Controller control={control} name="classes" render={({ field, fieldState }) => (
          <RelationList label={t("find_classes")} items={classes} field={field} error={fieldState.error} />
        )} />
      </Section>
    </FormDialog>
  );
}
