'use client';

import { availabilityLabels } from '@atelier/public';
import { useConfig } from '@payloadcms/ui';
import { useCallback, useState, type ChangeEvent } from 'react';
import type { Bear } from './payload-types.ts';

const AvailabilityCell = ({
  rowData,
}: {
  rowData: Bear & { _displayStatus?: string };
}) => {
  const { config } = useConfig();
  const [current, setCurrent] = useState<string>(rowData.availability);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const change = useCallback(
    async (event: ChangeEvent<HTMLSelectElement>) => {
      const availability = event.target.value;
      setBusy(true);
      setError('');
      try {
        const response = await fetch(
          `${config.routes.api}/bears/${rowData.id}/availability`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ availability }),
          },
        );
        if (response.ok) setCurrent(availability);
        else
          setError(
            (await response.json()).errors?.[0]?.message ??
              'Не удалось изменить доступность',
          );
      } catch {
        setError('Не удалось проверить доступность. Обновите страницу.');
      } finally {
        setBusy(false);
      }
    },
    [config.routes.api, rowData.id],
  );

  if (rowData._status !== 'published' && rowData._displayStatus !== 'changed')
    return <span>{availabilityLabels[rowData.availability]}</span>;

  return (
    <div>
      <select
        aria-label={'Доступность мишки ' + rowData.name}
        value={current}
        disabled={busy}
        onChange={change}
        style={{
          minHeight: 44,
          fontSize: 16,
          color: 'inherit',
          background: 'var(--theme-input-bg)',
        }}
      >
        {Object.entries(availabilityLabels).map(([value, label]) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </select>
      {error && <div role="alert">{error}</div>}
    </div>
  );
};
export default AvailabilityCell;
