(() => {
  "use strict";
  const articleToc = document.querySelector("[data-article-toc]");
  const articleTocLinks = [
    ...document.querySelectorAll("[data-article-toc-link]"),
  ];
  const articleChapters = [
    ...document.querySelectorAll("[data-article-chapter]"),
  ];
  const articleDesktop = window.matchMedia("(min-width: 900px)");

  function syncArticleTocLayout() {
    if (articleToc) {
      articleToc.open = articleDesktop.matches;
    }
  }

  articleDesktop.addEventListener?.("change", () => {
    syncArticleTocLayout();
  });

  articleTocLinks.forEach((link) => {
    link.addEventListener("click", () => {
      if (!articleDesktop.matches && articleToc) {
        articleToc.open = false;
      }
    });
  });

  let articleNavigationFrame = null;

  function updateArticleNavigation() {
    articleNavigationFrame = null;

    if (articleChapters.length === 0) {
      return;
    }

    const marker =
      (header?.offsetHeight ?? 72) +
      Math.min(window.innerHeight * 0.28, 220);
    let activeChapter = articleChapters[0];

    articleChapters.forEach((chapter) => {
      if (chapter.getBoundingClientRect().top <= marker) {
        activeChapter = chapter;
      }
    });

    articleTocLinks.forEach((link) => {
      const isCurrent =
        new URL(link.href).hash === `#${activeChapter.id}`;
      link.toggleAttribute("aria-current", isCurrent);

      if (isCurrent) {
        link.setAttribute("aria-current", "location");
      }
    });
  }

  function requestArticleNavigationUpdate() {
    if (articleNavigationFrame === null) {
      articleNavigationFrame = window.requestAnimationFrame(
        updateArticleNavigation,
      );
    }
  }

  if (articleToc) {
    syncArticleTocLayout();
    updateArticleNavigation();
    window.addEventListener("scroll", requestArticleNavigationUpdate, {
      passive: true,
    });
    window.addEventListener("resize", requestArticleNavigationUpdate);
  }
})();
