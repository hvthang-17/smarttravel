# Chuẩn hóa cấu trúc mã nguồn — 08/12/2026

[Mục lục báo cáo](../README.md) · [Trạng thái hiện tại](../../planning/requirements-status.md)

Đợt này chỉnh admin, hạ tầng storage mobile và tài nguyên dịch dùng chung. Backend đã có phân lớp phù hợp, không thay mã backend, endpoint, schema hoặc migration. Không thêm thư viện bên thứ ba.

## Ranh giới trách nhiệm

| Phần | Tổ chức sau thay đổi |
| --- | --- |
| Backend | Giữ `features/<feature>/{api,dto,domain,repository,service,mapper}` theo nhu cầu module; `common` cho hạ tầng chung |
| Mobile | Giữ `features/<feature>/{data,presentation}`; không tạo domain/use case rỗng. Secure storage provider chuyển về `core/storage`, localization không còn import lớp network để lấy storage |
| Admin | Các trang auth/users/categories/destinations render UI; hook cùng feature quản lý form, tải dữ liệu và thao tác. HTTP nằm trong `core/*Api.ts` và đi qua session khi gọi backend |
| Dùng chung | `shared/translations/en.json`; Flutter đóng gói bằng package nội bộ `smarttravel_shared`, admin import JSON. Không còn admin import tài nguyên từ nội bộ mobile |

## Các phần đã tách

- Auth: `useAuthForm`; users: `useUsersPage`, `useUserForm`, `UserMobileList`, `UserStatusFields` và helper trình bày.
- Categories: `useCategoriesPage`, `useCategoryForm`, `CategoryFormHeader`; tải/thay dữ liệu conflict nằm trong hook, UI giữ form và panel.
- Destinations: `useDestinationManagement`, `DestinationDetailGallery`; geocoding chuyển khỏi utility UI sang `core/geocodingApi.ts`, timeout bao phủ cả đọc body, hỗ trợ hủy và không tự retry.
- Ngôn ngữ hồ sơ: `updateProfileLanguage` trong `core/authApi.ts`; component chọn ngôn ngữ giữ pending/error và kiểm tra phiên trước khi áp dụng kết quả.
- Sidebar: cấu hình menu, thẻ tài khoản và hộp đăng xuất thành các phần riêng. `Icons.tsx` giữ public export, SVG chia thành nhóm travel/account/actions.
- `style.css` và CSS users/destinations thành các file entry import theo thứ tự cũ; quy tắc đặt tại feature hoặc `styles/` theo phạm vi. Không đổi selector hay chủ động đổi thiết kế trong đợt này.

Các hook chỉ trả trạng thái và hành động mà view cần. Type import giữa hook/view không tạo phụ thuộc runtime vòng. Các đường import công khai icon/storage được giữ tương thích để tránh thay lan rộng.

## Kiểm kê và kiểm chứng

Kiểm kê mã main sau thay đổi: backend **143 Java**, mobile **123 Dart**, admin **121 TS/TSX/CSS**. Không file nào vượt 300 dòng; package Java khớp thư mục. Giới hạn dòng là hỗ trợ đọc mã, không thay đánh giá trách nhiệm của module.

Admin: TypeScript/Vite production build đạt; **42 test đạt**, gồm 5 ca render React cho xác thực, bảng users/mobile list và guard tài khoản hiện tại, form category/user, gallery địa điểm và sidebar; test API cập nhật ngôn ngữ, geocoding timeout/HTTP/rỗng và các hồi quy cũ. Log `.tmp-structure-admin-tests.log`, `.tmp-structure-admin-build.log` tại gốc repository.

Browser automation không truy cập được dev server local, nên chưa có bằng chứng click-through hoặc ảnh giao diện sau tách component. Render test chỉ kiểm tra markup, không thay kiểm tra CSS, focus, sự kiện hoặc API/DB thật. Chưa build/cài APK mới hoặc nghiệm thu native trong đợt cấu trúc. Backend không thay mã nên không chạy lại `mvn test`; kết quả backend trước đó xem báo cáo SMTP.

Mobile: `flutter analyze` sạch, **88 test đạt**; `flutter build bundle --debug --no-pub` thành công và xác nhận có `build/flutter_assets/packages/smarttravel_shared/translations/en.json`. Test mới đọc dictionary qua `rootBundle` bằng khóa package. Log `.tmp-structure-analyze.log`, `.tmp-structure-mobile-tests.log`, `.tmp-structure-mobile-bundle.log`; lệnh bundle thành công không in nội dung ra log, trạng thái trả về và file đầu ra đã được kiểm tra. Lượt test trước gián đoạn vì ổ C hết chỗ cho file tạm; lượt đạt dùng TEMP/TMP tại `mobile/build/structure-tmp` trên D, concurrency 2. Xem [runbook](../../development/testing-runbook.md).
