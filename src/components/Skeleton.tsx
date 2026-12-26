// Khối xám nhấp nháy giữ chỗ — dùng làm fallback của <Suspense> để khung trang hiện trước,
// từng khối số liệu hiện dần khi có dữ liệu. Kích thước truyền qua className.
const Skeleton = ({ className = "" }: { className?: string }) => (
  <div aria-hidden className={`animate-pulse rounded-xl bg-gray-200 ${className}`} />
);

export default Skeleton;
