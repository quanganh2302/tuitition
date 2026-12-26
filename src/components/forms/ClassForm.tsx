"use client";

import { checkTeacherConflict, createClass, updateClass } from "@/lib/actions";
import { CLASS_COLORS, DEFAULT_PRIVATE_COLOR } from "@/lib/classColors";
import { classSchema, ClassSchema } from "@/lib/formValidationSchemas";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { Dispatch, SetStateAction, useEffect, useId, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "react-toastify";
import InputField, { checkRow, checkStyle, labelStyle, Segments, TeacherSelect } from "../InputField";
import FormDialog, { Section } from "./ui/FormDialog";
import RelationList, { selectedIds } from "./ui/RelationList";
import useFormAction from "./ui/useFormAction";

const days = ["MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY", "SUNDAY"];

type Conflict = {
  id: string;
  className: string;
  startTime: string;
  endTime: string;
  endDate: string | null;
};

const ClassForm = ({
  type,
  data,
  setOpen,
  relatedData,
}: {
  type: "create" | "update";
  data?: any;
  setOpen: Dispatch<SetStateAction<boolean>>;
  relatedData?: any;
}) => {
  const tf = useTranslations("Forms");
  const tc = useTranslations("Common");
  const td = useTranslations("Days");
  const {
    register,
    control,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<ClassSchema>({
    resolver: zodResolver(classSchema),
    defaultValues: {
      type: data?.type ?? "CENTER",
      date: data?.date ?? "MONDAY",
      students: selectedIds(data?.students),
    },
  });

  const { submit, pending, error } = useFormAction<ClassSchema>(
    type === "create" ? createClass : updateClass,
    tf(type === "create" ? "toast_class_created" : "toast_class_updated"),
    setOpen
  );
  const id = useId();
  const { students, teachers } = relatedData;

  const [conflicts, setConflicts] = useState<Conflict[]>([]);
  const [override, setOverride] = useState(false);
  // Lớp nhóm theo sĩ số (D2): không roster, lưu base + rate/HS.
  const [group, setGroup] = useState<boolean>(data?.groupBasePerSession != null);
  // Màu lịch — chỉ áp cho lớp PRIVATE (lớp CENTER dùng chung 1 màu mặc định, chưa cho chọn riêng).
  const [color, setColor] = useState<string>(data?.color || DEFAULT_PRIVATE_COLOR);
  const wType = watch("type");

  // Kiểm trùng lịch dạy khi đổi thứ/giờ/GV (báo mềm, không chặn cứng).
  const wDate = watch("date");
  const wStart = watch("startTime");
  const wEnd = watch("endTime");
  const wTeacher = watch("teacherId");
  useEffect(() => {
    if (!wDate || !wStart || !wEnd) {
      setConflicts([]);
      return;
    }
    let active = true;
    const t = setTimeout(async () => {
      const res = await checkTeacherConflict({
        id: data?.id,
        teacherId: wTeacher,
        date: wDate,
        startTime: wStart,
        endTime: wEnd,
      });
      if (active) setConflicts(res.conflicts);
    }, 400);
    return () => {
      active = false;
      clearTimeout(t);
    };
  }, [wDate, wStart, wEnd, wTeacher, data?.id]);

  const onSubmit = handleSubmit((formData) => {
    if (conflicts.length > 0 && !override) {
      document.getElementById(`${id}-override`)?.focus();
      toast.error(tf("conflict"));
      return;
    }
    submit(
      group
        ? { ...formData, isGroup: true, type: "CENTER", students: [] }
        : { ...formData, color }
    );
  });

  return (
    <FormDialog noValidate title={tf(`class_${type}`)} description={tf("class_desc")}
      onClose={() => setOpen(false)} submitLabel={tc(type)} pending={pending} error={error}
      onSubmit={onSubmit}>
      {data && <input type="hidden" {...register("id")} defaultValue={data.id} />}
      <Section title={tf("class_details")}>
        <InputField label={tf("class_name")} required {...register("className")}
          defaultValue={data?.className} error={errors.className} />
        {teachers && (
          <TeacherSelect label={tf("teacher")} teachers={teachers} placeholder={tf("select_teacher")}
            {...register("teacherId")} defaultValue={data?.teacherId} error={errors.teacherId} />
        )}
        <label htmlFor={`${id}-group`} className={`${checkRow} sm:col-span-2`}>
          <input type="checkbox" id={`${id}-group`} checked={group}
            onChange={(event) => setGroup(event.target.checked)} className={checkStyle} />
          <span>
            <span className="block font-medium">{tf("group_mode")}</span>
            <span className="text-slate-600">{tf("group_hint")}</span>
          </span>
        </label>
        {group ? (
          <>
            <InputField label={tf("group_base")} money {...register("groupBasePerSession")}
              defaultValue={data?.groupBasePerSession ?? 0} error={errors.groupBasePerSession} />
            <InputField label={tf("group_rate")} money {...register("groupRatePerStudent")}
              defaultValue={data?.groupRatePerStudent ?? 0} error={errors.groupRatePerStudent} />
          </>
        ) : (
          <Controller control={control} name="type" render={({ field }) => (
            <Segments label={tf("class_type")} name={field.name} value={field.value}
              onChange={field.onChange} inputRef={field.ref} error={errors.type}
              options={[
                { value: "CENTER", label: tf("class_type_center") },
                { value: "PRIVATE", label: tf("class_type_private") },
              ]} />
          )} />
        )}
        {!group && wType === "PRIVATE" && (
          <fieldset className="min-w-0 space-y-1.5">
            <legend className={labelStyle}>{tf("class_color")}</legend>
            <div className="flex flex-wrap gap-2">
              {CLASS_COLORS.map((c) => (
                <label key={c.key} htmlFor={`${id}-${c.key}`} title={tf(`colors.${c.key}`)}
                  className="relative cursor-pointer">
                  <input type="radio" name="color" id={`${id}-${c.key}`} className="peer sr-only"
                    value={c.key} checked={color === c.key} onChange={() => setColor(c.key)}
                    aria-label={tf(`colors.${c.key}`)} />
                  <span style={{ backgroundColor: c.bg }}
                    className="flex h-11 w-11 items-center justify-center rounded-full border border-slate-500 peer-checked:ring-2 peer-checked:ring-inset peer-checked:ring-slate-900 peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-indigo-700">
                    {color === c.key && (
                      <svg aria-hidden width="20" height="20" viewBox="0 0 20 20" fill="none">
                        <path d="M4 10l4 4 8-9" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    )}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
        )}
      </Section>

      <Section title={tf("schedule")}>
        <div className="sm:col-span-2">
          <Controller control={control} name="date" render={({ field }) => (
            <Segments chips label={tf("day")} name={field.name} value={field.value}
              onChange={field.onChange} inputRef={field.ref} error={errors.date}
              options={days.map((day) => ({ value: day, label: td(day), short: tf(`short_days.${day}`) }))} />
          )} />
        </div>
        <InputField label={tf("start_time")} type="time" required {...register("startTime")}
          defaultValue={data?.startTime ? new Date(data.startTime).toISOString().slice(11, 16) : undefined}
          error={errors.startTime} />
        <InputField label={tf("end_time")} type="time" required {...register("endTime")}
          defaultValue={data?.endTime ? new Date(data.endTime).toISOString().slice(11, 16) : undefined}
          error={errors.endTime} />
        <InputField label={tf("end_date")} type="date" helper={tf("end_date_hint")} {...register("endDate")}
          defaultValue={data?.endDate ? new Date(data.endDate).toLocaleDateString("en-CA", {
            timeZone: "Asia/Ho_Chi_Minh",
          }) : undefined}
          error={errors.endDate} />
        {conflicts.length > 0 && (
          <div role="alert" className="space-y-2 rounded-xl border border-red-300 bg-red-50 p-3 text-red-900 sm:col-span-2">
            <p className="font-semibold">{tf("conflict_heading")}</p>
            <ul className="ml-5 list-disc">
              {conflicts.map((c) => (
                <li key={c.id}>
                  {c.className} — {c.startTime}–{c.endTime}{" "}
                  {c.endDate ? tf("conflict_until", { date: c.endDate }) : tf("conflict_ongoing")}
                </li>
              ))}
            </ul>
            <label htmlFor={`${id}-override`} className="flex min-h-11 cursor-pointer items-center gap-3 font-medium">
              <input type="checkbox" required id={`${id}-override`} checked={override}
                onChange={(event) => setOverride(event.target.checked)} className={checkStyle} />
              {tf("conflict_override")}
            </label>
          </div>
        )}
      </Section>
      {!group && (
        <Section title={tf("roster")}>
          <Controller control={control} name="students" render={({ field, fieldState }) => (
            <RelationList label={tf("find_students")} items={students} field={field} error={fieldState.error} />
          )} />
        </Section>
      )}
    </FormDialog>
  );
};

export default ClassForm;
