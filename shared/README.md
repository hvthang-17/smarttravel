# Tài nguyên dùng chung SmartTravel

`translations/en.json` là nguồn bản dịch UI dùng chung cho admin và mobile. Khóa là chuỗi tiếng Việt hiện có; giá trị là bản tiếng Anh. Nội dung địa điểm và nội dung người dùng không nằm trong dictionary này.

- Admin import trực tiếp JSON từ thư mục này.
- Mobile phụ thuộc package nội bộ `smarttravel_shared` qua `path: ../shared`; đọc asset bằng khóa `packages/smarttravel_shared/translations/en.json`.
- Chạy các lệnh Flutter từ `mobile/`, giữ nguyên cấu trúc checkout gồm cả `shared/`. Không sao chép dictionary sang từng ứng dụng hoặc dùng đường dẫn asset `../shared` trực tiếp trong mobile.
- Sau khi đổi dictionary, chạy kiểm thử ngôn ngữ ở cả admin và mobile. Không thêm bí mật, cấu hình môi trường hoặc nội dung cá nhân vào tài nguyên chung.
