import { useSyncExternalStore } from 'react';
import english from '../../../mobile/assets/translations/en.json';

export type Language = 'vi' | 'en';
let language: Language = 'vi';
const listeners = new Set<() => void>();
const adminEnglish: Record<string, string> = {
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
  if (language === value) return;
  language = value;
  for (const listener of listeners) listener();
}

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
  const days: Record<string, string> = { T2: 'Mon', T3: 'Tue', T4: 'Wed', T5: 'Thu', T6: 'Fri', T7: 'Sat', CN: 'Sun' };
  return text.replace(/\b(T[2-7]|CN)\b/g, day => days[day])
    .replace(/\blượt\b/g, 'reviews')
    .replace(/^Từ /, 'From ').replace(/^Tối đa /, 'Up to ');
}

export function localizedText(vietnamese: string, english?: string | null): string {
  return language === 'en' && english?.trim() ? english : vietnamese;
}
