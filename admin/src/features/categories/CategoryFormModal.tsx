import { CatalogConflictPanel } from '../../components/CatalogConflictPanel';
import { CatalogConflictError } from '../../core/catalogConflict';
import { t } from '../../core/language';
import { useDialogFocus } from '../../components/useDialogFocus';
import { CategoryAppearanceFields } from './CategoryAppearanceFields';
import { CategoryImageField } from './CategoryImageField';
import { CategoryPreview } from './CategoryPreview';
import React, { useState, useEffect, useRef } from 'react';
import { CATALOG_CODES, requireCatalogCode, validateImageFiles } from '../destinations/catalogContract';
import {
  XIcon,
  PlusIcon,
  PencilIcon,
  RefreshCwIcon,
} from '../../components/Icons';
import {
  Category,
  CreateCategoryPayload,
  UpdateCategoryPayload,
  createCategoryApi,
  updateCategoryApi,
  fetchCategoriesApi,
  uploadCategoryImageApi,
  resolveImageUrl,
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
  const isEdit = Boolean(category);

  const [editVersion, setEditVersion] = useState<number>();
  const [currentImage, setCurrentImage] = useState<string | null>(null);
  const [conflict, setConflict] = useState(false);
  const [name, setName] = useState('');
  const [nameEn, setNameEn] = useState('');
  const [code, setCode] = useState('');
  const [description, setDescription] = useState('');
  const [selectedIcon, setSelectedIcon] = useState('palmtree');
  const [colorHex, setColorHex] = useState('#0077B6');
  const [displayOrder, setDisplayOrder] = useState<number>(1);
  const [status, setStatus] = useState<'ACTIVE' | 'INACTIVE'>('ACTIVE');

  // File upload state
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);
  const dialogRef = useDialogFocus(isOpen);

  // Memory hygiene: Revoke object URL blob when preview changes or unmounts (R-38 / C-4)
  useEffect(() => {
    return () => {
      if (previewUrl && previewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  // Autofocus first input on open (R-32)
  useEffect(() => {
    if (isOpen) {
      const timer = setTimeout(() => {
        nameInputRef.current?.focus();
      }, 60);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  useEffect(() => {
    if (isOpen) {
      setEditVersion(category?.version); setCurrentImage(category?.imageUrl ?? null); setConflict(false);
      if (category) {
        setName(category.name || '');
        setNameEn(category.nameEn || '');
        setCode(category.code || '');
        setDescription(category.description || '');
        setSelectedIcon(category.icon || 'tag');
        setColorHex(category.colorHex || '#0077B6');
        setDisplayOrder(category.displayOrder ?? 0);
        setStatus(category.status || 'ACTIVE');
        setSelectedFile(null);
        setPreviewUrl(category.imageUrl ? resolveImageUrl(category.imageUrl) : null);
      } else {
        setName('');
        setNameEn('');
        setCode('');
        setDescription('');
        setSelectedIcon('palmtree');
        setColorHex('#0077B6');
        setDisplayOrder(1);
        setStatus('ACTIVE');
        setSelectedFile(null);
        setPreviewUrl(null);
      }
      setErrorMessage(null);
    }
  }, [isOpen, category]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen && !isUploading) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isUploading, onClose]);

  const handleNameChange = (val: string) => {
    setName(val);
  };

  const handleCodeChange = (val: string) => {
    const upper = val.toUpperCase().replace(/[^A-Z0-9_]/g, '');
    setCode(upper);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (!['image/png', 'image/jpeg', 'image/gif'].includes(file.type)) {
        setErrorMessage(t('Vui lòng chọn ảnh PNG, JPG hoặc GIF'));
        return;
      }
      if (file.size > 5 * 1024 * 1024) {
        setErrorMessage(t('Kích thước ảnh tối đa cho phép là 5MB'));
        return;
      }
      if (previewUrl && previewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(previewUrl);
      }
      setSelectedFile(file);
      const objUrl = URL.createObjectURL(file);
      setPreviewUrl(objUrl);
      setErrorMessage(null);
    }
  };

  const handleRemoveImage = () => {
    setSelectedFile(null);
    if (previewUrl && previewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(previewUrl);
    }
    setPreviewUrl(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setErrorMessage(t('Vui lòng nhập tên danh mục (Tiếng Việt)'));
      return;
    }

    setIsUploading(true);
    setErrorMessage(null);

    try {
      requireCatalogCode(code);
      if (selectedFile) validateImageFiles([selectedFile]);
      let finalImageUrl = isEdit ? (currentImage || '') : '';

      if (selectedFile) {
        const uploadResult = await uploadCategoryImageApi(selectedFile);
        finalImageUrl = uploadResult.url;
      } else if (isEdit && !previewUrl) {
        finalImageUrl = '';
      }

      if (isEdit && category) {
        const updatePayload: UpdateCategoryPayload = {
          version: editVersion!,
          name: name.trim(),
          nameEn: nameEn.trim() || null,
          description: description.trim() || null,
          imageUrl: finalImageUrl || null,
          icon: selectedIcon,
          colorHex: colorHex,
          displayOrder: Number(displayOrder) || 0,
          status: status,
        };
        const updated = await updateCategoryApi(category.id, updatePayload);
        onSuccess(updated, true);
      } else {
        const createPayload: CreateCategoryPayload = {
          name: name.trim(),
          nameEn: nameEn.trim() || undefined,
          code: code,
          description: description.trim() || undefined,
          imageUrl: finalImageUrl || undefined,
          icon: selectedIcon,
          colorHex: colorHex,
          displayOrder: Number(displayOrder) || 0,
          status: status,
        };
        const created = await createCategoryApi(createPayload);
        onSuccess(created, false);
      }
      onClose();
    } catch (err: unknown) {
      setConflict(err instanceof CatalogConflictError);
      setErrorMessage(err instanceof Error ? t(err.message) : t('Có lỗi xảy ra khi lưu trữ thông tin danh mục'));
    } finally {
      setIsUploading(false);
    }
  };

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

        <div className="category-modal-body">
          <form id="category-modal-form" onSubmit={handleSubmit} style={{ minWidth: 0 }}>
            {conflict && category && <CatalogConflictPanel
              load={async () => {
                const rows = await fetchCategoriesApi({ status: 'ALL' });
                const current = rows.find(row => row.id === category.id);
                if (!current) throw new Error(t('Không tải được dữ liệu mới'));
                return current;
              }}
              describe={value => ({ 'Tên danh mục': value.name, 'Mô tả': value.description ?? '', 'Trạng thái': value.status })}
              replace={value => {
                setName(value.name); setNameEn(value.nameEn ?? ''); setDescription(value.description ?? '');
                setCode(value.code); setSelectedIcon(value.icon); setColorHex(value.colorHex);
                setDisplayOrder(value.displayOrder); setStatus(value.status); setEditVersion(value.version);
                setCurrentImage(value.imageUrl ?? null); setPreviewUrl(value.imageUrl ? resolveImageUrl(value.imageUrl) : null);
                setSelectedFile(null); setConflict(false); setErrorMessage(null);
              }} />}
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
