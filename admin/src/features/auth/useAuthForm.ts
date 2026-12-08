import React, { useState } from 'react';
import { t } from '../../core/language';
import { loginApi, registerApi } from '../../core/authApi';
import type { AuthPageProps } from './AuthPage';

export function useAuthForm({ initialView = 'login', onLoginSuccess, onRegisterSuccess }: AuthPageProps) {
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


  return {
    currentView, slideDirection, loginEmail, setLoginEmail, loginPassword,
    setLoginPassword, showLoginPassword, setShowLoginPassword, rememberMe, setRememberMe,
    loginLoading, loginError, regFullName, setRegFullName, regEmail,
    setRegEmail, regPassword, setRegPassword, regConfirmPassword, setRegConfirmPassword,
    showRegPassword, setShowRegPassword, regLoading, regError, switchView,
    handleLoginSubmit, handleRegisterSubmit,
  };
}
