-- Chốt tiền buổi + người dạy tại lúc điểm danh, để đổi đơn giá / chủ lớp không làm đổi lương cũ.
ALTER TABLE "ClassSession" ADD COLUMN "teacherPay" INTEGER;

-- Dữ liệu cũ: đóng băng đúng số đang hiển thị ở thời điểm migrate (không đổi tổng lương nào).
UPDATE "ClassSession" s
SET "teacherPay" = CASE
  WHEN c."type" = 'PRIVATE' THEN t."privateRatePerSession"
  ELSE t."centerBasePerSession" + t."centerRatePerStudent" * (
    SELECT COUNT(*)::int FROM "Attendance" a WHERE a."classSessionId" = s."id" AND a."status" = 'PRESENT'
  )
END
FROM "Class" c JOIN "Teacher" t ON t."id" = c."teacherId"
WHERE c."id" = s."classId" AND s."status" = 'TAUGHT' AND s."pay" IS NULL;

UPDATE "ClassSession" s
SET "taughtById" = c."teacherId"
FROM "Class" c
WHERE c."id" = s."classId" AND s."status" = 'TAUGHT' AND s."taughtById" IS NULL AND c."teacherId" IS NOT NULL;
