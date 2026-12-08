import { t } from '../../core/language';
import React from 'react';
import { useUsersPage } from './useUsersPage';
import {
  CheckCircleIcon,
  AlertTriangleIcon,
  RefreshCwIcon,
  PlusIcon,
} from '../../components/Icons';
import { UserStatsCards } from './UserStatsCards';
import { UserFilterBar } from './UserFilterBar';
import { UserTable } from './UserTable';
import { UserFormModal } from './UserFormModal';
import { UserDetailModal } from './UserDetailModal';
import { DeleteUserModal } from './DeleteUserModal';

export interface UsersViewProps {
  currentUser?: {
    id?: number;
    email?: string;
    fullName?: string;
    role?: string;
  };
}

export const UsersView: React.FC<UsersViewProps> = ({ currentUser: propCurrentUser }) => {
  const {
    users, loading, globalStats, globalError, page,
    setPage, hasNext, search, setSearch, roleFilter,
    setRoleFilter, statusFilter, setStatusFilter, actionPendingId, toast,
    modalMode, setModalMode, selectedUser, setSelectedUser, isDetailOpen,
    setIsDetailOpen, isDeleteOpen, setIsDeleteOpen, modalLoading, currentUserEmail,
    refreshGlobalStats, loadUsers, handleClearFilters, handleToggleLock, handleCreateSubmit,
    handleEditSubmit, handleDeleteConfirm,
  } = useUsersPage(propCurrentUser);

  return (
    <div className="user-page-container admin-page admin-page-users">
      {/* Header section */}
      <div className="user-header-section admin-page-heading">
        <div className="user-title-group">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <h1>{t("Quản lý Tài khoản Người dùng")}</h1>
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
              {globalStats ? `${globalStats.total} tài khoản` : t('Tài khoản')}
            </span>
          </div>
          <p>{t("Phân quyền tài khoản quản trị, giám sát trạng thái du khách và kiểm soát vi phạm hệ thống")}</p>
        </div>

        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
          <button
            type="button"
            onClick={() => {
              loadUsers();
              refreshGlobalStats();
            }}
            disabled={loading}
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
            <RefreshCwIcon size={15} color="#475569" className={loading ? 'animate-spin' : ''} />
            <span>{t("Làm mới")}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setSelectedUser(null);
              setModalMode('create');
            }}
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
            <span>{t("Thêm người dùng mới")}</span>
          </button>
        </div>
      </div>

      {/* Global Overview KPI Cards (R-17) */}
      {globalStats && <UserStatsCards stats={globalStats} loading={false} />}
      {globalError && <p role="alert">{t("Không tải được số liệu tài khoản.")}</p>}

      {/* Search & Filter Toolbar with 300ms Debounce (R-26) */}
      <UserFilterBar
        search={search}
        onSearchChange={value => { setPage(0); setSearch(value); }}
        roleFilter={roleFilter}
        onRoleFilterChange={value => { setPage(0); setRoleFilter(value); }}
        statusFilter={statusFilter}
        onStatusFilterChange={value => { setPage(0); setStatusFilter(value); }}

        onRefresh={() => {
          loadUsers();
          refreshGlobalStats();
        }}
        loading={loading}
      />

      {/* User Table with Mobile Card Fallback & Skeleton Loading (R-03, C-2) */}
      <UserTable
        users={users}
        loading={loading}
        currentUserEmail={currentUserEmail}
        actionPendingId={actionPendingId}
        onViewDetail={(u) => {
          setSelectedUser(u);
          setIsDetailOpen(true);
        }}
        onEdit={(u) => {
          setSelectedUser(u);
          setModalMode('edit');
        }}
        onToggleLock={handleToggleLock}
        onDelete={(u) => {
          setSelectedUser(u);
          setIsDeleteOpen(true);
        }}
        onClearFilters={handleClearFilters}
      />
      <nav aria-label={t("Phân trang tài khoản")} className="operations-filters">
        <button type="button" disabled={loading || page === 0} onClick={() => setPage(page - 1)}>{t("Trang trước")}</button>
        <span>Trang {page + 1}</span>
        <button type="button" disabled={loading || !hasNext} onClick={() => setPage(page + 1)}>Trang sau</button>
      </nav>

      {/* Unified User Form Modal (Create / Edit) */}
      <UserFormModal
        isOpen={modalMode !== null}
        mode={modalMode || 'create'}
        user={selectedUser}
        loading={modalLoading}
        onClose={() => {
          setModalMode(null);
          setSelectedUser(null);
        }}
        onSubmitCreate={handleCreateSubmit}
        onSubmitEdit={handleEditSubmit}
      />

      {/* User Detail Profile Modal */}
      <UserDetailModal
        isOpen={isDetailOpen}
        user={selectedUser}
        isSelf={Boolean(
          selectedUser &&
          currentUserEmail &&
          selectedUser.email.toLowerCase() === currentUserEmail.toLowerCase()
        )}
        onClose={() => {
          setIsDetailOpen(false);
          setSelectedUser(null);
        }}
        onEdit={() => {
          setIsDetailOpen(false);
          setModalMode('edit');
        }}
      />

      {/* Delete User Confirmation Modal */}
      <DeleteUserModal
        isOpen={isDeleteOpen}
        user={selectedUser}
        loading={modalLoading}
        onClose={() => {
          setIsDeleteOpen(false);
          setSelectedUser(null);
        }}
        onConfirm={handleDeleteConfirm}
      />

      {/* Truthful Toast Feedback (R-26) */}
      {toast && (
        <div className="user-toast-container">
          <div
            className={`user-toast ${
              toast.type === 'success' ? 'user-toast-success' : 'user-toast-error'
            }`}
            role="status"
            aria-live="polite"
          >
            {toast.type === 'success' ? (
              <CheckCircleIcon size={18} color="#059669" />
            ) : (
              <AlertTriangleIcon size={18} color="#dc2626" />
            )}
            <span>{toast.message}</span>
          </div>
        </div>
      )}
    </div>
  );
};
