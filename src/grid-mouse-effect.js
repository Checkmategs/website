/**
 * Grid mouse effect on images (canvas-grid-mouse-effect).
 * initGridEffect(container) | initGridEffects(selector)
 */
(function () {
  const DEFAULT_MAX_DIM = 2000;
  const DEFAULT_BOX_SIZE = 96;

  function prefersReducedMotion() {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  function initGridEffect(container, options = {}) {
    if (!(container instanceof HTMLElement)) return null;
    if (container.dataset.gridReady === "true") return null;
    if (prefersReducedMotion()) return null;
    if (typeof gsap === "undefined") {
      console.warn("[grid-mouse-effect] GSAP is required");
      return null;
    }

    const maxDim = options.maxDim || DEFAULT_MAX_DIM;
    const boxSize =
      Number(container.dataset.gridBox) || options.boxSize || DEFAULT_BOX_SIZE;
    const fade = container.hasAttribute("data-grid-fade") || options.fade;
    const dots = container.hasAttribute("data-grid-dots") || options.dots;
    const dotColor = container.dataset.gridDotColor || options.dotColor || "#fff";
    const lazy = options.lazy !== false;

    let canvas = container.querySelector(".grid-effect__canvas");
    let sourceImg = container.querySelector(".grid-effect__source");

    if (!canvas) {
      canvas = document.createElement("canvas");
      canvas.className = "grid-effect__canvas";
      canvas.setAttribute("aria-hidden", "true");
      container.prepend(canvas);
    }

    const imageUrl =
      container.dataset.gridImage ||
      options.imageUrl ||
      (sourceImg && (sourceImg.currentSrc || sourceImg.src));

    if (!imageUrl) return null;

    if (!sourceImg) {
      sourceImg = document.createElement("img");
      sourceImg.className = "grid-effect__source";
      sourceImg.src = imageUrl;
      sourceImg.alt = container.getAttribute("aria-label") || "";
      sourceImg.loading = "lazy";
      sourceImg.draggable = false;
      container.appendChild(sourceImg);
    } else if (!sourceImg.src) {
      sourceImg.src = imageUrl;
    }

    const ctx = canvas.getContext("2d");
    const bitmap = new Image();
    bitmap.decoding = "async";

    let cw = 0;
    let ch = 0;
    let sx = 1;
    let sy = 1;
    let cRect = canvas.getBoundingClientRect();
    let boxes = [];
    let tickerFn = null;
    let started = false;
    let destroyed = false;
    let observer = null;
    let cover = { sx: 0, sy: 0, sw: 0, sh: 0 };

    const T = Math.PI * 2;
    const m = { x: 0, y: 0, s: 1.5, x2: 0, y2: 0 };
    const xTo = gsap.quickTo(m, "x", { duration: 0.15, ease: "power3.out" });
    const yTo = gsap.quickTo(m, "y", { duration: 0.15, ease: "power3.out" });
    const sTo = gsap.quickTo(m, "s", { duration: 0.35, ease: "power2.out" });

    ctx.fillStyle = dotColor;

    function buildGrid() {
      boxes = [];
      for (let x = 0; x <= cw; x += boxSize) {
        for (let y = 0; y <= ch; y += boxSize) {
          boxes.push({ x, y });
        }
      }
      m.x = m.x2 = cw / 2;
      m.y = m.y2 = ch / 2;
    }

    function computeCoverCrop() {
      const nw = bitmap.naturalWidth || 1;
      const nh = bitmap.naturalHeight || 1;
      const dr = cw / ch;
      const ir = nw / nh;

      if (ir > dr) {
        cover.sh = nh;
        cover.sw = nh * dr;
        cover.sx = (nw - cover.sw) / 2;
        cover.sy = 0;
      } else {
        cover.sw = nw;
        cover.sh = nw / dr;
        cover.sx = 0;
        cover.sy = (nh - cover.sh) / 2;
      }
    }

    function updateRect() {
      cRect = canvas.getBoundingClientRect();
      if (cRect.width > 0 && cRect.height > 0) {
        sx = cw / cRect.width;
        sy = ch / cRect.height;
      }
    }

    function setCanvasSize() {
      updateRect();

      const displayW = Math.max(1, cRect.width);
      const displayH = Math.max(1, cRect.height);
      const displayAspect = displayW / displayH;

      if (displayAspect >= 1) {
        cw = maxDim;
        ch = Math.max(1, Math.round(maxDim / displayAspect));
      } else {
        ch = maxDim;
        cw = Math.max(1, Math.round(maxDim * displayAspect));
      }

      canvas.width = cw;
      canvas.height = ch;
      computeCoverCrop();
      buildGrid();
      updateRect();
    }

    function sourceRectForCell(cellX, cellY, srcSize) {
      const u = (cellX + srcSize / 2) / cw;
      const v = (cellY + srcSize / 2) / ch;
      const uw = srcSize / cw;
      const vh = srcSize / ch;

      return {
        sx: cover.sx + u * cover.sw,
        sy: cover.sy + v * cover.sh,
        sw: uw * cover.sw,
        sh: vh * cover.sh,
      };
    }

    function drawCell(cell) {
      const d = Math.hypot(cell.x - m.x, cell.y - m.y);
      const scale = 1 - gsap.utils.clamp(0, 1, d / cw / m.s);
      if (scale < 0.001) return;

      const boxScaled = boxSize * scale;
      const srcSize = boxSize - boxScaled;
      const src = sourceRectForCell(cell.x, cell.y, srcSize);

      if (fade) ctx.globalAlpha = scale;
      ctx.drawImage(
        bitmap,
        src.sx,
        src.sy,
        src.sw,
        src.sh,
        cell.x,
        cell.y,
        boxSize,
        boxSize
      );
      if (fade) ctx.globalAlpha = 1;
    }

    function drawDot(cell) {
      const d = Math.hypot(cell.x - m.x, cell.y - m.y);
      const scale = 1 - gsap.utils.clamp(0, 1, d / cw / m.s);
      if (scale < 0.001) return;
      ctx.beginPath();
      ctx.arc(cell.x, cell.y, boxSize * 0.15 * scale, 0, T);
      ctx.fill();
    }

    function update() {
      if (destroyed || !cw) return;

      const lag = Math.hypot(m.x - m.x2, m.y - m.y2);
      sTo(lag / cw * 2);

      ctx.clearRect(0, 0, cw, ch);
      ctx.drawImage(bitmap, cover.sx, cover.sy, cover.sw, cover.sh, 0, 0, cw, ch);
      boxes.forEach(drawCell);
      if (dots) boxes.forEach(drawDot);
    }

    function setPointerFromClient(clientX, clientY) {
      if (!cRect.width) updateRect();
      m.x2 = (clientX - cRect.left) * sx;
      m.y2 = (clientY - cRect.top) * sy;
      xTo(m.x2);
      yTo(m.y2);
    }

    function onPointerMove(e) {
      setPointerFromClient(e.clientX, e.clientY);
    }

    function start() {
      if (started || destroyed) return;

      updateRect();
      if (cRect.width < 4 || cRect.height < 4) {
        requestAnimationFrame(start);
        return;
      }

      started = true;
      container.dataset.gridReady = "true";
      setCanvasSize();

      if (!tickerFn) {
        tickerFn = update;
        gsap.ticker.add(tickerFn);
      }
      update();
    }

    function fail() {
      destroy({ keepMarkup: true });
      container.classList.add("grid-effect--failed");
      sourceImg.removeAttribute("aria-hidden");
    }

    function destroy(opts = {}) {
      destroyed = true;
      if (tickerFn) {
        gsap.ticker.remove(tickerFn);
        tickerFn = null;
      }
      container.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("resize", onResize);
      if (resizeObserver) resizeObserver.disconnect();
      if (observer) observer.disconnect();
      if (!opts.keepMarkup) container.remove();
    }

    function onResize() {
      if (!started) return;
      setCanvasSize();
    }

    function loadBitmap() {
      bitmap.onload = start;
      bitmap.onerror = fail;
      bitmap.src = imageUrl;
      if (bitmap.complete && bitmap.naturalWidth) start();
    }

    container.addEventListener("pointermove", onPointerMove, { passive: true });

    window.addEventListener("resize", onResize);
    const resizeObserver = new ResizeObserver(onResize);
    resizeObserver.observe(container);

    if (lazy && "IntersectionObserver" in window) {
      observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              observer.disconnect();
              observer = null;
              loadBitmap();
            }
          });
        },
        { rootMargin: "120px", threshold: 0.05 }
      );
      observer.observe(container);
    } else {
      loadBitmap();
    }

    return { destroy, container, canvas };
  }

  function initGridEffects(selector, options = {}) {
    const nodes = document.querySelectorAll(selector || ".grid-effect[data-grid-image]");
    const instances = [];

    nodes.forEach((node) => {
      const instance = initGridEffect(node, options);
      if (instance) instances.push(instance);
    });

    return instances;
  }

  window.initGridEffect = initGridEffect;
  window.initGridEffects = initGridEffects;
})();
