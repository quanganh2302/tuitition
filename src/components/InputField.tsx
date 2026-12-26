"use client";

import { useTranslations } from "next-intl";
import { ComponentPropsWithoutRef, forwardRef, useId, useState } from "react";
import type { FieldError } from "react-hook-form";

export const fieldStyle = "min-h-11 min-w-0 w-full rounded-xl border border-slate-400 bg-white px-3 py-2 text-base text-slate-900 placeholder:text-slate-500 focus:border-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-700 aria-[invalid=true]:border-red-700 sm:text-sm";
export const labelStyle = "block text-[13px] font-semibold leading-5 text-slate-700";
export const checkRow = "flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border border-slate-300 px-3 py-2 hover:bg-lucasSkyLight focus-within:ring-2 focus-within:ring-indigo-700";
export const checkStyle = "h-5 w-5 shrink-0 cursor-pointer accent-indigo-700";

function Required() {
  return <span aria-hidden className="text-red-700"> *</span>;
}

// Keep the schema independent of the UI locale, including Zod's built-in messages.
export function FieldErrorText({ id, error }: { id: string; error?: Pick<FieldError, "message" | "type"> }) {
  const t = useTranslations("Forms.validation");
  if (!error) return null;
  const messages: Record<string, string> = {
    "Username must be at least 3 characters long!": "username",
    "Username must be at most 20 characters long!": "username",
    "Password must be at least 8 characters long!": "password",
    "Invalid email address!": "email",
    "Invalid time format!": "time",
  };
  const key = messages[error.message ?? ""] ??
    (error.message?.endsWith("is required!") || error.message === "Required" ? "required"
      : error.type === "money" || error.type === "date" ? error.type : "invalid");
  return <p id={id} role="alert" className="text-sm text-red-700">{t(key)}</p>;
}

type InputProps = ComponentPropsWithoutRef<"input"> & {
  label: string;
  helper?: string;
  error?: FieldError;
  money?: boolean;
};

const InputField = forwardRef<HTMLInputElement, InputProps>(function InputField({
  label, helper, error: fieldError, money, required, defaultValue, value, onChange, ...props
}, ref) {
  const id = useId();
  const t = useTranslations("Forms");
  const [invalid, setInvalid] = useState(false);
  const error = (fieldError || invalid) && money
    ? { type: "money" }
    : fieldError ?? (invalid ? { type: props.type === "date" ? "date" : "invalid" } : undefined);
  const [typed, setTyped] = useState(defaultValue);
  const amount = value ?? typed;
  const preview = money && amount != null && amount !== "" && Number.isFinite(Number(amount));
  return (
    <div className="min-w-0 space-y-1.5">
      <label className={labelStyle} htmlFor={id}>{label}{required && <Required />}</label>
      <div className="relative">
        <input
          {...props}
          ref={ref}
          id={id}
          required={required}
          defaultValue={defaultValue}
          value={value}
          aria-invalid={!!error}
          aria-describedby={[(helper || preview) && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ") || undefined}
          className={`${fieldStyle} ${money ? "pr-10" : ""}`}
          {...(money && { type: "number", inputMode: "numeric", step: 1 })}
          onFocus={(event) => {
            if (money) event.currentTarget.select(); // gõ là thay số cũ, không nối vào "0"
            props.onFocus?.(event);
          }}
          onInvalid={(event) => {
            event.preventDefault();
            setInvalid(true);
            event.currentTarget.focus();
          }}
          onChange={(event) => {
            if (invalid) setInvalid(false);
            if (money && value === undefined) setTyped(event.target.value);
            onChange?.(event);
          }}
        />
        {money && <span aria-hidden className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 font-medium text-slate-600">{t("currency")}</span>}
      </div>
      {(helper || preview) && (
        <div id={`${id}-hint`} className="text-sm text-slate-600">
          {preview && <output htmlFor={id} className="block font-medium tabular-nums text-indigo-800">
            {t("amount", { value: Number(amount).toLocaleString("vi-VN") })}
          </output>}
          {helper}
        </div>
      )}
      <FieldErrorText id={`${id}-error`} error={error} />
    </div>
  );
});

export default InputField;

type Options = { value: string; label: string; short?: string }[];

export function Segments({ label, options, error, name, value, onChange, inputRef, chips }: {
  label: string;
  options: Options;
  error?: FieldError;
  name: string;
  value: string;
  onChange: (value: string) => void;
  inputRef?: (input: HTMLInputElement | null) => void;
  chips?: boolean;
}) {
  const id = useId();
  return (
    <fieldset role="radiogroup" aria-invalid={!!error} aria-describedby={error ? id : undefined}
      className="min-w-0 space-y-1.5">
      <legend className={labelStyle}>{label}<Required /></legend>
      <div className={chips ? "grid grid-cols-7 gap-1" : "flex gap-1 rounded-xl bg-slate-100 p-1"}>
        {options.map((option, index) => (
          <label key={option.value} htmlFor={`${id}-${index}`} className="relative min-w-0 flex-1 cursor-pointer">
            <input
              ref={index === 0 ? inputRef : undefined}
              type="radio" name={name} id={`${id}-${index}`} value={option.value}
              checked={value === option.value} onChange={() => onChange(option.value)}
              required aria-label={option.label}
              className="peer sr-only"
            />
            <span className={`flex h-full min-h-10 items-center justify-center rounded-lg border px-1 py-1.5 text-center font-medium text-slate-700 peer-checked:border-indigo-700 peer-checked:bg-lucasPurpleLight peer-checked:font-semibold peer-checked:text-indigo-950 peer-checked:ring-1 peer-checked:ring-inset peer-checked:ring-indigo-700 peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-indigo-700 ${chips ? "border-slate-400" : "border-transparent"}`}>
              {option.short ?? option.label}
            </span>
          </label>
        ))}
      </div>
      <FieldErrorText id={id} error={error} />
    </fieldset>
  );
}

export function SexField({ field, error }: {
  field: { name: string; value: string; onChange: (value: string) => void; ref: (input: HTMLInputElement | null) => void };
  error?: FieldError;
}) {
  const t = useTranslations("Common");
  return <Segments label={t("sex")} name={field.name} value={field.value} onChange={field.onChange}
    inputRef={field.ref} error={error} options={[
      { value: "MALE", label: t("male") }, { value: "FEMALE", label: t("female") },
    ]} />;
}

type TeacherSelectProps = ComponentPropsWithoutRef<"select"> & {
  label: string;
  teachers: { id: string; teacherName: string }[];
  placeholder: string;
  error?: FieldError;
};

export const TeacherSelect = forwardRef<HTMLSelectElement, TeacherSelectProps>(function TeacherSelect({
  label, teachers, placeholder, error, ...props
}, ref) {
  const id = useId();
  return (
    <div className="min-w-0 space-y-1.5">
      <label htmlFor={id} className={labelStyle}>{label}</label>
      <select {...props} ref={ref} id={id} className={fieldStyle} aria-invalid={!!error}
        aria-describedby={error ? `${id}-error` : undefined}>
        <option value="">{placeholder}</option>
        {teachers.map((teacher) => (
          <option value={teacher.id} key={teacher.id}>{teacher.teacherName}</option>
        ))}
      </select>
      <FieldErrorText id={`${id}-error`} error={error} />
    </div>
  );
});
