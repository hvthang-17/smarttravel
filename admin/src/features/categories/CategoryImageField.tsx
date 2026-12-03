import type { ChangeEventHandler, RefObject } from 'react';
import { ImageIcon } from '../../components/Icons';
import { t } from '../../core/language';
import './categoryForm.css';

interface Props {
  inputRef: RefObject<HTMLInputElement | null>;
  previewUrl: string | null;
  onChange: ChangeEventHandler<HTMLInputElement>;
  onRemove: () => void;
}

export function CategoryImageField({ inputRef, previewUrl, onChange, onRemove }: Props) {
  const selectImage = () => inputRef.current?.click();
  return <fieldset className="category-image-field">
    <legend>{t('Ảnh đại diện danh mục (Chọn từ máy tính)')}</legend>
    <input ref={inputRef} type="file" accept="image/png,image/jpeg,image/gif" onChange={onChange} hidden />
    {previewUrl ? <div className="category-image-preview">
      <img src={previewUrl} alt={t('Xem trước ảnh danh mục')} />
      <div className="category-image-actions">
        <button type="button" onClick={selectImage}>{t('Đổi ảnh khác')}</button>
        <button type="button" onClick={onRemove}>{t('Xóa ảnh')}</button>
      </div>
    </div> : <button type="button" className="category-image-picker" onClick={selectImage}>
      <ImageIcon size={24} color="currentColor" />
      <span>{t('Tải ảnh từ máy tính')}</span>
      <small>{t('Hỗ trợ PNG, JPG, GIF dung lượng tối đa 5MB')}</small>
    </button>}
  </fieldset>;
}
