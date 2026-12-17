/**
 * OFFLINE Lightbox, Interactive Garment Pins & Thermal Printer Receipt
 * --------------------------------------------------------------------
 * Faithfully replicates https://demo.filatov.design/offline/ & video 00:09-00:14:
 * - Zoomed cutout model + staggered popping black circular pins (01, 02, 03)
 * - Dashed pill tooltip next to pins + synchronized receipt row underline highlight
 * - Thermal printer stepping roll-down receipt with serrated edge
 * - Inline expandable size picker per piece, FULL LOOK -10% bundle math, barcode
 */
export class OfflineLightboxReceipt {
  constructor({
    rootEl,
    lightboxEl,
    lbStageEl,
    lbCapNumEl,
    lbCapNameEl,
    lbMediaSlotEl,
    lbPinsEl,
    lbCloseBtn,
    receiptAsideEl,
    receiptInnerEl,
    onBagChange,
    onToast,
    onClose,
  }) {
    this.rootEl = rootEl;
    this.lightboxEl = lightboxEl;
    this.lbStageEl = lbStageEl;
    this.lbCapNumEl = lbCapNumEl;
    this.lbCapNameEl = lbCapNameEl;
    this.lbMediaSlotEl = lbMediaSlotEl;
    this.lbPinsEl = lbPinsEl;
    this.receiptAsideEl = receiptAsideEl;
    this.receiptInnerEl = receiptInnerEl;
    this.onBagChange = onBagChange;
    this.onToast = onToast;
    this.onClose = onClose;

    this.siteConfig = null;
    this.motionConfig = null;
    this.activeLook = null;
    this.openPickerItemId = null;
    this.selectedSizes = {}; // { [itemId]: "M" }
    this.bag = this.loadBag(); // [{ key, itemId, lookIndex, name, category, size, price, priceLabel, qty }]
    this.helperMsg = "";
    this.motionStop = null;

    lbCloseBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      this.close();
    });

    // Clicking empty studio background closes lightbox (exact cursor: zoom-out)
    this.lbStageEl.addEventListener("click", (e) => {
      if (e.target === this.lbStageEl) {
        this.close();
      }
    });
  }

  configure({ siteConfig, motionConfig }) {
    this.siteConfig = siteConfig;
    this.motionConfig = motionConfig;
    if (this.activeLook) {
      this.renderPins();
      this.renderReceipt();
    }
  }

  loadBag() {
    try {
      const saved = JSON.parse(localStorage.getItem("aake_offline_bag_v1") || "[]");
      return Array.isArray(saved) ? saved : [];
    } catch {
      return [];
    }
  }

  saveBag() {
    try {
      localStorage.setItem("aake_offline_bag_v1", JSON.stringify(this.bag));
    } catch {
      // ignore quota errors
    }
  }

  getBag() {
    return this.bag;
  }

  getBagCount() {
    return this.bag.reduce((sum, entry) => sum + entry.qty, 0);
  }

  removeBagKey(key) {
    this.bag = this.bag.filter((b) => b.key !== key);
    this.saveBag();
    this.onBagChange(this.getBagCount(), false);
    if (this.activeLook) this.renderReceipt();
  }

  formatPrice(price, priceLabel = "") {
    if (!price || price <= 0) return priceLabel || "TBD";
    const sym = this.siteConfig?.brand?.currency ?? "₩";
    return `${sym}${Number(price).toLocaleString("ko-KR")}`;
  }

  open(look, focusItemId = null) {
    this.activeLook = look;
    this.openPickerItemId = focusItemId;
    this.helperMsg = "";

    (look.items || []).forEach((item) => {
      if (!this.selectedSizes[item.id]) {
        this.selectedSizes[item.id] = item.sizes?.[1] || item.sizes?.[0] || "M";
      }
    });

    this.lbCapNumEl.textContent = "";
    this.lbCapNameEl.textContent = look.name;

    this.mountLookMedia(look);

    // Restart thermal printer stepping animation cleanly
    const printMs = this.motionConfig?.receipt?.printDurationMs ?? 1300;
    const delayMs = this.motionConfig?.receipt?.printDelayMs ?? 260;
    this.rootEl.style.setProperty("--print-dur", `${printMs}ms`);
    this.rootEl.style.setProperty("--print-delay", `${delayMs}ms`);
    this.receiptAsideEl.style.animation = "none";
    void this.receiptAsideEl.offsetWidth;
    this.receiptAsideEl.style.animation = "";

    this.renderPins();
    this.renderReceipt();

    this.lightboxEl.setAttribute("aria-hidden", "false");
    this.rootEl.classList.add("is-zoom");

    if (focusItemId) {
      this.setHotItem(focusItemId);
    }
  }

  close() {
    if (!this.activeLook) return;
    this.stopLookMedia();
    this.rootEl.classList.remove("is-zoom");
    this.lightboxEl.setAttribute("aria-hidden", "true");
    this.activeLook = null;
    this.openPickerItemId = null;
    this.helperMsg = "";
    this.onClose?.();
  }

  stopLookMedia() {
    if (this.motionStop) {
      this.motionStop();
      this.motionStop = null;
    }
    this.lbMediaSlotEl.innerHTML = "";
  }

  mountStill(look) {
    const img = document.createElement("img");
    img.src = look.modelImageSrc;
    img.alt = `${look.index} ${look.name}`;
    this.lbMediaSlotEl.appendChild(img);
  }

  mountLookMedia(look) {
    this.stopLookMedia();
    if (!look.videoSrc) {
      this.mountStill(look);
      return;
    }

    const video = document.createElement("video");
    video.className = "rw__lb-motion-src";
    video.src = look.videoSrc;
    video.muted = true;
    video.defaultMuted = true;
    video.loop = true;
    video.autoplay = true;
    video.playsInline = true;
    video.preload = "auto";
    video.setAttribute("muted", "");
    video.setAttribute("playsinline", "");
    video.setAttribute("loop", "");

    const canvas = document.createElement("canvas");
    canvas.className = "rw__lb-motion";
    canvas.setAttribute("aria-label", `${look.index} ${look.name} motion`);
    this.lbMediaSlotEl.append(video, canvas);

    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    let raf = 0;
    let stopped = false;
    let seen = new Uint8Array(0);
    const stack = [];

    const keyBackdrop = (frame, w, h, dx, dy, dw, dh) => {
      const px = frame.data;
      const x0 = Math.max(0, Math.floor(dx));
      const y0 = Math.max(0, Math.floor(dy));
      const x1 = Math.min(w - 1, Math.ceil(dx + dw) - 1);
      const y1 = Math.min(h - 1, Math.ceil(dy + dh) - 1);
      if (x1 <= x0 || y1 <= y0) return;

      const sx = Math.min(x1 - 1, x0 + 6);
      const sy = Math.min(y1 - 1, y0 + 6);
      const ki = (sy * w + sx) * 4;
      const kr = px[ki];
      const kg = px[ki + 1];
      const kb = px[ki + 2];
      const maxKey = Math.max(kr, kg, kb);
      const tol = maxKey < 32 ? 34 : 22;
      const tol2 = tol * tol;
      const count = w * h;
      if (seen.length !== count) seen = new Uint8Array(count);
      else seen.fill(0);
      stack.length = 0;

      const tryPush = (x, y) => {
        if (x < x0 || y < y0 || x > x1 || y > y1) return;
        const p = y * w + x;
        if (seen[p]) return;
        const i = p * 4;
        const dr = px[i] - kr;
        const dg = px[i + 1] - kg;
        const db = px[i + 2] - kb;
        if (dr * dr + dg * dg + db * db > tol2) return;
        seen[p] = 1;
        stack.push(p);
      };

      for (let x = x0; x <= x1; x += 1) {
        tryPush(x, y0);
        tryPush(x, y1);
      }
      for (let y = y0; y <= y1; y += 1) {
        tryPush(x0, y);
        tryPush(x1, y);
      }

      while (stack.length) {
        const p = stack.pop();
        px[p * 4 + 3] = 0;
        const x = p % w;
        const y = (p - x) / w;
        tryPush(x + 1, y);
        tryPush(x - 1, y);
        tryPush(x, y + 1);
        tryPush(x, y - 1);
      }

      const rim = 5;
      for (let y = y0; y <= y1; y += 1) {
        const edgeY = y < y0 + rim || y > y1 - rim;
        for (let x = x0; x <= x1; x += 1) {
          if (edgeY || x < x0 + rim || x > x1 - rim) px[(y * w + x) * 4 + 3] = 0;
        }
      }
    };

    const draw = () => {
      if (stopped) return;
      raf = window.requestAnimationFrame(draw);
      if (video.readyState < 2 || !video.videoWidth) return;

      const slot = this.lbMediaSlotEl.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const w = Math.max(2, Math.round(slot.width * dpr));
      const h = Math.max(2, Math.round(slot.height * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }

      const scale = Math.min(w / video.videoWidth, h / video.videoHeight);
      const dw = video.videoWidth * scale;
      const dh = video.videoHeight * scale;
      const dx = (w - dw) / 2;
      const dy = (h - dh) / 2;

      ctx.clearRect(0, 0, w, h);
      ctx.drawImage(video, dx, dy, dw, dh);

      const frame = ctx.getImageData(0, 0, w, h);
      keyBackdrop(frame, w, h, dx, dy, dw, dh);
      ctx.putImageData(frame, 0, 0);
    };

    const fail = () => {
      if (stopped) return;
      stopped = true;
      window.cancelAnimationFrame(raf);
      video.pause();
      this.lbMediaSlotEl.innerHTML = "";
      this.mountStill(look);
      this.motionStop = null;
    };

    video.addEventListener("error", fail);
    this.motionStop = () => {
      stopped = true;
      window.cancelAnimationFrame(raf);
      video.pause();
      video.removeAttribute("src");
      video.load();
    };

    raf = window.requestAnimationFrame(draw);
    video.play().catch(() => {});
  }

  isItemInBag(itemId) {
    return this.bag.some((b) => b.itemId === itemId);
  }

  addItemToBag(item, size) {
    const key = `${item.id}::${size}`;
    const existing = this.bag.find((b) => b.key === key);
    if (existing) {
      existing.qty += 1;
    } else {
      this.bag.push({
        key,
        itemId: item.id,
        lookIndex: this.activeLook?.index || "01",
        name: item.name,
        category: item.category,
        size,
        price: Number(item.price) || 0,
        priceLabel: item.priceLabel || "",
        qty: 1,
      });
    }
    this.openPickerItemId = null;
    this.helperMsg = "";
    this.saveBag();
    this.onBagChange(this.getBagCount(), true);
    this.onToast("PIECE SAVED TO YOUR BAG");
    this.renderReceipt();
  }

  handleAddFullLook() {
    const look = this.activeLook;
    if (!look) return;
    const items = look.items || [];
    const remaining = items.filter((item) => !this.isItemInBag(item.id));

    if (remaining.length === 0) {
      this.onToast("FULL LOOK ALREADY IN YOUR BAG");
      return;
    }

    // Add all remaining pieces using their selected sizes (or default M)
    remaining.forEach((item) => {
      const sz = this.selectedSizes[item.id] || item.sizes?.[1] || item.sizes?.[0] || "M";
      const key = `${item.id}::${sz}`;
      const existing = this.bag.find((b) => b.key === key);
      if (existing) existing.qty += 1;
      else {
        this.bag.push({
          key,
          itemId: item.id,
          lookIndex: look.index,
          name: item.name,
          category: item.category,
          size: sz,
          price: Number(item.price) || 0,
          priceLabel: item.priceLabel || "",
          qty: 1,
        });
      }
    });

    this.openPickerItemId = null;
    this.helperMsg = "";
    this.saveBag();
    this.onBagChange(this.getBagCount(), true);
    this.onToast(`FULL LOOK ${look.index} SAVED TO YOUR BAG`);
    this.renderReceipt();
  }

  setHotItem(itemId) {
    this.lbPinsEl.querySelectorAll(".rw__pin").forEach((el) => {
      el.classList.toggle("is-hot", Boolean(itemId) && el.dataset.itemId === itemId);
    });
    this.receiptInnerEl.querySelectorAll(".rw__item").forEach((el) => {
      el.classList.toggle("is-hot", Boolean(itemId) && el.dataset.itemId === itemId);
    });
  }

  renderPins() {
    const look = this.activeLook;
    if (!look) return;
    this.lbPinsEl.innerHTML = "";

    (look.items || []).forEach((item, idx) => {
      const pin = document.createElement("div");
      pin.className = "rw__pin";
      pin.dataset.itemId = item.id;
      pin.style.setProperty("--pi", String(idx));

      const label = item.name || `Piece ${idx + 1}`;
      pin.innerHTML = `
        <img class="rw__pin-shot" src="${item.imageSrc}" alt="${label}" />
        <div class="rw__tip cap">
          <span>${label}</span>
          <em>${this.formatPrice(item.price, item.priceLabel)}</em>
        </div>
      `;

      pin.addEventListener("mouseenter", () => this.setHotItem(item.id));
      pin.addEventListener("mouseleave", () => this.setHotItem(this.openPickerItemId));
      pin.addEventListener("click", (e) => {
        e.stopPropagation();
        this.openPickerItemId = this.openPickerItemId === item.id ? null : item.id;
        this.helperMsg = "";
        this.renderReceipt();
        this.setHotItem(this.openPickerItemId);
      });

      this.lbPinsEl.appendChild(pin);
    });
  }

  renderReceipt() {
    const look = this.activeLook;
    if (!look) return;

    const brand = this.siteConfig?.brand || { name: "AAKE", regMark: "®", storeMeta: "DROP 01 · STORE 001 · SEOUL" };
    const receipt = this.siteConfig?.receipt || { bundleDiscountRate: 0.1, footerNote: "THANK YOU FOR LOGGING OFF" };
    const items = look.items || [];

    const subtotal = items.reduce((sum, item) => sum + (Number(item.price) || 0), 0);
    const hasTbd = items.some((item) => !item.price || item.price <= 0);
    const discountRate = receipt.bundleDiscountRate ?? 0.1;
    const discountAmt = Math.round(subtotal * discountRate);
    const total = Math.max(0, subtotal - discountAmt);
    const allInBag = items.length > 0 && items.every((item) => this.isItemInBag(item.id));

    this.receiptAsideEl.classList.toggle("is-complete", allInBag);

    this.receiptInnerEl.innerHTML = `
      <div class="rcpt-head">
        <h2 class="rcpt-logo">${brand.name}<em>${brand.regMark || "®"}</em></h2>
        <span class="cap rcpt-meta">${brand.storeMeta}</span>
        <span class="cap rcpt-look">LOOK ${look.index} — ${look.name}</span>
      </div>

      <ul class="rw__items">
        ${items
          .map((item, idx) => {
            const isPick = this.openPickerItemId === item.id;
            const isAdded = this.isItemInBag(item.id);
            const selSize = this.selectedSizes[item.id] || item.sizes?.[1] || item.sizes?.[0] || "M";
            const btnLabel = isPick ? "CLOSE" : isAdded ? "IN BAG" : "ADD";

            return `
            <li class="rw__item${isPick ? " is-pick is-hot" : ""}${isAdded ? " is-added" : ""}" data-item-id="${item.id}">
              <div class="rw__item-grid">
                <span class="cap rw__item-num">${item.num || String(idx + 1).padStart(2, "0")}</span>
                <span class="cap rw__item-name">${item.name}</span>
                <span class="cap rw__item-price">${this.formatPrice(item.price, item.priceLabel)}</span>

                <span class="cap rw__item-cat">${item.category || "PIECE"}</span>
                <button class="pill cap rw__item-add" type="button" data-toggle-pick="${item.id}">${btnLabel}</button>
              </div>

              <div class="rw__picker">
                <div class="rw__sizes">
                  ${(item.sizes || ["S", "M", "L"])
                    .map(
                      (sz) =>
                        `<button class="cap rw__size-btn${sz === selSize ? " is-sel" : ""}" type="button" data-pick-size="${item.id}|${sz}">${sz}</button>`
                    )
                    .join("")}
                </div>
                <button class="cap rw__confirm-btn" type="button" data-confirm-add="${item.id}">ADD TO BAG</button>
              </div>
            </li>
          `;
          })
          .join("")}
      </ul>

      <div class="rw__bundle">
        <div class="cap rcpt-row">
          <span>SUBTOTAL</span>
          <span>${this.formatPrice(subtotal)}${hasTbd ? " + TBD" : ""}</span>
        </div>
        <div class="cap rcpt-row is-disc">
          <span>FULL LOOK −${Math.round(discountRate * 100)}%</span>
          <span>−${this.formatPrice(discountAmt)}</span>
        </div>

        <div class="rcpt-total-wrap">
          <span class="cap">TOTAL</span>
          <span class="rcpt-total">${this.formatPrice(total)}${hasTbd ? "*" : ""}</span>
        </div>

        ${this.helperMsg ? `<div class="rw__msg">${this.helperMsg}</div>` : ""}

        <button class="cap rw__full-btn" id="fullLookBtn" type="button">
          ${
            allInBag
              ? `<span>FULL LOOK IN YOUR BAG</span>`
              : `<span>ADD FULL LOOK TO BAG</span><span class="arrow">→</span>`
          }
        </button>
      </div>

      <div class="rcpt-foot">
        <div class="rcpt-barcode" aria-hidden="true"></div>
        <div class="cap rcpt-foot-note">${receipt.footerNote}</div>
      </div>
    `;

    // Bind row hover <-> pin hover sync
    this.receiptInnerEl.querySelectorAll(".rw__item").forEach((li) => {
      const id = li.dataset.itemId;
      li.addEventListener("mouseenter", () => this.setHotItem(id));
      li.addEventListener("mouseleave", () => this.setHotItem(this.openPickerItemId));
    });

    // Bind ADD / CLOSE toggle
    this.receiptInnerEl.querySelectorAll("[data-toggle-pick]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.dataset.togglePick;
        this.openPickerItemId = this.openPickerItemId === id ? null : id;
        this.helperMsg = "";
        this.renderReceipt();
        this.setHotItem(this.openPickerItemId);
      });
    });

    // Bind size selection
    this.receiptInnerEl.querySelectorAll("[data-pick-size]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const [id, sz] = btn.dataset.pickSize.split("|");
        this.selectedSizes[id] = sz;
        this.renderReceipt();
        this.setHotItem(id);
      });
    });

    // Bind confirm ADD TO BAG
    this.receiptInnerEl.querySelectorAll("[data-confirm-add]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.dataset.confirmAdd;
        const item = items.find((i) => i.id === id);
        if (!item) return;
        const sz = this.selectedSizes[id] || item.sizes?.[1] || item.sizes?.[0] || "M";
        this.addItemToBag(item, sz);
      });
    });

    // Bind ADD FULL LOOK TO BAG
    this.receiptInnerEl.querySelector("#fullLookBtn")?.addEventListener("click", () => {
      this.handleAddFullLook();
    });
  }
}
