import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useTransition } from "react";
import { useFormState } from "react-dom";
import { toast } from "react-toastify";

type Result = { success: boolean; error: boolean; message?: string; code?: string };

// Action trả thông báo tiếng Việt (không có mã lỗi): giao diện tiếng Việt hiện nguyên văn, tiếng Anh dịch qua bảng này.
const errorKeys: Record<string, string> = {
  "Tài khoản demo chỉ xem, không lưu thay đổi.": "demo",
  "Chỉ admin được thực hiện thao tác này.": "admin",
  "Chỉ admin trung tâm được gửi yêu cầu.": "admin",
  "Tài khoản chưa gắn trung tâm.": "no_center",
  "Tài khoản giáo viên solo chỉ có một mình bạn, không thể thêm giáo viên.": "solo",
  "Dữ liệu không hợp lệ, vui lòng kiểm tra lại.": "invalid",
  "Dữ liệu không hợp lệ.": "invalid",
  "Định dạng thông tin không hợp lệ.": "invalid",
  "Thiếu thông tin bắt buộc.": "required",
  "Thiếu ID để cập nhật.": "missing_id",
  "Có học viên, lớp hoặc giáo viên không thuộc phạm vi của bạn.": "scope",
  "Không thể tự xoá tài khoản của chính bạn.": "self",
  "Không thể xoá vì còn dữ liệu liên quan. Hãy gỡ/đổi trước rồi thử lại.": "linked",
  "Không thể xoá: lớp đã có buổi học được ghi nhận. Hãy sửa lớp và đặt ngày kết thúc để ngừng lớp.": "class_sessions",
  "Buổi này nằm trong lịch tháng hiện tại nên xoá sẽ tự tạo lại. Hãy mở điểm danh và chọn Nghỉ dạy.": "regenerated",
  "Giáo viên này chưa có tài khoản đăng nhập nên không cập nhật được.": "no_login",
  "Mật khẩu này đã bị lộ trong một vụ rò rỉ dữ liệu. Vui lòng dùng mật khẩu khác.": "breach",
  "Mật khẩu quá ngắn (tối thiểu 8 ký tự).": "password",
  "Mật khẩu chưa đủ mạnh.": "weak",
  "Mật khẩu quá dài.": "long",
  "Username hoặc email đã tồn tại.": "account",
  "Username không hợp lệ (độ dài không phù hợp).": "username",
  "Không tìm thấy buổi học.": "missing_session",
  "Buổi chưa diễn ra, chưa thể điểm danh.": "future",
  "Trạng thái không hợp lệ.": "status",
  "Số tiền không hợp lệ.": "money",
  "Không tìm thấy lớp nhóm hoặc không có quyền.": "group",
  "Ngày không hợp lệ.": "date",
};

export function useActionError() {
  const t = useTranslations("Forms.validation");
  const locale = useLocale();
  return (message = "") => {
    if (locale === "vi" && message) return message;
    const limit = message.match(/^Đã đạt giới hạn (\d+) giáo viên/);
    if (limit) return t("limit", { count: limit[1] });
    const linked = message.match(/^Không thể xoá: giáo viên còn (\d+) lớp, (\d+) học viên phụ trách, (\d+) buổi/);
    if (linked) return t("teacher_links", { classes: linked[1], students: linked[2], sessions: linked[3] });
    if (message.startsWith("Giá trị bị trùng")) return t("duplicate");
    if (/không có quyền|không thuộc trung tâm/i.test(message)) return t("permission");
    return errorKeys[message] ? t(errorKeys[message]) : message || t("failed");
  };
}

export default function useFormAction<Payload>(
  action: (state: Result, data: Payload) => Promise<Result>,
  successMessage: string,
  setOpen: (open: boolean) => void
) {
  // In Next 14, read the transition before useFormState can suspend, so retries re-enable.
  const [pending, startTransition] = useTransition();
  const [state, dispatch] = useFormState(action, { success: false, error: false });
  const handled = useRef(state);
  const router = useRouter();
  const translate = useActionError();

  useEffect(() => {
    if (handled.current === state) return;
    handled.current = state;
    if (state.success) {
      toast(successMessage);
      setOpen(false);
      router.refresh();
    }
  }, [state, router, setOpen, successMessage]);

  return {
    submit: (payload: Payload) => startTransition(() => dispatch(payload)),
    pending,
    limitHit: state.code === "LIMIT",
    error: state.error && !pending ? translate(state.message) : undefined,
  };
}
