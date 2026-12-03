import { t } from '../../core/language';
import { downloadDestinationCsv } from './downloadDestinationCsv';
import { useDestinationPage } from './useDestinationPage';
import { apiErrorMessage } from '../../core/apiErrorMessage';
import React, { useEffect, useState, useCallback, useRef } from 'react';
import { fetchDestinationStats, createDestination, updateDestination, updateDestinationStatus, deleteDestination } from '../../core/api';
import { fetchCategoriesApi, Category } from '../../core/categoryApi';
import { Destination } from '../../types/destination';
import { RoleType, canDeleteDestinations } from '../../types/auth';
import { DestinationStats } from './DestinationStats';
import { DestinationFilters } from './DestinationFilters';
import { DestinationTable } from './table/DestinationTable';
import { DestinationDetailModal } from './modals/DestinationDetailModal';
import { AddDestinationModal } from './form/AddDestinationModal';
import { EditDestinationDrawer } from './form/EditDestinationDrawer';
import { DeleteConfirmModal } from './modals/DeleteConfirmModal';
import {
  PlusIcon,
  RefreshCwIcon,
  CheckCircleIcon,
  AlertTriangleIcon,
  XIcon,
} from '../../components/Icons';

interface Props {
  onTotalCountChange?: (count: number) => void;
  userRole?: RoleType;
}

interface ToastState {
  message: string;
  type: 'success' | 'error';
}

interface GlobalStats {
  total: number;
  active: number;
  inactive: number;
  averageRating: number | null;
}

export const DestinationList: React.FC<Props> = ({ onTotalCountChange, userRole }) => {
  const [exporting, setExporting] = useState(false);
  const [categoriesList, setCategoriesList] = useState<Category[]>([]);

  // Global metrics unaffected by filtering (R-17)
  const [globalStats, setGlobalStats] = useState<GlobalStats | null>(null);
  const [statsStatus, setStatsStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const statsRequestId = useRef(0);


  // Row-level action pending state (R-27)
  const [actionPendingId, setActionPendingId] = useState<number | null>(null);

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState('DEFAULT');

  // Modals & Drawer State
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [viewingDest, setViewingDest] = useState<Destination | null>(null);
  const [editingDest, setEditingDest] = useState<Destination | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Destination | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;
  const { destinations, setDestinations, filteredCount, loading, error, loadDestinations } =
    useDestinationPage({ categoryFilter, statusFilter, debouncedSearch, sortBy, currentPage, itemsPerPage, setCurrentPage });

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery);
      setCurrentPage(1);
    }, 250);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  // Load Categories for dynamic classification
  const loadCategories = useCallback(async () => {
    try {
      const cats = await fetchCategoriesApi();
      setCategoriesList(cats);
    } catch {
      // Fallback silently if categories table is being loaded
    }
  }, []);

  // Fetch true global metrics independent of active filters
  const refreshGlobalStats = useCallback(async () => {
    const requestId = ++statsRequestId.current;
    setStatsStatus('loading');
    try {
      const stats = await fetchDestinationStats();
      if (requestId !== statsRequestId.current) return;
      setGlobalStats(stats);
      setStatsStatus('ready');
      onTotalCountChange?.(stats.total);
    } catch {
      if (requestId === statsRequestId.current) setStatsStatus('error');
    }
  }, [onTotalCountChange]);


  useEffect(() => {
    loadCategories();
    refreshGlobalStats();
  }, [loadCategories, refreshGlobalStats]);


  const totalPages = Math.max(1, Math.ceil(filteredCount / itemsPerPage));
  const isFiltered = Boolean(debouncedSearch.trim() || categoryFilter !== 'ALL' || statusFilter !== 'ALL' || sortBy !== 'DEFAULT');

  const handleResetFilters = () => {
    setSearchQuery('');
    setDebouncedSearch('');
    setCategoryFilter('ALL');
    setStatusFilter('ALL');
    setSortBy('DEFAULT');
    setCurrentPage(1);
  };

  // Toggle active / hidden status with row-level actionPendingId
  const handleToggleStatus = async (dest: Destination) => {
    if (!dest.id || actionPendingId === dest.id) return;
    const newStatus = dest.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    setActionPendingId(dest.id);
    try {
      setDestinations((prev) =>
        prev.map((d) => (d.id === dest.id ? { ...d, status: newStatus } : d))
      );
      await updateDestinationStatus(dest.id, newStatus);
      loadDestinations();
      showToast(`Đã chuyển trạng thái "${dest.name}" sang ${newStatus === 'ACTIVE' ? 'Hoạt động' : t('Tạm ẩn')}`);
      refreshGlobalStats();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : t('Lỗi cập nhật trạng thái'), 'error');
      loadDestinations();
    } finally {
      setActionPendingId(null);
    }
  };

  // Create Destination
  const handleCreateDestination = async (data: Omit<Destination, 'id'>) => {
    await createDestination(data);
    showToast(`Đã thêm địa điểm "${data.name}" thành công`);
    loadDestinations();
    refreshGlobalStats();
    loadCategories();
  };

  // Update Destination
  const handleUpdateDestination = async (data: Omit<Destination, 'id'>) => {
    if (!editingDest?.id) return;
    await updateDestination(editingDest.id, data);
    showToast(`Đã cập nhật thông tin "${data.name}" thành công`);
    setEditingDest(null);
    loadDestinations();
    refreshGlobalStats();
    loadCategories();
  };

  // Delete Destination
  const handleDeleteDestination = async () => {
    if (!deleteTarget?.id) return;
    try {
      setDeleteLoading(true);
      await deleteDestination(deleteTarget.id);
      showToast(`Đã ẩn điểm đến "${deleteTarget.name}". Review và lịch trình cũ được giữ nguyên.`);
      setDeleteTarget(null);
      loadDestinations();
      refreshGlobalStats();
      loadCategories();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : t('Lỗi xóa địa điểm'), 'error');
    } finally {
      setDeleteLoading(false);
    }
  };

  // Export CSV with UTF-8 BOM
  const handleExportCsv = async () => {
    if (exporting || filteredCount === 0) return;
    setExporting(true);
    try {
      const downloaded = await downloadDestinationCsv({
        category: categoryFilter !== 'ALL' ? categoryFilter : undefined,
        status: statusFilter, search: debouncedSearch, sort: sortBy,
      }, filteredCount);
      if (!downloaded) return;
      showToast(t('Đã xuất file CSV địa điểm thành công!'));
    } catch (error) {
      showToast(apiErrorMessage(error, 'Không xuất được CSV'), 'error');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="admin-page admin-page-destinations">
      {/* Toast Feedback */}
      {toast && (
        <div
          role="status"
          style={{
            position: 'fixed',
            bottom: '24px',
            right: '24px',
            zIndex: 1200,
            backgroundColor: toast.type === 'error' ? '#991b1b' : '#0f172a',
            color: '#ffffff',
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
            <AlertTriangleIcon size={16} color="#fca5a5" />
          ) : (
            <CheckCircleIcon size={16} color="#10b981" />
          )}
          <span>{toast.message}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label={t("Đóng thông báo")}
            className="btn-action-touch"
            style={{
              background: 'none',
              border: 'none',
              color: '#94a3b8',
              cursor: 'pointer',
              marginLeft: '0.5rem',
              display: 'flex',
              alignItems: 'center',
            }}
          >
            <XIcon size={16} />
          </button>
        </div>
      )}

      {/* Header Section */}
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
            <h1>{t("Quản lý Địa điểm Đà Nẵng")} </h1>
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
              {globalStats && statsStatus === 'ready'
                ? `${isFiltered ? `${filteredCount}/` : ''}${globalStats.total} ${t('địa điểm')}`
                : t('Địa điểm')}
            </span>
          </div>
          <p style={{ margin: '4px 0 0 0', fontSize: '13px', color: '#475569' }}>{t("Kho dữ liệu điểm đến du lịch Đà Nẵng, tọa độ GPS, chi phí và thông tin liên hệ cho thuật toán SmartTravel")} </p>
        </div>

        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
          <button
            type="button"
            onClick={() => { loadDestinations(); refreshGlobalStats(); }}
            disabled={loading}
            className="btn-action-touch"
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
            onClick={() => setAddModalOpen(true)}
            className="btn-action-touch"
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
            <span>{t("Thêm địa điểm mới")}</span>
          </button>
        </div>
      </div>

      {statsStatus === 'loading' && <p role="status">{t('Đang tải thống kê địa điểm…')}</p>}
      {statsStatus === 'error' && <div role="alert">
        <p>{t(globalStats ? 'Chưa cập nhật được thống kê. Đang hiển thị số liệu lần tải gần nhất.'
          : 'Không tải được thống kê địa điểm.')}</p>
        <button className="btn-secondary" type="button" onClick={() => void refreshGlobalStats()}>{t('Thử lại')}</button>
      </div>}
      {globalStats && <DestinationStats
        totalCount={globalStats.total}
        activeCount={globalStats.active}
        inactiveCount={globalStats.inactive}
        averageRating={globalStats.averageRating}
      />}

      {/* Filters Bar */}
      <DestinationFilters
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        categoryFilter={categoryFilter}
        onCategoryFilterChange={(c) => { setCategoryFilter(c); setCurrentPage(1); }}
        statusFilter={statusFilter}
        onStatusFilterChange={(s) => { setStatusFilter(s); setCurrentPage(1); }}
        sortBy={sortBy}
        onSortByChange={(b) => { setSortBy(b); setCurrentPage(1); }}
        categoriesList={categoriesList}
        isFiltered={isFiltered}
        onResetFilters={handleResetFilters}
        onExportCsv={handleExportCsv}
        exportDisabled={exporting || loading || Boolean(error) || filteredCount === 0}
      />

      {/* Data Table with Mobile Reflow & Skeleton Loading */}
      <DestinationTable
        destinations={destinations}
        categoriesList={categoriesList}
        loading={loading}
        error={error}
        currentPage={currentPage}
        totalPages={totalPages}
        itemsPerPage={itemsPerPage}
        totalFilteredCount={filteredCount}
        canDelete={canDeleteDestinations(userRole)}
        actionPendingId={actionPendingId}
        onPageChange={setCurrentPage}
        onToggleStatus={handleToggleStatus}
        onView={(dest) => setViewingDest(dest)}
        onEdit={(dest) => setEditingDest(dest)}
        onDelete={(dest) => setDeleteTarget(dest)}
        onRetry={loadDestinations}
      />

      {/* View Detail Modal */}
      <DestinationDetailModal
        isOpen={Boolean(viewingDest)}
        destination={viewingDest}
        categoriesList={categoriesList}
        onClose={() => setViewingDest(null)}
        onEdit={() => {
          const target = viewingDest;
          setViewingDest(null);
          setEditingDest(target);
        }}
      />

      {/* Add Modal */}
      <AddDestinationModal
        isOpen={addModalOpen}
        categoriesList={categoriesList}
        onClose={() => setAddModalOpen(false)}
        onSubmit={handleCreateDestination}
      />

      {/* Edit Drawer */}
      <EditDestinationDrawer
        isOpen={Boolean(editingDest)}
        destination={editingDest}
        categoriesList={categoriesList}
        onClose={() => setEditingDest(null)}
        onSubmit={handleUpdateDestination}
      />

      {/* Delete Confirmation Modal */}
      <DeleteConfirmModal
        isOpen={Boolean(deleteTarget)}
        destinationName={deleteTarget?.name || ''}
        loading={deleteLoading}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteDestination}
      />
    </div>
  );
};
