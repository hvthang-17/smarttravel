import { t } from '../../core/language';
import { ShieldCheckIcon, ShieldIcon, UserIcon, CheckCircleIcon, LockIcon } from '../../components/Icons';

export const getRoleBadge = (role: string) => {
    switch (role) {
      case 'ROLE_ADMIN':
        return (
          <span className="user-badge role-admin">
            <ShieldCheckIcon size={13} color="#075985" />
            <span>{t("Quản trị viên")}</span>
          </span>
        );
      case 'ROLE_MODERATOR':
        return (
          <span className="user-badge role-moderator">
            <ShieldIcon size={13} color="#065f46" />
            <span>{t("Điều phối viên")}</span>
          </span>
        );
      default:
        return (
          <span className="user-badge role-user">
            <UserIcon size={13} color="#334155" />
            <span>{t("Khách du lịch")}</span>
          </span>
        );
    }
  };

export const getStatusBadge = (status: string) => {
    if (status === 'ACTIVE') {
      return (
        <span className="user-badge status-active">
          <CheckCircleIcon size={13} color="#065f46" />
          <span>{t("Hoạt động")}</span>
        </span>
      );
    }
    return (
      <span className="user-badge status-locked">
        <LockIcon size={13} color="#991b1b" />
        <span>{t("Tạm khóa")}</span>
      </span>
    );
  };

export const formatDate = (isoString: string) => {
    try {
      const d = new Date(isoString);
      return d.toLocaleDateString('vi-VN', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      });
    } catch {
      return isoString || 'N/A';
    }
  };

export const getInitials = (name: string) => {
    if (!name) return 'U';
    const parts = name.trim().split(' ');
    if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  };
