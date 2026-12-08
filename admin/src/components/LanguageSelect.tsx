import { useState } from 'react';
import { getStoredToken } from '../core/session';
import { updateProfileLanguage } from '../core/authApi';
import { setUiLanguage, useUiLanguage, t } from '../core/language';
import type { Language } from '../core/language';
import type { AuthUser } from '../types/auth';

export function LanguageSelect({ user }: { user: AuthUser | null | undefined }) {
  const language = useUiLanguage();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  async function change(value: Language) {
    if (!user) { setUiLanguage(value); return; }
    const token = getStoredToken();
    setPending(true);
    setError('');
    try {
      await updateProfileLanguage(user.fullName, value);
      if (getStoredToken() === token) setUiLanguage(value);
    } catch {
      setError('Không lưu được ngôn ngữ. Hãy thử lại.');
    } finally {
      setPending(false);
    }
  }

  return <div>
    <label>
      <span className="sr-only">Language / Ngôn ngữ</span>
      <select aria-label="Language / Ngôn ngữ" value={language} disabled={pending}
        onChange={event => void change(event.target.value as Language)}
        style={{ minHeight: 44, maxWidth: 130, border: '1px solid #94a3b8', borderRadius: 8, padding: 6 }}>
        <option value="vi">Tiếng Việt</option><option value="en">English</option>
      </select>
    </label>
    {error && <p role="alert">{t(error)}</p>}
  </div>;
}
