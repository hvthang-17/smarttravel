import { t } from '../../core/language';
import { useDialogFocus } from '../../components/useDialogFocus';
import React from 'react';
import { useUserForm } from './useUserForm';
import { UserStatusFields } from './UserStatusFields';
import {
  XIcon,
  EyeIcon,
  EyeOffIcon,
  ShieldCheckIcon,
  UserIcon,
} from '../../components/Icons';
import { CreateUserData, ManagedUser, UpdateUserData } from '../../core/userApi';
import { RoleType } from '../../types/auth';

export interface UserFormModalProps {
  isOpen: boolean;
  mode: 'create' | 'edit';
  user: ManagedUser | null;
  loading: boolean;
  onClose: () => void;
  onSubmitCreate?: (data: CreateUserData) => Promise<void>;
  onSubmitEdit?: (id: number, data: UpdateUserData) => Promise<void>;
}

export const UserFormModal: React.FC<UserFormModalProps> = ({
  isOpen,
  mode,
  user,
  loading,
  onClose,
  onSubmitCreate,
  onSubmitEdit,
}) => {
  const {
    fullName, setFullName, email, setEmail, password,
    setPassword, showPassword, setShowPassword, role, setRole,
    status, setStatus, errors, setErrors, handleSubmit,
    handleBackdropClick,
  } = useUserForm({ isOpen, mode, user, loading, onClose, onSubmitCreate, onSubmitEdit });
  const dialogRef = useDialogFocus(isOpen);
  if (!isOpen) return null;

  const rolesList: { key: RoleType; label: string; desc: string; icon: React.ReactNode }[] = [
    {
      key: 'ROLE_USER',
      label: t('Khách du lịch'),
      desc: t('Quyền xem điểm đến, tạo và chia sẻ lịch trình du lịch cá nhân'),
      icon: <UserIcon size={18} color="#0284c7" />,
    },
    {
      key: 'ROLE_ADMIN',
      label: t('Quản trị viên'),
      desc: t('Toàn quyền cấu hình hệ thống, quản lý người dùng và phân quyền'),
      icon: <ShieldCheckIcon size={18} color="#7c3aed" />,
    },
  ];

  return (
    <div
      className="user-modal-overlay"
      onClick={handleBackdropClick}
      role="dialog"
      aria-modal="true"
      aria-labelledby="user-form-modal-title"
    >
      <div ref={dialogRef} className="user-modal-box animate-fade-in">
        {/* Modal Header */}
        <div className="user-modal-header">
          <div>
            <h3
              id="user-form-modal-title"
              style={{ margin: 0, fontSize: '17px', fontWeight: 700, color: '#0f172a' }}
            >
              {mode === 'create' ? 'Tạo tài khoản người dùng mới' : t('Chỉnh sửa tài khoản người dùng')}
            </h3>
            <p style={{ margin: '2px 0 0 0', fontSize: '12.5px', color: '#64748b' }}>
              {mode === 'create'
                ? 'Thêm tài khoản vào cơ sở dữ liệu và cấp quyền truy cập'
                : `Cập nhật thông tin và vai trò cho ${user?.fullName || t('người dùng')}`}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="user-modal-close-btn"
            aria-label={t("Đóng hộp thoại")}
          >
            <XIcon size={18} />
          </button>
        </div>

        {/* Modal Body Form */}
        <form onSubmit={handleSubmit} className="user-modal-form">
          <div className="user-modal-body">
            {/* Full Name */}
            <div className="user-form-group">
              <label htmlFor="user-fullname" className="user-form-label">{t("Họ và tên")} <span style={{ color: '#dc2626' }}>*</span>
              </label>
              <input
                id="user-fullname"
                type="text"
                className="user-form-input"
                placeholder={t("Ví dụ: Nguyễn Văn An")}
                value={fullName}
                onChange={(e) => {
                  setFullName(e.target.value);
                  if (errors.fullName) setErrors((prev) => ({ ...prev, fullName: '' }));
                }}
                disabled={loading}
              />
              {errors.fullName && <div className="user-form-error">{errors.fullName}</div>}
            </div>

            {/* Email */}
            <div className="user-form-group">
              <label htmlFor="user-email" className="user-form-label">{t("Địa chỉ Email")} {mode === 'create' && <span style={{ color: '#dc2626' }}>*</span>}
              </label>
              <input
                id="user-email"
                type="email"
                className="user-form-input"
                placeholder="nguyenvanan@example.com"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (errors.email) setErrors((prev) => ({ ...prev, email: '' }));
                }}
                disabled={mode === 'edit' || loading}
              />
              {mode === 'edit' && (
                <div style={{ fontSize: '12px', color: '#64748b', marginTop: '4px' }}>{t("Email được dùng làm định danh đăng nhập nên không thể sửa đổi")} </div>
              )}
              {errors.email && <div className="user-form-error">{errors.email}</div>}
            </div>

            {/* Password */}
            <div className="user-form-group">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <label htmlFor="user-password" className="user-form-label">
                  {mode === 'create' ? 'Mật khẩu khởi tạo ' : t('Mật khẩu mới (Tùy chọn) ')}
                  {mode === 'create' && <span style={{ color: '#dc2626' }}>*</span>}
                </label>
                {mode === 'edit' && (
                  <span style={{ fontSize: '11.5px', color: '#64748b' }}>{t("Để trống nếu giữ mật khẩu hiện tại")} </span>
                )}
              </div>
              <div style={{ position: 'relative' }}>
                <input
                  id="user-password"
                  type={showPassword ? 'text' : 'password'}
                  className="user-form-input"
                  placeholder={mode === 'create' ? 'Tối thiểu 8 ký tự' : t('Nhập mật khẩu mới nếu muốn đổi')}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (errors.password) setErrors((prev) => ({ ...prev, password: '' }));
                  }}
                  disabled={loading}
                  style={{ paddingRight: '40px' }}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="user-action-btn"
                  style={{
                    position: 'absolute',
                    right: '6px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    border: 'none',
                    background: 'transparent',
                    width: '30px',
                    height: '30px',
                  }}
                  aria-label={showPassword ? 'Ẩn mật khẩu' : t('Hiển thị mật khẩu')}
                >
                  {showPassword ? <EyeOffIcon size={16} color="#64748b" /> : <EyeIcon size={16} color="#64748b" />}
                </button>
              </div>
              {errors.password && <div className="user-form-error">{errors.password}</div>}
            </div>

            {/* Role Selection */}
            <div className="user-form-group">
              <label className="user-form-label">{t("Phân quyền vai trò")} <span style={{ color: '#dc2626' }}>*</span>
              </label>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                {rolesList.map((r) => {
                  const isSelected = role === r.key;
                  return (
                    <label
                      key={r.key}
                      style={{
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: '10px',
                        padding: '8px 12px',
                        borderRadius: '8px',
                        border: isSelected ? '1.5px solid #0077b6' : '1px solid #e2e8f0',
                        backgroundColor: isSelected ? '#f0f9ff' : '#ffffff',
                        cursor: loading ? 'not-allowed' : 'pointer',
                        transition: 'all 0.15s ease',
                      }}
                    >
                      <input
                        type="radio"
                        name="user-role"
                        value={r.key}
                        checked={isSelected}
                        onChange={() => setRole(r.key)}
                        disabled={loading}
                        style={{ marginTop: '2px' }}
                      />
                      <div style={{ flex: 1 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          {r.icon}
                          <span style={{ fontWeight: 600, fontSize: '13px', color: '#0f172a' }}>
                            {r.label}
                          </span>
                          <span style={{ fontSize: '11px', color: '#64748b', fontFamily: 'monospace' }}>
                            ({r.key})
                          </span>
                        </div>
                        <div style={{ fontSize: '11.5px', color: '#64748b', marginTop: '1px', lineHeight: 1.35 }}>
                          {r.desc}
                        </div>
                      </div>
                    </label>
                  );
                })}
              </div>
            </div>

            <UserStatusFields status={status} setStatus={setStatus} loading={loading} />
          </div>

          {/* Modal Footer */}
          <div className="user-modal-footer">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="user-action-btn"
              style={{
                width: 'auto',
                padding: '8px 16px',
                fontSize: '13px',
                fontWeight: 600,
                color: '#475569',
                borderColor: '#cbd5e1',
              }}
            >{t("Hủy bỏ")} </button>
            <button
              type="submit"
              disabled={loading}
              className={`user-btn-add ${loading ? 'user-btn-submit-loading' : ''}`}
            >
              {loading
                ? mode === 'create'
                  ? 'Đang tạo...'
                  : 'Đang lưu...'
                : mode === 'create'
                ? 'Tạo tài khoản'
                : t('Lưu thay đổi')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
