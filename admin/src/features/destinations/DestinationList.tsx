import { t } from '../../core/language';
import React from 'react';
import { useDestinationManagement } from './useDestinationManagement';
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

export const DestinationList: React.FC<Props> = ({ onTotalCountChange, userRole }) => {
  const {
    exporting, categoriesList, globalStats, statsStatus, actionPendingId,
    searchQuery, setSearchQuery, categoryFilter, setCategoryFilter, statusFilter,
    setStatusFilter, sortBy, setSortBy, addModalOpen, setAddModalOpen,
    viewingDest, setViewingDest, editingDest, setEditingDest, deleteTarget,
    setDeleteTarget, deleteLoading, toast, setToast, currentPage,
    setCurrentPage, itemsPerPage, refreshGlobalStats, totalPages, isFiltered,
    handleResetFilters, handleToggleStatus, handleCreateDestination, handleUpdateDestination, handleDeleteDestination,
    handleExportCsv, destinations, filteredCount, loading, error,
    loadDestinations,
  } = useDestinationManagement(onTotalCountChange);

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
