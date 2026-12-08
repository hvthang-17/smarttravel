import { t } from '../../core/language';
import { TagIcon, CheckCircleIcon, EyeOffIcon, MapPinIcon } from '../../components/Icons';

interface Props {
  totalCount: number | null;
  activeCount: number | null;
  inactiveCount: number | null;
  totalDestinations: number | null;
}

export function CategoryStats({ totalCount, activeCount, inactiveCount, totalDestinations }: Props) {
  return (
    <div className="category-stats-grid">
      <div className="category-stat-card">
        <div className="category-stat-icon-box" style={{ backgroundColor: '#e0f2fe' }}>
          <TagIcon size={22} color="#0077b6" />
        </div>
        <div>
          <div className="category-stat-value" style={{ color: '#0f172a' }}>
            {totalCount?.toLocaleString('vi-VN') ?? '—'}
          </div>
          <div className="category-stat-label">{t("Tổng số danh mục")}</div>
        </div>
      </div>

      <div className="category-stat-card">
        <div className="category-stat-icon-box" style={{ backgroundColor: '#ecfdf5' }}>
          <CheckCircleIcon size={22} color="#059669" />
        </div>
        <div>
          <div className="category-stat-value" style={{ color: '#166534' }}>
            {activeCount?.toLocaleString('vi-VN') ?? '—'}
          </div>
          <div className="category-stat-label">{t("Đang hoạt động")}</div>
        </div>
      </div>

      <div className="category-stat-card">
        <div className="category-stat-icon-box" style={{ backgroundColor: '#f1f5f9' }}>
          <EyeOffIcon size={22} color="#64748b" />
        </div>
        <div>
          <div className="category-stat-value" style={{ color: '#475569' }}>
            {inactiveCount?.toLocaleString('vi-VN') ?? '—'}
          </div>
          <div className="category-stat-label">{t("Tạm ẩn")}</div>
        </div>
      </div>

      <div className="category-stat-card">
        <div className="category-stat-icon-box" style={{ backgroundColor: '#f3e8ff' }}>
          <MapPinIcon size={22} color="#7c3aed" />
        </div>
        <div>
          <div className="category-stat-value" style={{ color: '#7c3aed' }}>
            {totalDestinations?.toLocaleString('vi-VN') ?? '—'}
          </div>
          <div className="category-stat-label">{t("Tổng địa điểm liên kết")}</div>
        </div>
      </div>
    </div>
  );
}
