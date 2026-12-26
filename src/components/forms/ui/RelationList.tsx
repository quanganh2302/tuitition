import { normalizeVN } from "@/lib/utils";
import { useTranslations } from "next-intl";
import { useId, useState } from "react";
import type { FieldError } from "react-hook-form";
import { checkStyle, FieldErrorText, fieldStyle, labelStyle } from "../../InputField";

type Item = { id: string; studentName: string } | { id: string; className: string };

export function selectedIds(items: (string | { id: string })[] = []) {
  return items.map((item) => String(typeof item === "string" ? item : item.id));
}

export default function RelationList({ label, items = [], field, error }: {
  label: string;
  items?: Item[];
  field: { value?: string[]; onChange: (ids: string[]) => void; ref: (input: HTMLInputElement | null) => void };
  error?: FieldError;
}) {
  const t = useTranslations("Forms");
  const [search, setSearch] = useState("");
  const id = useId();
  const query = normalizeVN(search);
  const selected = new Set(field.value);
  // Mục đã chọn lúc MỞ form lên đầu; tick thêm thì giữ nguyên vị trí để danh sách không nhảy.
  const [initial] = useState(() => new Set(field.value));
  // Chỉ đếm mục nhìn thấy (GV không thấy lớp/HS của GV khác, server tự giữ các mục đó).
  const count = items.filter((item) => selected.has(item.id)).length;
  const matches = items.map((item) => ({
    id: item.id,
    name: "studentName" in item ? item.studentName : item.className,
  })).filter((item) => normalizeVN(item.name).includes(query))
    .sort((a, b) => Number(initial.has(b.id)) - Number(initial.has(a.id)));

  return (
    <div className="min-w-0 space-y-2 sm:col-span-2">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className={labelStyle}>{label}</label>
        <span aria-live="polite" className="rounded-full bg-lucasPurpleLight px-3 py-1 font-medium text-indigo-900">
          {t("selected", { count })}
        </span>
      </div>
      <input
        ref={field.ref} id={id} type="search" autoComplete="off" className={fieldStyle}
        placeholder={t("search")} value={search} onChange={(event) => setSearch(event.target.value)}
        onKeyDown={(event) => { if (event.key === "Enter") event.preventDefault(); }}
        aria-invalid={!!error} aria-describedby={error ? `${id}-error` : undefined}
      />
      <div role="group" aria-label={label} className="max-h-48 divide-y divide-slate-200 overflow-y-auto overscroll-contain rounded-xl border border-slate-300">
        {matches.length === 0 && <p className="p-4 text-center text-slate-600">{t(items.length ? "no_matches" : "no_options")}</p>}
        {matches.map((item) => (
          <label key={item.id} htmlFor={`${id}-${item.id}`} className={`flex min-h-12 cursor-pointer items-center gap-3 px-3 py-2 hover:bg-slate-50 focus-within:ring-2 focus-within:ring-inset focus-within:ring-indigo-700 ${selected.has(item.id) ? "bg-lucasSkyLight font-medium" : ""}`}>
            <input type="checkbox" id={`${id}-${item.id}`} className={checkStyle} checked={selected.has(item.id)}
              onChange={(event) => {
                if (event.target.checked) selected.add(item.id);
                else selected.delete(item.id);
                field.onChange(Array.from(selected));
              }}
            />
            {item.name}
          </label>
        ))}
      </div>
      <FieldErrorText id={`${id}-error`} error={error} />
    </div>
  );
}
