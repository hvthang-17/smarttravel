# Review và tổ chức mã nguồn backend

[Mục lục báo cáo](../README.md) · [Trạng thái hiện tại](../../planning/requirements-status.md)

Ngày rà soát: 03/12/2026. Đã chuẩn hóa các chỗ trộn trách nhiệm giữa HTTP, DTO, chuyển đổi dữ liệu và truy vấn báo cáo. Toàn bộ **91 test backend đạt** trên MySQL 9.2 test riêng. Đây là review cấu trúc và hồi quy backend; chưa phải nghiệm thu production, kiểm thử tải hoặc kiểm toán bảo mật độc lập.

## Phạm vi rà soát

Kiểm kê toàn bộ 112 file Java main trước thay đổi, đối chiếu quy tắc package, injection, dependency giữa các lớp, controller, DTO, repository, transaction, entity và cấu hình. Sau khi tách trách nhiệm có 129 file Java main; package khớp thư mục, không file main nào vượt 300 dòng. Đối chiếu các module auth, profile, category, destination, itinerary, audit, admin, weather và common; chạy toàn bộ bộ test hiện có cùng hai ca hồi quy mới.

Chỉ sửa backend và tài liệu liên quan. Giữ nguyên URL, JSON, status HTTP, annotation validation đã có, quy tắc ownership, audit và transaction ghi nghiệp vụ. Không thêm dependency, không sửa migration hoặc dữ liệu DB vận hành. IMP-11 vẫn bỏ qua; không sửa adapter routing, không cài OSRM hoặc gọi provider thật.

## Cấu trúc sử dụng

```text
backend/
  src/main/java/com/smarttravel/backend/
    SmartTravelApplication.java
    common/                      # HTTP envelope, lỗi, bảo mật và hạ tầng dùng chung
    features/<feature>/
      api/                       # Nhận HTTP, validation request, gọi service
      dto/                       # Request, response và bộ lọc công khai
      domain/                    # Entity, giá trị và quy tắc gắn với dữ liệu
      repository/                # JPA repository và JDBC read repository
      service/                   # Use case, quyền, transaction và phối hợp nghiệp vụ
      mapper/                    # Chuyển entity sang DTO, khi feature cần
      security/                  # JWT của feature auth
  src/main/resources/
    application.yml
    db/migration/                # Giữ nguyên V1–V11
  src/test/java/com/smarttravel/backend/
    ...                          # Integration test liên feature và helper DB dùng chung
    features/<feature>/...       # Unit test theo feature
  scripts/                       # Công cụ vận hành/rà dữ liệu có chủ đích
  target/                        # Build và bằng chứng local, không đưa vào Git
```

Không bắt buộc tạo mọi thư mục cho mọi feature. Repository JDBC đọc projection có thể trả DTO đọc; không cần tạo entity hoặc interface service chỉ để tăng số lớp. Các record nội bộ của thuật toán, session và delivery được giữ cùng thành phần sở hữu; chỉ đưa hợp đồng HTTP ra `dto/`.

## Các vấn đề đã điều chỉnh

| Vấn đề trước thay đổi | Điều chỉnh | Kết quả |
| --- | --- | --- |
| DestinationService dài 325 dòng, chứa cả DTO mapping và JSON ảnh; các service khác phải phụ thuộc cả service CRUD chỉ để map | Tạo [DestinationMapper](../../../backend/src/main/java/com/smarttravel/backend/features/destination/mapper/DestinationMapper.java), chuyển mapping và JSON ảnh sang đó; discovery/favorites/status dùng mapper trực tiếp | DestinationService còn 263 dòng; transaction và kiểm tra ghi dữ liệu vẫn ở service |
| ItineraryMapper nằm trong thư mục service | Chuyển sang [itinerary/mapper](../../../backend/src/main/java/com/smarttravel/backend/features/itinerary/mapper/ItineraryMapper.java), cập nhật import | Hai feature có mapping dùng chung một quy ước |
| Request reset/xóa tài khoản, đổi tên chuyến và kiểm duyệt review nằm trong controller | Đưa về auth/dto, itinerary/dto và ReviewDtos | Controller chỉ tiếp nhận HTTP; giữ nguyên tên trường JSON và constraints |
| Response/bộ lọc audit, dashboard, user page, discovery, trip page/share/admin overview nằm trong service | Tách DashboardMetrics, AuditDtos, AdminUserPage, DiscoveryResult, TripPage, TripPeriod, ShareLink và AdminTripDtos | API không dùng kiểu lồng trong lớp triển khai service |
| Service báo cáo chứa SQL và mapping ResultSet | Tạo DashboardReadRepository, AuditReadRepository, AdminTripReadRepository | Repository phụ trách SQL; service giữ validation đầu vào, kỳ báo cáo, phân trang, lọc bí mật và CSV |
| AdminItineraryController thực tế phục vụ POST /api/v1/itineraries cho user, đồng thời tự dựng input | Đổi tên [LegacyItineraryController](../../../backend/src/main/java/com/smarttravel/backend/features/itinerary/api/LegacyItineraryController.java), chuyển dựng input sang [LegacyItineraryCreation](../../../backend/src/main/java/com/smarttravel/backend/features/itinerary/service/LegacyItineraryCreation.java) | Tên thể hiện đúng endpoint tương thích; giữ nguyên giá trị mặc định và chuyển tiếp qua service tạo chuyến |

## Xử lý các phát hiện sau review

| Phát hiện | Thay đổi | Cách kiểm chứng |
| --- | --- | --- |
| Cấu hình DB/JWT khi phát hành | Profile `release` yêu cầu URL MySQL, username, password và JWT secret tối thiểu 32 byte UTF-8. Dùng cùng secret giữa các lần khởi động để phiên còn hạn tiếp tục hợp lệ. | Test cấu hình thiếu hoặc không đạt yêu cầu và kiểm tra token qua hai instance dùng cùng khóa. |
| Validation API tạo chuyến cũ | Giữ `POST /api/v1/itineraries`, thêm `@Valid` và kiểm tra tiếp DTO chuẩn sau khi điền mặc định theo ngày Đà Nẵng. | Hồi quy input thiếu vẫn có mặc định. Tiêu đề trắng/quá dài và khoảng ngày sai trả 400. |
| Truy vấn theo từng bản ghi | Danh mục đếm địa điểm qua một truy vấn GROUP BY. Trang chuyến đọc constraints một lần bằng tập ID, rồi gắn đúng từng chuyến. Hibernate gom batch đọc collection với kích thước 32. | Test danh sách danh mục dùng đúng 2 câu SQL tổng cộng. Test hai chuyến giữ đúng constraints và owner. |
| Lỗi lưu trữ bị coi là dữ liệu rỗng | Lỗi truy vấn số đếm trả lỗi API. Gallery rỗng trả `[]`, JSON lưu hỏng trả `null` và log ID địa điểm. Lỗi tuần tự hóa khi ghi làm giao dịch thất bại. | Test dữ liệu gallery hỏng, hồi quy catalog và audit. Log chỉ chứa loại lỗi hay ID cần chẩn đoán. |
| Danh sách lớn và Open Session in View | Admin catalog lọc/sắp xếp/phân trang tại DB và đọc thống kê bằng truy vấn tổng hợp. Admin user/chuyến dùng trang có sẵn. Mobile bản nháp dùng trang theo owner, hồ sơ đọc số liệu tổng hợp. Tắt `open-in-view`. | Hồi quy lọc, sort và quyền truy cập qua HTTP với DB test. |
| Lỗi xác thực | JWT được phân tích một lần. Token sai/hết hạn tiếp tục theo phân quyền hiện có. Lỗi truy vấn phiên trả 503 với envelope chuẩn, log loại lỗi. | Test không truy vấn DB khi token sai và lỗi DB trả 503. Bộ test security tiếp tục kiểm tra 401/403. |

Các GET danh sách dạng mảng cũ của địa điểm, user admin, chuyến admin, chuyến lưu và bản nháp vẫn trả mảng theo `page` và `size`. Trang đầu có chỉ số 0, mặc định 100 mục, tối đa 100 mục. Client hiện hành dùng GET `/destinations/page`, `/admin/users/page`, `/admin/itineraries/page`, `/itineraries/mine` và `/itineraries/drafts/page`. Thống kê dùng `/destinations/stats` và `/itineraries/stats`. Admin lấy đủ các trang theo bộ lọc khi người dùng yêu cầu xuất CSV.

Số câu truy vấn đếm khi liệt kê N danh mục giảm từ `1 + N` theo lời gọi trong mã cũ xuống 2 câu SQL đã đo trong test. Đọc constraints giảm từ N lời gọi xuống một lời gọi cho mỗi trang có kết quả. Benchmark p95 và nghiệm thu cấu hình ở môi trường phát hành vẫn nằm trong IMP-17 và IMP-24.

Profile hiện được cập nhật qua API auth có cả thông tin tài khoản và sở thích. Vì vậy chưa tách lại endpoint hoặc UpdateProfileRequest chỉ để làm thư mục đối xứng. Các integration test tại package gốc kiểm tra nhiều feature và dùng helper chung; giữ nguyên thay vì đổi package hàng loạt.

## Kiểm chứng sau khi xử lý các phát hiện

- `mvn test` đạt **98 test**, không lỗi hoặc bỏ qua. MySQL 9.2 test riêng dùng Flyway V1–V11 và Hibernate validate. Log tại `backend/target/backend-hardening-tests.log`.
- Flutter analyze sạch và **52 test mobile đạt**. Admin build thành công và **26 test đạt**. Vite vẫn báo cảnh báo chunk JS trên 500 kB.
- Form admin giữ nguyên JSON ảnh phụ lỗi khi chỉ sửa trường khác. Người quản trị có thể thêm ảnh phụ để thay thế. Payload và dữ liệu hiển thị được kiểm thử riêng.
- Ca favorites trước đây buộc địa điểm đã lưu phải đứng đầu. Đã kiểm tra theo hợp đồng là địa điểm khả thi xuất hiện trong chuyến. Thứ tự do bộ xếp lịch quyết định.
- Chưa đo p95, chạy E2E trên Android hoặc áp dụng profile release lên máy chủ vận hành.

## Kiểm chứng của đợt chuẩn hóa cấu trúc

- `mvn test`: **91 test, 0 failure, 0 error, 0 skipped**; Java 21, Spring Boot 3.5.5, MySQL 9.2 tại cổng 13317, database `smarttravel_test`, Flyway V1–V11 và Hibernate validate.
- Bộ test bao phủ các luồng auth/role/khóa tài khoản, catalog/version/audit, hồ sơ, favorites/review, tạo/sửa/lưu/chia sẻ chuyến và weather. Hai test mới kiểm tra mặc định và input tường minh của LegacyItineraryCreation.
- Kiểm kê package/path và giới hạn 300 dòng cho toàn bộ main Java đạt. Rà import không thấy controller truy cập repository/JDBC trực tiếp hoặc các lớp dto/domain/repository/mapper import controller.
- `git diff --check` đạt; có cảnh báo chuyển kiểu xuống dòng ở một số file đã thay đổi từ trước.
- Log local: `backend/target/backend-structure-tests.log`; inventory: `backend/target/backend-structure-inventory.json`. Không đưa các artifact này vào Git.

Chưa chạy E2E admin/mobile trên server mới, chưa đo tải và chưa chứng minh MySQL 8.4 hoặc DB cũ nâng cấp thành công. Các thay đổi khác có sẵn trong worktree được giữ nguyên; số test ở báo cáo trước là bằng chứng lịch sử của từng lần chạy.
