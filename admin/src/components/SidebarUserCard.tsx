import { t } from '../core/language';
import { ROLE_LABELS, ROLE_BADGE_STYLES, type AuthUser } from '../types/auth';

export function SidebarUserCard({ currentUser }: { currentUser: AuthUser }) {
  const roleStyle = ROLE_BADGE_STYLES[currentUser.role] || ROLE_BADGE_STYLES.ROLE_USER;
  return (
          <div
            style={{
              padding: '8px 10px',
              backgroundColor: '#f8fafc',
              borderRadius: '8px',
              border: '1px solid #e2e8f0',
              marginBottom: '2px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '2px' }}>
              <span style={{ fontSize: '12px', fontWeight: 600, color: '#0f172a', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {currentUser.fullName}
              </span>
              <span
                style={{
                  fontSize: '9.5px',
                  fontWeight: 700,
                  backgroundColor: roleStyle.bg,
                  color: roleStyle.text,
                  border: `1px solid ${roleStyle.border}`,
                  padding: '1px 5px',
                  borderRadius: '4px',
                  flexShrink: 0,
                }}
              >
                {t(ROLE_LABELS[currentUser.role])}
              </span>
            </div>
            <div style={{ fontSize: '11px', color: '#64748b', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {currentUser.email}
            </div>
          </div>
  );
}
