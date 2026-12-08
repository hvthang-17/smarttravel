# Tạo lịch trình và gợi ý cá nhân hóa

[Mục lục báo cáo](../README.md) · [Trạng thái hiện tại](../../planning/requirements-status.md)

<a id="wizard-draft-recovery"></a>

## Gói B: IMP-07–09 ngày 01/12/2026

Đã triển khai lưu bản nhập wizard, khôi phục yêu cầu tạo chuyến và bảo vệ đổi phiên trên mobile/backend. Không thêm thư viện, bảng hoặc migration. Các số liệu mốc cũ bên dưới là lịch sử trước thay đổi này.

### Bản nhập trên thiết bị

- Dùng FlutterSecureStorage hiện có; một JSON theo địa chỉ API chuẩn hóa và user ID, có schemaVersion, updatedAt, form và pending nếu có. Không lưu token/password trong JSON này, không đọc bản nhập guest hoặc pref_* cũ không rõ chủ.
- Form lưu bước, ngày, số khách, ngân sách và chữ đang nhập, category code, pace, transport, origin/tọa độ, favorites và snapshot nhỏ của required/excluded. Tự lưu sau 250 ms khi chỉnh, flush khi rời màn hình hoặc xuống nền; lỗi storage giữ form trong bộ nhớ và hiển thị lỗi, không nhận là đã lưu bền vững.
- Khởi động lại và khôi phục phiên hợp lệ: hiển thị lựa chọn Khôi phục/Bỏ bản nhập. Bản nhập không phải DRAFT/SAVED trên server. Schema/owner sai hoặc dữ liệu hỏng không bị tự gán vào form mới; có cách bỏ bản nhập lỗi. Cần khôi phục phiên thành công trước khi đọc dữ liệu riêng, không công bố hỗ trợ mở offline khi chưa xác thực phiên.
- Không tự sửa ngày quá hạn, đổi category sang phần tử đầu hoặc bỏ điểm ẩn. Người dùng kiểm tra lại ngày/lựa chọn; catalog hiện tại và backend tiếp tục xác thực trước khi tạo chuyến. Required/excluded từ snapshot cục bộ chỉ là thông tin hiển thị, không thay validation server.

### Pending request và chống trùng

1. Trước POST generate, lưu bền vững input chính xác, generation key và thời điểm gửi. Storage lỗi thì không gọi tạo chuyến. Request dùng token đã gắn với repository của phiên đó.
2. Thành công: giữ key và liên kết kết quả trong bản nhập để có thể mở lại bằng server; không phát sinh ID dự phòng.
3. Mất phản hồi/lỗi chưa xác định: giữ request cũ, chuyển sang Kiểm tra kết quả. Không tự POST lại, đổi key hoặc coi server chưa tạo chuyến chỉ vì client timeout.
4. GET `/api/v1/itineraries/generation/{key}` trả ApiResponse với private DTO của đúng user hiện tại; người khác/admin không đọc hộ key. Key sai định dạng trả 400, không có kết quả trả 404; SAVED vẫn tìm được, DRAFT đã bị dọn/xóa thì không được tạo lại bởi GET.
5. Khi mở lại app hoặc request đã quá bảy ngày, client chỉ lookup. Nếu 404: nêu các khả năng chưa tới server/đang xử lý/đã xóa hoặc dọn, hướng dẫn xem Bản nháp. Chỉ sau xác nhận Bỏ yêu cầu mới được bắt đầu request mới; cảnh báo thao tác này không xóa chuyến cũ và có thể tạo thêm chuyến.
6. Server từ chối input xác định bằng 400/404/422: giữ form, bỏ pending đã bị từ chối để sửa và gửi key mới. 409 giữ key để kiểm tra, không tự ghi đè hoặc tự retry write. Các thay đổi form sau lần gửi không âm thầm thay input của request đang chờ.

Không mở rộng idempotency server thành lưu tombstone vĩnh viễn: khi bản ghi đã bị xóa, lookup trả 404. Chính sách khôi phục client ngăn việc tự gửi lại key đã mất kết quả. Key và JSON được lưu trước POST, nhưng không cam kết giữ mọi ký tự chưa kịp flush nếu OS tắt tiến trình ngay trong khoảng tự lưu 250 ms.

### Đổi phiên và riêng tư

- Logout/xóa tài khoản/401 của phiên đang biết chủ: vô hiệu quyền đọc/ghi draft của owner ngay, xếp việc xóa vào cùng hàng đợi với các write local. Write cũ tới muộn không tái tạo dữ liệu sau clear.
- Đăng nhập mới dọn bản nhập cũ của tài khoản đích; restoreSession qua khởi động lại giữ dữ liệu đúng owner. Form guest không được tự gán sang tài khoản vừa login.
- Widget wizard và itinerary notifier kiểm tra phiên trước khi nhận kết quả, cập nhật thông báo hoặc điều hướng. Chuyển A → B trong khi request A đang chạy không mở chuyến hoặc đưa input A sang B. Cache itinerary hiện có vẫn tách repository theo token.

### Kiểm chứng và giới hạn

- Backend: **89 test toàn suite đạt**, MySQL 9.2 riêng, V1–V11. Hồi quy gồm generate đồng thời/cùng key cùng input, khác input 409; lookup đúng owner, người khác/admin 404, anonymous 401, key sai 400, SAVED đọc lại được và DRAFT bị dọn trả 404 không sinh bản khác.
- Mobile: **analyze sạch, 52 test đạt**, chạy tuần tự `flutter test --concurrency=1`. Bốn ca storage: tồn tại qua store restart, tách user/backend, write từ phiên cũ/hàng đợi, logout và payload hỏng/sai owner. Sáu ca widget: khôi phục sau server commit mà không generate thêm; request cũ quá hạn không tìm thấy không tự tạo; response muộn sau đổi A/B; storage lỗi không POST; 401 xóa draft; input bị từ chối cho sửa và dùng key mới. Ca wizard cũ cũng kiểm tra cùng key qua luồng recovery, origin/constraints và mặc định profile.
- Có fixture/mock SecureStorage và dựng lại widget/container để mô phỏng restart, không phải bằng chứng native OS đã kill process hoặc Android Keystore đã được nghiệm thu. ADB không liệt kê thiết bị trong lần kiểm tra này. Chưa build/cài APK mới, chưa thử background/force-stop trên Android thật; chuyển các ca này sang IMP-27/28. Chưa áp dụng backend mới vào server đang chạy.
- Các lượt kiểm tra đầu bị thiếu chỗ file tạm và cache SDK đang bị tiến trình cũ giữ; lượt cuối chạy được sau hoàn tất cache và dùng TEMP/TMP riêng trên D. Không xóa dữ liệu/cache người dùng để lấy kết quả đạt.

Mã chính: [storage](../../../mobile/lib/core/storage/wizard_draft_store.dart), [wizard](../../../mobile/lib/features/itinerary/presentation/screens/trip_wizard_screen.dart), [persistence](../../../mobile/lib/features/itinerary/presentation/screens/wizard/trip_wizard_persistence.dart), [submission](../../../mobile/lib/features/itinerary/presentation/screens/wizard/trip_wizard_submission.dart), [auth lifecycle](../../../mobile/lib/features/auth/presentation/providers/auth_provider.dart), [lookup backend](../../../backend/src/main/java/com/smarttravel/backend/features/itinerary/service/ItineraryService.java).

## Triển khai các mốc trước

Bộ gợi ý kết hợp chấm điểm theo nội dung, chèn tham lam và tìm kiếm cục bộ. Kết quả là bản nháp có lý do/cảnh báo, không phải lịch trình được bảo đảm đầy đủ khi thiếu giá, giờ hoặc điểm khả dụng.

| Thông tin | Nội dung |
| --- | --- |
| Phạm vi | Backend và mobile |
| Công việc liên quan | Mốc 6: TRIP-01–03; Mốc 8: REC-01–04 |
| Tính chất báo cáo | Biên tập lại ngày 16/11/2026 từ các kết quả đã ghi nhận; không chạy kiểm thử mới |

## Luồng tổng quát

```text
Hồ sơ + lựa chọn chuyến
  -> kiểm tra ngày, khách, ngân sách và điểm bắt buộc/loại trừ
  -> lọc catalog khả dụng và chấm điểm ứng viên
  -> thử chèn, kiểm tra giờ mở cửa, chặng và ngân sách
  -> cải thiện thứ tự/lựa chọn bằng tìm kiếm cục bộ
  -> trả DRAFT cùng lý do, cảnh báo và COMPLETE hoặc PARTIAL
```

## Đầu vào và bản nháp

### Wizard và đầu vào

Wizard dùng ngân sách, nhịp độ, danh mục và phương tiện từ hồ sơ khi bắt đầu. Người dùng có thể đặt ngân sách riêng và chọn từ 1 đến 10 khách. Ngày chuyến đi tính theo giờ Đà Nẵng, dài từ 1 đến 7 ngày và nằm trong khoảng hôm nay đến 365 ngày tới. Server từ chối ngày thiếu, đảo ngược hoặc nằm ngoài miền. Nơi ở là tên điểm xuất phát nhập tự do, có thể kèm một cặp tọa độ. Chi phí chỉ tính theo hoạt động.

### Ràng buộc

Wizard cho chọn điểm bắt buộc hoặc muốn bỏ qua từ catalog và danh sách yêu thích. Mỗi loại nhận tối đa 5 ID duy nhất. API kiểm tra xung đột, điểm ẩn và danh mục ngoài phạm vi tại lúc tạo. Điểm bắt buộc được đưa vào trước. Những điểm đã chọn từ yêu thích tiếp tục được kiểm tra theo chủ sở hữu. Các điểm còn lại được chọn theo danh mục, sau khi loại điểm bị ràng buộc bỏ qua.

Chuyến, hoạt động, đầu vào và các dòng `itinerary_constraints` được ghi cùng transaction. Mỗi dòng giữ snapshot tên, mã danh mục, tọa độ và đơn giá. Giá trị lịch sử giữ nguyên khi catalog đổi. Khi sửa hoạt động, server kiểm tra lịch vẫn chứa điểm bắt buộc và không chứa điểm đã loại. Nếu ít điểm khả dụng hơn số khung hoạt động, kết quả là PARTIAL và có cảnh báo.

### Tạo, mở lại và lưu bản nháp

- `POST /api/v1/itineraries/generate` tạo DRAFT. Mobile giữ `generationKey` cho cùng đầu vào khi thử lại trong wizard. Backend giữ khóa theo tài khoản và so sánh đầu vào đã chuẩn hóa. Cùng khóa/cùng đầu vào trả chuyến hiện có. Cùng khóa/đầu vào khác trả 409. Tên chuyến và origin được cắt khoảng trắng. Thứ tự mã danh mục và ID ràng buộc không ảnh hưởng đối chiếu. Thứ tự điểm yêu thích có ảnh hưởng vì quyết định thứ tự ưu tiên. Client v1 cũ có thể bỏ khóa để tạo từng bản nháp riêng.
- `GET /api/v1/itineraries/drafts` liệt kê bản nháp của chủ sở hữu. Mở từ nút Bản nháp trong màn Lịch trình. Bản nháp bị loại khỏi danh sách đã lưu và màn quản trị chuyến. API chặn chia sẻ bản nháp và chặn truy cập của tài khoản khác.
- `PUT /api/v1/itineraries/{id}/save` chuyển DRAFT sang SAVED. Gửi lặp trả cùng trạng thái SAVED. Danh sách `GET /api/v1/itineraries` chỉ gồm SAVED. Mobile chờ server xác nhận rồi mới báo thành công và bật chia sẻ. DTO của link chia sẻ không trả tên hay tọa độ origin.
- Tác vụ dọn nháp chạy hàng ngày sau một giờ khởi động. Nó xóa DRAFT không cập nhật trong hơn 7 ngày, kèm dữ liệu con theo FK. Chuyến SAVED vẫn được giữ kể cả khi cập nhật lần cuối đã lâu. Khóa của bản nháp tồn tại cùng bản nháp và được giải phóng khi bản nháp hết hạn bị xóa.


## Cơ chế gợi ý cá nhân hóa

Backend tạo bản nháp cá nhân hóa bằng chấm điểm theo nội dung, chèn tham lam và tìm kiếm cục bộ. Lựa chọn danh mục gửi trong chuyến ưu tiên hơn hồ sơ. Nếu request bỏ trường `preferredCategories`, backend dùng danh mục còn khả dụng trong hồ sơ. Mảng rỗng là lựa chọn không giới hạn danh mục. Điểm bắt buộc và yêu thích có thể thuộc danh mục khác. `FOOD` được xét riêng để xếp bữa ăn. Các điểm được chọn phải còn ACTIVE trong danh mục ACTIVE thuộc phạm vi.

### Chọn và xếp lịch

- Backend thử bố trí điểm bắt buộc trước, ưu tiên điểm có ít ngày khả thi. Với chuyến một ngày, backend thử một điểm tiêu biểu khả thi trong danh mục được ưu tiên. Nhãn tiêu biểu là ưu tiên xếp hạng. Người dùng tự quyết định điểm bắt buộc.
- Điểm ứng viên phản ánh sở thích, yêu thích, đánh giá và số lượt đánh giá Google nếu có, cùng giá tham khảo. Khi thử chèn, backend tính thêm chặng đi và ưu tiên phân bổ lượt tham quan giữa các ngày. Dữ liệu và đầu vào giống nhau cho cùng thứ tự phân giải. Tìm kiếm cục bộ thử đổi thứ tự, hoán đổi hai ngày hoặc thay điểm tùy chọn bằng điểm rẻ hơn khi lợi ích tăng.
- Lịch bắt đầu từ 08:30. Giữa hai điểm, chừa 30 phút đệm ngoài thời gian di chuyển. Nhịp độ thư thả, cân bằng và dày đặc đặt mục tiêu lần lượt 2–3, 3–4 và 4–5 lượt tham quan. Tối đa hai bữa ăn, trong các khung 11:30–14:00 và 17:30–21:00. Toàn bộ lượt ghé phải nằm trong ca mở cửa đã biết. Ca NIGHTLIFE kéo qua nửa đêm được nối từ hai phần lịch tuần liền nhau, với giờ kết thúc tối đa 02:00. Lượt ghé thuộc ngày bắt đầu.
- Bộ lập lịch thử Haversine lúc tìm ứng viên, rồi lấy Directions/cache cho các chặng đã chọn trong giới hạn Mốc 7. Nếu có số liệu mới, backend chạy lại phép xếp ca. Chặng mới chưa có Directions vẫn có thể dùng Haversine. Khi thiếu tọa độ, thời gian chặng vẫn NULL và lịch tạm chừa 30 phút với cảnh báo. Khi chưa rõ giờ mở cửa, lịch yêu cầu khách xác nhận trước khi ghé.
- Tổng chi phí lấy đơn giá nhân số khách và phân bổ theo category. Ưu tiên cận trên. Giá chỉ có cận dưới được đánh dấu mức tối thiểu. Giá thiếu giữ NULL. Cả hai trường hợp khiến chi phí chưa đầy đủ. Di chuyển và lưu trú nằm ngoài tổng. Thiếu lượt tham quan theo mục tiêu hoặc không xếp được điểm bắt buộc trả `PARTIAL` và hướng dẫn. Chuyến rỗng trả lỗi 409 có hướng dẫn trước khi ghi bản nháp.

### Biên tập điểm tiêu biểu

Dùng API quản trị hiện có `POST /api/v1/destinations` hoặc `PUT /api/v1/destinations/{id}`. Thêm `featuredReason` tối đa 240 ký tự vào payload địa điểm. Nên gửi lý do mô tả đặc trưng Đà Nẵng mà khách có thể hiểu. Bỏ trường trong PUT để giữ nội dung cũ. Gửi `null` hoặc chuỗi trắng để gỡ nhãn. API tiếp tục yêu cầu quyền admin và ghi audit cùng transaction. Dashboard web hiện chưa có ô nhập trường này. Dữ liệu điểm tiêu biểu được biên tập thông qua API.


### Dữ liệu được giữ trong chuyến

Chuyến giữ đầu vào chuẩn hóa, sở thích và ràng buộc; hoạt động giữ snapshot giá/danh mục, lý do đề xuất và cờ điểm tiêu biểu. Mobile hiển thị lý do, nhãn tiêu biểu, giá tối thiểu và cảnh báo. LLM thuộc phạm vi mở rộng sau MVP.

Các cột generation_input, destination_snapshot, featured_reason, featured_recommendation và upper_price_known hiện nằm trong [V1](../../../backend/src/main/resources/db/migration/V1__init_schema.sql). V11/V12 là tên migration từng dùng ở lần triển khai ban đầu, đã gộp vào V1; xem [baseline](../engineering/database-baseline.md).

## Bằng chứng đã ghi nhận

| Đợt kiểm tra | Kết quả | Nội dung |
| --- | --- | --- |
| Đầu vào/bản nháp, Mốc 6 | Backend 49 test, Flutter 27 test; analyze sạch | Request đồng thời, cùng key khác input trả 409, quyền bản nháp/lưu, dọn nháp và ràng buộc |
| Bộ gợi ý, Mốc 8 | Backend 78 test, Flutter 30 test; analyze sạch | Có 24 ca lập lịch, quyền admin, mặc định hồ sơ, metadata tiêu biểu và snapshot |

Backend ở hai đợt dùng MySQL 9.2 cô lập, với baseline trước khi gộp V11/V12. Lần [kiểm tra baseline mới](../engineering/database-baseline.md) xác nhận chuỗi hiện hành V1–V8; không cộng các bộ test thành tổng mới.

## Giới hạn và bước tiếp theo

- Ô nhập featuredReason đã được bổ sung ở [IMP-05](catalog-and-discovery.md#cải-tiến-imp-02–06-ngày-01122026); phần metadata chỉ nhập API là giới hạn ở mốc cũ.
- Chưa nghiệm thu bằng endpoint định tuyến thật và thiết bị vật lý. Kết quả fixture không thay cho dữ liệu địa điểm đã xác minh.
- Hiệu năng và usability vẫn cần kiểm tra theo [kế hoạch](../../planning/completion-plan.md).
- Chi tiết route/fallback xem [định tuyến và bản đồ](routing-and-maps.md); cách sửa chuyến xem [chỉnh sửa và chia sẻ](itinerary-management.md#chỉnh-sửa-và-tính-lại).

Quay lại [mục lục báo cáo](../README.md).

## Hiệu năng tạo chuyến và catalog ngày 03/12/2026

TripGeneration tách ba giai đoạn: transaction ngắn đọc tài khoản, kiểm tra replay/ràng buộc/yêu thích và lấy ứng viên; planner/routing chạy với entity snapshot đã tải category, ngoài transaction; transaction ngắn ghi kết quả. Khi ghi, khóa lại tài khoản, kiểm tra phiên và generation key lần nữa; khóa riêng destination theo ID trước, sau đó khóa đọc category theo ID, so version/status/category với snapshot và xác nhận lại yêu thích. Catalog thay đổi trong khi tính trả 409, không tự tạo lại. Hai request cùng key có thể cùng tính toán, nhưng chỉ lưu một chuyến và request sau trả kết quả đã có. Chưa triển khai single-flight hoặc hàng đợi phân tán.

Ứng viên thường được lọc ở DB theo ACTIVE của địa điểm/category, mã danh mục và giá mỗi khách không vượt ngân sách nhóm/khách. Lấy tối đa 40 điểm mỗi danh mục, ưu tiên lý do tiêu biểu, Google rating/count rồi ID; tối đa 240 ứng viên thường. Điểm bắt buộc và yêu thích được chọn đưa vào riêng, không bị cắt bởi giới hạn này. Đây là heuristic giới hạn chi phí tính toán; có thể bỏ qua một điểm thường ngoài top 40 phù hợp hơn về địa lý/giờ mở cửa. Không tuyên bố tối ưu toàn cục.

DestinationCatalogRead chỉ thêm bộ lọc được sử dụng và chọn một ORDER BY từ danh sách cho phép, không ghép giá trị đầu vào vào JPQL. Giữ tìm chuỗi con literal trên name/address/description, giữ NULL và thứ tự tie-break theo ID; không đổi sang FULLTEXT vì sẽ đổi kết quả. Thêm index baseline V1 idx_destinations_status_name(status,name,id) sau khi đo.

Đo EXPLAIN ANALYZE trên MySQL 9.2 tạm, 20.000 địa điểm tổng hợp với description lặp, 6 category và khoảng 2/3 ACTIVE. Cùng truy vấn trả 20 dòng:

| Truy vấn | Trước | Sau | Kế hoạch |
| --- | --- | --- | --- |
| Mặc định theo ID | 75,3 ms | 0,0851 ms | Quét 20.000, sort 13.334 dòng → quét PRIMARY 29 dòng, lấy 20 |
| Tên tăng dần | 61,7 ms | 0,0821 ms | Quét/sort → lookup 20 dòng bằng index status/name/id |
| Tìm chuỗi con hiếm sau sửa | Không đo cặp trước | 119 ms | Vẫn đọc 20.000 dòng, trả 1 |

Đây là một lần đo có cache trên dữ liệu tổng hợp, không phải p95, throughput, bài test tải đồng thời hay bằng chứng MySQL 8.4. Count tổng và các sort rating/review/giá vẫn cần đọc/sort tùy bộ lọc. Nếu catalog lớn hơn, cần thống nhất semantics tìm kiếm rồi mới cân nhắc FULLTEXT hoặc công cụ tìm kiếm; không thêm index B-tree với kỳ vọng giải quyết substring. Log đo tại backend/target/catalog-explain-performance.log và catalog-name-index-explain.log.

Test GenerationConcurrencyTest xác nhận planner không có transaction đang hoạt động; thao tác yêu thích cùng tài khoản hoàn tất trong lúc hai planner bị chặn; hai POST cùng key trả cùng ID và chỉ có một bản ghi; tăng version địa điểm trong lúc lập kế hoạch trả 409 và không lưu chuyến.

### Thứ tự khóa khi xác nhận kết quả

TripGeneration dùng PESSIMISTIC_READ trên từng destination theo ID tăng dần, bằng query không join/fetch category; sau đó mới lấy PESSIMISTIC_READ trên category theo ID tăng dần để kiểm tra version/status. Không dùng khóa ghi category chỉ để xác thực. Thứ tự destination → category tương thích luồng sửa địa điểm đang giữ khóa destination trước khi cập nhật FK category. Các khóa đọc được giữ đến hết transaction lưu chuyến, nên việc đổi category hoặc ẩn category không thể chen giữa xác thực và commit.

Kiểm chứng sửa deadlock: test HTTP có latch để admin giữ khóa destination, sau đó request generate đi vào xác thực trong khi admin đổi category sang một category cũng nằm trong snapshot. PUT hoàn tất 200; generate trả 409 do version/category đã đổi; không tạo bản ghi lịch trình. Bộ test backend trên schema trống MySQL 9.2 cô lập: 102 test, 0 failures, 0 errors. Không khẳng định loại bỏ mọi loại deadlock hoặc đã benchmark tải production.

### Routing khi sửa lịch trình

ActivityEdit đọc chuyến và các địa điểm thay thế trong transaction read-only ngắn, kiểm tra chủ sở hữu, tải đầy đủ ngày/hoạt động rồi tách persistence context trước khi dựng bản sửa. ItineraryEditor được dùng lại với resolver snapshot và callback flush không ghi DB; bản sửa thử không được persist. Tính tuyến đường và chi phí trên bản tách rời sau khi transaction đọc kết thúc.

Transaction ghi khóa lại chuyến, kiểm tra lại quyền/phiên và version, áp dụng lại request bằng resolver khóa địa điểm hiện hành và cơ chế flush thứ tự cũ. Các ngày cần tính lại cùng đường đi (destination ID/tọa độ/thứ tự) phải khớp bản đã tính; thay đổi làm lệch tuyến trả 409 và rollback. Transaction này chỉ sao chép kết quả tuyến đã tính, tính lại chi phí không gọi routing, làm mới cảnh báo rồi lưu. Không tự retry bản sửa khi version đã đổi.

Kiểm chứng trên MySQL 9.2 cô lập: 104 test backend pass. Hai test HTTP mới xác nhận mọi lời gọi directions khi sửa đều không có transaction; rename trả 200 trong lúc routing bị giữ bằng latch, edit cũ trả 409 ITINERARY_VERSION_CONFLICT và không đổi danh sách hoạt động; edit không cạnh tranh lưu đúng tuyến provider trả về. Chưa có benchmark p95/throughput hoặc xác minh riêng MySQL 8.4.

### Hợp đồng generation key

API tạo và tìm lại kết quả dùng chung GenerationKey.REGEX: [a-z0-9_-]{1,64}. Key không được trim hoặc đổi hoa/thường ngầm. Tạo chuyến vẫn cho phép bỏ key để giữ tương thích luồng cũ; khi có key thì phải đúng quy tắc. Lookup cần key hợp lệ: sai định dạng trả 400, hợp lệ nhưng không có kết quả của tài khoản hiện tại trả 404. Key ngắn như a hoặc abc và key dài 64 ký tự có thể tạo, replay và khôi phục; không mở quyền đọc cho tài khoản khác. Không cần thay schema generation_key VARCHAR(64).

Kiểm chứng: 107 test backend pass trên MySQL 9.2 cô lập. Test biên đối chiếu Bean Validation của POST và validation lookup; test HTTP tạo/replay/lookup key 1, 3 và 64 ký tự, từ chối key chữ hoa/65 ký tự và giữ 404 cho tài khoản khác.
