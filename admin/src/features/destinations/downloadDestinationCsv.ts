import { fetchDestinations, type FetchDestinationsOptions } from '../../core/api';
import { t } from '../../core/language';
import { destinationCsvRow } from './destinationContract';

export async function downloadDestinationCsv(filters: Omit<FetchDestinationsOptions, 'page' | 'size'>, total: number): Promise<boolean> {
  const rows: string[] = [];
  const size = 100;
  const pages = Math.ceil(total / size);
  for (let page = 0; page < pages; page++) {
    const data = await fetchDestinations({
      ...filters,
      page,
      size,
    });
    rows.push(...data.items.map(destinationCsvRow));
    if (!data.hasNext) break;
  }
  if (rows.length === 0) return false;
  const headers = [t('ID,Tên địa điểm,Danh mục,Địa chỉ,Vĩ độ,Kinh độ,Giờ mở cửa,Số điện thoại,Website,Giá thấp nhất (VNĐ),Giá cao nhất (VNĐ),Đánh giá,Lượt đánh giá,Trạng thái')];
  const csvContent = '\uFEFF' + headers.concat(rows).join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `smarttravel_danang_destinations_${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(url);
  return true;
}
