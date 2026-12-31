'use client';
import { useRef, useState } from 'react';
import type { Photo } from '@atelier/public';

export const Gallery = ({ photos }: { photos: Photo[] }) => {
  const [index, setIndex] = useState(0);
  const modal = useRef<HTMLDialogElement>(null);
  const start = useRef<{ x: number; y: number } | null>(null);
  const photo = photos[index];
  function open() {
    modal.current?.showModal();
  }
  function close() {
    modal.current?.close();
  }
  function select(event: React.MouseEvent<HTMLButtonElement>) {
    setIndex(Number(event.currentTarget.value));
  }
  function begin(e: React.TouchEvent<HTMLButtonElement>) {
    const point = e.touches[0];
    start.current = { x: point.clientX, y: point.clientY };
  }
  function swipe(e: React.TouchEvent<HTMLButtonElement>) {
    if (!start.current || photos.length === 1) return;
    const point = e.changedTouches[0];
    const dx = point.clientX - start.current.x;
    const dy = point.clientY - start.current.y;
    start.current = null;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) {
      e.preventDefault();
      setIndex((index + (dx < 0 ? 1 : -1) + photos.length) % photos.length);
    }
  }
  return (
    <div className="gallery">
      <button
        type="button"
        className="enlarge"
        aria-label={'Увеличить фото. ' + photo.alt}
        onClick={open}
        onTouchStart={begin}
        onTouchEnd={swipe}
      >
        <img {...photo} alt={photo.alt} loading="eager" />
        <span aria-hidden="true">＋</span>
      </button>
      {photos.length > 1 && (
        <div className="thumbs">
          {photos.map((item, i) => (
            <button
              type="button"
              key={i}
              aria-label={'Миниатюра ' + (i + 1) + '. ' + item.alt}
              aria-pressed={index === i}
              value={i}
              onClick={select}
            >
              <img {...item} alt={item.alt} />
            </button>
          ))}
        </div>
      )}
      <dialog ref={modal} aria-label={photo.alt}>
        <button type="button" aria-label="Закрыть" onClick={close}>
          ×
        </button>
        <img {...photo} alt={photo.alt} />
      </dialog>
    </div>
  );
};
