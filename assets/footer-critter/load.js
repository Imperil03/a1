const host = document.querySelector('[data-critter-host]');
const target = host?.querySelector('[data-critter-mount]');

if (target) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const connection = navigator.connection;
  const limited = navigator.deviceMemory <= 2 || navigator.hardwareConcurrency <= 2;
  let near = !('IntersectionObserver' in window);
  let active;
  const showPoster = () => { host.dataset.critterFallback = 'true'; };
  function sync() {
    if (reduced.matches || connection?.saveData || limited || !('Worker' in window)) {
      active?.abort();
      active = null;
      showPoster();
      return;
    }
    if (active) return;
    delete host.dataset.critterFallback;
    if (!near || document.hidden) return;
    active = new AbortController();
    const { signal } = active;
    import(new URL(host.dataset.critterSrc, document.baseURI).href).then(({ mountCritters }) => {
      if (!signal.aborted) mountCritters(target, showPoster, signal);
    }).catch(() => { if (!signal.aborted) showPoster(); });
  }
  if (!near) {
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      near = true;
      sync();
    }, { rootMargin: '600px 0px' });
    observer.observe(host.querySelector('[data-critter-landing]') ?? host);
  }
  reduced.addEventListener('change', sync);
  connection?.addEventListener?.('change', sync);
  document.addEventListener('visibilitychange', sync);
  sync();
}
