/**
 * OFFLINE Ring & Staggered Grid Morph Engine (AAKE Edition)
 * ---------------------------------------------------------
 * Faithfully replicates https://demo.filatov.design/offline/ & reference video:
 * - Upright studio cutouts standing on an elliptical 3D depth-of-field ring
 * - Smooth blur(0 -> 6.5px) & scale(1.165 -> 0.484) depth progression
 * - Autoplay rotation, momentum drag, wheel spin, keyboard arrows
 * - Custom 80x80px DRAG / VIEW floating cursor
 * - 1.25s staggered morph into clean editorial Grid with hover dimming
 */
export class OfflineRingEngine {
  constructor({
    rootEl,
    stageEl,
    bodiesLayerEl,
    gridCapsLayerEl,
    cursorEl,
    cursorInEl,
    onActiveLookChange,
    onSelectLook,
  }) {
    this.rootEl = rootEl;
    this.stageEl = stageEl;
    this.bodiesLayerEl = bodiesLayerEl;
    this.gridCapsLayerEl = gridCapsLayerEl;
    this.cursorEl = cursorEl;
    this.cursorInEl = cursorInEl;
    this.onActiveLookChange = onActiveLookChange;
    this.onSelectLook = onSelectLook;

    this.view = "ring"; // "ring" | "grid"
    this.isZoomed = false;
    this.autoplay = false;

    this.angle = 0;          // continuous ring angle in degrees
    this.targetAngle = null; // used for keyboard / index snap transitions
    this.velocity = 0;
    this.wheelTimer = null;
    this.isDragging = false;
    this.dragMoved = false;
    this.lastPointerX = 0;

    this.looks = [];
    this.motionConfig = null;
    this.bodyEls = [];
    this.capEls = [];
    this.activeIdx = 0;
    this.morphTimer = null;
    this.lastTime = performance.now();
    this.rafId = null;

    this.bindEvents();
  }

  configure({ looks, motionConfig }) {
    this.looks = looks;
    this.motionConfig = motionConfig;
    this.autoplay = motionConfig?.ring?.autoplayDefault ?? false;
    this.buildDom();
    this.layoutNow();
    this.startLoop();
  }

  setAutoplay(flag) {
    this.autoplay = Boolean(flag);
  }

  setZoomed(flag) {
    this.isZoomed = Boolean(flag);
    if (flag) {
      this.cursorEl.classList.remove("is-vis");
    }
  }

  settle(velocity = 0) {
    if (this.looks.length === 0) return;
    const step = 360 / this.looks.length;
    const raw = this.angle / step;
    const flick = 0.85;
    let steps;
    if (velocity > flick) steps = Math.ceil(raw - 0.001);
    else if (velocity < -flick) steps = Math.floor(raw + 0.001);
    else steps = Math.round(raw);
    if (Math.abs(raw - steps) < 0.04 && Math.abs(velocity) > flick) {
      steps += Math.sign(velocity);
    }
    this.targetAngle = steps * step;
    this.velocity = 0;
  }

  stepBy(deltaLooks) {
    if (this.looks.length === 0) return;
    const stepDeg = 360 / this.looks.length;
    const base = this.targetAngle !== null ? this.targetAngle : this.angle;
    const snapped = Math.round(base / stepDeg) * stepDeg;
    this.targetAngle = snapped - deltaLooks * stepDeg;
    this.velocity = 0;
  }

  focusLookIndex(idx) {
    if (this.looks.length === 0) return;
    const stepDeg = 360 / this.looks.length;
    const desired = -idx * stepDeg;
    // Shortest angular delta from current angle
    let diff = ((desired - this.angle + 540) % 360) - 180;
    this.targetAngle = this.angle + diff;
    this.velocity = 0;
  }

  setView(nextView) {
    if (this.view === nextView) return;
    this.view = nextView;
    this.velocity = 0;
    this.targetAngle = null;

    const morphMs = this.motionConfig?.grid?.morphDurationMs ?? 1250;
    const staggerMs = this.motionConfig?.grid?.staggerStepMs ?? 95;
    this.rootEl.style.setProperty("--morph-dur", `${morphMs}ms`);

    // Apply staggered per-model delays just like OFFLINE's morph
    this.bodyEls.forEach((el, i) => {
      const order = nextView === "grid" ? i : this.bodyEls.length - 1 - i;
      el.style.setProperty("--d", `${(order * staggerMs) / 1000}s`);
    });
    this.capEls.forEach((el, i) => {
      el.style.setProperty("--cd", `${0.68 + i * 0.055}s`);
    });

    this.rootEl.classList.add("is-anim");
    this.rootEl.dataset.view = nextView;

    // Force layout frame before morph target coordinates
    requestAnimationFrame(() => {
      this.layoutNow();
    });

    clearTimeout(this.morphTimer);
    this.morphTimer = window.setTimeout(() => {
      this.rootEl.classList.remove("is-anim");
      this.bodyEls.forEach((el) => el.style.setProperty("--d", "0s"));
    }, morphMs + this.bodyEls.length * staggerMs + 120);
  }

  buildDom() {
    this.bodiesLayerEl.innerHTML = "";
    this.gridCapsLayerEl.innerHTML = "";
    this.bodyEls = [];
    this.capEls = [];

    this.looks.forEach((look, idx) => {
      const body = document.createElement("div");
      body.className = "rw__body";
      body.style.setProperty("--foot", String(look.footOffset ?? 0.02));

      const fig = document.createElement("div");
      fig.className = "rw__fig";

      const cast = document.createElement("div");
      cast.className = "rw__cast";

      const pic = document.createElement("img");
      pic.className = "rw__pic";
      pic.src = look.modelImageSrc;
      pic.alt = `${look.index} ${look.name}`;
      pic.draggable = false;

      fig.appendChild(cast);
      fig.appendChild(pic);

      // Optional Higgsfield MP4 Hover Motion Video
      let vid = null;
      if (look.videoSrc) {
        vid = document.createElement("video");
        vid.className = "rw__hover-vid";
        vid.src = look.videoSrc;
        vid.muted = true;
        vid.loop = true;
        vid.playsInline = true;
        vid.preload = "metadata";
        fig.appendChild(vid);
      }

      const hit = document.createElement("button");
      hit.type = "button";
      hit.className = "rw__hit";
      hit.setAttribute("aria-label", `View Look ${look.index} ${look.name}`);

      hit.addEventListener("mouseenter", () => {
        if (!this.isDragging && !this.isZoomed) {
          this.cursorEl.classList.add("is-view");
        }
        if (vid && this.motionConfig?.media?.playVideoOnHover) {
          vid.style.opacity = "1";
          vid.play().catch(() => {});
        }
      });

      hit.addEventListener("mouseleave", () => {
        this.cursorEl.classList.remove("is-view");
        if (vid) {
          vid.style.opacity = "0";
          vid.pause();
        }
      });

      hit.addEventListener("click", (e) => {
        if (this.dragMoved) {
          e.preventDefault();
          return;
        }
        this.onSelectLook(look, idx);
      });

      fig.appendChild(hit);
      body.appendChild(fig);
      this.bodiesLayerEl.appendChild(body);
      this.bodyEls.push(body);

      // Grid caption
      const cap = document.createElement("div");
      cap.className = "rw__gcap cap";
      cap.textContent = `${look.index}   ${look.name}`;
      this.gridCapsLayerEl.appendChild(cap);
      this.capEls.push(cap);
    });
  }

  layoutNow() {
    if (!this.motionConfig || this.bodyEls.length === 0) return;

    const stageW = this.stageEl.clientWidth || window.innerWidth;
    const stageH = this.stageEl.clientHeight || window.innerHeight;
    const count = this.bodyEls.length;

    if (this.view === "ring") {
      const cfg = this.motionConfig.ring;
      const cx = stageW * 0.5;
      const radiusX = Math.min(stageW * cfg.radiusRatio, 560);
      const frontY = -stageH * 0.14;
      const backY = -stageH * 0.51;

      let bestIdx = 0;
      let bestCos = -Infinity;

      this.bodyEls.forEach((body, i) => {
        const thetaDeg = (360 / count) * i + this.angle;
        const rad = (thetaDeg * Math.PI) / 180;
        const cosVal = Math.cos(rad); // +1 front, -1 back
        const sinVal = Math.sin(rad);

        if (cosVal > bestCos) {
          bestCos = cosVal;
          bestIdx = i;
        }

        const frontNorm = (cosVal + 1) / 2; // 0 back -> 1 front
        const backNorm = 1 - frontNorm;     // 0 front -> 1 back

        const depthScale = cfg.backScale + (cfg.frontScale - cfg.backScale) * Math.pow(frontNorm, 1.25);
        const emphasis = cfg.centerEmphasis ?? 0.16;
        const scale = depthScale * (1 + emphasis * Math.pow(frontNorm, 5));
        const x = cx + radiusX * sinVal * scale;
        const y = frontY + (backY - frontY) * backNorm;
        const zIndex = Math.round(scale * 1000);

        // Shallow studio DOF blur matching the uploaded video (front is razor sharp)
        const blurPx = backNorm < 0.03 ? 0 : Math.pow(backNorm, 0.92) * cfg.maxBlurPx;

        body.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translateX(-50%) scale(${scale.toFixed(4)})`;
        body.style.zIndex = String(zIndex);
        body.style.filter = blurPx > 0.08 ? `blur(${blurPx.toFixed(2)}px)` : "none";
      });

      if (bestIdx !== this.activeIdx) {
        this.activeIdx = bestIdx;
        this.capEls.forEach((c, i) => c.classList.toggle("is-on", i === bestIdx));
        this.onActiveLookChange?.(this.looks[bestIdx], bestIdx);
      } else {
        this.capEls.forEach((c, i) => c.classList.toggle("is-on", i === bestIdx));
      }
    } else {
      // Clean viewport-fitting Grid (4x2 desktop / 2x4 mobile, or 3-col if configured)
      const isMobile = stageW < 810;
      const cols = isMobile ? (this.motionConfig.grid.colsMobile || 2) : (this.motionConfig.grid.colsDesktop || 4);
      const rows = Math.ceil(count / cols);

      const padX = isMobile ? 48 : 112;
      const padTop = isMobile ? 76 : 74;
      const padBottom = isMobile ? 42 : 44;

      const usableW = Math.max(240, stageW - padX * 2);
      const usableH = Math.max(300, stageH - padTop - padBottom);

      const cellW = usableW / cols;
      const cellH = usableH / rows;

      // Measure base --model-h in px to compute uniform scale
      const baseModelH = this.bodyEls[0]?.offsetHeight || 580;
      const targetFigureH = Math.min(cellH * 0.78, cellW * 1.38);
      const gridScale = Math.max(0.24, Math.min(0.54, targetFigureH / baseModelH));

      this.bodyEls.forEach((body, i) => {
        const col = i % cols;
        const row = Math.floor(i / cols);

        // Center last row if incomplete (e.g. 3-col mode with 8 items)
        const itemsInRow = row === rows - 1 ? count - row * cols : cols;
        const rowOffsetW = ((cols - itemsInRow) * cellW) / 2;

        const cx = padX + rowOffsetW + cellW * (col + 0.5);
        const footFromTop = padTop + cellH * (row + 0.86);
        const yFromBottom = footFromTop - stageH;

        body.style.transform = `translate3d(${cx.toFixed(1)}px, ${yFromBottom.toFixed(1)}px, 0) translateX(-50%) scale(${gridScale.toFixed(4)})`;
        body.style.zIndex = String(100 + i);
        body.style.filter = "none";

        const cap = this.capEls[i];
        if (cap) {
          cap.style.left = `${cx.toFixed(1)}px`;
          cap.style.top = `${footFromTop.toFixed(1)}px`;
        }
      });
    }
  }

  startLoop() {
    if (this.rafId) cancelAnimationFrame(this.rafId);
    this.lastTime = performance.now();

    const tick = (now) => {
      const dt = Math.min(0.05, (now - this.lastTime) / 1000);
      this.lastTime = now;

      if (this.view === "ring" && !this.isZoomed && this.motionConfig) {
        if (this.targetAngle !== null) {
          const diff = this.targetAngle - this.angle;
          this.angle += diff * Math.min(1, dt * 5.6);
          if (Math.abs(diff) < 0.08) {
            this.angle = this.targetAngle;
            this.targetAngle = null;
          }
          this.layoutNow();
        } else if (!this.isDragging && this.autoplay) {
          const autoStep = this.motionConfig.ring.autoRotateDegPerSec * dt;
          if (autoStep !== 0) {
            this.angle += autoStep;
            this.layoutNow();
          }
        }
      }

      this.rafId = requestAnimationFrame(tick);
    };

    this.rafId = requestAnimationFrame(tick);
  }

  bindEvents() {
    // Custom cursor tracking over stage
    this.stageEl.addEventListener("pointerenter", () => {
      if (!this.isZoomed) this.cursorEl.classList.add("is-vis");
    });

    this.stageEl.addEventListener("pointerleave", () => {
      this.cursorEl.classList.remove("is-vis");
    });

    window.addEventListener("pointermove", (e) => {
      this.cursorEl.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0)`;

      if (!this.isDragging || this.view !== "ring" || this.isZoomed) return;
      const dx = e.clientX - this.lastPointerX;
      if (Math.abs(dx) > 4) this.dragMoved = true;

      const sens = this.motionConfig?.ring?.dragSensitivity ?? 0.28;
      this.angle += dx * sens;
      this.velocity = dx * sens * 0.55;
      this.lastPointerX = e.clientX;
      this.layoutNow();
    });

    this.stageEl.addEventListener("pointerdown", (e) => {
      if (this.view !== "ring" || this.isZoomed) return;
      this.isDragging = true;
      this.dragMoved = false;
      this.targetAngle = null;
      this.lastPointerX = e.clientX;
      this.velocity = 0;
      clearTimeout(this.wheelTimer);
      this.rootEl.classList.add("is-dragging");
      this.cursorEl.classList.remove("is-view");
    });

    window.addEventListener("pointerup", () => {
      if (!this.isDragging) return;
      this.isDragging = false;
      this.rootEl.classList.remove("is-dragging");
      this.settle(this.velocity);
      window.setTimeout(() => {
        this.dragMoved = false;
      }, 45);
    });

    this.stageEl.addEventListener(
      "wheel",
      (e) => {
        if (this.isZoomed) {
          e.preventDefault();
          return;
        }
        if (this.view !== "ring") return;
        if (Math.abs(e.deltaY) >= Math.abs(e.deltaX)) return;
        e.preventDefault();
        this.targetAngle = null;
        const sens = this.motionConfig?.ring?.wheelSensitivity ?? 0.18;
        const delta = e.deltaX;
        this.angle += delta * sens;
        this.velocity = delta * sens;
        this.layoutNow();
        clearTimeout(this.wheelTimer);
        this.wheelTimer = window.setTimeout(() => this.settle(0), 140);
      },
      { passive: false }
    );

    window.addEventListener("resize", () => {
      this.layoutNow();
    });
  }
}
