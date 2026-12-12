(() => {
  "use strict";
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const blogGrid = document.querySelector("[data-blog-grid]");
  const blogCards = blogGrid
    ? [...blogGrid.querySelectorAll("[data-blog-card]")]
    : [];
  const blogFilters = [
    ...document.querySelectorAll("[data-blog-filter]"),
  ];
  const blogStatus = document.querySelector("[data-blog-status]");
  const blogMaterialsTitle = document.querySelector("#materials-title");
  const blogCount = document.querySelector("[data-blog-count]");
  const blogPagination = document.querySelector("[data-blog-pagination]");
  const blogPageList = document.querySelector("[data-blog-page-list]");
  const blogPagePrevious = document.querySelector("[data-blog-page-prev]");
  const blogPageNext = document.querySelector("[data-blog-page-next]");
  const BLOG_PAGE_SIZE = 6;
  let activeBlogFilter = "all";
  let activeBlogPage = 1;

  function getMaterialsLabel(count) {
    const lastTwo = count % 100;
    const last = count % 10;

    if (lastTwo >= 11 && lastTwo <= 14) {
      return "материалов";
    }

    if (last === 1) {
      return "материал";
    }

    if (last >= 2 && last <= 4) {
      return "материала";
    }

    return "материалов";
  }

  function getBlogCatalogUrl({
    filter = activeBlogFilter,
    page = activeBlogPage,
    keepCurrentHash = false,
  } = {}) {
    const nextUrl = new URL(window.location.href);
    nextUrl.searchParams.delete("author");
    nextUrl.searchParams.delete("category");
    nextUrl.searchParams.delete("page");

    if (filter !== "all") {
      nextUrl.searchParams.set("category", filter);
    }

    if (page > 1) {
      nextUrl.searchParams.set("page", String(page));
    }

    nextUrl.hash = keepCurrentHash ? window.location.hash : "materials";
    return nextUrl;
  }

  function updateBlogDirectionLink(link, targetPage, isDisabled) {
    if (!link) {
      return;
    }

    link.dataset.blogPage = String(targetPage);

    if (isDisabled) {
      link.setAttribute("aria-disabled", "true");
      link.removeAttribute("href");
      link.setAttribute("tabindex", "-1");
      return;
    }

    link.removeAttribute("aria-disabled");
    link.href = getBlogCatalogUrl({ page: targetPage });
    link.removeAttribute("tabindex");
  }

  function renderBlogPagination(pageCount) {
    if (!blogPagination || !blogPageList) {
      return;
    }

    blogPagination.hidden = pageCount <= 1;
    blogPageList.replaceChildren();

    if (pageCount <= 1) {
      updateBlogDirectionLink(blogPagePrevious, 1, true);
      updateBlogDirectionLink(blogPageNext, 1, true);
      return;
    }

    for (let page = 1; page <= pageCount; page += 1) {
      const pageLink = document.createElement("a");
      pageLink.href = getBlogCatalogUrl({ page });
      pageLink.dataset.blogPage = String(page);
      pageLink.textContent = String(page);
      pageLink.setAttribute("aria-label", `Страница ${page}`);

      if (page === activeBlogPage) {
        pageLink.setAttribute("aria-current", "page");
      }

      blogPageList.append(pageLink);
    }

    updateBlogDirectionLink(
      blogPagePrevious,
      Math.max(activeBlogPage - 1, 1),
      activeBlogPage === 1,
    );
    updateBlogDirectionLink(
      blogPageNext,
      Math.min(activeBlogPage + 1, pageCount),
      activeBlogPage === pageCount,
    );
  }

  function updateBlogCatalog({ announce = false } = {}) {
    if (!blogGrid) {
      return;
    }

    const matchingCards = blogCards.filter(
      (card) =>
        activeBlogFilter === "all" ||
        card.dataset.blogCategory === activeBlogFilter,
    );
    const pageCount = Math.max(
      Math.ceil(matchingCards.length / BLOG_PAGE_SIZE),
      1,
    );
    activeBlogPage = Math.min(Math.max(activeBlogPage, 1), pageCount);

    const firstCardIndex = (activeBlogPage - 1) * BLOG_PAGE_SIZE;
    const pageCards = matchingCards.slice(
      firstCardIndex,
      firstCardIndex + BLOG_PAGE_SIZE,
    );

    blogCards.forEach((card) => {
      card.hidden = !pageCards.includes(card);
    });

    blogFilters.forEach((filter) => {
      const isActive = filter.dataset.blogFilter === activeBlogFilter;
      filter.setAttribute("aria-pressed", String(isActive));
    });

    if (blogMaterialsTitle) {
      blogMaterialsTitle.textContent = "Материалы";
    }

    if (blogCount) {
      blogCount.textContent = `${matchingCards.length} ${getMaterialsLabel(matchingCards.length)}`;
    }

    renderBlogPagination(pageCount);

    if (announce && blogStatus) {
      blogStatus.textContent = `Страница ${activeBlogPage} из ${pageCount}. Показано ${pageCards.length} из ${matchingCards.length} материалов.`;
    }
  }

  blogFilters.forEach((filter) => {
    filter.addEventListener("click", () => {
      activeBlogFilter = filter.dataset.blogFilter;
      activeBlogPage = 1;

      const nextUrl = getBlogCatalogUrl();
      window.history.pushState({}, "", nextUrl);
      updateBlogCatalog({ announce: true });
    });
  });

  blogPagination?.addEventListener("click", (event) => {
    const pageLink = event.target.closest("[data-blog-page]");

    if (
      !pageLink ||
      pageLink.getAttribute("aria-disabled") === "true" ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }

    event.preventDefault();
    activeBlogPage = Number.parseInt(pageLink.dataset.blogPage, 10);
    window.history.pushState({}, "", pageLink.href);
    updateBlogCatalog({ announce: true });
    blogPagination
      ?.querySelector('[data-blog-page][aria-current="page"]')
      ?.focus({ preventScroll: true });
    document.querySelector("#materials")?.scrollIntoView({
      behavior: reduceMotion.matches ? "auto" : "smooth",
      block: "start",
    });
  });

  function readBlogCatalogLocation() {
    const blogQuery = new URLSearchParams(window.location.search);
    const requestedCategory = blogQuery.get("category");
    const availableCategories = new Set(
      blogFilters.map((filter) => filter.dataset.blogFilter),
    );

    activeBlogFilter =
      requestedCategory && availableCategories.has(requestedCategory)
        ? requestedCategory
        : "all";

    const requestedPage = blogQuery.get("page");
    const parsedPage = Number.parseInt(requestedPage ?? "1", 10);
    const hasValidPage =
      requestedPage === null ||
      (/^\d+$/.test(requestedPage) && parsedPage >= 1);
    const matchingCount = blogCards.filter(
      (card) =>
        activeBlogFilter === "all" ||
        card.dataset.blogCategory === activeBlogFilter,
    ).length;
    const pageCount = Math.max(Math.ceil(matchingCount / BLOG_PAGE_SIZE), 1);

    activeBlogPage = hasValidPage
      ? Math.min(parsedPage, pageCount)
      : 1;

    const normalizedUrl = getBlogCatalogUrl({ keepCurrentHash: true });
    if (normalizedUrl.href !== window.location.href) {
      window.history.replaceState({}, "", normalizedUrl);
    }
  }

  if (blogGrid) {
    readBlogCatalogLocation();
    updateBlogCatalog();

    window.addEventListener("popstate", () => {
      readBlogCatalogLocation();
      updateBlogCatalog({ announce: true });
    });
  }
})();
