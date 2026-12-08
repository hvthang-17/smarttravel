# Trạng thái yêu cầu và nghiệm thu

[Cổng tài liệu](../README.md) · [Tổng quan mã nguồn](../codebase-summary.md) · [Tiêu chí và mã task](completion-plan.md)

Đồng bộ ngày 08/12/2026. Đây là trang trạng thái hiện tại; báo cáo theo chủ đề giữ chi tiết triển khai và bằng chứng từng đợt. “Đã triển khai” không đồng nghĩa đã nghiệm thu trên thiết bị hoặc môi trường phát hành.

## Tóm tắt hiện tại

| Hạng mục | Kết quả và giới hạn | Chi tiết |
| --- | --- | --- |
| Routing rate gate (rescan 1) | Đã sửa: phân biệt chờ/hết quota, FIFO và chia sẻ kết quả in-flight; GraphHopper dùng ngân sách làm giàu 8 giây ngoài transaction ghi. Chưa nghiệm thu API thật/APK sau sửa | [Định tuyến](../reports/features/routing-and-maps.md) |
| Danh mục admin (rescan 2) | Đã sửa response cũ ghi đè filter mới; hủy/guard request và thống kê độc lập. Chưa nghiệm thu browser/API thật | [Quản trị](../reports/features/administration.md) |
| Đăng ký mobile (rescan 3) | Đã thay lỗi Dio bằng thông báo nghiệp vụ Việt/Anh; chưa build/cài APK mới | [Tài khoản](../reports/features/accounts.md) |
| Geocoding admin (rescan 4) | Đã kiểm tra cấu trúc, finite và phạm vi tọa độ; chưa gọi dịch vụ thật trong đợt sửa | [Quản trị](../reports/features/administration.md) |
| Discovery (rescan 5) | Đã đo và tối ưu trên 20.000 dòng giả: tìm hiếm khoảng 36–40 xuống 3,5–4,2 ms; truy vấn phổ biến tăng nhẹ, deep OFFSET còn khoảng 69 ms. Chưa đo HTTP/tải đồng thời/MySQL 8.4 | [Hiệu năng discovery](../reports/engineering/discovery-search-performance.md) |
| Email reset | Gmail SMTP/Resend đã triển khai; SMTP chấp nhận thư thử và người dùng xác nhận đổi mật khẩu thành công. Còn ma trận lỗi/hết hạn/thu hồi phiên trên thiết bị | [Cấu hình và kiểm chứng](../reports/features/accounts.md#gmail-smtp) |
| GraphHopper GH-02–07 | Adapter, planner dùng ước tính khi thử ứng viên, cache/quota, tạo/sửa theo chặng, nguồn tuyến/ghi công và kiểm thử tự động đã có. Probe thật HTTP 200/26 điểm geometry; GH-08 còn E2E LAN/APK | [Routing và bản đồ](../reports/features/routing-and-maps.md) |
| Việt/Anh và cấu trúc | Hai client dùng dictionary trong package nội bộ shared; đã tách hook/view/API admin và storage mobile. Còn native/E2E, accessibility và backend code + params | [Ngôn ngữ](../reports/experience/localization-and-accessibility.md), [cấu trúc](../reports/engineering/source-structure-review.md) |

## Kiểm chứng mới nhất đã ghi nhận

| Tầng | Kết quả | Bằng chứng và phạm vi |
| --- | --- | --- |
| Backend | 166 test đạt | [Đợt discovery](../reports/engineering/discovery-search-performance.md), MySQL 9.2 cô lập, V1–V9; chưa chứng minh MySQL 8.4 hoặc DB vận hành |
| Mobile | Analyze sạch, 110 test đạt | [Đợt đăng ký](../reports/features/accounts.md#thông-báo-lỗi-đăng-ký-mobile--08122026); chưa build/cài APK mới |
| Admin | Build và 59 test đạt | [Đợt geocoding](../reports/features/administration.md#kiểm-tra-dữ-liệu-geocoding--08122026); chưa E2E với dịch vụ thật |

Các kết quả thuộc những lượt chạy riêng, không cộng dồn và không phải một lượt E2E toàn hệ thống. Đồng bộ tài liệu không chạy lại test sản phẩm. Kết quả cũ nằm trong [báo cáo theo chủ đề](../reports/README.md); [rescan 08/12](../reports/engineering/system-rescan-2026-12-08.md) giữ phát hiện ban đầu kèm kết quả xử lý.

## Phạm vi đã thống nhất

- Chỉ Đà Nẵng và sáu category BEACH/FOOD/CULTURE/CHECKIN/CAFE/NIGHTLIFE. Không HOTEL/booking/thanh toán.
- Giá theo người/lần ghé. Dự toán nhóm chỉ gồm hoạt động, không lưu trú/di chuyển; NULL khác 0. Chi phí phân theo category snapshot.
- Sở thích là category code, không có hệ tag riêng. Lựa chọn chuyến ưu tiên hơn hồ sơ.
- Google rating/count và review SmartTravel hiển thị riêng. Review nội bộ là phạm vi bổ sung được chấp thuận; không chứng nhận người viết đã ghé điểm.
- Không thêm engine_version, route_provider/route_calculated_at, google_place_id/data_updated_at/source_url/verified_at. Trường source đã được thảo luận nhưng chưa có trong schema. IMP-12/CAT-03 cập nhật Google định kỳ được người dùng yêu cầu bỏ qua; giữ cập nhật thủ công. Đây là điều chỉnh phạm vi FR-04 gốc, không phải tích hợp tự động đã hoàn thành.
- OAuth, chatbot/chỉnh sửa ngôn ngữ tự nhiên, undo/revision, đa thành phố và báo sai dữ liệu tổng quát chưa thuộc MVP. Báo cáo review tối thiểu đã có nơi tiếp nhận.

## FR-01 đến FR-16

| Yêu cầu | Phần đã triển khai | Bằng chứng | Còn cần nghiệm thu / hoàn thiện |
| --- | --- | --- | --- |
| FR-01 Tài khoản | Đăng ký/login, JWT/role/lock, reset nguyên tử, thu hồi phiên và xóa tài khoản có xác thực lại | [USER/AUTH](../reports/features/accounts.md) | Đã xác nhận đổi mật khẩu; còn ma trận lỗi/hết hạn/phiên và E2E hai tài khoản/thiết bị; AUTH-02, QA-02 |
| FR-02 Hồ sơ | GET/PUT travelerProfile, category preferences, mặc định và language; cache theo phiên/user, không gán pref_* cũ | [USER/AUTH](../reports/features/accounts.md), [UX](../reports/experience/localization-and-accessibility.md) | E2E đăng nhập lại/thiết bị khác trên native; QA-02 |
| FR-03 Tìm/lọc | Tên Việt/Anh, category/sở thích/giá, chỉ ACTIVE, phân trang và trạng thái rỗng/lỗi | [DISC](../reports/features/catalog-and-discovery.md#khám-phá-và-yêu-thích) | E2E native và dữ liệu phát hành; QA-02 |
| FR-04 Chi tiết | Ảnh/bản dịch, giờ tuần, giá/thời lượng và hai nguồn đánh giá | [DISC](../reports/features/catalog-and-discovery.md#khám-phá-và-yêu-thích), [REV](../reports/features/reviews-and-moderation.md) | Google định kỳ đã bỏ khỏi phạm vi hiện tại; giữ nhập thủ công và xác minh catalog thật |
| FR-05 Yêu thích | API chủ sở hữu, thao tác lặp, nút lưu/list và lựa chọn wizard; chính sách điểm ẩn | [FAV](../reports/features/catalog-and-discovery.md#khám-phá-và-yêu-thích) | E2E tài khoản A/B, QA-02 |
| FR-06 Wizard | Mặc định hồ sơ, ngày 1–7/khách 1–10, budget/pace/category/transport/origin, required/excluded; lưu bản nhập/key theo user/backend và lookup trước phục hồi request chưa rõ kết quả | [TRIP](../reports/features/itinerary-generation.md#wizard-draft-recovery) | Kiểm tra background/force-stop trên Android, storage lỗi thực và usability; không nhận widget restart là native nghiệm thu |
| FR-07 Gợi ý | Chấm điểm nội dung, chèn tham lam/tìm kiếm cục bộ, giờ/ngân sách và PARTIAL; form admin nhập lý do tiêu biểu, seed V3/V5/V6 biên tập ba điểm tiêu biểu | [REC](../reports/features/itinerary-generation.md#cơ-chế-gợi-ý-cá-nhân-hóa), [IMP](../reports/features/catalog-and-discovery.md#cải-tiến-imp-02–06-ngày-01122026) | Xác minh catalog thực, hiệu năng và usability; không coi dữ liệu seed đã được kiểm chứng thực địa |
| FR-08 Hoạt động/chặng | Chặng từ origin/điểm trước; provider/cache/haversine/unknown tách rõ | [MAP](../reports/features/routing-and-maps.md) | GraphHopper đã triển khai và probe trực tiếp đạt; còn E2E APK, không tính chặng quay về origin |
| FR-09 Chỉnh sửa/tính lại | Ownership, version/409, giữ snapshot khi sửa ghi chú, lấy snapshot mới khi thay điểm | [EDIT](../reports/features/itinerary-management.md#chỉnh-sửa-và-tính-lại), [UX](../reports/experience/localization-and-accessibility.md) | E2E native, lỗi mạng trong chuỗi sửa/lưu/mở lại |
| FR-10 Tổng/ngân sách | Server tính unit price × khách, cộng mọi ngày, breakdown category và costComplete | [REC](../reports/features/itinerary-generation.md#cơ-chế-gợi-ý-cá-nhân-hóa), [EDIT](../reports/features/itinerary-management.md#chỉnh-sửa-và-tính-lại) | Kiểm tra catalog thực/giá thiếu trong E2E, không nhận tổng là toàn chi phí du lịch |
| FR-11 Quản lý chuyến | Lưu DRAFT/SAVED, đổi tên, copy độc lập và xóa DB, không sao token | [TRIPS](../reports/features/itinerary-management.md#lưu-trữ-sao-chép-và-chia-sẻ) | E2E nhiều phiên và dọn nháp trong vận hành |
| FR-12 Lịch sử | Phân loại theo endDate và ngày Đà Nẵng, tìm/lọc/phân trang | [TRIPS](../reports/features/itinerary-management.md#lưu-trữ-sao-chép-và-chia-sẻ) | E2E refresh/đổi thiết bị, QA-02 |
| FR-13 Bản đồ | Marker ngày/thứ tự, hình học tuyến thật, mở điều hướng ngoài; đọc SAVED đã tải trong phiên khi mất mạng | [MAP](../reports/features/routing-and-maps.md) | Native Android; GraphHopper đã probe thật, chưa nghiệm thu toàn luồng; không suy ra cache bền vững qua khởi động lại |
| FR-14 Quản trị nội dung | CRUD/ẩn/khôi phục, ảnh/bản dịch/giá/giờ/thời lượng, featuredReason; PATCH status riêng, version/409 và giữ bản sửa; audit cùng transaction | [CAT/AUD](../reports/features/catalog-and-discovery.md#quản-trị-catalog), [IMP](../reports/features/catalog-and-discovery.md#cải-tiến-imp-02–06-ngày-01122026) | Áp dụng V9/V10 đúng DB đích và E2E; xác minh dữ liệu trước phát hành |
| FR-15 Quản trị user | Tìm/lọc/page, role/lock, tự bảo vệ và admin cuối cùng, thu hồi phiên và audit | [ADM](../reports/features/administration.md) | Hồi quy phát hành trên môi trường đích, QA-01/02 |
| FR-16 Audit | Ghi chung transaction, list/filter/page/export CSV, lọc bí mật, ẩn danh khi xóa user | [CAT/AUD](../reports/features/catalog-and-discovery.md#quản-trị-catalog), [ADM](../reports/features/administration.md) | Kiểm tra vận hành/quyền trên môi trường đích, QA-01/02 |

## NFR, dịch vụ ngoài và phát hành

| Nhóm | Hiện trạng | Phần còn mở |
| --- | --- | --- |
| Xóa dữ liệu cá nhân (NFR-03) | Tự xóa có mật khẩu/xác nhận/transaction; cascade và ẩn danh audit | E2E dữ liệu liên quan và link chia sẻ trên DB đích |
| Chia sẻ | Trang HTML công khai, deep link, public DTO; thu hồi/tạo lại/hết hạn | Kiểm tra deep link và phiên bản ứng dụng native phát hành |
| Dashboard | Chỉ số DB thật, kỳ 7/30/90 ngày theo Đà Nẵng | E2E dashboard triển khai |
| Thời tiết | Timezone/locale, cache/stale/fallback, mốc mô hình và retry | Kiểm tra mạng trên thiết bị; test unit không phụ thuộc Internet |
| Việt/Anh và accessibility | Tài nguyên chung, language hồ sơ, fallback, giữ bản sửa, điều chỉnh chữ lớn/focus/vùng bấm | UX-01 còn rà thông báo động; UX-03 chưa nghiệm thu Android, không công bố iOS/Flutter web |
| DB và migration | V1–V9 hiện hành: V1–V8 baseline đã gộp, V9 index discovery; 12 bảng ứng dụng/140 cột trên MySQL 9.2 test riêng | MySQL 8.4, DB đích/DB cũ/checksum, nâng cấp và rollback trên bản sao |
| CI | Workflow hiện chỉ workflow_dispatch, backend/mobile checks và admin build | Chưa bật push/PR, chưa chạy test admin, Node CI cần đối chiếu yêu cầu bộ test |
| Hiệu năng/observability | Chưa có bằng chứng đo đạt mục tiêu | p95, thời gian engine/provider, request ID, tỷ lệ kết quả/fallback; QA-03/OPS |
| Usability | Chưa có nghiên cứu đủ người | Ít nhất 5 người, tỷ lệ hoàn thành trong 3 phút; QA-04 |
| Vận hành | Cấu hình qua biến môi trường, adapter/test guard đã có | HTTPS, endpoint/chi phí được duyệt, backup/restore và chính sách dọn nháp được kiểm chứng |

## Ưu tiên sau review 01/12/2026

1. IMP-02–05 đã triển khai; nghiệm thu Android/DB đích theo IMP-27/28, tiếp tục xác minh dữ liệu IMP-06.
2. IMP-07–09 đã triển khai và qua kiểm tra tự động; chuyển ca Android background/force-stop sang IMP-27/28.
3. Nghiệm thu toàn luồng Việt/Anh và trạng thái lỗi/offline; email đã xác nhận đổi mật khẩu, GraphHopper còn E2E APK.
4. Nghiệm thu Android/admin/DB đích; đo engine/khóa transaction, hoàn thiện CI, cấu hình release và vận hành.

Chi tiết ảnh hưởng, vị trí mã và điều kiện hoàn tất nằm trong [review](../reports/engineering/current-feature-review.md#3-phát-hiện-cần-xử-lý); các việc được gắn lại vào mốc hiện có trong [kế hoạch](completion-plan.md#21-công-việc-bổ-sung-từ-review-01122026).

## Theo dõi các gói cải tiến IMP

Kế hoạch ngày 01/12 đã được chia thành **30 task IMP-01–30** trong [kế hoạch chi tiết](completion-plan.md#21-công-việc-bổ-sung-từ-review-01122026). Các mã này làm rõ phần còn thiếu của mốc cũ, không phủ nhận phần đã triển khai. Lập kế hoạch không đồng nghĩa đã sửa hoặc nghiệm thu.

| Gói | Mã task | Trạng thái cập nhật 08/12/2026 | Bằng chứng còn cần để đóng |
| --- | --- | --- | --- |
| A. Sự cố kết nối APK | IMP-01 | Đã giải quyết sự cố theo xác nhận người dùng ngày 01/12/2026: điện thoại và máy tính trước đó chưa cùng Wi-Fi; sau khi kết nối cùng mạng, APK tải được dữ liệu. Không cần sửa code cho sự cố này | Các ca chi tiết địa điểm, cold start và phiên cũ chưa được xác nhận riêng; chuyển sang hồi quy IMP-27, không giữ sự cố P0 mở |
| A. Cấu hình API | IMP-02 | Đã triển khai và đạt analyze/test; URI validation, bỏ IP LAN cố định, release thiếu URL báo lỗi, hộp thoại API chỉ đọc và runbook | Cài bản mới/kiểm tra cold start và hộp thoại trên Android trong IMP-27/28 |
| A. Trạng thái catalog | IMP-03 | Đã triển khai và đạt backend/API test; status-only, trạng thái đích lặp an toàn, audit cùng transaction | Hồi quy UI–DB thật trên môi trường đích trong IMP-27 |
| A. Version catalog | IMP-04 | Đã triển khai; version hiện nằm trong V1, concurrent PUT 200/409; browser fixture giữ bản sửa/đối chiếu/tải lại có xác nhận ở hai form | Đối chiếu baseline hiện hành với Flyway history DB đích và E2E hai phiên thật |
| A. Form tiêu biểu | IMP-05 | Đã triển khai trim/240 ký tự/NULL/reload hợp đồng và form admin; test payload/backend/browser đạt | E2E form với DB đích, sau áp dụng migration |
| A. Dữ liệu tiêu biểu | IMP-06 | Đã biên tập ba điểm seed (hiện trong V3/V5/V6) và kiểm tra cấu trúc 298 điểm seed, ca chuyến một ngày chọn tiêu biểu đạt; chưa đóng nghiệm thu catalog phát hành | Xác minh giá/giờ/tọa độ/ảnh/Google; V5 hiện chứa 06:00–17:30 cả tuần cho bốn lịch CULTURE còn NULL theo người dùng; áp dụng dữ liệu lên DB đích có kiểm soát |
| B. Bản nhập wizard | IMP-07 | Đã triển khai lưu form/schema/thời điểm theo user/backend, khôi phục/bỏ rõ ràng; lỗi storage giữ form, dữ liệu hỏng không bị tự gán | Nghiệm thu storage/background/force-stop trên Android thật; widget/storage test không thay native |
| B. Pending và chống trùng | IMP-08 | Đã triển khai persist trước POST, recovery bằng key cũ, lookup đúng owner; 404/quá hạn không tự generate; từ chối input xác định cho sửa/key mới | E2E mất phản hồi sau commit trên thiết bị/server đích; cài backend và APK mới cùng hợp đồng |
| B. Đổi phiên | IMP-09 | Đã triển khai clear/revoke local draft theo owner, chặn write và response A muộn sau đổi B; 401/logout dọn dữ liệu; 52 mobile test và 89 backend test đạt | Hồi quy A/B và xóa tài khoản trên Android với storage thật theo IMP-27 |
| C. Email reset | IMP-10 | Mở lại 08/12/2026: Gmail SMTP đã triển khai bên cạnh Resend, có kiểm thử MIME/transport/luồng reset và cấu hình riêng | SMTP nhận thư thử; người dùng xác nhận đổi mật khẩu hoạt động. Còn ma trận lỗi/hết hạn/thu hồi phiên trên thiết bị |
| C. Tuyến đường thật | IMP-11 | Mở lại qua GH-02–07: GraphHopper Cloud, cache/quota, tạo/sửa và ghi công đã triển khai | Probe thật HTTP 200; GH-08 còn E2E LAN/APK, không cần Linux/Docker |
| C. Google định kỳ | IMP-12 / CAT-03 | Bỏ qua theo yêu cầu người dùng; ngoài phạm vi thực hiện hiện tại, không đánh dấu hoàn thành | Không chặn đóng Gói C/MVP; giữ số liệu Google, cập nhật thủ công và tách Google/app rating |
| D. Ngôn ngữ và UI | IMP-13–15; IMP-16 | IMP-13/14 đã bổ sung dịch và lưu ngôn ngữ ngày 08/12; chưa có backend code + params hoặc nghiệm thu E2E đầy đủ; IMP-15/16 chưa đóng | Thông báo động Việt/Anh, lỗi/rỗng/retry và policy cache có kiểm tra tương ứng |
| E. Hiệu năng | IMP-17–21 | Đã có các sửa transaction/giới hạn ứng viên, catalog và discovery với số đo SQL cục bộ; chưa đủ bằng chứng đóng toàn gói IMP-17–21 theo NFR | Benchmark trước/sau; transaction/idempotency/constraints và phân trang/bundle không hồi quy |
| F. CI và vận hành | IMP-22–26 | Chưa bắt đầu phần cải tiến; có workflow thủ công và baseline lịch sử | CI tự chạy đủ checks, APK release, config, MySQL 8.4 fresh/upgrade và restore có bằng chứng |
| G. Nghiệm thu | IMP-27–30 | Chưa bắt đầu nghiệm thu bản cải tiến; kế hoạch/tài liệu ban đầu đã cập nhật | E2E Android/admin/DB, accessibility, usability và checklist phát hành trên đúng bản sửa |

Sự cố **IMP-01 đã giải quyết**; phần mã IMP-02–05, IMP-07–09 đã qua kiểm tra tự động. IMP-06 còn xác minh catalog; IMP-10 đã mở lại và người dùng xác nhận đổi mật khẩu; IMP-11 được thay bằng gói GraphHopper GH-02–08; IMP-12/CAT-03 tiếp tục ngoài phạm vi. Có thể tiếp tục nghiệm thu IMP-13–15 và chuẩn bị CI/DB test IMP-22/25 theo phạm vi hiện tại; native/E2E vẫn thuộc IMP-27/28. Bằng chứng: [gói A](../reports/features/catalog-and-discovery.md#cải-tiến-imp-02–06-ngày-01122026), [gói B](../reports/features/itinerary-generation.md#wizard-draft-recovery).

Khi bắt đầu từng task, tách dòng tương ứng trong bảng này nếu các task cùng gói có trạng thái khác nhau; ghi ngày, trạng thái và link bằng chứng. Không cập nhật trạng thái riêng ở báo cáo review. P2 được nâng ưu tiên khi có bằng chứng vi phạm NFR hoặc người dùng chọn mở rộng phạm vi.


Mốc 13/14 chưa đủ bằng chứng đóng nghiệm thu. Ưu tiên APK mới, E2E Android/admin/DB đích, deep pagination, benchmark tải, CI và backup/restore; xem tiêu chí trong [kế hoạch](completion-plan.md).
