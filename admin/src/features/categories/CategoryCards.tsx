import { t } from '../../core/language';
import { PencilIcon, TrashIcon } from '../../components/Icons';
import { resolveImageUrl, type Category } from '../../core/categoryApi';
import { renderCategoryIcon } from './categoryIcons';

interface Props {
  categories: Category[];
  togglingId: number | null;
  onToggle: (category: Category) => void;
  onEdit: (category: Category) => void;
  onDelete: (category: Category) => void;
}

export function CategoryCards({ categories, togglingId, onToggle, onEdit, onDelete }: Props) {
  return <>
          {categories.map((cat) => {
            const hasImage = Boolean(cat.imageUrl);
            const imageSrc = resolveImageUrl(cat.imageUrl);
            const color = cat.colorHex || '#0077B6';
            const isToggling = togglingId === cat.id;

            return (
              <div key={cat.id} className="category-card">
                <div
                  style={{
                    height: hasImage ? '96px' : '54px',
                    position: 'relative',
                    backgroundColor: hasImage ? '#0F172A' : '#edf4f7',
                    backgroundImage: hasImage
                      ? `url(${imageSrc})`
                      : 'none',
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
                      borderRadius: '6px',
                      backgroundColor: cat.status === 'ACTIVE' ? '#15803D' : '#334155',
                      color: '#FFFFFF',
                      fontSize: '0.6875rem',
                      fontWeight: 700,
                      letterSpacing: '0.025em',
                      boxShadow: '0 1px 3px rgba(0,0,0,0.3)',
                    }}
                  >
                    {cat.status === 'ACTIVE' ? t('Hoạt động') : t('Tạm ẩn')}
                  </div>

                  <div
                    style={{
                      position: 'absolute',
                      top: '0.75rem',
                      left: '0.75rem',
                      padding: '0.25rem 0.5rem',
                      borderRadius: '0.375rem',
                      backgroundColor: 'rgba(15, 23, 42, 0.75)',
                      backdropFilter: 'blur(4px)',
                      color: '#FFFFFF',
                      fontSize: '0.6875rem',
                      fontWeight: 600,
                    }}
                  >{t("Thứ tự: #")}{cat.displayOrder}
                  </div>
                </div>

                <div style={{ padding: '1.25rem', flex: 1, display: 'flex', flexDirection: 'column' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.75rem' }}>
                    <div
                      style={{
                        width: '2.75rem',
                        height: '2.75rem',
                        borderRadius: '0.75rem',
                        backgroundColor: `${color}18`,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      {renderCategoryIcon(cat.icon, color, 24)}
                    </div>
                    <div style={{ overflow: 'hidden' }}>
                      <h3
                        style={{
                          margin: 0,
                          fontSize: '1.0625rem',
                          fontWeight: 700,
                          color: '#0F172A',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                        }}
                      >
                        {cat.name}
                      </h3>
                      <div
                        style={{
                          fontSize: '0.75rem',
                          color: '#64748B',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                        }}
                      >
                        {cat.nameEn || cat.name}
                      </div>
                    </div>
                  </div>

                  <p
                    style={{
                      fontSize: '0.8125rem',
                      color: '#475569',
                      lineHeight: 1.5,
                      margin: '0 0 1rem 0',
                      flex: 1,
                      display: '-webkit-box',
                      WebkitLineClamp: 3,
                      WebkitBoxOrient: 'vertical',
                      overflow: 'hidden',
                    }}
                  >
                    {cat.description || t('Chưa có thông tin mô tả giới thiệu cho danh mục này.')}
                  </p>

                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '0.625rem 0',
                      borderTop: '1px solid #F1F5F9',
                      borderBottom: '1px solid #F1F5F9',
                      marginBottom: '1rem',
                      fontSize: '0.75rem',
                    }}
                  >
                    <span
                      style={{
                        padding: '0.2rem 0.5rem',
                        borderRadius: '0.25rem',
                        backgroundColor: '#F1F5F9',
                        fontWeight: 700,
                        color: '#475569',
                        fontFamily: 'monospace',
                      }}
                    >
                      {cat.code}
                    </span>
                    <span style={{ color: '#0077B6', fontWeight: 600 }}>
                      {cat.destinationsCount} địa điểm liên kết
                    </span>
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '0.5rem',
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => onToggle(cat)}
                      disabled={isToggling}
                      title={cat.status === 'ACTIVE' ? 'Tạm ẩn danh mục' : t('Kích hoạt danh mục')}
                      style={{
                        flex: 1,
                        padding: '0.5rem',
                        borderRadius: '0.5rem',
                        border: '1px solid #E2E8F0',
                        backgroundColor: cat.status === 'ACTIVE' ? '#F0FDF4' : '#F8FAFC',
                        color: cat.status === 'ACTIVE' ? '#166534' : '#475569',
                        fontSize: '0.75rem',
                        fontWeight: 600,
                        cursor: isToggling ? 'not-allowed' : 'pointer',
                        opacity: isToggling ? 0.6 : 1,
                        minHeight: '44px',
                      }}
                    >
                      {isToggling
                        ? 'Đang đổi...'
                        : cat.status === 'ACTIVE'
                        ? 'Đang hoạt động'
                        : t('Tạm ẩn')}
                    </button>

                    <button
                      type="button"
                      onClick={() => onEdit(cat)}
                      title={t("Chỉnh sửa danh mục")}
                      style={{
                        padding: '0.5rem 0.75rem',
                        borderRadius: '0.5rem',
                        border: '1px solid #CBD5E1',
                        backgroundColor: '#FFFFFF',
                        color: '#334155',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        minHeight: '44px',
                        minWidth: '44px',
                      }}
                    >
                      <PencilIcon size={16} />
                    </button>

                    <button
                      type="button"
                      onClick={() => onDelete(cat)}
                       title={t("Ẩn danh mục, giữ dữ liệu liên quan")}
                      style={{
                        padding: '0.5rem 0.75rem',
                        borderRadius: '0.5rem',
                        border: '1px solid #FCA5A5',
                        backgroundColor: '#FEF2F2',
                        color: '#DC2626',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        minHeight: '44px',
                        minWidth: '44px',
                      }}
                    >
                      <TrashIcon size={16} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
  </>;
}
