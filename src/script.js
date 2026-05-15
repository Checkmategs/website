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
  const cards = [...root.querySelectorAll(".benefits__card")];
  const prevBtn = root.querySelector("[data-benefits-prev]");
  const nextBtn = root.querySelector("[data-benefits-next]");

  if (!scroller || !cards.length) return;

  const activeIndex = () => {
    const anchor = scroller.scrollLeft + scroller.clientWidth * 0.15;
    let index = 0;
    let min = Infinity;
    cards.forEach((card, i) => {
      const dist = Math.abs(card.offsetLeft - anchor);
      if (dist < min) {
        min = dist;
        index = i;
      }
    });
    return index;
  };

  const goTo = (index) => {
    cards[Math.max(0, Math.min(cards.length - 1, index))]?.scrollIntoView({
      behavior: "smooth",
      inline: "start",
      block: "nearest",
    });
  };

  const updateNav = () => {
    const i = activeIndex();
    if (prevBtn) prevBtn.disabled = i <= 0;
    if (nextBtn) nextBtn.disabled = i >= cards.length - 1;
  };

  prevBtn?.addEventListener("click", () => goTo(activeIndex() - 1));
  nextBtn?.addEventListener("click", () => goTo(activeIndex() + 1));
  scroller.addEventListener("scroll", updateNav, { passive: true });
  window.addEventListener("resize", updateNav);
  updateNav();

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
      { root: scroller, threshold: 0.4 }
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
  initCookieBanner();
});
