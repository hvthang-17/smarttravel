# Rà soát lỗi và hiệu năng — 08/12/2026

[Mục lục báo cáo](../README.md) · [Trạng thái hiện tại](../../planning/requirements-status.md)

Rà mã nguồn backend/mobile/admin sau chuẩn hóa cấu trúc. Không sửa mã sản phẩm hoặc database vận hành, không gọi GraphHopper/Gmail thật. Các probe tạm chạy độc lập và đã xóa source phía client sau kiểm tra; log tạm giữ ở gốc workspace, không bảo đảm có trong checkout khác.

## Kết quả kiểm chứng

- `flutter analyze --no-pub`: sạch; `flutter test --no-pub --concurrency=2`: 88 test đạt. Log `.tmp-rescan-analyze.log`, `.tmp-rescan-mobile-tests.log`.
- Admin `npm run build`: đạt; toàn bộ test Node: 42 test đạt. Log `.tmp-rescan-admin-build.log`, `.tmp-rescan-admin-tests.log`.
- Backend: đọc mã và chạy probe quota dùng lớp `RoutingQuota` thật với clock giả, không khởi động Spring hoặc DB. Không chạy lại toàn bộ `mvn test` trong lượt scan này; 155 test SMTP là kết quả trước đó.
- Không benchmark tải, EXPLAIN ANALYZE mới, E2E HTTP/backend hoặc APK native; không kết luận p95/throughput không đạt.

## Phát hiện

### 1. P2 — GraphHopper bỏ chặng khi còn quota do rate gate trả fallback ngay

**Đã sửa sau scan ngày 08/12/2026:** phân biệt WAIT/DENIED, FIFO, chia sẻ kết quả in-flight và deadline dùng chung 8 giây cho GraphHopper. Ca 8 chặng HTTP loopback với interval 1000 ms đạt; full backend 162 test đạt. [Triển khai và giới hạn](../features/routing-and-maps.md#sửa-rate-gate-bỏ-chặng--08122026). Phần dưới giữ nguyên bằng chứng lỗi lúc scan; chưa nghiệm thu APK/API thật sau sửa.

`RoutingQuota.java:35` từ chối request trước `nextCall`; `GraphHopperRouting.java:65` trả null ngay, không xếp hàng. `RecommendationRoutes.java:29` đánh dấu cặp điểm đã thử trước khi gọi, dùng chung deadline 3 giây; không có bước làm giàu lại sau khi interval mở.

Probe Java dùng lớp quota hiện tại, cấu hình giống mặc định 30/phút, 450/ngày, interval 1000 ms: tám lần admit cách nhau 100 ms chỉ **1 được nhận, 7 bị từ chối**. Đây là mô phỏng quota, không phải tám request HTTP thật. Với cache lạnh và provider phản hồi nhanh, lịch nhiều chặng có thể giữ phần lớn HAVERSINE dù quota chưa hết. Nguồn vẫn được gắn ước tính đúng; vấn đề là mức phủ tuyến thật. Log `.tmp-rescan-quota.log`.

Hướng xử lý: phân biệt hết quota với chờ interval/in-flight, điều phối lượt làm giàu có giới hạn thời gian và chính sách hoàn thiện chặng còn thiếu. Cần kiểm tra đồng thời giữa các chuyến; không chỉ tăng quota hoặc chờ trong transaction.

### 2. P2 — Danh mục admin bị response cũ ghi đè bộ lọc mới

**Đã sửa sau scan ngày 08/12/2026:** guard request hiện hành, AbortSignal khi đổi filter/unmount, thống kê toàn bộ tải riêng, refresh và callback mutation dùng bộ lọc mới nhất. Admin build và 54 test đạt. [Bằng chứng](../features/administration.md#sửa-race-bộ-lọc-danh-mục--08122026). Phần dưới giữ mô tả lỗi lúc scan; chưa nghiệm thu bằng browser/API thật.

`admin/src/features/categories/useCategoriesPage.ts:46–55` không có request generation/AbortController trước `setCategories`, kể cả các cập nhật loading/error/global data. Probe chạy chính hook qua VM với React hook stub và promise điều khiển: request ALL cũ trả sau ACTIVE mới, kết quả cuối **filter ACTIVE, displayedStatus INACTIVE**. Log `.tmp-rescan-probes.log`. Không nhận đây là tái hiện bằng browser.

Hướng xử lý: guard request hiện hành cho data/loading/error, hủy request cũ khi đổi filter/unmount; giữ stats tách khỏi response lọc.

### 3. P2 — Đăng ký mobile còn hiển thị nguyên lỗi Dio

**Đã sửa sau scan ngày 08/12/2026:** ánh xạ HTTP/network/timeout sang thông báo Việt/Anh do app kiểm soát, dùng `RegistrationFailure` và fallback an toàn cho lỗi bất ngờ ở màn đăng ký. Mobile analyze sạch/110 test đạt; chưa nghiệm thu APK mới. [Bằng chứng](../features/accounts.md#thông-báo-lỗi-đăng-ký-mobile--08122026). Phần dưới giữ mô tả lỗi lúc scan.

`mobile/lib/features/auth/data/repositories/auth_repository.dart:74` gắn `e.toString()` vào thông báo đăng ký. Đã tái hiện bằng HTTP adapter trả 409: exception chứa **DioException**. Test probe độc lập đạt vì xác nhận lỗi tồn tại, không phải hành vi mong muốn. Log `.tmp-rescan-auth.log`; không tạo tài khoản thật.

Hướng xử lý: ánh xạ 409/validation/429/network/timeout/5xx sang thông báo nghiệp vụ Việt/Anh an toàn, tương tự login, không đưa exception kỹ thuật ra giao diện.

### 4. P3 — Geocoding nhận tọa độ sai cấu trúc hoặc ngoài phạm vi

**Đã sửa sau scan ngày 08/12/2026:** validate envelope/result, finite/range trước làm tròn và metadata tùy chọn; bỏ result lỗi, không có result hợp lệ trả null. Admin build/59 test đạt. [Bằng chứng](../features/administration.md#kiểm-tra-dữ-liệu-geocoding--08122026). Phần dưới giữ mô tả lỗi tại thời điểm scan.

`admin/src/core/geocodingApi.ts:50–51` gọi Number/toFixed mà không kiểm tra finite/range. Probe response giả `{lat: 'not-a-number', lon: '999'}` trả proposal `{latitude: 'NaN', longitude: '999.000000'}`. UI có thể nhận đề xuất không dùng được; backend/form vẫn có validation nên chưa chứng minh lưu được tọa độ sai vào DB. Log `.tmp-rescan-probes.log`.

Hướng xử lý: kiểm tra cấu trúc từng result, latitude −90..90 và longitude −180..180 trước khi trả proposal; dữ liệu lỗi thành trạng thái không có kết quả/lỗi dịch vụ rõ ràng.

### 5. P2 hiệu năng cần đo — Discovery mobile vẫn tìm substring không qua candidate index

**Đã đo và tối ưu sau scan ngày 08/12/2026:** thêm prefix giới hạn theo ID và ngram candidate cho tên Việt/Anh qua V9 mới; 20.000 dòng giả, tìm hiếm giảm khoảng 36–40 ms xuống 3,5–4,2 ms, query phổ biến tăng nhẹ và trang sâu vẫn khoảng 69 ms. Full backend 166 test đạt. [Toàn bộ số đo, kế hoạch và giới hạn](discovery-search-performance.md). Chưa kết luận HTTP p95/throughput hoặc giải quyết deep OFFSET; phần dưới giữ phát hiện lúc scan.

`DestinationRepository.java:30` dùng `locate(:search, lower(d.name/nameEn))`; đường discovery khác với `DestinationCatalogRead` có prefilter ngram. Có Slice nên không count tổng, nhưng search vẫn có nguy cơ đọc nhiều dòng ở catalog lớn. Chưa chạy EXPLAIN hoặc benchmark mới; không tái sử dụng số 119 ms của truy vấn catalog cũ để kết luận cho discovery hiện tại.

Hướng xử lý: đo query thực tế theo tên Việt/Anh, search hiếm/phổ biến, category/price và phân trang; chọn truy vấn/index theo số dòng đọc, độ đúng chuỗi con và yêu cầu thứ tự, không thêm index theo phỏng đoán.

## Thứ tự xử lý

Sửa mức phủ routing, race category và thông báo đăng ký trước; bổ sung validation geocoding, sau đó đo discovery. Các bộ test đang đạt chưa bao phủ đủ timing race và dữ liệu provider bất thường; cần thêm regression test theo hành vi sau khi sửa. Cấu trúc dưới 300 dòng không chứng minh không có lỗi chức năng hoặc đạt hiệu năng tải.
