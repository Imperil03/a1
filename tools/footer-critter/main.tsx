import * as React from 'react';
import { createRoot } from 'react-dom/client';
import FuzzyCritterScene, { prepareCritters } from './FuzzyCritterScene';

// Один и тот же модуль для окна и воркера. Браузер может повторно использовать
// кеш модуля, а сборка остаётся единым файлом с прежними лицензиями.
if (typeof document === 'undefined') {
  self.onmessage = ({ data: narrow }) => {
    const prepared = prepareCritters(narrow);
    const buffers = prepared.flatMap(item => Object.values(item)
      .flatMap(value => ArrayBuffer.isView(value) ? [value.buffer] : []));
    self.postMessage(prepared, { transfer: buffers });
  };
}

export function mountCritters(container: HTMLElement, showPoster: () => void, signal: AbortSignal) {
  const worker = new Worker(import.meta.url, { type: 'module' });
  let root: ReturnType<typeof createRoot> | undefined;
  signal.addEventListener('abort', () => {
    worker.terminate();
    root?.unmount();
  }, { once: true });
  worker.onerror = () => {
    worker.terminate();
    showPoster();
  };
  worker.onmessage = ({ data }) => {
    worker.terminate();
    if (signal.aborted) return;
    root = createRoot(container);
    root.render(<FuzzyCritterScene prepared={data} onUnavailable={showPoster} />);
  };
  worker.postMessage(container.clientWidth < 640);
}
