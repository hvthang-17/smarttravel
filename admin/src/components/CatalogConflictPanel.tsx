import { useState } from 'react';
import { t } from '../core/language';

interface Props<T> {
  load: () => Promise<T>;
  describe: (value: T) => Record<string, string>;
  replace: (value: T) => void;
}

export function CatalogConflictPanel<T>({ load, describe, replace }: Props<T>) {
  const [latest, setLatest] = useState<T | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const compare = async () => {
    setLoading(true); setError('');
    try { setLatest(await load()); }
    catch (failure: unknown) { setError(failure instanceof Error ? failure.message : t('Không tải được dữ liệu mới')); }
    finally { setLoading(false); }
  };
  return <section aria-label={t('Đối chiếu dữ liệu mới')}>
    <p>{t('Bản sửa của bạn vẫn được giữ. Xem dữ liệu hiện tại trước khi quyết định tải lại.')}</p>
    <button type="button" className="btn-secondary" disabled={loading} onClick={() => { void compare(); }}>
      {t('Xem dữ liệu hiện tại')}
    </button>
    {error && <p role="alert">{error}</p>}
    {latest && <>
      <dl>{Object.entries(describe(latest)).map(([label, value]) => <div key={label}>
        <dt>{t(label)}</dt><dd style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{value || '—'}</dd>
      </div>)}</dl>
      <button type="button" className="btn-secondary" onClick={() => {
        if (window.confirm(t('Bỏ bản sửa và dùng dữ liệu hiện tại?'))) replace(latest);
      }}>{t('Tải lại và bỏ bản sửa')}</button>
    </>}
  </section>;
}
