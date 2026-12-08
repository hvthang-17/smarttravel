# Hướng dẫn chạy và kiểm thử

[Cổng tài liệu](../README.md) · [Trạng thái hiện tại](../planning/requirements-status.md)

## Kiểm tra email và Việt/Anh — 08/12/2026

Sau chuẩn hóa cấu trúc, build từ checkout đầy đủ gồm `mobile/`, `admin/` và `shared/`. Mobile dùng dependency path `smarttravel_shared`; chạy `flutter pub get` sau khi cập nhật. Asset runtime là `packages/smarttravel_shared/translations/en.json`, nguồn duy nhất tại `shared/translations/en.json`. Kiểm tra `flutter build bundle --debug --no-pub --dart-define=API_BASE_URL=http://127.0.0.1:8080/api/v1` và file `build/flutter_assets/packages/smarttravel_shared/translations/en.json`; đây không phải APK cài trên thiết bị.

Bộ hồi quy cấu trúc: mobile analyze sạch/88 test, admin build/42 test. Admin render test kiểm tra markup qua Vite SSR, không xác nhận CSS hoặc tương tác thực. Khi ổ C thiếu chỗ tạm, tạo thư mục `mobile/build/structure-tmp` trên D và chỉ đặt TEMP/TMP cho terminal kiểm thử; lượt đạt dùng `flutter test --no-pub --concurrency=2`. Không xóa dữ liệu cá nhân để chạy test.

- Gmail SMTP: cấu hình riêng theo [tài khoản](../reports/features/accounts.md#gmail-smtp), restart backend, dùng Quên mật khẩu với tài khoản đã đăng ký. 202 chỉ xác nhận nhận yêu cầu; kiểm tra Inbox/Spam rồi thử mã một lần, mật khẩu mới/cũ và phiên cũ. Không in App Password hoặc mã vào log. Probe SMTP đã đạt và người dùng đã xác nhận đổi mật khẩu; không tự gửi lại email khi chỉ đồng bộ tài liệu.
- Mobile: build/cài APK mới để nhận thay đổi ngôn ngữ; kiểm tra bộ chọn trên đăng nhập/đăng ký/hồ sơ khách, đổi Việt/Anh giữ input, mở lại/đăng xuất giữ lựa chọn và login ưu tiên hồ sơ. Bản dịch địa điểm thiếu giữ nguyên nội dung gốc. Sau sửa chạy `flutter analyze` và `flutter test`.
- Admin: chọn ngôn ngữ ở màn xác thực/thanh trên, reload/đăng xuất, kiểm tra form, lỗi mạng, ngày/số và nameEn. Chạy `npm run build` và `node --experimental-vm-modules --test tests/language.test.mjs tests/security.test.mjs` bằng Node hỗ trợ `stripTypeScriptTypes`.
- Bằng chứng tại đợt SMTP/ngôn ngữ: backend 155 test, mobile 87 test và analyze sạch, admin build cùng 16 test ngôn ngữ/bảo mật. Kết quả mới nhất của từng tầng nằm tại [trạng thái yêu cầu](../planning/requirements-status.md). Đây là các lượt riêng, không phải một lượt E2E mới; log lần lượt `.tmp-smtp-backend-verified.log`, `.tmp-language-tests.log`, `.tmp-language-analyze.log`, `.tmp-language-admin-build.log`, `.tmp-language-admin-tests.log` ở gốc repository. Log tạm không bảo đảm có trong checkout khác.

Các lệnh chạy trong PowerShell từ thư mục được ghi. Chỉ dùng database test riêng khi kiểm thử; không tắt Flyway hoặc `ddl-auto=validate`. [Trạng thái](../planning/requirements-status.md) ghi mức nghiệm thu, còn [báo cáo giai đoạn 0](../reports/history/initial-baseline.md) giữ cấu hình và kết quả lịch sử.

## Kết nối mobile và nâng cấp catalog

### Mobile: API LAN, USB và APK

`API_BASE_URL` là cấu hình lúc build, không đổi địa chỉ của APK đã cài bằng cách sửa mã hay restart backend. Debug không cấu hình dùng `http://127.0.0.1:8080/api/v1` cho USB reverse; release thiếu cấu hình sẽ hiện màn lỗi thay vì gọi IP LAN cũ. URL phải là HTTP(S) với đường dẫn `/api/v1`, không có userinfo/query/fragment. Không có trường nhập host tùy ý khi đang giữ phiên đăng nhập.

Wi-Fi: máy tính và điện thoại phải cùng mạng có thể truy cập nhau. Lấy IPv4 Wi-Fi bằng `ipconfig`, mở `/api/v1/health` và `/api/v1/destinations/discover` trên trình duyệt điện thoại; sau đó build bằng IP hiện tại, không dùng IP mẫu dưới đây nếu máy có IP khác:

```powershell
cd D:\Project\smarttravel\mobile
flutter build apk --release --dart-define=API_BASE_URL=http://192.168.1.13:8080/api/v1
```

Cài APK vừa build ở `build/app/outputs/flutter-apk/app-release.apk`. Trong Hồ sơ → Kết nối máy chủ có địa chỉ chỉ đọc của bản đang chạy. Trình duyệt tải được API chưa chứng minh app deserialize/login đúng; khi lỗi cần ghi phiên bản APK, màn lỗi, path/status và log đã lọc token. Sự cố IMP-01 đã được người dùng xác nhận do chưa cùng Wi-Fi, không cần sửa mã.

USB: `adb reverse tcp:8080 tcp:8080`, rồi `flutter run --dart-define=API_BASE_URL=http://127.0.0.1:8080/api/v1`. Khi mất reverse, localhost trên điện thoại không trỏ tới máy tính. HTTP LAN dành cho môi trường thử; cấu hình release triển khai thực cần HTTPS theo IMP-23/24.

Nếu ổ C: hết dung lượng, có thể đặt `$env:GRADLE_USER_HOME = 'D:\GradleCache'` trong terminal trước khi build, với điều kiện ổ D: đủ trống; cache mới cần tải dependency lại. Lệnh chỉ áp dụng terminal hiện tại. Không xóa cache/dữ liệu người dùng tự động. Chỉ cài APK sau khi build báo thành công.

### Catalog và migration IMP-03–06

- Baseline đã gộp gồm V1–V8, nay thêm V9 mới cho index discovery: V1 chứa version catalog; V3/V5/V6 chứa ba lý do tiêu biểu; V5 có giờ cả tuần 06:00–17:30 cho bốn điểm CULTURE theo người dùng. V9–V11 của chuỗi lịch sử đã được gộp theo yêu cầu dựng lại database từ đầu. V9__index_discovery_names.sql mới ngày 08/12/2026 là migration riêng sau baseline V1–V8 hiện hành, không phải file V9 lịch sử. Database đã áp dụng chuỗi cũ không thể nâng cấp trực tiếp bằng baseline này; không repair checksum để bỏ qua khác biệt schema. Kiểm thử baseline trên database test trống, tách khỏi database đang dùng.
- Admin và backend cần dùng cùng hợp đồng version. PUT nội dung phải gửi version; PATCH trạng thái chỉ gửi status đích, không còn PATCH không body để đảo trạng thái danh mục.
- Rà dữ liệu bằng [catalog-readiness.sql](../../backend/scripts/catalog-readiness.sql), chỉ đọc trên database đã chọn. Kết quả thiếu dữ liệu là danh sách cần biên tập, không tự điền NULL thành 0 hoặc mở cả ngày.

## Công cụ và cấu hình

| Thành phần | Căn cứ và lưu ý |
| --- | --- |
| Java/Maven | Java 21; kiểm tra `java -version`, `mvn -version` trước khi chạy |
| Node/npm | Node 24.19.0 được dùng trong lần kiểm tra admin gần nhất. Bộ test security dùng API Node `stripTypeScriptTypes`; Node 20 trong CI hiện chưa được chứng minh chạy được bộ test này |
| Flutter/Dart | Dùng SDK phù hợp [pubspec.yaml](../../mobile/pubspec.yaml); lần kiểm tra trước ghi Flutter 3.47.1/Dart 3.13.1. Kiểm tra lại bằng `flutter --version` |
| MySQL | [Compose](../../docker-compose.yml) cấu hình 8.4. Các báo cáo backend gần nhất chạy MySQL 9.2 cô lập; chưa thay bằng chứng 8.4 |
| Thiết bị | `flutter devices` và `adb devices` xác định thiết bị hiện có; chưa có thiết bị/AVD ở lần kiểm tra UX ngày 16/11/2026 |

Backend hiện import `.env` theo Java properties từ thư mục làm việc và thư mục cha; chạy Maven từ `backend/` sẽ đọc file gốc repository. Biến môi trường tiến trình ưu tiên hơn file. Flutter/Vite vẫn cần cấu hình riêng. Khi test phải cấp datasource guarded riêng và tắt key/endpoint thật để không kế thừa cấu hình cá nhân. Xem [application.yml](../../backend/src/main/resources/application.yml) và [.env.example](../../.env.example). Không chép mật khẩu hoặc token thật vào Git/log.

- Backend: `SPRING_DATASOURCE_URL`, `SPRING_DATASOURCE_USERNAME`, `SPRING_DATASOURCE_PASSWORD`; `JWT_SECRET` riêng tối thiểu 32 byte UTF-8 để giữ phiên qua restart. Nếu để trống, mã hiện tại dùng khóa JWT ngẫu nhiên mỗi lần khởi động.
- Admin: `VITE_API_BASE_URL`, mặc định `http://localhost:8080/api/v1`; backend CORS phải cho phép origin dev server thực tế.
- Mobile: `--dart-define=API_BASE_URL=...`. Thiết bị Android không truy cập máy tính qua localhost nếu chưa cấu hình kết nối/reverse.
- Các biến route/email/share xem [MAP](../reports/features/routing-and-maps.md), [USER/AUTH](../reports/features/accounts.md) và [TRIPS/SHARE](../reports/features/itinerary-management.md#lưu-trữ-sao-chép-và-chia-sẻ). Chưa có endpoint thật không được coi fixture là nghiệm thu tích hợp.

## Đo discovery

Phép đo SQL/JDBC trên 20.000 địa điểm giả và cách chạy script được ghi tại [báo cáo discovery](../reports/engineering/discovery-search-performance.md). V9 thêm index tên Việt/Anh và generated flag; chỉ dùng MySQL test cô lập cổng 13316/schema benchmark riêng để đo, không dùng datasource vận hành. Deep OFFSET vẫn là giới hạn; median SQL không phải HTTP p95 hoặc throughput.

## Backend: profile release

Cấp các biến sau vào tiến trình chạy backend bằng cấu hình môi trường hoặc kho bí mật của hệ thống triển khai.

| Biến | Giá trị |
| --- | --- |
| `SPRING_PROFILES_ACTIVE` | `release` |
| `SPRING_DATASOURCE_URL` | JDBC URL của database MySQL đích |
| `SPRING_DATASOURCE_USERNAME` | Tài khoản database dành cho ứng dụng |
| `SPRING_DATASOURCE_PASSWORD` | Mật khẩu của tài khoản database |
| `JWT_SECRET` | Chuỗi ngẫu nhiên riêng, tối thiểu 32 byte UTF-8. Các instance và các lần khởi động của cùng môi trường cần dùng cùng giá trị. |

Khởi động bằng `mvn spring-boot:run` trong thư mục backend sau khi đã đặt biến. Profile `release` dừng khởi động nếu cấu hình thiếu và không chạy cùng profile `test`. Lệnh Maven chạy trực tiếp đọc biến môi trường của tiến trình. Lần đầu chuyển từ khóa JWT sinh tạm sang khóa cố định, người dùng đăng nhập lại một lần. Cấu hình chạy local vẫn theo hướng dẫn ở README.

## Backend: database test riêng

Dùng instance/port riêng hoặc tài khoản chỉ có quyền trên `smarttravel_test`. Nếu cần tạo database/user local bằng script hiện có, chạy từ gốc repo với MySQL client đã cấu hình PATH:

```powershell
mysql -u root -p --execute="source backend/src/test/resources/create-test-database.sql"
```

Đây là bước chuẩn bị có quyền quản trị, không phải tài khoản chạy bộ test. Script không xóa bảng; user đã tồn tại không được tự đổi mật khẩu. Xem [SQL chuẩn bị test](../../backend/src/test/resources/create-test-database.sql) trước khi chạy.

Trong terminal kiểm thử riêng, tại `backend/`, nhập tài khoản test qua prompt:

```powershell
$testCredential = Get-Credential -UserName 'smarttravel_test'
$env:SMARTTRAVEL_TEST_DB_USERNAME = $testCredential.UserName
$env:SMARTTRAVEL_TEST_DB_PASSWORD = $testCredential.GetNetworkCredential().Password
$env:SPRING_DATASOURCE_URL = 'jdbc:mysql://localhost:3306/smarttravel_test?useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC'
$env:SPRING_DATASOURCE_USERNAME = $env:SMARTTRAVEL_TEST_DB_USERNAME
$env:SPRING_DATASOURCE_PASSWORD = $env:SMARTTRAVEL_TEST_DB_PASSWORD
mvn test
```

Đổi port cho đúng instance test của bạn. [application-test.yml](../../backend/src/test/resources/application-test.yml) nằm trong test resources, không nằm trong main resources. TestDatabaseGuard và TestDatabaseSafetyConfig từ chối URL có tên database khác `smarttravel_test`. Không dùng root hoặc database phát triển để chạy test. Một số test tích hợp ghi dữ liệu; dùng DB được phép ghi/xóa dữ liệu thử.

JUnit ghi báo cáo ở `backend/target/surefire-reports/`. Nếu thiếu RAM, chạy tuần tự và cân nhắc `mvn test '-DargLine=-Xmx256m'`; ghi rõ điều kiện máy, không nhận lỗi hạ tầng là kết quả nghiệp vụ.

## Admin

Tại `admin/`:

```powershell
node --version
npm --version
npm ci
npm run build
npm run test:destinations
npm run test:security
node --experimental-vm-modules --test tests/*.test.mjs
```

Không có script `npm test` hiện hành. Lệnh wildcard chạy toàn bộ file test, gồm fixture hợp đồng ngoài các script chuyên biệt. Có thể bỏ `npm ci` nếu node_modules đang khớp lockfile. Không tự nâng dependency để chạy kiểm thử tài liệu.

## Mobile

### Kiểm tra bản nhập wizard và request chưa rõ kết quả

Gói B IMP-07–09 dùng storage có sẵn, tách theo user ID và API URL. Đăng xuất/xóa tài khoản dọn bản nhập; khôi phục phiên hợp lệ sau restart giữ quyền khôi phục đúng chủ. Không copy dữ liệu guest/pref_* sang tài khoản mới.

Ca tự động trọng tâm:

```powershell
cd D:\Project\smarttravel\mobile
flutter test --concurrency=1 test/wizard_draft_store_test.dart test/wizard_recovery_test.dart test/trip_planning_test.dart test/session_expiry_test.dart
```

Nếu file tạm ổ C: thiếu chỗ, có thể tạo thư mục `build/wizard-test-temp` và đặt TEMP/TMP cho terminal kiểm tra vào đường dẫn tuyệt đối trên ổ còn dung lượng; không cần xóa cache cá nhân. Giảm concurrency giúp giảm RAM. SDK/cache bị khóa cần dừng đúng tiến trình kiểm tra của mình trước khi dùng lệnh precache chính thức, không tắt tiến trình IDE/backend của người dùng.

Ca Android thật còn phải nghiệm thu: nhập dở từng bước → xuống nền/back/force-stop → mở app và khôi phục phiên → Khôi phục/Bỏ bản nhập; ngắt phản hồi sau POST commit rồi kiểm tra kết quả bằng key cũ; pending cũ đã bị dọn; A generate rồi logout/B login trước response. Lỗi storage không được gửi generate; dữ liệu chưa biết kết quả không tự POST lại. GET `/itineraries/generation/{key}` phải có JWT, chỉ trả kết quả của chủ sở hữu, không công khai bằng key.

Chỉ đóng native khi có APK/backend/schema và thiết bị cụ thể, expected/actual và dữ liệu server. Widget/container restart và SecureStorage mock là kiểm tra logic, không phải bằng chứng force-stop OS hoặc Android Keystore.

Tại `mobile/`:

```powershell
flutter --version
flutter devices
flutter pub get
flutter analyze
flutter test
```

Nếu dependency đã được resolve có thể dùng `--no-pub`; máy thiếu tài nguyên có thể chạy `flutter test --no-pub --concurrency=1`. Không dùng widget test thay nghiệm thu Android native. iOS/Flutter web chỉ được công bố hỗ trợ khi có bằng chứng riêng.

## Kiểm tra UI với dữ liệu riêng

Tại `backend/`, dùng lại biến tài khoản test ở trên, chọn cổng không xung đột và cấp CORS cho các UI thử:

```powershell
$env:CORS_ALLOWED_ORIGINS = 'http://127.0.0.1:18081,http://localhost:18081,http://127.0.0.1:18082,http://localhost:18082'
mvn spring-boot:run '-Dspring-boot.run.profiles=test' '-Dspring-boot.run.arguments=--server.port=18080'
```

Vì profile cấu hình datasource nằm trong test resources, khi chạy server thủ công phải cấp đầy đủ biến datasource như ví dụ trên. SafetyConfig trong main code vẫn kiểm tra tên DB khi profile test được bật. Kiểm tra URL/port/database trong log trước thao tác UI. Không triển khai profile test lên public.

Tại `admin/`, trong terminal khác:

```powershell
$env:VITE_API_BASE_URL = 'http://localhost:18080/api/v1'
npm run dev -- --host 127.0.0.1 --port 18082
```

Với Android đã kết nối USB, chạy từ `mobile/` và đảm bảo `adb` có trong PATH:

```powershell
adb devices
adb reverse tcp:18080 tcp:18080
flutter run --dart-define=API_BASE_URL=http://127.0.0.1:18080/api/v1
```

Nếu chỉ kiểm tra Flutter web, có thể dùng `flutter run -d web-server --web-hostname=127.0.0.1 --web-port=18081 --dart-define=API_BASE_URL=http://localhost:18080/api/v1`; kết quả này không phải nghiệm thu native hay bằng chứng công bố hỗ trợ web.

Ghi từng bước đăng ký, hồ sơ, tìm/lưu điểm, tạo/sửa/lưu/mở lại chuyến, share/thu hồi, copy/xóa, review/kiểm duyệt/audit theo [QA-02](../planning/completion-plan.md). Kiểm tra hai tài khoản không lẫn cache, mạng lỗi không mất bản sửa, chữ lớn và bàn phím thật. Tách rõ API fixture, DB test thật và thiết bị thật trong báo cáo.

Kết thúc bằng Ctrl+C và đóng terminal cấu hình test; nếu dùng reverse, chạy `adb reverse --remove tcp:18080`. Không xóa dữ liệu hoặc dừng dịch vụ của người dùng ngoài phạm vi kiểm tra.

## GH-07: kiểm thử routing không dùng API thật

Chạy từ `backend/` để kiểm tra adapter/quota/planner/chặng thay đổi mà không cần MySQL:

```powershell
mvn '-Dtest=GraphHopperRoutingTest,RoutingQuotaTest,OsrmRoutingTest,RecommendationPlannerTest,ActivityRoutesTest' test
```

HTTP provider trong test dùng `127.0.0.1` với cổng tạm, key giả; quota/TTL dùng Clock điều khiển. Các lỗi 401/403/429/5xx, mất kết nối, body timeout và dữ liệu quá lớn được tạo ở server giả lập. Không gửi request tới GraphHopper công cộng. LRU được kiểm tra bằng 513 chặng HTTP nội bộ; không suy đó là tiêu credits tài khoản.

Full `mvn test` còn cần MySQL test riêng và profile guard hiện có. Trong tiến trình chạy test, đặt `SPRING_DATASOURCE_URL/USERNAME/PASSWORD` trỏ tới `smarttravel_test` cô lập; đồng thời đặt provider `osrm`, key GraphHopper rỗng và URL OSRM car/foot/motorbike rỗng. `application-test.yml` đã có mặc định này. `GraphHopperTripFlowTest` chủ động override bằng endpoint loopback/key giả qua DynamicPropertySource để kiểm tra HTTP tạo/sửa/lưu/mở lại. Không dùng DB phát triển, không repair hoặc xóa schema của người dùng để chạy test.

Chạy từ `mobile/`:

```powershell
flutter analyze
flutter test
```

Mobile test dùng JSON/model fixture, Dio adapter/interceptor và tile nội bộ; không cần key GraphHopper hay tile Esri thật. Các ca routing kiểm tra source, km/phút, geometry lỗi/quá giới hạn, cache offline, marker và ghi công. Điều này không thay nghiệm thu API thật/APK ở GH-08. Không cộng kết quả targeted tests vào số full suite.
