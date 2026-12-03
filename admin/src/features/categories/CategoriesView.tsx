import { t } from '../../core/language';
import { apiErrorMessage } from '../../core/apiErrorMessage';
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  PlusIcon,
  SearchIcon,
  RefreshCwIcon,
  CheckCircleIcon,
  AlertTriangleIcon,
  XIcon,
} from '../../components/Icons';
import {
  Category,
  fetchCategoriesApi,
  toggleCategoryStatusApi,
} from '../../core/categoryApi';
import { CategoryGrid } from './CategoryGrid';
import { CategoryStats } from './CategoryStats';
import { AddCategoryModal } from './AddCategoryModal';
import { EditCategoryModal } from './EditCategoryModal';
import { DeleteCategoryModal } from './DeleteCategoryModal';

interface ToastState {
  message: string;
  type: 'success' | 'error';
}

export const CategoriesView: React.FC = () => {
  // Global & filtered categories
  const [allCategories, setAllCategories] = useState<Category[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Filters with debounce
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  // Debounce search query 300ms (R-26, C-4)
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Modals state
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [deletingCategory, setDeletingCategory] = useState<Category | null>(null);
  const [togglingId, setTogglingId] = useState<number | null>(null);

  // Toast
  const [toast, setToast] = useState<ToastState | null>(null);

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  // Load categories from backend API
  const loadCategories = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      // 1. Fetch filtered list
      const data = await fetchCategoriesApi({
        search: debouncedSearch,
        status: statusFilter,
      });
      setCategories(data);

      // 2. Fetch global categories once or when no filters active for accurate system metrics (R-17)
      if (!debouncedSearch && statusFilter === 'ALL') {
        setAllCategories(data);
      } else if (allCategories.length === 0) {
        const fullData = await fetchCategoriesApi();
        setAllCategories(fullData);
      }
    } catch (err: unknown) {
      setErrorMessage(apiErrorMessage(err, 'Không thể tải danh sách danh mục từ máy chủ'));
    } finally {
      setIsLoading(false);
    }
  }, [debouncedSearch, statusFilter, allCategories.length]);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  // Toggle active/inactive with pending state
  const handleToggleStatus = async (cat: Category) => {
    if (togglingId === cat.id) return;
    setTogglingId(cat.id);
    try {
      const updated = await toggleCategoryStatusApi(cat.id, cat.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE');
      setCategories((prev) =>
        prev.map((item) => (item.id === cat.id ? { ...item, status: updated.status } : item))
      );
      setAllCategories((prev) =>
        prev.map((item) => (item.id === cat.id ? { ...item, status: updated.status } : item))
      );
      showToast(
        `Đã chuyển trạng thái danh mục "${cat.name}" sang ${updated.status === 'ACTIVE' ? 'Hoạt động' : t('Tạm ẩn')}`,
        'success'
      );
    } catch (err: unknown) {
      showToast(apiErrorMessage(err, 'Lỗi khi thay đổi trạng thái danh mục'), 'error');
    } finally {
      setTogglingId(null);
    }
  };

  // Honest system metrics calculation (R-17)
  const metricsSource = allCategories.length > 0 ? allCategories : categories;
  const totalCount = metricsSource.length;
  const activeCount = useMemo(() => metricsSource.filter((c) => c.status === 'ACTIVE').length, [metricsSource]);
  const inactiveCount = useMemo(() => metricsSource.filter((c) => c.status === 'INACTIVE').length, [metricsSource]);
  const totalDestinations = useMemo(
    () => metricsSource.reduce((sum, c) => sum + (c.destinationsCount || 0), 0),
    [metricsSource]
  );

  const isFiltered = Boolean(debouncedSearch.trim() || statusFilter !== 'ALL');

  const handleResetFilters = () => {
    setSearchQuery('');
    setDebouncedSearch('');
    setStatusFilter('ALL');
  };

  return (
    <div className="admin-page admin-page-categories">
      {/* Toast Alert */}
      {toast && (
        <div
          role="status"
          style={{
            position: 'fixed',
            bottom: '24px',
            right: '24px',
            zIndex: 1200,
            backgroundColor: toast.type === 'error' ? '#991B1B' : '#0F172A',
            color: '#FFFFFF',
            padding: '12px 18px',
            borderRadius: '8px',
            boxShadow: '0 10px 20px -3px rgba(0, 0, 0, 0.25)',
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            fontSize: '13.5px',
            fontWeight: 500,
          }}
        >
          {toast.type === 'error' ? (
            <AlertTriangleIcon size={16} color="#FCA5A5" />
          ) : (
            <CheckCircleIcon size={16} color="#10B981" />
          )}
          <span>{toast.message}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label={t("Đóng thông báo")}
            style={{
              background: 'none',
              border: 'none',
              color: '#94A3B8',
              cursor: 'pointer',
              marginLeft: '0.5rem',
              padding: '0.25rem',
              display: 'flex',
              alignItems: 'center',
            }}
          >
            <XIcon size={16} />
          </button>
        </div>
      )}

      <div className="admin-page-heading"
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          marginBottom: '20px',
          flexWrap: 'wrap',
          gap: '16px',
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <h1>{t("Quản lý Danh mục Địa điểm")} </h1>
            <span
              style={{
                backgroundColor: '#e0f2fe',
                color: '#0369a1',
                fontSize: '12px',
                fontWeight: 600,
                padding: '3px 8px',
                borderRadius: '6px',
              }}
            >
              {isFiltered ? `Hiển thị ${categories.length}/${totalCount}` : `${totalCount}`} danh mục
            </span>
          </div>
          <p style={{ margin: '4px 0 0 0', fontSize: '13px', color: '#475569' }}>{t("Phân loại địa điểm du lịch Đà Nẵng, tùy biến mã icon, màu sắc HEX và hình ảnh trực tiếp từ cơ sở dữ liệu")} </p>
        </div>

        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
          <button
            type="button"
            onClick={() => loadCategories()}
            disabled={isLoading}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '8px 14px',
              borderRadius: '8px',
              border: '1px solid #cbd5e1',
              backgroundColor: '#ffffff',
              color: '#334155',
              fontSize: '13px',
              fontWeight: 600,
              cursor: 'pointer',
              boxShadow: '0 1px 2px rgba(0, 0, 0, 0.05)',
              minHeight: '38px',
            }}
          >
            <RefreshCwIcon size={15} color="#475569" />
            <span>{t("Làm mới")}</span>
          </button>

          <button
            type="button"
            onClick={() => setIsAddModalOpen(true)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '8px 16px',
              borderRadius: '8px',
              border: 'none',
              backgroundColor: '#0077b6',
              color: '#ffffff',
              fontSize: '13.5px',
              fontWeight: 600,
              cursor: 'pointer',
              boxShadow: '0 2px 4px rgba(0, 119, 182, 0.2)',
              minHeight: '38px',
            }}
          >
            <PlusIcon size={16} color="#ffffff" />
            <span>{t("Thêm danh mục mới")}</span>
          </button>
        </div>
      </div>

      <CategoryStats totalCount={totalCount} activeCount={activeCount}
        inactiveCount={inactiveCount} totalDestinations={totalDestinations} />

      <div className="category-filter-bar">
        <div style={{ position: 'relative', flex: '1 1 300px', maxWidth: '420px' }}>
          <div
            style={{
              position: 'absolute',
              left: '12px',
              top: '50%',
              transform: 'translateY(-50%)',
              color: '#94a3b8',
              display: 'flex',
              alignItems: 'center',
            }}
          >
            <SearchIcon size={16} />
          </div>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t("Tìm theo tên danh mục, tên tiếng Anh, mã code...")}
            className="category-input"
            style={{ paddingLeft: '36px', paddingRight: searchQuery ? '36px' : '12px' }}
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label={t("Xóa từ khóa tìm kiếm")}
              style={{
                position: 'absolute',
                right: '10px',
                top: '50%',
                transform: 'translateY(-50%)',
                background: 'none',
                border: 'none',
                color: '#94a3b8',
                cursor: 'pointer',
                padding: '4px',
                display: 'flex',
                alignItems: 'center',
              }}
            >
              <XIcon size={14} />
            </button>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <label style={{ fontSize: '13px', fontWeight: 600, color: '#475569' }}>{t("Trạng thái:")} </label>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="category-select"
            style={{ width: 'auto', minWidth: '160px' }}
          >
            <option value="ALL">{t("Tất cả trạng thái")}</option>
            <option value="ACTIVE">{t("Đang hoạt động")}</option>
            <option value="INACTIVE">{t("Tạm ẩn")}</option>
          </select>

          {isFiltered && (
            <button
              type="button"
              onClick={handleResetFilters}
              style={{
                padding: '8px 12px',
                borderRadius: '8px',
                border: '1px solid #cbd5e1',
                backgroundColor: '#ffffff',
                color: '#475569',
                fontSize: '12.5px',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >{t("Đặt lại")} </button>
          )}
        </div>
      </div>

      {errorMessage && (
        <div role="alert"
          style={{
            padding: '1rem',
            borderRadius: '0.75rem',
            backgroundColor: '#FEF2F2',
            border: '1px solid #FCA5A5',
            color: '#991B1B',
            fontSize: '0.875rem',
            marginBottom: '1.5rem',
          }}
        >
          {errorMessage}
        </div>
      )}

      <CategoryGrid categories={categories} isLoading={isLoading} errorMessage={errorMessage}
        isFiltered={isFiltered} togglingId={togglingId} onAdd={() => setIsAddModalOpen(true)}
        onReset={handleResetFilters} onToggle={handleToggleStatus}
        onEdit={setEditingCategory} onDelete={setDeletingCategory} />

      <AddCategoryModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onSuccess={() => {
          loadCategories();
          showToast(t('Đã thêm mới danh mục thành công!'), 'success');
        }}
      />

      <EditCategoryModal
        isOpen={Boolean(editingCategory)}
        category={editingCategory}
        onClose={() => setEditingCategory(null)}
        onSuccess={() => {
          loadCategories();
          showToast(t('Đã cập nhật danh mục thành công!'), 'success');
        }}
      />

      <DeleteCategoryModal
        isOpen={Boolean(deletingCategory)}
        category={deletingCategory}
        onClose={() => setDeletingCategory(null)}
        onSuccess={() => {
          loadCategories();
           showToast(t('Đã ẩn danh mục. Địa điểm, review và lịch trình cũ được giữ nguyên.'), 'success');
        }}
      />
    </div>
  );
};
