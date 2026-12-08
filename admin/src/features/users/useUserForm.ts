import React, { useState, useEffect } from 'react';
import { t } from '../../core/language';
import type { RoleType } from '../../types/auth';
import type { UserFormModalProps } from './UserFormModal';

export function useUserForm({ isOpen, mode, user, loading, onClose, onSubmitCreate, onSubmitEdit }: UserFormModalProps) {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState<RoleType>('ROLE_USER');
  const [status, setStatus] = useState<'ACTIVE' | 'LOCKED'>('ACTIVE');
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Reset or initialize form values
  useEffect(() => {
    if (isOpen) {
      if (mode === 'edit' && user) {
        setFullName(user.fullName || '');
        setEmail(user.email || '');
        setPassword('');
        setRole(user.role || 'ROLE_USER');
        setStatus(user.status === 'LOCKED' ? 'LOCKED' : 'ACTIVE');
      } else {
        setFullName('');
        setEmail('');
        setPassword('');
        setRole('ROLE_USER');
        setStatus('ACTIVE');
      }
      setShowPassword(false);
      setErrors({});
    }
  }, [isOpen, mode, user]);

  // Handle Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen && !loading) {
        onClose();
      }
    };
    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, loading, onClose]);

  const validate = (): boolean => {
    const nextErrors: Record<string, string> = {};

    if (!fullName.trim()) {
      nextErrors.fullName = t('Họ và tên không được để trống');
    } else if (fullName.trim().length < 2) {
      nextErrors.fullName = t('Họ và tên phải có tối thiểu 2 ký tự');
    }

    if (mode === 'create') {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!email.trim()) {
        nextErrors.email = t('Email không được để trống');
      } else if (!emailRegex.test(email.trim())) {
        nextErrors.email = t('Địa chỉ email không đúng định dạng');
      }

      if (!password) {
        nextErrors.password = t('Mật khẩu khởi tạo không được để trống');
      } else if (password.length < 8 || password.length > 72) {
        nextErrors.password = t('Mật khẩu phải có 8–72 ký tự');
      }
    } else if (password && (password.length < 8 || password.length > 72)) {
      nextErrors.password = t('Mật khẩu mới phải có 8–72 ký tự');
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate() || loading) return;

    if (mode === 'create' && onSubmitCreate) {
      await onSubmitCreate({
        fullName: fullName.trim(),
        email: email.trim().toLowerCase(),
        password,
        role,
        status,
      });
    } else if (mode === 'edit' && user && onSubmitEdit) {
      await onSubmitEdit(user.id, {
        fullName: fullName.trim(),
        role,
        status,
        ...(password ? { password } : {}),
      });
    }
  };

  const handleBackdropClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget && !loading) {
      onClose();
    }
  };

  return {
    fullName, setFullName, email, setEmail, password,
    setPassword, showPassword, setShowPassword, role, setRole,
    status, setStatus, errors, setErrors, handleSubmit,
    handleBackdropClick,
  };
}
