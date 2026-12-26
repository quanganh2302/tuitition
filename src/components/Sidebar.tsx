"use client";

import { useTranslations } from "next-intl";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

// Desktop (≥1024px): cột trái cố định. Nhỏ hơn: ẩn, mở bằng nút ☰ (nằm đè chỗ trống bên trái Navbar).
const Sidebar = ({ children }: { children: React.ReactNode }) => {
  const t = useTranslations("Menu");
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const openBtn = useRef<HTMLButtonElement>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);

  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    if (!open) return;
    closeBtn.current?.focus();
    const trigger = openBtn.current;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    // Phóng to cửa sổ/xoay máy sang bề ngang desktop → bỏ trạng thái mở.
    const wide = window.matchMedia("(min-width: 1024px)");
    const onWide = () => wide.matches && setOpen(false);
    document.addEventListener("keydown", onKey);
    wide.addEventListener("change", onWide);
    return () => {
      document.removeEventListener("keydown", onKey);
      wide.removeEventListener("change", onWide);
      trigger?.focus();
    };
  }, [open]);

  const iconBtn = "lg:hidden w-10 h-10 flex items-center justify-center rounded-full text-gray-700";
  const icon = (d: string) => (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
      <path d={d} />
    </svg>
  );

  return (
    <>
      <button
        ref={openBtn}
        type="button"
        onClick={() => setOpen(true)}
        aria-label={t("open")}
        aria-expanded={open}
        aria-controls="sidebar"
        className={`${iconBtn} fixed left-3 top-3 z-30 bg-white`}
      >
        {icon("M4 6h16M4 12h16M4 18h16")}
      </button>
      {open && (
        <div className="lg:hidden fixed inset-0 z-[60] bg-black/40" onClick={() => setOpen(false)} />
      )}
      <div
        id="sidebar"
        // Bấm link tới đúng trang đang mở thì pathname không đổi → tự đóng ở đây.
        onClick={(e) => (e.target as HTMLElement).closest("a") && setOpen(false)}
        className={`p-4 flex flex-col h-full lg:w-[16%] xl:w-[14%] max-lg:fixed max-lg:inset-y-0 max-lg:left-0 max-lg:z-[70] max-lg:w-72 max-lg:max-w-[85vw] max-lg:bg-white max-lg:shadow-xl max-lg:transition-transform ${
          open ? "" : "max-lg:invisible max-lg:-translate-x-full"
        }`}
      >
        <button
          ref={closeBtn}
          type="button"
          onClick={() => setOpen(false)}
          aria-label={t("close")}
          className={`${iconBtn} absolute right-3 top-3`}
        >
          {icon("M6 6l12 12M18 6L6 18")}
        </button>
        {children}
      </div>
    </>
  );
};

export default Sidebar;
