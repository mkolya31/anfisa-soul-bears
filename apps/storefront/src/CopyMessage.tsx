'use client';

import { useState, type ToggleEvent } from 'react';

export const CopyMessage = ({ message }: { message: string }) => {
  const [status, setStatus] = useState('');

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(message);
      setStatus('Сообщение скопировано');
    } catch {
      setStatus('Выделите текст сообщения и скопируйте его вручную.');
    }
  };

  function handleToggle(event: ToggleEvent<HTMLDetailsElement>) {
    if (event.currentTarget.open) void copy();
    else setStatus('');
  }

  return (
    <details onToggle={handleToggle}>
      <summary>Скопировать сообщение</summary>
      <span role="status">{status}</span>
      <p>{message}</p>
    </details>
  );
};
