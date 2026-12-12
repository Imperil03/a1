(() => {
  const filter = document.querySelector("[data-price-filter]");
  const catalog = document.querySelector("[data-price-catalog]");

  if (!filter || !catalog) return;

  // В статическом каталоге те же пункты работают как обычные ссылки на разделы.
  const buttons = Array.from(filter.querySelectorAll("a[data-price-filter-value]"), (link) => {
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.priceFilterValue = link.dataset.priceFilterValue;
    button.textContent = link.textContent;
    button.setAttribute("aria-controls", catalog.id);
    link.replaceWith(button);
    return button;
  });
  const sections = Array.from(catalog.querySelectorAll("[data-price-section]"));
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  const applyFilter = (category, moveToCatalog = false) => {
    buttons.forEach((button) => {
      button.setAttribute(
        "aria-pressed",
        String(button.dataset.priceFilterValue === category),
      );
    });

    sections.forEach((section) => {
      section.hidden = category !== "all" && section.dataset.priceSection !== category;
    });

    if (moveToCatalog) {
      // При возврате ко всем услугам список может вырасти на несколько экранов.
      const nearby = Math.abs(catalog.getBoundingClientRect().top) < window.innerHeight;
      catalog.scrollIntoView({
        block: "start",
        behavior: nearby && !reducedMotion.matches ? "smooth" : "instant",
      });
    }
  };

  buttons.forEach((button) => {
    button.addEventListener("click", () => {
      button.scrollIntoView({ block: "nearest", inline: "nearest" });
      applyFilter(button.dataset.priceFilterValue, true);
    });
  });

  // Ссылка из подвала должна открыть раздел, даже если фильтр его скрыл.
  function showTarget(hash) {
    const target = document.getElementById(hash.slice(1));
    if (!target?.closest("[data-price-section][hidden]")) return;
    applyFilter("all");
    target.scrollIntoView({ block: "start" });
  }
  document.querySelectorAll('#footer a[href*="#price-"]').forEach((link) => {
    link.addEventListener("click", () => showTarget(link.hash));
  });
  window.addEventListener("hashchange", () => showTarget(location.hash));

  applyFilter("all");
})();
