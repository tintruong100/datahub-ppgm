datahub-ppgm/
├── .env.local                        <-- Chứa toàn bộ key bí mật (không đẩy lên GitHub)
├── .gitignore
├── package.json
├── tsconfig.json
├── next.config.ts
├── components/
│   └── AuthProvider.tsx              <-- Bọc SessionProvider cho toàn app
├── lib/
│   ├── auth.ts                       <-- Cấu hình Google Login, lưu phiên 30 ngày, ghi log
│   └── system-sheet.ts               <-- Đọc/ghi Link Sheet tổng theo năm & Log từ Portal_System
└── app/                              <-- (Nếu dự án có thư mục src/ thì app, components, lib đều nằm trong src/)
    ├── globals.css
    ├── layout.tsx                    <-- Khung HTML gốc, tiêu đề tab trình duyệt, nhúng AuthProvider
    ├── page.tsx                      <-- Trang chủ (Màn hình đăng nhập Google + Giao diện 2 cột)
    ├── admin/
    │   └── page.tsx                  <-- Trang quản trị (Đổi link Sheet theo năm + Xem log)
    └── api/
        ├── auth/
        │   └── [...nextauth]/
        │       └── route.ts          <-- API xử lý đăng nhập Google
        ├── admin/
        │   └── route.ts              <-- API lấy log & cập nhật link Sheet tổng
        └── sheets/
            └── route.ts              <-- API đọc danh sách tab, mục, link từ Sheet tổng