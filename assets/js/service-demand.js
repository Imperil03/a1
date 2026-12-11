/* The static examples are complete. Motion copies travel between objects only
   when their own explanation (or the illustration on mobile) reaches the reading area. */
(() => {
  if (!("IntersectionObserver" in window) || !Element.prototype.animate) return;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const stacked = matchMedia("(max-width: 900px)");
  const ease = "cubic-bezier(.36, 0, .2, 1)";

  function transfer(run, source, target, duration, delay) {
    const from = source.getBoundingClientRect();
    const to = target.getBoundingClientRect();
    const scene = run.figure.getBoundingClientRect();
    const x = to.left + to.width / 2 - from.left - from.width / 2;
    const y = to.top + to.height / 2 - from.top - from.height / 2;
    const scale = Math.min(to.width / from.width, to.height / from.height, 1);
    const copy = source.cloneNode(true);
    copy.classList.add("demand-flight");
    copy.removeAttribute("data-send");
    copy.setAttribute("aria-hidden", "true");
    Object.assign(copy.style, {
      left: (from.left - scene.left) + "px",
      top: (from.top - scene.top) + "px",
      width: from.width + "px",
      height: from.height + "px"
    });
    run.figure.append(copy);
    run.copies.push(copy);
    run.animations.push(copy.animate([
      { opacity: 0, transform: "translate(0, 0) scale(1)", offset: 0 },
      { opacity: 1, transform: "translate(0, -5px) scale(1.015)", offset: .17 },
      { opacity: .94, offset: .7 },
      { opacity: 0, transform: `translate(${x}px, ${y}px) scale(${scale})`, offset: 1 }
    ], { duration, delay, easing: ease, fill: "both" }));
  }

  function animateExample(run) {
    const figure = run.figure;
    const answers = figure.dataset.example === "answers";
    const duration = figure.dataset.example === "attachment" ? 850 : 700;
    const arrivals = new Map();
    figure.querySelectorAll("[data-send]").forEach((source, i) => {
      const key = source.dataset.send;
      const target = figure.querySelector(`[data-receive="${key}"]`);
      if (!target) return;
      const delay = i * (answers ? 360 : 150);
      transfer(run, source, target, duration, delay);
      arrivals.set(key, delay + duration);
    });
    for (const [key, arrival] of arrivals) {
      const result = figure.querySelector(`[data-result="${key}"]`);
      if (!result) continue;
      const frames = answers
        ? [{ clipPath: "inset(0 0 72% 0)", opacity: .48 }, { clipPath: "inset(0)", opacity: 1 }]
        : [{ transform: "translateY(5px)", opacity: .45 }, { transform: "translateY(0)", opacity: 1 }];
      run.animations.push(result.animate(frames, { duration: 390, delay: arrival - 120, easing: ease, fill: "backwards" }));
    }
    const check = figure.querySelector("[data-confirm] path");
    if (check) run.animations.push(check.animate([
      { strokeDasharray: "1", strokeDashoffset: "1" },
      { strokeDasharray: "1", strokeDashoffset: "0" }
    ], { duration: 320, delay: duration, easing: "ease-out", fill: "backwards" }));
  }

  document.querySelectorAll("[data-marketing-example]").forEach(composition => {
    const pairs = [...composition.querySelectorAll(".demand-pair")];
    const seen = new Set();
    let active = null;
    let reader = null;
    let resizeFrame = 0;
    let layoutWidth = document.documentElement.clientWidth;

    const visibility = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.target === active?.figure && !entry.isIntersecting) finish(active);
      }
    });

    function finish(run) {
      if (!run || active !== run) return;
      active = null;
      visibility.unobserve(run.figure);
      run.animations.forEach(animation => animation.cancel());
      run.copies.forEach(copy => copy.remove());
      if (seen.size === pairs.length) {
        reader?.disconnect();
        visibility.disconnect();
        cancelAnimationFrame(resizeFrame);
        window.removeEventListener("resize", resize);
        reduced.removeEventListener("change", watch);
        document.removeEventListener("visibilitychange", watch);
      }
    }

    function start(pair) {
      if (active) finish(active);
      if (seen.has(pair)) return;
      seen.add(pair);
      const run = { figure: pair.querySelector(".demand-visual"), animations: [], copies: [] };
      active = run;
      visibility.observe(run.figure);
      animateExample(run);
      Promise.allSettled(run.animations.map(animation => animation.finished)).then(() => finish(run));
    }

    function watch() {
      reader?.disconnect();
      reader = null;
      const width = document.documentElement.clientWidth;
      if (active && (width !== layoutWidth || reduced.matches || document.hidden)) finish(active);
      layoutWidth = width;
      if (reduced.matches || document.hidden || seen.size === pairs.length) return;
      const height = document.documentElement.clientHeight;
      const top = Math.round(height * .52);
      const bottom = Math.round(height * .37);
      const middle = (top + height - bottom) / 2;
      const inBand = new Set();
      reader = new IntersectionObserver((entries, observer) => {
        if (observer !== reader || reduced.matches || document.hidden) return;
        for (const entry of entries) {
          if (entry.isIntersecting) inBand.add(entry.target);
          else inBand.delete(entry.target);
        }
        if (!inBand.size) return;
        const distance = target => {
          const rect = target.getBoundingClientRect();
          return Math.abs(rect.top + rect.height / 2 - middle);
        };
        const nearest = [...inBand].reduce((a, b) => distance(a) <= distance(b) ? a : b);
        const pair = nearest.closest(".demand-pair");
        if (pair.querySelector(".demand-visual") !== active?.figure) start(pair);
      }, { rootMargin: `-${top}px 0px -${bottom}px 0px` });
      // On a phone, wait until the destination of the transfer is on screen.
      const cue = stacked.matches ? ".demand-visual [data-receive]" : ".demand-copy";
      for (const pair of pairs) reader.observe(pair.querySelector(cue));
    }

    function resize() {
      cancelAnimationFrame(resizeFrame);
      resizeFrame = requestAnimationFrame(watch);
    }
    window.addEventListener("resize", resize, { passive: true });
    reduced.addEventListener("change", watch);
    document.addEventListener("visibilitychange", watch);
    watch();
  });
})();
