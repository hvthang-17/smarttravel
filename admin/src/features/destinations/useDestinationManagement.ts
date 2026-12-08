import { useEffect, useState, useCallback, useRef } from 'react';
import { t } from '../../core/language';
import { downloadDestinationCsv } from './downloadDestinationCsv';
import { useDestinationPage } from './useDestinationPage';
import { apiErrorMessage } from '../../core/apiErrorMessage';
import { fetchDestinationStats, createDestination, updateDestination, updateDestinationStatus, deleteDestination } from '../../core/api';
import { fetchCategoriesApi, type Category } from '../../core/categoryApi';
import type { Destination } from '../../types/destination';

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

export function useDestinationManagement(onTotalCountChange?: (count: number) => void) {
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

  return {
    exporting, categoriesList, globalStats, statsStatus, actionPendingId,
    searchQuery, setSearchQuery, categoryFilter, setCategoryFilter, statusFilter,
    setStatusFilter, sortBy, setSortBy, addModalOpen, setAddModalOpen,
    viewingDest, setViewingDest, editingDest, setEditingDest, deleteTarget,
    setDeleteTarget, deleteLoading, toast, setToast, currentPage,
    setCurrentPage, itemsPerPage, refreshGlobalStats, totalPages, isFiltered,
    handleResetFilters, handleToggleStatus, handleCreateDestination, handleUpdateDestination, handleDeleteDestination,
    handleExportCsv, destinations, filteredCount, loading, error,
    loadDestinations,
  };
}
