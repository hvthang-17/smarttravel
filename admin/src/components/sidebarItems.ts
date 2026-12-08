import { t } from '../core/language';
import { LayoutDashboardIcon, MapPinIcon, TagIcon, UsersIcon, ClipboardListIcon } from './Icons';
import { canManageUsers, canViewAuditLogs } from '../types/auth';
import type { AdminTab } from './Sidebar';

export function sidebarItems(userRole: string, destinationCount: number) {
  const navItems = [
    {
      id: 'dashboard' as AdminTab,
      label: t('Tổng quan'),
      Icon: LayoutDashboardIcon,
      allowed: true,
    },
    {
      id: 'destinations' as AdminTab,
      label: t('Quản lý địa điểm'),
      Icon: MapPinIcon,
      badge: typeof destinationCount === 'number' && destinationCount > 0 ? String(destinationCount) : undefined,
      allowed: true,
    },
    {
      id: 'categories' as AdminTab,
      label: t('Danh mục'),
      Icon: TagIcon,
      allowed: true,
    },
    {
      id: 'users' as AdminTab,
      label: t('Người dùng'),
      Icon: UsersIcon,
      allowed: canManageUsers(userRole),
      lockBadge: !canManageUsers(userRole) ? 'Admin only' : undefined,
    },
    {
      id: 'trips' as AdminTab,
      label: t('Lịch trình'),
      Icon: MapPinIcon,
      allowed: true,
    },
    {
      id: 'reviews' as AdminTab,
      label: t('Kiểm duyệt đánh giá'),
      Icon: ClipboardListIcon,
      allowed: true,
    },
    {
      id: 'audit' as AdminTab,
      label: t('Nhật ký thao tác'),
      Icon: ClipboardListIcon,
      allowed: canViewAuditLogs(userRole),
      lockBadge: !canViewAuditLogs(userRole) ? 'Admin only' : undefined,
    },
  ];
  return navItems;
}
