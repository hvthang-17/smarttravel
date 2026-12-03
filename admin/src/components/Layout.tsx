import { t } from '../core/language';
import React, { useEffect, useState } from 'react';
import { TopBar } from './TopBar';
import { Sidebar, AdminTab } from './Sidebar';
import { AuthUser } from '../types/auth';
import { useDialogFocus } from './useDialogFocus';

interface LayoutProps {
  currentTab: AdminTab;
  onTabChange: (tab: AdminTab) => void;
  destinationCount: number;
  currentUser?: AuthUser | null;
  onLogout?: () => void;
  children: React.ReactNode;
}

const TAB_NAMES: Record<AdminTab, string> = {
  dashboard: t('Tổng quan Dashboard'),
  destinations: t('Quản lý địa điểm'),
  categories: t('Quản lý danh mục'),
  users: t('Quản lý tài khoản'),
  audit: t('Nhật ký thao tác hệ thống'),
  reviews: t('Kiểm duyệt đánh giá'),
  trips: t('Quản trị lịch trình'),
};

export const Layout: React.FC<LayoutProps> = ({
  currentTab,
  onTabChange,
  destinationCount,
  currentUser,
  onLogout,
  children,
}) => {
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [compact, setCompact] = useState(() => window.matchMedia('(max-width: 768px)').matches);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useDialogFocus(compact && menuOpen);
  useEffect(() => {
    const screen = window.matchMedia('(max-width: 768px)');
    const adaptSidebar = () => {
      setCompact(screen.matches);
      setMenuOpen(false);
    };
    screen.addEventListener('change', adaptSidebar);
    return () => screen.removeEventListener('change', adaptSidebar);
  }, []);

  const sidebar = <Sidebar
        currentTab={currentTab}
        onTabChange={tab => {
          onTabChange(tab);
          setMenuOpen(false);
        }}
        destinationCount={destinationCount}
        isCollapsed={!compact && isSidebarCollapsed}
        onToggleCollapse={compact ? undefined : () => setIsSidebarCollapsed(prev => !prev)}
        currentUser={currentUser}
        onLogout={onLogout}
      />;

  return (
    <div className="admin-shell">
      {!compact && sidebar}
      {compact && menuOpen && <div className="admin-menu-overlay"
        onClick={event => { if (event.target === event.currentTarget) setMenuOpen(false); }}>
        <div className="admin-menu-panel" ref={menuRef} role="dialog" aria-modal="true"
          aria-label={t('Điều hướng quản trị')} tabIndex={-1}
          onKeyDown={event => {
            if (event.key === 'Escape' && (event.target as HTMLElement).closest('[role="dialog"]') === event.currentTarget) {
              setMenuOpen(false);
            }
          }}>
          <button className="admin-menu-close" type="button" data-dialog-initial-focus
            onClick={() => setMenuOpen(false)}>{t('Đóng menu')}</button>
          {sidebar}
        </div>
      </div>}
      <div className="admin-workspace" inert={compact && menuOpen}>
        <TopBar
          currentTabName={t(TAB_NAMES[currentTab])}
          isSidebarCollapsed={compact || isSidebarCollapsed}
          onToggleSidebar={() => compact ? setMenuOpen(true) : setIsSidebarCollapsed(prev => !prev)}
          currentUser={currentUser}
        />
        <main className="admin-workspace-main">
          {children}
        </main>
      </div>
    </div>
  );
};
