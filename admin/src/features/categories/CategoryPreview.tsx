import { t } from '../../core/language';
import type { Category } from '../../core/categoryApi';
import { renderCategoryIcon } from './categoryIcons';

interface Props {
  category?: Category | null;
  name: string;
  nameEn: string;
  code: string;
  status: 'ACTIVE' | 'INACTIVE';
  colorHex: string;
  selectedIcon: string;
  previewUrl: string | null;
  description: string;
}

export function CategoryPreview({ category, name, nameEn, code, status, colorHex, selectedIcon, previewUrl, description }: Props) {
  const isEdit = Boolean(category);
  return (
          <div className="category-live-preview-col">
            <div style={{ fontSize: '0.875rem', fontWeight: 600, color: '#475569', marginBottom: '0.75rem' }}>{t("Mô phỏng hiển thị thực tế (Live Preview):")} </div>

            <div
              style={{
                borderRadius: '1rem',
                border: '1px solid #E2E8F0',
                backgroundColor: '#FFFFFF',
                boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.05)',
                overflow: 'hidden',
                transition: 'all 0.2s ease',
              }}
            >
              <div
                style={{
                  height: '130px',
                  position: 'relative',
                  backgroundColor: previewUrl ? '#0F172A' : colorHex,
                  backgroundImage: previewUrl
                    ? `url(${previewUrl})`
                    : `linear-gradient(135deg, ${colorHex} 0%, #0F172A 100%)`,
                  backgroundSize: 'cover',
                  backgroundPosition: 'center',
                }}
              >
                <div
                  style={{
                    position: 'absolute',
                    top: '0.75rem',
                    right: '0.75rem',
                    padding: '0.25rem 0.625rem',
                    borderRadius: '9999px',
                    backgroundColor: status === 'ACTIVE' ? '#15803D' : '#334155',
                    color: '#FFFFFF',
                    fontSize: '0.6875rem',
                    fontWeight: 700,
                    letterSpacing: '0.025em',
                    boxShadow: '0 1px 3px rgba(0,0,0,0.3)',
                  }}
                >
                  {status === 'ACTIVE' ? 'HOẠT ĐỘNG' : t('TẠM ẨN')}
                </div>
              </div>

              <div style={{ padding: '1.25rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.75rem' }}>
                  <div
                    style={{
                      width: '2.75rem',
                      height: '2.75rem',
                      borderRadius: '0.75rem',
                      backgroundColor: `${colorHex}18`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    {renderCategoryIcon(selectedIcon, colorHex, 24)}
                  </div>
                  <div>
                    <h3 style={{ margin: 0, fontSize: '1.0625rem', fontWeight: 700, color: '#0F172A' }}>
                      {name || t('Tên danh mục')}
                    </h3>
                    <div style={{ fontSize: '0.75rem', color: '#64748B' }}>
                      {nameEn || 'English Category Name'}
                    </div>
                  </div>
                </div>

                <p
                  style={{
                    fontSize: '0.8125rem',
                    color: '#475569',
                    lineHeight: 1.5,
                    margin: '0 0 1rem 0',
                    minHeight: '2.5rem',
                  }}
                >
                  {description || t('Chưa có mô tả tóm tắt cho nhóm danh mục địa điểm này.')}
                </p>

                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    paddingTop: '0.75rem',
                    borderTop: '1px solid #F1F5F9',
                    fontSize: '0.75rem',
                  }}
                >
                  <span
                    style={{
                      padding: '0.25rem 0.5rem',
                      borderRadius: '0.375rem',
                      backgroundColor: '#F1F5F9',
                      fontWeight: 700,
                      color: '#475569',
                      fontFamily: 'monospace',
                    }}
                  >
                    {code || (isEdit ? category?.code : t('Chưa chọn mã'))}
                  </span>
                  <span style={{ color: '#0077B6', fontWeight: 600 }}>
                    {isEdit ? `${category?.destinationsCount || 0} địa điểm liên kết` : t('0 địa điểm liên kết')}
                  </span>
                </div>
              </div>
            </div>
          </div>
  );
}
