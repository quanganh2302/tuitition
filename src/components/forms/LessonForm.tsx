"use client";

import { markAttendance } from "@/lib/actions";
import { capitalizeFirst } from "@/lib/utils";
import { useLocale, useTranslations } from "next-intl";
import { Dispatch, SetStateAction, useEffect, useId, useState } from "react";
import { toast } from "react-toastify";
import { checkStyle, Segments, TeacherSelect } from "../InputField";
import FormDialog, { secondaryButton, Section } from "./ui/FormDialog";
import useFormAction from "./ui/useFormAction";

type StudentRow = { id: string; studentName: string; isStudying: boolean };

const LessonForm = ({
  data,
  setOpen,
}: {
  type?: "create" | "update";
  data?: any;
  setOpen: Dispatch<SetStateAction<boolean>>;
  relatedData?: any;
}) => {
  const tf = useTranslations("Forms");
  const ts = useTranslations("Students");
  const locale = useLocale();
  const id = useId();
  const sessionId: string = data?.id;

  const [loading, setLoading] = useState(true);
  // Tải lỗi → khoá nút lưu, tránh ghi "Đã dạy" với danh sách trống.
  const [failed, setFailed] = useState(false);
  const [students, setStudents] = useState<StudentRow[]>([]);
  const [present, setPresent] = useState<Record<string, boolean>>({});
  const [status, setStatus] = useState<string>("TAUGHT");
  const [isAdmin, setIsAdmin] = useState(false);
  const [teachers, setTeachers] = useState<
    { id: string; teacherName: string }[]
  >([]);
  const [taughtById, setTaughtById] = useState<string>("");

  const { submit, pending, error } = useFormAction(markAttendance, tf("attendance_saved"), setOpen);

  // Nạp học sinh của lớp + điểm danh đã có
  useEffect(() => {
    if (!sessionId) return;
    let active = true;
    (async () => {
      try {
        const res = await fetch(
          `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/api/classSessions/attendance?sessionId=${sessionId}`
        );
        if (!res.ok) throw new Error(String(res.status));
        const d = await res.json();
        if (!active) return;
        setStudents(d.students || []);
        // Mở form điểm danh = buổi đã diễn ra → UPCOMING (tự sinh) mặc định thành "Đã dạy",
        // tránh lưu điểm danh mà quên đổi trạng thái (mất học phí + lương buổi đó).
        setStatus(d.status === "CANCELED" ? "CANCELED" : "TAUGHT");
        setIsAdmin(!!d.isAdmin);
        setTeachers(d.teachers || []);
        setTaughtById(d.taughtById || "");
        // Mặc định: đã có bản ghi → theo bản ghi; chưa có → Có mặt, trừ HS đã nghỉ (tránh tính nhầm học phí)
        const p: Record<string, boolean> = {};
        for (const s of d.students || []) {
          p[s.id] = d.attendance?.[s.id]
            ? d.attendance[s.id] === "PRESENT"
            : s.isStudying;
        }
        setPresent(p);
      } catch (e) {
        if (active) {
          setFailed(true);
          toast.error(tf("attendance_load_error"));
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, [sessionId, tf]);

  const canAssign = isAdmin && teachers.length > 0;
  const handleSave = () => {
    submit({
      sessionId,
      status: status as "UPCOMING" | "TAUGHT" | "CANCELED",
      ...(canAssign ? { taughtById: taughtById || null } : {}),
      attendance: status === "TAUGHT"
        ? students.map((s) => ({ studentId: s.id, present: !!present[s.id] }))
        : [],
    });
  };

  const dateLabel = data?.date
    ? capitalizeFirst(new Date(data.date).toLocaleDateString(locale, {
        weekday: "long", year: "numeric", month: "long", day: "numeric",
        timeZone: "Asia/Ho_Chi_Minh",
      }))
    : tf("attendance_desc");

  const markAll = (checked: boolean) => {
    // "Tất cả có mặt" không đụng HS đã nghỉ: giữ nguyên tick đang có.
    setPresent((prev) => Object.fromEntries(students.map((s) => [s.id, checked && (s.isStudying || !!prev[s.id])])));
  };

  return (
      <FormDialog title={tf("attendance_title")} description={dateLabel}
        onClose={() => setOpen(false)} submitLabel={tf("save_attendance")}
        pending={pending} disabled={loading || failed} error={error}
        onSubmit={(event) => { event.preventDefault(); handleSave(); }}>
        {loading || failed ? (
          <p role="status">{tf(failed ? "attendance_load_error" : "attendance_loading")}</p>
        ) : (
          <>
            <Section title={tf("session_details")}>
              <div className="sm:col-span-2">
                <Segments name="status" label={tf("attendance_status")} value={status} onChange={setStatus}
                  options={[
                    { value: "TAUGHT", label: tf("att_taught") },
                    { value: "UPCOMING", label: tf("att_upcoming") },
                    { value: "CANCELED", label: tf("att_canceled") },
                  ]} />
              </div>
              {canAssign && (
                <div className="sm:col-span-2">
                  <TeacherSelect label={tf("substitute_teacher")} teachers={teachers}
                    placeholder={tf("substitute_default")} value={taughtById}
                    onChange={(event) => setTaughtById(event.target.value)} />
                </div>
              )}
            </Section>
            {status === "TAUGHT" && (
              <section className="space-y-3 border-t border-slate-200 pt-5">
                <h3 aria-live="polite" className="text-base font-semibold">
                  {tf("present_count", {
                    present: students.filter((s) => present[s.id]).length,
                    total: students.length,
                  })}
                </h3>
                {students.length === 0 ? (
                  <p className="text-slate-600">{tf("no_students")}</p>
                ) : (
                  <>
                    <div className="flex flex-wrap gap-2">
                      <button type="button" className={secondaryButton} onClick={() => markAll(true)}>
                        {tf("mark_all")}
                      </button>
                      <button type="button" className={secondaryButton} onClick={() => markAll(false)}>
                        {tf("clear_all")}
                      </button>
                    </div>
                    <div className="divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-300">
                      {students.map((s) => (
                        <label key={s.id} htmlFor={`${id}-${s.id}`}
                          className={`flex min-h-14 cursor-pointer items-center justify-between gap-3 px-4 py-3 focus-within:ring-2 focus-within:ring-inset focus-within:ring-indigo-700 ${present[s.id] ? "bg-lucasSkyLight" : "hover:bg-slate-50"}`}>
                          <span className="flex flex-wrap items-center gap-2 font-medium">
                            {s.studentName}
                            {!s.isStudying && (
                              <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-normal text-red-700">
                                {ts("stopped")}
                              </span>
                            )}
                          </span>
                          <input id={`${id}-${s.id}`} type="checkbox" className={checkStyle}
                            checked={!!present[s.id]}
                            onChange={(event) => {
                              const checked = event.target.checked;
                              setPresent((prev) => ({ ...prev, [s.id]: checked }));
                            }}
                          />
                        </label>
                      ))}
                    </div>
                  </>
                )}
              </section>
            )}
          </>
        )}
      </FormDialog>
  );
};

export default LessonForm;
