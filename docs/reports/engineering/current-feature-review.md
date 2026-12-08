# Review chức năng từ mã nguồn

[Mục lục báo cáo](../README.md) · [Trạng thái hiện tại](../../planning/requirements-status.md)

Snapshot review ngày 01/12/2026 được giữ để truy vết. Từ 08/12, email đã mở lại bằng Gmail SMTP và người dùng xác nhận đổi mật khẩu; định tuyến đã mở lại qua GraphHopper; Việt/Anh đã bổ sung và kiểm thử. Xem [trạng thái hiện hành](../../planning/requirements-status.md), không dùng phát hiện gốc bên dưới làm backlog chưa sửa.

Cập nhật Gói B: hạn chế bản nhập/key trong mục 3.3 đã được xử lý ở cấp mã và kiểm tra tự động qua [IMP-07–09](../features/itinerary-generation.md#wizard-draft-recovery); còn ca native/background/force-stop và E2E trên môi trường đích. Phần phát hiện bên dưới là snapshot trước sửa.

Cập nhật sau review: [IMP-02–06](../features/catalog-and-discovery.md#cải-tiến-imp-02–06-ngày-01122026) đã xử lý phần mã cấu hình/catalog/version/form tiêu biểu và biên tập seed ban đầu; còn nghiệm thu DB đích/Android và xác minh dữ liệu phát hành. Các phát hiện bên dưới giữ nguyên ngữ cảnh lúc review; trạng thái hiện hành xem [requirements-status](../../planning/requirements-status.md).

Ngày rà soát: 01/12/2026. Phạm vi: backend, mobile, admin, migration, kiểm thử và tài liệu hiện hành. Báo cáo đánh giá bản mã trong workspace; không xác nhận cấu hình hay dữ liệu của máy chủ đang vận hành.

SmartTravel đã có luồng nghiệp vụ chính xuyên suốt: tài khoản → hồ sơ → khám phá/yêu thích → tạo chuyến → chỉnh sửa → lưu/chia sẻ → đánh giá. Phần còn thiếu tập trung vào quản trị dữ liệu phục vụ gợi ý, tính bền vững khi lỗi mạng/đóng ứng dụng, tích hợp dịch vụ ngoài và nghiệm thu phát hành. Chưa đủ bằng chứng để gọi toàn bộ dự án là đã hoàn thiện.

## 1. Cách hiểu trạng thái

- **Đã triển khai:** có đường xử lý thật trong mã nguồn và hợp đồng lưu dữ liệu tương ứng; không chỉ là màn hình mẫu.
- **Chưa khép kín:** một phần luồng còn thiếu hoặc chưa đáp ứng trọn tiêu chí đã thống nhất.
- **Chưa nghiệm thu:** đã có code nhưng chưa có bằng chứng đủ cho thiết bị, dịch vụ hoặc môi trường đích.

Không dùng số bảng, số màn hình hoặc số test để suy ra phần trăm hoàn thành. Chi tiết tiêu chí gốc nằm trong [kế hoạch hoàn thiện](../../planning/completion-plan.md); trạng thái hiện hành nằm tại [requirements-status](../../planning/requirements-status.md).

## 2. Những chức năng đã có xử lý hoàn chỉnh ở cấp mã nguồn

| Nhóm | Chức năng đã triển khai | Giới hạn cần hiểu đúng |
| --- | --- | --- |
| Tài khoản và phiên | Đăng ký, đăng nhập, JWT; kiểm tra tài khoản/role/authVersion; khóa tài khoản và thu hồi phiên | Chưa thay thế hồi quy nhiều phiên trên môi trường đích |
| Hồ sơ du khách | GET/PUT travelerProfile, sở thích theo category code, ngân sách/pace/phương tiện/ngôn ngữ mặc định; cache tách phiên | Cần kiểm chứng đăng nhập lại và thiết bị thứ hai |
| Reset và xóa tài khoản | Token reset hash/hết hạn/dùng một lần; adapter gửi email; xóa có xác thực lại, transaction, FK và bảo vệ admin cuối | Kênh email thật và toàn chuỗi xóa dữ liệu cần nghiệm thu riêng |
| Catalog | CRUD/ẩn/khôi phục danh mục và địa điểm; mã danh mục ổn định; ảnh, bản dịch, giá NULL, giờ tuần, thời lượng; audit trong transaction | Trường điểm tiêu biểu chưa có form; dữ liệu Google chưa có bộ cập nhật định kỳ |
| Khám phá | Tìm tên Việt/Anh, lọc category/khoảng giá, phân trang public; chỉ cho chọn điểm/danh mục ACTIVE trong phạm vi | Cần rà chất lượng dữ liệu và hiệu năng với catalog thực |
| Yêu thích | Thêm/bỏ/list theo tài khoản, chống trùng; nối nút lưu và lựa chọn trong wizard | Điểm ẩn có chính sách riêng, không được thêm vào chuyến mới |
| Đầu vào chuyến | Ngày 1–7, khách 1–10, ngân sách, pace, sở thích, phương tiện, origin; required/excluded tối đa 5 mỗi loại | Origin tự do không tự biến thành tọa độ; bản nhập wizard chưa được lưu bền vững |
| Tạo chuyến | Snapshot input/constraints; generation key chống trùng cùng input và từ chối key xung đột; DRAFT thuộc chủ sở hữu | Key retry trên mobile chỉ được giữ trong vòng đời màn hình |
| Bộ gợi ý | Chấm điểm nội dung, sở thích/yêu thích, Google rating/count, chi phí; chèn tham lam và cải thiện cục bộ; kiểm tra giờ, ca qua đêm, pace và ngân sách | Có 24 ca kiểm thử engine trong lần chạy này; chưa có đánh giá chất lượng với người dùng thực |
| Kết quả và dự toán | Required/excluded, PARTIAL/cảnh báo, lý do đề xuất; đơn giá snapshot × số khách; tổng ngày/chuyến và breakdown category | Giá thiếu không được coi là miễn phí; tổng chỉ là chi phí hoạt động đã biết |
| Định tuyến và bản đồ | Adapter route/matrix, timeout/cache/quota; PROVIDER/CACHE/HAVERSINE/UNKNOWN; polyline thật, marker, điều hướng ngoài | Provider chưa được xác nhận trên môi trường phát hành; không tính chặng quay về origin |
| Chỉnh sửa chuyến | Thêm/xóa/thay/reorder; sửa ghi chú/giờ/thời lượng; ownership, version/409; tính lại tổng và các chặng liên quan | Cần E2E đồng thời, lỗi mạng và mở lại; sửa ghi chú giữ snapshot, thay điểm lấy snapshot mới |
| Quản lý chuyến | Lưu DRAFT thành SAVED, đổi tên, sao chép ngày/item/constraints độc lập, xóa DB; tìm/lọc/phân trang theo ngày Đà Nẵng | Cache offline hiện trong bộ nhớ; dọn DRAFT sau 7 ngày cần theo dõi vận hành |
| Chia sẻ | Public DTO chỉ đọc, trang công khai/deep link; token hết hạn, thu hồi/tạo lại; xóa chuyến/tài khoản chặn link | Cần thử link trên Android, trình duyệt chưa login và server được triển khai |
| Review | Một bài/user/điểm; 1–5 sao, sửa/xóa theo chủ; báo cáo vào audit; admin ẩn/hiện; AVG/COUNT chỉ PUBLISHED | Google và SmartTravel tách riêng; không khẳng định tác giả đã đến địa điểm |
| Quản trị | Dashboard DB thật; user/role/lock, bảo vệ tự thao tác nguy hiểm/admin cuối; quản lý chuyến; audit filter/page/export | Một số màn còn cần cải thiện trạng thái lỗi và cập nhật đồng thời |
| Thời tiết | Timezone/locale, cache, STALE/UNAVAILABLE, thời điểm dữ liệu và nhãn nguồn mô hình | Chưa phải điều kiện đầu vào của thuật toán xếp lịch; cần thử mạng thật riêng |

Bằng chứng triển khai chi tiết được dẫn trong [các báo cáo chức năng](../README.md). Bảng này ghi nhận phạm vi mã nguồn, không đóng các tiêu chí nghiệm thu còn mở.

## 3. Phát hiện cần xử lý

### 3.1. P1 — Điểm tiêu biểu chưa quản trị được trọn luồng

Backend nhận `featuredReason` và engine dùng trường này để thử điểm tiêu biểu cho chuyến một ngày. Tuy nhiên `DestinationDraft`, các form admin và seed V2–V8 chưa cung cấp dữ liệu này. Khởi tạo DB từ seed không tự có tập điểm tiêu biểu do admin biên tập.

- Bằng chứng: [DTO](../../../backend/src/main/java/com/smarttravel/backend/features/destination/dto/DestinationDto.java:53), [engine](../../../backend/src/main/java/com/smarttravel/backend/features/itinerary/service/RecommendationPlanner.java:85), [form](../../../admin/src/features/destinations/form/destinationForm.ts:10), [V1](../../../backend/src/main/resources/db/migration/V1__init_schema.sql:57).
- Ảnh hưởng: chức năng có trong engine nhưng người quản trị chưa thể hoàn tất dữ liệu qua giao diện thông thường; không nên trình bày là đã có danh sách điểm nhất định phải ghé.
- Cần làm: thêm nhập/xóa lý do tiêu biểu, phản hồi validation, lưu/mở lại; biên tập dữ liệu thật và thử điểm đầu bảng đóng cửa/không đủ ngân sách. Không biến điểm tiêu biểu thành bắt buộc bất chấp ràng buộc.

### 3.2. P1 — Đổi trạng thái địa điểm có thể ghi đè tên/tọa độ mới

Nút ẩn/hiện gửi lại `name`, `latitude`, `longitude` từ bản ghi đã tải cùng `status`. Backend ghi đè vô điều kiện ba trường này, chưa có version cho catalog. Nếu admin A sửa tên/tọa độ, sau đó admin B dùng danh sách cũ để ẩn điểm, thay đổi của A có thể bị ghi đè.

- Bằng chứng: [request đổi trạng thái](../../../admin/src/features/destinations/DestinationList.tsx:205), [update backend](../../../backend/src/main/java/com/smarttravel/backend/features/destination/service/DestinationService.java:133).
- Cần làm: thao tác trạng thái chỉ cập nhật trạng thái; bổ sung cơ chế phát hiện bản sửa cũ khi chỉnh nội dung. Kiểm thử hai phiên cập nhật xen kẽ và audit trước/sau.

### 3.3. P1 — Bản nhập wizard và khóa retry chưa tồn tại qua lần đóng màn hình

Các lựa chọn và `_generationKeys` nằm trong state của `TripWizardScreen`. Server chống trùng đúng khi nhận lại cùng key, nhưng khi màn hình bị hủy hoặc tiến trình ứng dụng bị đóng, mobile không còn key và bản nhập đó. Nếu server đã tạo chuyến nhưng client chưa nhận phản hồi, nhập/gửi lại sau khi mở ứng dụng có thể tạo DRAFT khác.

- Bằng chứng: [state và key](../../../mobile/lib/features/itinerary/presentation/screens/trip_wizard_screen.dart:48), [lấy key khi gửi](../../../mobile/lib/features/itinerary/presentation/screens/trip_wizard_screen.dart:205).
- Cần làm: lưu bản nhập và trạng thái request theo user; giữ key cho request chưa rõ kết quả; cho khôi phục/bỏ bản nhập. Kiểm thử tắt ứng dụng sau server commit trước khi nhận response. Phân biệt bản nhập chưa gửi với DRAFT đã tồn tại ở server.

### 3.4. P1 — Ba tích hợp dữ liệu ngoài chưa đủ bằng chứng nghiệm thu

- **Email reset:** có adapter và xử lý lỗi, nhưng cấu hình mặc định không có khóa/người gửi. Hàng đợi gửi dùng bộ nhớ, không có lưu bền vững qua restart. Cần kiểm chứng hộp thư thật, lỗi nhà cung cấp và hướng dẫn gửi lại; cân nhắc outbox/retry có giới hạn nếu yêu cầu độ tin cậy cao hơn.
- **Tuyến đường:** endpoint mặc định trống. Với cấu hình mặc định, các chặng đủ tọa độ dùng fallback, không phải đường giao thông thực. Cần chốt provider/điều kiện sử dụng/chi phí, cấu hình ngoài Git và thử đủ phương tiện, lỗi/quota.
- **Google Maps:** hiện có cột và form dữ liệu tham khảo, chưa có quy trình cập nhật định kỳ tự động trong mã đã rà. Cần chốt cập nhật thủ công có kiểm soát hay tích hợp nguồn được phép. Không tự thêm lại metadata đã thống nhất bỏ.

Bằng chứng: [cấu hình](../../../backend/src/main/resources/application.yml:31), [hàng đợi email](../../../backend/src/main/java/com/smarttravel/backend/features/auth/service/PasswordResetRequests.java:14), [route adapter](../../../backend/src/main/java/com/smarttravel/backend/features/itinerary/service/OsrmRouting.java:45).

### 3.5. P1 — Việt/Anh chưa hoàn chỉnh đối với nội dung động

Mobile dịch theo chuỗi khớp chính xác và một số biểu thức mẫu; fallback có thể giữ nguyên tiếng Việt. Backend tạo lý do/cảnh báo bằng tiếng Việt, trong đó có tên địa điểm/category động và `featuredReason` do admin viết. Chuyển ngôn ngữ không bảo đảm toàn bộ kết quả được dịch.

- Bằng chứng: [bộ dịch](../../../mobile/lib/core/localization/app_language.dart:14), [lý do từ engine](../../../backend/src/main/java/com/smarttravel/backend/features/itinerary/service/RecommendationOutput.java:95), [hiển thị lý do](../../../mobile/lib/features/itinerary/presentation/widgets/itinerary/timeline_activity_card.dart:245).
- Cần làm: dùng mã thông báo + tham số và tài nguyên dịch; quy định fallback nội dung biên tập. Thử cảnh báo required, giá thiếu, giờ chưa rõ, route fallback, lỗi 409 và reset bằng cả hai ngôn ngữ.

### 3.6. P2 — Tạo/sửa chuyến giữ transaction khi tính tuyến

Tạo chuyến khóa bản ghi user rồi gọi planner trong cùng transaction. Sửa chuyến khóa itinerary rồi tính lại route. Quá trình này có thể gọi HTTP provider. Có timeout và giới hạn thời gian gọi route nhưng transaction/khóa DB vẫn kéo dài qua công việc đó.

- Bằng chứng: [tạo chuyến](../../../backend/src/main/java/com/smarttravel/backend/features/itinerary/service/ItineraryService.java:56), [sửa/tính lại](../../../backend/src/main/java/com/smarttravel/backend/features/itinerary/service/ItineraryService.java:138), [HTTP enrichment](../../../backend/src/main/java/com/smarttravel/backend/features/itinerary/service/RecommendationRoutes.java:28).
- Ảnh hưởng: tăng thời gian chiếm connection/khóa và chờ giữa request cùng tài khoản/chuyến khi provider chậm. Đây là rủi ro được suy ra từ đường gọi, chưa phải kết quả đo tải.
- Cần làm: đo p95, thời gian chờ khóa và số connection; tách lấy snapshot/tính toán khỏi transaction ghi ngắn, kiểm tra lại version/catalog khi commit và giữ nguyên idempotency.

### 3.7. P2 — Cá nhân hóa còn dựa vào trọng số cố định và dữ liệu catalog

Điểm xếp hạng hiện cộng trọng số category/yêu thích, độ phổ biến, rating và trừ chi phí. Có tránh lặp địa điểm trong chuyến; chưa có học từ phản hồi/lịch sử hoặc cơ chế tránh lặp giữa các chuyến. Cùng input/catalog có xu hướng cho cùng kết quả, phù hợp yêu cầu ổn định hiện tại.

- Bằng chứng: [công thức xếp hạng](../../../backend/src/main/java/com/smarttravel/backend/features/itinerary/service/RecommendationPlanner.java:54).
- Cần làm trước: đánh giá chất lượng với catalog thật, các nhóm sở thích và người dùng; đo tỷ lệ đủ required, PARTIAL, quãng đường và độ đa dạng. Đặt giới hạn ứng viên/thời gian tính phù hợp sau khi benchmark catalog lớn. Không coi việc thêm LLM là điều kiện bắt buộc để hoàn thiện đề tài.
- Thời tiết hiện phục vụ tham khảo; nếu muốn đổi lịch theo mưa cần thiết kế rõ chính sách và test, chưa được nhận là đã có.

### 3.8. P2 — Offline và trạng thái lỗi còn giới hạn

- Cache chuyến nằm trong đối tượng repository, chỉ tồn tại trong phiên tiến trình. Mất mạng sau khi mở lại ứng dụng không bảo đảm đọc được chuyến đã tải trước đó. Nếu hỗ trợ offline qua lần khởi động lại là mục tiêu phát hành, cần cache bền vững theo user, mốc đồng bộ và quy tắc xóa khi logout.
- Màn quản lý user khi truy vấn lỗi xóa danh sách hiện tại và báo toast; sau đó trạng thái rỗng có thể bị hiểu là không có tài khoản. Cần trạng thái lỗi riêng, retry và giữ dữ liệu cũ có nhãn phù hợp.
- Danh sách địa điểm admin nhận toàn bộ kết quả rồi phân trang trên client; backend còn lọc một số điều kiện trong bộ nhớ. Chưa phải lỗi với catalog nhỏ, nhưng cần phân trang server khi tăng dữ liệu.

Bằng chứng: [cache chuyến](../../../mobile/lib/features/itinerary/data/repositories/itinerary_repository.dart:25), [lỗi danh sách user](../../../admin/src/features/users/UsersView.tsx:115), [catalog list](../../../backend/src/main/java/com/smarttravel/backend/features/destination/service/DestinationService.java:52).

### 3.9. P1 — Chưa khép kín phát hành và hồi quy tích hợp

- Android release hiện dùng debug signing, applicationId mẫu và cho phép cleartext toàn ứng dụng. Phù hợp chạy thử LAN, cần cấu hình phát hành riêng nếu phân phối chính thức.
- API host mobile mặc định là địa chỉ LAN. JWT secret trống khiến backend tạo khóa mới mỗi lần khởi động; datasource có thông tin mặc định trong file cấu hình. Cần profile môi trường, secret ổn định ngoài Git, HTTPS và kiểm tra cấu hình bắt buộc.
- CI chỉ chạy thủ công, chưa có push/PR và chưa chạy test admin; Flutter chưa pin phiên bản. Admin có cảnh báo bundle lớn hơn 500 kB.
- Chưa có bằng chứng đợt này về toàn bộ integration test DB MySQL 8.4, nâng cấp DB cũ, email/provider thật, E2E Android, accessibility native, tải và backup/restore. APK build được không chứng minh các luồng trên đã đạt.

Bằng chứng: [Android build](../../../mobile/android/app/build.gradle.kts:36), [manifest](../../../mobile/android/app/src/main/AndroidManifest.xml:12), [host](../../../mobile/lib/core/network/api_client.dart:21), [JWT](../../../backend/src/main/java/com/smarttravel/backend/features/auth/security/JwtTokenProvider.java:24), [CI](../../../.github/workflows/ci.yml:5).

## 4. Thứ tự công việc đề xuất

| Thứ tự | Công việc | Điều kiện hoàn tất |
| --- | --- | --- |
| 1 | Chống ghi đè catalog khi ẩn/hiện và chỉnh đồng thời | Hai admin thao tác xen kẽ không mất tên/tọa độ/nội dung; bản sửa cũ được xử lý rõ |
| 2 | Hoàn thiện form điểm tiêu biểu và biên tập catalog phát hành | Nhập/xóa/reload đúng; chuyến một ngày chọn được điểm khả thi và giải thích được |
| 3 | Lưu bản nhập wizard/key đang chờ theo tài khoản | Tắt app, timeout sau commit và retry không mất input/không tạo trùng ngoài ý muốn |
| 4 | Khép kín email và provider route đã được chấp thuận | Kiểm tra kênh thật, lỗi/quota/hết hạn; phương tiện và nhãn nguồn đúng |
| 5 | Hoàn thiện nội dung động Việt/Anh và trạng thái lỗi/offline | Không lẫn thông báo kỹ thuật/ngôn ngữ; dữ liệu cũ và retry được giải thích rõ |
| 6 | Hồi quy E2E Android + admin + DB đích | Hai tài khoản, hai phiên, quyền, lưu/sửa/chia sẻ/review/xóa; DB phản ánh đúng sau mở lại |
| 7 | Đo/tối ưu engine, transaction và truy vấn danh sách | Có số đo catalog thực, p95/khóa/quota; giảm giữ khóa mà vẫn nguyên tử và chống trùng |
| 8 | Đóng cấu hình release, CI và vận hành | HTTPS, signing/secret, CI tự chạy đủ test, migration DB cũ và backup/restore được thử |
| 9 | Đánh giá chất lượng cá nhân hóa/usability | Bộ ca + người dùng thực, kết quả đo và điều chỉnh trọng số có căn cứ |

Các việc trên bổ sung mức chi tiết cho CAT/REC/TRIP/UX/QA/OPS hiện có, không tạo một bộ phạm vi sản phẩm khác. OAuth, chatbot, booking, HOTEL, thanh toán, đa thành phố, chứng nhận đã ghé và LLM chưa phải phần bắt buộc cần thêm.

## 5. Kiểm tra trong đợt review

- Backend: chạy nhóm `PasswordPolicyTest, TestDatabaseGuardTest, ImageUploadServiceTest, RecommendationPlannerTest, OsrmRoutingTest, WeatherServiceTest, SchemaSyncContractTest`: **38 test đạt, 0 lỗi**, trong đó engine 24, routing 4, weather 2. Đây là nhóm kiểm tra không cần DB nghiệp vụ, không phải toàn bộ integration suite.
- Admin: build thành công; **22/22 test đạt** với Node 24.12.0. Bundle JS chính khoảng 532 kB, có cảnh báo vượt 500 kB. Node shim mặc định của máy chưa chọn phiên bản; đã gọi runtime cài sẵn để kiểm tra.
- Mobile: sau `flutter pub get`, **analyze sạch và 40/40 test đạt**. Lần đầu package_config tham chiếu cache không còn khớp và phát sinh lỗi import; lỗi môi trường đã được xử lý trước khi lấy kết quả cuối.
- Không thay đổi logic ứng dụng/schema, không truy vấn hay sửa DB vận hành. Các kiểm tra DB/native/dịch vụ thật trước đây chỉ là bằng chứng lịch sử, chưa được chạy lại toàn bộ trong đợt này.
