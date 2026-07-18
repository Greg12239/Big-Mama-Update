const loader = document.querySelector("[data-loader]");
const header = document.querySelector("[data-header]");
const nav = document.querySelector("[data-nav]");
const menuToggle = document.querySelector("[data-menu-toggle]");
const progress = document.querySelector(".scroll-progress");
const revealItems = document.querySelectorAll(".reveal");
const parallaxItems = document.querySelectorAll("[data-parallax]");
const scrollMotionItems = document.querySelectorAll("[data-scroll-motion]");
const ingredients = document.querySelectorAll(".ingredient, .ingredient-photo");
const magneticItems = document.querySelectorAll(".magnetic");
const menuTitle = document.querySelector("[data-menu-title]");
const menuTabs = document.querySelectorAll("[data-menu-tab]");
const menuPanels = document.querySelectorAll("[data-menu-panel]");
const menuCategorySwitcher = document.querySelector(".menu-category-switcher");
const menuOrderRoot = document.querySelector(".menu-panels");
const tokyoRotator = document.querySelector("[data-tokyo-card] .tokyo-image-rotator");
const locationMapElement = document.querySelector("[data-location-map]");
const locationMapCard = locationMapElement?.closest(".location-map-card");
const locationMapStatus = document.querySelector("[data-map-status]");
const locationMapFallback = document.querySelector("[data-map-fallback]");
let menuSwitchTimer;
let activeOrderChooser = null;

const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const menuTitleSwitchDuration = prefersReducedMotion ? 0 : 260;
const menuPanelSwitchDuration = prefersReducedMotion ? 0 : 210;
const menuPanelEntryDuration = prefersReducedMotion ? 0 : 520;
const loaderExitDelay = 2150;

if (loader) {
  document.body.classList.add("is-loading");
}

function finishLoader({ immediate = false } = {}) {
  if (loader?.classList.contains("is-hidden")) return;

  if (!loader) {
    document.body.classList.remove("is-loading");
    document.body.classList.add("is-loaded");
    return;
  }

  if (immediate) {
    loader.classList.add("is-hidden");
    document.body.classList.remove("is-loading");
    document.body.classList.add("is-loaded");
    return;
  }

  loader.classList.add("is-exiting");

  window.setTimeout(() => {
    loader.classList.add("is-hidden");
    document.body.classList.remove("is-loading");
    document.body.classList.add("is-loaded");
  }, 520);
}

if (prefersReducedMotion) {
  window.setTimeout(() => finishLoader({ immediate: true }), 240);
} else {
  window.setTimeout(() => finishLoader(), loaderExitDelay);
}

const revealObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        revealObserver.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.16 }
);

revealItems.forEach((item, index) => {
  item.style.transitionDelay = `${Math.min(index * 45, 240)}ms`;
  revealObserver.observe(item);
});

function updateScrollUI() {
  const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
  const progressWidth = maxScroll > 0 ? (window.scrollY / maxScroll) * 100 : 0;

  progress.style.width = `${progressWidth}%`;
  header?.classList.toggle("is-scrolled", window.scrollY > 24);

  if (!prefersReducedMotion) {
    parallaxItems.forEach((item) => {
      const depth = Number(item.dataset.parallax || 0);
      item.style.transform = `translate3d(0, ${window.scrollY * depth * -0.12}px, 0)`;
    });

    scrollMotionItems.forEach((item) => {
      const rect = item.getBoundingClientRect();
      const viewportMiddle = window.innerHeight * 0.5;
      const elementMiddle = rect.top + rect.height * 0.5;
      const distance = viewportMiddle - elementMiddle;
      const range = window.innerHeight + rect.height;
      const progress = Math.max(-1, Math.min(1, distance / range));
      const x = Number(item.dataset.scrollX || 0) * progress;
      const y = Number(item.dataset.scrollY || 0) * progress;
      const rotate = Number(item.dataset.scrollRotate || 0) * progress;

      item.style.setProperty("--motion-x", `${x.toFixed(2)}px`);
      item.style.setProperty("--motion-y", `${y.toFixed(2)}px`);
      item.style.setProperty("--motion-rotate", `${rotate.toFixed(3)}deg`);
    });

    ingredients.forEach((item) => {
      const stage = item.closest("[data-ingredient-stage]");
      if (!stage) return;

      const rect = stage.getBoundingClientRect();
      const viewportMiddle = window.innerHeight * 0.5;
      const distance = viewportMiddle - rect.top;
      const depth = Number(item.dataset.depth || 0.1);
      const limited = Math.max(-80, Math.min(110, distance * depth));
      const rotate = Math.max(-7, Math.min(7, limited * 0.05));

      item.style.transform = `translate3d(0, ${limited}px, 0) rotate(${rotate}deg)`;
    });
  }
}

let ticking = false;
window.addEventListener(
  "scroll",
  () => {
    if (ticking) return;

    window.requestAnimationFrame(() => {
      updateScrollUI();
      ticking = false;
    });
    ticking = true;
  },
  { passive: true }
);

updateScrollUI();

function centerMenuTab(tab, { behavior = "smooth" } = {}) {
  if (!menuCategorySwitcher || !tab) return;

  const maxScrollLeft = menuCategorySwitcher.scrollWidth - menuCategorySwitcher.clientWidth;
  if (maxScrollLeft <= 1) return;

  const tabCenter = tab.offsetLeft + tab.offsetWidth / 2;
  const centeredLeft = tabCenter - menuCategorySwitcher.clientWidth / 2;

  menuCategorySwitcher.scrollTo({
    left: Math.max(0, Math.min(maxScrollLeft, centeredLeft)),
    behavior,
  });
}

menuPanels.forEach((panel) => {
  if (panel.classList.contains("is-active")) {
    panel.querySelectorAll(".menu-card").forEach((card, index) => {
      card.style.transitionDelay = prefersReducedMotion ? "0ms" : `${Math.min(index * 70, 180)}ms`;
      card.classList.add("is-menu-visible", "is-visible");
    });
  }
});

const initialMenuTab = Array.from(menuTabs).find((tab) => tab.getAttribute("aria-selected") === "true");
if (initialMenuTab) {
  const centerInitialMenuTab = () => centerMenuTab(initialMenuTab, { behavior: "auto" });
  window.requestAnimationFrame(centerInitialMenuTab);
  window.addEventListener("load", centerInitialMenuTab, { once: true });
}

function setOrderChooserState(chooser, isOpen) {
  const toggle = chooser?.querySelector("[data-order-toggle]");
  const options = chooser?.querySelector(".menu-card__delivery-options");
  const providerLinks = chooser?.querySelectorAll("[data-order-provider]");

  if (!chooser || !toggle || !options || !providerLinks) return;

  chooser.classList.toggle("is-order-open", isOpen);
  toggle.setAttribute("aria-expanded", String(isOpen));
  options.setAttribute("aria-hidden", String(!isOpen));
  providerLinks.forEach((link) => {
    if (isOpen) link.removeAttribute("tabindex");
    else link.setAttribute("tabindex", "-1");
  });

  if (isOpen) activeOrderChooser = chooser;
  else if (activeOrderChooser === chooser) activeOrderChooser = null;
}

function closeActiveOrderChooser({ restoreFocus = false } = {}) {
  if (!activeOrderChooser) return;

  const toggle = activeOrderChooser.querySelector("[data-order-toggle]");
  setOrderChooserState(activeOrderChooser, false);
  if (restoreFocus) toggle?.focus();
}

function openOrderChooser(chooser) {
  if (activeOrderChooser && activeOrderChooser !== chooser) {
    closeActiveOrderChooser();
  }

  setOrderChooserState(chooser, true);
}

menuOrderRoot?.addEventListener("click", (event) => {
  if (!(event.target instanceof Element)) return;

  const toggle = event.target.closest("[data-order-toggle]");
  if (toggle) {
    const chooser = toggle.closest("[data-order-chooser]");
    if (!chooser) return;

    if (activeOrderChooser === chooser) closeActiveOrderChooser();
    else openOrderChooser(chooser);
    return;
  }

  if (event.target.closest("[data-order-provider]")) {
    closeActiveOrderChooser();
  }
});

document.addEventListener("click", (event) => {
  if (!activeOrderChooser || activeOrderChooser.contains(event.target)) return;
  closeActiveOrderChooser();
});

document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape" || !activeOrderChooser) return;

  event.preventDefault();
  closeActiveOrderChooser({ restoreFocus: true });
});

menuTabs.forEach((tab) => {
  tab.addEventListener("click", () => {
    const target = tab.dataset.menuTab;
    const currentPanel = Array.from(menuPanels).find((panel) => panel.classList.contains("is-active"));
    const nextPanel = Array.from(menuPanels).find((panel) => panel.dataset.menuPanel === target);

    if (!target || !nextPanel || currentPanel === nextPanel || tab.getAttribute("aria-disabled") === "true") return;

    closeActiveOrderChooser();
    window.clearTimeout(menuSwitchTimer);

    menuTabs.forEach((item) => {
      const isCurrent = item === tab;
      item.classList.toggle("is-active", isCurrent);
      item.setAttribute("aria-selected", String(isCurrent));
      item.tabIndex = isCurrent ? 0 : -1;
    });

    centerMenuTab(tab, { behavior: prefersReducedMotion ? "auto" : "smooth" });

    if (menuTitle && tab.dataset.titleSrc) {
      menuTitle.classList.add("is-switching");
      menuTitle.src = tab.dataset.titleSrc;
      menuTitle.alt = tab.dataset.titleAlt || tab.textContent.trim();
      if (tab.dataset.titleWidth) menuTitle.width = Number(tab.dataset.titleWidth);
      if (tab.dataset.titleHeight) menuTitle.height = Number(tab.dataset.titleHeight);
      menuTitle.classList.toggle("is-chicken-title", target === "chicken");

      window.setTimeout(() => {
        menuTitle.classList.remove("is-switching");
      }, menuTitleSwitchDuration);
    }

    currentPanel?.classList.add("is-leaving");
    currentPanel?.querySelectorAll(".menu-card").forEach((card, index) => {
      card.style.transitionDelay = prefersReducedMotion ? "0ms" : `${Math.min(index * 35, 90)}ms`;
      card.classList.remove("is-menu-visible");
    });

    menuSwitchTimer = window.setTimeout(() => {
      currentPanel?.classList.remove("is-active", "is-leaving");
      if (currentPanel) currentPanel.hidden = true;

      nextPanel.hidden = false;
      nextPanel.classList.add("is-active", "is-entering");

      const cards = nextPanel.querySelectorAll(".menu-card");
      cards.forEach((card, index) => {
        card.style.transitionDelay = prefersReducedMotion ? "0ms" : `${120 + Math.min(index * 75, 220)}ms`;
        card.classList.add("is-visible");
        card.classList.remove("is-menu-visible");
      });

      window.requestAnimationFrame(() => {
        cards.forEach((card) => card.classList.add("is-menu-visible"));
        window.setTimeout(() => nextPanel.classList.remove("is-entering"), menuPanelEntryDuration);
      });
    }, menuPanelSwitchDuration);
  });

  tab.addEventListener("keydown", (event) => {
    const enabledTabs = Array.from(menuTabs).filter((item) => item.getAttribute("aria-disabled") !== "true");
    const currentIndex = enabledTabs.indexOf(tab);
    let nextIndex = currentIndex;

    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      nextIndex = (currentIndex + 1) % enabledTabs.length;
    } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      nextIndex = (currentIndex - 1 + enabledTabs.length) % enabledTabs.length;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = enabledTabs.length - 1;
    } else {
      return;
    }

    event.preventDefault();
    const nextTab = enabledTabs[nextIndex];
    nextTab.focus();
    nextTab.click();
  });
});

if (tokyoRotator) {
  const tokyoImages = tokyoRotator.querySelectorAll(".tokyo-image");
  let activeTokyoImage = 0;

  tokyoImages.forEach((image) => {
    const preload = new Image();
    preload.src = image.currentSrc || image.src;
  });

  if (!prefersReducedMotion && tokyoImages.length === 2) {
    window.setInterval(() => {
      tokyoImages[activeTokyoImage].classList.remove("is-active");
      activeTokyoImage = (activeTokyoImage + 1) % tokyoImages.length;
      tokyoImages[activeTokyoImage].classList.add("is-active");
    }, 2500);
  }
}

document.querySelectorAll("[data-review-deck]").forEach((deck) => {
  const reviewCards = Array.from(deck.querySelectorAll("[data-review-card]"));
  if (!reviewCards.length) return;
  const hoverQuery = window.matchMedia("(hover: hover) and (pointer: fine)");
  const transitionLockMs = prefersReducedMotion ? 0 : 400;
  let activeIndex = reviewCards.findIndex((card) => card.classList.contains("is-active"));
  let isTransitionLocked = false;
  let transitionLockTimer;

  if (activeIndex < 0) activeIndex = 0;

  function lockReviewTransition() {
    if (!transitionLockMs) return;

    isTransitionLocked = true;
    window.clearTimeout(transitionLockTimer);
    transitionLockTimer = window.setTimeout(() => {
      isTransitionLocked = false;
    }, transitionLockMs);
  }

  function setActiveReview(nextIndex) {
    if (Number.isNaN(nextIndex)) return;
    if (nextIndex === activeIndex || nextIndex < 0 || nextIndex >= reviewCards.length) return;
    if (isTransitionLocked) return;

    activeIndex = nextIndex;
    reviewCards.forEach((card, index) => {
      const position = (index - activeIndex + reviewCards.length) % reviewCards.length;
      const isActive = index === activeIndex;

      card.classList.toggle("is-active", isActive);
      card.classList.toggle("is-right", position === 1);
      card.classList.toggle("is-left", position === reviewCards.length - 1);
      card.setAttribute("aria-pressed", String(isActive));
    });

    lockReviewTransition();
  }

  reviewCards.forEach((card) => {
    const cardIndex = Number(card.dataset.reviewCard);

    card.addEventListener("pointerenter", (event) => {
      if (event.pointerType === "touch") return;
      if (!hoverQuery.matches || cardIndex === activeIndex) return;
      setActiveReview(cardIndex);
    });

    card.addEventListener("click", () => {
      setActiveReview(cardIndex);
    });

    card.addEventListener("keydown", (event) => {
      if (event.key !== "Enter" && event.key !== " ") return;

      event.preventDefault();
      setActiveReview(cardIndex);
    });
  });

  reviewCards.forEach((card, index) => {
    const position = (index - activeIndex + reviewCards.length) % reviewCards.length;
    const isActive = index === activeIndex;

    card.classList.toggle("is-active", isActive);
    card.classList.toggle("is-right", position === 1);
    card.classList.toggle("is-left", position === reviewCards.length - 1);
    card.setAttribute("aria-pressed", String(isActive));
  });
});

menuToggle?.addEventListener("click", () => {
  const isOpen = nav.classList.toggle("is-open");
  menuToggle.classList.toggle("is-open", isOpen);
  menuToggle.setAttribute("aria-expanded", String(isOpen));
});

nav?.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", () => {
    nav.classList.remove("is-open");
    menuToggle?.classList.remove("is-open");
    menuToggle?.setAttribute("aria-expanded", "false");
  });
});

if (!prefersReducedMotion) {
  magneticItems.forEach((item) => {
    item.addEventListener("mousemove", (event) => {
      const rect = item.getBoundingClientRect();
      const x = event.clientX - rect.left - rect.width / 2;
      const y = event.clientY - rect.top - rect.height / 2;

      item.style.transform = `translate3d(${x * 0.08}px, ${y * 0.1 - 2}px, 0)`;
    });

    item.addEventListener("mouseleave", () => {
      item.style.transform = "";
    });
  });
}

function showLocationMapFallback() {
  if (locationMapStatus) locationMapStatus.hidden = true;
  if (locationMapFallback) locationMapFallback.hidden = false;
  locationMapElement?.setAttribute("aria-busy", "false");
}

function initLocationMap() {
  if (!locationMapElement || locationMapElement.dataset.mapInitialized === "true") return;
  if (!window.L) {
    showLocationMapFallback();
    return;
  }

  locationMapElement.dataset.mapInitialized = "true";

  try {
    const coordinates = [38.0349902, 23.7386331];
    const map = window.L.map(locationMapElement, {
      center: coordinates,
      zoom: 16,
      scrollWheelZoom: false,
      keyboard: false,
      zoomAnimation: !prefersReducedMotion,
      fadeAnimation: !prefersReducedMotion,
      markerZoomAnimation: !prefersReducedMotion,
    });

    const tileLayer = window.L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      subdomains: "abc",
      maxZoom: 19,
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors',
    }).addTo(map);

    const getMarkerGeometry = () => {
      if (window.matchMedia("(max-width: 560px)").matches) {
        return { iconSize: [51, 72], iconAnchor: [26, 68], popupAnchor: [0, -64] };
      }

      if (window.matchMedia("(max-width: 1024px)").matches) {
        return { iconSize: [68, 96], iconAnchor: [34, 90], popupAnchor: [0, -85] };
      }

      return { iconSize: [86, 122], iconAnchor: [43, 115], popupAnchor: [0, -108] };
    };

    const createMarkerIcon = () => window.L.icon({
      iconUrl: "public/assets/contact/big-mama-map-pin.png",
      ...getMarkerGeometry(),
      className: "big-mama-map-marker",
    });

    const marker = window.L.marker(coordinates, {
      icon: createMarkerIcon(),
      title: "Big Mama Burgers n' Fries",
      alt: "Big Mama map pin",
      keyboard: true,
      riseOnHover: true,
    })
      .addTo(map)
      .bindPopup(
        "<strong>Big Mama Burgers n' Fries</strong>Leof. Dekelias 114<br>Nea Filadelfia 143 41"
      );

    [window.matchMedia("(max-width: 560px)"), window.matchMedia("(max-width: 1024px)")].forEach((query) => {
      query.addEventListener("change", () => marker.setIcon(createMarkerIcon()));
    });

    tileLayer.once("load", () => {
      locationMapCard?.classList.add("is-map-ready");
      if (locationMapStatus) locationMapStatus.hidden = true;
      if (locationMapFallback) locationMapFallback.hidden = true;
      locationMapElement.setAttribute("aria-busy", "false");
    });

    tileLayer.once("tileerror", showLocationMapFallback);
    window.requestAnimationFrame(() => map.invalidateSize(false));
  } catch {
    showLocationMapFallback();
  }
}

initLocationMap();
