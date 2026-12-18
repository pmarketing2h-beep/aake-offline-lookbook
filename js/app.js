import { DEFAULT_SITE_CONFIG } from "../config/site.config.js";
import { DEFAULT_MOTION_CONFIG } from "../config/motion.config.js";
import { DEFAULT_LOOKS_DATA } from "../config/looks.data.js?v=room3";
import { OfflineRingEngine } from "./ring-engine.js?v=move";
import { OfflineLightboxReceipt } from "./receipt-drawer.js?v=bag3";
import { DesignModePanel } from "./design-mode.js";

const STORAGE_KEY = "aake_offline_replica_v3";

function deepClone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

function loadState() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed.siteConfig && parsed.motionConfig && parsed.looks) {
        parsed.motionConfig.ring = {
          ...DEFAULT_MOTION_CONFIG.ring,
          ...(parsed.motionConfig.ring || {}),
          autoplayDefault: false,
        };
        parsed.looks = parsed.looks.map((look) => {
          const fresh = DEFAULT_LOOKS_DATA.find((item) => item.id === look.id);
          if (!fresh) return look;
          return {
            ...look,
            name: fresh.name,
            videoSrc: look.videoSrc || fresh.videoSrc || "",
            items: (look.items || []).map((item) => {
              const freshItem = (fresh.items || []).find((entry) => entry.id === item.id);
              return freshItem ? { ...item, imageSrc: freshItem.imageSrc } : item;
            }),
          };
        });
        return parsed;
      }
    }
  } catch {
    // ignore storage errors
  }
  return {
    siteConfig: deepClone(DEFAULT_SITE_CONFIG),
    motionConfig: deepClone(DEFAULT_MOTION_CONFIG),
    looks: deepClone(DEFAULT_LOOKS_DATA),
  };
}

const state = loadState();
let currentActiveIdx = 0;

function persistState() {
  try {
    const safeLooks = state.looks.map((l) => ({
      ...l,
      modelImageSrc: l.modelImageSrc?.startsWith("blob:") ? "" : l.modelImageSrc,
      videoSrc: l.videoSrc?.startsWith("blob:") ? "" : l.videoSrc,
    }));
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        siteConfig: state.siteConfig,
        motionConfig: state.motionConfig,
        looks: safeLooks,
      })
    );
  } catch {
    // ignore quota errors
  }
}

// Toast
const toastEl = document.getElementById("toastEl");
let toastTimer = null;
function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add("is-on");
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toastEl.classList.remove("is-on"), 2200);
}

// Format Price helper
function formatPrice(price, priceLabel = "") {
  if (!price || price <= 0) return priceLabel || "TBD";
  const sym = state.siteConfig?.brand?.currency ?? "₩";
  return `${sym}${Number(price).toLocaleString("ko-KR")}`;
}

// Apply Site Config to DOM & CSS variables
function applySiteConfig() {
  const { brand, theme } = state.siteConfig;
  const root = document.documentElement;

  root.style.setProperty("--studio", theme.studio || "#ececec");
  root.style.setProperty("--paper", theme.paper || "#ffffff");
  root.style.setProperty("--ink", theme.ink || "#000000");
  root.style.setProperty("--muted", theme.muted || "#6f6f6f");

  document.title = `${brand.name}${brand.regMark || "®"} — ${brand.dropCode}`;
  document.getElementById("idxHeadTitle").textContent = `INDEX · ${brand.dropCode}`;
}

// Render Bottom Active Look Info & Mini Garment Pills
const nowNameEl = document.getElementById("nowName");
const miniPillsEl = document.getElementById("miniPills");

function renderActiveLookBar(look, idx, animateSwap = true) {
  if (!look) return;
  currentActiveIdx = idx;

  if (animateSwap) {
    nowNameEl.classList.remove("is-swap");
    void nowNameEl.offsetWidth;
    nowNameEl.classList.add("is-swap");
  }
  nowNameEl.textContent = look.name;

  miniPillsEl.innerHTML = "";
  (look.items || []).forEach((item) => {
    const li = document.createElement("li");
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "rw__mini-btn";
    btn.innerHTML = `
      <span class="rw__mini-img"><img src="${item.imageSrc}" alt="${item.name}" /></span>
      <span class="rw__mini-txt">
        <span class="cap rw__mini-name">${item.name}</span>
        <span class="cap rw__mini-price">${formatPrice(item.price, item.priceLabel)}</span>
      </span>
    `;
    btn.addEventListener("click", () => {
      openLookLightbox(look, item.id);
    });
    li.appendChild(btn);
    miniPillsEl.appendChild(li);
  });

  renderIndexDrawer();
}

// Lightbox + Thermal Receipt
const rwRoot = document.getElementById("rwRoot");
const bagCountEl = document.getElementById("bagCount");

const lightbox = new OfflineLightboxReceipt({
  rootEl: rwRoot,
  lightboxEl: document.getElementById("lightbox"),
  lbStageEl: document.getElementById("lbStage"),
  lbCapNumEl: document.getElementById("lbCapNum"),
  lbCapNameEl: document.getElementById("lbCapName"),
  lbMediaSlotEl: document.getElementById("lbMediaSlot"),
  lbPinsEl: document.getElementById("lbPins"),
  lbCloseBtn: document.getElementById("lbCloseBtn"),
  receiptAsideEl: document.getElementById("receiptAside"),
  receiptInnerEl: document.getElementById("receiptInner"),
  onBagChange: (count, bump) => {
    bagCountEl.textContent = String(count);
    if (bump) {
      bagCountEl.classList.remove("bump");
      void bagCountEl.offsetWidth;
      bagCountEl.classList.add("bump");
      window.setTimeout(() => bagCountEl.classList.remove("bump"), 520);
    }
    renderBagPop();
  },
  onToast: showToast,
  onClose: () => {
    ringEngine.setZoomed(false);
  },
});

// Ring & Grid Morph Engine
const ringEngine = new OfflineRingEngine({
  rootEl: rwRoot,
  stageEl: document.getElementById("stage"),
  bodiesLayerEl: document.getElementById("bodiesLayer"),
  gridCapsLayerEl: document.getElementById("gridCapsLayer"),
  cursorEl: document.getElementById("customCursor"),
  cursorInEl: document.getElementById("customCursorIn"),
  onActiveLookChange: (look, idx) => {
    renderActiveLookBar(look, idx, true);
  },
  onSelectLook: (look) => {
    openLookLightbox(look);
  },
});

function openLookLightbox(look, focusItemId = null) {
  closeIndexDrawer();
  ringEngine.setZoomed(true);
  lightbox.open(look, focusItemId);
}

// Left INDEX Drawer
const indexDrawer = document.getElementById("indexDrawer");
const idxList = document.getElementById("idxList");
const idxFoot = document.getElementById("idxFoot");

function openIndexDrawer() {
  renderIndexDrawer();
  indexDrawer.classList.add("is-open");
  indexDrawer.setAttribute("aria-hidden", "false");
}

function closeIndexDrawer() {
  indexDrawer.classList.remove("is-open");
  indexDrawer.setAttribute("aria-hidden", "true");
}

function renderIndexDrawer() {
  idxList.innerHTML = "";
  state.looks.forEach((look, idx) => {
    const pieces = (look.items || []).length;
    const sum = (look.items || []).reduce((acc, i) => acc + (Number(i.price) || 0), 0);
    const hasTbd = (look.items || []).some((i) => !i.price || i.price <= 0);
    const li = document.createElement("li");
    li.className = "idx__row";
    li.innerHTML = `
      <button class="idx__btn${idx === currentActiveIdx ? " is-active" : ""}" type="button">
        <span class="idx__name">${look.index} ${look.name}</span>
        <span class="cap idx__meta">${pieces} pieces · ${formatPrice(sum)}${hasTbd ? "+" : ""}</span>
      </button>
    `;
    li.querySelector("button").addEventListener("click", () => {
      closeIndexDrawer();
      if (ringEngine.view === "grid") {
        openLookLightbox(look);
      } else {
        ringEngine.focusLookIndex(idx);
        renderActiveLookBar(look, idx, true);
      }
    });
    idxList.appendChild(li);
  });

  idxFoot.innerHTML = "";
  (state.siteConfig.indexLinks || []).forEach((lnk) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "pill cap";
    btn.textContent = lnk.label;
    btn.addEventListener("click", () => {
      if (lnk.action === "close") closeIndexDrawer();
      else if (lnk.action === "edit") {
        closeIndexDrawer();
        designPanel.open();
      } else if (lnk.message) {
        showToast(lnk.message);
      }
    });
    idxFoot.appendChild(btn);
  });
}

// Bag Summary Popover
const bagPop = document.getElementById("bagPop");
const bagPopBody = document.getElementById("bagPopBody");

function renderBagPop() {
  const bag = lightbox.getBag();
  if (bag.length === 0) {
    bagPopBody.innerHTML = `<div class="cap" style="color:var(--muted); padding:12px 0;">YOUR BAG IS EMPTY</div>`;
    return;
  }
  const total = bag.reduce((s, b) => s + b.price * b.qty, 0);
  bagPopBody.innerHTML = `
    ${bag
      .map(
        (b) => `
      <div class="bag-pop__item cap">
        <div>
          <div>${b.name}</div>
          <div style="color:var(--muted); font-style:italic;">${b.size ? `SIZE ${b.size} × ${b.qty}` : `× ${b.qty}`}</div>
        </div>
        <div style="display:flex; align-items:center; gap:8px;">
          <span>${formatPrice(b.price * b.qty, b.priceLabel)}</span>
          <button class="bag-pop__rm cap" type="button" data-rm-bag="${b.key}">[×]</button>
        </div>
      </div>
    `
      )
      .join("")}
    <div style="display:flex; justify-content:space-between; padding-top:14px;" class="cap">
      <span>TOTAL</span>
      <strong>${formatPrice(total)}</strong>
    </div>
  `;

  bagPopBody.querySelectorAll("[data-rm-bag]").forEach((btn) => {
    btn.addEventListener("click", () => lightbox.removeBagKey(btn.dataset.rmBag));
  });
}

// Live Design Mode Panel (Shift + E)
const designPanel = new DesignModePanel({
  panelEl: document.getElementById("designPanel"),
  bodyEl: document.getElementById("designPanelBody"),
  tabsEl: document.getElementById("designTabs"),
  closeBtn: document.getElementById("designCloseBtn"),
  resetBtn: document.getElementById("resetConfigBtn"),
  exportBtn: document.getElementById("exportConfigBtn"),
  getState: () => state,
  onUpdate: ({ rebuildBodies }) => {
    applySiteConfig();
    lightbox.configure(state);
    if (rebuildBodies) {
      ringEngine.configure(state);
    } else {
      ringEngine.layoutNow();
    }
    renderActiveLookBar(state.looks[currentActiveIdx] || state.looks[0], currentActiveIdx, false);
    persistState();
  },
  onReset: () => {
    localStorage.removeItem(STORAGE_KEY);
    state.siteConfig = deepClone(DEFAULT_SITE_CONFIG);
    state.motionConfig = deepClone(DEFAULT_MOTION_CONFIG);
    state.looks = deepClone(DEFAULT_LOOKS_DATA);
    applySiteConfig();
    lightbox.configure(state);
    ringEngine.configure(state);
    renderActiveLookBar(state.looks[0], 0, false);
  },
  onToast: showToast,
});

// Boot
applySiteConfig();
lightbox.configure(state);
ringEngine.configure(state);
renderActiveLookBar(state.looks[0], 0, false);
bagCountEl.textContent = String(lightbox.getBagCount());
renderBagPop();

// Bind Shell Controls
const viewRingBtn = document.getElementById("viewRingBtn");
const viewGridBtn = document.getElementById("viewGridBtn");

function switchView(mode) {
  ringEngine.setView(mode);
  viewRingBtn.setAttribute("aria-pressed", String(mode === "ring"));
  viewGridBtn.setAttribute("aria-pressed", String(mode === "grid"));
}

viewRingBtn.addEventListener("click", () => switchView("ring"));
viewGridBtn.addEventListener("click", () => switchView("grid"));

document.getElementById("indexOpenBtn")?.addEventListener("click", openIndexDrawer);

const morePanel = document.getElementById("morePanel");
const moreScroll = document.getElementById("moreScroll");
const moreOpenBtn = document.getElementById("moreOpenBtn");
const moreCloseBtn = document.getElementById("moreCloseBtn");
const moreBackBtn = document.getElementById("moreBackBtn");
const moreParent = { spaces: "home", flagship: "spaces", lounge: "spaces", artemide: "home", film: "home" };
const roomFilm = document.getElementById("roomFilm");

function playRoomFilm() {
  if (!roomFilm) return;
  const pageFilm = document.getElementById("filmVideo");
  if (pageFilm && !pageFilm.paused) pageFilm.pause();
  roomFilm.muted = false;
  try { roomFilm.currentTime = 0; } catch (e) {}
  const pending = roomFilm.play();
  if (pending && pending.catch) {
    pending.catch(() => {
      roomFilm.muted = true;
      roomFilm.play();
    });
  }
}

function pauseRoomFilm() {
  if (roomFilm && !roomFilm.paused) roomFilm.pause();
}

function showMoreView(name) {
  moreScroll.querySelectorAll(".more__view").forEach((view) => {
    const on = view.dataset.view === name;
    view.hidden = !on;
    view.classList.toggle("is-on", on);
  });
  moreBackBtn.hidden = name === "home";
  moreScroll.scrollTop = 0;
  if (name === "film") playRoomFilm();
  else pauseRoomFilm();
}

function openMore(view) {
  showMoreView(view || "home");
  morePanel.hidden = false;
  morePanel.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
}

function closeMore() {
  pauseRoomFilm();
  morePanel.hidden = true;
  morePanel.setAttribute("aria-hidden", "true");
  document.body.style.overflow = "";
  window.dispatchEvent(new Event("scroll"));
}

moreOpenBtn.addEventListener("click", () => openMore("home"));
if (location.hash === "#collab") openMore("artemide");
moreCloseBtn.addEventListener("click", closeMore);
moreBackBtn.addEventListener("click", () => {
  const current = moreScroll.querySelector(".more__view.is-on");
  showMoreView(moreParent[current.dataset.view] || "home");
});
moreScroll.querySelectorAll("[data-go]").forEach((button) => {
  button.addEventListener("click", () => showMoreView(button.dataset.go));
});
window.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !morePanel.hidden) closeMore();
});
document.getElementById("indexCloseBtn").addEventListener("click", closeIndexDrawer);

document.getElementById("bagBtn").addEventListener("click", () => {
  renderBagPop();
  bagPop.classList.add("is-open");
  bagPop.setAttribute("aria-hidden", "false");
});
document.getElementById("bagPopClose").addEventListener("click", () => {
  bagPop.classList.remove("is-open");
  bagPop.setAttribute("aria-hidden", "true");
});
bagPop.addEventListener("click", (e) => {
  if (e.target === bagPop) {
    bagPop.classList.remove("is-open");
    bagPop.setAttribute("aria-hidden", "true");
  }
});

document.getElementById("brandLogo").addEventListener("click", (e) => {
  e.preventDefault();
  if (rwRoot.classList.contains("is-zoom")) lightbox.close();
  if (ringEngine.view !== "ring") switchView("ring");
});

// Keyboard Controls (Exact OFFLINE ArrowLeft/ArrowRight/Enter/Escape + Shift+E Editor)
window.addEventListener("keydown", (e) => {
  const tag = document.activeElement?.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;

  if (e.key === "Escape") {
    lightbox.close();
    closeIndexDrawer();
    designPanel.close();
    bagPop.classList.remove("is-open");
  } else if (e.shiftKey && e.key.toLowerCase() === "e") {
    e.preventDefault();
    designPanel.toggle();
  } else if (!rwRoot.classList.contains("is-zoom") && ringEngine.view === "ring") {
    if (e.key === "ArrowRight") {
      ringEngine.stepBy(1);
    } else if (e.key === "ArrowLeft") {
      ringEngine.stepBy(-1);
    } else if (e.key === "Enter") {
      const activeLook = state.looks[currentActiveIdx] || state.looks[0];
      if (activeLook) openLookLightbox(activeLook);
    }
  }
});

if (new URLSearchParams(window.location.search).get("edit") === "true") {
  designPanel.open();
}
