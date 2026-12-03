import { t } from '../../core/language';
import React, { useState } from 'react';
import {
  WavesIcon,
  MailIcon,
  LockIcon,
  UserIcon,
  EyeIcon,
  EyeOffIcon,
  AlertTriangleIcon,
  ShieldIcon,
  CheckCircleIcon,
  InfoIcon,
} from '../../components/Icons';
import { loginApi, registerApi } from '../../core/authApi';
import { AuthUser } from '../../types/auth';

interface AuthPageProps {
  initialView?: 'login' | 'register';
  onLoginSuccess: (user: AuthUser) => void;
  onRegisterSuccess?: (user: AuthUser) => void;
}

export const AuthPage: React.FC<AuthPageProps> = ({
  initialView = 'login',
  onLoginSuccess,
  onRegisterSuccess,
}) => {
  const [currentView, setCurrentView] = useState<'login' | 'register'>(initialView);
  const [slideDirection, setSlideDirection] = useState<'left' | 'right'>('right');

  // Login Form States
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  // Register Form States
  const [regFullName, setRegFullName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [regLoading, setRegLoading] = useState(false);
  const [regError, setRegError] = useState<string | null>(null);

  const switchView = (view: 'login' | 'register') => {
    if (view === currentView) return;
    setSlideDirection(view === 'register' ? 'right' : 'left');
    setCurrentView(view);
    setLoginError(null);
    setRegError(null);
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);

    if (!loginEmail.trim() || !loginPassword) {
      setLoginError(t('Vui lòng nhập đầy đủ địa chỉ email và mật khẩu.'));
      return;
    }

    setLoginLoading(true);
    try {
      const user = await loginApi({
        email: loginEmail.trim(),
        password: loginPassword,
        remember: rememberMe,
      });
      onLoginSuccess(user);
    } catch (err: unknown) {
      setLoginError(err instanceof Error ? err.message : t('Đăng nhập không thành công. Vui lòng kiểm tra lại thông tin.'));
    } finally {
      setLoginLoading(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegError(null);

    if (!regFullName.trim()) {
      setRegError(t('Vui lòng nhập họ và tên.'));
      return;
    }
    if (!regEmail.trim()) {
      setRegError(t('Vui lòng nhập địa chỉ email hợp lệ.'));
      return;
    }
    if (regPassword.length < 8 || regPassword.length > 72) {
      setRegError(t('Mật khẩu phải có độ dài từ 8 đến 72 ký tự.'));
      return;
    }
    if (regPassword !== regConfirmPassword) {
      setRegError(t('Mật khẩu nhập lại không trùng khớp.'));
      return;
    }

    setRegLoading(true);
    try {
      const user = await registerApi({
        fullName: regFullName.trim(),
        email: regEmail.trim(),
        password: regPassword,
      });
      if (onRegisterSuccess) {
        onRegisterSuccess(user);
      } else {
        onLoginSuccess(user);
      }
    } catch (err: unknown) {
      setRegError(err instanceof Error ? err.message : t('Đăng ký không thành công. Vui lòng thử lại.'));
    } finally {
      setRegLoading(false);
    }
  };

  const isRegister = currentView === 'register';

  return (
    <div className="auth-layout-container">
      <aside className="auth-hero-banner">
        <div className="auth-brand"><WavesIcon size={24} color="currentColor" /> SmartTravel</div>
        <div className="auth-intro">
          <h2>{t('Quản trị du lịch Đà Nẵng')}</h2>
          <p>{t('Quản lý địa điểm, lịch trình và đánh giá trên SmartTravel.')}</p>
        </div>
      </aside>
      <div className="auth-form-panel">
        <div className="auth-form-wrapper">

          {/* Dynamic Animated View Area */}
          <div key={currentView} className={slideDirection === 'right' ? 'auth-slide-in-right' : 'auth-slide-in-left'}>
            {currentView === 'login' ? (
              /* LOGIN FORM */
              <div>
                <div style={{ marginBottom: '22px' }}>
                  <h1 style={{ margin: '0 0 6px 0', fontSize: '22px', fontWeight: 700, color: '#0f172a' }}>{t("Chào mừng trở lại")} </h1>
                  <p style={{ margin: 0, fontSize: '13.5px', color: '#475569' }}>{t("Đăng nhập tài khoản để vào bàn làm việc quản trị.")} </p>
                </div>

                {loginError && (
                  <div role="alert" style={{ backgroundColor: '#fef2f2', border: '1px solid #fecaca', borderRadius: '8px', padding: '10px 14px', marginBottom: '18px', display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
                    <AlertTriangleIcon size={16} color="#dc2626" style={{ marginTop: '2px', flexShrink: 0 }} />
                    <span style={{ fontSize: '13px', color: '#b91c1c', lineHeight: 1.4 }}>{loginError}</span>
                  </div>
                )}

                <form onSubmit={handleLoginSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  <div className="auth-input-group">
                    <label className="auth-label">{t("Địa chỉ email")}</label>
                    <div className="auth-input-wrapper">
                      <div className="auth-input-icon"><MailIcon size={16} /></div>
                      <input
                        type="email"
                        required
                        id="login-email" aria-label={t("Địa chỉ email")} autoComplete="email" value={loginEmail}
                        onChange={(e) => setLoginEmail(e.target.value)}
                        placeholder="admin@smarttravel.vn"
                        className="auth-input"
                      />
                    </div>
                  </div>

                  <div className="auth-input-group">
                    <label className="auth-label">{t("Mật khẩu")}</label>
                    <div className="auth-input-wrapper">
                      <div className="auth-input-icon"><LockIcon size={16} /></div>
                      <input
                        type={showLoginPassword ? 'text' : 'password'}
                        required
                        id="login-password" aria-label={t("Mật khẩu")} autoComplete="current-password" value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        placeholder="••••••••"
                        className="auth-input"
                        style={{ paddingRight: '42px' }}
                      />
                      <button
                        type="button"
                        onClick={() => setShowLoginPassword(!showLoginPassword)}
                        aria-label={showLoginPassword ? t('Ẩn mật khẩu') : t('Hiện mật khẩu')}
                        className="auth-password-toggle"
                      >
                        {showLoginPassword ? <EyeOffIcon size={16} /> : <EyeIcon size={16} />}
                      </button>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '13px', color: '#475569' }}>
                      <input
                        type="checkbox"
                        checked={rememberMe}
                        onChange={(e) => setRememberMe(e.target.checked)}
                        style={{ cursor: 'pointer', accentColor: '#0077b6' }}
                      />
                      <span>{t("Ghi nhớ phiên đăng nhập")}</span>
                    </label>
                    <span style={{ fontSize: '12px', color: '#0077b6', fontWeight: 600 }}>{t("RBAC Bảo mật")}</span>
                  </div>

                  <button
                    type="submit"
                    disabled={loginLoading}
                    className="auth-btn-primary btn-action-touch"
                  >
                    {loginLoading ? (
                      <span>{t("Đang xác thực...")}</span>
                    ) : (
                      <>
                        <ShieldIcon size={17} color="#ffffff" />
                        <span>{t("Đăng nhập vào hệ thống")}</span>
                      </>
                    )}
                  </button>

                  {/* 1.3 Action Link below Login Button to Switch to Register */}
                  <div className="auth-switch-link-wrapper">{t("Chưa có tài khoản?")}{' '}
                    <button
                      type="button"
                      onClick={() => switchView('register')}
                      className="auth-switch-link-btn"
                    >{t("Đăng ký tài khoản ngay")} </button>
                  </div>
                </form>
              </div>
            ) : (
              /* REGISTER FORM */
              <div>
                <div style={{ marginBottom: '22px' }}>
                  <h1 style={{ margin: '0 0 6px 0', fontSize: '22px', fontWeight: 700, color: '#0f172a' }}>{t("Tạo tài khoản mới")} </h1>
                  <p style={{ margin: 0, fontSize: '13.5px', color: '#475569' }}>{t("Đăng ký tài khoản tham gia hệ thống SmartTravel.")} </p>
                </div>

                {regError && (
                  <div role="alert" style={{ backgroundColor: '#fef2f2', border: '1px solid #fecaca', borderRadius: '8px', padding: '10px 14px', marginBottom: '18px', display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
                    <AlertTriangleIcon size={16} color="#dc2626" style={{ marginTop: '2px', flexShrink: 0 }} />
                    <span style={{ fontSize: '13px', color: '#b91c1c', lineHeight: 1.4 }}>{regError}</span>
                  </div>
                )}

                <form onSubmit={handleRegisterSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                  <div className="auth-input-group">
                    <label className="auth-label">{t("Họ và tên")}</label>
                    <div className="auth-input-wrapper">
                      <div className="auth-input-icon"><UserIcon size={16} /></div>
                      <input
                        type="text"
                        required
                        id="register-name" aria-label={t("Họ và tên")} autoComplete="name" value={regFullName}
                        onChange={(e) => setRegFullName(e.target.value)}
                        placeholder={t("Nguyễn Văn A")}
                        className="auth-input"
                      />
                    </div>
                  </div>

                  <div className="auth-input-group">
                    <label className="auth-label">{t("Địa chỉ email")}</label>
                    <div className="auth-input-wrapper">
                      <div className="auth-input-icon"><MailIcon size={16} /></div>
                      <input
                        type="email"
                        required
                        id="register-email" aria-label={t("Địa chỉ email")} autoComplete="email" value={regEmail}
                        onChange={(e) => setRegEmail(e.target.value)}
                        placeholder="nguyenvana@gmail.com"
                        className="auth-input"
                      />
                    </div>
                  </div>

                  <div className="auth-input-group">
                    <label className="auth-label">{t("Mật khẩu (8–72 ký tự)")}</label>
                    <div className="auth-input-wrapper">
                      <div className="auth-input-icon"><LockIcon size={16} /></div>
                      <input
                        type={showRegPassword ? 'text' : 'password'}
                        required
                        id="register-password" aria-label={t("Mật khẩu")} autoComplete="new-password" value={regPassword}
                        onChange={(e) => setRegPassword(e.target.value)}
                        placeholder="••••••••"
                        className="auth-input"
                        style={{ paddingRight: '42px' }}
                      />
                      <button
                        type="button"
                        onClick={() => setShowRegPassword(!showRegPassword)}
                        aria-label={showRegPassword ? t('Ẩn mật khẩu') : t('Hiện mật khẩu')}
                        className="auth-password-toggle"
                      >
                        {showRegPassword ? <EyeOffIcon size={16} /> : <EyeIcon size={16} />}
                      </button>
                    </div>
                  </div>

                  <div className="auth-input-group">
                    <label className="auth-label">{t("Nhập lại mật khẩu")}</label>
                    <div className="auth-input-wrapper">
                      <div className="auth-input-icon"><LockIcon size={16} /></div>
                      <input
                        type={showRegPassword ? 'text' : 'password'}
                        required
                        id="register-confirm" aria-label={t("Nhập lại mật khẩu")} autoComplete="new-password" value={regConfirmPassword}
                        onChange={(e) => setRegConfirmPassword(e.target.value)}
                        placeholder="••••••••"
                        className="auth-input"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={regLoading}
                    className="auth-btn-primary btn-action-touch"
                  >
                    {regLoading ? (
                      <span>{t("Đang đăng ký tài khoản...")}</span>
                    ) : (
                      <>
                        <CheckCircleIcon size={17} color="#ffffff" />
                        <span>{t("Đăng ký tài khoản")}</span>
                      </>
                    )}
                  </button>

                  {/* 1.3 Action Link below Register Button to Switch to Login */}
                  <div className="auth-switch-link-wrapper">{t("Đã có tài khoản quản trị?")}{' '}
                    <button
                      type="button"
                      onClick={() => switchView('login')}
                      className="auth-switch-link-btn"
                    >{t("Đăng nhập tại đây")} </button>
                  </div>
                </form>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
