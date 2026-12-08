# Định tuyến và hiển thị bản đồ

[Mục lục báo cáo](../README.md) · [Trạng thái hiện tại](../../planning/requirements-status.md)

## Sửa rate gate bỏ chặng — 08/12/2026

Đã sửa phát hiện số 1 của [đợt rescan](../engineering/system-rescan-2026-12-08.md). `RoutingQuota.acquire()` phân biệt ADMITTED, WAIT do khoảng cách giữa lượt gọi và DENIED do giới hạn ngày/phút, quota từ provider hoặc cooldown. Kiểm tra WAIT không trừ quota; quota được trừ nguyên tử khi bắt đầu lượt gọi.

GraphHopper giữ hàng chờ FIFO cho các chặng khác nhau trong cùng tiến trình. Request trùng cặp tọa độ/profile chờ cùng future; chỉ chủ lượt gửi HTTP, người nhận dùng lại kết quả có nguồn CACHE. Lỗi chia sẻ cùng kết quả thiếu, không tự retry HTTP. Hết deadline hoặc interrupt thoát chờ, dọn phần tử hàng chờ và giữ cờ interrupt; không làm hủy request chủ của một người chờ khác. Cache vẫn đọc được khi hết quota/deadline hoặc không cho phép mạng. Không giữ monitor trong lúc HTTP hoặc chờ future.

Tạo và sửa truyền cùng deadline của lượt làm giàu qua facade/calculation/adapter. GraphHopper có ngân sách chờ và bắt đầu gọi mới **8 giây**, tính từ lúc làm giàu lịch đã chọn hoặc bắt đầu tính lại khi sửa; OSRM giữ 3 giây. Đây không phải cam kết toàn HTTP request hoàn tất dưới 8 giây: một call đã bắt đầu còn chịu timeout connect/read hiện có, cộng CPU/DB ngoài routing. Deadline không được cấp lại cho từng chặng. Khi không đủ thời gian, hết quota hoặc provider lỗi, chặng còn lại giữ HAVERSINE/UNKNOWN đúng nguồn, không có tiến trình nền tự gửi tiếp. Planner chỉ đánh dấu hoàn tất khi lấy được tuyến thật/cache; một cặp fallback không bị coi là đã hoàn tất.

Không thay giới hạn ngày/phút/interval, URL/key, JSON hoặc schema. Không chờ trong transaction ghi: luồng tạo/sửa giữ prepare → tính toán/routing ngoài transaction → commit có kiểm tra version. Cần restart backend để dùng bản sửa; không cần build lại APK cho thay đổi backend này. Chuyến cũ không tự được cập nhật tuyến; tạo chuyến mới hoặc yêu cầu tính lại các ngày phù hợp vẫn chịu quota và deadline.

Kiểm chứng: **69 test routing/planner đạt**, gồm HTTP loopback 8 chặng cache lạnh với interval mặc định 1000 ms đều nhận PROVIDER trong một lượt, cạnh tranh nhiều chuyến giữ quota/rate, dùng chung tuyến đang tải, timeout chờ, interrupt, chia sẻ lỗi không retry. Toàn bộ **`mvn test`: 162 test, 0 failures, 0 errors, 0 skipped** trên MySQL 9.2 cô lập cổng 13316/schema mới `smarttravel_test`. Test HTTP tạo/sửa dùng interval 40 ms và spy xác nhận routing ngoài transaction, giữ ownership/version/tổng. Log `.tmp-routing-wait-unit.log`, `.tmp-routing-wait-backend.log` tại gốc repository; không cộng số test. Không gọi API công cộng, không dùng key thật, không sửa migration/database vận hành. Chưa nghiệm thu APK/API GraphHopper thật sau bản sửa hoặc benchmark tải.

## Trạng thái tích hợp thật — 08/12/2026

Probe trực tiếp GraphHopper bằng cấu hình riêng đã trả HTTP 200, khoảng 1.236 ms và 26 điểm geometry. Đây là bằng chứng kết nối/response của một request, không phải benchmark hoặc nghiệm thu tuyến trong toàn luồng APK. Các ảnh dùng thử trước đó còn nhãn ước tính/chưa có dữ liệu; không lấy ghi công GraphHopper làm bằng chứng đã dùng tuyến thật. Ô tô/taxi dùng profile car; walking/motorbike/unspecified dùng fallback. Chỉ nhập tên/địa chỉ origin không tự sinh tọa độ; thiếu tọa độ có thể khiến chặng đầu UNKNOWN. GH-08 vẫn mở cho tạo/sửa, cache/fallback, hình học và km/phút trên điện thoại cùng Wi-Fi.

Các phần GH bên dưới giữ bằng chứng tại từng mốc; nhận xét “chưa gọi API thật” là trạng thái lúc chạy mốc đó.

<a id="graphhopper-gh-07"></a>

## GH-07 — kiểm thử tự động, 08/12/2026

Bổ sung test và cấu hình test, không thay mã nghiệp vụ backend/mobile trong task này. Routing unit dùng HttpServer loopback/cổng tạm và key giả; clock điều khiển cho TTL/quota/backoff. Test profile tắt URL/token OSRM, key GraphHopper rỗng và endpoint GraphHopper loopback không phục vụ. Test HTTP đầy đủ chủ động override bằng server fixture qua DynamicPropertySource. Tiến trình kiểm thử được cấp datasource riêng và các biến provider/key thật được làm rỗng, không sửa `.env` cá nhân.

| Nhóm | Ca được xác nhận |
| --- | --- |
| Adapter | POST/profile/tọa độ, đơn vị mét/mili giây/giây và geometry theo hợp đồng |
| Cache | Car/taxi chung profile, tọa độ chuẩn hóa/đúng chiều, TTL, cache còn đọc khi quota/cooldown; nạp 513 chặng xác nhận LRU loại mục ít dùng nhất, đọc cache không gọi HTTP |
| Quota | Ngày UTC/cửa sổ trượt/phút/spacing, 100 request đồng thời không vượt ngân sách, Retry-After dạng giây/HTTP-date, header muộn không tăng quota, header sai, hết credits không có reset header |
| Mạng/provider | 401/403/500/502/503, 429, connection refused và timeout body sau headers; không retry ngay, cache còn dùng và phục hồi sau cooldown |
| Dữ liệu bất thường backend | paths rỗng/null, sai type/metric/geometry, overflow, số âm, quá 10.000 điểm bị từ chối và không cache; đúng 10.000 điểm và metric 0 được chấp nhận |
| Planner | Dùng ước tính khi thử ứng viên, chỉ enrich tập đã chọn, fit lại/giữ required/PARTIAL/tổng chi phí, không ghi đè version mới khi provider chậm |
| Tạo/sửa/lưu/mở lại | HTTP backend + GraphHopper giả lập, owner 403/version 409, đúng hai chặng khi thay điểm giữa, notes không gọi mạng, giữ ngày/chặng khác và tổng toàn chuyến |
| Mobile | Nguồn tuyến/metric backend, guard thiếu/âm/NaN/Infinity, geometry sai hình/quá giới hạn/biên tọa độ, cache offline, marker/ghi công và hồi quy wizard/khôi phục/đổi tài khoản |

Kết quả chạy cuối trên mã hiện tại:

| Lệnh | Kết quả | Log |
| --- | --- | --- |
| `mvn test` | **147 test, 0 failures, 0 errors, 0 skipped** | `.tmp-gh07-backend.log` |
| `flutter analyze` | **No issues found** | `.tmp-gh07-analyze.log` |
| `flutter test` | **79 test đạt** | `.tmp-gh07-mobile-tests.log` |

Backend chạy trên MySQL 9.2 cô lập cổng 13316, schema `smarttravel_test` dựng mới. Không dùng DB hiện có, không repair migration; instance được dừng và datadir test dọn sau kiểm chứng. Không có Linux/Docker hoặc dependency mới. Targeted adapter/quota đạt 28 test trước full suite; không cộng vào số 147. [Runbook GH-07](../../development/testing-runbook.md#gh-07-kiểm-thử-routing-không-dùng-api-thật) ghi cách chạy lại.

Các unit không cần API GraphHopper/Esri thật; không dùng key hoặc tiêu credits người dùng. Full backend integration vẫn cần database test. Kết quả tự động không xác nhận MySQL 8.4, quyền/profile của tài khoản GraphHopper, độ đúng tuyến thực địa hoặc APK native. Các phần đó giữ ở GH-08; không dùng 147/79 test làm bằng chứng nghiệm thu thiết bị hoặc benchmark tải.

<a id="graphhopper-gh-06"></a>

## GH-06 — bản đồ và ghi công, 08/12/2026

Giữ `flutter_map` và tile Esri World Street Map đang dùng. Geometry vẫn là mảng `[lon,lat]` từ backend: chỉ PROVIDER/CACHE với ít nhất hai điểm hợp lệ được vẽ thành từng polyline riêng; HAVERSINE/UNKNOWN, nguồn không biết hoặc geometry sai không vẽ đường thay thế. Thẻ điểm được chọn hiển thị nguồn theo enum, kể cả cache; geometry thiếu/sai có thông báo riêng, không tự đổi nhãn thành ước tính hoặc suy ra tuyến thật.

`routeMetrics` dùng chung cho thẻ bản đồ và connector timeline: số phút nhận từ `travelMinutes`, số km từ `travelDistanceKm`. Không đo từ polyline hoặc dùng tốc độ mặc định ở mobile. Km hiển thị một chữ số thập phân; giá trị dương dưới 0,1 km hiện `<0.1 km`, 0 km/phút vẫn hiển thị. Metric thiếu, âm, không hữu hạn hoặc nguồn UNKNOWN/không hỗ trợ hiện chưa có dữ liệu. Các chuỗi nguồn và metric có Việt/Anh. Đã bỏ icon xe đạp cố định ở connector để không gắn sai phương tiện.

Footer luôn có liên kết Powered by Esri, GraphHopper và © OpenStreetMap contributors, nằm ngoài vùng map/toolbar nên không mất khi tile lỗi. Nút thông tin mở hộp cuộn có tên World Street Map, toàn bộ `copyrightText` trả bởi dịch vụ Esri tại thời điểm kiểm tra và liên kết nguồn/giấy phép. Thẻ điểm cuộn riêng, có scrollbar ở chữ lớn; footer không đè bản đồ, retry hoặc nút chỉ đường. Nút chỉ đường vẫn mở Google Maps ngoài ứng dụng, không tuyên bố đường Google Maps trùng với provider trong app.

Nguồn đối chiếu:

- [Metadata của chính dịch vụ Esri](https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer?f=pjson): Esri, HERE, Garmin, USGS, Intermap, INCREMENT P, NRCan, Esri Japan, METI, Esri China (Hong Kong), Esri Korea, Esri (Thailand), NGCC, OpenStreetMap contributors và GIS User Community. Chuỗi được giữ trong hộp nguồn để không chỉ ghi tên Esri.
- [Hướng dẫn ghi công Esri](https://developers.arcgis.com/documentation/mapping-apis-and-services/deployment/basemap-attribution/) và [hướng dẫn dẫn nguồn basemap](https://support.esri.com/en-us/knowledge-base/what-is-the-correct-way-to-cite-an-arcgis-online-basema-000012040).
- [GraphHopper attribution](https://www.graphhopper.com/attribution/) và [điều khoản mục Attribution](https://www.graphhopper.com/terms/): thêm liên kết GraphHopper và OpenStreetMap để đáp ứng phần ghi công của tích hợp, không suy đoán gói tài khoản có white label.
- [OpenStreetMap copyright/ODbL](https://www.openstreetmap.org/copyright). Adapter đang tắt elevation, không bổ sung nguồn độ cao không được dùng.

Hợp đồng hiện chỉ lưu `routeSource`, không lưu provider cho từng chặng. Vì vậy nhãn chặng nói dịch vụ/cache/ước tính/unknown, không gắn tên GraphHopper cho mọi tuyến cũ từ OSRM. Footer ghi công các tích hợp, hộp nguồn nói rõ hỗ trợ GraphHopper/OSRM. Không thêm cột provenance hoặc thay schema trong task này. Các link/ghi công không thay việc xác nhận quyền dùng endpoint, gói tài khoản và chính sách lưu dữ liệu khi nghiệm thu phát hành.

### Kiểm chứng GH-06

- `flutter analyze`: sạch, log `.tmp-gh06-analyze-final.log`.
- `flutter test`: **77 test đạt**, log `.tmp-gh06-tests-final.log`; không sửa backend/admin nên không chạy lại Maven/admin build.
- Bảy widget test mới kiểm tra nguồn service/cache/estimate/unknown, metric backend không suy từ geometry, km ngắn/0, geometry lỗi, hai polyline tách rời và đổi marker, link/đóng hộp nguồn/lỗi mở link, Việt/Anh, màn 320×560 với chữ 200%. Các test bản đồ có trước vẫn kiểm tra lỗi tile/retry/quay timeline.
- Chạy riêng `map_sources_test.dart` với `--dart-define=GH06_FONT=C:/Windows/Fonts/arial.ttf` để đọc ảnh bằng font có sẵn và theme app, bảy test đạt; log `.tmp-gh06-visual-tests.log`. Ảnh `mobile/build/gh06-map-320.png` đã xem: nguồn/metric/ghi công đọc được, thẻ điểm cuộn tới nút chỉ đường, không overflow. Đây là ảnh widget với tile màu giả lập, không phải ảnh bản đồ thật hoặc APK.
- Chưa gọi GraphHopper bằng key thật, chưa nghiệm thu tuyến đường thực địa, trình duyệt ngoài/TalkBack hoặc UI Android native. GH-08 còn mở.

### Antislop Delivery Gate trong phạm vi thay đổi

- Hard Gate PASS: widget 320 dp/chữ 200% không overflow; nguồn vẫn hiện khi tile lỗi; dữ liệu chưa biết/geometry lỗi có trạng thái riêng và không vẽ tuyến giả. Link footer, link trong hộp thông tin, đóng/Escape, marker, retry/căn chỉnh/chi tiết/chỉ đường có kiểm thử thao tác.
- Purpose Gate PASS: giữ bản đồ, marker, Ocean Blue và Material 3; thêm footer/nhãn để chỉ nguồn và metric, không thêm hình hoặc chuyển động trang trí.
- Liveliness PASS: ENERGY 1 / RHYTHM 1 / MOTION 1 theo luồng bản đồ thực dụng trong DESIGN-DIRECTION; map/tuyến là điểm tập trung, thẻ chọn và nguồn nằm ở vùng riêng; accent xanh chỉ tuyến và hành động.
- Craftsmanship PASS trong widget: xem ảnh bằng theme app/font thật; link hỏng báo lỗi, số liệu có Việt/Anh và không tự tính lại. Contrast checker: seaDeep/trắng 7,56:1, textSecondary/trắng 7,58:1. Không dùng kết quả này thay chứng nhận accessibility/E2E native.

<a id="graphhopper-gh-05"></a>

## GraphHopper GH-05 — tạo và sửa lịch trình, 08/12/2026

Luồng tạo giữ cách tích hợp GH-02/GH-03: planner dùng ước tính để chọn lịch, sau đó facade gọi provider được cấu hình và kiểm tra lại giờ. Luồng sửa dùng cùng facade/GraphHopper adapter; không thêm endpoint hoặc thay hợp đồng mobile/schema.

`ActivityRoutes` chụp từng chặng theo item trước khi sửa, rồi đối chiếu cặp tọa độ có hướng và phương tiện sau khi áp dụng request. Chuẩn hóa scale thập phân, không làm tròn tọa độ. Chặng đầu dùng origin đầy đủ của ngày, nếu không có dùng origin chuyến; không nối qua điểm thiếu tọa độ. Chặng mới được đánh dấu dù trùng tọa độ với hoạt động khác.

| Thay đổi | Chặng tính lại mặc định |
| --- | --- |
| Ghi chú, giờ bắt đầu, thời lượng | Không gọi routing; vẫn tính tổng và làm mới cảnh báo |
| Thay điểm giữa | Đi vào điểm đó và từ điểm đó sang điểm kế tiếp |
| Thêm điểm giữa | Chặng mới và chặng vào điểm kế tiếp |
| Xóa điểm giữa | Chặng vào điểm kế tiếp sau khi nối lại |
| Xóa điểm cuối | Không có chặng còn lại bị đổi |
| Đổi thứ tự | Những chặng có điểm đầu/cuối thay đổi |
| `recalculateRoute=true` | Tất cả chặng của ngày được yêu cầu |
| `recalculateAll=true` | Tất cả chặng trong chuyến |

Chỉ thay POI nhưng cùng tọa độ có thể giữ tuyến của item đã tồn tại; giá/thời lượng/snapshot POI vẫn cập nhật theo editor. Profile chưa hỗ trợ/quota/timeout vẫn dùng fallback có nguồn rõ. Thay đổi giờ không gây gọi mạng vì provider hiện không nhận giờ khởi hành hoặc giao thông trực tiếp. Không có API sửa phương tiện/origin mới trong task này.

Prepare đọc/xác thực chủ sở hữu và version trong transaction ngắn, chụp route trước rồi áp dụng request trên graph detached. `ItineraryCalculation.recalculateAffected` tính lại đúng tập `(dayId,sequenceOrder)` ngoài transaction nhưng luôn cộng chi phí của mọi ngày. Commit khóa lại chuyến, xác thực owner/version, áp dụng lại request và đối chiếu tập chặng, path POI/tọa độ và origin/phương tiện trước khi chép kết quả đã tính. Chỉ chép các chặng bị ảnh hưởng; các chặng khác giữ nguyên geometry, distance, duration và source. Bước cộng tổng/refresh warnings trong commit không gọi routing.

Kiểm chứng `mvn test`: **137 test, 0 failures, 0 errors, 0 skipped**, MySQL 9.2 riêng cổng 13316/schema `smarttravel_test` mới; log `.tmp-gh05-backend.log`. Bảy unit test mới bao phủ thay/thêm/xóa/swap, notes/giờ/thời lượng, origin/phương tiện, force refresh và tọa độ thiếu. Test HTTP Spring Boot với GraphHopper server giả lập xác nhận tạo có provider, notes không gọi thêm, thay điểm giữa đúng hai HTTP request, giữ ngày/chặng khác, tổng nhóm và owner 403/version 409. Các test concurrency hiện có xác nhận routing ngoài transaction, rename không bị chặn bởi mạng chậm và request cũ không ghi đè version mới.

Không gọi GraphHopper thật, không đọc/in key, không tiêu credits người dùng và chưa nghiệm thu APK native. MySQL 8.4 chưa được kiểm chứng trong lượt này.

Sau full suite, bổ sung kiểm tra đúng trường DTO `travelMinutes` và bước lưu SAVED/mở lại không gọi routing; chạy riêng `GraphHopperTripFlowTest` đạt 1 test, log `.tmp-gh05-flow-final.log`. Không cộng vào số full suite. MySQL test được dừng và datadir tạm dọn sau kiểm chứng; database đang dùng của người dùng không thay đổi.

<a id="graphhopper-gh-04"></a>

## GraphHopper GH-04 — cache và quota, 08/12/2026

`GraphHopperRouting` dùng cache LRU tối đa 512 chặng, TTL một giờ. Key gồm provider, endpoint, profile thực `car` và cặp tọa độ có hướng; bỏ zero thập phân dư nhưng không làm tròn vị trí. Ô tô/taxi dùng chung vì cùng profile provider; chiều ngược không dùng nhầm cache. Profile chưa hỗ trợ không được nhận cache car. Cache chỉ lưu kết quả hợp lệ, không có API key. Đọc cache không tiêu quota và vẫn hoạt động khi cooldown/hết quota; cache hết hạn trả fallback nếu chưa được phép gọi mới.

`RoutingQuota` kiểm tra đồng bộ trước mỗi request mới. Mặc định giới hạn 450 lần thử/ngày UTC, 30 lần thử trong cửa sổ trượt 60 giây và khoảng cách tối thiểu 1.000 ms giữa các lần. Mọi lần đã gửi, kể cả timeout/lỗi, đều tính vào quota cục bộ. Cache hit, request bị từ chối và profile không hỗ trợ không tiêu lượt. Cùng một chặng đang gọi chỉ có một request; request trùng không chờ mà dùng fallback, sau khi request đầu hoàn thành thì đọc cache.

Không xếp hàng, sleep hoặc tự retry trong request tạo/sửa chuyến. Khi chưa đến lượt, hết ngân sách hoặc provider lỗi, caller tiếp tục HAVERSINE/UNKNOWN theo hợp đồng cũ. Vì vậy một lịch có thể chứa cả tuyến thật và ước tính; không cam kết mọi chặng được lấy tuyến thật trong một lần tạo. Cơ chế này ưu tiên thời gian phản hồi và tránh tiêu quota khi nhiều người dùng LAN thao tác cùng lúc.

Header `X-RateLimit-Remaining` được trừ `X-RateLimit-Credits` của response hiện tại, rồi giữ mức nhỏ nhất đã biết để response đến muộn không làm tăng quota. `X-RateLimit-Reset` là số giây tới lúc reset; thiếu header này dùng đầu ngày UTC tiếp theo. Header sai bị bỏ qua, vẫn có giới hạn cục bộ. Quy tắc header theo [GraphHopper Routing API](https://docs.graphhopper.com/openapi/routing).

HTTP 429 áp dụng Retry-After dạng số giây hoặc HTTP-date; thiếu/sai dùng 60 giây, nếu hết credits thì chờ cả mốc reset đã biết. Timeout/lỗi mạng/5xx backoff 5, 10, 20, 40, tối đa 60 giây; response HTTP thành công đặt lại chuỗi lỗi. 401/403 tạm ngừng 60 giây. Thời gian kết nối/đọc mặc định 500/800 ms, có cấu hình; không đưa exception chứa key hoặc URL provider ra API/log của adapter.

Các thiết lập có mặc định, không bắt buộc sửa `.env` riêng:

```dotenv
APP_ROUTING_REQUESTS_PER_MINUTE=30
APP_GRAPHHOPPER_REQUESTS_PER_DAY=450
APP_GRAPHHOPPER_MIN_INTERVAL_MS=1000
APP_GRAPHHOPPER_CONNECT_TIMEOUT_MS=500
APP_GRAPHHOPPER_READ_TIMEOUT_MS=800
```

Quota ngày/phút bằng 0 tắt gọi mới. Cache/quota/cooldown nằm trong RAM và đặt lại khi backend khởi động lại; ngày tính theo UTC, không phải giờ Việt Nam. Thiết kế dành cho một backend LAN. Không bảo đảm ngân sách xuyên restart, nhiều backend hoặc chương trình khác dùng cùng key; quota tài khoản trên GraphHopper vẫn là nguồn quyết định. Chưa triển khai lưu bộ đếm bền vững hoặc quota phân tán, không thêm DB/migration/dependency trong task này.

Kiểm thử dùng clock điều khiển và HTTP giả lập: reset ngày, cửa sổ trượt, spacing, 100 request đồng thời chỉ nhận đúng quota; Retry-After số/ngày HTTP, cooldown mặc định, backoff và header tới muộn; cache chuẩn hóa tọa độ/đúng chiều/TTL, đọc cache khi hết quota, hết quota server/reset, request trùng và timeout sau headers khi body chưa trả. Không gọi dịch vụ thật hoặc tiêu credits của người dùng.

`mvn test` đạt **129 test, 0 failures, 0 errors, 0 skipped** trên MySQL 9.2 cô lập cổng 13316/schema `smarttravel_test` mới. Log `.tmp-gh04-backend.log`; không kiểm chứng MySQL 8.4 hoặc APK/API thật trong đợt này. Instance kiểm thử được dừng và datadir tạm được dọn sau khi chạy; giữ log, không thay database của người dùng.

<a id="graphhopper-gh-02-gh-03"></a>

## GraphHopper GH-02/GH-03 — 08/12/2026

Người dùng mở lại phần định tuyến bằng dịch vụ ngoài cho mô hình LAN, không cài Linux/Docker. Quyết định bỏ IMP-11 bên dưới giữ làm lịch sử.

GH-02 bổ sung `GraphHopperRouting`, nối qua facade routing hiện có. POST `/route` dùng profile `car`, hai điểm `[lon,lat]`, `points_encoded=false`, `elevation=false`, `instructions=false`. Khoảng cách chuyển thành mét nguyên, `time` từ mili giây sang giây nguyên; geometry lưu dưới dạng mảng `[lon,lat]` hiện có. Chỉ chấp nhận LineString có 2–10.000 tọa độ hợp lệ và metric số hữu hạn, không âm, trong giới hạn integer. Ô tô/taxi chia sẻ profile/cache; đi bộ, xe máy và unspecified dùng fallback. Không gọi Matrix GraphHopper hoặc chuyển sang OSRM khi provider được chọn là GraphHopper.

Cache một giờ/tối đa 512 chặng, giới hạn request/phút theo cấu hình hiện có và tạm dừng 60 giây khi gặp 401/403/429/5xx/lỗi kết nối. Đây là bảo vệ cơ bản của adapter, chưa đóng GH-04: quota ngày, Retry-After và điều phối đồng thời vẫn cần xử lý riêng. Key chỉ dùng trong request tới provider, không vào DTO/cache key hoặc log của adapter. Không ghi exception chứa URL/key.

### Cấu hình LAN

Backend tự đọc `.env` theo định dạng Java properties từ thư mục làm việc và thư mục cha. Chạy Maven từ `backend/` sẽ đọc `.env` ở gốc repository. File gốc được ưu tiên nếu cả hai tồn tại; biến môi trường của tiến trình có ưu tiên cao hơn file. Không dùng `export` hoặc dấu nháy bao quanh giá trị; không commit key thật. `.env.example` chỉ chứa biến mẫu.

```dotenv
APP_ROUTING_PROVIDER=graphhopper
APP_GRAPHHOPPER_API_KEY=<key-riêng-của-bạn>
APP_GRAPHHOPPER_ENDPOINT=https://graphhopper.com/api/1
APP_ROUTING_REQUESTS_PER_MINUTE=30
```

Khởi động lại backend sau khi đổi cấu hình. Provider mặc định vẫn là `osrm`, vì vậy chỉ thêm key chưa bật GraphHopper. Thiếu key trả fallback; sai provider bị từ chối lúc khởi động. Test profile ép OSRM và key rỗng để tránh gọi API thật. Không đọc/in/chỉnh `.env` riêng của người dùng trong đợt triển khai này.

### GH-03: giới hạn gọi từ planner

Tìm kiếm/chèn/swap/rebalance/thay điểm dùng Haversine; không gọi provider hoặc đọc cache routing toàn cục khi thử ứng viên. Sau khi chọn lịch, chỉ duyệt một lượt các chặng được chọn; mỗi cặp tọa độ có hướng được thử tối đa một lần trong một request lập lịch. Ngân sách khởi tạo request mạng 3 giây bắt đầu từ chặng đầu, sau đó chỉ đọc cache/fallback. Số lượt gọi mới không vượt số cặp chặng hợp lệ phân biệt của lịch trước kiểm tra lại, độc lập với số ứng viên.

Sau làm giàu, fit lại chính tập đã chọn theo giờ mở cửa, khung ăn/tham quan, thời lượng và buffer. Nếu không fit, lần lượt bỏ điểm tùy chọn có rank thấp nhất; chỉ bỏ điểm bắt buộc khi các điểm tùy chọn đã hết mà vẫn không fit. Tính lại used IDs, featured và tổng chi phí. Có giảm hoạt động thì trả PARTIAL kèm cảnh báo, điểm bắt buộc thiếu có lý do; lịch rỗng trả conflict. Không tìm ứng viên mới hoặc gọi provider lại trong bước sửa lịch này. Chặng nối mới sau khi bỏ điểm dùng ước tính có nhãn nếu chưa có trong tập đã làm giàu; không tuyên bố toàn bộ chặng đều là tuyến thật.

Hợp đồng mobile giữ PROVIDER/CACHE/HAVERSINE/UNKNOWN và `routePolyline` như trước; chưa sửa giao diện hoặc ghi công trong GH-02/GH-03. Cần hoàn thành GH-06 trước nghiệm thu UI với dịch vụ thật.

### Kiểm chứng

- `mvn test`: 115 test, 0 failures/errors/skipped trên MySQL 9.2 cô lập cổng 13316, database mới `smarttravel_test`; log `.tmp-gh02-gh03-backend.log`. Không sửa migration/schema trong GH-02/GH-03 và không truy cập DB vận hành.
- Sau đó bổ sung ca giữ điểm bắt buộc khi tuyến dài làm ngày không fit; chạy lại `RecommendationPlannerTest`: 27 test đạt, log `.tmp-gh03-planner-final.log`. Không cộng hai số thành kết quả full suite mới.
- HTTP giả lập GraphHopper kiểm tra POST/profile/tọa độ, đổi mét/mili giây, cache car/taxi, key thiếu, phương tiện chưa hỗ trợ, quota phút, HTTP 429, geometry/metric sai và facade không gọi Matrix OSRM. Planner kiểm tra 80 ứng viên chỉ gọi các chặng của lịch đã chọn, không gọi khi thử placement, bỏ hoạt động khi tuyến dài và tính lại chi phí/PARTIAL.
- Chưa dùng API key thật, chưa chứng minh tài khoản được cấp quyền/profile hoặc độ trễ Internet thực; chưa kiểm thử APK native. GH-04/GH-06/GH-08 vẫn mở.

<a id="imp-11-routing"></a>

## IMP-11 đã bỏ qua theo người dùng

Ngày 01/12/2026, người dùng yêu cầu bỏ task định tuyến đường và hoàn tác phần cải tiến IMP-11. Đã gỡ API capabilities, thông báo cấu hình routing trong wizard, các cấu hình bổ sung, script probe và kiểm thử riêng của IMP-11; adapter trở về trạng thái trước task này.

Phần MAP cũ, ước tính di chuyển và bản đồ được giữ nguyên. Chưa cài OSRM, chưa nạp dữ liệu đường và chưa nghiệm thu provider thật. Tại quyết định 01/12, IMP-10 còn tạm hoãn; sau đó đã mở lại bằng Gmail SMTP (xem báo cáo tài khoản). IMP-12 Google định kỳ tiếp tục ngoài phạm vi.

Kiểm tra sau hoàn tác: `mvn test` đạt 89 test trên database MySQL 9.2 riêng; `flutter analyze` không có lỗi, toàn bộ 52 mobile test đạt. Log local: `backend/target/imp11-rollback-tests.log`, `mobile/rollback-analyze.log`, `mobile/rollback-tests.log`. Chưa build/cài APK mới hoặc nghiệm thu Android native.

## Bằng chứng các mốc trước

Đã có adapter lấy khoảng cách, thời gian và hình học tuyến; thiếu dịch vụ hoặc dữ liệu thì phân biệt rõ ước tính với chưa biết. Chưa nghiệm thu endpoint định tuyến thật tại Đà Nẵng.

| Thông tin | Nội dung |
| --- | --- |
| Phạm vi | Backend và mobile |
| Công việc liên quan | Mốc 7: MAP-01–03 |
| Tính chất báo cáo | Biên tập lại ngày 16/11/2026 từ các kết quả đã ghi nhận; không chạy kiểm thử mới |

## Chọn dịch vụ định tuyến

Adapter hỗ trợ OSRM Directions (`/route`) và Matrix (`/table`). Luồng tạo và sửa lịch dùng Directions để lấy đồng thời khoảng cách, thời gian và hình học. Matrix nhận tối đa 25 điểm và giữ ô `null` khi không có tuyến. Kiểm tra bản triển khai OSRM hỗ trợ Table với annotation distance. [OSRM HTTP API](https://project-osrm.org/docs/v5.24.0/api/)

OSRM tự vận hành là phương án triển khai. Chỉ cấu hình endpoint sau khi duyệt hạ tầng, chi phí vận hành, điều kiện lưu kết quả và ghi công dữ liệu bản đồ. Các URL mặc định để trống. Dịch vụ demo công cộng có điều kiện sử dụng riêng. [Chính sách demo OSRM](https://github.com/Project-OSRM/osrm-backend/wiki/Api-usage-policy)

| Biến môi trường | Giá trị |
| --- | --- |
| `APP_ROUTING_CAR_URL` | Base URL chạy dữ liệu ô tô cho `car` và `taxi` |
| `APP_ROUTING_FOOT_URL` | Base URL chạy dữ liệu đi bộ cho `walking` |
| `APP_ROUTING_MOTORBIKE_URL` | Base URL chạy dữ liệu/profile xe máy phù hợp cho `motorbike` |
| `APP_ROUTING_TOKEN` | Bearer token nếu reverse proxy của các endpoint yêu cầu |
| `APP_ROUTING_REQUESTS_PER_MINUTE` | Hạn mức trên mỗi instance backend, mặc định 30. Giá trị 0 chặn gọi mới |

Mỗi endpoint phải nạp dữ liệu xử lý đúng theo phương tiện. `unspecified` dùng ước tính khi đủ tọa độ. Timeout mặc định kết nối/đọc là 500/800 ms; cache mặc định một giờ, tối đa 512 Directions và 64 Matrix. Khi tính một chuyến, backend dừng khởi tạo request mới sau 3 giây và vẫn đọc cache. IMP-11 bổ sung cấu hình thời hạn và backoff riêng endpoint/Retry-After như trên. [OSRM profiles](https://github.com/Project-OSRM/osrm-backend/blob/master/docs/profiles.md)

## Chặng và bản đồ

- Chặng đầu dùng origin của ngày nếu có đủ tọa độ, nếu thiếu thì dùng origin của chuyến. Chặng sau bắt đầu tại hoạt động liền trước. Tọa độ thiếu làm chặng thành `UNKNOWN` và giữ khoảng cách, thời gian, hình học là `null`. Chưa tính chặng quay về origin.
- `PROVIDER` lưu mét, giây và chuỗi JSON các cặp `[kinh độ, vĩ độ]` của LineString. `CACHE` dùng lại cùng số liệu và hình học. `HAVERSINE` lưu khoảng cách và thời gian ước tính. Bản đồ chỉ vẽ hình học hợp lệ từ `PROVIDER` hoặc `CACHE`. Dùng các cột schema hiện có.
- Marker và timeline dùng cùng ngày và thứ tự. Khi có tọa độ, Google Maps mở đúng điểm đến và dùng chế độ theo phương tiện. Link chia sẻ ẩn chặng từ origin để giữ riêng tư. [Google Maps URLs](https://developers.google.com/maps/documentation/urls/get-started)
- Mobile giữ chuyến SAVED đã tải trong bộ nhớ phiên hiện tại. Khi mất mạng hoặc backend lỗi 5xx, dữ liệu đã tải vẫn mở được và có nhãn bản tải gần nhất. Đổi phiên loại bỏ cache. Lỗi phân quyền từ chối dữ liệu cache. Khởi động lại app vẫn cần mạng để khôi phục phiên. Nền bản đồ trực tuyến có thể trống khi offline, trong khi marker và tuyến đã tải vẫn hiển thị.


## Bằng chứng đã ghi nhận

Đợt MAP đạt 53 test backend trên MySQL 9.2 cô lập; fixture HTTP kiểm tra Directions/Matrix, cache/quota, 429/5xx và hình học lỗi. Flutter đạt 29 test và analyze sạch. Đây là số của lần triển khai MAP, không phải tổng mới nhất của hệ thống.

## Giới hạn

Cần endpoint được duyệt về hạ tầng, chi phí và điều kiện sử dụng trước nghiệm thu tuyến thật. Mở điều hướng ngoài cần kiểm tra trên thiết bị. Cache chuyến đang có chỉ sống trong phiên; khởi động lại vẫn cần mạng để kiểm tra phiên. Chưa tính chặng quay về origin.

Quay lại [mục lục báo cáo](../README.md).
