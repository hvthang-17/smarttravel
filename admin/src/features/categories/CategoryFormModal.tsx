import { CatalogConflictPanel } from '../../components/CatalogConflictPanel';
import { t } from '../../core/language';
import { useDialogFocus } from '../../components/useDialogFocus';
import { CategoryAppearanceFields } from './CategoryAppearanceFields';
import { CategoryImageField } from './CategoryImageField';
import { CategoryPreview } from './CategoryPreview';
import { CategoryFormHeader } from './CategoryFormHeader';
import React from 'react';
import { useCategoryForm } from './useCategoryForm';
import { CATALOG_CODES } from '../destinations/catalogContract';
import {
  RefreshCwIcon,
} from '../../components/Icons';
import {
  Category,
} from '../../core/categoryApi';

export interface CategoryFormModalProps {
  isOpen: boolean;
  category?: Category | null;
  onClose: () => void;
  onSuccess: (savedCategory: Category, isEdit: boolean) => void;
}

/**
 * Tự động tạo mã code chuẩn (UPPERCASE, không dấu, phân tách bằng dấu gạch dưới)
 */
export function generateCategoryCode(name: string): string {
  if (!name) return '';
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd')
    .replace(/[^a-zA-Z0-9\s_]/g, '')
    .trim()
    .toUpperCase()
    .replace(/\s+/g, '_');
}

export const CategoryFormModal: React.FC<CategoryFormModalProps> = ({
  isOpen,
  category,
  onClose,
  onSuccess,
}) => {
  const {
    loadConflict, replaceConflict, isEdit, conflict, name,
    nameEn, setNameEn, code, description, setDescription,
    selectedIcon, setSelectedIcon, colorHex, setColorHex, displayOrder,
    setDisplayOrder, status, setStatus, previewUrl, isUploading,
    errorMessage, fileInputRef, nameInputRef, handleNameChange, handleCodeChange,
    handleFileChange, handleRemoveImage, handleSubmit,
  } = useCategoryForm({ isOpen, category, onClose, onSuccess });
  const dialogRef = useDialogFocus(isOpen);

  if (!isOpen) return null;

  return (
    <div
      className="category-modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isUploading) {
          onClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="category-form-modal-title"
        ref={dialogRef} className="category-modal-dialog"
      >
        <CategoryFormHeader isEdit={isEdit} colorHex={colorHex} category={category}
          isUploading={isUploading} onClose={onClose} />

        <div className="category-modal-body">
          <form id="category-modal-form" onSubmit={handleSubmit} style={{ minWidth: 0 }}>
            {conflict && category && <CatalogConflictPanel
              load={loadConflict}
              describe={value => ({ 'Tên danh mục': value.name, 'Mô tả': value.description ?? '', 'Trạng thái': value.status })}
              replace={replaceConflict} />}
            {errorMessage && (
              <div
                style={{
                  marginBottom: '1rem',
                  padding: '0.75rem 1rem',
                  borderRadius: '0.5rem',
                  backgroundColor: '#FEF2F2',
                  border: '1px solid #FCA5A5',
                  color: '#991B1B',
                  fontSize: '0.875rem',
                }}
              >
                {errorMessage}
              </div>
            )}

            <div className="category-modal-form-row">
              <div>
                <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, color: '#1E293B', marginBottom: '0.375rem' }}>{t("Tên danh mục (Tiếng Việt)")} <span style={{ color: '#EF4444' }}>*</span>
                </label>
                <input
                  ref={nameInputRef}
                  type="text"
                  required
                  value={name}
                  onChange={(e) => handleNameChange(e.target.value)}
                  placeholder={t("VD: Biển & Thiên nhiên")}
                  className="category-input"
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, color: '#1E293B', marginBottom: '0.375rem' }}>{t("Tên tiếng Anh (English)")} </label>
                <input
                  type="text"
                  value={nameEn}
                  onChange={(e) => setNameEn(e.target.value)}
                  placeholder="VD: Beach & Nature"
                  className="category-input"
                />
              </div>
            </div>

            <div className="category-modal-form-row">
              <div>
                <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, color: '#1E293B', marginBottom: '0.375rem' }}>
                  {isEdit ? 'Mã hệ thống (Không thay đổi)' : t('Mã hệ thống (Code)')}
                </label>
                <select
                  disabled={isEdit}
                  value={code}
                  onChange={(e) => handleCodeChange(e.target.value)}
                  className="category-input"
                  style={{ fontWeight: 600 }}
                >
                  <option value="">{t("Chọn mã danh mục")}</option>
                  {isEdit && !(CATALOG_CODES as readonly string[]).includes(code) && <option value={code}>{code} (ngoài phạm vi)</option>}
                  {CATALOG_CODES.map(value => <option key={value} value={value}>{value}</option>)}
                </select>
                {!isEdit && (
                  <span style={{ fontSize: '0.75rem', color: '#64748B' }}>{t("Mã cố định theo phạm vi đề tài. Nếu đã có mã, hãy sửa hoặc khôi phục danh mục hiện có.")} </span>
                )}
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, color: '#1E293B', marginBottom: '0.375rem' }}>{t("Thứ tự hiển thị")} </label>
                <input
                  type="number"
                  min="0"
                  value={displayOrder}
                  onChange={(e) => setDisplayOrder(parseInt(e.target.value) || 0)}
                  className="category-input"
                />
              </div>
            </div>

            <div style={{ marginBottom: '1rem' }}>
              <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, color: '#1E293B', marginBottom: '0.375rem' }}>{t("Mô tả giới thiệu")} </label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={t("Giới thiệu tóm tắt nét đặc trưng của nhóm danh mục này tại Đà Nẵng...")}
                className="category-textarea"
                style={{ resize: 'vertical' }}
              />
            </div>

            <CategoryAppearanceFields selectedIcon={selectedIcon} colorHex={colorHex}
              setSelectedIcon={setSelectedIcon} setColorHex={setColorHex} />
            <CategoryImageField inputRef={fileInputRef} previewUrl={previewUrl}
              onChange={handleFileChange} onRemove={handleRemoveImage} />


            <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem', marginBottom: '1.25rem' }}>
              <label style={{ fontSize: '0.875rem', fontWeight: 600, color: '#1E293B' }}>{t("Trạng thái:")} </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', fontSize: '0.875rem' }}>
                <input
                  type="radio"
                  name="modal-status"
                  value="ACTIVE"
                  checked={status === 'ACTIVE'}
                  onChange={() => setStatus('ACTIVE')}
                />
                <span style={{ color: '#166534', fontWeight: 600 }}>{t("Hoạt động")}</span>
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', fontSize: '0.875rem' }}>
                <input
                  type="radio"
                  name="modal-status"
                  value="INACTIVE"
                  checked={status === 'INACTIVE'}
                  onChange={() => setStatus('INACTIVE')}
                />
                <span style={{ color: '#475569', fontWeight: 600 }}>{t("Ẩn")}</span>
              </label>
            </div>
          </form>

          <CategoryPreview category={category} name={name} nameEn={nameEn} code={code} status={status}
            colorHex={colorHex} selectedIcon={selectedIcon} previewUrl={previewUrl} description={description} />
        </div>

        <div className="category-modal-footer">
          <button
            type="button"
            onClick={onClose}
            disabled={isUploading}
            style={{
              padding: '0.625rem 1.25rem',
              borderRadius: '0.5rem',
              border: '1px solid #CBD5E1',
              backgroundColor: '#FFFFFF',
              color: '#475569',
              fontSize: '0.875rem',
              fontWeight: 600,
              cursor: 'pointer',
              minHeight: '44px',
            }}
          >{t("Hủy bỏ")} </button>
          {/* WCAG AA Button: Solid #005F92 (6.88:1) when uploading instead of faded opacity */}
          <button
            type="submit"
            form="category-modal-form"
            disabled={isUploading}
            style={{
              padding: '0.625rem 1.5rem',
              borderRadius: '0.5rem',
              border: 'none',
              backgroundColor: isUploading ? '#005F92' : '#0077B6',
              color: '#FFFFFF',
              fontSize: '0.875rem',
              fontWeight: 600,
              cursor: isUploading ? 'not-allowed' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              minHeight: '44px',
            }}
          >
            {isUploading && <RefreshCwIcon size={16} color="#FFFFFF" />}
            <span>
              {isUploading
                ? (isEdit ? 'Đang cập nhật...' : t('Đang lưu trữ dữ liệu...'))
                : (isEdit ? 'Cập nhật thay đổi' : t('Lưu danh mục'))}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
