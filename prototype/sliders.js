// В старом шаблоне обе ленты прокручиваются на ширину одной карточки.
(() => {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  for (const name of ["team", "reviews"]) {
    const track = document.querySelector("[data-" + name + "-track]");
    const prev = document.querySelector("[data-" + name + "-prev]");
    const next = document.querySelector("[data-" + name + "-next]");
    if (!track || !prev || !next) continue;

    function update() {
      prev.disabled = track.scrollLeft <= 2;
      next.disabled = track.scrollLeft >= track.scrollWidth - track.clientWidth - 2;
    }
    function move(direction) {
      const width = track.firstElementChild?.getBoundingClientRect().width || track.clientWidth;
      const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
      track.scrollBy({left: direction * (width + gap), behavior: reduced.matches ? "auto" : "smooth"});
    }
    prev.addEventListener("click", () => move(-1));
    next.addEventListener("click", () => move(1));
    track.addEventListener("keydown", event => {
      if (event.target !== track || !["ArrowLeft", "ArrowRight"].includes(event.key)) return;
      event.preventDefault();
      move(event.key === "ArrowLeft" ? -1 : 1);
    });
    track.addEventListener("scroll", update, {passive: true});
    if ("ResizeObserver" in window) new ResizeObserver(update).observe(track);
    else window.addEventListener("resize", update);
    update();
  }
})();
