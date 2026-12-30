'use client';
import { useCallback, useEffect, useState } from 'react';

type Status = {
  state: 'idle' | 'pending' | 'failed' | 'success';
  lastSuccess: string | null;
};

const PublicationStatus = () => {
  const [status, setStatus] = useState<Status>();
  const [retrying, setRetrying] = useState(false);
  const [error, setError] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    const update = async () => {
      try {
        const response = await fetch('/api/publication', {
          signal: controller.signal,
        });
        if (!response.ok) throw new Error();
        setStatus(await response.json());
        setError(false);
      } catch {
        if (!controller.signal.aborted) setError(true);
      }
    };
    void update();
    const timer = setInterval(update, 4000);
    return () => {
      controller.abort();
      clearInterval(timer);
    };
  }, []);
  const retry = useCallback(async () => {
    setRetrying(true);
    try {
      const response = await fetch('/api/publication', { method: 'POST' });
      if (!response.ok) throw new Error();
      setStatus((current) => current && { ...current, state: 'pending' });
    } catch {
      setError(true);
    } finally {
      setRetrying(false);
    }
  }, []);
  return (
    <div role="status" style={{ paddingBlock: '1rem', lineHeight: 1.5 }}>
      {error && <div>Не удалось проверить состояние витрины</div>}
      {status?.state === 'pending' && <div>Витрина обновляется…</div>}
      {status?.state === 'failed' && (
        <>
          <div>Не удалось обновить витрину</div>
          <button type="button" disabled={retrying} onClick={retry}>
            Повторить публикацию
          </button>
        </>
      )}
      {status?.lastSuccess && (
        <div>
          Витрина обновлена{' '}
          {new Date(status.lastSuccess).toLocaleString('ru-RU')}
        </div>
      )}
    </div>
  );
};
export default PublicationStatus;
