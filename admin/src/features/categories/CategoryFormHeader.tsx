import { t } from '../../core/language';
import { XIcon, PencilIcon, PlusIcon } from '../../components/Icons';
import type { Category } from '../../core/categoryApi';

interface Props {
  isEdit: boolean; colorHex: string; category?: Category | null;
  isUploading: boolean; onClose: () => void;
}

export function CategoryFormHeader({ isEdit, colorHex, category, isUploading, onClose }: Props) {
  return (
        <div className="category-modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', minWidth: 0, flex: 1 }}>
            <div
              style={{
                width: '2.5rem',
                height: '2.5rem',
                borderRadius: '0.5rem',
                backgroundColor: isEdit ? `${colorHex}20` : '#E0F2FE',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              {isEdit ? (
                <PencilIcon size={20} color={colorHex || '#0077B6'} />
              ) : (
                <PlusIcon size={20} color="#0077B6" />
              )}
            </div>
            <div style={{ minWidth: 0 }}>
              <h2
                id="category-form-modal-title"
                style={{
                  fontSize: '1.125rem',
                  fontWeight: 700,
                  color: '#0F172A',
                  margin: 0,
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {isEdit ? `Cập nhật danh mục: ${category?.name}` : t('Thêm danh mục địa điểm mới')}
              </h2>
              <p
                style={{
                  fontSize: '0.8125rem',
                  color: '#64748B',
                  margin: 0,
                  marginTop: '0.125rem',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {isEdit
                  ? `Mã định danh hệ thống: ${category?.code} (ID: #${category?.id})`
                  : t('Cấu hình trực quan mã icon, màu sắc và tải ảnh đại diện từ thiết bị')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isUploading}
            aria-label={t("Đóng cửa sổ")}
            style={{
              padding: '0.5rem',
              borderRadius: '0.5rem',
              border: 'none',
              backgroundColor: 'transparent',
              cursor: 'pointer',
              color: '#64748B',
              minWidth: '44px',
              minHeight: '44px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <XIcon size={20} />
          </button>
        </div>
  );
}
