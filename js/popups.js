// js/popups.js: Pop-ups: the gooey morph helper and the timed resume preview. Load before herobot.js, which uses gooMorph().
// Files load in order (see the <script> tags at the end of index.html) and share top-level names.

// ===================== GOOEY MORPH (chat + resume pop-ups) =====================
// A liquid blob stretches from one box (a button) to another (a window), with a
// few droplets flying alongside. An SVG "goo" filter (blur, then sharpen the
// edges) melts them into one amoeba-like shape. The real window fades in on top
// at the end; closing plays it the other way, back into the button.
function ensureGooFilter() {
  if (document.getElementById("goo-filter")) return;
  const holder = document.createElement("div");
  holder.innerHTML = `<svg aria-hidden="true" width="0" height="0" style="position:absolute"><defs>
    <filter id="goo-filter" x="-20%" y="-20%" width="140%" height="140%">
      <feGaussianBlur in="SourceGraphic" stdDeviation="9" result="blur"/>
      <feColorMatrix in="blur" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -10"/>
    </filter></defs></svg>`;
  document.body.appendChild(holder.firstElementChild);
}

function gooMorph(fromRect, toRect, { opening = true, zIndex = 2000, color = "#111a2e", accent = "#E21C34" } = {}) {
  if (reduceMotion) return Promise.resolve();
  ensureGooFilter();
  return new Promise((resolve) => {
    // Draw only inside the area both boxes cover (keeps the filter cheap)
    const pad = 70;
    const L = Math.min(fromRect.left, toRect.left) - pad;
    const T = Math.min(fromRect.top, toRect.top) - pad;
    const W = Math.max(fromRect.right, toRect.right) + pad - L;
    const H = Math.max(fromRect.bottom, toRect.bottom) + pad - T;
    const layer = document.createElement("div");
    layer.className = "goo-layer";
    Object.assign(layer.style, { left: `${L}px`, top: `${T}px`, width: `${W}px`, height: `${H}px`, zIndex });
    document.body.appendChild(layer);

    const box = (r) => ({ left: r.left - L, top: r.top - T, width: r.width, height: r.height });
    const small = box(opening ? fromRect : toRect); // the button
    const big = box(opening ? toRect : fromRect);   // the window
    const blob = (styles) => { const d = document.createElement("div"); d.className = "goo-blob"; Object.assign(d.style, styles); layer.appendChild(d); return d; };
    const px = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, typeof v === "number" ? `${v}px` : v]));

    const body = blob(px({ ...(opening ? small : big), borderRadius: opening ? `${small.height / 2}px` : "22px", background: color }));
    const anchor = blob(px({ ...small, borderRadius: `${small.height / 2}px`, background: color }));
    const btnCx = small.left + small.width / 2, btnCy = small.top + small.height / 2;
    const drops = Array.from({ length: 6 }, (_, i) => {
      const size = 16 + Math.random() * 22;
      const tx = big.left + big.width * (0.15 + Math.random() * 0.7) - size / 2;
      const ty = big.top + big.height * (0.15 + Math.random() * 0.7) - size / 2;
      const start = opening ? { left: btnCx - size / 2, top: btnCy - size / 2 } : { left: tx, top: ty };
      return { el: blob(px({ ...start, width: size, height: size, borderRadius: "50%", background: i % 2 ? accent : color })), tx, ty, size };
    });

    const tl = gsap.timeline({
      onComplete: () => gsap.to(layer, { opacity: 0, duration: 0.2, onComplete: () => layer.remove() }),
    });
    if (opening) {
      tl.to(body, { ...px(big), borderRadius: "22px", duration: 0.75, ease: "elastic.out(1, 0.7)" }, 0)
        .to(anchor, { scale: 0.2, opacity: 0, duration: 0.45, ease: "power2.in" }, 0.12)
        .call(resolve, null, 0.5); // the real window starts fading in on top
      drops.forEach((d, i) => {
        tl.to(d.el, { left: d.tx, top: d.ty, duration: 0.45, ease: "power2.out" }, i * 0.035)
          .to(d.el, { scale: 0, duration: 0.3, ease: "power2.in" }, 0.4 + i * 0.03);
      });
    } else {
      tl.to(body, { ...px(small), borderRadius: `${small.height / 2}px`, duration: 0.55, ease: "power3.in" }, 0);
      drops.forEach((d, i) => {
        tl.to(d.el, { left: btnCx - d.size / 2, top: btnCy - d.size / 2, duration: 0.45, ease: "power2.in" }, 0.05 + i * 0.03);
      });
      tl.fromTo(anchor, { scale: 0.6, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.25 }, 0.35)
        .call(resolve, null, 0.6);
    }
  });
}

// ===================== RESUME PREVIEW POPUP =====================

const resumeOverlay = document.getElementById("resumePreviewOverlay");
const resumePopup = document.getElementById("resumePreviewPopup");
const resumeCloseBtn = document.getElementById("resumeCloseBtn");
const resumeDownloadBtn = document.getElementById("resumeDownloadBtn");

// Track if popup has been shown this session
let resumePopupShown = false;

const RESUME_SHOW_MS = 3000; // how long the preview stays before melting back
let resumeTimer = null;
let resumeBusy = false;

// The Download CV button it grows from: the navbar one, or the hero one on
// small screens, or the top-right corner if neither is on screen.
function resumeOrigin() {
  for (const id of ["navDownloadBtn", "heroDownloadBtn"]) {
    const el = document.getElementById(id);
    if (!el) continue;
    const r = el.getBoundingClientRect();
    if (r.width && r.height && r.bottom > 0 && r.top < window.innerHeight) return r;
  }
  return new DOMRect(window.innerWidth - 60, 20, 40, 40);
}

// The timed pop-up stays away if the visitor is already busy with something
function autoOpenResume() {
  const caseOpen = document.getElementById("case-study") && !document.getElementById("case-study").hidden;
  const lightboxOpen = document.getElementById("lightbox")?.classList.contains("active");
  const chatOpen = document.body.classList.contains("chat-open");
  if (caseOpen || lightboxOpen || chatOpen) return;
  openResumePreview();
}

async function openResumePreview() {
  if (!resumeOverlay || resumeBusy || resumeOverlay.classList.contains("active")) return;
  try { sessionStorage.setItem("dr-resume-seen", "1"); } catch (e) {}
  resumeBusy = true;
  // The PDF only downloads the first time the preview opens
  const frame = resumeOverlay.querySelector("iframe[data-src]");
  if (frame && !frame.getAttribute("src")) frame.src = frame.dataset.src;
  resumeOverlay.classList.add("goo-managed", "active");
  await gooMorph(resumeOrigin(), resumePopup.getBoundingClientRect(), { opening: true, zIndex: 14999 });
  resumeOverlay.classList.add("revealed");
  resumeBusy = false;
  scheduleResumeClose(RESUME_SHOW_MS);
}

async function closeResumePreview() {
  if (!resumeOverlay || resumeBusy || !resumeOverlay.classList.contains("active")) return;
  resumeBusy = true;
  clearTimeout(resumeTimer);
  const from = resumePopup.getBoundingClientRect();
  resumeOverlay.classList.remove("revealed");
  await gooMorph(from, resumeOrigin(), { opening: false, zIndex: 14999 });
  resumeOverlay.classList.remove("active");
  resumeBusy = false;
}

function scheduleResumeClose(ms) {
  clearTimeout(resumeTimer);
  resumeTimer = setTimeout(closeResumePreview, ms);
}

// Don't pull it away while someone is reading it: pause the timer on hover
if (resumePopup) {
  resumePopup.addEventListener("mouseenter", () => clearTimeout(resumeTimer));
  resumePopup.addEventListener("mouseleave", () => {
    if (resumeOverlay.classList.contains("revealed")) scheduleResumeClose(1500);
  });
}

// Auto-trigger 5 seconds after preloader finishes
// The preloader dispatches its finish around line 43-51 (hidden class added after ~3.4s)
// We listen for the preloader becoming hidden, then wait 5 more seconds
if (resumeOverlay) {
  const preloaderEl = document.getElementById("preloader");
  // Only pop the preview on the first page view of a visit
  try { if (sessionStorage.getItem("dr-resume-seen")) resumePopupShown = true; } catch (e) {}

  if (resumePopupShown) {
    // already shown this visit
  } else if (preloaderEl && !preloaderEl.classList.contains("hidden")) {
    // Use MutationObserver to detect when preloader gets the "hidden" class
    const observer = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => {
        if (mutation.type === "attributes" && mutation.attributeName === "class") {
          if (preloaderEl.classList.contains("hidden") && !resumePopupShown) {
            resumePopupShown = true;
            observer.disconnect();
            // Wait 5 seconds after homepage is visible
            setTimeout(autoOpenResume, 5000);
          }
        }
      });
    });

    observer.observe(preloaderEl, { attributes: true });
  } else {
    // No preloader, show after 5 seconds
    if (!resumePopupShown) {
      resumePopupShown = true;
      setTimeout(autoOpenResume, 5000);
    }
  }

  // Close button
  if (resumeCloseBtn) {
    resumeCloseBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      closeResumePreview();
    });
  }

  // Download button — start download, then close
  if (resumeDownloadBtn) {
    resumeDownloadBtn.addEventListener("click", (e) => {
      // The <a> tag handles the download natively
      // Close the popup after a tiny delay to let download start
      setTimeout(() => {
        closeResumePreview();
      }, 300);
    });
  }

  // Close when clicking the overlay background (outside the popup)
  resumeOverlay.addEventListener("click", (e) => {
    if (e.target === resumeOverlay) {
      closeResumePreview();
    }
  });
}

// Initialize Devansh AI Assistant Chatbot
