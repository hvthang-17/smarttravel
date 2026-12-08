# Baseline database và giới hạn nâng cấp

[Mục lục báo cáo](../README.md) · [Trạng thái hiện tại](../../planning/requirements-status.md)

Chuỗi hiện tại là V1–V9: V1–V8 giữ baseline đã gộp; **V9__index_discovery_names.sql** ngày 08/12/2026 thêm generated flag và index discovery, không sửa migration cũ. DB test sau V9 có 12 bảng ứng dụng/140 cột. V9 mới này khác V9 version catalog trong lịch sử; không áp dụng lẫn hai chuỗi hoặc repair checksum để bỏ qua khác biệt. [Kết quả đo discovery](discovery-search-performance.md). Các số cột/phiên bản bên dưới là snapshot tại từng mốc.

| Thông tin | Nội dung |
| --- | --- |
| Phạm vi | SQL Flyway và kiểm thử backend |
| Công việc liên quan | Quyết định gộp baseline theo yêu cầu người dùng |
| Tính chất báo cáo | Tổng hợp nhiều mốc; phần lịch sử giữ số liệu tại thời điểm đó, phần hiện hành dẫn tới kiểm thử discovery 08/12 |

## Lịch sử baseline trước khi gộp lại

Cập nhật 01/12/2026: báo cáo này giữ bằng chứng gộp baseline V1–V8 trước IMP-02–06. Chuỗi mới bổ sung V9 (version catalog) và V10 (biên tập tiêu biểu); không sửa V1–V8. Schema đích có 12 bảng/138 cột; xem [schema](../../architecture/database-schema.md) và [kiểm tra mới](../features/catalog-and-discovery.md#cải-tiến-imp-02–06-ngày-01122026). Các số liệu bên dưới là lịch sử, không phải kết quả upgrade DB vận hành.

### Thay đổi tại mốc lịch sử

| Bảng | Cột/index đã đưa vào V1 |
| --- | --- |
| itineraries | generation_input JSON NULL; index idx_itineraries_draft_cleanup(status, updated_at) |
| itinerary_constraints | destination_snapshot JSON NULL |
| destinations | featured_reason VARCHAR(240) NULL |
| itinerary_items | featured_recommendation BOOLEAN NOT NULL DEFAULT FALSE; upper_price_known BOOLEAN NOT NULL DEFAULT TRUE |

Đã bỏ file V11/V12 khỏi thư mục migration nguồn. Tại mốc lịch sử này, chuỗi chỉ còn V1–V8; V2–V8 vẫn là seed, không cần thay nội dung seed cho việc gộp này. Entity, DTO, API và logic gợi ý không đổi. ERD vẫn có cùng 12 bảng và 136 cột.

## Database và bằng chứng

Kiểm tra database mới trên MySQL 9.2 cô lập, cổng 13317, schema smarttravel_test; không dùng database phát triển. Flyway đã áp dụng đúng 8 migration, history có version 1–8, không có V11/V12. Truy vấn xác nhận đủ 12 bảng/136 cột và index dọn DRAFT. JPA khởi tạo thành công với ddl-auto=validate. Log của lần chạy local ở `backend/target/baseline-v1-tests.log`.

`mvn test` đạt **85 test, 0 lỗi, 0 thất bại, 0 bỏ qua** trên database mới này. Không có thay đổi client nên không chạy lại build/test mobile/admin. MySQL 8.4 và nâng cấp database cũ vẫn cần bằng chứng riêng.

Đây là thay đổi baseline cho database mới, không phải migration nâng cấp DB đã chạy V1 cũ hoặc V11/V12. Các DB đó có thể gặp checksum mismatch hoặc applied migration not resolved khi dùng mã mới. Chưa thay flyway_schema_history, chạy repair hoặc xóa/dựng lại DB hiện có. Cần backup và thử phương án chuyển đổi trên bản sao trước khi áp dụng cho dữ liệu cần giữ.

Checksum giai đoạn 0 tiếp tục được giữ như bằng chứng lịch sử, không thay thành checksum V1 mới. Các báo cáo TRIP/REC nhắc V11/V12 là kết quả trước lần gộp này; [schema hiện hành](../../architecture/database-schema.md) và [tổng quan](../../codebase-summary.md) đã cập nhật baseline V1–V8.

Quay lại [mục lục báo cáo](../README.md).

## Kiểm tra ràng buộc, index và ảnh ngày 03/12/2026

Baseline V1–V8 dành cho database mới. V1 kiểm tra role USER/ADMIN và status của tài khoản/danh mục/địa điểm; role/status phân biệt hoa thường. JSON giờ mở cửa phải có schema_version=1, timezone Asia/Ho_Chi_Minh và đủ bảy ngày, mỗi ca là hai số phút 0–1440; kiểm tra thứ tự, start < end và không chồng ca tiếp tục do OpeningHours thực hiện. Gallery phải là mảng tối đa 10 URL không rỗng/không trùng. Sở thích là mảng mã danh mục hợp lệ; warnings là mảng chuỗi; generation_input và destination_snapshot phải là object khi có dữ liệu.

`osm_id` là định danh nguồn tùy chọn, không phải tên địa điểm: NULL được phép nhiều lần; giá trị khác NULL phải duy nhất toàn catalog, bao gồm địa điểm ẩn. Định dạng: seed/<slug chữ thường>, node/<số nguyên dương>, way/<số nguyên dương>, relation/<số nguyên dương>; tối đa 50 ký tự ASCII. Hai namespace khác nhau có thể dùng cùng số. API cũng kiểm tra định dạng; database bảo đảm uniqueness khi ghi đồng thời.

Đo EXPLAIN ANALYZE trên MySQL 9.2 cô lập, 50.000 chuyến, 200 tài khoản, 50.000 ngày và 50.000 hoạt động. Tài khoản 1 có 20.000 chuyến; tài khoản 100 có 150 chuyến, trong đó 50 SAVED. Đây là dữ liệu tổng hợp, một lần đo có cache, không phải benchmark production hay chứng nhận MySQL 8.4.

| Truy vấn | Trước | Sau | Thay đổi kế hoạch |
| --- | --- | --- | --- |
| User 1, SAVED, 20 dòng | 0,438 ms | 0,164 ms | Quét 56 dòng theo status rồi lọc user → lookup 20 dòng theo owner/status |
| User 100, SAVED, 20 dòng | 0,712 ms | 0,0635 ms | Đọc 150 dòng rồi sort → lookup có thứ tự 20 dòng |
| User 100, SAVED, offset 20 | 0,460 ms | 0,162 ms | Đọc 150 dòng rồi sort → lookup có thứ tự 40 dòng |

Thêm idx_itineraries_owner_status_updated(user_id,status,updated_at DESC,id DESC). Bỏ idx_users_email và idx_itineraries_share_token vì UNIQUE đã phục vụ lookup; bỏ idx_itinerary_days_itinerary và idx_itinerary_items_day vì kế hoạch trước/sau dùng uq_itinerary_day_number và uq_item_sequence. Giữ idx_itineraries_user: truy vấn count theo user chọn covering index này. Không bỏ các index còn lại chỉ dựa vào trùng tiền tố. SQL đo và output nằm trong backend/target/index-benchmark-queries.sql, index-before.log, index-after.log của lần kiểm tra.

Bổ sung 80 ảnh FOOD và 50 ảnh CULTURE vào seed hiện có, đủ 298/298 địa điểm có image_url. [Danh sách nguồn ảnh](../../../backend/scripts/seed-image-sources.json) lưu URL nguồn, URL ảnh và danh tính POI đối chiếu; 129 ảnh theo POI Google Maps, Beer Plaza theo bài viết riêng về nhà hàng. HTTP ảnh đã được kiểm tra tại thời điểm thu thập. URL ngoài có thể thay đổi; việc link trả ảnh không xác nhận quyền tái sử dụng.

Sáu POI tìm lại lệch tọa độ seed hơn 1 km, đã khớp tên/địa chỉ nhưng cần rà tọa độ riêng: Quán bún Liên, Quán Cây Ngô Đồng, Cua Đất, Mỳ Quảng Cô Tuyết, Chùa Bà Đa và Đình làng Nam Ô. Không sửa tọa độ trong đợt bổ sung ảnh này. Chi tiết khoảng cách nằm trong manifest.

Kiểm chứng cuối: Flyway áp dụng đủ 8 migration từ database trống, 12 bảng, 298 seed không thiếu ảnh, 10 CHECK mới được xác nhận trong information_schema. `mvn test`: 99 test, 0 failures, 0 errors, 0 skipped trên MySQL 9.2 cô lập. Database hiện có của người dùng không thay đổi; instance kiểm thử đã dừng.
