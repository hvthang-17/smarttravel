import { t } from '../../core/language';
import { TagIcon } from '../../components/Icons';
import type { Category } from '../../core/categoryApi';
import { CategoryCards } from './CategoryCards';

interface Props {
  categories: Category[];
  isLoading: boolean;
  errorMessage: string | null;
  isFiltered: boolean;
  onAdd: () => void;
  onReset: () => void;
  togglingId: number | null;
  onToggle: (category: Category) => void;
  onEdit: (category: Category) => void;
  onDelete: (category: Category) => void;
}

export function CategoryGrid({ categories, isLoading, errorMessage, isFiltered, onAdd, onReset, togglingId, onToggle, onEdit, onDelete }: Props) {
  return <>
      {isLoading ? (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 300px), 1fr))',
            gap: '1.5rem',
          }}
        >
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="category-skeleton-card">
              <div className="skeleton-pulse" style={{ height: '140px' }} />
              <div style={{ padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
                  <div className="skeleton-pulse" style={{ width: '44px', height: '44px', borderRadius: '12px' }} />
                  <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    <div className="skeleton-pulse" style={{ height: '18px', width: '70%', borderRadius: '4px' }} />
                    <div className="skeleton-pulse" style={{ height: '12px', width: '40%', borderRadius: '4px' }} />
                  </div>
                </div>
                <div className="skeleton-pulse" style={{ height: '36px', width: '100%', borderRadius: '4px' }} />
                <div className="skeleton-pulse" style={{ height: '28px', width: '100%', borderRadius: '6px', marginTop: '0.5rem' }} />
              </div>
            </div>
          ))}
        </div>
      ) : errorMessage ? null : categories.length === 0 ? (
        /* Empty State (R-27) */
        <div className="category-empty-state">
          <div
            style={{
              width: '3.5rem',
              height: '3.5rem',
              borderRadius: '6px',
              backgroundColor: '#F1F5F9',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 1rem auto',
            }}
          >
            <TagIcon size={28} color="#94A3B8" />
          </div>
          <h3 style={{ fontSize: '1.125rem', fontWeight: 600, color: '#0F172A', margin: '0 0 0.5rem 0' }}>
            {isFiltered ? 'Không tìm thấy danh mục phù hợp' : t('Chưa có danh mục nào được khởi tạo')}
          </h3>
          <p style={{ fontSize: '0.875rem', color: '#64748B', margin: '0 0 1.25rem 0', maxWidth: '420px', marginLeft: 'auto', marginRight: 'auto' }}>
            {isFiltered
              ? 'Thử điều chỉnh từ khóa tìm kiếm hoặc bấm nút "Đặt lại bộ lọc" bên dưới để xem toàn bộ danh mục.'
              : t('Hãy bắt đầu phân loại các điểm tham quan Đà Nẵng bằng cách tạo mới danh mục đầu tiên.')}
          </p>
          {isFiltered ? (
            <button
              type="button"
              onClick={onReset}
              style={{
                padding: '8px 16px',
                borderRadius: '8px',
                border: '1px solid #CBD5E1',
                backgroundColor: '#FFFFFF',
                color: '#334155',
                fontSize: '13px',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >{t("Đặt lại bộ lọc")} </button>
          ) : (
            <button
              type="button"
              onClick={onAdd}
              style={{
                padding: '8px 16px',
                borderRadius: '8px',
                border: 'none',
                backgroundColor: '#0077B6',
                color: '#FFFFFF',
                fontSize: '13.5px',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >{t("Thêm danh mục mới")} </button>
          )}
        </div>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 300px), 1fr))',
            gap: '1.5rem',
          }}
        >
          <CategoryCards categories={categories} togglingId={togglingId}
            onEdit={onEdit} onDelete={onDelete} onToggle={onToggle} />
        </div>
      )}
  </>;
}
