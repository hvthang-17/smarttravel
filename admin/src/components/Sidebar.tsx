import { t } from '../core/language';
import React, { useState, useEffect } from 'react';
import {
  WavesIcon,
  LogOutIcon,
  LockIcon,
} from './Icons';
import { AuthUser } from '../types/auth';
import { LogoutDialog } from './LogoutDialog';
import { sidebarItems } from './sidebarItems';
import { SidebarUserCard } from './SidebarUserCard';

export type AdminTab = 'dashboard' | 'destinations' | 'categories' | 'users' | 'audit' | 'reviews' | 'trips';

interface SidebarProps {
  currentTab: AdminTab;
  onTabChange: (tab: AdminTab) => void;
  destinationCount: number;
  isCollapsed?: boolean;
  onToggleCollapse?: () => void;
  currentUser?: AuthUser | null;
  onLogout?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentTab,
  onTabChange,
  destinationCount,
  isCollapsed = false,
  onToggleCollapse,
  currentUser,
  onLogout,
}) => {
  const [showLogoutModal, setShowLogoutModal] = useState(false);

  // Close modal with Escape key (R-32)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowLogoutModal(false);
      }
    };
    if (showLogoutModal) {
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showLogoutModal]);

  const userRole = currentUser?.role || 'ROLE_ADMIN';

  const navItems = sidebarItems(userRole, destinationCount);

  return (
    <aside className="admin-sidebar" data-collapsed={isCollapsed}
      style={{ width: isCollapsed ? '68px' : '248px' }}
    >
      {/* 1. Brand Logo Header (SmartTravel ADMIN) - Spacious & Clean without button overlap (R-03, C-1) */}
      <div
        style={{
          height: '72px',
          borderBottom: '1px solid #285969',
          display: 'flex',
          alignItems: 'center',
          justifyContent: isCollapsed ? 'center' : 'flex-start',
          padding: isCollapsed ? '0 12px' : '0 18px',
          flexShrink: 0,
          boxSizing: 'border-box',
          width: '100%',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            cursor: isCollapsed ? 'pointer' : 'default',
            width: isCollapsed ? 'auto' : '100%',
          }}
          onClick={isCollapsed ? onToggleCollapse : undefined}
          title={isCollapsed ? 'Mở rộng thanh điều hướng (Sidebar)' : undefined}
        >
          <div
            style={{
              width: '34px',
              height: '34px',
              borderRadius: '8px',
              backgroundColor: '#ffffff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#ffffff',
              flexShrink: 0,
            }}
          >
            <WavesIcon size={18} color="#073e51" strokeWidth={2.2} />
          </div>

          {!isCollapsed && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flex: 1, minWidth: 0 }}>
              <span
                style={{
                  fontSize: '17px',
                  fontWeight: 700,
                  color: '#ffffff',
                  letterSpacing: '-0.3px',
                  whiteSpace: 'nowrap',
                }}
              >
                SmartTravel
              </span>
              <span
                style={{
                  fontSize: '10px',
                  fontWeight: 700,
                  backgroundColor: '#1b5264',
                  color: '#e3f0f5',
                  padding: '2px 6px',
                  borderRadius: '4px',
                  border: '1px solid #427384',
                  textTransform: 'none',
                  letterSpacing: '0.4px',
                  flexShrink: 0,
                }}
              >
                Admin
              </span>
            </div>
          )}
        </div>
      </div>

      {/* 2. Scrollable Navigation List Area */}
      <div
        style={{
          flex: 1,
          padding: isCollapsed ? '16px 8px' : '16px 14px',
          overflowY: 'auto',
          overflowX: 'hidden',
        }}
      >
        {/* Section title (R-06: Natural typography without harsh uppercase spacing) */}
        {!isCollapsed ? (
          <div
            style={{
              fontSize: '12px',
              fontWeight: 600,
              color: '#c5dce4',
              padding: '0 12px',
              marginBottom: '8px',
              whiteSpace: 'nowrap',
            }}
          >{t("Bảng điều khiển")} </div>
        ) : (
          <div style={{ height: '8px' }} />
        )}

        {/* Navigation list */}
        <nav style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
          {navItems.map((item) => {
            const isActive = currentTab === item.id;
            const ItemIcon = item.Icon;
            const isAllowed = item.allowed !== false;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  if (isAllowed) {
                    onTabChange(item.id);
                  }
                }}
                disabled={!isAllowed}
                className="admin-nav-item"
                aria-current={isActive ? 'page' : undefined}
                title={!isAllowed ? `${item.label} (Yêu cầu quyền ROLE_ADMIN)` : item.label}
                aria-label={item.label}
                style={{ justifyContent: isCollapsed ? 'center' : 'space-between', padding: isCollapsed ? '12px 0' : '12px' }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <ItemIcon size={18} color="currentColor" />
                  {!isCollapsed && (
                    <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {item.label}
                    </span>
                  )}
                </div>

                {/* Badge or Lock */}
                {!isCollapsed && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    {item.lockBadge && (
                      <span
                        style={{
                          fontSize: '10px',
                          fontWeight: 600,
                          backgroundColor: '#1b5264',
                          color: '#c5dce4',
                          padding: '1px 5px',
                          borderRadius: '4px',
                          border: '1px solid #427384',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '2px',
                        }}
                      >
                        <LockIcon size={10} color="#64748b" />
                        Admin
                      </span>
                    )}
                    {item.badge !== undefined && (
                      <span
                        style={{
                          fontSize: '11px',
                          fontWeight: 600,
                          backgroundColor: isActive ? '#bae6fd' : '#f1f5f9',
                          color: isActive ? '#075985' : '#475569',
                          padding: '2px 6px',
                          borderRadius: '6px',
                        }}
                      >
                        {item.badge}
                      </span>
                    )}
                  </div>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* 3. Bottom Footer Actions & Collapse Toggle */}
      <div
        style={{
          borderTop: '1px solid #285969',
          padding: isCollapsed ? '12px 8px' : '14px 14px',
          display: 'flex',
          flexDirection: 'column',
          gap: '6px',
          flexShrink: 0,
        }}
      >
        {/* User Card with Role Badge (R-09, C-1) */}
        {!isCollapsed && currentUser && <SidebarUserCard currentUser={currentUser} />}

        {/* Clean Logout Button with In-App Confirmation Modal (R-26, C-2) */}
        <button
          type="button"
          onClick={() => setShowLogoutModal(true)}
          className="btn-action-touch"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: isCollapsed ? 'center' : 'flex-start',
            gap: '10px',
            fontSize: '13px',
            color: '#ffc7b9',
            background: 'none',
            border: 'none',
            padding: isCollapsed ? '8px 0' : '8px 12px',
            borderRadius: '8px',
            fontWeight: 500,
            cursor: 'pointer',
            textAlign: 'left',
            width: '100%',
          }}
          title={t("Đăng xuất khỏi hệ thống")}
        >
          <LogOutIcon size={16} color="#ffc7b9" />
          {!isCollapsed && <span style={{ whiteSpace: 'nowrap' }}>{t("Đăng xuất")}</span>}
        </button>
      </div>

      {showLogoutModal && <LogoutDialog setShowLogoutModal={setShowLogoutModal} onLogout={onLogout} />}
    </aside>
  );
};
