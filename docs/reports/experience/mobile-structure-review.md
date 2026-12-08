# Cấu trúc mã nguồn và giao diện mobile SmartTravel

[Mục lục báo cáo](../README.md) · [Trạng thái hiện tại](../../planning/requirements-status.md)

Rà soát ngày 03/12/2026. Đợt này tập trung vào cấu trúc feature, các màn vượt 300 dòng và những điểm cần kiểm chứng về bố cục, nội dung và trạng thái giao diện. [Hướng thiết kế SmartTravel](../../../tasks/DESIGN-DIRECTION.md)

## Kết quả khắc phục ngày 03/12/2026

| Quy tắc | Thay đổi và bằng chứng |
| --- | --- |
| R-03 · Bố cục | Thời tiết và thống kê hồ sơ tự giảm số cột theo chiều rộng và cỡ chữ. Sheet thời tiết cuộn đến hết dự báo, hiện mốc dữ liệu và cho làm mới ngay tại chỗ. Hồ sơ ghi rõ số chuyến đã lưu, số chuyến đã kết thúc và số điểm trong chuyến đã lưu. Có ca widget ở 320 dp, chữ 200% cho tên địa điểm và nhãn tiếng Anh dài. |
| R-04, R-09, R-25, R-29 · Thiết kế | CTA Trang chủ dẫn thẳng đến wizard bằng nhãn «Tạo lịch trình». Nội dung mô tả các thông tin cần chọn. Phần tổng kết wizard cho giá trị xuống dòng theo chỗ trống. Nền xanh biển đậm làm nổi bật CTA và thông tin nhiệt độ. Các cặp đo được gồm trắng trên xanh biển đậm **7,56:1**, xanh nhạt trên xanh biển đậm **6,90:1**, trắng trên cam **5,23:1**, chữ tối trên xanh nhạt **16,28:1** và trắng trên xanh nút chính **4,87:1**. |
| R-15, R-16 · Trạng thái và nội dung | Lỗi màn chuyến đi dùng thông báo Việt và Anh theo mất kết nối, timeout, lỗi quyền và lỗi máy chủ. Khi lần tạo chuyến chưa có kết quả xác nhận, wizard vẫn tìm lại bằng khóa cũ. Màn sửa đặt lại trạng thái tải khi bấm Thử lại và giữ bản sửa nếu thao tác lưu thất bại. |
| R-27 · Bản đồ | Khi nền tải lỗi, người dùng vẫn thấy các điểm đã lưu và có thể tải lại nền hoặc quay về lịch của ngày đang chọn. Ca widget dùng tile cục bộ và mô phỏng callback lỗi để kiểm tra lỗi cũ đến muộn sau lần tải lại. |
| R-31 · Comment và phân lớp | Gỡ comment lặp trong onboarding. Giữ chú giải về khôi phục request và phiên. Provider khởi tạo repository chuyến đi và provider thống kê hồ sơ nằm trong `presentation/providers`. |
| R-32, R-35 · Nghiệm thu | Ca widget ở 320 dp với chữ 200% xác nhận Tab và Enter mở wizard từ Trang chủ. ADB chưa thấy thiết bị hoặc máy ảo để xác nhận TalkBack, thứ tự focus và thao tác qua các luồng trên Android. |

`flutter analyze --no-pub` sạch và `flutter test --no-pub --concurrency=1` đạt **58 test**. Bốn ca mới bao gồm bố cục dự báo, thống kê hồ sơ, điều hướng CTA bằng bàn phím và lỗi tải nền bản đồ. `git diff --check` đạt. `lib/` có 115 file Dart, file dài nhất 297 dòng. Log nằm tại `mobile/mobile-ui-review-analyze.log` và `mobile/mobile-ui-review-tests.log`. Phần bên dưới ghi lại đợt rà soát trước khi khắc phục.

## Cấu trúc sau khi sửa

| Nhóm | Thay đổi |
| --- | --- |
| Core | Đưa định dạng số tiền về `core/utils` và dùng lại thành phần báo lỗi có nút tải lại từ `core/widgets`. |
| Auth và Profile | Chuyển hộp thoại mật khẩu vào `auth/presentation/widgets`. Bỏ widget OAuth không có luồng gọi và sheet chia sẻ hồ sơ dùng ID dự phòng cùng đường dẫn chưa có API. |
| Home | Dùng chung quy tắc lưới cho dữ liệu và skeleton, tăng số cột theo chỗ trống và cỡ chữ. Skeleton giữ bố cục trong khi tải mà không nhấp nháy. |
| Itinerary presentation | Gom các phần wizard vào `screens/wizard`. Tách phần dựng giao diện và lưu của màn sửa chuyến vào `screens/editor`. Tách bộ điều khiển, hình học, nút bản đồ và cảnh báo ngân sách theo trách nhiệm. Bỏ thẻ mẹo tĩnh và tên mặc định ở danh sách chuyến. |
| Itinerary data | Tách cách gọi API tạo và chia sẻ chuyến khỏi lớp điều phối cache và phiên. |

Kiểm kê sau thay đổi có **111 file Dart trong `lib/`**, file dài nhất 297 dòng. Phạm vi gồm auth, home, destination, itinerary, profile, weather và code dùng chung. Lần này giữ các hợp đồng API, schema và phạm vi IMP-11 đã chốt.

## Hạn chế ghi nhận trước đợt khắc phục

| Mức | Quy tắc và phát hiện | Hướng xử lý |
| --- | --- | --- |
| Cao | **R-03, bố cục.** Sheet thời tiết dùng hàng ngang với số nhiệt độ cỡ 52. Thống kê hồ sơ giữ ba cột ngang. Có nguy cơ chật với 320 dp, chữ lớn hoặc nhãn dài. [Thời tiết](../../../mobile/lib/features/weather/presentation/widgets/weather_detail_bottom_sheet.dart#L142) · [Hồ sơ](../../../mobile/lib/features/profile/presentation/widgets/profile_stats_row.dart#L43) | Cho cụm chỉ số xuống hàng theo độ rộng thực, kiểm tra hai ngôn ngữ ở cỡ chữ 200%. |
| Cao | **R-27, bản đồ.** Nền bản đồ chưa có thông báo riêng khi tile không tải được. Người dùng có thể chỉ thấy marker trên nền trống. [Map view](../../../mobile/lib/features/itinerary/presentation/widgets/itinerary/itinerary_map_view.dart#L182) | Hiện trạng thái mất nền và cách quay lại timeline. |
| Cao | **R-32, R-35, nghiệm thu.** Chưa có bằng chứng cho TalkBack, thứ tự focus, bàn phím và thao tác qua các màn trên Android. ADB không thấy thiết bị kết nối trong lượt này. | Kiểm tra các luồng đăng nhập, khám phá, wizard, sửa, lưu, chia sẻ và hồ sơ trên thiết bị. |
| Trung bình | **R-15, R-16, nội dung.** Một số lỗi trên màn chuyến đi đưa nguyên thông tin exception và thuật ngữ như API, backend hoặc Timeout đến người dùng. [API tạo chuyến](../../../mobile/lib/features/itinerary/data/repositories/itinerary_generation_api.dart#L38) | Chọn thông báo theo loại lỗi, nói rõ thao tác có thể thử, đồng bộ Việt và Anh. |
| Trung bình | **R-04, R-09, R-29, thị giác.** Icon lấp lánh ở CTA Trang chủ và phần tóm tắt wizard cạnh tranh với tiêu đề. Màu cục bộ ở nhiều widget làm khó kiểm tra nhất quán với theme. [CTA](../../../mobile/lib/features/home/presentation/widgets/home_cta_banner.dart#L35) · [Wizard](../../../mobile/lib/features/itinerary/presentation/widgets/wizard/wizard_step_4_details.dart#L206) | Chỉ giữ icon phục vụ hành động và gom màu theo mục đích sử dụng. |
| Thấp | **R-31, comment.** Một số màn còn comment kể tên widget hoặc diễn giải từng dòng. Phần sửa đã bỏ comment lặp và giữ ghi chú giải thích cách khôi phục request tạo chuyến. [Onboarding](../../../mobile/lib/features/auth/presentation/screens/onboarding_screen.dart#L97) · [Khôi phục](../../../mobile/lib/features/itinerary/presentation/screens/wizard/trip_wizard_persistence.dart#L226) | Rà dần theo file, ưu tiên giải thích các ràng buộc thật về API, cache và phiên. |
| Thấp | **Phân lớp.** Một số provider được khai báo cạnh repository và phụ thuộc trạng thái phiên ở presentation. [Itinerary repository](../../../mobile/lib/features/itinerary/data/repositories/itinerary_repository.dart#L1) | Tách phần nối dependency khi sửa luồng cache hoặc phiên. |

## Kiểm chứng theo antislop

`flutter analyze --no-pub` không báo vấn đề. `flutter test --no-pub --concurrency=1` đạt **54 test**, gồm hai ca mới cho lưới Trang chủ và điều khiển bản đồ. `git diff --check` đạt. Log ở `mobile/mobile-structure-analyze.log` và `mobile/mobile-structure-tests.log`.

- **R-03 đạt trong các ca widget đã chạy.** Lưới Trang chủ có 1, 2, 3 và 4 cột ở 320, 390, 600 và 720 dp. Ca 320 dp dùng chữ 200%. Điều khiển bản đồ và hành động bản nháp cũng được kiểm tra ở 320 dp với chữ 200%.
- **R-17, R-38 đã xử lý trong phần sửa.** Gỡ tên mặc định ở màn Chuyến đi và đoạn chia sẻ hồ sơ có ID giả. Chi phí và dữ liệu di chuyển chưa có vẫn tách khỏi số đã biết.
- **R-25 đạt với các cặp màu đã đo.** Nhãn xanh trên nền xanh nhạt đạt 6,59:1 so với 3,57:1 trước đó. Chữ tối trên marker cam đạt 6,79:1. Hai màu chữ cảnh báo ngân sách đạt 7,04:1 và 6,99:1 trên nền tương ứng. Màu trên nền ảnh chưa kiểm tra hết.
- **R-26, R-27 đạt ở những ca có bằng chứng.** Căn chỉnh, Xem chi tiết và Chỉ đường gọi đúng callback. Bộ test chỉnh sửa đã kiểm tra Lưu thay đổi, lỗi phiên bản, giữ bản sửa khi request thất bại và thay điểm. Lỗi tải màn sửa có nút Thử lại. Mở Google Maps thật cần thiết bị.
- **R-19, R-29, R-31.** Energy 2, Rhythm 2, Motion 1 dựa trên định hướng biển và đô thị Đà Nẵng. Lưới mở rộng khi thẻ đủ chỗ. Nền đặc giữ nút và thông tin điểm dễ đọc trên bản đồ. Màu cam đánh dấu điểm đang chọn và skeleton tĩnh cho biết đang chờ dữ liệu.
- **R-34 trong phạm vi light.** App hiện cấu hình `AppTheme.lightTheme` theo hướng thiết kế. Chưa kiểm tra giao diện dark.
- **R-35 chưa đạt nghiệm thu thiết bị.** ADB không thấy Android kết nối. Widget test chứng minh các ca nêu trên, còn việc bấm qua toàn app và kiểm tra console trên thiết bị chưa có bằng chứng.
