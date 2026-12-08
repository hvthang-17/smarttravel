import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { t } from '../../core/language';
import { apiErrorMessage } from '../../core/apiErrorMessage';
import { fetchCategoriesApi, toggleCategoryStatusApi, type Category } from '../../core/categoryApi';

interface ToastState {
  message: string;
  type: 'success' | 'error';
}

export function useCategoriesPage() {
  // Global & filtered categories
  const [allCategories, setAllCategories] = useState<Category[] | null>(null);
  const [statsError, setStatsError] = useState(false);
  const mounted = useRef(true);
  const listRequest = useRef<AbortController | null>(null);
  const statsRequest = useRef<AbortController | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Filters with debounce
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatus] = useState('ALL');
  const setStatusFilter = (value: string) => {
    if (value === statusFilter) return;
    listRequest.current?.abort();
    setStatus(value);
  };

  // Debounce search query 300ms (R-26, C-4)
  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchQuery === debouncedSearch) return;
      listRequest.current?.abort();
      setDebouncedSearch(searchQuery);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery, debouncedSearch]);

  // Modals state
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [deletingCategory, setDeletingCategory] = useState<Category | null>(null);
  const [togglingId, setTogglingId] = useState<number | null>(null);

  // Toast
  const [toast, setToast] = useState<ToastState | null>(null);

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
    setTimeout(() => { if (mounted.current) setToast(null); }, 3500);
  };

  // Load categories from backend API
  const loadList = useCallback(async () => {
    if (!mounted.current) return;
    listRequest.current?.abort();
    const request = new AbortController();
    listRequest.current = request;
    const current = () => mounted.current && listRequest.current === request && !request.signal.aborted;
    setIsLoading(true);
    setErrorMessage(null);
    try {
      // 1. Fetch filtered list
      const data = await fetchCategoriesApi({
        search: debouncedSearch,
        status: statusFilter,
      }, request.signal);
      if (current()) setCategories(data);
    } catch (err: unknown) {
      if (current()) setErrorMessage(apiErrorMessage(err, 'Không thể tải danh sách danh mục từ máy chủ'));
    } finally {
      if (current()) setIsLoading(false);
    }
  }, [debouncedSearch, statusFilter]);

  const loadStats = useCallback(async () => {
    if (!mounted.current) return;
    statsRequest.current?.abort();
    const request = new AbortController();
    statsRequest.current = request;
    const current = () => mounted.current && statsRequest.current === request && !request.signal.aborted;
    setStatsError(false);
    try {
      const data = await fetchCategoriesApi({ status: 'ALL' }, request.signal);
      if (current()) setAllCategories(data);
    } catch {
      if (current()) setStatsError(true);
    }
  }, []);

  const listLoader = useRef(loadList);
  listLoader.current = loadList;
  const loadCategories = useCallback(() => Promise.all([listLoader.current(), loadStats()]), [loadStats]);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      listRequest.current?.abort();
      statsRequest.current?.abort();
    };
  }, []);

  useEffect(() => {
    loadStats();
    return () => statsRequest.current?.abort();
  }, [loadStats]);

  useEffect(() => {
    loadList();
    return () => listRequest.current?.abort();
  }, [loadList]);

  // Toggle active/inactive with pending state
  const handleToggleStatus = async (cat: Category) => {
    if (!mounted.current || togglingId === cat.id) return;
    setTogglingId(cat.id);
    try {
      const updated = await toggleCategoryStatusApi(cat.id, cat.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE');
      if (!mounted.current) return;
      await loadCategories();
      if (!mounted.current) return;
      showToast(
        `Đã chuyển trạng thái danh mục "${cat.name}" sang ${updated.status === 'ACTIVE' ? 'Hoạt động' : t('Tạm ẩn')}`,
        'success'
      );
    } catch (err: unknown) {
      if (mounted.current) showToast(apiErrorMessage(err, 'Lỗi khi thay đổi trạng thái danh mục'), 'error');
    } finally {
      if (mounted.current) setTogglingId(null);
    }
  };

  // Honest system metrics calculation (R-17)
  const totalCount = allCategories?.length ?? null;
  const activeCount = useMemo(() => allCategories?.filter((c) => c.status === 'ACTIVE').length ?? null, [allCategories]);
  const inactiveCount = useMemo(() => allCategories?.filter((c) => c.status === 'INACTIVE').length ?? null, [allCategories]);
  const totalDestinations = useMemo(
    () => allCategories?.reduce((sum, c) => sum + (c.destinationsCount || 0), 0) ?? null,
    [allCategories]
  );

  const isFiltered = Boolean(debouncedSearch.trim() || statusFilter !== 'ALL');

  const handleResetFilters = () => {
    if (debouncedSearch || statusFilter !== 'ALL') listRequest.current?.abort();
    setSearchQuery('');
    setDebouncedSearch('');
    setStatusFilter('ALL');
  };

  return {
    categories, isLoading, errorMessage, searchQuery, setSearchQuery,
    statusFilter, setStatusFilter, isAddModalOpen, setIsAddModalOpen, editingCategory,
    setEditingCategory, deletingCategory, setDeletingCategory, togglingId, toast,
    setToast, showToast, loadCategories, handleToggleStatus, totalCount,
    activeCount, inactiveCount, totalDestinations, isFiltered, handleResetFilters,
    statsError, loadStats,
  };
}
