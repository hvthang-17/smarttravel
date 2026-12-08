import { useState, useEffect, useCallback, useRef } from 'react';
import { t } from '../../core/language';
import { apiErrorMessage } from '../../core/apiErrorMessage';
import { getStoredUser } from '../../core/session';
import { createUserApi, updateUserApi, toggleUserLockApi, deleteUserApi } from '../../core/userApi';
import type { ManagedUser, CreateUserData, UpdateUserData } from '../../core/userApi';
import { adminUsers, dashboard } from '../../core/operationsApi';
import type { UserStats } from './UserStatsCards';
import type { UsersViewProps } from './UsersView';

interface ToastState { message: string; type: 'success' | 'error' }

export function useUsersPage(propCurrentUser: UsersViewProps['currentUser']) {
  // Data & loading state
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [globalStats, setGlobalStats] = useState<UserStats | null>(null);
  const [globalError, setGlobalError] = useState(false);
  const [page, setPage] = useState(0);
  const [hasNext, setHasNext] = useState(false);

  // Filter criteria
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');

  // Action status
  const [actionPendingId, setActionPendingId] = useState<number | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);

  // Modals state
  const [modalMode, setModalMode] = useState<'create' | 'edit' | null>(null);
  const [selectedUser, setSelectedUser] = useState<ManagedUser | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [modalLoading, setModalLoading] = useState(false);

  // Request sequencing ref to prevent race conditions
  const activeRequestId = useRef(0);

  // Current logged in admin
  const currentUser = propCurrentUser ?? getStoredUser();
  const currentUserEmail = currentUser?.email || '';

  const showToast = useCallback((message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
    setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 3500);
  }, []);

  // Fetch true global metrics without filter bias (R-17)
  const refreshGlobalStats = useCallback(async () => {
    try {
      const metrics = await dashboard();
      setGlobalStats({
        total: metrics.totalUsers,
        active: metrics.activeUsers,
        locked: metrics.lockedUsers,
        admin: metrics.administrators,
      });
      setGlobalError(false);
    } catch {
      setGlobalError(true);
    }
  }, []);

  // Fetch filtered users for the table with request cancellation guard (R-26)
  const loadUsers = useCallback(async () => {
    const requestId = ++activeRequestId.current;
    setLoading(true);

    try {
      const data = await adminUsers(search, roleFilter, statusFilter, page);

      // Discard response if a newer query has fired
      if (requestId === activeRequestId.current) {
        setUsers(data.items);
        setHasNext(data.hasNext);
      }
    } catch (err: unknown) {
      if (requestId === activeRequestId.current) {
        setUsers([]);
        setHasNext(false);
        showToast(apiErrorMessage(err, 'Lỗi truy vấn cơ sở dữ liệu người dùng'), 'error');
      }
    } finally {
      if (requestId === activeRequestId.current) {
        setLoading(false);
      }
    }
  }, [search, roleFilter, statusFilter, page, showToast]);

  // Initial load
  useEffect(() => {
    refreshGlobalStats();
  }, [refreshGlobalStats]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  // Handlers
  const handleClearFilters = () => {
    setPage(0);
    setSearch('');
    setRoleFilter('ALL');
    setStatusFilter('ALL');
  };

  const handleToggleLock = async (targetUser: ManagedUser) => {
    if (actionPendingId !== null) return;
    setActionPendingId(targetUser.id);

    try {
      const updated = await toggleUserLockApi(targetUser.id, targetUser.status);
      await loadUsers();
      refreshGlobalStats();
      showToast(
        updated.status === 'LOCKED'
          ? `Đã tạm khóa tài khoản ${updated.fullName}`
          : `Đã mở khóa tài khoản ${updated.fullName}`,
        'success'
      );
    } catch (err: unknown) {
      showToast(apiErrorMessage(err, 'Không thể cập nhật trạng thái người dùng'), 'error');
    } finally {
      setActionPendingId(null);
    }
  };

  const handleCreateSubmit = async (data: CreateUserData) => {
    setModalLoading(true);
    try {
      const created = await createUserApi(data);
      if (page === 0) await loadUsers(); else setPage(0);
      refreshGlobalStats();
      setModalMode(null);
      showToast(`Tạo thành công tài khoản ${created.fullName}`, 'success');
    } catch (err: unknown) {
      showToast(apiErrorMessage(err, 'Không thể tạo tài khoản người dùng'), 'error');
    } finally {
      setModalLoading(false);
    }
  };

  const handleEditSubmit = async (id: number, data: UpdateUserData) => {
    setModalLoading(true);
    try {
      const updated = await updateUserApi(id, data);
      await loadUsers();
      refreshGlobalStats();
      setModalMode(null);
      setSelectedUser(null);
      showToast(`Cập nhật thông tin ${updated.fullName} thành công`, 'success');
    } catch (err: unknown) {
      showToast(apiErrorMessage(err, 'Không thể cập nhật người dùng'), 'error');
    } finally {
      setModalLoading(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!selectedUser) return;
    setModalLoading(true);

    try {
      await deleteUserApi(selectedUser.id);
      if (users.length === 1 && page > 0) setPage(page - 1); else await loadUsers();
      refreshGlobalStats();
      setIsDeleteOpen(false);
      showToast(`${t('Đã xóa tài khoản')}: ${selectedUser.fullName}`, 'success');
      setSelectedUser(null);
    } catch (err: unknown) {
      showToast(apiErrorMessage(err, 'Không thể xóa tài khoản người dùng'), 'error');
    } finally {
      setModalLoading(false);
    }
  };

  return {
    users, loading, globalStats, globalError, page,
    setPage, hasNext, search, setSearch, roleFilter,
    setRoleFilter, statusFilter, setStatusFilter, actionPendingId, toast,
    modalMode, setModalMode, selectedUser, setSelectedUser, isDetailOpen,
    setIsDetailOpen, isDeleteOpen, setIsDeleteOpen, modalLoading, currentUserEmail,
    refreshGlobalStats, loadUsers, handleClearFilters, handleToggleLock, handleCreateSubmit,
    handleEditSubmit, handleDeleteConfirm,
  };
}
