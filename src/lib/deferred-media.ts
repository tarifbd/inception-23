// Defer optional browser work until the document and critical resources load.
export function scheduleAfterPageLoad(callback: () => void, delayMs = 750) {
  let timer: number | undefined;
  let idle: number | undefined;
  let cancelled = false;

  const run = () => {
    if (!cancelled) callback();
  };

  const schedule = () => {
    if (cancelled) return;
    timer = window.setTimeout(() => {
      if (typeof window.requestIdleCallback === 'function' && typeof window.cancelIdleCallback === 'function') {
        idle = window.requestIdleCallback(run, { timeout: 1500 });
      } else {
        run();
      }
    }, delayMs);
  };

  if (document.readyState === 'complete') schedule();
  else window.addEventListener('load', schedule, { once: true });

  return () => {
    cancelled = true;
    window.removeEventListener('load', schedule);
    if (timer !== undefined) window.clearTimeout(timer);
    if (idle !== undefined) window.cancelIdleCallback(idle);
  };
}

export type MediaConnection = EventTarget & { saveData?: boolean; effectiveType?: string };

// Avoid automatic downloads of decorative motion on metered/very slow links.
export function prefersLightweightMedia(connection?: Pick<MediaConnection, 'saveData' | 'effectiveType'>) {
  return Boolean(connection?.saveData || connection?.effectiveType === 'slow-2g' || connection?.effectiveType === '2g');
}
