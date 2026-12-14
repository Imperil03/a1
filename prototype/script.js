const focusableSelector = [
  'a[href]:not([aria-disabled="true"])',
  "button:not([disabled])",
  "summary",
  "input:not([disabled])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  '[tabindex]:not([tabindex="-1"])',
].join(",");

// Из-за <base> пустой якорь мог бы открыть корень прежней темы.
document.addEventListener("click", (event) => {
  if (event.target.closest('a[href="#"][aria-disabled="true"]')) event.preventDefault();
});

const header = document.querySelector("[data-header]");
const popoverToggles = Array.from(
  document.querySelectorAll("[data-popover-toggle]"),
);
const servicesShell = document.querySelector("[data-services-shell]");
const servicesMenu = document.querySelector("[data-services-menu]");
const companyShell = document.querySelector("[data-company-shell]");
const companyMenu = document.querySelector("[data-company-menu]");
const servicesHover = window.matchMedia("(hover: hover) and (pointer: fine)");
let openPopoverId = null;
let popoverReturnFocus = null;
let servicesCloseTimer = null;
let companyCloseTimer = null;

function getPopoverToggle(popoverId) {
  return popoverToggles.find(
    (toggle) => toggle.dataset.popoverToggle === popoverId,
  );
}

function closePopover({ restoreFocus = false } = {}) {
  if (!openPopoverId) {
    return;
  }

  const popover = document.getElementById(openPopoverId);
  const toggle = getPopoverToggle(openPopoverId);

  if (popover) {
    popover.hidden = true;
  }

  if (toggle) {
    toggle.setAttribute("aria-expanded", "false");
  }

  const focusTarget = popoverReturnFocus;
  openPopoverId = null;
  popoverReturnFocus = null;

  if (restoreFocus && focusTarget instanceof HTMLElement) {
    focusTarget.focus();
  }
}

function openPopover(popoverId, toggle) {
  const popover = document.getElementById(popoverId);

  if (!popover) {
    return;
  }

  if (popoverId === servicesMenu?.id) {
    cancelServicesClose();
  }

  if (popoverId === companyMenu?.id) {
    cancelCompanyClose();
  }

  if (openPopoverId && openPopoverId !== popoverId) {
    closePopover();
  }

  popover.hidden = false;
  toggle.setAttribute("aria-expanded", "true");
  openPopoverId = popoverId;
  popoverReturnFocus = toggle;
}

popoverToggles.forEach((toggle) => {
  toggle.addEventListener("click", (event) => {
    const popoverId = toggle.dataset.popoverToggle;
    const isHoverPopoverMouseClick =
      (popoverId === servicesMenu?.id || popoverId === companyMenu?.id) &&
      servicesHover.matches &&
      event.detail > 0;

    if (isHoverPopoverMouseClick) {
      if (openPopoverId !== popoverId) {
        openPopover(popoverId, toggle);
      }

      return;
    }

    if (openPopoverId === popoverId) {
      closePopover();
    } else {
      openPopover(popoverId, toggle);

      if (event.detail === 0) {
        window.requestAnimationFrame(() => {
          const popover = document.getElementById(popoverId);
          const firstFocusable = popover
            ? getFocusableElements(popover)[0]
            : null;
          firstFocusable?.focus();
        });
      }
    }
  });
});

document.addEventListener("pointerdown", (event) => {
  if (!openPopoverId) {
    return;
  }

  const openPopover = document.getElementById(openPopoverId);
  const openToggle = getPopoverToggle(openPopoverId);

  if (
    !openPopover?.contains(event.target) &&
    !openToggle?.contains(event.target)
  ) {
    closePopover();
  }
});

function cancelServicesClose() {
  window.clearTimeout(servicesCloseTimer);
}

function scheduleServicesClose() {
  cancelServicesClose();
  servicesCloseTimer = window.setTimeout(() => {
    const activeElement = document.activeElement;
    const focusIsInside =
      servicesShell?.contains(activeElement) ||
      servicesMenu?.contains(activeElement);
    const pointerIsInside =
      servicesShell?.matches(":hover") ||
      servicesMenu?.matches(":hover");

    if (
      openPopoverId === servicesMenu?.id &&
      !focusIsInside &&
      !pointerIsInside
    ) {
      closePopover();
    }
  }, 180);
}

servicesShell?.addEventListener("pointerenter", () => {
  if (!servicesHover.matches || !servicesMenu) {
    return;
  }

  const toggle = getPopoverToggle(servicesMenu.id);

  if (toggle && openPopoverId !== servicesMenu.id) {
    openPopover(servicesMenu.id, toggle);
  }
});

[servicesShell, servicesMenu].forEach((element) => {
  element?.addEventListener("pointerenter", cancelServicesClose);
  element?.addEventListener("pointerleave", scheduleServicesClose);
  element?.addEventListener("focusin", cancelServicesClose);
});

function cancelCompanyClose() {
  window.clearTimeout(companyCloseTimer);
}

function scheduleCompanyClose() {
  cancelCompanyClose();
  companyCloseTimer = window.setTimeout(() => {
    const focusIsInside = companyShell?.contains(document.activeElement);
    const pointerIsInside = companyShell?.matches(":hover");

    if (
      openPopoverId === companyMenu?.id &&
      !focusIsInside &&
      !pointerIsInside
    ) {
      closePopover();
    }
  }, 180);
}

companyShell?.addEventListener("pointerenter", () => {
  if (!servicesHover.matches || !companyMenu) {
    return;
  }

  const toggle = getPopoverToggle(companyMenu.id);

  if (toggle && openPopoverId !== companyMenu.id) {
    openPopover(companyMenu.id, toggle);
  }
});

companyShell?.addEventListener("pointerenter", cancelCompanyClose);
companyShell?.addEventListener("pointerleave", scheduleCompanyClose);
companyShell?.addEventListener("focusin", cancelCompanyClose);
companyShell?.addEventListener("focusout", scheduleCompanyClose);

const serviceTabs = Array.from(
  document.querySelectorAll("[data-service-tab]"),
);
const servicePanels = Array.from(
  document.querySelectorAll("[data-service-panel]"),
);
const currentServicePanelId = servicesMenu
  ?.querySelector('[data-service-panel] a[aria-current="page"]')
  ?.closest("[data-service-panel]")?.dataset.servicePanel;

serviceTabs.forEach((tab) => {
  tab.toggleAttribute(
    "data-current-page-direction",
    tab.dataset.serviceTab === currentServicePanelId,
  );
});

function activateServicePanel(panelId) {
  serviceTabs.forEach((tab) => {
    const isActive = tab.dataset.serviceTab === panelId;
    tab.setAttribute("aria-pressed", String(isActive));
    tab.toggleAttribute("data-active-panel", isActive);
  });

  servicePanels.forEach((panel) => {
    panel.hidden = panel.dataset.servicePanel !== panelId;
  });
}

const initialServicePanelId = servicePanels.find((panel) => !panel.hidden)
  ?.dataset.servicePanel;

serviceTabs.forEach((tab) => {
  const activate = () => activateServicePanel(tab.dataset.serviceTab);
  tab.setAttribute(
    "aria-pressed",
    String(tab.dataset.serviceTab === initialServicePanelId),
  );
  tab.addEventListener("pointerenter", activate);
  tab.addEventListener("focus", activate);
  tab.addEventListener("click", activate);
});

const mobileMenu = document.querySelector("[data-mobile-menu]");
const mobileMenuToggle = document.querySelector("[data-mobile-menu-toggle]");
const mobileMenuClose = document.querySelector("[data-mobile-menu-close]");
const mobileMenuOverlay = document.querySelector("[data-mobile-menu-overlay]");
const mobileServiceDetails = Array.from(
  mobileMenu?.querySelectorAll("details") ?? [],
);
let mobileReturnFocus = null;

function getFocusableElements(container) {
  return Array.from(container.querySelectorAll(focusableSelector)).filter(
    (element) =>
      !element.hasAttribute("hidden") &&
      element.getAttribute("aria-hidden") !== "true" &&
      element.getClientRects().length > 0,
  );
}

function closeMobileMenu({ restoreFocus = true } = {}) {
  if (!mobileMenu || !mobileMenuToggle || mobileMenu.hidden) {
    return;
  }

  mobileMenu.hidden = true;
  mobileMenuOverlay.hidden = true;
  mobileMenuToggle.setAttribute("aria-expanded", "false");
  mobileMenuToggle.setAttribute("aria-label", "Открыть меню");
  document.body.classList.remove("menu-open");
  updatePageState();

  if (restoreFocus && mobileReturnFocus instanceof HTMLElement) {
    mobileReturnFocus.focus();
  }

  mobileReturnFocus = null;
}

function openMobileMenu() {
  if (!mobileMenu || !mobileMenuToggle || !mobileMenuOverlay) {
    return;
  }

  closePopover();
  mobileReturnFocus = document.activeElement;
  mobileMenu.hidden = false;
  mobileMenuOverlay.hidden = false;
  mobileMenuToggle.setAttribute("aria-expanded", "true");
  mobileMenuToggle.setAttribute("aria-label", "Закрыть меню");
  document.body.classList.add("menu-open");
  updatePageState();

  window.requestAnimationFrame(() => {
    const firstFocusable = getFocusableElements(mobileMenu)[0];
    firstFocusable?.focus();
  });
}

mobileMenuToggle?.addEventListener("click", () => {
  if (mobileMenu?.hidden) {
    openMobileMenu();
  } else {
    closeMobileMenu();
  }
});

mobileMenuClose?.addEventListener("click", () => closeMobileMenu());
mobileMenuOverlay?.addEventListener("click", () => closeMobileMenu());

mobileMenu?.addEventListener("click", (event) => {
  if (event.target.closest("a")) {
    closeMobileMenu({ restoreFocus: false });
  }
});

mobileServiceDetails.forEach((details) => {
  details.addEventListener("toggle", () => {
    if (!details.open) {
      return;
    }

    mobileServiceDetails.forEach((otherDetails) => {
      if (otherDetails !== details) {
        otherDetails.open = false;
      }
    });
  });
});

function createCityModelDialog() {
  const dialog = document.createElement("dialog");
  dialog.className = "city-model-dialog";
  dialog.id = "city-model-dialog";
  dialog.dataset.cityDialog = "";
  dialog.setAttribute("aria-labelledby", "city-model-dialog-title");
  dialog.innerHTML = `
    <div class="city-model-dialog__surface">
      <header class="city-model-dialog__header">
        <div>
          <p class="city-model-dialog__eyebrow">Схема для production</p>
          <h2 id="city-model-dialog-title">Как будет работать выбор города</h2>
        </div>
        <button class="city-model-dialog__close" type="button" aria-label="Закрыть окно" data-city-dialog-close>
          <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
            <path d="m5 5 14 14M19 5 5 19"></path>
          </svg>
        </button>
      </header>

      <div class="city-model-dialog__body">
        <section class="city-model-dialog__section" aria-labelledby="city-model-heading">
          <h3 id="city-model-heading">Итоговая модель</h3>
          <div class="city-model-dialog__model">
            <pre class="city-model-dialog__tree" aria-hidden="true"><code>/
├── surgut/
│   ├── razrabotka-sajtov/
│   ├── seo/
│   ├── kontekstnaya-reklama/
│   └── complex-marketing/
├── tyumen/
│   ├── razrabotka-sajtov/
│   ├── seo/
│   ├── kontekstnaya-reklama/
│   └── complex-marketing/
└── {new-city}/
    └── ...</code></pre>

            <div class="visually-hidden">
              <p>Полная схема городских страниц услуг:</p>
              <ul>
                <li>/surgut/razrabotka-sajtov/</li>
                <li>/surgut/seo/</li>
                <li>/surgut/kontekstnaya-reklama/</li>
                <li>/surgut/complex-marketing/</li>
                <li>/tyumen/razrabotka-sajtov/</li>
                <li>/tyumen/seo/</li>
                <li>/tyumen/kontekstnaya-reklama/</li>
                <li>/tyumen/complex-marketing/</li>
                <li>Для каждого нового города создаётся такая же отдельная ветка.</li>
              </ul>
            </div>

            <dl class="city-model-dialog__roles">
              <div>
                <dt><code>/</code></dt>
                <dd>Общая брендовая главная без закрепления за городом.</dd>
              </div>
              <div>
                <dt><code>/surgut/</code> и <code>/tyumen/</code></dt>
                <dd>Локальные главные.</dd>
              </div>
              <div>
                <dt><code>/{city}/{service}/</code></dt>
                <dd>Все коммерческие страницы услуг находятся внутри города.</dd>
              </div>
              <div>
                <dt><code>/{new-city}/</code></dt>
                <dd>Каждый новый город получает такую же самостоятельную ветку.</dd>
              </div>
              <div>
                <dt>Общие страницы услуг</dt>
                <dd><code>/seo/</code>, <code>/razrabotka-sajtov/</code> и другие общие страницы услуг в production не создаются.</dd>
              </div>
            </dl>
          </div>
        </section>

        <section class="city-model-dialog__section" aria-labelledby="city-navigation-heading">
          <h3 id="city-navigation-heading">Навигация</h3>
          <ol class="city-model-dialog__rules">
            <li>
              <span class="city-model-dialog__rule-number" aria-hidden="true">01</span>
              <p>В шапке всегда доступен явный выбор города. Выбранный город задаёт контекст ссылок на услуги: на <code>/surgut/</code> они ведут в <code>/surgut/.../</code>, на <code>/tyumen/</code> — в <code>/tyumen/.../</code>.</p>
            </li>
            <li>
              <span class="city-model-dialog__rule-number" aria-hidden="true">02</span>
              <p>При переключении города сохраняется текущая услуга.</p>
            </li>
            <li>
              <span class="city-model-dialog__rule-number" aria-hidden="true">03</span>
              <p>Если у выбранного города нужной услуги ещё нет, переход ведёт на городской хаб.</p>
            </li>
            <li>
              <span class="city-model-dialog__rule-number" aria-hidden="true">04</span>
              <p>Выбор пользователя можно запомнить локально, но нельзя автоматически перенаправлять его по IP.</p>
            </li>
            <li>
              <span class="city-model-dialog__rule-number" aria-hidden="true">05</span>
              <p>Все городские ссылки должны присутствовать в HTML и быть доступны поисковому роботу.</p>
            </li>
          </ol>

          <div class="city-model-dialog__switch-example">
            <strong>Переключение города сохраняет услугу</strong>
            <div>
              <code>/surgut/seo/</code>
              <span aria-label="и обратно">↔</span>
              <code>/tyumen/seo/</code>
            </div>
          </div>

          <p class="city-model-dialog__breadcrumbs"><strong>Хлебные крошки:</strong> <code>Главная → Тюмень → SEO-продвижение</code></p>
        </section>

        <section class="city-model-dialog__common" aria-labelledby="city-common-heading">
          <h3 id="city-common-heading">Общие страницы</h3>
          <p>Статьи, кейсы, о компании, контакты, цены и другие общие разделы работают без указания города в URL.</p>
        </section>

        <p class="city-model-dialog__prototype-note">Текущие страницы прототипа используются как содержательная основа будущих городских версий. Их технические адреса сейчас не изменяются.</p>
      </div>
    </div>
  `;
  document.body.append(dialog);
  return dialog;
}

const cityDialogOpeners = Array.from(
  document.querySelectorAll("[data-city-dialog-open]"),
);
const cityDialog = cityDialogOpeners.length > 0 ? createCityModelDialog() : null;
const cityDialogClose = cityDialog?.querySelector("[data-city-dialog-close]");
let cityDialogReturnFocus = null;

cityDialogOpeners.forEach((opener) => {
  opener.addEventListener("click", () => {
    if (
      !(cityDialog instanceof HTMLDialogElement) ||
      typeof cityDialog.showModal !== "function" ||
      cityDialog.open
    ) {
      return;
    }

    const openerIsInsideMobileMenu = mobileMenu?.contains(opener) ?? false;
    closePopover();

    if (openerIsInsideMobileMenu) {
      closeMobileMenu({ restoreFocus: false });
      cityDialogReturnFocus = mobileMenuToggle;
    } else {
      cityDialogReturnFocus = opener;
    }

    document.body.classList.add("city-dialog-open");
    cityDialog.showModal();
    window.requestAnimationFrame(() => {
      cityDialogClose?.focus({ preventScroll: true });
    });
    updatePageState();
  });
});

cityDialogClose?.addEventListener("click", () => cityDialog?.close());

cityDialog?.addEventListener("click", (event) => {
  if (event.target === cityDialog) {
    cityDialog.close();
  }
});

cityDialog?.addEventListener("close", () => {
  document.body.classList.remove("city-dialog-open");
  const visibleReturnTarget =
    cityDialogReturnFocus instanceof HTMLElement &&
    cityDialogReturnFocus.getClientRects().length > 0
      ? cityDialogReturnFocus
      : cityDialogOpeners.find((opener) => opener.getClientRects().length > 0);

  visibleReturnTarget?.focus();
  cityDialogReturnFocus = null;
  updatePageState();
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    if (mobileMenu && !mobileMenu.hidden) {
      event.preventDefault();
      closeMobileMenu();
      return;
    }

    if (openPopoverId) {
      event.preventDefault();
      closePopover({ restoreFocus: true });
    }
  }

  if (
    event.key !== "Tab" ||
    !mobileMenu ||
    mobileMenu.hidden
  ) {
    return;
  }

  const focusableElements = getFocusableElements(mobileMenu);

  if (focusableElements.length === 0) {
    event.preventDefault();
    return;
  }

  const firstFocusable = focusableElements[0];
  const lastFocusable = focusableElements.at(-1);

  if (event.shiftKey && document.activeElement === firstFocusable) {
    event.preventDefault();
    lastFocusable.focus();
  } else if (!event.shiftKey && document.activeElement === lastFocusable) {
    event.preventDefault();
    firstFocusable.focus();
  }
});

const mobileSticky = document.querySelector("[data-mobile-sticky]");
const contactSection = document.querySelector(
  ".contact-section, .medical-contact",
);
const footer = document.querySelector(".site-footer");
const pageHero = document.querySelector(
  ".service-hero, .blog-hero, .article-hero, .contacts-hero, .careers-hero, .medical-hero",
);
const inlinePrimaryActions = Array.from(
  document.querySelectorAll("main .button--primary, main .button--contact"),
);
const mobileBreakpoint = window.matchMedia("(max-width: 767px)");
let lastScrollPosition = window.scrollY;
let mobileStickyPausedByScroll = false;
let mobileStickyResumeTimer = null;

function elementTouchesViewport(element) {
  if (!element) {
    return false;
  }

  const rect = element.getBoundingClientRect();
  return rect.top < window.innerHeight && rect.bottom > 0;
}

function updatePageState() {
  header?.toggleAttribute("data-scrolled", window.scrollY > 8);

  if (!mobileSticky) {
    return;
  }

  const heroBottom = pageHero?.getBoundingClientRect().bottom ?? 0;
  const headerHeight = header?.offsetHeight ?? 0;
  const heroHasPassed = pageHero
    ? heroBottom <= headerHeight
    : window.scrollY > 400;
  const inlineActionIsVisible = inlinePrimaryActions.some(elementTouchesViewport);

  const shouldShow =
    mobileBreakpoint.matches &&
    heroHasPassed &&
    !mobileStickyPausedByScroll &&
    !inlineActionIsVisible &&
    !elementTouchesViewport(contactSection) &&
    !elementTouchesViewport(footer) &&
    document.body.classList.contains("menu-open") === false &&
    document.body.classList.contains("city-dialog-open") === false;

  mobileSticky.dataset.visible = shouldShow ? "true" : "false";
}

let pageStateFrame = null;

function requestPageStateUpdate() {
  if (pageStateFrame !== null) {
    return;
  }

  pageStateFrame = window.requestAnimationFrame(() => {
    updatePageState();
    pageStateFrame = null;
  });
}

function handlePageScroll() {
  const currentScrollPosition = window.scrollY;
  const scrollDelta = currentScrollPosition - lastScrollPosition;

  if (mobileBreakpoint.matches && Math.abs(scrollDelta) > 3) {
    mobileStickyPausedByScroll = scrollDelta > 0;

    if (mobileStickyResumeTimer !== null) {
      window.clearTimeout(mobileStickyResumeTimer);
    }

    if (scrollDelta > 0) {
      mobileStickyResumeTimer = window.setTimeout(() => {
        mobileStickyPausedByScroll = false;
        mobileStickyResumeTimer = null;
        requestPageStateUpdate();
      }, 700);
    }
  }

  lastScrollPosition = currentScrollPosition;
  requestPageStateUpdate();
}

window.addEventListener("scroll", handlePageScroll, { passive: true });
window.addEventListener("resize", () => {
  if (window.matchMedia("(min-width: 1024px)").matches) {
    closeMobileMenu({ restoreFocus: false });
  }

  requestPageStateUpdate();
});

mobileBreakpoint.addEventListener?.("change", requestPageStateUpdate);
updatePageState();
