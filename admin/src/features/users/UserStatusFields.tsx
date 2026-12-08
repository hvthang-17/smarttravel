import { t } from '../../core/language';

interface Props { status: 'ACTIVE' | 'LOCKED'; setStatus: (value: 'ACTIVE' | 'LOCKED') => void; loading: boolean }
export function UserStatusFields({ status, setStatus, loading }: Props) {
  return (<>
            {/* Status Selection */}
            <div className="user-form-group" style={{ marginBottom: 0 }}>
              <label className="user-form-label">{t("Trạng thái tài khoản")}</label>
              <div style={{ display: 'flex', gap: '12px' }}>
                <label
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    padding: '8px 14px',
                    borderRadius: '8px',
                    border: status === 'ACTIVE' ? '1.5px solid #059669' : '1px solid #e2e8f0',
                    backgroundColor: status === 'ACTIVE' ? '#ecfdf5' : '#ffffff',
                    cursor: loading ? 'not-allowed' : 'pointer',
                    fontSize: '13px',
                    fontWeight: 500,
                    color: status === 'ACTIVE' ? '#065f46' : '#475569',
                    flex: 1,
                  }}
                >
                  <input
                    type="radio"
                    name="user-status"
                    value="ACTIVE"
                    checked={status === 'ACTIVE'}
                    onChange={() => setStatus('ACTIVE')}
                    disabled={loading}
                  />
                  <span>{t("Đang hoạt động")}</span>
                </label>

                <label
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    padding: '8px 14px',
                    borderRadius: '8px',
                    border: status === 'LOCKED' ? '1.5px solid #dc2626' : '1px solid #e2e8f0',
                    backgroundColor: status === 'LOCKED' ? '#fef2f2' : '#ffffff',
                    cursor: loading ? 'not-allowed' : 'pointer',
                    fontSize: '13px',
                    fontWeight: 500,
                    color: status === 'LOCKED' ? '#991b1b' : '#475569',
                    flex: 1,
                  }}
                >
                  <input
                    type="radio"
                    name="user-status"
                    value="LOCKED"
                    checked={status === 'LOCKED'}
                    onChange={() => setStatus('LOCKED')}
                    disabled={loading}
                  />
                  <span>{t("Tạm khóa tài khoản")}</span>
                </label>
              </div>
            </div>

  </>);
}
