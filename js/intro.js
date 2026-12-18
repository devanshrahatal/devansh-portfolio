// js/intro.js: First screen: boot-screen preloader, scroll progress bar, hero entrance, ambient hero loops and the navbar fade-in.
// Files load in order (see the <script> tags at the end of index.html) and share top-level names.

// ================= PRELOADER LOGIC =================
// Plays once per browser session (repeat visits and reloads go straight to the
// page), and a click or any key skips it. An inline script in <head> adds
// .skip-preloader to <html> before first paint when it was already seen.
const preloaderLogs = [
  { text: "Initializing Data Pipeline...", delay: 400 },
  { text: "Loading Analytics Modules... [OK]", delay: 800, type: "success" },
  { text: "Calibrating Prediction Models...", delay: 1400 },
  { text: "Verifying Dataset Access... [GRANTED]", delay: 2100, type: "success" },
  { text: "Analytics Engine Online. Welcome, User.", delay: 2600, type: "highlight" }
];
const PRELOADER_KEY = "dr-preloader-seen";

const logContainer = document.getElementById("preloader-logs");
const preloader = document.getElementById("preloader");
const skipPreloader = !preloader || document.documentElement.classList.contains("skip-preloader");
const preloaderTimers = [];
let preloaderDone = false;

// Called when the logs finish, on skip, or right away when already seen.
// (Runs only after the hero timeline `tl` below exists.)
function finishPreloader() {
  if (preloaderDone) return;
  preloaderDone = true;
  preloaderTimers.forEach(clearTimeout);
  try { sessionStorage.setItem(PRELOADER_KEY, "1"); } catch (e) { /* private mode */ }
  if (preloader) preloader.classList.add("hidden");
  document.body.style.overflow = "";
  tl.play();
  ScrollTrigger.refresh();
}

if (logContainer && preloader && !skipPreloader) {
  document.body.style.overflow = "hidden"; // lock scroll while it plays

  preloaderLogs.forEach((log, index) => {
    preloaderTimers.push(setTimeout(() => {
      const cursor = logContainer.querySelector(".cursor");
      const p = document.createElement("div");
      p.className = `log-line ${log.type || ""}`;
      p.textContent = `> ${log.text}`;
      logContainer.insertBefore(p, cursor);
      logContainer.scrollTop = logContainer.scrollHeight;

      if (index === preloaderLogs.length - 1) {
        preloaderTimers.push(setTimeout(finishPreloader, 800)); // pause on the last line
      }
    }, log.delay));
  });

  preloader.addEventListener("click", finishPreloader);
  document.addEventListener("keydown", finishPreloader, { once: true });
}

// Scroll Progress Bar & Watermark Percentage
function updateScrollProgress() {
  const scrollTop = window.scrollY || window.pageYOffset || document.documentElement.scrollTop || document.body.scrollTop || 0;
  const docHeight = Math.max(
    document.body.scrollHeight,
    document.documentElement.scrollHeight,
    document.body.offsetHeight,
    document.documentElement.offsetHeight
  );
  const winHeight = window.innerHeight || document.documentElement.clientHeight;
  const totalHeight = docHeight - winHeight;

  const scrolled = totalHeight > 0 ? Math.min(100, Math.max(0, Math.round((scrollTop / totalHeight) * 100))) : 0;
  
  const progressBar = document.getElementById("scroll-progress");
  const percentText = document.getElementById("scroll-percent-text");
  
  if (progressBar) progressBar.style.width = scrolled + "%";
  if (percentText) percentText.innerText = scrolled + "%";
}

window.addEventListener("scroll", updateScrollProgress, { passive: true });
window.addEventListener("resize", updateScrollProgress);
window.addEventListener("load", updateScrollProgress);
updateScrollProgress();

// =============== GSAP Hero Entrance Animations ===============

// Split the name into letters so they can rise in one by one. Screen readers
// get the whole name from aria-label; the letter spans are hidden from them.
const heroTitle = document.querySelector(".hero-title");
let heroChars = [];
if (heroTitle && !reduceMotion) {
  heroTitle.setAttribute("aria-label", heroTitle.textContent.replace(/\s+/g, " ").trim());
  const splitLetters = (node) => {
    [...node.childNodes].forEach((child) => {
      if (child.nodeType === Node.TEXT_NODE) {
        const frag = document.createDocumentFragment();
        [...child.textContent].forEach((ch) => {
          if (/\s/.test(ch)) { frag.appendChild(document.createTextNode(ch)); return; }
          const span = document.createElement("span");
          span.className = "char";
          span.setAttribute("aria-hidden", "true");
          span.textContent = ch;
          frag.appendChild(span);
        });
        child.replaceWith(frag);
      } else if (child.nodeType === Node.ELEMENT_NODE) {
        splitLetters(child);
      }
    });
  };
  splitLetters(heroTitle);
  heroChars = heroTitle.querySelectorAll(".char");
  heroTitle.classList.add("is-intro"); // hides the glitch layers until the letters land
}

// Timeline for smooth sequential entrance (paused; started by finishPreloader)
const tl = gsap.timeline({ paused: true, delay: 0.1, ease: "power3.out" });

// Reduced motion: the hero is simply there (the timeline stays empty)
if (!reduceMotion) {
  // Hero text animations
  tl.from(".hero-eyebrow", { opacity: 0, y: -20, duration: 0.4 })
    .add("nameStart", "-=0.2"); // Start label for name sync

  if (heroChars.length) {
    tl.from(heroChars, {
      opacity: 0,
      yPercent: 70,
      rotateX: -80,
      transformPerspective: 400,
      duration: 0.6,
      ease: "back.out(1.7)",
      stagger: 0.035,
    }, "nameStart")
      .call(() => heroTitle.classList.remove("is-intro"));
  } else {
    tl.from(".hero-title", { opacity: 0, y: 30, duration: 0.5 }, "nameStart");
  }

  tl.from(".hero-subtitle", { opacity: 0, y: 25, duration: 0.45 }, "-=0.45")
    .from(".hero-desc", { opacity: 0, y: 20, duration: 0.45 }, "-=0.3")
    .from(".hero-actions", { opacity: 0, y: 20, duration: 0.5 }, "-=0.3")
    .from(".hero-tags span", {
      opacity: 0,
      y: 10,
      duration: 0.4,
      stagger: 0.1,
    });

  // Hero image wrapper (photo)
  tl.from(
    ".hero-image-wrapper",
    {
      opacity: 0,
      y: 10,
      scale: 0.9,
      duration: 0.6,
      ease: "back.out(1.7)", // subtle pop effect
    },
    "nameStart"
  );

  // Right-side card animation
  tl.from(
    ".hero-card",
    {
      opacity: 0,
      x: 60,
      duration: 0.6,
    },
    "-=0.4"
  );

  // Floating badge animation
  tl.from(
    ".floating-badge",
    {
      opacity: 0,
      y: -20,
      duration: 0.6,
    },
    "-=0.5"
  );
}

// Already seen this session (or no preloader): reveal the page right away
if (skipPreloader) finishPreloader();

// =============== Ambient Loops (badge float, photo float, glow pulse) ===============

const heroLoops = [];
if (!reduceMotion) {
  heroLoops.push(gsap.to(".floating-badge", {
    y: 8,
    repeat: -1,
    yoyo: true,
    ease: "power1.inOut",
    duration: 1.5,
  }));

  heroLoops.push(gsap.to(".hero-image-wrapper", {
    y: -12,
    repeat: -1,
    yoyo: true,
    ease: "sine.inOut",
    duration: 3,
  }));

  gsap.to(".bg-blur-1", {
    opacity: 0.9,
    scale: 1.15,
    duration: 4,
    repeat: -1,
    yoyo: true,
    ease: "sine.inOut",
  });

  gsap.to(".bg-blur-2", {
    opacity: 0.75,
    scale: 1.2,
    duration: 5,
    repeat: -1,
    yoyo: true,
    ease: "sine.inOut",
  });
}

// Pause looping animations while their area is off-screen: calmer page, less
// battery. CSS animations inside get paused by the .is-offscreen class.
const offscreenWatch = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    entry.target.classList.toggle("is-offscreen", !entry.isIntersecting);
    if (entry.target.classList.contains("hero")) heroLoops.forEach((t) => (entry.isIntersecting ? t.resume() : t.pause()));
  });
}, { rootMargin: "120px 0px" });
document.querySelectorAll(".hero, .tech-marquee, #certificates-marquee, .dashboard-section").forEach((el) => offscreenWatch.observe(el));

// =============== Hover Depth effect for hero card ===============

const heroCard = document.querySelector(".hero-card");

if (heroCard && !reduceMotion) {
  heroCard.addEventListener("mousemove", (e) => {
    const rect = heroCard.getBoundingClientRect();
    const x = e.clientX - rect.left - rect.width / 2;
    const y = e.clientY - rect.top - rect.height / 2;

    gsap.to(heroCard, {
      rotationY: x * 0.03,
      rotationX: -y * 0.03,
      transformPerspective: 700,
      ease: "power2.out",
      duration: 0.3,
    });
  });

  heroCard.addEventListener("mouseleave", () => {
    gsap.to(heroCard, {
      rotationX: 0,
      rotationY: 0,
      duration: 0.5,
      ease: "power3.out",
    });
  });
}

// =============== Random Electric Spark on Orbit Dot ===============
const orbitDot = document.querySelector(".orbit-dot");

function triggerSpark() {
  if (!orbitDot) return;
  
  // Activate spark
  orbitDot.classList.add("spark");
  
  // Remove quickly (flash)
  setTimeout(() => {
    orbitDot.classList.remove("spark");
  }, 200); // 150ms flash duration
  
  // Schedule next spark (random between 2s and 7s)
  const nextSparkDelay = Math.random() * 2000 + 1000;
  setTimeout(triggerSpark, nextSparkDelay);
}

// Start the loop
if (orbitDot && !reduceMotion) {
  setTimeout(triggerSpark, 3000); // Initial delay
}

// =============== Navbar Fade In ===============

gsap.from(".navbar", {
  opacity: 0,
  y: -20,
  duration: 0.6,
  ease: "power2.out",
});
