// js/core.js: Shared setup: GSAP plugins, the reduced-motion flag, Lenis smooth scrolling and the footer year. Load first: later files use `reduceMotion` and `lenis`.
// Files load in order (see the <script> tags at the end of index.html) and share top-level names.

// ================= INIT =================

gsap.registerPlugin(ScrollTrigger);

// Visitors who ask their OS for less motion get a calm page: no ambient loops,
// particles, ripples, scrambles, tilts or typewriter.
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// ================= SMOOTH SCROLLING (Lenis) =================
// Gently eased wheel scrolling. Touch scrolling stays native. Skipped for
// reduced motion, or if the library didn't load (the site works without it).
let lenis = null;
if (!reduceMotion && window.Lenis) {
  lenis = new Lenis({ lerp: 0.1, smoothWheel: true, anchors: true });
  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add((time) => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);
  // Whenever something locks the page (preloader, image viewer, popups), pause it
  const syncLock = () => (document.body.style.overflow === "hidden" ? lenis.stop() : lenis.start());
  new MutationObserver(syncLock).observe(document.body, { attributes: true, attributeFilter: ["style"] });
}

const footerYear = document.getElementById("footer-year");
if (footerYear) footerYear.textContent = new Date().getFullYear();
