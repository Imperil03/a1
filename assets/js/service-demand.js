/* One pass pairs each explanation with its mark on the sample page. */
(() => {
  if (!("IntersectionObserver" in window)) return;
  const motion = window.matchMedia("(min-width: 901px) and (pointer: fine) and (prefers-reduced-motion: no-preference)");

  document.querySelectorAll("[data-marketing-example]").forEach(example => {
    const lastMarker = example.querySelector('.demand-marker[data-point="3"]');
    if (!lastMarker) return;
    let started = false;
    let visible = false;

    function finish() {
      example.classList.remove("is-highlighting");
      observer.disconnect();
      lastMarker.removeEventListener("animationend", finish);
      motion.removeEventListener("change", update);
      document.removeEventListener("visibilitychange", update);
    }

    function update() {
      if (!visible || !motion.matches || document.hidden) {
        if (started) finish();
        return;
      }
      if (!started) {
        started = true;
        example.classList.add("is-highlighting");
      }
    }

    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        visible = entry.isIntersecting && (started || entry.intersectionRatio >= .2);
        update();
      }
    }, { threshold: [0, .2] });

    lastMarker.addEventListener("animationend", finish);
    motion.addEventListener("change", update);
    document.addEventListener("visibilitychange", update);
    observer.observe(example);
  });
})();
