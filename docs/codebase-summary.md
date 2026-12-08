# Tổng quan mã nguồn SmartTravel

[Cổng tài liệu](README.md) · [Trạng thái và kiểm chứng hiện tại](planning/requirements-status.md) · [Cấu trúc ba tầng](reports/engineering/source-structure-review.md)

Mô tả triển khai đồng bộ ngày 08/12/2026. Trang này dùng để hiểu mã nguồn; kết quả từng đợt được lưu trong [báo cáo theo chủ đề](reports/README.md).

## Phạm vi sản phẩm

SmartTravel hỗ trợ khám phá và lập lịch trình cá nhân hóa tại Đà Nẵng. Catalog dùng sáu mã BEACH, FOOD, CULTURE, CHECKIN, CAFE, NIGHTLIFE. Không đưa HOTEL, đặt phòng hoặc thanh toán vào MVP. Dự toán chỉ tính hoạt động theo nhóm; không bao gồm lưu trú và di chuyển. Bộ gợi ý dùng chấm điểm, chèn tham lam và tìm kiếm cục bộ, không gọi LLM.

## Cấu trúc và chức năng

| Tầng | Mã nguồn | Phần đã triển khai |
| --- | --- | --- |
| Backend | [backend/](../backend) | Auth/JWT, hồ sơ, reset/xóa tài khoản, catalog, khám phá/yêu thích/review, tạo/sửa/lưu/copy/share chuyến, route adapter, audit, dashboard và thời tiết |
| Mobile | [mobile/lib/](../mobile/lib) | Riverpod/Dio/GoRouter; hồ sơ, khám phá và chi tiết, yêu thích/review, wizard, timeline/map/ngân sách, chỉnh sửa, danh sách/chia sẻ và locale Việt/Anh |
| Admin | [admin/src/](../admin/src) | React/TypeScript; catalog/ảnh/giờ tuần, user/role/lock, chuyến chỉ đọc, review moderation, audit/export và dashboard. Giao diện dùng tài nguyên dịch chung và lưu language qua hồ sơ |

Backend tổ chức theo `features/<feature>/{api,domain,dto,repository,service}` và `common/`. Mobile dùng `features/<feature>/data` và `presentation`, cùng `core/`. Admin dùng `features/`, `components/`, `core/`, `types/`; kiểu chữ và shell mới nằm trong `admin-design.css`.

Admin bổ sung AdminPageHeader, admin-pages.css và focus dialog dùng chung; bảy trang chính được điều chỉnh bố cục nội dung, bộ lọc, bảng và trạng thái. [Báo cáo UI theo trang](reports/experience/admin-interface.md#các-trang-nghiệp-vụ) có ảnh desktop/màn nhỏ và giới hạn kiểm chứng bằng fixture.

## Hợp đồng cần giữ

- `NULL` nghĩa chưa biết, khác 0 đồng hoặc 0 phút. Google và SmartTravel là hai nguồn rating/count riêng.
- Giờ tuần JSON dùng cho cả hiển thị và kiểm tra lịch. API có `openingSchedule` cấu trúc và `openingHours` hiển thị tương thích.
- Hồ sơ lưu category code và mặc định wizard; đầu vào chuyến được snapshot. Required/excluded và ownership được kiểm tra ở server.
- Tạo chuyến dùng generation key; sửa dùng version. Snapshot và tổng toàn chuyến phải nhất quán sau sửa một ngày.
- Route có PROVIDER/CACHE/HAVERSINE/UNKNOWN. Chỉ hình học provider/cache được vẽ như tuyến thật; không tự thêm chặng quay về origin.
- Catalog ẩn bằng INACTIVE để giữ review/snapshot. Audit cùng transaction với thay đổi quản trị, không chứa mật khẩu/token.

Chi tiết ở [kiến trúc](architecture/system-architecture.md), [schema](architecture/database-schema.md) và [báo cáo SYNC](reports/engineering/api-contracts.md).

## Database và cấu hình

V1 hiện tại tạo đủ 12 bảng, gồm generation input, constraint snapshot, metadata gợi ý, index dọn nháp và hai cột version catalog. Thư mục [Flyway](../backend/src/main/resources/db/migration) gồm V1–V9; V2–V8 seed dữ liệu, V9 mới thêm index và generated flag cho discovery. Theo yêu cầu dựng lại database, các migration V9–V11 cũ đã được gộp (khác V9 index discovery hiện nay): version vào V1, ba lý do tiêu biểu vào V3/V5/V6, giờ cả tuần 06:00–17:30 cho bốn điểm CULTURE vào V5. [ERD](architecture/erd/smarttravel.mmd) có 140 cột sau V9 (12 bảng ứng dụng). Baseline này dành cho database mới; database đã áp dụng chuỗi cũ cần kế hoạch riêng, không tự repair lịch sử Flyway.

MySQL 8.4 là cấu hình Docker/CI dự kiến. Báo cáo backend gần nhất ghi kiểm thử trên MySQL 9.2 cô lập, không chứng minh database cũ của người dùng đã nâng cấp. Không repair hoặc sửa migration lịch sử để bỏ qua checksum khác biệt.

Cấu hình đọc từ [application.yml](../backend/src/main/resources/application.yml), [.env.example](../.env.example), [docker-compose.yml](../docker-compose.yml). Backend tự đọc `.env` theo cấu hình import trong application.yml; biến môi trường có ưu tiên cao hơn. Flutter/Vite cần cấu hình riêng cho đúng tiến trình/build. Không chép secret vào tài liệu.

## Kiểm chứng và phần còn mở

Kết quả mới nhất đã ghi nhận: backend 166 test, mobile analyze sạch/110 test, admin build/59 test. Đây là các đợt riêng; mức nghiệm thu, nguồn bằng chứng và phần còn mở được quản lý tại [trạng thái yêu cầu](planning/requirements-status.md). Chưa nghiệm thu toàn bộ APK mới, E2E/native, tải đồng thời/p95, MySQL 8.4 hoặc nâng cấp/backup/restore DB đích.

Phạm vi cập nhật theo người dùng: IMP-12/CAT-03 (tích hợp cập nhật Google định kỳ) bỏ qua; tiếp tục dùng thao tác nhập/cập nhật số liệu Google thủ công qua admin, tách riêng review app. Không coi đây là chức năng tự động đã triển khai.

Cập nhật database ngày 03/12/2026: baseline V1 có CHECK role/status và cấu trúc JSON, unique osm_id có namespace, composite index danh sách chuyến đi và bỏ bốn index dư sau EXPLAIN ANALYZE. V4/V5 bổ sung đủ 130 ảnh thiếu, đạt 298/298 seed có ảnh; nguồn và sáu tọa độ cần rà ghi tại [báo cáo baseline](reports/engineering/database-baseline.md#kiểm-tra-ràng-buộc-index-và-ảnh-ngày-03122026).

Cập nhật hiệu năng ngày 03/12/2026: TripGeneration chạy planner/routing ngoài transaction và tái kiểm tra snapshot trước ghi; giới hạn 40 ứng viên thường mỗi danh mục, giữ riêng điểm bắt buộc/yêu thích. Catalog dùng JPQL chỉ chứa bộ lọc cần thiết và ORDER BY riêng, V1 thêm index status/name/id sau EXPLAIN ANALYZE. [Báo cáo REC](reports/features/itinerary-generation.md#hiệu-năng-tạo-chuyến-và-catalog-ngày-03122026) ghi số đo tổng hợp và giới hạn substring còn lại.

## Catalog và cache mobile ngày 03/12/2026

Catalog thêm prefilter ngram có giới hạn ID, nhánh Unicode an toàn và bỏ count ở trang thiếu; bảng chọn mobile tải từng trang khi mở/tìm/cuộn; cache chi tiết LRU 64 mục. [Hành vi, benchmark và bằng chứng](reports/features/catalog-and-discovery.md#tối-ưu-tìm-kiếm-và-bảng-chọn-ngày-03122026). Backend 108 test đạt trên MySQL 9.2 cô lập; chưa phải benchmark production hoặc chứng nhận MySQL 8.4.
