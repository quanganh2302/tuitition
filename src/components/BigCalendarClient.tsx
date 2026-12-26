"use client";

import { useState } from "react";
import { toast } from "react-toastify";
import { useTranslations } from "next-intl";
import BigCalendar from "./BigCalender";
import LessonForm from "./forms/LessonForm";

// Bọc lịch: click 1 buổi ĐÃ diễn ra (buổi thật) → mở form điểm danh. Buổi tương lai (ảo) chỉ hiển thị.
const BigCalendarClient = ({
  events,
  focusDate,
}: {
  events: any[];
  focusDate?: Date;
}) => {
  const t = useTranslations("Dashboard");
  const [selected, setSelected] = useState<any>(null);

  const handleSelect = (e: any) => {
    if (e?.isVirtual || e?.attendable === false || !e?.id) {
      toast.info(t("session_future"));
      return;
    }
    setSelected(e);
  };

  return (
    <div className="h-full">
      <BigCalendar data={events} onSelectEvent={handleSelect} focusDate={focusDate} />

      {/* LessonForm tự có khung hộp thoại (FormDialog) */}
      {selected && (
        <LessonForm type="update" data={selected} setOpen={() => setSelected(null)} />
      )}
    </div>
  );
};

export default BigCalendarClient;
