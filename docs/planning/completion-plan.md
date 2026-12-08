# Kế hoạch hoàn thiện và đồng bộ SmartTravel

[Cổng tài liệu](../README.md) · [Trạng thái hiện tại](../planning/requirements-status.md)

Cập nhật: 08/12/2026, đồng bộ email, GraphHopper và Việt/Anh. Trạng thái hiện tại xem [requirements-status.md](requirements-status.md); tiêu chí chưa nghiệm thu vẫn giữ mở. Đây là backlog thực hiện, không phải xác nhận các chức năng bên dưới đã hoàn thành. Phạm vi backend, mobile, admin; mỗi gói triển khai theo thứ tự hợp đồng -> backend -> client -> kiểm thử -> cập nhật bằng chứng.

## 1. Phạm vi đã thống nhất

- 12 bảng trong [ERD](../architecture/erd/smarttravel.mmd), baseline gộp V1–V8, cộng V9__index_discovery_names.sql mới ngày 08/12/2026 cho tìm tên discovery. Theo yêu cầu dựng lại DB, version catalog đã gộp vào V1; tiêu biểu/giờ CULTURE gộp vào seed V3/V5/V6. DB cũ không nâng cấp trực tiếp, không repair checksum mù. Không quay lại mô hình 33 bảng.
- Danh mục BEACH, FOOD, CULTURE, CHECKIN, CAFE, NIGHTLIFE. Sở thích hồ sơ là categories.code; không có interest_tags/destination_interests riêng.
- Bỏ HOTEL, lưu trú, booking, thanh toán. Ngân sách chỉ cộng chi phí hoạt động cho cả nhóm; không cộng tiền di chuyển. Vẫn tính thời gian/khoảng cách và hiển thị tuyến đường.
- Giá mỗi người/lần ghé; giữ unit_price_vnd snapshot, estimated_cost_vnd tổng nhóm và category_code snapshot. NULL khác 0.
- Giờ mở cửa JSON tuần là dữ liệu chuẩn; openingHours API là chữ hiển thị tương thích, openingSchedule là cấu trúc nhập/đọc.
- Rating Google và review SmartTravel tách biệt. Review nội bộ thuộc phạm vi bổ sung đã được người dùng chấp thuận; không tự xác nhận người viết đã đến địa điểm.
- Giữ các quyết định bỏ engine_version, route_provider, route_calculated_at và metadata nguồn/thời điểm bị loại. Quyết định cuối hiện chưa thêm source vào schema; nếu muốn source cần chốt và migration mới riêng. Phần thời điểm nguồn của FR-04 gốc là giới hạn phạm vi, không được nhận là đã đáp ứng.
- Không tự đưa OAuth, chỉnh sửa ngôn ngữ tự nhiên, lịch sử phiên bản/hoàn tác, hệ thống báo sai nội dung tổng quát, đa thành phố hoặc hệ thống AI nhiều lần chạy vào MVP. Các nút đang mô phỏng phải ẩn hoặc thể hiện đúng trạng thái chưa hỗ trợ.

## 2. Hiện trạng và cách dùng kế hoạch

Kế hoạch này giữ mã việc và tiêu chí nghiệm thu. [Trạng thái yêu cầu](requirements-status.md) là trang tiến độ hiện hành; [mục lục báo cáo](../README.md#báo-cáo-theo-chủ-đề) cung cấp bằng chứng theo mốc. Không dùng phần mô tả thiếu chức năng trong review cũ làm trạng thái hiện tại.

| Nhóm | Hiện trạng được ghi nhận | Phần còn mở |
| --- | --- | --- |
| SYNC và Mốc 3–12 | Đã triển khai các hợp đồng và luồng chính, có báo cáo/kiểm thử từng mốc | Email thật, route endpoint được duyệt, xác minh catalog và E2E toàn chuỗi; IMP-12/CAT-03 bỏ qua theo người dùng |
| Mốc 13 UX | Tài nguyên Việt/Anh, hồ sơ language, bảo vệ bản sửa và bố cục responsive; mobile 40 test, admin 22 test/build | Rà thông báo động và nghiệm thu Android native; iOS/Flutter web chưa công bố hỗ trợ |
| BASE và Mốc 14 | Test guard, runbook và CI thủ công đã có | DB cũ/MySQL 8.4, CI push/PR + test admin, hiệu năng, usability, backup/restore và phát hành |

Kết quả kiểm tra mới ngày 01/12 và giới hạn nghiệm thu được ghi ở [trạng thái yêu cầu](requirements-status.md#kiểm-chứng-mới-nhất-đã-ghi-nhận). Mốc có mã đã triển khai vẫn có thể chưa đủ điều kiện nghiệm thu tích hợp hoặc phát hành.

## 2.1. Công việc bổ sung từ review 01/12/2026

Đây là kế hoạch thực hiện tiếp từ [review mã nguồn](../reports/engineering/current-feature-review.md), không làm lại Mốc 1–14. Các mã **IMP-01–30** chia nhỏ phần còn mở và ánh xạ về mã gốc. Task IMP không có nghĩa là tính năng mới hoặc lỗi đã được sửa. Trạng thái chỉ theo dõi tại [requirements-status](requirements-status.md#theo-dõi-các-gói-cải-tiến-imp).

### Nguyên tắc thực hiện

- Ưu tiên lỗi chặn sử dụng và mất cập nhật, sau đó khép kín chức năng, tích hợp, đo hiệu năng và nghiệm thu. P0 là sự cố chặn luồng cần chẩn đoán ngay; không suy từ triệu chứng sang nguyên nhân chưa có log.
- Mỗi task triển khai theo thứ tự hợp đồng → backend → client → kiểm thử → tài liệu. Một task có thể chia thành nhiều thay đổi nhỏ, nhưng chỉ đóng khi đủ tiêu chí của toàn task.
- Giữ 12 bảng và các quyết định phạm vi làm điểm xuất phát. Nếu cần version catalog, mã thông báo snapshot hoặc dữ liệu khác trong DB, lập migration kế tiếp sau khi kiểm tra chuỗi Flyway thực tế; không sửa lại V1–V8 đã áp dụng. Không thêm bảng chỉ để phục vụ kế hoạch.
- Không tự đăng ký provider, gửi email thử tới người khác hoặc thêm dependency. Chuẩn bị adapter, fixture và cấu hình trước; nghiệm thu kênh thật dùng tài khoản/địa chỉ/provider được người dùng chỉ định.
- Offline bền vững cho chuyến đã lưu là phần mở rộng cần chốt ở IMP-16; LLM, học hành vi, lịch tránh lặp giữa các chuyến và đổi lịch theo thời tiết chưa phải điều kiện đóng MVP.
- Chưa gắn deadline hay ngày công vì chưa có nhân lực và tốc độ thực hiện được xác nhận. Thứ tự và điều kiện chuyển gói dưới đây là căn cứ triển khai.

### Lộ trình và phụ thuộc

| Gói | Task | Thứ tự / phụ thuộc | Điều kiện chuyển gói |
| --- | --- | --- | --- |
| A. Kết nối và an toàn catalog | IMP-01–06 | Theo kết quả IMP-01 tại trang trạng thái; tiếp IMP-03 → 04 → 05 → 06. IMP-02 cải tiến cấu hình/hướng dẫn | APK truy cập API đúng; hai admin không làm mất cập nhật; điểm tiêu biểu nhập và sử dụng được |
| B. Giữ bản nhập và phiên | IMP-07–09 | Sau 01; 07 → 08 → 09 | Khôi phục wizard/retry đúng tài khoản, không mất key hoặc lộ dữ liệu qua đổi phiên |
| C. Tạm hoãn / ngoài phạm vi | IMP-10 mở lại và đã xác nhận đổi mật khẩu; IMP-11 thay bằng GraphHopper; IMP-12 bỏ qua | Theo quyết định người dùng | Gmail/GraphHopper đã triển khai; còn nghiệm thu tuyến APK và lỗi email native; Google tự động ngoài phạm vi |
| D. Ngôn ngữ và độ bền UI | IMP-13–16 | 13 → 14; 15 sau 01/03; 16 sau 09 và quyết định phạm vi offline | Việt/Anh, lỗi/rỗng/retry đúng; offline có phạm vi rõ và bằng chứng tương ứng |
| E. Hiệu năng và chất lượng engine | IMP-17–21 | Đo 17 trước refactor 18/19; 20 và 21 dựa trên số đo; cần catalog 06 | Có số đo trước/sau, không phá ràng buộc, idempotency hay quyền |
| F. Cấu hình và vận hành | IMP-22–26 | Chuẩn bị 22/24/25 sớm sau 01; 23 sau 02; 26 sau 25 | CI, release, DB nâng cấp và restore trên môi trường riêng đều có bằng chứng |
| G. Nghiệm thu và tài liệu | IMP-27–30 | Ca hồi quy chạy ngay từng gói; nghiệm thu cuối 27/28 sau A–F, 29 sau 06/19 | Không còn P0/P1 thuộc phạm vi; bằng chứng và giới hạn phản ánh đúng bản phát hành |

Không chờ hết gói E mới bật CI hoặc chuẩn bị DB test. Phụ thuộc trong từng task là điều kiện cứng; thứ tự gói là trình tự ưu tiên chung.

### Gói A — Kết nối APK và an toàn dữ liệu catalog

| Task / mã gốc / tier | Công việc cụ thể | Tiêu chí nghiệm thu và ca kiểm tra |
| --- | --- | --- |
| **IMP-01 · P0** — OPS-01, QA-02 · Mobile/backend | Chẩn đoán sự cố APK không tải dữ liệu dù trình duyệt điện thoại mở được API. Ghi nhận bản APK đang cài, API URL thực tế, màn lỗi, request path/status và lỗi deserialize/secure storage nếu có; thu log ADB khi thiết bị được kết nối. Đối chiếu `/destinations/discover`, `/categories` và model, không chỉ `/health`. Không log token/password/body riêng tư. | Tái hiện được hoặc có log đủ xác định tầng lỗi; sửa nguyên nhân đã chứng minh. Chính APK cài trên Android tải danh mục/địa điểm/chi tiết qua Wi-Fi, thử khởi động nguội và phiên cũ. Backend trả 200 từ máy tính không thay bằng chứng app tải được. |
| **IMP-02 · P1** — OPS-01, UX-02 · Mobile/docs; sau 01 | Chuẩn hóa cấu hình API dev LAN/USB và release; kiểm tra URI/scheme/path `/api/v1`, không âm thầm quay về IP LAN cũ khi cấu hình sai. Tạo hướng dẫn build nhất quán, cách nhận biết API đích trong màn chẩn đoán phù hợp; không cho tùy ý gửi token tới host lạ. | Build với URL đã chọn gọi đúng đích; URL sai báo lỗi cấu hình rõ. Thử LAN đúng/sai, không mạng, 401/5xx và cài cập nhật APK. Runbook giải thích IP đổi, debug/release và cache Gradle; không hardcode IP hiện tại làm cấu hình phát hành. |
| **IMP-03 · P1** — CAT-01, AUD-01 · Backend/admin | Tách request đổi trạng thái khỏi cập nhật toàn bộ địa điểm; chỉ ghi `status` và trường hệ thống liên quan. Giữ chính sách danh mục ẩn, quyền admin, audit cùng transaction và response envelope. Sửa nút admin dùng hợp đồng mới. | Admin A đổi tên/tọa độ; B từ danh sách cũ ẩn/hiện không làm mất thay đổi A. Payload không thể sửa lén trường ngoài hợp đồng; lỗi quyền/FK/policy rollback cả dữ liệu và audit, UI không báo thành công giả. |
| **IMP-04 · P1** — CAT-01, SYNC-04 · Backend/admin/DB; sau 03 | Thiết kế version cho cập nhật nội dung catalog địa điểm/danh mục; chọn cơ chế optimistic locking nhất quán, không chỉ khóa hàng rồi chấp nhận form cũ. Bổ sung DTO/type/form và migration nếu cần. Quy định rõ cạnh tranh giữa sửa nội dung và đổi trạng thái. | Hai form cùng version: lần đầu lưu đúng, lần sau nhận 409 và giữ bản sửa để tải/đối chiếu lại; thiếu version không âm thầm ghi đè. Null/field vắng mặt khác nhau, ảnh/giờ/bản dịch không bị xóa ngoài ý muốn. Test cập nhật đồng thời và migration. |
| **IMP-05 · P1** — CAT-01, REC-01/04 · Admin/backend; sau 04 | Thêm `featuredReason` vào type/draft/form tạo và sửa; nhập, xóa về NULL, giới hạn theo DTO 240 ký tự, trim và lỗi validation. Giải thích nhãn tiêu biểu là ưu tiên có điều kiện; không đồng nghĩa required. | Tạo/sửa/xóa/reload giữ đúng; không gửi field thì giữ dữ liệu cũ, gửi NULL thì xóa theo hợp đồng. Test payload/UI với rỗng, quá dài, tiếng Việt/Anh, lỗi API và 409. |
| **IMP-06 · P1** — BASE-02, CAT-01, REC-01/04 · Dữ liệu/backend/admin; sau 05 | Rà catalog sáu category: ACTIVE, tọa độ, giờ tuần/qua đêm, giá mỗi người, thời lượng, ảnh, bản dịch và thống kê Google. Biên tập tập điểm tiêu biểu có căn cứ; áp dụng qua API hoặc script cập nhật có kiểm soát, không sửa seed đã chạy. Lập danh sách dữ liệu còn chưa xác minh. | Chuyến một ngày trên catalog biên tập thử được điểm tiêu biểu khả thi; điểm đầu bảng đóng cửa/đắt/ở excluded phải được bỏ qua đúng, required được giải thích nếu thiếu. Test một ngày, 7 ngày, ít dữ liệu và giá NULL; snapshot chuyến cũ giữ nguyên. |

Điểm sửa chính: `mobile/lib/core/network/api_client.dart`, repository/model destination, `DestinationService`, `DestinationDto`, form và `DestinationList` admin. Chỉ chọn thiết kế/migration cụ thể sau khi xác nhận hợp đồng và DB tại thời điểm triển khai.

### Gói B — Bản nhập wizard, chống trùng và đổi phiên

| Task / mã gốc / tier | Công việc cụ thể | Tiêu chí nghiệm thu và ca kiểm tra |
| --- | --- | --- |
| **IMP-07 · P1** — TRIP-01/03, UX-02 · Mobile | Tách model bản nhập wizard khỏi state màn hình; lưu input, bước hiện tại, schema version và thời điểm cập nhật theo user bằng cơ chế lưu cục bộ phù hợp đã có. Khôi phục/bỏ bản nhập rõ ràng; kiểm tra lại ngày/category/favorites khi khôi phục dữ liệu cũ. Không lưu JWT cùng bản nhập. | Back/đóng app/khởi động lại còn bản nhập đúng chủ; ngày đã qua hoặc điểm bị ẩn có thông báo, không tự đổi sang category/địa điểm khác. Phân biệt bản nhập local với DRAFT server. Storage lỗi không làm mất bản đang sửa trong bộ nhớ. |
| **IMP-08 · P1** — TRIP-03, UX-02 · Mobile/backend; sau 07 | Lưu bền vững input chuẩn hóa, generation key và trạng thái pending trước request. Retry request chưa rõ kết quả dùng lại cùng key; input thay đổi tạo request mới. Khôi phục kết quả bằng hợp đồng idempotency đang có, chỉ thêm lookup nếu cần và phải kiểm quyền. | Ngắt response sau server commit, kill app rồi mở lại/retry chỉ nhận một chuyến. Hai request đồng thời cùng key không tạo trùng; key khác input trả 409. Phục hồi request sau thời hạn dọn DRAFT phải báo không còn kết quả và yêu cầu tạo mới rõ ràng, không tự tạo bản khác. |
| **IMP-09 · P1** — USER-01, AUTH-01/03, UX-02 · Mobile/backend; sau 07/08 | Rà namespace bản nhập/cache theo user, hủy/loại kết quả request thuộc phiên cũ. Xóa dữ liệu riêng khi logout/xóa tài khoản, bảo đảm login A/B không nhận nhầm draft/key. Quy định xử lý phiên hết hạn khi đang lưu hoặc generate. | Test A gửi request → logout → B login → response A về muộn: B không thấy dữ liệu A. App restart/token hết hạn không báo lưu giả, dữ liệu chỉ được khôi phục cho chủ hợp lệ theo chính sách đã chốt. |

Điểm sửa chính: `TripWizardScreen`, itinerary provider/repository, auth/session storage và các test retry. Không tự thêm dependency lưu trữ trước khi kiểm tra khả năng tái sử dụng cơ chế hiện có.

### Gói C — Email và tuyến đường thật

IMP-12/CAT-03 tiếp tục ngoài phạm vi; giữ số liệu Google và chức năng nhập thủ công. IMP-10 đã mở lại với Gmail SMTP: probe gửi thành công và người dùng xác nhận đổi mật khẩu. IMP-11 đã mở lại bằng GraphHopper Cloud GH-02–07, probe trực tiếp HTTP 200; GH-08 còn nghiệm thu APK/LAN. Không cần Linux/Docker hoặc tự host OSRM.

| Task / mã gốc / tier | Công việc cụ thể | Tiêu chí nghiệm thu và ca kiểm tra |
| --- | --- | --- |
| **IMP-10 · P1 · Đã triển khai Gmail SMTP** — AUTH-02, OPS-01 · Backend/mobile | Đã có sender SMTP/Resend, cấu hình ngoài Git, UI request/reset, kiểm thử MIME/transport/token và thu hồi phiên; backend 155 test đạt. | SMTP đã nhận thư thử và người dùng xác nhận đổi mật khẩu. Còn kiểm tra đầy đủ lỗi gửi/resend/hết hạn/phiên trên native; tiếp tục giữ response không lộ email tồn tại. |
| **IMP-11 · P1 · Mở lại qua GraphHopper** — MAP-01/03, OPS-01 · Backend/mobile | Chốt provider và hỗ trợ thực tế từng phương tiện với cấu hình/chi phí được chấp thuận. Rà URL/key/quota, timeout/cache và dữ liệu tuyến lưu trong chuyến; test provider fixture trước khi dùng kênh thật. Không tự coi một profile lái xe là xe máy nếu provider không hỗ trợ. | Thành công/cache/429/timeout/sai geometry/offline đúng nguồn và NULL. HAVERSINE không vẽ đường giao thông giả; provider thật chạy đúng phương tiện đã công bố. Map/timeline khớp, giới hạn không có chặng về origin rõ. |
| **IMP-12 · Bỏ qua theo người dùng** — CAT-03 · Ngoài phạm vi hiện tại | Không triển khai chốt nguồn, cập nhật Google định kỳ, đối soát điểm hoặc xử lý job lặp trong gói này. Giữ số liệu Google và thao tác cập nhật thủ công qua admin hiện có. | Không là điều kiện đóng Gói C/MVP; không nhận là đã tích hợp tự động. Google/app rating tiếp tục tách riêng, không đổi schema hoặc các quy tắc dữ liệu đã có. |

GH-02–07 đã triển khai và kiểm thử tự động. Tiêu chí provider thật được nghiệm thu từng phần: probe HTTP 200 đã đạt, chuỗi tạo/sửa trên APK vẫn mở. Phần email đã có xác nhận sử dụng thực tế; xem báo cáo tài khoản cho bằng chứng và phần chưa nghiệm thu.

### Gói D — Ngôn ngữ, lỗi và offline

| Task / mã gốc / tier | Công việc cụ thể | Tiêu chí nghiệm thu và ca kiểm tra |
| --- | --- | --- |
| **IMP-13 · P1** — UX-01, REC-04, SYNC-01 · Backend/mobile/admin | Lập danh mục lý do/cảnh báo/lỗi động; thống nhất code + params, lớp render Việt/Anh và fallback cho snapshot/response cũ. Tách tên địa điểm/nội dung người dùng khỏi chuỗi phải dịch. Chỉ migrate snapshot nếu thiết kế thật sự cần. | Cùng cảnh báo required, thiếu giá/giờ, PARTIAL, route fallback, 409, reset được render đúng cả hai ngôn ngữ. Dữ liệu cũ/code chưa biết vẫn có nội dung đọc được; không hiện code kỹ thuật thay thông báo. |
| **IMP-14 · P1** — UX-01/03, REC-04 · Mobile/admin; sau 05/13 | Rà luồng phát hành, nhãn category, định dạng ngày/số/giờ và featuredReason biên tập; chọn fallback Việt khi thiếu bản dịch và không dịch giả nội dung tự do. Kiểm tra ngôn ngữ từ profile qua login lại/thiết bị khác. | Ma trận Việt/Anh đi hết create/edit/share/review/admin; tên riêng giữ nguyên, chuỗi dài/chữ lớn không vỡ layout. Không còn cảnh báo động tiếng Việt ngoài policy fallback đã ghi. |
| **IMP-15 · P1** — UX-02, ADM-02 · Admin/mobile; sau 01/03 | Tách loading ban đầu, refresh, empty, error, timeout, offline và stale. Sửa màn user không xóa danh sách cũ khi refresh lỗi; thêm lỗi bền vững/retry. Rà form đóng khi chưa lưu, thao tác đang chờ và xác nhận xóa. | Lỗi API không thành “không có dữ liệu”; giữ bản sửa khi request lỗi; retry không lặp thao tác ghi, không báo thành công trước server. Ca 401/403/409/5xx/timeout, tìm kiếm response về sai thứ tự và hủy modal được kiểm tra. |
| **IMP-16 · P2** — UX-02, TRIPS-02, MAP-03 · Mobile; sau 09 và quyết định offline | Chốt offline chỉ trong phiên hay qua restart. Nếu chọn qua restart: cache chuyến SAVED theo user/schema, giới hạn số lượng/retention, lưu nguyên tử, mốc cập nhật và nút xóa; invalidation sau sửa/xóa/logout. Không đưa token chia sẻ hay khóa truy cập vào cache thừa. | Đóng/mở app rồi mất mạng đọc được chuyến đã cache với nhãn cũ; chưa cache có hướng dẫn. 401/403 không được dùng fallback để lộ dữ liệu; cache lỗi không crash. Nếu giữ offline trong phiên, ghi rõ giới hạn và không tuyên bố hỗ trợ qua restart. Đây là P2 tùy chọn, không tự nâng thành bắt buộc MVP. |

### Gói E — Hiệu năng, transaction và bộ gợi ý

| Task / mã gốc / tier | Công việc cụ thể | Tiêu chí nghiệm thu và ca kiểm tra |
| --- | --- | --- |
| **IMP-17 · P1** — QA-03, REC-04 · Backend/QA | Tạo benchmark tái lập: catalog thực và tập mở rộng, chuyến 1/3/7 ngày, đủ/thiếu giá/giờ, provider nhanh/chậm/lỗi, request cùng user và khác user. Ghi request ID, engine/provider/DB time, p50/p95, connection/lock wait và PARTIAL/fallback; log không chứa dữ liệu riêng không cần thiết. | Báo cấu hình, số mẫu, warm/cold cache và kết quả gốc. Đối chiếu NFR hiện có: p95 API thường <2s, tạo lịch <10s trong điều kiện nguồn ngoài bình thường. Chưa đo không được gọi đạt; fixture và mạng thật được tách riêng. |
| **IMP-18 · P2** — REC-02, EDIT-02, QA-03 · Backend/DB; sau 17 | Tách đọc snapshot/tính toán ngoài transaction ghi; commit ngắn, kiểm tra lại user/status/version/catalog/constraints. Duy trì unique generation key + input fingerprint, xử lý cạnh tranh commit và cập nhật auth giữa lúc tính. Không bỏ transaction để đổi lấy tốc độ. | Provider chậm không giữ khóa DB xuyên HTTP; hai generate cùng key chỉ một chuyến, khác input 409. Hai editor không ghi đè; user bị khóa/điểm bị ẩn khi tính có xử lý rõ. Lỗi audit/constraints rollback toàn bộ. Có số đo trước/sau và test tích hợp đồng thời. |
| **IMP-19 · P2** — REC-01/03/04, QA-03 · Backend; sau 06/17 | Dựa benchmark để giới hạn tập ứng viên và ngân sách tính toán; giữ required/favorites/featured hợp lệ khi cắt tập. Đánh giá đa dạng category, trọng số chi phí/rating và tiêu chí ổn định. Chưa thêm học hành vi/LLM. | Ít nhất 20 bộ input gốc còn đạt; mở rộng ca 7 ngày/catalog lớn, required khó xếp, tiêu biểu đóng cửa, ngân sách thấp, NULL và route lỗi. Tối ưu không làm mất required/excluded im lặng; đạt NFR hoặc ghi điểm nghẽn cần xử lý trước đóng phát hành. |
| **IMP-20 · P2** — CAT-01, DISC-01, QA-03 · Backend/admin; sau 17 | Nếu số đo cho thấy cần: chuyển danh sách catalog admin sang phân trang/lọc/sắp xếp server, thứ tự có tie-breaker ổn định; tách thống kê tổng khỏi trang dữ liệu. Giữ public discovery và hợp đồng cũ trong thời gian chuyển client. | Không tải toàn catalog mỗi lần filter; đúng tổng/filter/category ẩn và quyền admin. Đổi bộ lọc reset page, không trùng/bỏ dòng với dữ liệu không đổi; kiểm tra response cũ về muộn, lỗi/empty và số truy vấn. |
| **IMP-21 · P2** — UX-02, QA-03 · Admin; sau đo bundle | Phân tích bundle hiện khoảng 532 kB và đường vào trang; lazy-load theo route/chức năng phù hợp, có loading/error boundary. Không chỉ tăng ngưỡng cảnh báo để coi là tối ưu. | Báo kích thước tải ban đầu/trước sau và kiểm tra mạng chậm, chunk load lỗi/retry. Login/role/deep link/đổi ngôn ngữ không hỏng; build/test admin đạt. |

IMP-18–21 là cải tiến P2 theo số đo; nếu phát hiện vi phạm NFR hoặc lỗi dữ liệu thì nâng mức ưu tiên với bằng chứng trong trang trạng thái. Không trì hoãn P1 đang mở để tối ưu hình thức.

### Gói F — CI, bản phát hành và database

| Task / mã gốc / tier | Công việc cụ thể | Tiêu chí nghiệm thu và ca kiểm tra |
| --- | --- | --- |
| **IMP-22 · P1** — BASE-03, QA-01 · CI/cả ba tầng | Bật push/PR cùng manual; pin Java/Flutter/Node phù hợp lockfile, MySQL 8.4 và DB guarded riêng. Chạy backend toàn suite, mobile analyze/test, admin build và toàn bộ test hiện có; lưu báo cáo khi fail. Tái dùng dependency cache có key đúng, không cache secret. | Một PR thử làm hỏng kiểm tra phải bị job tương ứng đánh fail, bản đúng xanh. Chạy từ checkout sạch, không cần cache máy cá nhân; không kết nối DB phát triển. Job kênh thật tách riêng có cấu hình được cấp. |
| **IMP-23 · P1** — OPS-01, QA-02 · Android/docs; sau 02/24 | Tách debug LAN và release; cấu hình applicationId/tên app phù hợp, release signing qua secret ngoài Git, HTTPS và cleartext chỉ cho dev khi cần. Kiểm tra deep link, nâng cấp bản cũ và hướng dẫn build/cài có dấu nhận biết phiên bản. Rà tương thích plugin Kotlin trước nâng toolchain; không nâng dependency hàng loạt. | APK release ký đúng, URL đúng, cold start/login/data/share hoạt động trên Android thật. Có bản demo LAN tách rõ nếu server chưa HTTPS. Quyết định đổi applicationId phải ghi tác động: có thể cài thành app khác, không âm thầm nhận là upgrade giữ dữ liệu. |
| **IMP-24 · P1** — OPS-01, AUTH-01 · Backend/admin | Tách profile dev/test/release; production fail-fast nếu thiếu JWT secret/DB/mail/provider bắt buộc, cấu hình CORS theo admin thật, share base URL/storage và HTTPS. Không mặc định credential production từ file dev; kiểm tra key ổn định qua restart và cách rotation có chủ đích. | Dev vẫn chạy theo hướng dẫn, production thiếu cấu hình dừng rõ không in secret. Restart không làm mọi JWT vô hiệu ngoài chính sách; khóa/reset/role vẫn thu hồi phiên. Upload/share/API và lỗi timeout hoạt động sau triển khai. |
| **IMP-25 · P1** — BASE-01, QA-01, OPS-02 · DB/backend | Kiểm tra schema/Flyway/version DB đích ở chế độ đọc; tách fresh V1–V8 + migration mới khỏi upgrade DB cũ từng chạy baseline khác. Lập mapping/chuyển đổi giữ dữ liệu, backup và đường lui; thử trên bản sao, không sửa checksum bằng repair để giả đồng bộ. | Fresh MySQL 8.4 validate đạt; bản sao DB cũ upgrade giữ user/trip/snapshot/review/FK và Flyway đúng. Không có DB cũ để thử phải ghi rõ phần chờ, không coi fresh test là upgrade test. Chỉ thao tác DB thật sau kế hoạch review được và phạm vi được phép. |
| **IMP-26 · P1** — OPS-02, QA-01 · DB/backend/vận hành; sau 25 | Thử backup/restore DB cùng upload, retention DRAFT/token/audit/cache theo phạm vi đã chốt; kiểm tra scheduler và dữ liệu sau restart. Viết runbook sự cố migration, hết dung lượng, quota/mail và rollback bản ứng dụng. | Restore trên môi trường riêng chạy được ứng dụng, ảnh và chuyến/share có trạng thái đúng. Dọn DRAFT không xóa SAVED; dọn token không phục hồi link đã thu hồi. Có log thử và thời gian phục hồi đo được, không tự đặt SLA chưa được thống nhất. |

### Gói G — Nghiệm thu toàn chuỗi và tài liệu

| Task / mã gốc / tier | Công việc cụ thể | Tiêu chí nghiệm thu và ca kiểm tra |
| --- | --- | --- |
| **IMP-27 · P1** — QA-01/02 · Cả ba tầng; sau task P1 liên quan | Lập ma trận FR/API/tier và chạy E2E trên Android thật + admin browser + MySQL đích: đăng ký/profile/discover/favorite → wizard/generate/edit/save/reopen → share/revoke/copy/delete → review/moderation/audit → reset/lock/delete account. Dùng tài khoản A/B, hai phiên và lỗi mạng có kiểm soát. | Có expected/actual, phiên bản APK/backend/schema, thiết bị và bằng chứng DB cho từng ca. Bao gồm lộ dữ liệu/401/403/409, thiếu giá/giờ, điểm ẩn, key retry sau commit. Test fixture/widget không thay native/UI/DB thật. Không còn lỗi P0/P1 thuộc phạm vi. |
| **IMP-28 · P1** — UX-03, QA-02 · Android/admin; sau 14/15/23 | Kiểm tra native chữ lớn, bàn phím, focus, vùng bấm, contrast, màn nhỏ; admin keyboard/mouse/responsive và modal. Ghi lỗi, sửa rồi chạy lại ca liên quan trên thiết bị/browser thật. | Wizard/edit/review/login không che nút/làm mất input; focus hợp lý, lỗi đọc được, không tràn nội dung. Công bố Android/admin theo bằng chứng, không tự nhận iOS/web Flutter đã hỗ trợ. |
| **IMP-29 · P1** — QA-04, REC-04 · QA/mobile/dữ liệu; sau 06 và 19 nếu thực hiện | Thử usability ít nhất 5 người với nhóm sở thích khác nhau; giao nhiệm vụ tạo/lưu chuyến 2–3 ngày, đo thời gian/thành công, hỏi lý do chọn/bỏ điểm và mức hiểu cảnh báo. Dùng kết quả để sửa trọng số/luồng có căn cứ. | Theo PRD: ≥90% hoàn thành trong ≤3 phút; báo cả số người tuyệt đối, lỗi và thời gian thực, không làm tròn để nhận đạt. Có đánh giá điểm tiêu biểu/độ phù hợp/đa dạng và hồi quy sau sửa; không dùng lời nhận xét mẫu làm bằng chứng. |
| **IMP-30 · P1** — DOC-01 · Docs/cả ba tầng; cập nhật từng task, tổng kết sau 27–29 | Đồng bộ API/schema/ERD nếu có đổi, runbook môi trường/build/APK, báo cáo bằng chứng và trang trạng thái. Lập checklist release, vấn đề còn mở, giới hạn chi phí hoạt động/offline/provider và các mục ngoài phạm vi. | Link hợp lệ; mỗi IMP đóng có mã nguồn/test/log/UI evidence phù hợp; phân biệt “code xong”, “đã tích hợp” và “đã phát hành”. Không ghi đè kết quả lịch sử hoặc nhận test 01/12 là kết quả bản sửa mới. |

### Cách nhận và đóng task

1. Chọn mã IMP, đọc review/mã gốc và dependency; ghi phạm vi file/tier và ca tái hiện trước sửa. Nếu nguyên nhân khác review, cập nhật phát hiện trước khi đổi giải pháp.
2. Chốt hợp đồng và migration cần thiết; triển khai phần đã đủ thông tin. Thiếu dịch vụ ngoài ghi rõ phần chờ và tiếp tục các phần không phụ thuộc.
3. Chạy kiểm tra theo tier và test chức năng của task; thử UI thật khi có tương tác. Test concurrency/failure phải xác nhận trạng thái DB, không chỉ HTTP trả về.
4. Ghi kết quả, file/bằng chứng và giới hạn ở báo cáo chủ đề; cập nhật trạng thái IMP tại `requirements-status.md`. Chỉ đóng khi toàn bộ tiêu chí đạt, không dùng build thành công để thay E2E.

Các trạng thái dùng chung: **Chưa bắt đầu → Đang làm → Chờ tích hợp/Đang nghiệm thu → Hoàn tất**. P2 chưa được chọn giữ **Chưa chọn**, không cản đóng MVP trừ khi đã trở thành yêu cầu hoặc vi phạm NFR đã thống nhất.

## 3. Thứ tự và các mốc bắt buộc

P0: có thể gây lỗi chạy, sai dữ liệu hoặc mất cập nhật. P1: chức năng cần có để đóng phạm vi phát hành. Bảng sau là thứ tự thực hiện chính; không được bỏ các bước test trong từng gói để dồn hết đến cuối.

| Thứ tự | Mốc | Phụ thuộc | Điều kiện chuyển mốc |
| --- | --- | --- | --- |
| 1 | BASE: chốt DB đích, baseline và CI | Không | DB test tái lập được; biết trạng thái DB thật, không repair/xóa tùy tiện |
| 2 | SYNC: hợp đồng và sửa lỗi sai dữ liệu | BASE | NULL, version, category và API alias được xử lý thống nhất ba tầng |
| 3 | CAT/AUD: catalog và nền audit | SYNC | CRUD đáng tin cậy; thay đổi admin có audit thật |
| 4 | USER/AUTH: hồ sơ, phiên, reset, riêng tư | CAT/AUD | Dữ liệu theo tài khoản, reset thật, không lẫn người dùng |
| 5 | FAV/DISC: khám phá và yêu thích | USER, CAT | Lọc đúng và yêu thích tồn tại sau đăng nhập lại |
| 6 | TRIP: wizard và ràng buộc chuyến | FAV, SYNC | Input chuẩn; required/excluded và trạng thái nháp/lưu có hợp đồng |
| 7 | MAP: dịch vụ tuyến đường | TRIP | Adapter test được; route/fallback khác biệt rõ |
| 8 | REC: engine theo quy tắc | TRIP, MAP, CAT | Kết quả đáp ứng ràng buộc hoặc trả thiếu có giải thích |
| 9 | EDIT: chỉnh sửa/tính lại | REC | Snapshot/tổng/route/version nhất quán sau lưu và mở lại |
| 10 | TRIPS/SHARE: quản lý, lịch sử, chia sẻ | EDIT | Xóa/sao chép/chia sẻ/thu hồi là thao tác thật có quyền |
| 11 | REV: đánh giá nội bộ | USER, CAT/AUD | CRUD/ẩn hiện review đúng, không làm đổi số liệu Google |
| 12 | ADM/WEATHER: vận hành thật | AUD, TRIPS, REV | Dashboard/audit/thời tiết không báo thành công giả |
| 13 | UX: Việt/Anh và độ bền giao diện | Các luồng trên | Mobile/admin đạt trạng thái lỗi/rỗng/offline và khả năng tiếp cận |
| 14 | QA/OPS/DOC: nghiệm thu và phát hành | Tất cả | Có bằng chứng E2E, hiệu năng, usability, migration và vận hành |

Việc triển khai adapter route bằng fixture, local email sink, test hoặc Việt/Anh có thể chuẩn bị khi gói trước chưa đóng, nhưng không gọi đó là nghiệm thu tích hợp thật. Không tự thêm dịch vụ trả phí/dependency.

## 4. Công việc thực hiện

### Mốc 1: BASE, P0

| Mã | Công việc / tier | Tiêu chí nghiệm thu |
| --- | --- | --- |
| BASE-01 | Backend/DB: xác nhận URL, phiên bản MySQL, Flyway history và dữ liệu cần giữ. Tách đường khởi tạo DB mới và nâng cấp DB cũ | Chạy baseline hiện hành V1–V9 (V1–V8 đã gộp, V9 index discovery mới) trên DB trống và ddl-auto=validate; nếu có DB cũ thì có phương án backup/chuyển đổi/rollback đã thử trên bản sao. Không mặc định DB người dùng đã được nâng cấp |
| BASE-02 | Backend: rà seed tài khoản/quyền, osm_id giả, giá theo người, giờ hoạt động, bản dịch, nguồn rating và phạm vi địa lý | Danh sách seed cần xác minh; không nhận seed/ID tự đặt là dữ liệu thực. Nếu script đã áp dụng, sửa bằng migration mới, không sửa checksum lịch sử |
| BASE-03 | CI: bật kiểm tra push/PR sau khi baseline tái lập; chọn Node hỗ trợ test hiện có, MySQL 8.4 và khóa phiên bản công cụ | Backend test, Flutter analyze/test, admin build/test:security/test:destinations chạy trong CI. Không chỉ workflow_dispatch và không dùng DB phát triển |

### Mốc 2: SYNC, P0

| Mã | Công việc / tier | Tiêu chí nghiệm thu |
| --- | --- | --- |
| SYNC-01 | Backend/mobile/admin: thống nhất DTO và fixture hợp đồng cho Google/app rating, JSON giờ, price NULL, costComplete, routeSource, status, snapshot | Test deserialize/serialize ba tầng; NULL không thành miễn phí/0 phút/4.5 sao; tài liệu nêu thời hạn giữ alias rating/reviewCount/openingHours |
| SYNC-02 | Mobile: cập nhật model, timeline, ngân sách, map và chi phí trước/sau lưu | budgetHealth UNKNOWN có cảnh báo thiếu giá; không báo ngân sách an toàn/còn lại chắc chắn; route UNKNOWN không coi là 0; phân bổ theo category code với nhãn Việt/Anh |
| SYNC-03 | Mobile/backend: gửi version khi sửa; bắt 409 và cung cấp tải lại mà không mất bản sửa cục bộ; loại fallback destinationId=1/0 | Hai phiên sửa tuần tự hoặc đồng thời không ghi đè im lặng; điểm đã xóa vẫn xem được từ snapshot và có cách thay/xóa hoạt động rõ ràng |
| SYNC-04 | Admin/backend: bỏ rating mặc định giả trong bảng/thẻ/chi tiết/thống kê/CSV; định nghĩa xóa giá trị Google và cập nhật một phần | Thiếu dữ liệu hiển thị/CSV đúng; bỏ trống có thể đặt NULL theo hợp đồng đã chọn, khác với không gửi field; PUT/PATCH không vô tình xóa bản dịch/lịch/ảnh |
| SYNC-05 | Backend: rà endpoint cũ và validation lồng nhau, null item/day, định dạng giờ, status, FK/unique/conflict | Dữ liệu sai trả ApiResponse 400/404/409 thích hợp, không 500 do schema; test rollback, duplicate sequence/day và serializer. Giữ các kiểm tra quyền hiện có |

Trạng thái SYNC-01–05: đã triển khai và kiểm thử ngày 16/11/2026. Xem [báo cáo SYNC](../reports/engineering/api-contracts.md) cho hợp đồng NULL/alias/version, fixture ba tầng, 30 test backend, 16 test mobile và 15 test admin. Giới hạn nghiệm thu native/MySQL 8.4 và các chức năng thuộc mốc khác vẫn giữ nguyên.

### Mốc 3: CAT/AUD, P1

| Mã | Công việc / tier | Tiêu chí nghiệm thu |
| --- | --- | --- |
| AUD-01 | Backend: triển khai service ghi audit dùng chung, actor lấy từ phiên server, lọc bí mật | Thay đổi catalog/tài khoản/kiểm duyệt và audit commit hoặc rollback cùng nhau; không log password/hash/token |
| CAT-01 | Backend/admin: hoàn thiện CRUD/ẩn hiện danh mục, địa điểm, ảnh, bản dịch, giá, giờ tuần và thời lượng | Reload giữ đúng dữ liệu; xử lý upload lỗi/giới hạn ảnh; chọn chính sách xóa mềm nhất quán và trả lỗi rõ khi còn FK; không phá snapshot/review cũ |
| CAT-02 | Backend: giữ categories.code ổn định, xử lý danh mục ẩn và HOTEL trên mọi đường ghi/public, không chỉ form | API trực tiếp không lách phạm vi; mã JSON cũ được xử lý có thông báo, không tự đổi sang category đầu; quyền admin đọc dữ liệu ẩn vẫn đúng |
| CAT-03 | Bỏ qua cùng IMP-12 theo yêu cầu người dùng; không triển khai cập nhật Google tự động trong phạm vi hiện tại | Giữ cập nhật thủ công qua admin và tách Google/app rating; không là điều kiện nghiệm thu phát hành, không đánh dấu tích hợp tự động đã hoàn thành |

Trạng thái ngày 16/11/2026: AUD-01, CAT-01 và CAT-02 đã triển khai; backend 39/39 test, admin 19/19 test/build và click-through với backend/database cô lập đạt. Xem [báo cáo CAT/AUD](../reports/features/catalog-and-discovery.md#quản-trị-catalog) cho policy code cố định, DELETE thành INACTIVE, audit cùng transaction và giới hạn. CAT-03 thuộc phần mở ở thời điểm đó; nay bỏ qua cùng IMP-12 theo người dùng. Trạng thái AUD-02 hiện hành xem requirements-status.

### Mốc 4: USER/AUTH, P1

| Mã | Công việc / tier | Tiêu chí nghiệm thu |
| --- | --- | --- |
| USER-01 | Mobile/backend: model travelerProfile, GET/PUT hồ sơ, category preferences, language/default budget/pace/transport | Đăng xuất, đăng nhập/thiết bị khác nhận đúng; request theo mã category; cache tách user và xóa khi đổi phiên. Không tự gán pref_* không rõ chủ cũ sang tài khoản đang đăng nhập |
| AUTH-01 | Mobile/backend/admin: hồi quy đăng ký/login/role/khóa tài khoản/401/403, startup bootstrap và phiên cũ | Bảo toàn các test phân quyền đã đạt; lỗi mạng không đăng nhập giả; dữ liệu riêng/cache không lộ sau logout |
| AUTH-02 | Backend/mobile: reset mật khẩu qua password_reset_tokens và email adapter, thay SnackBar báo gửi giả | Token hash, hết hạn, dùng một lần nguyên tử; trả thông báo không lộ email tồn tại; reset thu hồi phiên cũ; test local mail và tích hợp kênh gửi thật trước nghiệm thu |
| AUTH-03 | Backend/mobile: xóa tài khoản/dữ liệu cá nhân theo NFR-03; bảo vệ tài khoản admin cuối cùng | Xác thực lại, xác nhận và transaction; dữ liệu theo chính sách FK, share không còn truy cập; audit không chứa thông tin nhạy cảm dư thừa |

USER-01, AUTH-01 và AUTH-03 đã triển khai. AUTH-02 đã qua kiểm thử tích hợp email local. Gmail SMTP đã nhận thư thử tới tài khoản được chỉ định và người dùng xác nhận đổi mật khẩu hoạt động ngày 08/12/2026; còn kiểm tra đầy đủ trạng thái lỗi trên thiết bị. Xem [báo cáo USER/AUTH](../reports/features/accounts.md).

### Mốc 5: FAV/DISC, P1

| Mã | Công việc / tier | Tiêu chí nghiệm thu |
| --- | --- | --- |
| DISC-01 | Backend/mobile: tìm/lọc tên, category sở thích và khoảng giá; phân trang khi cần | Kết quả chỉ điểm/danh mục ACTIVE trong phạm vi; quy tắc lọc giá NULL rõ; đổi filter/error/empty hoạt động đúng |
| DISC-02 | Mobile: chi tiết địa điểm, ảnh/bản dịch/giờ rút gọn/thời lượng/giá và hai nguồn đánh giá | Không giả rating/miễn phí; tên category lấy catalog; mở bản đồ đúng tọa độ; fallback tiếng Việt khi thiếu bản dịch |
| FAV-01 | Backend/mobile: API thêm/bỏ/list favorites theo chủ sở hữu, nối nút lưu và lựa chọn wizard | Unique(user,destination), thao tác lặp không tạo trùng; lưu/mở lại đúng tài khoản; điểm ẩn có chính sách hiển thị và không được thêm vào chuyến mới |

DISC-01, DISC-02 và FAV-01 đã triển khai. Quy tắc giá, phân trang, điểm ẩn và chọn điểm yêu thích được ghi trong [báo cáo FAV/DISC](../reports/features/catalog-and-discovery.md#khám-phá-và-yêu-thích).

### Mốc 6: TRIP, P1

| Mã | Công việc / tier | Tiêu chí nghiệm thu |
| --- | --- | --- |
| TRIP-01 | Mobile/backend: wizard dùng mặc định hồ sơ; gửi dates/1–10 khách/budget/pace/category/transport/origin | 1–7 ngày, ngày đảo/null/ngoài miền bị từ chối server; nơi ở nhập tự do chỉ là origin, không tái thêm HOTEL hoặc chi phí lưu trú |
| TRIP-02 | Backend/mobile: DTO/repository/service cho itinerary_constraints, required/excluded từ catalog/favorites | Mỗi loại tối đa 5, không trùng/xung đột, không nhận điểm ẩn/ngoài phạm vi; input và snapshot được lưu cùng chuyến |
| TRIP-03 | Backend/mobile: nối generation_key, DRAFT/SAVED và hành động lưu đúng luồng | Cùng key cùng input không tạo trùng, cùng key khác input trả 409; bản nháp có chủ sở hữu, không công khai; chỉ SAVED xuất hiện danh sách đã lưu theo quy tắc; policy dọn nháp không xóa chuyến đã lưu |

TRIP-01, TRIP-02 và TRIP-03 đã triển khai. Xem [hợp đồng wizard và bản nháp](../reports/features/itinerary-generation.md#đầu-vào-và-bản-nháp).

### Mốc 7: MAP, P1

| Mã | Công việc / tier | Tiêu chí nghiệm thu |
| --- | --- | --- |
| MAP-01 | Backend: adapter Directions/Matrix, timeout/cache/quota và chuyển đổi phương tiện | Fixture thành công/lỗi/quota; cấu hình provider/key ngoài Git; chọn provider theo điều kiện sử dụng và chi phí đã chấp thuận, không tự đăng ký dịch vụ |
| MAP-02 | Backend/mobile: chặng đến item từ origin/điểm trước, route_source/polyline/thời gian và fallback | PROVIDER/CACHE không làm mất ý nghĩa dữ liệu gốc; HAVERSINE ghi ước tính và không vẽ đường giao thông giả; UNKNOWN giữ NULL; không tạo lại route_provider/route_calculated_at |
| MAP-03 | Mobile: vẽ tuyến thật nếu có, marker theo thứ tự/ngày, mở điều hướng ngoài; đồng bộ map/timeline | Thiếu tọa độ, API lỗi hoặc offline vẫn xem được chuyến đã lưu; không nối thẳng như đường thật; giới hạn chưa tính chặng quay về origin được nêu rõ |

Đã nối adapter, tính chặng và bản đồ. Nghiệm thu provider thật cần endpoint đã duyệt. Xem [báo cáo MAP](../reports/features/routing-and-maps.md).

### Mốc 8: REC, P1

| Mã | Công việc / tier | Tiêu chí nghiệm thu |
| --- | --- | --- |
| REC-01 | Backend: chấm điểm theo nội dung và áp dụng dữ liệu điểm tiêu biểu do admin biên tập | Điểm và danh mục ACTIVE trong phạm vi. Sở thích theo chuyến ưu tiên hơn hồ sơ, điểm loại trừ bị bỏ, điểm bắt buộc được xét. Chuyến một ngày thử điểm tiêu biểu khả thi, xử lý bằng điểm ổn định và tránh lặp |
| REC-02 | Backend: chèn tham lam và tìm kiếm cục bộ theo ca mở cửa, địa lý, pace, thời gian đi và đệm | Khi chèn hoặc đổi điểm, kiểm tra toàn bộ ca và các chặng bị ảnh hưởng. Xử lý ca qua đêm. Nhịp độ 2–3, 3–4 hoặc 4–5 lượt tham quan; bữa ăn có khung riêng. Cảnh báo khi chưa biết giờ |
| REC-03 | Backend: ngân sách chung từ unit price × khách, phân bổ category, điều chỉnh điểm rẻ/gần hơn và kết quả một phần | Không tin tổng client; giá NULL/cận trên thiếu có policy rõ; không tự coi đã đủ chi phí. Không cộng lưu trú/di chuyển; không bỏ required/excluded im lặng |
| REC-04 | Backend/mobile: lý do đề xuất, nhãn tiêu biểu, cảnh báo và hướng dẫn điều chỉnh | Ít nhất 20 bộ input gồm khác sở thích trên cùng catalog, điểm tiêu biểu đầu bảng đóng cửa, 7 ngày, ngân sách thấp, dữ liệu ít, required xung đột và route lỗi. Kết quả một phần nêu điểm thiếu. Chuyến rỗng trả hướng dẫn |

Đã triển khai REC trên backend và mobile. Quản trị biên tập điểm tiêu biểu qua API. Xem [báo cáo REC](../reports/features/itinerary-generation.md#cơ-chế-gợi-ý-cá-nhân-hóa) và [PRD mục 7](../../tasks/prd-smarttravel.md#7-gợi-ý-lộ-trình-cá-nhân-hóa).

### Mốc 9: EDIT, P1

| Mã | Công việc / tier | Tiêu chí nghiệm thu |
| --- | --- | --- |
| EDIT-01 | Mobile/backend: thêm/xóa/đổi thứ tự/thay thế hoạt động và sửa ghi chú/giờ/thời lượng | Kiểm tra ownership của item/day; không gửi ID dự phòng; giữ snapshot khi chỉ sửa ghi chú, lấy snapshot mới khi thay điểm; rollback không mất bản cũ |
| EDIT-02 | Backend: dùng chung calculator/route/kiểm tra giờ cho tạo và sửa, hỗ trợ tính lại ngày/toàn chuyến | Sửa một ngày vẫn cộng đủ mọi ngày; tổng nhóm=ngày=chuyến; route bị ảnh hưởng được tính lại; cảnh báo chồng giờ/thiếu dữ liệu rõ |
| EDIT-03 | Mobile: bỏ dự toán giá min/90 phút cứng; hiển thị đang tính/số liệu cũ và xử lý 409 | Preview và kết quả server cùng đơn giá/thời lượng/chính sách; không báo lưu thành công khi request lỗi; mở lại thấy đúng timeline/map/ngân sách |

Đã triển khai trên backend và mobile. Xem [báo cáo EDIT](../reports/features/itinerary-management.md#chỉnh-sửa-và-tính-lại).

### Mốc 10: TRIPS/SHARE, P1

| Mã | Công việc / tier | Tiêu chí nghiệm thu |
| --- | --- | --- |
| TRIPS-01 | Backend/mobile: lưu nháp, đổi tên, sao chép, xóa chuyến thật | Chỉ chủ sở hữu/admin theo hợp đồng; bản sao ngày/item/constraints độc lập, không sao chép token; xóa không chỉ removeWhere trên UI |
| TRIPS-02 | Backend/mobile: danh sách, phân loại lịch sử, tìm/lọc/phân trang chuyến | Dựa endDate và ngày tại Đà Nẵng, không dùng index; refresh/thiết bị khác phản ánh đúng DB; không lẫn cache tài khoản |
| SHARE-01 | Backend/mobile: route chia sẻ chỉ đọc, deep link và DTO công khai | Link mở khi chưa login, không nhầm token thành itinerary ID; không lộ user/token/settings riêng; token sai/hết hạn có màn lỗi phù hợp |
| SHARE-02 | Backend/mobile: thu hồi, tạo lại và hết hạn share token | Token cũ mất hiệu lực sau thu hồi; tạo lại token mới; đã hết hạn không trả link cũ như đang dùng; xóa tài khoản/chuyến chặn link |

Đã triển khai trên backend và mobile. Xem [API và triển khai link chia sẻ](../reports/features/itinerary-management.md#lưu-trữ-sao-chép-và-chia-sẻ).

### Mốc 11: REV, P1

| Mã | Công việc / tier | Tiêu chí nghiệm thu |
| --- | --- | --- |
| REV-01 | Backend/mobile: list/create/update/delete destination_reviews | Một review/user/điểm, 1–5 sao, giới hạn comment; chủ bài mới được sửa/xóa; sửa không tăng count; giữ nguyên số liệu Google |
| REV-02 | Backend/admin/mobile: ẩn/hiện review và cơ chế báo cáo tối thiểu có nơi tiếp nhận | HIDDEN không vào AVG/COUNT; tác giả sửa không tự hiện lại; admin có audit. Không thêm bảng báo cáo mới khi chưa cần; không có nút báo cáo chỉ hiện SnackBar |
| REV-03 | Backend/mobile/admin: tổng hợp PUBLISHED và hiển thị Google/app riêng | Không review -> appRating NULL/count 0; chỉ làm tròn lúc hiển thị; tránh N+1; không gắn nhãn đã ghé thăm nếu chưa có bằng chứng |

Đã triển khai trên backend, admin và mobile. Xem [báo cáo REV](../reports/features/reviews-and-moderation.md).

### Mốc 12: ADM/WEATHER, P1

| Mã | Công việc / tier | Tiêu chí nghiệm thu |
| --- | --- | --- |
| AUD-02 | Backend/admin: API list/filter/page/export audit, thay danh sách hardcode | Filter actor/action/entity/date đúng; dữ liệu actor tồn tại hợp lý sau xóa user; kiểm tra admin, không rò bí mật |
| ADM-01 | Backend/admin: dashboard lấy số liệu thật, định nghĩa chỉ số/khoảng thời gian | Không INITIAL_ALERTS hoặc setTimeout giả đồng bộ; không có dữ liệu thì hiện trạng thái rỗng, lỗi API không báo thành công |
| ADM-02 | Backend/admin: hồi quy quản lý user/role/lock và quản trị lịch trình | Chặn tự khóa/xóa/hạ quyền và admin cuối cùng; phiên bị khóa không dùng lại; lọc/phân trang và audit đúng |
| WEATHER-01 | Backend/mobile: kiểm tra request timezone/locale, cache/stale/fallback và độ mới thời tiết | Response kiểm soát được; lỗi nguồn không giả thời tiết quan trắc trực tiếp; test mạng thật riêng không làm unit test phụ thuộc Internet |
| ADM-03 | Mobile/admin: rà mọi nút và thông báo còn mô phỏng | Góp ý có nơi nhận hoặc bỏ khỏi bản phát hành; OAuth ẩn khi chưa triển khai; reset và xóa chuyến không báo thành công giả |

Đã triển khai trên backend, admin và mobile. Xem [báo cáo ADM/WEATHER](../reports/features/weather.md).

### Mốc 13: UX, P1

| Mã | Công việc / tier | Tiêu chí nghiệm thu |
| --- | --- | --- |
| UX-01 | Mobile/admin: Việt/Anh cho luồng phát hành, nhãn category, fallback bản dịch | Lựa chọn ngôn ngữ lưu theo hồ sơ; code kỹ thuật không lộ thay nhãn; chữ dài không phá bố cục |
| UX-02 | Mobile/admin: loading/empty/error/timeout/offline, lưu nháp thao tác và xác nhận xóa | Không mất dữ liệu đã lưu/bản sửa khi lỗi; retry không tạo trùng; thông báo có hành động và phản ánh kết quả server |
| UX-03 | Mobile/admin: chữ lớn, focus, keyboard, contrast, tap target, màn hình nhỏ | Kiểm tra trực tiếp Android ưu tiên + admin browser; không lấy Flutter widget test thay native UI. iOS/web chỉ công bố hỗ trợ khi đã có bằng chứng |

Trạng thái Mốc 13: đã triển khai phần mã UX và kiểm tra tự động/browser trong phạm vi ghi ở [báo cáo UX](../reports/experience/localization-and-accessibility.md); chưa đóng nghiệm thu Android native và E2E toàn bộ luồng phát hành.

### Mốc 14: QA/OPS/DOC, P1

| Mã | Công việc / tier | Tiêu chí nghiệm thu |
| --- | --- | --- |
| QA-01 | Cả ba tầng: ma trận regression theo API/FR và lỗi review | Test quyền/NULL/snapshot/version/transaction/FK/unique; schema fresh + upgrade nếu phát hành nâng cấp. Các check bắt buộc qua trên môi trường ghi rõ |
| QA-02 | Cả ba tầng: E2E tài khoản A/B, mobile và admin với dữ liệu riêng | Đăng ký -> profile -> lọc/favorite -> wizard -> tạo -> sửa -> lưu -> mở lại -> share/thu hồi -> copy/xóa -> review/ẩn -> audit; đổi tài khoản không rò dữ liệu |
| QA-03 | Backend: đo tải trên seed/môi trường cố định, log request ID và thời gian engine/provider | Đo p95 API thường <2s, tạo lịch <10s; ít nhất 90% truy vấn hợp lệ có kết quả/fallback hướng dẫn. Báo số đo và giới hạn, không nhận đạt khi chưa đo |
| QA-04 | Mobile: usability với ít nhất 5 người | Ít nhất 90% tạo/lưu chuyến 2–3 ngày trong 3 phút theo mục tiêu PRD; ghi kết quả thực và sửa lỗi phát hiện, không dùng nội dung mẫu làm bằng chứng |
| OPS-01 | Backend/admin/mobile: cấu hình môi trường, HTTPS, secrets/upload storage/mail/share domain/provider quota | Không khóa/password thật trong Git; URL đúng nền tảng; dữ liệu/upload tồn tại sau restart, log không lộ thông tin riêng |
| OPS-02 | DB: backup/restore, retention nháp/token/log, tài liệu xử lý migration lỗi | Thử restore trên database riêng; thao tác dữ liệu thật chỉ theo kế hoạch có đường lui. Không dùng repair để thay đổi schema |
| DOC-01 | Docs: đồng bộ README, kiến trúc, runbook, ERD, trạng thái yêu cầu và giới hạn | Mỗi mục hoàn thành có file/test/log/UI evidence; tài liệu phân biệt schema đích, mã nguồn và DB đang triển khai |

## 5. Điều kiện đóng từng gói và đóng dự án

Một gói chỉ đóng khi có hợp đồng rõ, xử lý thật, dữ liệu lưu đúng, quyền đúng, test liên quan đạt và kiểm tra UI khi có tương tác. Ghi lại mã việc, file đổi, kết quả chạy và giới hạn. Không đánh dấu xong chỉ vì đã có bảng/entity hoặc build qua.

Lệnh chuẩn: backend `mvn test`; mobile `flutter analyze` và `flutter test`; admin `npm run build`, `npm run test:security`, `npm run test:destinations`. Kiểm thử DB phải dùng cấu hình guarded riêng, không dùng database phát triển. Bổ sung test chuyên biệt theo gói, không chạy lại rộng khi chưa có thay đổi/lỗi mới.

Đóng phạm vi phát hành khi không còn P0/P1 trong phạm vi đã thống nhất, các luồng E2E đạt, ba tầng thống nhất dữ liệu, có bằng chứng hiệu năng/usability/khôi phục và danh sách giới hạn công khai. Không yêu cầu phục hồi các chức năng đã được người dùng loại khỏi phạm vi để gọi là hoàn thành.

## 6. Phụ thuộc bên ngoài và quyết định còn mở

- Chưa chốt database đích nào cần giữ dữ liệu cũ: BASE-01 phải kiểm tra trước thao tác thật.
- Route provider/key/quota và quyền sử dụng tile/polyline cần xác định trước nghiệm thu MAP. Có thể viết adapter/test trước; không tự lấy dữ liệu Google vẽ trên nền khác trái điều kiện nhà cung cấp.
- Email sender và tên miền/deep link cần cấu hình thật trước nghiệm thu tương ứng; báo cáo review đã có nơi nhận trong dashboard, góp ý tổng quát chưa thuộc bản phát hành; chưa có không được báo thành công giả.
- Phát hành mặc định kiểm tra Android + admin web trước; iOS/web cần thiết bị và tiêu chí riêng nếu đưa vào phạm vi công bố.
- Chưa có deadline/nhân lực xác nhận, nên chưa gắn ngày công hoặc ngày giao giả định. Kế hoạch giữ thứ tự phụ thuộc; chọn từng mã việc để triển khai và hiệu chỉnh sau bằng chứng thực tế.
