import React, { useState, useEffect, useRef } from 'react';
import { CatalogConflictError } from '../../core/catalogConflict';
import { t } from '../../core/language';
import { requireCatalogCode, validateImageFiles } from '../destinations/catalogContract';
import { createCategoryApi, updateCategoryApi, uploadCategoryImageApi, resolveImageUrl, fetchCategoriesApi } from '../../core/categoryApi';
import type { Category } from '../../core/categoryApi';
import type { CreateCategoryPayload, UpdateCategoryPayload } from '../../core/categoryApi';
import type { CategoryFormModalProps } from './CategoryFormModal';

export function useCategoryForm({ isOpen, category, onClose, onSuccess }: CategoryFormModalProps) {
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

  const loadConflict = async () => {
    const rows = await fetchCategoriesApi({ status: 'ALL' });
    const current = rows.find(row => row.id === category?.id);
    if (!current) throw new Error(t('Không tải được dữ liệu mới'));
    return current;
  };

  const replaceConflict = (value: Category) => {
    setName(value.name); setNameEn(value.nameEn ?? ''); setDescription(value.description ?? '');
    setCode(value.code); setSelectedIcon(value.icon); setColorHex(value.colorHex);
    setDisplayOrder(value.displayOrder); setStatus(value.status); setEditVersion(value.version);
    setCurrentImage(value.imageUrl ?? null); setPreviewUrl(value.imageUrl ? resolveImageUrl(value.imageUrl) : null);
    setSelectedFile(null); setConflict(false); setErrorMessage(null);
  };

  return {
    loadConflict, replaceConflict,
    isEdit, setEditVersion, setCurrentImage, conflict, setConflict,
    name, setName, nameEn, setNameEn, code,
    setCode, description, setDescription, selectedIcon, setSelectedIcon,
    colorHex, setColorHex, displayOrder, setDisplayOrder, status,
    setStatus, setSelectedFile, previewUrl, setPreviewUrl, isUploading,
    errorMessage, setErrorMessage, fileInputRef, nameInputRef, handleNameChange,
    handleCodeChange, handleFileChange, handleRemoveImage, handleSubmit,
  };
}
