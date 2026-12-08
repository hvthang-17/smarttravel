# SmartTravel

Ứng dụng khám phá địa điểm và lập lịch trình du lịch cá nhân hóa tại Đà Nẵng. Du khách nhập ngày đi, số người, ngân sách và sở thích; hệ thống chọn điểm đến, sắp xếp hoạt động, dự toán chi phí và hiển thị tuyến di chuyển.

Repository gồm REST API Spring Boot, ứng dụng Flutter cho du khách và trang quản trị React. Bộ gợi ý sử dụng chấm điểm theo nội dung, chèn tham lam và tìm kiếm cục bộ; không gọi LLM để quyết định lịch trình.

## Mục lục

- [Video demo mobile](#video-demo-mobile)
- [Chức năng và phạm vi](#chức-năng-và-phạm-vi)
- [Công nghệ và kiến trúc](#công-nghệ-và-kiến-trúc)
- [Cấu trúc repository](#cấu-trúc-repository)
- [Yêu cầu môi trường](#yêu-cầu-môi-trường)
- [Cấu hình và khởi chạy](#cấu-hình-và-khởi-chạy)
- [Dịch vụ bên ngoài](#dịch-vụ-bên-ngoài)
- [Kiểm thử và build](#kiểm-thử-và-build)
- [Trạng thái và giới hạn](#trạng-thái-và-giới-hạn)
- [Tài liệu và đóng góp](#tài-liệu-và-đóng-góp)

## Video demo mobile

[Xem video demo ứng dụng SmartTravel Mobile trên YouTube](https://youtu.be/YzXtZt6p8XM).

## Chức năng và phạm vi

| Đối tượng | Chức năng |
| --- | --- |
| Du khách | Đăng ký/đăng nhập, đặt lại mật khẩu qua email, hồ sơ và lựa chọn Việt/Anh |
| Khám phá | Tìm/lọc địa điểm, xem ảnh/giá/giờ mở cửa, lưu yêu thích, viết và báo cáo đánh giá |
| Lập lịch trình | Chuyến 1–7 ngày, nhóm 1–10 người; ngân sách, sở thích, điểm bắt buộc/loại trừ, phương tiện và điểm xuất phát |
| Quản lý chuyến | Bản nhập wizard, lịch theo ngày, bản đồ, chỉnh sửa hoạt động, lưu/sao chép/xóa và chia sẻ liên kết chỉ đọc có thể thu hồi |
| Quản trị viên | Dashboard, danh mục/địa điểm/ảnh/bản dịch, tài khoản/quyền/khóa, tra cứu chuyến, kiểm duyệt đánh giá và nhật ký thao tác |

Catalog gồm sáu nhóm: biển, ăn uống, văn hóa, check-in, cà phê và vui chơi buổi tối. Dự toán nhóm chỉ tính hoạt động theo giá mỗi người/lần ghé; chưa gồm lưu trú và di chuyển. Giá chưa biết khác miễn phí; đánh giá Google và SmartTravel được hiển thị riêng.

Kết quả lập lịch có thể là một phần nếu đầu vào không khả thi. Tuyến từ provider/cache, tuyến ước tính và chặng chưa có dữ liệu được phân biệt trên giao diện. Thông tin thời tiết có trạng thái cache/độ mới và dữ liệu dự phòng.

## Công nghệ và kiến trúc

| Thành phần | Công nghệ |
| --- | --- |
| Backend | Java 21, Spring Boot 3.5.5, Spring Security/JWT, Spring Data JPA, Flyway |
| Mobile | Flutter/Dart, Material 3, Riverpod, GoRouter, Dio, flutter_map |
| Admin | React 19, TypeScript, Vite |
| Database | MySQL; chạy native trên Windows hoặc Compose tùy chọn |
| Tích hợp | GraphHopper/OSRM, Esri, Open-Meteo, Gmail SMTP/Resend |
| Ngôn ngữ | Việt/Anh; dictionary dùng chung trong `shared/` |

```mermaid
flowchart LR
    M[Flutter mobile] -->|REST /api/v1| B[Spring Boot API]
    A[React admin] -->|REST /api/v1| B
    B --> D[(MySQL)]
    B --> R[Routing]
    B --> W[Weather]
    B --> E[Email]
```

Backend chia theo feature với các lớp `api`, `dto`, `service`, `repository`, `domain`. Mobile dùng cấu trúc feature-first; admin tách view, hook điều phối và HTTP API. Phân quyền, kiểm tra dữ liệu và tính toán lịch trình thực hiện phía server.

## Cấu trúc repository

```text
smarttravel/
├── backend/       Spring Boot API, Flyway và kiểm thử backend
├── mobile/        Ứng dụng Flutter dành cho du khách
├── admin/         Trang quản trị React/TypeScript
├── shared/        Package smarttravel_shared và tài nguyên dịch
├── docs/          Kiến trúc, hướng dẫn, trạng thái và báo cáo
├── tasks/         PRD, user stories và tài liệu thiết kế
├── .github/       Workflow CI
├── .env.example   Mẫu cấu hình backend/database
└── README.md      Giới thiệu và hướng dẫn bắt đầu
```

Giữ nguyên layout repository khi build client: mobile phụ thuộc package `../shared`, admin nhập trực tiếp dictionary từ thư mục này.

## Yêu cầu môi trường

- JDK 21 và Maven.
- Node.js/npm; bộ test admin gần nhất được chạy với Node 24.12.0.
- Flutter SDK có Dart `>=3.5.0 <4.0.0`, Android SDK và thiết bị/emulator nếu chạy mobile.
- MySQL và tài khoản có quyền tạo bảng/index cho database dự án.

Không bắt buộc Docker hoặc Linux. MySQL 8.4 được khai báo cho Compose/CI; các lượt kiểm thử backend gần nhất dùng MySQL 9.2 cô lập. Xem [runbook](docs/development/testing-runbook.md) để chuẩn bị database test và môi trường kiểm thử.

## Cấu hình và khởi chạy

Các ví dụ dưới đây dùng PowerShell, bắt đầu từ thư mục gốc repository. Mỗi tiến trình backend/admin/mobile chạy trong terminal riêng.

### 1. Chuẩn bị cấu hình và database

Chỉ tạo `.env` nếu chưa có:

```powershell
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
```

Khởi động MySQL native, tạo database `smarttravel` và tài khoản truy cập. Sửa các giá trị trong `.env` cho khớp môi trường:

| Biến | Mục đích |
| --- | --- |
| `SPRING_DATASOURCE_URL` | JDBC URL, ví dụ `jdbc:mysql://localhost:3306/smarttravel?useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC` cho máy local |
| `SPRING_DATASOURCE_USERNAME`, `SPRING_DATASOURCE_PASSWORD` | Tài khoản MySQL đã tạo |
| `JWT_SECRET` | Khóa riêng tối thiểu 32 byte UTF-8; để trống sẽ sinh khóa mỗi lần khởi động và làm phiên cũ mất hiệu lực |
| `CORS_ALLOWED_ORIGINS` | Origin được phép của admin, mặc định localhost/127.0.0.1 cổng 5173 |
| `BOOTSTRAP_ADMIN_ENABLED`, `BOOTSTRAP_ADMIN_EMAIL`, `BOOTSTRAP_ADMIN_PASSWORD` | Khởi tạo tài khoản quản trị khi bật bootstrap |

Backend đọc `.env` tại gốc repository khi chạy từ gốc hoặc từ `backend/`; biến môi trường của tiến trình có ưu tiên cao hơn file. File được đọc theo Java properties, dùng `KEY=value`, không viết `export` hoặc bọc giá trị bằng dấu nháy của shell. Không commit `.env`, mật khẩu hoặc API key.

Để tạo admin lần đầu, cấu hình nhóm `BOOTSTRAP_ADMIN_*`, bật `BOOTSTRAP_ADMIN_ENABLED=true`, chạy backend rồi tắt lại sau khi khởi tạo thành công. Đăng ký thông thường chỉ tạo tài khoản du khách. Chi tiết chính sách mật khẩu xem [tài khoản và phân quyền](docs/reports/features/accounts.md).

Flyway tự chạy khi backend khởi động; Hibernate dùng `ddl-auto=validate`. Chuỗi hiện hành là **V1–V9**, gồm baseline/seed V1–V8 và V9 index discovery. Database dùng chuỗi migration cũ cần đối chiếu riêng trước khi chuyển đổi; không dùng `repair` để bỏ qua checksum khác biệt. Xem [schema](docs/architecture/database-schema.md) và [hướng dẫn baseline](docs/reports/engineering/database-baseline.md).

### 2. Chạy backend

```powershell
cd backend
mvn spring-boot:run
```

API mặc định ở `http://localhost:8080/api/v1`. Kiểm tra sức khỏe từ terminal khác:

```powershell
Invoke-RestMethod http://localhost:8080/api/v1/health
```

Có thể đổi cổng bằng biến `PORT`. Khởi động lại backend sau khi đổi `.env`.

### 3. Chạy admin

```powershell
cd admin
npm ci
npm run dev
```

Mở URL Vite hiển thị, mặc định `http://localhost:5173`. Admin mặc định gọi `http://localhost:8080/api/v1`.

Nếu API ở địa chỉ khác, đặt biến trước khi chạy Vite:

```powershell
$env:VITE_API_BASE_URL = 'http://localhost:8080/api/v1'
npm run dev
```

Origin admin thực tế phải nằm trong `CORS_ALLOWED_ORIGINS`. Cấu hình `VITE_*` được đưa vào client; không dùng để chứa bí mật của backend.

### 4. Chạy mobile qua USB

Kết nối Android đã bật USB debugging và bảo đảm `adb` có trong PATH:

```powershell
cd mobile
flutter pub get
adb reverse tcp:8080 tcp:8080
flutter run --dart-define=API_BASE_URL=http://127.0.0.1:8080/api/v1
```

### 5. Build APK dùng cùng Wi-Fi

Máy tính và điện thoại phải truy cập được nhau trong mạng LAN. Lấy IPv4 Wi-Fi bằng `ipconfig`, cho phép cổng backend qua firewall nếu cần, rồi kiểm tra `/api/v1/health` bằng trình duyệt điện thoại.

Thay IP minh họa dưới đây bằng IP máy tính đang chạy backend:

```powershell
cd mobile
flutter pub get
flutter build apk --release --dart-define=API_BASE_URL=http://192.168.1.5:8080/api/v1
```

APK nằm tại `mobile/build/app/outputs/flutter-apk/app-release.apk`. Bản release bắt buộc có `API_BASE_URL`; thay IP/cổng cần build và cài lại APK. Trong ứng dụng, Hồ sơ → Kết nối máy chủ hiển thị địa chỉ của bản đang cài. Xem thêm [LAN, USB và APK](docs/development/testing-runbook.md#mobile-api-lan-usb-và-apk).

## Dịch vụ bên ngoài

Các dịch vụ này cần Internet từ máy chạy backend; việc APK kết nối backend qua LAN không thay thế kết nối Internet của provider. Tải nền bản đồ trên điện thoại cũng cần kết nối mạng.

| Dịch vụ | Cấu hình | Hướng dẫn |
| --- | --- | --- |
| GraphHopper | `APP_ROUTING_PROVIDER=graphhopper`, `APP_GRAPHHOPPER_API_KEY`; endpoint/quota/timeout theo `.env.example` | [Routing, cache, nguồn tuyến và ghi công](docs/reports/features/routing-and-maps.md) |
| Gmail SMTP | `APP_RESET_EMAIL_PROVIDER=smtp`, `MAIL_HOST=smtp.gmail.com`, `MAIL_PORT=587`, `MAIL_USERNAME`, `MAIL_PASSWORD` là App Password | [Email reset](docs/reports/features/accounts.md#gmail-smtp) |
| Resend | `APP_RESET_EMAIL_PROVIDER=resend`, `APP_RESET_EMAIL_API_KEY`, `APP_RESET_EMAIL_FROM` | [Tài khoản](docs/reports/features/accounts.md) |
| Open-Meteo | Endpoint mặc định trong `application.yml`; có thể đổi qua `APP_WEATHER_ENDPOINT` | [Thời tiết](docs/reports/features/weather.md) |

Mẫu `.env.example` mặc định chọn OSRM/Resend, không tự kích hoạt GraphHopper/Gmail. GraphHopper hiện hỗ trợ ô tô/taxi; khi không có tuyến phù hợp, hết quota hoặc lỗi mạng, hệ thống có thể dùng ước tính hoặc đánh dấu chưa biết. Response quên mật khẩu `202` chỉ xác nhận nhận yêu cầu, không chứng minh email đã đến hộp thư.

## Kiểm thử và build

Chạy các lệnh trong thư mục tương ứng:

| Thành phần | Kiểm tra | Build |
| --- | --- | --- |
| Backend | `mvn test` | `mvn package` |
| Mobile | `flutter analyze`, `flutter test` | `flutter build apk --release --dart-define=API_BASE_URL=<URL_API>` |
| Admin | `node --experimental-vm-modules --test tests/*.test.mjs` | `npm run build` |

Backend test cần database **`smarttravel_test` riêng**; chuẩn bị URL/tài khoản theo [runbook kiểm thử](docs/development/testing-runbook.md). Test tích hợp có sử dụng MySQL, vì vậy `mvn test` không chỉ là unit test độc lập. Các test dịch vụ ngoài dùng mock/HTTP loopback, không yêu cầu API key thật.

Admin cũng có các script kiểm tra riêng `npm run test:destinations` và `npm run test:security`; chúng không thay thế chạy toàn bộ file test. Build admin xuất vào `admin/dist/`, build backend xuất vào `backend/target/`.

## Trạng thái và giới hạn

Các luồng chính đã có mã triển khai và kiểm thử tự động. Email reset đã được người dùng xác nhận hoạt động; GraphHopper đã trả tuyến trong probe trực tiếp. Các kết quả này không thay thế nghiệm thu toàn luồng trên APK mới.

Phần còn cần kiểm chứng gồm Android native/E2E, accessibility, độ đúng tuyến trên thiết bị, hiệu năng khi tải đồng thời, MySQL 8.4 và vận hành/chuyển đổi database đích. Chưa xác nhận hỗ trợ iOS hoặc Flutter web. Thu thập Google định kỳ nằm ngoài phạm vi hiện tại; số liệu Google được cập nhật thủ công. Đặt phòng và thanh toán chưa thuộc MVP.

Theo dõi kết quả test mới nhất và phần còn mở tại [trạng thái yêu cầu](docs/planning/requirements-status.md); README không lưu bản sao backlog hoặc lịch sử số test.

## Tài liệu và đóng góp

| Nhu cầu | Tài liệu |
| --- | --- |
| Tìm tài liệu theo mục đích đọc | [Cổng tài liệu](docs/README.md) |
| Hiểu mã nguồn và kiến trúc | [Tổng quan](docs/codebase-summary.md), [kiến trúc hệ thống](docs/architecture/system-architecture.md) |
| Tra dữ liệu | [Schema](docs/architecture/database-schema.md), [ERD](docs/architecture/erd/smarttravel.mmd) |
| Chạy/test và xử lý vấn đề môi trường | [Runbook](docs/development/testing-runbook.md) |
| Xem tiến độ và tiêu chí nghiệm thu | [Trạng thái](docs/planning/requirements-status.md), [kế hoạch](docs/planning/completion-plan.md) |
| Tra triển khai, lỗi và số đo | [Báo cáo theo chủ đề](docs/reports/README.md) |
| Đọc yêu cầu và thiết kế | [PRD](tasks/prd-smarttravel.md), [user stories](tasks/smarttravel-user-stories.md), [design system](tasks/DESIGN-SYSTEM.md) |
| Tham gia phát triển | [CONTRIBUTING](CONTRIBUTING.md), [quy chuẩn](docs/development/code-standards.md), [workflow](docs/development/agent-workflow.md) |

Trước khi gửi thay đổi, đọc quy chuẩn của tầng liên quan, giữ phạm vi sửa tập trung, chạy kiểm tra phù hợp và cập nhật tài liệu chịu ảnh hưởng. Hướng dẫn dành cho coding agent nằm trong [AGENTS.md](AGENTS.md).
