# Tài khoản, hồ sơ và dữ liệu cá nhân

[Mục lục báo cáo](../README.md) · [Trạng thái hiện tại](../../planning/requirements-status.md)

## Thông báo lỗi đăng ký mobile — 08/12/2026

Đã sửa phát hiện số 3 của [đợt rescan](../engineering/system-rescan-2026-12-08.md). Repository không ghép DioException/toString hoặc message tùy ý từ server vào thông báo đăng ký. HTTP 409 hiện email đã được sử dụng; 400/422 yêu cầu kiểm tra thông tin; 429 yêu cầu thử lại sau; connect/send/receive timeout và mất kết nối có thông báo riêng; 401/403/5xx, lỗi certificate/cancel/unknown và response sai cấu trúc dùng fallback an toàn. Các thông báo có bản Việt/Anh trong dictionary dùng chung.

Repository trả `RegistrationFailure` với thông báo nghiệp vụ do ứng dụng kiểm soát. Màn đăng ký chỉ hiển thị thông báo của kiểu này; lỗi bất ngờ từ provider/storage dùng thông báo chung. Không tạo phiên thành công khi request thất bại, không tự retry đăng ký và giữ dữ liệu người dùng đã nhập. Error callback không setState nếu màn hình đã dispose. Không thay endpoint, status backend, mật khẩu hoặc dữ liệu tài khoản thật.

Kiểm chứng: `flutter analyze --no-pub` sạch; **110 test mobile đạt**, gồm 22 ca mới về mã HTTP, các loại DioException, response sai cấu trúc, session hợp lệ, giữ token đã có khi lỗi, banner Việt/Anh giữ email và ẩn lỗi kỹ thuật, fallback lỗi provider ngoài Dio. Dùng HTTP adapter giả, không gọi backend hoặc tạo tài khoản thật. Admin production build và 2 test ngôn ngữ đạt sau thay đổi JSON dùng chung; không chạy lại backend trong task này. Log `.tmp-registration-analyze.log`, `.tmp-registration-mobile-tests.log`, `.tmp-registration-admin-build.log`, `.tmp-registration-admin-language.log` tại gốc repository. Chưa build/cài APK mới hoặc nghiệm thu native sau sửa; cần APK mới để kiểm tra trực tiếp.

IMP-10 được mở lại ngày 08/12/2026 theo yêu cầu tích hợp Gmail SMTP. Luồng mã reset hiện có được giữ nguyên, bổ sung kênh SMTP bên cạnh Resend; ngày 08/12/2026 SMTP Gmail đã chấp nhận thư thử và người dùng xác nhận chức năng đổi mật khẩu hoạt động. Quyết định tạm hoãn trước đó là lịch sử. Định tuyến đã mở lại qua gói GraphHopper, xem [MAP](routing-and-maps.md).

<a id="gmail-smtp"></a>

## Gmail SMTP — 08/12/2026

Backend dùng Spring Boot mail starter/JavaMailSender với SMTP Gmail, cổng 587 và STARTTLS bắt buộc, kiểm tra danh tính TLS máy chủ. Timeout kết nối/đọc/ghi đều 5 giây, không bật debug mail. `APP_RESET_EMAIL_PROVIDER=smtp` chọn kênh mới; `resend` giữ hành vi cũ và vẫn là mặc định cho các môi trường chưa chuyển. Sender luôn là tài khoản SMTP cấu hình, tên hiển thị SmartTravel; nội dung plaintext UTF-8 chứa mã ngẫu nhiên và thời hạn 20 phút. Không đưa password hoặc token vào log/exception/API.

```dotenv
APP_RESET_EMAIL_PROVIDER=smtp
MAIL_HOST=smtp.gmail.com
MAIL_PORT=587
MAIL_USERNAME=your-account@gmail.com
MAIL_PASSWORD=your-16-character-app-password
```

Điền App Password thật vào `.env` riêng, không dùng mật khẩu đăng nhập Gmail. Adapter loại bỏ khoảng trắng phân nhóm trong App Password. Giá trị rỗng hoặc toàn chữ x bị coi là chưa cấu hình; API trả 503 thay vì giả nhận gửi thư. `.env` local đã được cấu hình provider/host/port và username theo yêu cầu; App Password được người dùng cấu hình riêng, không chép giá trị vào tài liệu hoặc repository. [Hướng dẫn App Password của Google](https://support.google.com/accounts/answer/185833) yêu cầu tài khoản bật xác minh hai bước; [SMTP Gmail](https://developers.google.com/workspace/gmail/imap/imap-smtp) mô tả cổng 587/STARTTLS.

Sau khi lưu `.env`, dừng và chạy lại backend từ `backend/` bằng `mvn spring-boot:run`. Không cần build lại APK: ở màn đăng nhập chọn quên mật khẩu, nhập email tài khoản SmartTravel đã đăng ký, nhận mã tại hộp thư đó, dán mã và nhập mật khẩu mới. MAIL_USERNAME là người gửi, email trên form là người nhận. Kiểm tra Spam nếu chưa thấy thư; mã dùng một lần và hết hạn sau 20 phút. Thử mật khẩu cũ/mã cũ bị từ chối, mật khẩu mới đăng nhập được và phiên cũ hết hiệu lực.

Luồng bất đồng bộ giữ response 202 chung, không tiết lộ tài khoản tồn tại. Nếu SMTP thất bại, worker loại token của lần giao thất bại và chỉ ghi cảnh báo chung; 202 chỉ là đã nhận yêu cầu, không chứng minh thư đã đến hộp thư. Không gửi khi thiếu App Password. Probe trực tiếp đã gửi đúng một thư kiểm tra tới tài khoản người gửi, SMTP chấp nhận sau khoảng 5,9 giây; probe không tạo mã reset hoặc đổi mật khẩu. Sau đó người dùng xác nhận luồng đổi mật khẩu đã hoạt động trên ứng dụng. Xác nhận này không thay thế kiểm tra toàn bộ lỗi/hết hạn/thu hồi phiên trên thiết bị thật.

Kiểm thử gồm MIME UTF-8 và người gửi/người nhận, từ chối cấu hình mẫu/header injection, chuẩn hóa App Password, lỗi auth không lộ bí mật, SMTP loopback thật và từ chối gửi plaintext khi STARTTLS bắt buộc. Test HTTP Spring Boot chọn SMTP dùng JavaMailSender giả lập kiểm tra token hash, đổi mật khẩu, thu hồi phiên, mã không tái sử dụng và loại mã khi gửi thất bại. Các test Resend/lifecycle trước đó vẫn được giữ; không kết nối Gmail trong test.

Kết quả cuối: **155 test, 0 failures, 0 errors, 0 skipped**, log `.tmp-smtp-backend-verified.log`, MySQL 9.2 cô lập cổng 13316/schema `smarttravel_test`. Hai lượt trước bị JVM dừng do Windows thiếu pagefile, không phải assertion failure; lượt đạt dùng heap test 512 MB, metaspace 256 MB, context cache 2 và Maven heap 192 MB, thư mục tạm trên D. Đã dừng đúng hai helper Gradle/Kotlin do task build APK trước đó tạo và xác minh idle; không dừng backend người dùng. MySQL test và datadir tạm được dọn sau kiểm chứng. Bộ test này không chứng minh MySQL 8.4 hoặc giao thư thật; kết quả SMTP và xác nhận người dùng được ghi riêng ở trên.

Cập nhật IMP-09 ngày 01/12/2026: lifecycle auth đã kết nối với bản nhập wizard riêng theo user/backend; logout/xóa tài khoản/401 dọn bản nhập của phiên đã biết chủ, chặn ghi muộn, đăng nhập mới không nhận form guest hoặc dữ liệu tài khoản trước. Restore phiên hợp lệ sau khởi động lại cho khôi phục bản nhập đúng chủ. Xem [Gói B và kiểm chứng](itinerary-generation.md#wizard-draft-recovery); chưa nghiệm thu kill/background trên Android native.

Đã triển khai hồ sơ du lịch theo tài khoản, quản lý phiên, đặt lại mật khẩu và xóa dữ liệu cá nhân. Luồng gửi thư có kiểm thử email local, probe Gmail SMTP và xác nhận đổi mật khẩu hoạt động từ người dùng ngày 08/12/2026.

| Thông tin | Nội dung |
| --- | --- |
| Phạm vi | Backend, mobile; hồi quy phiên admin |
| Công việc liên quan | Mốc 4: USER-01, AUTH-01–03 |
| Tính chất báo cáo | Biên tập lại ngày 16/11/2026 từ các kết quả đã ghi nhận; không chạy kiểm thử mới |

## Hồ sơ và phiên đăng nhập

Mobile lưu hồ sơ khách du lịch qua GET/PUT `/api/v1/auth/profile`. Server trả cùng hồ sơ khi đăng nhập trên thiết bị khác. Tùy chọn gồm ngôn ngữ ưu tiên, ngân sách, nhịp độ, phương tiện và mã danh mục. Gửi `defaultBudgetVnd: null` để bỏ ngân sách mặc định. Danh mục cũ hoặc đã ẩn được báo để người dùng bỏ chọn. Ngôn ngữ lưu trong hồ sơ; phần Việt/Anh toàn giao diện được trình bày ở [báo cáo trải nghiệm](../experience/localization-and-accessibility.md).

Mobile chỉ giữ hồ sơ đã tải trong bộ nhớ của phiên. Đăng xuất hoặc 401 của phiên hiện tại xóa token và trạng thái riêng. Khởi động lại kiểm tra token với server trước khi khôi phục phiên. Các khóa `pref_*` cũ không được đọc để gán cho tài khoản. Cài đặt cảnh báo thời tiết trên thiết bị có khóa theo ID người dùng. JWT mới gắn ID tài khoản và phiên bản xác thực. JWT đã phát hành trước thay đổi này thiếu ID nên người dùng cần đăng nhập lại.

## Đặt lại mật khẩu

- `POST /api/v1/auth/forgot-password` nhận email và trả 202 với cùng thông báo cho email hợp lệ, không tồn tại hoặc không đủ điều kiện. Hàng đợi xử lý email ngoài request. Mỗi tài khoản có khoảng chờ 60 giây giữa các lần cấp mã.
- `POST /api/v1/auth/reset-password` nhận mã cùng mật khẩu mới. Mã ngẫu nhiên 256 bit hết hạn sau 20 phút. Database chỉ giữ SHA-256 của mã. Khóa hàng theo tài khoản và token để đổi mật khẩu và thu hồi tất cả mã còn lại trong một transaction. Đổi mật khẩu tăng phiên bản xác thực để vô hiệu hóa JWT cũ.
- Mobile cho phép gửi yêu cầu, dán mã từ email, nhập lại mật khẩu mới và quay về đăng nhập. Khi dịch vụ chưa cấu hình hoặc hàng đợi đầy, API báo 503.

Với provider `resend`, backend dùng Resend HTTP API qua JDK HttpClient. Cấu hình các biến môi trường sau cho tiến trình backend. [Tài liệu API gửi email](https://resend.com/docs/api-reference/emails/send-email)

| Biến | Giá trị |
| --- | --- |
| `APP_RESET_EMAIL_API_KEY` | API key gửi thư |
| `APP_RESET_EMAIL_FROM` | Địa chỉ gửi đã xác minh |
| `APP_RESET_EMAIL_ENDPOINT` | Mặc định là Resend. Bài test dùng máy chủ HTTP loopback để nhận thư thử |

Để nghiệm thu kênh thật, tạo một tài khoản thử có hộp thư được phép nhận, yêu cầu mã từ mobile, kiểm tra thư đến, đổi mật khẩu và đăng nhập lại. Kiểm tra mật khẩu cũ, mã cũ và phiên trên thiết bị thứ hai đều bị từ chối. Máy chủ nhận thư local đã được dùng trong kiểm thử tích hợp. Hộp thư thật vẫn chờ cấu hình người gửi và địa chỉ thử nghiệm.

## Xóa tài khoản

Mobile yêu cầu mật khẩu hiện tại và xác nhận xóa. `POST /api/v1/auth/account/delete` xác minh cùng tài khoản đang đăng nhập. Backend bảo vệ quản trị viên hoạt động cuối cùng và xóa theo chính sách FK trong cùng transaction. Hồ sơ, lịch trình và các ngày/hoạt động/ràng buộc, yêu thích, đánh giá và mã reset bị xóa theo cascade. Link chia sẻ trở thành 404. Audit giữ sự kiện nghiệp vụ, xóa tên và liên kết actor của tài khoản đã xóa, không ghi mật khẩu hoặc mã. Mobile xóa phiên và cài đặt cục bộ của tài khoản sau khi server xác nhận.

## Bằng chứng tại lần triển khai

Bộ hồi quy đạt 44 test backend, 21 test Flutter và 6 test bảo mật admin. Flutter analyze sạch và admin build đạt.

Bộ kiểm thử tích hợp bao phủ hồ sơ ở lần đăng nhập khác, ngân sách NULL, email phản hồi đồng nhất, mã hash và hết hạn, hai lần reset đồng thời, thu hồi JWT, xác thực lại, cascade, link chia sẻ, đăng ký lại cùng email và bảo vệ admin cuối. Backend chạy trên MySQL 9.2 cô lập với Flyway V1–V8. Chưa có kiểm thử gửi thư đến hộp thư thật hoặc thao tác trên thiết bị vật lý.

## Việc còn cần kiểm chứng

- Gửi email tới hộp thư thật, đổi mật khẩu và xác nhận mã cũ/phiên cũ bị từ chối.
- Kiểm tra toàn luồng trên Android, gồm đăng nhập tài khoản khác, khởi động lại và xóa dữ liệu liên quan.
- Không dùng số test trong báo cáo này làm số test mới nhất. Xem [trạng thái yêu cầu](../../planning/requirements-status.md) để theo dõi nghiệm thu.

Quay lại [mục lục báo cáo](../README.md).
