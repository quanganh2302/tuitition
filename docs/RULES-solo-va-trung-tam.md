# Luật: giáo viên cá nhân (solo) và trung tâm

> Nguồn chính cho mọi luật khác nhau giữa hai loại tài khoản. Đối chiếu với code ngày 2026-12-26.
> Tài liệu khác nói khác file này thì theo file này. Đổi luật trong code → sửa file này cùng commit.

## 1. Tóm tắt

| | Cá nhân (solo) | Trung tâm |
|---|---|---|
| Ai đăng ký | Một giáo viên tự dạy, tự quản | Người quản lý trung tâm |
| Vai trò sau đăng ký | `admin` **và** có hồ sơ giáo viên | `admin`, không có hồ sơ giáo viên |
| Số giáo viên | Đúng 1, không thêm được | Mặc định tối đa 3, super-admin nâng được |
| Tài khoản giáo viên | Không có | Admin tạo trực tiếp (username + mật khẩu) |
| Tiền giáo viên nhận | **Thu nhập** = học phí của học sinh | **Lương** theo đơn giá trong hồ sơ giáo viên |
| Dạy thay | Không có | Có khi trung tâm từ 2 giáo viên, chỉ admin gán |
| Trang chủ | Thời tiết, "HS của tôi", "Thu nhập tháng này" | Số liệu tổng của trung tâm |
| Menu "Giáo viên" | Đổi thành "Lịch dạy của tôi", vào thẳng trang của mình | Danh sách giáo viên |

Mỗi tài khoản đăng ký là một tổ chức (`orgId`) riêng. Dữ liệu các tổ chức không nhìn thấy nhau.

## 2. Ai được làm gì

| Việc | Solo | Admin trung tâm | Giáo viên của trung tâm |
|---|---|---|---|
| Học sinh, lớp | Tất cả | Tất cả, chọn giáo viên phụ trách | Chỉ của mình; tạo mới thì tự gán cho mình |
| Điểm danh | Tất cả | Tất cả | Buổi của lớp mình và buổi mình dạy thay |
| Học phí: chốt, sửa tiền, đánh dấu đã đóng | Tất cả | Tất cả | Học sinh mình phụ trách |
| Lương | Xem thu nhập của mình | Xem mọi giáo viên | Chỉ xem của mình |
| Đơn giá lương | Không dùng để tính thu nhập | Sửa được | Không sửa được |
| Thêm, sửa, xoá giáo viên | Không thêm được | Được | Không |
| Phụ huynh (đang ẩn khỏi menu) | Được | Được | Chỉ xem |

- Super-admin (chủ hệ thống) quản lý tổ chức ở `/platform`: khoá/mở khoá, đặt hạn mức giáo viên.
- Tài khoản demo chỉ xem, không lưu được gì.

## 3. Học phí (giống nhau cho cả hai loại)

- Học phí một học sinh, một lớp, một tháng = số buổi **"Đã dạy"** mà học sinh **có mặt** × học phí/buổi của học sinh đó.
- Buổi "Nghỉ" và "Sắp tới" không tính tiền.
- Nút **Chốt tháng** chốt tháng đang lọc; không lọc thì chốt tháng hiện tại. Không chốt được tháng tương lai.
- Khoản đã chốt **không tự tính lại**, kể cả khi đổi học phí/buổi. Muốn đổi thì sửa số tiền bằng tay.
- Buổi điểm danh thêm sau khi chốt: danh sách học phí hiện cảnh báo kèm số tiền mới, người dùng tự bấm cập nhật.
  Sửa lại một buổi đã điểm danh từ trước lúc chốt thì **không** có cảnh báo.
- Lớp nhóm theo sĩ số không điểm danh từng học sinh nên không sinh khoản học phí.

## 4. Tiền giáo viên nhận

Chỉ tính buổi "Đã dạy".

**Solo — thu nhập tháng** = tổng học phí/buổi của từng lượt học sinh có mặt + tiền các buổi lớp nhóm theo sĩ số.
Chỉ tính học sinh có giáo viên phụ trách là chính mình. Tính theo học phí/buổi hiện tại, không phụ thuộc đã chốt hay đã thu.

**Trung tâm — lương tháng** = tổng giá trị các buổi mà giáo viên đó **thực dạy**:

| Loại lớp | Giá trị một buổi |
|---|---|
| Gia sư (`PRIVATE`) | Đơn giá gia sư/buổi |
| Lớp trung tâm (`CENTER`) | Mốc cố định/buổi + số học sinh có mặt × hệ số/học sinh |
| Lớp nhóm theo sĩ số | Số tiền đã lưu của buổi; mặc định = mốc của lớp + (sĩ số − 1) × đơn giá thêm |

Với hai loại đầu, đơn giá lấy từ hồ sơ của **giáo viên phụ trách lớp**, kể cả khi người khác dạy thay.
Ví dụ: cô A phụ trách lớp gia sư 150.000₫/buổi, thầy B dạy thay một buổi → thầy B nhận 150.000₫, cô A không nhận buổi đó.

## 5. Dạy thay

- Chỉ hiện khi trung tâm có từ 2 giáo viên, và chỉ admin gán, trong form điểm danh.
- Không gán ai thì người dạy là giáo viên phụ trách lớp.
- Học phí của học sinh không đổi khi có dạy thay.

## 6. Hạn mức giáo viên

- Mặc định 3 giáo viên mỗi trung tâm (`teacherLimit`).
- Đủ hạn mức thì admin gửi yêu cầu nâng ngay trong form; super-admin duyệt ở `/platform`.
- Tài khoản solo bị chặn thêm giáo viên, **không** tự chuyển thành trung tâm. Hiện chưa có chức năng đổi loại tài khoản.

## 7. Code nhận biết solo ở đâu

Hiện có ba cách, chưa thống nhất:

| Cách | Dùng ở | File |
|---|---|---|
| `orgType === "solo"` (lưu lúc đăng ký) | Chặn thêm giáo viên, nhãn ở `/platform` | `src/lib/actions.ts` (`createTeacher`) |
| Admin có hồ sơ giáo viên và là giáo viên duy nhất | Trang chủ, menu, trang Lương, trang Giáo viên | `src/lib/solo.ts` |
| Đếm số giáo viên của tổ chức | Biểu đồ doanh thu/lương (≤ 1 là solo), dạy thay (≥ 2) | `FinanceChartContainer.tsx`, `api/classSessions/attendance/route.ts` |

Hệ quả: trung tâm mới có **1 giáo viên** thì biểu đồ ẩn đường lương như solo, còn trang Lương vẫn tính theo đơn giá trung tâm.

## 8. Chỗ code chưa đúng luật

| Vấn đề | Ảnh hưởng |
|---|---|
| Solo tạo học sinh/lớp mà bỏ trống ô giáo viên thì không tự gán cho mình | Học sinh không vào "Thu nhập", lớp không hiện trên lịch dạy |
| Lương tính theo đơn giá và giáo viên phụ trách **hiện tại**, chưa lưu cố định | Đổi đơn giá hoặc đổi giáo viên phụ trách làm lương tháng cũ thay đổi |
| Giáo viên dạy thay không thấy buổi được giao trong danh sách buổi và lịch | Được quyền điểm danh nhưng khó mở được buổi |
| Xoá giáo viên không bị chặn khi còn lớp, còn lịch sử dạy | Lớp mất người phụ trách, buổi dạy thay mất người dạy |
| Tạo lớp, tạo học sinh chưa kiểm tra vai trò ở server | Hiện chỉ dựa vào middleware và việc ẩn nút |
| Giáo viên thấy nút sửa phụ huynh nhưng server từ chối | Bấm lưu thì báo lỗi |

Sửa xong mục nào thì xoá dòng đó.
