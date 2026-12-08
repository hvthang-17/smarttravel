# Catalog, khám phá địa điểm và yêu thích

[Mục lục báo cáo](../README.md) · [Trạng thái hiện tại](../../planning/requirements-status.md)

## Bổ sung giờ CULTURE theo người dùng ngày 01/12/2026

V11 lịch sử (nay gộp trong [V5](../../../backend/src/main/resources/db/migration/V5__seed_culture_destinations.sql)) bổ sung giờ **06:00–17:30, Thứ Hai–Chủ Nhật** cho Đình làng Thạc Gián, Nhà thờ Chính Trạch, Nhà thờ Tin Lành An Hải và Đình Làng Phước Trường. JSON dùng `[360,1050]` cho mỗi ngày, timezone `Asia/Ho_Chi_Minh`. Chỉ điền lịch còn NULL, không ghi đè lịch đã được admin bổ sung; tăng version và updated_at để form cũ phải đối chiếu lại. Không đổi snapshot chuyến đã lưu.

Giờ do người dùng cung cấp, không phải kết quả xác minh nguồn ngoài. Các thống kê bốn lịch NULL bên dưới là trước V11. Tại đợt 01/12, chuỗi là V1–V11 và không sửa V1–V10; hiện đã gộp lại theo [schema hiện hành](../../architecture/database-schema.md). Chưa áp dụng migration vào database vận hành trong tác vụ này.

Kiểm chứng V11: Flyway áp dụng thành công trên MySQL test riêng; truy vấn xác nhận đúng bốn bản ghi, mỗi bản ghi đủ bảy ngày `[360,1050]` và version tăng lên 1. Toàn bộ **89 test backend đạt**, không lỗi. Các ca đã có lịch được giữ nguyên nhờ điều kiện `opening_hours IS NULL`.

<a id="cải-tiến-imp-02–06-ngày-01122026"></a>

## Cải tiến IMP-02–06 ngày 01/12/2026

Đã triển khai phần mã cho cấu hình API, cập nhật catalog an toàn và quản trị điểm tiêu biểu. Kết quả dưới đây là trên source và môi trường test riêng, chưa phải nâng cấp DB đang vận hành hay nghiệm thu APK mới trên Android.

### Hợp đồng và cách sử dụng

- **IMP-02:** mobile bỏ host LAN cố định. Debug không cấu hình dùng localhost cho USB reverse; release bắt buộc `--dart-define=API_BASE_URL=http(s)://host:port/api/v1`, URI sai hiển thị lỗi khởi tạo thay vì gọi IP dự phòng. Hồ sơ có hộp thoại địa chỉ máy chủ chỉ đọc và hướng dẫn cùng Wi-Fi. Không có form đổi host tùy ý gửi token sang nơi khác. [Runbook](../../development/testing-runbook.md#mobile-api-lan-usb-và-apk) có cách build/cài, LAN/USB và cache Gradle.
- **IMP-03:** PATCH `/destinations/{id}/status` và `/categories/{id}/status` nhận đúng một trường `status` ACTIVE/INACTIVE; trường dư bị từ chối. Danh mục không còn dùng PATCH không body để đảo trạng thái. Retry cùng trạng thái không tự hiện lại dữ liệu. Thay đổi chỉ ghi status/trường hệ thống, không gửi lại tên/tọa độ cũ; audit cùng transaction, giữ policy khôi phục danh mục trước điểm.
- **IMP-04:** V9 thêm version cho categories/destinations; JPA optimistic version kết hợp khóa hàng trong thao tác ghi. PUT phải gửi version từ bản đọc: thiếu 400, form cũ 409. Ẩn/hiện làm form cũ mất hiệu lực khi dữ liệu thay đổi. Admin giữ bản sửa, cho xem dữ liệu hiện tại và chỉ thay bản nhập sau xác nhận tải lại. Không tự lấy version mới rồi gửi lại bản cũ. Bản ghi/ảnh/giờ/bản dịch/NULL tiếp tục dùng quy tắc field vắng mặt khác field gửi NULL.
- **IMP-05:** form tạo/sửa có featuredReason, trim, tối đa 240 ký tự; rỗng gửi NULL để bỏ nhãn, không gửi field thì backend giữ dữ liệu cũ. Nhãn này là ưu tiên có điều kiện, không phải required. Có nhãn/hướng dẫn tiếng Anh trong admin.
- **IMP-06:** V10 biên tập lý do tiêu biểu từ catalog đã có cho Mỹ Khê, Cầu Rồng và Bảo tàng Chăm khi featuredReason còn NULL và điểm ACTIVE. Không thay nội dung đã biên tập, không sửa seed V1–V8, không sửa snapshot chuyến cũ hoặc dữ liệu giá/giờ/Google. Đã thêm [SQL rà dữ liệu chỉ đọc](../../../backend/scripts/catalog-readiness.sql).

Endpoint trạng thái vẫn yêu cầu admin. Version được trả trong DTO catalog, không được người dùng tự quyết định giá trị tiếp theo. Việc thêm version không thêm bảng và không thay các trường đã loại khỏi phạm vi. Hai client/backend nên triển khai cùng hợp đồng; admin cũ không gửi version sẽ nhận lỗi rõ thay vì ghi đè.

### Rà seed và dữ liệu cần xác minh

Đọc seed trên DB test V1–V10, lọc `osm_id LIKE 'seed/%'` để loại dữ liệu test tạo thêm, có **298 địa điểm**:

| Category | Số điểm | Có lý do tiêu biểu | Chưa rõ giờ | Thiếu cận trên giá | Thời lượng NULL | Thiếu tên/mô tả Anh |
| --- | --- | --- | --- | --- | --- | --- |
| BEACH | 18 | 1 | 0 | 0 | 0 | 0 |
| FOOD | 80 | 0 | 0 | 0 | 0 | 0 |
| CULTURE | 50 | 1 | 4 | 0 | 0 | 0 |
| CHECKIN | 50 | 1 | 0 | 0 | 0 | 0 |
| CAFE | 50 | 0 | 0 | 0 | 0 | 0 |
| NIGHTLIFE | 50 | 0 | 0 | 0 | 0 | 0 |

Không có JSON giờ không hợp lệ trong các bản ghi seed có giờ. Bốn điểm CULTURE còn NULL giờ: Đình làng Thạc Gián, Nhà thờ Chính Trạch, Nhà thờ Tin Lành An Hải, Đình Làng Phước Trường. Giữ NULL và cảnh báo chưa rõ giờ; không tự điền cả ngày. Việc một trường có giá trị không chứng minh đúng thực tế: giá mỗi người, giờ, tọa độ trong phạm vi Đà Nẵng, thời lượng phù hợp, ảnh và số liệu Google vẫn cần chủ catalog xác minh nguồn trước phát hành. Chưa thực hiện thu thập Google định kỳ hoặc xác nhận thời điểm nguồn.

### Kiểm chứng

- Backend toàn suite: **89 test đạt, 0 lỗi**, MySQL **9.2** riêng cổng 13317, schema `smarttravel_test`, Flyway V1–V10 thành công và Hibernate validate. Không chạy trên DB phát triển; không nhận đây là MySQL 8.4 hoặc kế hoạch upgrade DB cũ đã được kiểm chứng.
- Bốn ca `CatalogConcurrencyTest`: đổi trạng thái không mất nội dung và vô hiệu form cũ; hai PUT cùng version trả 200/409 và xóa featuredReason về NULL; version/status danh mục; chuyến một ngày không có required vẫn chọn Cầu Rồng tiêu biểu từ seed trong ngân sách. Các ca engine có sẵn tiếp tục kiểm tra giờ/ít dữ liệu/7 ngày/budget/required/excluded/route lỗi.
- Mobile: **analyze sạch, 42 test đạt**, bao gồm URL LAN/USB/HTTPS hợp lệ, sai path/scheme/userinfo/query/fragment. Chưa build/cài APK mới và chưa kiểm tra hộp thoại kết nối trên Android native trong đợt này.
- Admin: **build đạt, 25 test đạt**. Ca thêm kiểm tra featuredReason trim/NULL/giới hạn, payload status chỉ có status và lỗi edit 409 không tự retry. Cảnh báo bundle >500 kB còn thuộc IMP-21.
- Browser fixture ở desktop và rộng 390 px: form địa điểm nhập lý do tiêu biểu; 409 giữ tên/lý do đang sửa, tải được dữ liệu hiện tại để đối chiếu; tải lại sau xác nhận thay bản nhập. Form danh mục cũng giữ bản sửa khi 409 và hiển thị bản hiện tại. Không có tràn ngang ở các màn đã kiểm tra. Fixture UI không thay E2E UI–DB thật.

### Phần còn lại

IMP-02/03/04/05 đã triển khai và đạt kiểm tra tự động/browser theo phạm vi trên; chờ nghiệm thu bản mới theo IMP-27/28. IMP-06 hoàn thành biên tập ban đầu và kiểm tra cấu trúc seed, **chưa đóng nghiệm thu catalog phát hành** vì còn dữ liệu cần xác minh. Chưa thay đổi database người dùng; cần xem Flyway history, backup và áp dụng V9/V10 theo đường nâng cấp phù hợp trước dùng backend/admin mới với DB đích.

Các phần dưới đây giữ bằng chứng của các mốc trước, không thay số liệu mới bằng số liệu lịch sử.

Catalog có quy tắc chung cho sáu danh mục; người dùng tìm/lọc địa điểm và lưu yêu thích theo tài khoản. Ẩn địa điểm không xóa review hoặc snapshot lịch trình.

| Thông tin | Nội dung |
| --- | --- |
| Phạm vi | Backend, admin và mobile |
| Công việc liên quan | Mốc 3: CAT-01/02, AUD-01; Mốc 5: DISC-01/02, FAV-01 |
| Tính chất báo cáo | Biên tập lại ngày 16/11/2026 từ các kết quả đã ghi nhận; không chạy kiểm thử mới |

## Đọc nhanh

| Tình huống | Cách xử lý |
| --- | --- |
| Danh mục/địa điểm bị ẩn | Không vào khám phá hoặc lựa chọn mới; dữ liệu lịch sử được giữ |
| Giá chưa biết | Giữ NULL, không hiển thị như miễn phí |
| Thêm lại điểm yêu thích | Không tạo liên kết trùng |
| Người dùng đổi tài khoản | Trạng thái yêu thích theo phiên của tài khoản mới |
| Đổi mã danh mục đang dùng | Không cho phép; chỉ sửa tên/nội dung hoặc ẩn |

## Quản trị catalog

### Chính sách catalog

- Chỉ nhận BEACH, FOOD, CULTURE, CHECKIN, CAFE, NIGHTLIFE. Mã bắt buộc khi tạo và không đổi khi sửa. Mã/slug trùng trả 409; không nối hậu tố và không suy mã từ tên. Nếu đã seed đủ sáu mã, dùng sửa/khôi phục danh mục hiện có. API tạo phục vụ trường hợp thiếu danh mục, không mở thêm phạm vi nghiệp vụ.
- Category ID, categoryCode và category trong request phải nhất quán. Chuỗi category phải là mã chuẩn; tên tiếng Việt, slug cũ, sai chữ hoa/thường và HOTEL trả 400 có hướng dẫn. Profile preferences và request tạo chuyến dùng cùng policy; không tự chọn danh mục đầu hoặc lấy tất cả địa điểm khi lựa chọn không hợp lệ. Danh mục hợp lệ nhưng thiếu địa điểm khả dụng trả 409 để chọn lại.
- Public chỉ đọc category trong phạm vi và ACTIVE; destination phải ACTIVE và thuộc category khả dụng. Admin vẫn đọc được bản ghi ẩn/legacy. HOTEL/nhóm ngoài phạm vi không được tạo, gán qua ID, sửa để đưa vào nghiệp vụ mới hoặc hiện lại bằng toggle. Snapshot/JSON lịch sử không bị tự viết lại.
- Không chọn mới hoặc chuyển destination sang category ẩn. Destination đang gắn với category ẩn vẫn sửa metadata và giữ liên kết cũ được. Muốn khôi phục destination INACTIVE cần hiện category trước; nếu chưa, API trả 409.

### Xóa mềm và dữ liệu liên quan

DELETE category/destination đặt INACTIVE, không xóa hàng. Admin có xác nhận ẩn và có thể hiện lại qua trạng thái. Không còn API xóa cứng catalog.

Ẩn category không đổi category_id hoặc trạng thái riêng của các destination con. Public/gợi ý loại chúng theo trạng thái category. Khi hiện lại category, destination vốn ACTIVE xuất hiện lại; destination đã ẩn riêng vẫn INACTIVE.

Review, favorite, snapshot và FK giữ nguyên. Không xóa file ảnh cũ khi gỡ liên kết vì ảnh có thể còn được tham chiếu. Vì DELETE không xóa hàng nên không gây lỗi FK/cascade mất review. Vi phạm FK/unique từ database trên các đường ghi còn lại trả ApiResponse 409; lỗi lựa chọn/trạng thái trả 400/409 có nội dung cụ thể.

### Metadata và ảnh

- PUT destination giữ semantics SYNC: trường nullable bị bỏ qua thì giữ, NULL thì xóa. Form gửi NULL khi xóa ảnh đại diện, bản dịch, mô tả hoặc liên hệ. Category PUT có cùng semantics cho nameEn/description/imageUrl; code không đổi.
- Giờ tuần/multiple shifts, giá NULL, giá 0 và thời lượng giữ qua lưu/mở lại. Form sửa có thể giữ category ẩn hiện tại và có thông báo; thiếu category không được thay bằng category đầu.
- URL ảnh chỉ HTTP(S) không chứa user info hoặc đường dẫn upload hợp lệ; tối đa 500 ký tự, 10 ảnh phụ, không trống/trùng. Backend kiểm tra cả API trực tiếp.
- Upload PNG/JPG/GIF, tối đa 5MB/ảnh, 1–10 ảnh/batch, tổng 25MB, 25 triệu pixel/ảnh. Backend kiểm tra định dạng thực, ghi lại ảnh và dọn file đã ghi nếu batch lỗi. Lỗi lưu trữ trả 503, vượt giới hạn request trả 413.
- Admin kiểm tra loại/dung lượng trước khi gửi, báo lỗi và khóa lưu/đóng khi upload; chọn lại cùng file sau lỗi được. Upload chuẩn bị file, còn liên kết catalog và audit ghi khi lưu form. File orphan do hủy form chưa có tác vụ dọn tự động.
- Sidebar tự thu gọn dưới 768px, giảm padding nội dung để nút catalog không bị che trên màn hình nhỏ.

### Audit cùng transaction

AuditService dùng propagation MANDATORY, không tạo transaction độc lập hoặc nuốt lỗi. Service nghiệp vụ ghi thay đổi và audit trong cùng transaction; audit saveAndFlush để lỗi ghi không bị bỏ qua. Lỗi audit rollback cả nghiệp vụ và audit đã flush.

Actor tra từ tài khoản của phiên server qua CurrentUser, không nhận user_id/actor_name từ request. Actor name lưu snapshot. Đăng ký công khai không có phiên dùng user_id NULL và PUBLIC_REGISTRATION; khi có phiên thì dùng actor của phiên. Seed/bootstrap là khởi tạo hệ thống, không gán actor quản trị giả.

Các đường đã nối audit:

- Tạo/sửa/đổi trạng thái/ẩn category, tạo/sửa/ẩn/khôi phục destination.
- Admin tạo/sửa/đổi trạng thái/xóa user; đăng ký và sửa hồ sơ cá nhân.
- Kiểm duyệt review qua `PUT /api/v1/admin/reviews/{id}/status`, body `{"status":"HIDDEN"}` hoặc PUBLISHED, chỉ admin được gọi. Status và audit nguyên tử. CRUD review và nơi nhận báo cáo được mô tả riêng trong [đánh giá và kiểm duyệt](reviews-and-moderation.md).

Details chỉ lưu tên trường trong allowlist, categoryId, status/role hợp lệ và cờ credentialsChanged. Không serialize entity/request body, text tự do, password/hash/token hoặc dữ liệu lồng ngoài allowlist. Không ghi đầy đủ giá trị trước/sau. API đọc/lọc/xuất audit đã được bổ sung ở [báo cáo quản trị](administration.md).


## Khám phá và yêu thích

### Khám phá địa điểm

`GET /api/v1/destinations/discover` tìm theo tên Việt hoặc Anh, nhận mã danh mục và lọc giá tham khảo theo người. `category` có thể chứa nhiều mã phân cách bằng dấu phẩy. Màn khám phá dùng danh mục đang hoạt động từ catalog, gồm lựa chọn lọc theo sở thích trong hồ sơ. Backend chỉ trả địa điểm thuộc danh mục trong phạm vi khi cả điểm và danh mục đều ACTIVE. Chính sách này áp dụng cả khi người gọi là admin.

Khoảng giá địa điểm và khoảng lọc cần có giao nhau. Nếu địa điểm chỉ có một cận, dùng cận đó làm mốc so sánh. Điểm thiếu cả hai cận xuất hiện khi chưa lọc giá và bị bỏ qua khi có cận giá lọc. Cặp giá 0–0 là miễn phí. Một cận bằng 0 hiển thị đúng dạng “Từ 0” hoặc “Tối đa 0”.

API trả `items`, `page`, `hasNext` với thứ tự theo ID. Mặc định 24 điểm mỗi trang, tối đa 100. Mobile trở về trang đầu khi đổi bộ lọc và có trạng thái tải, rỗng và thử lại. Trang chủ dùng cùng API cho tìm nhanh và chuyển điều kiện tìm sang màn khám phá.

`GET /api/v1/destinations/discover/{id}` trả chi tiết công khai. Mobile dùng tên danh mục từ catalog và ưu tiên dữ liệu Anh khi hồ sơ chọn tiếng Anh, rồi dùng tiếng Việt nếu thiếu bản dịch. Hình lấy từ ảnh bìa và ảnh phụ. Giờ tuần gộp các ngày liên tiếp có cùng lịch, giữ các ca và trạng thái chưa rõ hoặc đóng cửa. Giá, thời lượng và đánh giá hiển thị theo dữ liệu thực. Google Maps và SmartTravel có điểm và số lượt riêng. Nút bản đồ dùng vĩ độ, kinh độ đầy đủ từ API.

### Yêu thích và wizard

| API | Hành vi |
| --- | --- |
| `GET /api/v1/favorites` | Liệt kê điểm đã lưu của tài khoản hiện tại khi điểm và danh mục đang hiển thị |
| `PUT /api/v1/favorites/{id}` | Lưu điểm đang khả dụng, lặp lại vẫn chỉ có một liên kết |
| `DELETE /api/v1/favorites/{id}` | Bỏ liên kết của tài khoản hiện tại, kể cả khi điểm đã ẩn hoặc liên kết đã bị bỏ |

Backend dùng ID từ phiên và khóa hàng của chủ sở hữu khi ghi. Khóa chính ghép của bảng giữ duy nhất một liên kết cho mỗi cặp user/destination. Ẩn điểm hoặc danh mục giữ liên kết trong DB và bỏ mục khỏi danh sách công khai, yêu thích và lựa chọn mới. Khi khôi phục điểm và danh mục, mục xuất hiện lại.

Mobile dùng cùng trạng thái yêu thích theo token cho trang chủ, khám phá, chi tiết và mục Địa điểm đã lưu trong hồ sơ. Thay đổi chỉ xuất hiện sau khi server xác nhận. Danh sách được tải lại theo phiên và khi vào mục đã lưu. Wizard cho chọn các điểm đã lưu hoặc nhận lựa chọn ban đầu từ chi tiết điểm đã lưu.

Request tạo chuyến có thể gửi `favoriteDestinationIds`. Backend kiểm tra điểm thuộc danh sách của người dùng và còn khả dụng tại lúc tạo. Điểm đã chọn được đưa vào trước trong giới hạn số hoạt động của chuyến. Danh mục sở thích lọc các điểm bổ sung. Lựa chọn đã bị bỏ lưu hoặc ẩn trả 409 để người dùng tải lại và chọn lại.


## Bằng chứng đã ghi nhận

| Đợt kiểm tra | Kết quả | Phạm vi thực sự được kiểm tra |
| --- | --- | --- |
| Catalog/audit, Mốc 3 | Backend 39 test; admin 13 test catalog và 6 test security; build đạt | Rollback khi audit lỗi, actor server, code bất biến, trạng thái ẩn, metadata NULL, upload và quyền |
| Browser catalog, Mốc 3 | Backend/DB cô lập; desktop 1280 px và modal 390 px | Tạo/sửa/mở lại/ẩn/khôi phục, ảnh PNG thật, lỗi SVG, hai ca giờ, giá và bản dịch; audit được ghi |
| Khám phá/yêu thích, Mốc 5 | Backend 46 test, Flutter 25 test và analyze sạch | Tìm Việt/Anh, giá một cận/NULL, phân trang, lưu đồng thời, cách ly tài khoản, chọn vào wizard |

Các đợt backend dùng MySQL 9.2 cô lập, không phải bằng chứng MySQL 8.4 hoặc DB đang triển khai. Không cộng số test giữa các dòng.

## Giới hạn

Chưa có bằng chứng thu thập Google định kỳ, xác minh catalog thực tế hoặc E2E mobile trên thiết bị. File upload không còn liên kết sau khi hủy form chưa có tác vụ dọn tự động. Việc đọc audit/kiểm duyệt đã được triển khai sau đợt catalog và có báo cáo riêng, không còn là chức năng “chưa có” như ghi nhận đầu kỳ.

Quay lại [mục lục báo cáo](../README.md).

## Tối ưu tìm kiếm và bảng chọn ngày 03/12/2026

### Truy vấn catalog

`DestinationCatalogRead` dùng FULLTEXT ngram hai ký tự để lấy tập ID ứng viên, sau đó vẫn kiểm tra LOCATE trên tên, địa chỉ và mô tả. Giữ nguyên tìm chuỗi con literal, bao gồm `%` và `_`. Index được tạo với stopwords tắt để không mất các chuỗi như `an`, `in`.

Cột generated `substring_requires_scan` và index riêng giữ các hàng có ký tự ngoài ASCII và chữ Việt dựng sẵn trong tập kiểm tra. Đây là nhánh dự phòng cho mở rộng collation như `Straße`/`strasse`, ligature và dấu Unicode tổ hợp, không phụ thuộc ứng dụng nhớ cập nhật cờ. Mỗi probe và nhánh dự phòng đọc tối đa 2.049 ID; tập kết hợp tối đa 2.048 ID. Khi vượt ngưỡng, không có bigram ASCII hoặc ngram_token_size khác 2, truy vấn dùng quét LOCATE hiện có. Không cam kết mọi từ khóa đều dùng index. API discovery vẫn tìm tên Việt/Anh theo hợp đồng hiện có.

Trang thiếu số mục được suy ra total mà không chạy count; trang đầy hoặc trang sâu rỗng vẫn count khi cần tổng chính xác. Baseline V1 thêm index/cột cho database dựng mới theo quyết định reset DB trước đó; không repair database đã chạy migration cũ.

Đo MySQL 9.2 cô lập ở cổng 13316, bảng 20.000 địa điểm tổng hợp với mô tả khoảng 350 ký tự, từ khóa hiếm `rarezz19999`, một connection, 3 lần warmup và 9 mẫu xen kẽ:

| Phép đo SQL | Trước | Sau |
| --- | --- | --- |
| Trung vị toàn chuỗi đọc trang | 255,46 ms, gồm list và count | 5,87 ms, gồm probe, nhánh Unicode và list; trang thiếu không count |
| EXPLAIN ANALYZE phần LOCATE | Quét 20.000 hàng, khoảng 128 ms | Lookup một ID ứng viên rồi kiểm tra literal |

Log: `backend/target/catalog-substring-benchmark.log`; harness: `backend/target/CatalogSearchBenchmark.java`. Đây là phép đo SQL tổng hợp, không phải HTTP, tải đồng thời, p95 hoặc chứng nhận trên MySQL 8.4.

`mvn test`: **108 test, 0 failures, 0 errors, 0 skipped**, gồm đối chiếu kết quả index với LOCATE cho Unicode, ký tự đặc biệt, cập nhật/xóa và phân trang. Log: `.tmp-catalog-mobile-backend-final.log`.

### Bảng chọn địa điểm mobile

Bảng chọn mở ngay và tải 24 mục đầu từ `/destinations/discover`. Tìm kiếm debounce 300 ms, hủy request cũ và bỏ response cũ bằng generation token; tải tiếp khi gần cuối hoặc bấm nút. Giữ mục đã tải khi lỗi trang tiếp, thử lại đúng trang và lọc điểm bị loại/điểm đang thay. Không còn gọi `getDestinations()` để tải toàn bộ trước khi mở.

Kiểm chứng widget: mở khi request còn chờ; loại điểm EXCLUDED; lỗi trang tiếp và thử lại; debounce/hủy response cũ; chọn điểm, xóa tìm kiếm, đóng bằng nút và Escape; màn 360×640 có bàn phím và cỡ chữ 130%. Chưa kiểm chứng native Android/iOS hoặc TalkBack trong đợt này.

### Cache chi tiết chuyến

`_savedDetails` giới hạn LRU 64 chuyến SAVED. Đọc online, trang danh sách và cập nhật đều đi qua cùng hàm giới hạn; đọc fallback offline nâng mức ưu tiên. Loại chi tiết cũng bỏ dấu cached-read. Cache trang giữ mức 16 trang như trước; cache danh sách legacy giữ tối đa 64 mục. Test nạp 20 trang xác nhận trang/chi tiết cũ bị loại và đọc offline gần đây còn dùng được.

### Antislop — kiểm tra phần bảng chọn

- Hard Gate PASS trong phạm vi widget: mở, chọn, tải thêm, lỗi/thử lại, xóa và đóng đều đã chạy; test màn nhỏ/bàn phím không overflow. Không thay nhận diện hoặc thêm nội dung trang trí.
- Purpose Gate PASS: giữ Material 3 và token Ocean Blue; nút tìm kiếm/tải tiếp phục vụ chọn hoạt động; khoảng cách 8/16/24, không thêm gradient, ảnh minh họa hay chuyển động mới.
- Liveliness PASS: ENERGY 1 / RHYTHM 1 / MOTION 1 theo luồng chỉnh sửa thực dụng trong DESIGN-DIRECTION; tiêu đề và ô tìm kiếm là điểm tập trung, danh sách giá/thời lượng giữ nhịp đọc hiện có.
- Craftsmanship PASS trong phạm vi kiểm thử: trạng thái tải/rỗng/lỗi/thử lại có xử lý; tooltip đóng/xóa và Escape hoạt động. Độ tương phản textMuted `#64748B`/trắng 4,76:1, primaryBlue `#0077B6`/trắng 4,87:1 bằng contrast-check.py. Đây không phải nghiệm thu E2E native.

Kiểm chứng mobile cuối: `flutter analyze` sạch; `flutter test` **70 test đạt**, log `.tmp-catalog-mobile-analyze-final.log` và `.tmp-catalog-mobile-tests-final.log`.
