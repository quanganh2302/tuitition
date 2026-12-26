"use client";

import { createParent, updateParent } from "@/lib/actions";
import { parentSchema, ParentSchema } from "@/lib/formValidationSchemas";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { Controller, useForm } from "react-hook-form";
import InputField, { SexField } from "../InputField";
import FormDialog, { Section } from "./ui/FormDialog";
import RelationList, { selectedIds } from "./ui/RelationList";
import useFormAction from "./ui/useFormAction";

export default function ParentForm({ type, data, setOpen, relatedData }: {
  type: "create" | "update";
  data?: Partial<ParentSchema>;
  setOpen: (open: boolean) => void;
  relatedData?: any;
}) {
  const t = useTranslations("Forms");
  const tc = useTranslations("Common");
  const { register, control, handleSubmit, formState: { errors } } = useForm<ParentSchema>({
    resolver: zodResolver(parentSchema),
    defaultValues: { sex: data?.sex ?? "MALE", students: selectedIds(data?.students) },
  });
  const { submit, pending, error } = useFormAction(
    type === "create" ? createParent : updateParent,
    t(type === "create" ? "toast_parent_created" : "toast_parent_updated"),
    setOpen
  );

  return (
    <FormDialog noValidate title={t(`parent_${type}`)} description={t("parent_desc")}
      onClose={() => setOpen(false)} submitLabel={tc(type)} pending={pending} error={error}
      onSubmit={handleSubmit(submit)}>
      {data && <input type="hidden" {...register("id")} defaultValue={data.id} />}
      <Section title={t("section_personal")}>
        <InputField label={t("parent_name")} required {...register("parentName")}
          defaultValue={data?.parentName} error={errors.parentName} autoComplete="name" />
        <InputField label={tc("phone")} type="tel" {...register("phone")}
          defaultValue={data?.phone} error={errors.phone} autoComplete="tel" />
        <Controller control={control} name="sex" render={({ field }) => (
          <SexField field={field} error={errors.sex} />
        )} />
      </Section>
      <Section title={t("linked_students")}>
        <Controller control={control} name="students" render={({ field, fieldState }) => (
          <RelationList label={t("find_students")} items={relatedData?.students} field={field} error={fieldState.error} />
        )} />
      </Section>
    </FormDialog>
  );
}
