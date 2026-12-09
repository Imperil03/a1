/* Hover is handled in CSS. On touch screens, preview one visible illustration at a time. */
(() => {
  if (!("IntersectionObserver" in window)) return;
  const touchMotion = window.matchMedia("(hover: none) and (prefers-reduced-motion: no-preference)");

  document.querySelectorAll(".delivery-formats__index").forEach(grid => {
    const scenes = [...grid.querySelectorAll(".format-art")];
    const visible = new Set();
    let active = null;

    function select(scene) {
      if (active === scene) return;
      active?.removeAttribute("data-preview");
      active = scene;
      active?.setAttribute("data-preview", "");
    }

    const observer = new IntersectionObserver(entries => {
      if (!touchMotion.matches) return;
      for (const entry of entries) {
        if (entry.intersectionRatio >= .7) visible.add(entry.target);
        else visible.delete(entry.target);
      }
      if (!visible.has(active)) select(scenes.find(scene => visible.has(scene)) ?? null);
    }, { threshold: .7 });

    function sync() {
      observer.disconnect();
      visible.clear();
      select(null);
      if (touchMotion.matches) scenes.forEach(scene => observer.observe(scene));
    }
    grid.addEventListener("click", event => {
      if (!touchMotion.matches) return;
      const scene = event.target.closest(".delivery-format")?.querySelector(".format-art");
      if (scene) select(scene);
    });
    touchMotion.addEventListener("change", sync);
    sync();
  });
})();
