// ------- Osmo [https://osmo.supply/] ------- //

function initWillemLoadingAnimation() {

  const container = document.querySelector(".willem-header");
  const loadingLetter = container.querySelectorAll(".willem__letter");
  const box = container.querySelectorAll(".willem-loader__box");
  const growingImage = container.querySelectorAll(".willem__growing-image");
  const headingStart = container.querySelectorAll(".willem__h1-start");
  const headingEnd = container.querySelectorAll(".willem__h1-end");
  const coverImageExtra = container.querySelectorAll(".willem__cover-image-extra");
  const headerLetter = container.querySelectorAll(".willem__letter-white");
  const navLinks = container.querySelectorAll(".willen-nav a, .osmo-credits__p");
  
  
  /* GSAP Timeline */
  const tl = gsap.timeline({
    defaults: {
      ease: "expo.inOut",
    },
    onStart: () => {
      container.classList.remove('is--hidden');
    }
  });
  
  /* Start of Timeline */
  if (loadingLetter) {
    tl.from(loadingLetter, {
      yPercent: 100,
      stagger: 0.025,
      duration: 1.25
    });
  }
  
  if (box.length) {
    tl.fromTo(box, {
      width: "0em",
    },{
      width: "1em",
      duration: 1.25
    }, "< 1.25");
  }

  if (box.length) {
    tl.fromTo(growingImage, {
      width: "0%",
    },{
      width: "100%",
      duration: 1.25
    }, "<");
  }
  
  if (headingStart.length) {
    tl.fromTo(headingStart, {
      x: "0em",
    },{
      x: "-0.05em",
      duration: 1.25
    }, "<");
  }
  
  if (headingEnd.length) {
    tl.fromTo(headingEnd, {
      x: "0em",
    },{
      x: "0.05em",
      duration: 1.25
    }, "<");
  }

  if (coverImageExtra.length) {
    tl.fromTo(coverImageExtra, {
      opacity: 1,
    },{
      opacity: 0,
      duration: 0.05,
      ease: "none",
      stagger: 0.5
    }, "-=0.05");
  }
    
  if (growingImage.length) {
    tl.to(growingImage, {
      width: "100vw",
      height: "100dvh",
      duration: 2
    }, "< 1.25");
  }
  
  if (box.length) {
    tl.to(box, {
      width: "110vw",
      duration: 2
    }, "<");
  }
  
  if (headerLetter.length) {
    tl.from(headerLetter, {
      yPercent: 100,
      duration: 1.25,
      ease: "expo.out",
      stagger: 0.025
    }, "< 1.2");
  }

  if (navLinks.length) {
    tl.from(navLinks, {
      yPercent: 100,
      duration: 1.25,
      ease: "expo.out",
      stagger: 0.1
    }, "<");
  }
}

function initBenefits() {
  const root = document.querySelector("[data-benefits]");
  if (!root) return;

  const scroller = root.querySelector("[data-benefits-scroller]");
  const track = scroller?.querySelector(".benefits__track");
  const prevBtn = root.querySelector("[data-benefits-prev]");
  const nextBtn = root.querySelector("[data-benefits-next]");

  if (!scroller || !track) return;

  const duplicate = track.cloneNode(true);
  duplicate.classList.add("benefits__track--duplicate");
  duplicate.setAttribute("aria-hidden", "true");

  const marqueeTrack = document.createElement("div");
  marqueeTrack.className = "benefits__marquee-track";
  track.replaceWith(marqueeTrack);
  marqueeTrack.appendChild(track);
  marqueeTrack.appendChild(duplicate);

  const AUTO_SCROLL_PX_PER_SEC = 22;
  const USER_SCROLL_PAUSE_MS = 2600;

  const prefersReducedMotionMq = window.matchMedia("(prefers-reduced-motion: reduce)");
  /* Целые px scrollLeft в части движков «съедают» малые приращения — копим дробь */
  let autoScrollFraction = 0;

  let benefitCardHoverDepth = 0;
  marqueeTrack.querySelectorAll(".benefits__card").forEach((card) => {
    card.addEventListener("mouseenter", () => {
      benefitCardHoverDepth++;
    });
    card.addEventListener("mouseleave", () => {
      benefitCardHoverDepth = Math.max(0, benefitCardHoverDepth - 1);
    });
  });

  const normalizeLoopPosition = () => {
    const loopW = track.offsetWidth;
    if (loopW <= 0) return;

    let left = scroller.scrollLeft;
    while (left >= loopW) left -= loopW;
    while (left < 0) left += loopW;

    if (Math.abs(left - scroller.scrollLeft) > 0.5) {
      scroller.scrollLeft = left;
    }
  };

  let userInteractUntil = 0;

  /* scroll часто всплывает асинхронно после programmatic scrollLeft — не использовать для паузы авто */
  scroller.addEventListener("scroll", normalizeLoopPosition, { passive: true });

  const pauseAutoFromUserGesture = () => {
    userInteractUntil = performance.now() + USER_SCROLL_PAUSE_MS;
  };

  scroller.addEventListener(
    "wheel",
    (e) => {
      /* Вертикальный скролл страницы над блоком не должен гасить автопрокрутку */
      const ax = Math.abs(e.deltaX);
      const ay = Math.abs(e.deltaY);
      if (ax <= ay && ax < 8) return;
      pauseAutoFromUserGesture();
    },
    { passive: true }
  );
  scroller.addEventListener("touchstart", pauseAutoFromUserGesture, { passive: true });

  window.addEventListener("resize", normalizeLoopPosition);

  const cardStepPx = () => {
    const card = track.querySelector(".benefits__card");
    if (!card) return Math.max(160, scroller.clientWidth * 0.25);

    const gap = parseFloat(getComputedStyle(track).gap) || 0;
    return card.getBoundingClientRect().width + gap;
  };

  const scrollByCards = (dir) => {
    scroller.scrollLeft += dir * cardStepPx();
    normalizeLoopPosition();
    pauseAutoFromUserGesture();
  };

  prevBtn?.addEventListener("click", () => scrollByCards(-1));
  nextBtn?.addEventListener("click", () => scrollByCards(1));

  scroller.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      scrollByCards(-1);
    }
    if (e.key === "ArrowRight") {
      e.preventDefault();
      scrollByCards(1);
    }
  });

  let lastTs = performance.now();

  const tick = (now) => {
    requestAnimationFrame(tick);

    const hoverPaused = benefitCardHoverDepth > 0;
    const userPaused = now < userInteractUntil;
    const reducedMotion = prefersReducedMotionMq.matches;
    const speedScale = reducedMotion ? 0.35 : 1;

    if (!hoverPaused && !userPaused) {
      const dt = Math.min(0.064, Math.max(0, (now - lastTs) / 1000));
      lastTs = now;

      autoScrollFraction += AUTO_SCROLL_PX_PER_SEC * speedScale * dt;
      const pixels = Math.trunc(autoScrollFraction);
      if (pixels !== 0) {
        autoScrollFraction -= pixels;
        scroller.scrollLeft += pixels;
        normalizeLoopPosition();
      }
    } else {
      lastTs = now;
      autoScrollFraction = 0;
    }
  };

  normalizeLoopPosition();
  requestAnimationFrame(tick);

  const videos = root.querySelectorAll(".benefits__card--media video");
  if (videos.length) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const video = entry.target;
          if (entry.isIntersecting) {
            video.play().catch(() => {});
          } else {
            video.pause();
          }
        });
      },
      { root: scroller, threshold: 0.35 }
    );
    videos.forEach((video) => io.observe(video));
  }
}

function initModulesSection() {
  const section = document.querySelector(".modules-section");
  if (!section) return;

  const tabs = section.querySelectorAll(".modules-section__tab");
  const panels = section.querySelectorAll(".modules-section__tab-panel");
  const lists = section.querySelectorAll(".modules-section__list");
  const viewport = section.querySelector(".modules-section__list-viewport");
  const thumb = section.querySelector(".modules-section__scrollbar-thumb");
  const scrollbar = section.querySelector(".modules-section__scrollbar");

  const updateScrollbar = () => {
    if (!viewport || !thumb || !scrollbar) return;

    const { scrollTop, scrollHeight, clientHeight } = viewport;
    const trackHeight = scrollbar.clientHeight - 100;

    if (scrollHeight <= clientHeight) {
      thumb.style.opacity = "0";
      return;
    }

    thumb.style.opacity = "1";
    const thumbHeight = Math.max(80, (clientHeight / scrollHeight) * trackHeight);
    const maxOffset = trackHeight - thumbHeight;
    const offset = (scrollTop / (scrollHeight - clientHeight)) * maxOffset;

    thumb.style.height = `${thumbHeight}px`;
    thumb.style.transform = `translateY(${offset}px)`;
  };

  const showTab = (tabId) => {
    tabs.forEach((tab) => {
      const isActive = tab.dataset.tab === tabId;
      tab.classList.toggle("is-active", isActive);
      tab.setAttribute("aria-selected", isActive ? "true" : "false");
    });

    panels.forEach((panel) => {
      panel.hidden = panel.dataset.panel !== tabId;
    });

    lists.forEach((list) => {
      const isActive = list.dataset.list === tabId;
      list.hidden = !isActive;
      list.classList.toggle("is-active", isActive);
    });

    if (viewport) {
      viewport.scrollTop = 0;
    }

    updateScrollbar();
  };

  tabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      if (tab.classList.contains("is-active")) return;
      showTab(tab.dataset.tab);
    });
  });

  if (viewport) {
    viewport.addEventListener("scroll", updateScrollbar, { passive: true });
    window.addEventListener("resize", updateScrollbar);
    updateScrollbar();
  }
}

function initDemoModal() {
  const root = document.querySelector("[data-demo-modal]");
  if (!root) return;

  const backdrop = root.querySelector("[data-demo-modal-dismiss]");
  const dialog = root.querySelector("[data-demo-modal-dialog]");
  const openers = document.querySelectorAll("[data-demo-modal-open]");
  const form = root.querySelector(".demo-modal__form");

  if (!backdrop || !dialog) return;

  let lastFocus = null;

  const open = () => {
    lastFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    root.hidden = false;
    root.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    window.requestAnimationFrame(() => {
      const focusTarget =
        dialog.querySelector(".demo-modal__input") || dialog.querySelector(".demo-modal__submit");
      focusTarget?.focus({ preventScroll: true });
    });
  };

  const close = () => {
    root.hidden = true;
    root.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
    lastFocus?.focus({ preventScroll: true });
    lastFocus = null;
  };

  openers.forEach((el) => {
    el.addEventListener("click", (e) => {
      e.preventDefault();
      open();
    });
  });

  backdrop.addEventListener("click", close);

  form?.addEventListener("submit", (e) => {
    e.preventDefault();
    close();
  });

  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape" || root.hidden) return;
    close();
  });
}

const COOKIE_CONSENT_KEY = "b33-cookie-consent";

function initCookieBanner() {
  const banner = document.querySelector("[data-cookie-banner]");
  if (!banner) return;

  const acceptBtn = banner.querySelector("[data-cookie-accept]");
  const declineBtn = banner.querySelector("[data-cookie-decline]");

  const hide = () => {
    banner.classList.remove("is-visible");
    const onEnd = (event) => {
      if (event.propertyName !== "opacity") return;
      banner.removeEventListener("transitionend", onEnd);
      banner.hidden = true;
    };
    banner.addEventListener("transitionend", onEnd);
  };

  if (localStorage.getItem(COOKIE_CONSENT_KEY)) {
    banner.hidden = true;
    return;
  }

  banner.hidden = false;
  requestAnimationFrame(() => {
    requestAnimationFrame(() => banner.classList.add("is-visible"));
  });

  acceptBtn?.addEventListener("click", () => {
    localStorage.setItem(COOKIE_CONSENT_KEY, "accepted");
    hide();
  });

  declineBtn?.addEventListener("click", () => {
    localStorage.setItem(COOKIE_CONSENT_KEY, "declined");
    hide();
  });
}

// Initialize Willem Loading Animation
document.addEventListener('DOMContentLoaded', () => {
  initWillemLoadingAnimation();
  initBenefits();
  initModulesSection();
  initDemoModal();
  initCookieBanner();
});
