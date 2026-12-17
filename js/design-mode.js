/**
 * Live Design Mode Editor (Shift + E / ?edit=true / Index -> EDIT MODE)
 * ---------------------------------------------------------------------
 * Keeps the OFFLINE main canvas 100% pure & uncluttered while letting you or
 * collaborators edit Brand copy, Ring/Grid Motion, Looks/Prices/Higgsfield MP4,
 * and Garment Pin X/Y coordinates live — then COPY JSON directly into Cursor AI!
 */
export class DesignModePanel {
  constructor({ panelEl, bodyEl, tabsEl, closeBtn, resetBtn, exportBtn, getState, onUpdate, onReset, onToast }) {
    this.panelEl = panelEl;
    this.bodyEl = bodyEl;
    this.tabsEl = tabsEl;
    this.getState = getState;
    this.onUpdate = onUpdate;
    this.onReset = onReset;
    this.onToast = onToast;

    this.isOpen = false;
    this.activeTab = "brand";
    this.selectedLookIdx = 0;

    closeBtn.addEventListener("click", () => this.close());
    resetBtn.addEventListener("click", () => {
      this.onReset();
      this.render();
      this.onToast("RESET TO AAKE OFFLINE DEFAULTS");
    });

    exportBtn.addEventListener("click", async () => {
      const state = this.getState();
      const payload = JSON.stringify(
        {
          siteConfig: state.siteConfig,
          motionConfig: state.motionConfig,
          looks: state.looks,
        },
        null,
        2
      );
      try {
        await navigator.clipboard.writeText(payload);
        this.onToast("CONFIG JSON COPIED — PASTE IN CURSOR AI");
      } catch {
        const blob = new Blob([payload], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "aake-offline-config.json";
        a.click();
        URL.revokeObjectURL(url);
        this.onToast("DOWNLOADED aake-offline-config.json");
      }
    });

    tabsEl.querySelectorAll("button").forEach((btn) => {
      btn.addEventListener("click", () => {
        this.activeTab = btn.dataset.tab;
        tabsEl.querySelectorAll("button").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        this.render();
      });
    });
  }

  toggle() {
    this.isOpen ? this.close() : this.open();
  }

  open() {
    this.isOpen = true;
    this.panelEl.classList.add("is-open");
    this.panelEl.setAttribute("aria-hidden", "false");
    this.render();
  }

  close() {
    this.isOpen = false;
    this.panelEl.classList.remove("is-open");
    this.panelEl.setAttribute("aria-hidden", "true");
  }

  render() {
    const { siteConfig, motionConfig, looks } = this.getState();

    if (this.activeTab === "brand") {
      this.bodyEl.innerHTML = `
        <div class="dm-group">
          <label class="dm-label cap"><span>BRAND LOGO</span></label>
          <input class="dm-input" id="dmBrand" value="${siteConfig.brand.name}" />
        </div>
        <div class="dm-group">
          <label class="dm-label cap"><span>RECEIPT STORE META</span></label>
          <input class="dm-input" id="dmStoreMeta" value="${siteConfig.brand.storeMeta}" />
        </div>
        <div class="dm-group">
          <label class="dm-label cap"><span>STATUS CARRIER</span></label>
          <input class="dm-input" id="dmCarrier" value="${siteConfig.statusBar.carrierText}" />
        </div>
        <div class="dm-group">
          <label class="dm-label cap"><span>BATTERY %</span><span>${siteConfig.statusBar.batteryLevel}%</span></label>
          <input type="range" class="dm-range" id="dmBat" min="1" max="100" value="${siteConfig.statusBar.batteryLevel}" />
        </div>
        <div class="dm-group">
          <label class="dm-label cap"><span>STUDIO BACKGROUND</span><span>${siteConfig.theme.studio}</span></label>
          <input type="color" class="dm-input" id="dmStudioBg" value="${siteConfig.theme.studio}" style="height:34px; padding:2px;" />
        </div>
        <div class="dm-group">
          <label class="dm-label cap"><span>RECEIPT FOOTER NOTE</span></label>
          <input class="dm-input" id="dmFooterNote" value="${siteConfig.receipt.footerNote}" />
        </div>
      `;

      const bind = (sel, fn) => {
        this.bodyEl.querySelector(sel)?.addEventListener("input", (e) => {
          fn(e.target.value);
          this.onUpdate({ rebuildBodies: false });
        });
      };

      bind("#dmBrand", (v) => (siteConfig.brand.name = v));
      bind("#dmStoreMeta", (v) => (siteConfig.brand.storeMeta = v));
      bind("#dmCarrier", (v) => (siteConfig.statusBar.carrierText = v));
      bind("#dmBat", (v) => (siteConfig.statusBar.batteryLevel = parseInt(v, 10)));
      bind("#dmStudioBg", (v) => (siteConfig.theme.studio = v));
      bind("#dmFooterNote", (v) => (siteConfig.receipt.footerNote = v));
    } else if (this.activeTab === "motion") {
      const r = motionConfig.ring;
      const g = motionConfig.grid;
      this.bodyEl.innerHTML = `
        <div class="dm-group">
          <label class="dm-label cap"><span>AUTOPLAY SPEED (DEG/S)</span><span id="vAuto">${r.autoRotateDegPerSec}</span></label>
          <input type="range" class="dm-range" id="dmAuto" min="0" max="30" step="0.5" value="${r.autoRotateDegPerSec}" />
        </div>
        <div class="dm-group">
          <label class="dm-label cap"><span>DEPTH BLUR MAX (PX)</span><span id="vBlur">${r.maxBlurPx}px</span></label>
          <input type="range" class="dm-range" id="dmBlur" min="0" max="12" step="0.5" value="${r.maxBlurPx}" />
        </div>
        <div class="dm-group">
          <label class="dm-label cap"><span>RING RADIUS RATIO</span><span id="vRad">${r.radiusRatio}</span></label>
          <input type="range" class="dm-range" id="dmRad" min="0.28" max="0.55" step="0.01" value="${r.radiusRatio}" />
        </div>
        <div class="dm-group">
          <label class="dm-label cap"><span>DRAG INERTIA</span><span id="vFric">${r.inertiaFriction}</span></label>
          <input type="range" class="dm-range" id="dmFric" min="0.82" max="0.97" step="0.01" value="${r.inertiaFriction}" />
        </div>
        <div class="dm-group">
          <label class="dm-label cap"><span>GRID COLUMNS (DESKTOP)</span></label>
          <select class="dm-select" id="dmCols">
            <option value="4" ${g.colsDesktop === 4 ? "selected" : ""}>4 COLUMNS (4×2 BALANCED)</option>
            <option value="3" ${g.colsDesktop === 3 ? "selected" : ""}>3 COLUMNS (3×3 OFFLINE)</option>
          </select>
        </div>
        <div class="dm-group">
          <label class="dm-label cap"><span>MORPH DURATION (MS)</span><span id="vMorph">${g.morphDurationMs}ms</span></label>
          <input type="range" class="dm-range" id="dmMorph" min="450" max="1800" step="50" value="${g.morphDurationMs}" />
        </div>
      `;

      const bindR = (id, vid, suf, fn) => {
        this.bodyEl.querySelector(id)?.addEventListener("input", (e) => {
          const val = parseFloat(e.target.value);
          this.bodyEl.querySelector(vid).textContent = `${val}${suf}`;
          fn(val);
          this.onUpdate({ rebuildBodies: false });
        });
      };

      bindR("#dmAuto", "#vAuto", "", (v) => (r.autoRotateDegPerSec = v));
      bindR("#dmBlur", "#vBlur", "px", (v) => (r.maxBlurPx = v));
      bindR("#dmRad", "#vRad", "", (v) => (r.radiusRatio = v));
      bindR("#dmFric", "#vFric", "", (v) => (r.inertiaFriction = v));
      bindR("#dmMorph", "#vMorph", "ms", (v) => (g.morphDurationMs = v));

      this.bodyEl.querySelector("#dmCols")?.addEventListener("change", (e) => {
        g.colsDesktop = parseInt(e.target.value, 10);
        this.onUpdate({ rebuildBodies: false });
      });
    } else if (this.activeTab === "looks") {
      const look = looks[this.selectedLookIdx] || looks[0];
      this.bodyEl.innerHTML = `
        <div class="dm-group">
          <label class="dm-label cap"><span>SELECT AAKE MODEL</span></label>
          <select class="dm-select" id="dmLookSel">
            ${looks.map((l, i) => `<option value="${i}" ${i === this.selectedLookIdx ? "selected" : ""}>${l.index} — ${l.name}</option>`).join("")}
          </select>
        </div>
        <div class="dm-group">
          <label class="dm-label cap"><span>LOOK NAME</span></label>
          <input class="dm-input" id="dmLookName" value="${look.name}" />
        </div>
        <div class="dm-group">
          <label class="dm-label cap"><span>HIGGSFIELD MP4 VIDEO PATH</span></label>
          <input class="dm-input" id="dmLookVid" placeholder="./media/aake/look-${look.index}.mp4" value="${look.videoSrc || ""}" />
        </div>
        <div class="dm-group">
          <label class="dm-label cap"><span>PREVIEW LOCAL CUTOUT OR MP4</span></label>
          <input type="file" class="dm-input" id="dmFile" accept="image/*,video/mp4,video/webm" />
        </div>
        ${(look.items || [])
          .map(
            (item, idx) => `
          <div class="dm-group" style="padding:10px; border:1px dashed rgba(0,0,0,0.3); border-radius:8px;">
            <label class="dm-label cap"><span>PIECE ${item.num} NAME</span></label>
            <input class="dm-input" data-in="${idx}" value="${item.name}" />
            <label class="dm-label cap"><span>PRICE (KRW)</span></label>
            <input type="number" class="dm-input" data-ip="${idx}" value="${item.price || 0}" />
          </div>
        `
          )
          .join("")}
      `;

      this.bodyEl.querySelector("#dmLookSel")?.addEventListener("change", (e) => {
        this.selectedLookIdx = parseInt(e.target.value, 10);
        this.render();
      });
      this.bodyEl.querySelector("#dmLookName")?.addEventListener("input", (e) => {
        look.name = e.target.value;
        this.onUpdate({ rebuildBodies: true });
      });
      this.bodyEl.querySelector("#dmLookVid")?.addEventListener("change", (e) => {
        look.videoSrc = e.target.value.trim();
        this.onUpdate({ rebuildBodies: true });
      });
      this.bodyEl.querySelector("#dmFile")?.addEventListener("change", (e) => {
        const f = e.target.files?.[0];
        if (!f) return;
        const url = URL.createObjectURL(f);
        if (f.type.startsWith("video/")) look.videoSrc = url;
        else look.modelImageSrc = url;
        this.onToast(`LOADED ${f.name}`);
        this.onUpdate({ rebuildBodies: true });
      });
      this.bodyEl.querySelectorAll("[data-in]").forEach((el) => {
        el.addEventListener("input", (e) => {
          look.items[parseInt(el.dataset.in, 10)].name = e.target.value;
          this.onUpdate({ rebuildBodies: false });
        });
      });
      this.bodyEl.querySelectorAll("[data-ip]").forEach((el) => {
        el.addEventListener("input", (e) => {
          const idx = parseInt(el.dataset.ip, 10);
          const val = Number(e.target.value) || 0;
          look.items[idx].price = val;
          if (val > 0) look.items[idx].priceLabel = "";
          this.onUpdate({ rebuildBodies: false });
        });
      });
    } else if (this.activeTab === "pins") {
      const look = looks[this.selectedLookIdx] || looks[0];
      this.bodyEl.innerHTML = `
        <div class="dm-group">
          <label class="dm-label cap"><span>SELECT LOOK TO TUNE PINS</span></label>
          <select class="dm-select" id="dmPinLookSel">
            ${looks.map((l, i) => `<option value="${i}" ${i === this.selectedLookIdx ? "selected" : ""}>${l.index} — ${l.name}</option>`).join("")}
          </select>
        </div>
        ${(look.items || [])
          .map(
            (item, idx) => `
          <div class="dm-group" style="padding:10px; border:1px dashed rgba(0,0,0,0.3); border-radius:8px;">
            <div class="cap" style="margin-bottom:4px;">PIN ${item.num} · ${item.name}</div>
            <label class="dm-label cap"><span>X POSITION</span><span>${item.pin?.x ?? 50}%</span></label>
            <input type="range" class="dm-range" data-px="${idx}" min="10" max="90" value="${item.pin?.x ?? 50}" />
            <label class="dm-label cap"><span>Y POSITION</span><span>${item.pin?.y ?? 50}%</span></label>
            <input type="range" class="dm-range" data-py="${idx}" min="10" max="90" value="${item.pin?.y ?? 50}" />
          </div>
        `
          )
          .join("")}
      `;

      this.bodyEl.querySelector("#dmPinLookSel")?.addEventListener("change", (e) => {
        this.selectedLookIdx = parseInt(e.target.value, 10);
        this.render();
      });
      this.bodyEl.querySelectorAll("[data-px]").forEach((el) => {
        el.addEventListener("input", (e) => {
          const item = look.items[parseInt(el.dataset.px, 10)];
          item.pin = { ...(item.pin || { x: 50, y: 50 }), x: parseInt(e.target.value, 10) };
          this.onUpdate({ rebuildBodies: false });
        });
      });
      this.bodyEl.querySelectorAll("[data-py]").forEach((el) => {
        el.addEventListener("input", (e) => {
          const item = look.items[parseInt(el.dataset.py, 10)];
          item.pin = { ...(item.pin || { x: 50, y: 50 }), y: parseInt(e.target.value, 10) };
          this.onUpdate({ rebuildBodies: false });
        });
      });
    }
  }
}
