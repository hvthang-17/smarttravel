import { useCallback, useEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import { fetchDestinations } from '../../core/api';
import { apiErrorMessage } from '../../core/apiErrorMessage';
import type { Destination } from '../../types/destination';

interface Options {
  categoryFilter: string;
  statusFilter: string;
  debouncedSearch: string;
  sortBy: string;
  currentPage: number;
  itemsPerPage: number;
  setCurrentPage: Dispatch<SetStateAction<number>>;
}

export function useDestinationPage({ categoryFilter, statusFilter, debouncedSearch, sortBy, currentPage, itemsPerPage, setCurrentPage }: Options) {
  const [destinations, setDestinations] = useState<Destination[]>([]);
  const [filteredCount, setFilteredCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const activeRequestId = useRef(0);

  // Older responses must not overwrite results from newer filters.
  const loadDestinations = useCallback(async () => {
    const reqId = ++activeRequestId.current;
    setLoading(true);
    setError(null);
    try {
      const data = await fetchDestinations({
        category: categoryFilter !== 'ALL' ? categoryFilter : undefined,
        status: statusFilter,
        search: debouncedSearch,
        sort: sortBy,
        page: currentPage - 1,
        size: itemsPerPage,
      });
      if (reqId === activeRequestId.current) {
        const lastPage = Math.max(1, Math.ceil(data.total / itemsPerPage));
        if (currentPage > lastPage) setCurrentPage(lastPage);
        setDestinations(data.items);
        setFilteredCount(data.total);
      }
    } catch (err: unknown) {
      if (reqId === activeRequestId.current) {
        setError(apiErrorMessage(err, 'Lỗi tải danh sách địa điểm'));
      }
    } finally {
      if (reqId === activeRequestId.current) {
        setLoading(false);
      }
    }
  }, [categoryFilter, statusFilter, debouncedSearch, sortBy, currentPage, itemsPerPage, setCurrentPage]);

  useEffect(() => {
    void loadDestinations();
    return () => { activeRequestId.current++; };
  }, [loadDestinations]);

  return { destinations, setDestinations, filteredCount, loading, error, loadDestinations };
}
