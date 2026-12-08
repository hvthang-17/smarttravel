import { t } from '../../core/language';
import { EyeIcon, PencilIcon, LockIcon, UnlockIcon, TrashIcon } from '../../components/Icons';
import { getRoleBadge, getStatusBadge, formatDate, getInitials } from './userPresentation';
import type { UserTableProps } from './UserTable';

export function UserMobileList({ users, currentUserEmail, actionPendingId, onViewDetail, onEdit, onToggleLock, onDelete }: UserTableProps) {
  return (
      <div className="user-mobile-list">
        {users.map((u) => {
          const isSelf = currentUserEmail && u.email.toLowerCase() === currentUserEmail.toLowerCase();
          const isPending = actionPendingId === u.id;

          return (
            <div key={`mob-${u.id}`} className="user-mobile-card">
              <div className="user-mobile-card-header">
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <div
                    style={{
                      width: '36px',
                      height: '36px',
                      borderRadius: '50%',
                      backgroundColor: '#e0f2fe',
                      color: '#0369a1',
                      fontWeight: 700,
                      fontSize: '12.5px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    {getInitials(u.fullName)}
                  </div>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center' }}>
                      <span style={{ fontWeight: 600, color: '#0f172a', fontSize: '14px' }}>
                        {u.fullName}
                      </span>
                      {isSelf && <span className="user-badge badge-self">{t("Bạn")}</span>}
                    </div>
                    <div style={{ fontSize: '12px', color: '#64748b' }}>{u.email}</div>
                  </div>
                </div>
                {getStatusBadge(u.status)}
              </div>

              <div className="user-mobile-card-row">
                <span>{t("Vai trò:")}</span>
                {getRoleBadge(u.role)}
              </div>
              <div className="user-mobile-card-row">
                <span>{t("Ngày tạo:")}</span>
                <span style={{ color: '#0f172a', fontWeight: 500 }}>{formatDate(u.createdAt)}</span>
              </div>
              <div className="user-mobile-card-row">
                <span>{t("Lịch trình đã tạo:")}</span>
                <span style={{ color: '#0f172a', fontWeight: 600 }}>{u.tripsCount || 0}</span>
              </div>

              <div className="user-mobile-card-actions">
                <button
                  type="button"
                  onClick={() => onViewDetail(u)}
                  className="user-action-btn"
                  aria-label={`Xem chi tiết ${u.fullName}`}
                >
                  <EyeIcon size={16} color="#475569" />
                </button>
                <button
                  type="button"
                  onClick={() => onEdit(u)}
                  className="user-action-btn"
                  aria-label={`Chỉnh sửa ${u.fullName}`}
                >
                  <PencilIcon size={15} color="#475569" />
                </button>
                <button
                  type="button"
                  onClick={() => onToggleLock(u)}
                  disabled={isPending || Boolean(isSelf)}
                  className="user-action-btn btn-lock"
                  aria-label={
                    u.status === 'LOCKED'
                      ? `Mở khóa tài khoản ${u.fullName}`
                      : `Tạm khóa tài khoản ${u.fullName}`
                  }
                >
                  {u.status === 'LOCKED' ? (
                    <UnlockIcon size={16} color="#059669" />
                  ) : (
                    <LockIcon size={16} color="#d97706" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(u)}
                  disabled={isPending || Boolean(isSelf)}
                  className="user-action-btn btn-delete"
                  aria-label={`Xóa tài khoản ${u.fullName}`}
                >
                  <TrashIcon size={15} color="#dc2626" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
  );
}
