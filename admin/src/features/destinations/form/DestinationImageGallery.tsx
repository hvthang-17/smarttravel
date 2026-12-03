import { t } from '../../../core/language';
import './destinationGallery.css';
import React, { useEffect, useRef, useState } from 'react';
import { galleryImages, validateImageFiles } from '../catalogContract';
import { resolveImageUrl } from '../../../core/categoryApi';
import { uploadDestinationImage, uploadDestinationMultipleImages } from '../../../core/api';
import {
  ImageIcon,
  PlusIcon,
  XIcon,
  StarIcon,
  AlertTriangleIcon,
} from '../../../components/Icons';

interface Props {
  mainImage: string;
  subImages: string[];
  onChange: (mainImage: string, subImages: string[]) => void;
  disabled?: boolean;
  onUploadingChange?: (busy: boolean) => void;
}

export const DestinationImageGallery: React.FC<Props> = ({
  mainImage,
  subImages,
  onChange,
  disabled = false, onUploadingChange,
}) => {
  const [newSubUrl, setNewSubUrl] = useState('');
  const [uploadingMain, setUploadingMain] = useState(false);
  const [uploadingSub, setUploadingSub] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const coverInput = useRef<HTMLInputElement>(null);
  const galleryInput = useRef<HTMLInputElement>(null);
  useEffect(() => { onUploadingChange?.(uploadingMain || uploadingSub); }, [uploadingMain, uploadingSub, onUploadingChange]);

  const handleUploadMain = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      validateImageFiles([file]);
      setUploadingMain(true);
      setError(null);
      const res = await uploadDestinationImage(file);
      onChange(res.url, subImages);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : t('Không thể tải ảnh lên'));
    } finally {
      setUploadingMain(false);
      e.target.value = '';
    }
  };

  const handleUploadMultipleSub = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files ? Array.from(e.target.files) : [];
    if (files.length === 0) return;
    try {
      validateImageFiles(files);
      if (subImages.length + files.length > 10) throw new Error(t('Tối đa 10 ảnh phụ cho mỗi địa điểm.'));
      setUploadingSub(true);
      setError(null);
      const urls = await uploadDestinationMultipleImages(files);
      onChange(mainImage, [...subImages, ...urls]);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : t('Không thể tải ảnh phụ'));
    } finally {
      setUploadingSub(false);
      e.target.value = '';
    }
  };

  const handleAddSubUrl = () => {
    const url = newSubUrl.trim();
    if (!url) return;
    if (subImages.includes(url) || url === mainImage) {
      setError(t('Đường dẫn ảnh đã tồn tại trong danh sách'));
      return;
    }
    try { onChange(mainImage, galleryImages([...subImages, url])); }
    catch (failure: unknown) { setError(failure instanceof Error ? failure.message : t('Đường dẫn ảnh không hợp lệ')); return; }
    setNewSubUrl('');
    setError(null);
  };

  const handleRemoveSub = (idx: number) => {
    onChange(mainImage, subImages.filter((_, i) => i !== idx));
  };

  const handlePromoteToMain = (url: string, idx: number) => {
    const nextSubs = [...subImages];
    if (mainImage) {
      nextSubs[idx] = mainImage;
    } else {
      nextSubs.splice(idx, 1);
    }
    onChange(url, nextSubs);
  };

  const resolvedMain = resolveImageUrl(mainImage);

  return (
    <fieldset disabled={disabled || uploadingMain || uploadingSub} className="destination-gallery-field">
      {error && (
        <div
          role="alert"
          className="destination-gallery-error"
        >
          <AlertTriangleIcon size={14} color="#b91c1c" />
          <span>{error}</span>
        </div>
      )}
      <div>
        <label className="user-form-label destination-gallery-cover-label">{t("Ảnh đại diện")} </label>

        {resolvedMain ? (
          <div
            className="destination-gallery-cover"
          >
            <img
              src={resolvedMain}
              alt={t("Ảnh đại diện điểm đến")}
              className="destination-gallery-img"
              onError={(e) => {
                (e.target as HTMLElement).style.display = 'none';
              }}
            />
            <div
              className="destination-gallery-cover-actions"
            >
              <input
                type="file"
                accept="image/png,image/jpeg,image/gif"
                ref={coverInput}
                onChange={handleUploadMain}
                hidden
              />
              <button
                type="button"
                onClick={() => coverInput.current?.click()}
                title={t("Đổi ảnh đại diện")}
                aria-label={t("Đổi ảnh đại diện từ máy tính")}
                className="btn-action-touch destination-gallery-cover-change"
              >
                <span>{t(uploadingMain ? 'Đang tải ảnh...' : 'Đổi ảnh')}</span>
              </button>

              <button
                type="button"
                onClick={() => onChange('', subImages)}
                aria-label={t("Xóa ảnh đại diện")}
                title={t("Xóa ảnh đại diện")}
                className="btn-action-touch destination-gallery-cover-remove"
              >
                <XIcon size={14} />
              </button>
            </div>
          </div>
        ) : (
          <div className="destination-gallery-cover-inputs">
            <div
              className="destination-gallery-cover-empty"
            >
              <input
                type="file"
                accept="image/png,image/jpeg,image/gif"
                ref={coverInput}
                onChange={handleUploadMain}
                hidden
              />
              <button
                type="button"
                onClick={() => coverInput.current?.click()}
                className="destination-upload-btn btn-action-touch destination-gallery-cover-upload"
              >
                <ImageIcon size={15} color="#0077b6" />
                <span>{t(uploadingMain ? 'Đang tải ảnh...' : 'Tải ảnh từ máy tính')}</span>
              </button>
            </div>

            <input
              type="text"
              value={mainImage}
              onChange={(e) => onChange(e.target.value, subImages)}
              placeholder={t("Hoặc dán URL ảnh trực tiếp...")}
              className="user-form-input destination-gallery-cover-url"
            />
          </div>
        )}
      </div>
      <div>
        <div className="destination-gallery-heading">
          <label className="user-form-label destination-gallery-extra-label">{t("Ảnh phụ")} {subImages.length > 0 && `(${subImages.length})`}
          </label>
        </div>

        <div className="destination-gallery-items">
          {subImages.map((imgUrl, idx) => {
            const resolvedSub = resolveImageUrl(imgUrl);
            return (
              <div
                key={idx}
                className="destination-gallery-thumb"
              >
                <img
                  src={resolvedSub}
                  alt={`Ảnh phụ ${idx + 1}`}
                  className="destination-gallery-img"
                  onError={(e) => {
                    (e.target as HTMLElement).style.display = 'none';
                  }}
                />
                <div
                  className="destination-gallery-thumb-actions"
                >
                  <button
                    type="button"
                    onClick={() => handlePromoteToMain(imgUrl, idx)}
                    title={t("Đặt làm ảnh chính")}
                    aria-label={`Đặt ảnh phụ ${idx + 1} làm ảnh đại diện`}
                    className="destination-gallery-promote"
                  >
                    <StarIcon size={12} color="#ffffff" />
                  </button>

                  <button
                    type="button"
                    onClick={() => handleRemoveSub(idx)}
                    title={t("Xóa ảnh này")}
                    aria-label={`Xóa ảnh phụ ${idx + 1}`}
                    className="destination-gallery-remove"
                  >
                    <XIcon size={12} />
                  </button>
                </div>
              </div>
            );
          })}
          <div>
            <input
              type="file"
              multiple
              accept="image/png,image/jpeg,image/gif"
              ref={galleryInput}
              onChange={handleUploadMultipleSub}
              hidden
            />
            <button
              type="button"
              onClick={() => galleryInput.current?.click()}
              aria-label={t('Thêm ảnh từ máy tính')}
              title={t("Thêm ảnh từ máy tính")}
              className="destination-gallery-add"
            >
              <PlusIcon size={16} color="#475569" />
              <span className="destination-gallery-add-caption">
                {t(uploadingSub ? 'Đang tải ảnh...' : 'Thêm')}
              </span>
            </button>
          </div>
        </div>
        <div className="destination-gallery-url-row">
          <input
            type="text"
            value={newSubUrl}
            onChange={(e) => setNewSubUrl(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAddSubUrl();
              }
            }}
            placeholder={t("Dán link ảnh phụ rồi nhấn Enter...")}
            className="user-form-input destination-gallery-url-input"
          />
          <button
            type="button"
            onClick={handleAddSubUrl}
            className="btn-action-touch destination-gallery-url-submit"
          >{t("Thêm")} </button>
        </div>
      </div>
    </fieldset>
  );
};
