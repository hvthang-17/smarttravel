import { useSyncExternalStore } from 'react';
import english from '../../../shared/translations/en.json';

export type Language = 'vi' | 'en';
const LANGUAGE_KEY = 'smarttravel_admin_language';
function storedLanguage(): Language {
  try { return localStorage.getItem(LANGUAGE_KEY) === 'en' ? 'en' : 'vi'; }
  catch { return 'vi'; }
}
let language: Language = storedLanguage();
const listeners = new Set<() => void>();
const adminEnglish: Record<string, string> = {
  'Mở rộng thanh điều hướng (Sidebar)': 'Expand navigation',
  'Mở rộng thanh điều hướng': 'Expand navigation',
  'Không tải được danh sách địa điểm': 'Could not load places',
  'Không tải được thống kê địa điểm': 'Could not load destination statistics',
  'Không thể đổi trạng thái địa điểm': 'Could not change the place status',
  'Không thể xác thực tài khoản': 'Could not authenticate the account',
  'Phiên đăng nhập không hợp lệ': 'Invalid session',
  'Không thể xác minh phiên đăng nhập': 'Could not verify the session',
  'Không tải được dữ liệu.': 'Could not load data.',
  'Không thể tải đánh giá.': 'Could not load reviews.',
  'Kết nối quá thời gian. Hãy thử lại.': 'The connection timed out. Please try again.',
  'Không thể kết nối máy chủ. Kiểm tra mạng rồi thử lại.': 'Cannot reach the server. Check your connection and try again.',
  'Đăng ký': 'Registration',
  'Tạm ẩn danh mục': 'Hide category',
  'Đang đổi...': 'Changing...',
  'Mô tả': 'Description',
  'Mã hệ thống (Không thay đổi)': 'System code (cannot be changed)',
  'Đang cập nhật...': 'Updating...',
  'Cập nhật thay đổi': 'Save changes',
  'Không tìm thấy danh mục phù hợp': 'No matching categories',
  'Thử điều chỉnh từ khóa tìm kiếm hoặc bấm nút "Đặt lại bộ lọc" bên dưới để xem toàn bộ danh mục.': 'Change your search or use Reset filters below to see all categories.',
  'HOẠT ĐỘNG': 'ACTIVE',
  'Đang ẩn...': 'Hiding...',
  'Chỉ dùng BEACH, FOOD, CULTURE, CHECKIN, CAFE hoặc NIGHTLIFE. HOTEL đã bỏ khỏi phạm vi.': 'Use BEACH, FOOD, CULTURE, CHECKIN, CAFE or NIGHTLIFE. HOTEL is no longer supported.',
  'Đường dẫn ảnh không được quá 500 ký tự.': 'Image URLs must not exceed 500 characters.',
  'Ảnh phải là URL HTTP(S) hoặc ảnh đã tải lên.': 'Use an HTTP(S) image URL or an uploaded image.',
  'Ảnh phụ không được trống hoặc trùng nhau.': 'Gallery images must not be empty or duplicated.',
  'Chọn 1–10 ảnh, tổng dung lượng tối đa 25MB.': 'Choose 1–10 images with a total size of up to 25MB.',
  'Mỗi ảnh phải là PNG, JPG hoặc GIF, dung lượng từ 1 byte đến 5MB.': 'Each image must be PNG, JPG or GIF, between 1 byte and 5MB.',
  'Nghỉ dưỡng & Khách sạn': 'Resorts & hotels',
  'Lịch hoạt động phải đủ 7 ngày.': 'The opening schedule must cover all 7 days.',
  'Vui lòng chọn danh mục đang hoạt động trong phạm vi đề tài.': 'Choose an active supported category.',
  'Tên địa điểm phải có từ 1 đến 180 ký tự.': 'Place names must contain 1–180 characters.',
  'Tên tiếng Anh không được quá 180 ký tự.': 'English names must not exceed 180 characters.',
  'Lý do tiêu biểu không được quá 240 ký tự.': 'The featured reason must not exceed 240 characters.',
  'Vui lòng nhập đầy đủ tọa độ địa điểm.': 'Enter both place coordinates.',
  'Giá tối thiểu': 'Minimum price',
  'Giá tối đa': 'Maximum price',
  'Giá tối đa phải lớn hơn hoặc bằng giá tối thiểu.': 'The maximum price must be at least the minimum price.',
  'Điểm Google Maps chỉ có tối đa một chữ số thập phân.': 'Google Maps ratings allow up to one decimal place.',
  'Ảnh chính': 'Cover image',
  'Tọa độ': 'Coordinates',
  'Đang tải ảnh...': 'Uploading images...',
  'Tạo địa điểm': 'Create place',
  'Mở cửa': 'Open',
  'mở cửa': 'open',
  'Chưa có ID': 'No ID',
  'chính': 'cover',
  'Chưa có dữ liệu giá': 'No price data',
  'Đang xóa...': 'Deleting...',
  'Tạo tài khoản người dùng mới': 'Create a user account',
  'Thêm tài khoản vào cơ sở dữ liệu và cấp quyền truy cập': 'Create an account and grant access',
  'Mật khẩu khởi tạo ': 'Initial password ',
  'Đang tạo...': 'Creating...',
  'Không thể tự khóa tài khoản của bạn': 'You cannot lock your own account',
  'Mở khóa tài khoản': 'Unlock account',
  'Không thể tự xóa tài khoản của bạn': 'You cannot delete your own account',
  'Toàn quyền quản trị hệ thống: Thêm, sửa, xóa địa điểm, quản trị người dùng và nhật ký kiểm toán.': 'Full administration access: manage places, users and audit logs.',
  'Vai trò cũ chưa được cấp quyền quản trị trong phiên bản hiện tại.': 'This legacy role has no administration access in this version.',
  'Người dùng thông thường: Tài khoản trải nghiệm, không có quyền can thiệp vào các cài đặt quản trị.': 'Standard user: access to travel features without administration permissions.',
  'Dữ liệu catalog đã thay đổi. Bản sửa của bạn vẫn được giữ.': 'Catalog data has changed. Your changes are kept.',
  'Đối chiếu dữ liệu mới': 'Compare current data',
  'Bản sửa của bạn vẫn được giữ. Xem dữ liệu hiện tại trước khi quyết định tải lại.': 'Your changes are kept. Check the current data before choosing to reload.',
  'Xem dữ liệu hiện tại': 'View current data',
  'Bỏ bản sửa và dùng dữ liệu hiện tại?': 'Discard your changes and use the current data?',
  'Tải lại và bỏ bản sửa': 'Reload and discard changes',
  'Không tải được dữ liệu mới': 'Could not load current data',

  'Lý do chọn làm điểm tiêu biểu': 'Why this is a featured place',
  'Để trống nếu không chọn. Chuyến một ngày chỉ ưu tiên điểm này khi phù hợp giờ, sở thích và ngân sách.': 'Leave blank for a regular place. One-day trips prioritize this place only when hours, interests and budget allow.',
  'Theo dõi catalog, tài khoản và hoạt động du lịch trên SmartTravel.': 'Monitor destinations, accounts and travel activity on SmartTravel.',
  'Tra cứu chuyến đi theo chủ chuyến, ngày đi và trạng thái lưu.': 'Find saved trips by owner, travel dates and status.',
  'Tra cứu thay đổi dữ liệu theo người thực hiện, đối tượng và thời gian.': 'Find data changes by actor, entity and date.',
  'Số liệu tại thời điểm tải': 'Figures at the time of loading',
  'Giờ Đà Nẵng': 'Da Nang time',
  'Cập nhật': 'Update',
  'Đổi trạng thái': 'Change status',
  'Kiểm duyệt': 'Moderation',
  'Báo cáo': 'Report',
  'Không đọc được ảnh phụ đã lưu. Thêm ảnh phụ mới để thay thế.': 'Could not read saved gallery images. Add new gallery images to replace them.',
  'Không xuất được CSV': 'Could not export CSV',
  'Vị trí đề xuất': 'Suggested location',
  'Dùng tọa độ này': 'Use these coordinates',
  'Thông tin vị trí đã thay đổi. Hãy tra cứu lại.': 'The location details changed. Search again.',
  'Bỏ đề xuất': 'Dismiss suggestion',
  'Đang tải thống kê địa điểm…': 'Loading destination statistics…',
  'Không tải được thống kê địa điểm.': 'Could not load destination statistics.',
  'Chưa cập nhật được thống kê. Đang hiển thị số liệu lần tải gần nhất.': 'Could not refresh statistics. Showing the last loaded values.',
  'Phạm vi xuất CSV': 'CSV export scope',
  'Tất cả nhật ký': 'All audit records',
  'Bấm Lọc nhật ký để áp dụng thay đổi trước khi xuất.': 'Apply the audit filters before exporting.',
  'Đang xuất…': 'Exporting…',
  'Lỗi xuất CSV': 'CSV export failed',
  'Đã ẩn đánh giá.': 'Review hidden.',
  'Quản trị du lịch Đà Nẵng': 'Da Nang travel administration',
  'Quản lý địa điểm, lịch trình và đánh giá trên SmartTravel.': 'Manage destinations, itineraries and reviews on SmartTravel.',
  'Điều hướng quản trị': 'Admin navigation',
  'Đóng menu': 'Close menu',
  'Đang tải trang quản trị…': 'Loading admin page…',
  'Xem đánh giá bị báo cáo': 'View reported reviews',
  'Trang {page}': 'Page {page}',
  'Đã nhận diện tọa độ: {coordinates}': 'Coordinates detected: {coordinates}',
  'Không kết nối được dịch vụ tra tọa độ. Hãy thử lại.': 'Could not reach the geocoding service. Try again.',
  'Không tìm thấy vị trí khớp với “{query}”. Hãy dán liên kết Google Maps đầy đủ.': 'No location matched “{query}”. Paste the full Google Maps link.',
};

export function setUiLanguage(value: Language) {
  try { localStorage.setItem(LANGUAGE_KEY, value); } catch { /* Keep the in-memory selection when storage is unavailable. */ }
  if (language === value) return;
  language = value;
  for (const listener of listeners) listener();
}

export function uiLocale(): string { return language === 'en' ? 'en-GB' : 'vi-VN'; }

export function useUiLanguage(): Language {
  return useSyncExternalStore(
    listener => { listeners.add(listener); return () => listeners.delete(listener); },
    () => language,
  );
}

export function t(text: string, values?: Record<string, string | number>): string {
  const translated = translate(text);
  return values ? translated.replace(/\{(\w+)\}/g, (match, key: string) =>
    Object.prototype.hasOwnProperty.call(values, key) ? String(values[key]) : match) : translated;
}

function translate(text: string): string {
  if (language !== 'en') return text;
  const exact = adminEnglish[text] ?? (english as Record<string, string>)[text];
  if (exact != null) return exact;
  const bilingual = text.split(' / ');
  if (bilingual.length === 2 && /[À-ỹ]/.test(bilingual[0]) && !/[À-ỹ]/.test(bilingual[1])) return bilingual[1];
  const range = /^(.*) không được quá (\d+) ký tự\.$/.exec(text);
  if (range) return `${translate(range[1])} must not exceed ${range[2]} characters.`;
  const price = /^(Từ|Tối đa) (.*)$/.exec(text);
  if (price) return `${price[1] === 'Từ' ? 'From' : 'Up to'} ${price[2].replace('VNĐ', 'VND')}`;
  const reviews = /^(.*) · (\d+) lượt$/.exec(text);
  if (reviews) return `${translate(reviews[1])} · ${reviews[2]} reviews`;
  const days: Record<string, string> = { T2: 'Mon', T3: 'Tue', T4: 'Wed', T5: 'Thu', T6: 'Fri', T7: 'Sat', CN: 'Sun' };
  return text.replace(/\b(T[2-7]|CN)\b/g, day => days[day])
    .replace(/\blượt\b/g, 'reviews')
    .replace(/^Từ /, 'From ').replace(/^Tối đa /, 'Up to ');
}

export function localizedText(vietnamese: string, english?: string | null): string {
  return language === 'en' && english?.trim() ? english : vietnamese;
}
