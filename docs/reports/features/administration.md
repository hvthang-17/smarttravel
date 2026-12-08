# Dashboard, quản lý tài khoản và nhật ký quản trị

[Mục lục báo cáo](../README.md) · [Trạng thái hiện tại](../../planning/requirements-status.md)

## Kiểm tra dữ liệu geocoding — 08/12/2026

Đã sửa phát hiện số 4 của rescan. `geocodingApi.ts` kiểm tra envelope là mảng và mỗi result là object; lat/lon phải là number hoặc chuỗi số thập phân hợp lệ, hữu hạn, trong phạm vi latitude −90..90 và longitude −180..180 trước khi làm tròn 6 chữ số. Không ép null, boolean, mảng, object, chuỗi rỗng hoặc hex thành tọa độ. Duyệt tới result hợp lệ đầu tiên; nếu không có thì trả null và UI hiện thông báo không tìm thấy vị trí sẵn có. HTTP lỗi/timeout vẫn theo đường xử lý lỗi dịch vụ hiện có.

Metadata tùy chọn cũng được kiểm tra: chỉ giữ OSM type node/way/relation và ID nguyên dương hợp lệ; display name phải là string. Metadata sai được bỏ, không làm mất tọa độ hợp lệ. Không đổi form, hợp đồng tọa độ hoặc backend.

`npm run build` đạt; **59 test admin đạt**, gồm 5 test mới bao phủ nhiều envelope/result sai, NaN/Infinity, ép kiểu ngoài ý muốn, biên 0/±90/±180, giá trị ngoài biên trước làm tròn, bỏ result lỗi và metadata bất thường. Giữ test timeout khi đọc body/HTTP lỗi/rỗng. Log `.tmp-geocoding-build.log`, `.tmp-geocoding-tests.log`. Dùng fetch giả, không gọi Nominatim thật hoặc ghi database; chưa nghiệm thu browser/API thật.

## Sửa race bộ lọc danh mục — 08/12/2026

Đã sửa phát hiện số 2 của [đợt rescan](../engineering/system-rescan-2026-12-08.md). `fetchCategoriesApi` nhận AbortSignal và truyền qua `apiFetch`. Hook danh mục có request riêng cho danh sách lọc và dữ liệu thống kê toàn bộ; mỗi request chỉ cập nhật state nếu còn là request hiện hành, component còn mounted và signal chưa bị hủy. Response cũ, lỗi cũ và finally cũ không được đổi data/loading/error.

Đổi status hoặc áp dụng từ khóa sau debounce hủy request danh sách trước đó; unmount hủy cả hai luồng. Thống kê không tải lại theo từng lần đổi bộ lọc và không lấy danh sách lọc làm tổng toàn hệ thống. Khi chưa có thống kê hiển thị “—”; lỗi giữ dữ liệu lần tải gần nhất nếu có và có nút thử lại thống kê riêng. Làm mới, lưu modal và đổi trạng thái tải lại danh sách theo bộ lọc hiện tại cùng thống kê. Callback lưu cũ không sử dụng bộ lọc đã capture trước đó. Request ghi không tự retry hoặc bị coi là đã hủy chỉ vì rời trang.

Kiểm chứng: `npm run build` đạt; toàn bộ **54 test admin đạt**. Có 11 ca hook với promise điều khiển cho ALL trả muộn sau ACTIVE, stale error/finally, debounce, refresh, thống kê lỗi/rỗng/retry, unmount, đổi status khi đang đổi filter, callback modal cũ và reset khi từ khóa chưa áp dụng; thêm test lớp API xác nhận signal hủy tới fetch mà không làm mất phiên. Hook harness mô phỏng state/effect/cleanup, không phải browser E2E hoặc kiểm tra ghi DB thật. Render test hiện có vẫn đạt. Log `.tmp-category-race-build.log`, `.tmp-category-race-tests.log` tại gốc repository. Chỉ sửa admin, không chạy lại backend/mobile trong task này.

Các màn quản trị đọc dữ liệu thật từ DB thay cho dữ liệu hardcode. Thay đổi tài khoản vẫn kiểm quyền và thu hồi phiên; nhật ký hỗ trợ tra cứu và xuất CSV. Báo cáo thời tiết được tách riêng vì dùng nguồn và tiêu chí kiểm chứng khác.

| Thông tin | Nội dung |
| --- | --- |
| Phạm vi | Backend và admin |
| Công việc liên quan | Mốc 12: AUD-02, ADM-01–03 |
| Tính chất báo cáo | Biên tập lại ngày 16/11/2026 từ các kết quả đã ghi nhận; không chạy kiểm thử mới |

## API và chức năng

| Nhóm | API chính | Nội dung |
| --- | --- | --- |
| Dashboard | `GET /api/v1/admin/dashboard` | Số liệu hiện tại và hoạt động trong kỳ |
| Tài khoản | `GET /api/v1/admin/users/page` | Tìm theo tên/email; lọc role/status và phân trang |
| Lịch trình | `GET /api/v1/admin/itineraries/page` | Tìm theo tên chuyến/chủ chuyến; lọc trạng thái, chỉ đọc SAVED hoặc ARCHIVED |
| Nhật ký | `GET /api/v1/admin/audit` | Lọc actor, actorId, action, entity, from, to và phân trang |
| Xuất nhật ký | `GET /api/v1/admin/audit/export` | Cùng bộ lọc, CSV tối đa 5.000 dòng |

## Đọc đúng số liệu dashboard

- Số địa điểm đang hiển thị và tổng tài khoản theo trạng thái/vai trò là số liệu tại lúc tải.
- Các chỉ số trong kỳ dùng ngày Đà Nẵng: tài khoản mới; chuyến được tạo trong kỳ và hiện đã lưu; review tạo trong kỳ và hiện công khai; số bài review khác nhau có báo cáo trong kỳ.
- Kỳ không có hoạt động có trạng thái rỗng. Lỗi API không được hiển thị thành số liệu đồng bộ thành công.
- Lượt chuyến trên trang user được lấy theo nhóm, tránh một truy vấn cho từng tài khoản.

## Quyền và bảo vệ dữ liệu

Các thao tác user giữ kiểm tra tự khóa, tự xóa, tự hạ quyền và quản trị viên hoạt động cuối cùng. Thay role/status thu hồi phiên cũ. Quản trị lịch trình là chỉ đọc; không suy ra quyền sửa/xóa chuyến thay chủ sở hữu từ việc có màn quản trị.

Bộ lọc ngày audit gồm cả hai đầu theo Asia/Ho_Chi_Minh. Chi tiết được lọc bằng danh sách trường an toàn kể cả log cũ. CSV xử lý chuỗi có thể bị hiểu thành công thức. Khi xóa tài khoản, ID và tên actor được ẩn danh nhưng sự kiện nghiệp vụ được giữ. Cơ chế ghi audit cùng transaction xem [catalog và audit](catalog-and-discovery.md#quản-trị-catalog).

## Loại bỏ thao tác mô phỏng

Các nút OAuth, góp ý tổng quát, chia sẻ hồ sơ, nhắc chuyến và thông báo mẫu không nằm trong giao diện phát hành. Đổi thông tin tài khoản tập trung vào họ tên; thiết lập du lịch lưu qua hồ sơ máy chủ. Đổi mật khẩu hoặc xóa chuyến chỉ báo thành công sau khi server xác nhận.

## Bằng chứng đã ghi nhận

Đợt quản trị và thời tiết dùng chung bộ hồi quy: backend 85 test trên MySQL 9.2 cô lập; Flutter 38 test và analyze sạch; admin build, 14 test catalog và 6 test security đạt. Đây là một lần chạy chung, không phải 85 test riêng cho từng tính năng.

Các ca mới kiểm tra lọc audit theo ngày Đà Nẵng, CSV, lọc bí mật trong log cũ, ẩn danh sau xóa tài khoản và phân trang quản trị. Đợt [gộp baseline](../engineering/database-baseline.md) sau đó chạy lại backend trên chuỗi V1–V8. Đợt [thiết kế admin](../experience/admin-interface.md#các-trang-nghiệp-vụ) ghi thêm kiểm tra browser bằng fixture.

## Giới hạn

Chưa có bằng chứng E2E toàn bộ dashboard triển khai/API/DB thật trong lần kiểm tra UI mới. Không dùng việc build qua hoặc thấy màn hình để khẳng định mọi luồng quản trị đã nghiệm thu. Cấu hình phát hành, backup/restore và kiểm tra hiệu năng còn theo [kế hoạch](../../planning/completion-plan.md).

Quay lại [mục lục báo cáo](../README.md).
