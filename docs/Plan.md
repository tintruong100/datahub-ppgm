Chặng 1: Tạo các file nền (Chưa có giao diện)
lib/system-sheet.ts (xử lý đọc/ghi cấu hình năm và log)

lib/auth.ts (cấu hình Google Login & lưu phiên 30 ngày)

components/AuthProvider.tsx (bọc SessionProvider)

Chặng 2: Tạo các API xử lý
app/api/auth/[...nextauth]/route.ts (API đăng nhập Google)

app/api/sheets/route.ts (API đọc Sheet tổng — nhớ thay process.env.GOOGLE_SHEET_ID bằng await getActiveSheetId() và bỏ dòng export const dynamic)

app/api/admin/route.ts (API đổi link & lấy log cho Admin)

Chặng 3: Làm giao diện (Bắt đầu từ Trang chủ)
Sửa app/layout.tsx (nhúng AuthProvider và đổi tên tab trình duyệt)

Sửa app/page.tsx (Trang chủ) → Làm xong bước 8 là bạn chạy npm run dev xem được trang đăng nhập và giao diện 2 cột ngay.

Tạo app/admin/page.tsx (Trang quản trị) → Làm cuối cùng để thêm tính năng đổi link theo năm và xem log.