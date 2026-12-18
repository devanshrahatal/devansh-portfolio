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

// ================= SCROLL REVEALS (one style everywhere) =================
// Every block fades up the same way as it scrolls into view; blocks that enter
// together stagger. One animation per element (sections themselves no longer
// fade as a whole, which used to fight with their cards animating inside).
const REVEAL_FROM = { opacity: 0, y: 32 };
const REVEAL_TO = { opacity: 1, y: 0, duration: 0.75, ease: "power3.out", stagger: 0.12, overwrite: "auto" };

function revealOnScroll(selector) {
  const items = gsap.utils.toArray(selector);
  if (!items.length || reduceMotion) return; // reduced motion: just stay visible
  gsap.set(items, REVEAL_FROM);
  ScrollTrigger.batch(items, {
    start: "top 88%",
    once: true,
    onEnter: (batch) => gsap.to(batch, REVEAL_TO),
  });
}

// Section headings: the words slide up from behind a line, then a short red
// underline draws in (a calmer replacement for the old scramble effect).
document.querySelectorAll(".section-title").forEach((title) => {
  title.innerHTML = `<span class="title-mask"><span class="title-inner">${title.innerHTML}</span></span>`;
});
if (reduceMotion) {
  document.querySelectorAll(".section-title").forEach((t) => t.classList.add("is-in"));
} else {
  gsap.set(".title-inner", { yPercent: 110 });
  ScrollTrigger.batch(".section-title", {
    start: "top 88%",
    once: true,
    onEnter: (batch) => batch.forEach((title) => {
      gsap.to(title.querySelector(".title-inner"), { yPercent: 0, duration: 0.9, ease: "power4.out" });
      title.classList.add("is-in");
    }),
  });
}

[
  ".dashboard-subtitle, .education-subtitle, .services-subtitle, .projects-subtitle, .skills-subtitle, .experience-subtitle, .certificates-subtitle, .contact-subtitle",
  ".about-left, .about-right",
  ".highlight-card",
  ".dashboard-card",
  ".edu-card",
  ".service-card",
  ".project-card",
  ".tech-marquee, .skill-category",
  ".year-header, .exp-card",
  ".certificates-marquee",
  ".contact-wrapper > *",
].forEach(revealOnScroll);

// ===================== SKILLS ACCORDION =====================
const skillHeaders = document.querySelectorAll(".skill-header");

skillHeaders.forEach(header => {
  header.addEventListener("click", () => {
    const category = header.parentElement;
    const grid = category.querySelector(".skills-grid");
    const toggle = header.querySelector(".skill-toggle");
    const isOpen = category.classList.contains("active");
    if (toggle) toggle.setAttribute("aria-expanded", String(!isOpen));

    if (isOpen) {
      // Close
      category.classList.remove("active");
      gsap.to(grid, { height: 0, opacity: 0, paddingBottom: 0, paddingTop: 0, duration: 0.3, ease: "power2.out" });
    } else {
      // Open
      category.classList.add("active");
      // Animate grid height
      gsap.to(grid, { height: "auto", opacity: 1, paddingBottom: "1.5rem", paddingTop: "1.5rem", duration: 0.4, ease: "power2.out" });
      
      // Animate children entrance
      gsap.fromTo(grid.children, 
        { y: 10, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.4, stagger: 0.05, delay: 0.1 }
      );
    }
  });
});

// Initial state: the "active" class in the HTML marks a group as open on load
document.querySelectorAll(".skill-category").forEach(cat => {
  const grid = cat.querySelector(".skills-grid");
  const toggle = cat.querySelector(".skill-toggle");
  const open = cat.classList.contains("active");
  if (toggle) toggle.setAttribute("aria-expanded", String(open));
  if (open) {
    gsap.set(grid, { height: "auto", opacity: 1, paddingTop: "1.5rem", paddingBottom: "1.5rem" });
  } else {
    gsap.set(grid, { height: 0, opacity: 0, paddingTop: 0, paddingBottom: 0 });
  }
});

// ================= BACK TO TOP BUTTON =================

const topBtn = document.getElementById("backToTop");
if (topBtn) {
  window.addEventListener("scroll", () => {
    if (window.scrollY > 400) {
      topBtn.style.display = "flex";
    } else {
      topBtn.style.display = "none";
    }
  });

  topBtn.addEventListener("click", () => {
    topBtn.classList.add("launching");
    if (lenis) lenis.scrollTo(0);
    else window.scrollTo({ top: 0, behavior: "smooth" });
    setTimeout(() => {
      topBtn.classList.remove("launching");
    }, 700);
  });
} else {
  console.warn("#backToTop not found — skipping back-to-top behavior.");
}
// =============== MOBILE NAV ===============

const menuBtn = document.querySelector(".menu-btn");
const mobileNav = document.querySelector(".mobile-nav");
const closeBtn = document.querySelector(".close-menu");
const navOverlay = document.querySelector(".nav-overlay");
const navLinks = document.querySelectorAll(".mobile-nav a");

function closeMenu() {
  if (mobileNav) mobileNav.classList.remove("active");
  if (navOverlay) navOverlay.classList.remove("active");
  if (menuBtn) menuBtn.setAttribute("aria-expanded", "false");
}

function openMenu() {
  if (mobileNav) mobileNav.classList.add("active");
  if (navOverlay) navOverlay.classList.add("active");
  if (menuBtn) menuBtn.setAttribute("aria-expanded", "true");
}

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && mobileNav && mobileNav.classList.contains("active")) closeMenu();
});

if (menuBtn && mobileNav) {
  menuBtn.addEventListener("click", openMenu);
  
  if (closeBtn) {
    closeBtn.addEventListener("click", closeMenu);
  }
  
  if (navOverlay) {
    navOverlay.addEventListener("click", closeMenu);
  }
  
  // Close when clicking any link
  navLinks.forEach(link => {
    link.addEventListener("click", closeMenu);
  });
} else {
  console.warn(".menu-btn or .mobile-nav not found — skipping mobile nav behavior.");
}
// =============== CUSTOM CURSOR SYSTEM ===============

const cursorDot = document.querySelector(".custom-cursor-dot");
const cursorRing = document.querySelector(".custom-cursor-ring");

// The system cursor always stays visible; the ring is a trailing decoration around it.
if (cursorDot && cursorRing && reduceMotion) {
  cursorDot.style.display = "none";
  cursorRing.style.display = "none";
} else if (cursorDot && cursorRing) {
  let mouseX = 0, mouseY = 0;
  let ringX = 0, ringY = 0;
  const ringSpeed = 0.15; // Easing factor for trailing ring

  // Track mouse position
  document.addEventListener("mousemove", (e) => {
    mouseX = e.clientX;
    mouseY = e.clientY;

    // Dot follows instantly
    cursorDot.style.left = `${mouseX}px`;
    cursorDot.style.top = `${mouseY}px`;
  });

  // Contextual label: over some areas the ring grows and says what you can do
  const cursorLabel = document.createElement("div");
  cursorLabel.className = "cursor-label";
  cursorLabel.setAttribute("aria-hidden", "true");
  document.body.appendChild(cursorLabel);
  const CURSOR_LABELS = [
    [".certificates-marquee", "Drag"],
    [".project-image img", "Zoom"],
  ];
  let labelled = false;
  document.addEventListener("mouseover", (e) => {
    const hit = CURSOR_LABELS.find(([sel]) => e.target.closest && e.target.closest(sel));
    labelled = !!hit;
    if (hit) cursorLabel.textContent = hit[1];
    cursorLabel.classList.toggle("show", labelled);
    cursorRing.classList.toggle("has-label", labelled);
  });
  document.documentElement.classList.add("has-custom-cursor");

  // Smooth ring animation loop (follows closer while it's acting as the pointer)
  function animateRing() {
    const speed = labelled ? 0.35 : ringSpeed;
    ringX += (mouseX - ringX) * speed;
    ringY += (mouseY - ringY) * speed;

    cursorRing.style.left = `${ringX}px`;
    cursorRing.style.top = `${ringY}px`;
    cursorLabel.style.left = `${ringX}px`;
    cursorLabel.style.top = `${ringY}px`;

    requestAnimationFrame(animateRing);
  }
  animateRing();

  // Hover state for interactive elements
  const interactiveElements = document.querySelectorAll(
    "a, button, .btn, .social-btn, .nav-cta, .hero-download-btn, .service-card, .project-card, .skill-card, .skill-header, .certificate-card, input, textarea"
  );

  interactiveElements.forEach(el => {
    el.addEventListener("mouseenter", () => {
      cursorRing.classList.add("hover");
      cursorDot.classList.add("hover");
    });
    el.addEventListener("mouseleave", () => {
      cursorRing.classList.remove("hover");
      cursorDot.classList.remove("hover");
    });
  });

  // Click effect
  document.addEventListener("mousedown", () => {
    cursorRing.classList.add("clicking");
    cursorDot.classList.add("clicking");
  });
  document.addEventListener("mouseup", () => {
    cursorRing.classList.remove("clicking");
    cursorDot.classList.remove("clicking");
  });

  // Hide cursor when mouse leaves window
  document.addEventListener("mouseleave", () => {
    cursorDot.style.opacity = "0";
    cursorRing.style.opacity = "0";
  });
  document.addEventListener("mouseenter", () => {
    cursorDot.style.opacity = "1";
    cursorRing.style.opacity = "1";
  });

  // Hide on touch devices
  if ('ontouchstart' in window || navigator.maxTouchPoints > 0) {
    cursorDot.style.display = "none";
    cursorRing.style.display = "none";
    cursorLabel.style.display = "none";
    document.documentElement.classList.remove("has-custom-cursor");
  }
}

// Ensure ScrollTrigger recalculates positions (helpful after dynamic layout)
if (window.ScrollTrigger) {
  ScrollTrigger.refresh();
}
// ===================== EXPERIENCE TIMELINE =====================
// The centre line fills in as you scroll (its glowing tip stays ~60% down the
// screen) and each dot lights up the moment the line reaches it. Scrolling back
// up rewinds both. (Card tilt is handled by the shared 3D tilt further down.)
const timelineFill = document.querySelector(".timeline-glow");
if (timelineFill) {
  if (reduceMotion) {
    timelineFill.style.height = "100%";
  } else {
    gsap.fromTo(timelineFill, { height: "0%" }, {
      height: "100%",
      ease: "none",
      scrollTrigger: { trigger: ".experience-timeline", start: "top 60%", end: "bottom 60%", scrub: 0.4 },
    });
  }
}

document.querySelectorAll(".exp-dot").forEach((dot) => {
  if (reduceMotion) { dot.classList.add("active"); return; }
  ScrollTrigger.create({
    trigger: dot,
    start: "top 60%",
    onEnter: () => dot.classList.add("active"),
    onLeaveBack: () => dot.classList.remove("active"),
  });
});

// ===================== TYPEWRITER ANIMATION =====================

const roles = [
  "Data Analyst",
  "Business Analyst",
  "Power BI Developer",
  "SQL & Data Modeling Specialist"
];

let roleIndex = 0;
let charIndex = 0;
let deleting = false;
const speed = 90;
const eraseSpeed = 60;
const delayBetween = 900;

function typeWriter() {
  const element = document.getElementById("typewriter");
  const current = roles[roleIndex];

  if (!deleting) {
    element.textContent = current.substring(0, charIndex++);
    if (charIndex > current.length) {
      deleting = true;
      setTimeout(typeWriter, delayBetween);
      return;
    }
  } else {
    element.textContent = current.substring(0, charIndex--);
    if (charIndex < 0) {
      deleting = false;
      roleIndex = (roleIndex + 1) % roles.length;
    }
  }

  setTimeout(typeWriter, deleting ? eraseSpeed : speed);
}

if (reduceMotion) {
  const el = document.getElementById("typewriter");
  if (el) el.textContent = roles.join(" · ");
} else {
  typeWriter();
}

// ===================== NEURAL NETWORK BACKGROUND EFFECT =====================

const canvas = document.getElementById("antigravity-canvas");
if (canvas) {
  const ctx = canvas.getContext("2d");
  let width = 0, height = 0;
  let particles = [];

  // Configuration (fewer nodes on small screens: the line pass is O(n²))
  const particleCountFor = (w) => (w <= 480 ? 22 : w <= 768 ? 32 : w <= 1280 ? 48 : 60);
  const connectionDistance = 140; // Max distance to draw line
  const mouseDistance = 180; // Max distance for mouse connection
  const GATHER_R = 230; // how far the cursor pulls dots in

  // Resize handling. Phones fire "resize" when the address bar shows or hides
  // while scrolling (height-only change): keep the particles then, just clamp them.
  function resize() {
    const widthChanged = window.innerWidth !== width;
    width = window.innerWidth;
    height = window.innerHeight;
    // Draw at the screen's real pixel density (capped at 2x) so dots and lines are sharp
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (widthChanged || particles.length === 0) {
      initParticles();
    } else {
      particles.forEach(p => { p.y = Math.min(p.y, height); });
    }
    if (reduceMotion) drawFrame(false);
  }
  window.addEventListener("resize", resize);
  
  // Particle Class
  class Node {
    constructor() {
      this.x = Math.random() * width;
      this.y = Math.random() * height;
      this.vx = (Math.random() - 0.5) * 0.5; // Very slow drift
      this.vy = (Math.random() - 0.5) * 0.5;
      this.bvx = this.vx; // the drift it relaxes back to after the cursor passes
      this.bvy = this.vy;
      this.size = Math.random() * 2 + 1; // Small dots
      
      // Theme colors (Red/Maroon/White)
      const colors = ["#E21C34", "#500B28", "#e2e8f0"]; 
      this.color = colors[Math.floor(Math.random() * colors.length)];
    }

    update() {
      // Near the cursor, dots drift in to gather around it (but not onto it)
      if (mouse.x != null) {
        const dx = mouse.x - this.x;
        const dy = mouse.y - this.y;
        const d = Math.hypot(dx, dy);
        if (d < GATHER_R && d > 1) {
          const f = (d < 70 ? -0.05 : 0.022) * (1 - d / GATHER_R);
          this.vx += (dx / d) * f;
          this.vy += (dy / d) * f;
        }
      }
      // Ease back towards the slow drift, so nothing speeds off
      this.vx = this.vx * 0.96 + this.bvx * 0.04;
      this.vy = this.vy * 0.96 + this.bvy * 0.04;
      this.x += this.vx;
      this.y += this.vy;

      // Bounce off edges
      if (this.x < 0 || this.x > width) { this.vx *= -1; this.bvx *= -1; }
      if (this.y < 0 || this.y > height) { this.vy *= -1; this.bvy *= -1; }
    }

    draw(ctx) {
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
      ctx.fillStyle = this.color;
      ctx.fill();
    }
  }

  function initParticles() {
    particles = [];
    const particleCount = particleCountFor(width);
    for (let i = 0; i < particleCount; i++) {
      particles.push(new Node());
    }
  }

  // Mouse Interaction
  let mouse = { x: null, y: null };
  window.addEventListener("mousemove", (e) => {
    mouse.x = e.clientX;
    mouse.y = e.clientY;
  });
  window.addEventListener("mouseleave", () => {
    mouse.x = null;
    mouse.y = null;
  });

  // Network pulse: a red wave that travels outward through the lines from a
  // point (fired when a contact message is delivered).
  const PULSE_MS = 1700;
  const PULSE_BAND = 90; // thickness of the glowing wave front, px
  let pulse = null;
  window.addEventListener("network-pulse", (e) => {
    if (reduceMotion) return;
    pulse = { x: e.detail.x, y: e.detail.y, t0: performance.now(), maxR: Math.hypot(width, height) };
  });

  // How strongly a point at (x, y) is lit by the wave right now (0..1)
  function pulseAt(x, y) {
    if (!pulse) return 0;
    const t = (performance.now() - pulse.t0) / PULSE_MS;
    if (t >= 1) { pulse = null; return 0; }
    const r = pulse.maxR * (1 - Math.pow(1 - t, 2)); // fast at first, then easing out
    const band = Math.abs(Math.hypot(x - pulse.x, y - pulse.y) - r);
    return band < PULSE_BAND ? (1 - band / PULSE_BAND) * (1 - t) : 0;
  }

  // One frame. `move` is false for the single still frame drawn under reduced motion.
  function drawFrame(move) {
    ctx.clearRect(0, 0, width, height);

    // The pulse's wave front: a soft red ring spreading out from the form
    if (pulse) {
      const t = (performance.now() - pulse.t0) / PULSE_MS;
      if (t < 1) {
        const r = pulse.maxR * (1 - Math.pow(1 - t, 2));
        const g = ctx.createRadialGradient(pulse.x, pulse.y, Math.max(0, r - PULSE_BAND), pulse.x, pulse.y, r);
        g.addColorStop(0, "rgba(226, 28, 52, 0)");
        g.addColorStop(0.85, `rgba(226, 28, 52, ${0.16 * (1 - t)})`);
        g.addColorStop(1, `rgba(255, 120, 135, ${0.45 * (1 - t)})`);
        ctx.beginPath();
        ctx.arc(pulse.x, pulse.y, r, 0, Math.PI * 2);
        ctx.fillStyle = g;
        ctx.fill();
      }
    }

    // Update and draw all particles
    for (let i = 0; i < particles.length; i++) {
      if (move) particles[i].update();
      particles[i].draw(ctx);
      const glow = pulse ? pulseAt(particles[i].x, particles[i].y) : 0;
      if (glow) {
        ctx.beginPath();
        ctx.arc(particles[i].x, particles[i].y, particles[i].size + 5 * glow, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 70, 90, ${0.7 * glow})`;
        ctx.fill();
      }
      
      // Connect to other particles
      for (let j = i; j < particles.length; j++) {
        const dx = particles[i].x - particles[j].x;
        const dy = particles[i].y - particles[j].y;
        const distance = Math.hypot(dx, dy);

        // While a pulse passes, or near the cursor, lines reach further and glow red
        const mx = (particles[i].x + particles[j].x) / 2;
        const my = (particles[i].y + particles[j].y) / 2;
        const near = move && mouse.x != null ? Math.max(0, 1 - Math.hypot(mx - mouse.x, my - mouse.y) / GATHER_R) * 0.55 : 0;
        const lit = Math.max(pulse ? pulseAt(mx, my) : 0, near);
        const reach = connectionDistance * (1 + 0.6 * lit);

        if (distance < reach) {
          const fade = 1 - distance / reach;
          ctx.beginPath();
          ctx.strokeStyle = lit
            ? `rgba(255, ${Math.round(148 - 120 * lit)}, ${Math.round(163 - 120 * lit)}, ${Math.min(1, fade + lit)})`
            : `rgba(148, 163, 184, ${fade})`; // Text-muted color with fade
          ctx.lineWidth = 0.5 + 1.6 * lit;
          ctx.moveTo(particles[i].x, particles[i].y);
          ctx.lineTo(particles[j].x, particles[j].y);
          ctx.stroke();
        }
      }
      
      // Connect to mouse
      if (move && mouse.x != null) {
        const dx = particles[i].x - mouse.x;
        const dy = particles[i].y - mouse.y;
        const distance = Math.hypot(dx, dy);

        if (distance < mouseDistance) {
          ctx.beginPath();
          ctx.strokeStyle = `rgba(226, 28, 52, ${1 - distance / mouseDistance})`; // Accent red color for mouse interaction
          ctx.lineWidth = 0.8;
          ctx.moveTo(particles[i].x, particles[i].y);
          ctx.lineTo(mouse.x, mouse.y);
          ctx.stroke();
          
        }
      }
    }
  }

  const lightboxEl = document.getElementById("lightbox");
  function animate() {
    // Nothing to see behind the full-screen image viewer: skip the work
    if (!(lightboxEl && lightboxEl.classList.contains("active"))) drawFrame(true);
    requestAnimationFrame(animate);
  }

  // Start (resize() also draws the still frame under reduced motion)
  resize();
  if (!reduceMotion) animate();
}

// ===================== PERFECT WATER RIPPLE EFFECT =====================

// Like a drop hitting still water: a small splash at the point of contact, then
// three waves spreading out one after another. Each wave is smaller and fainter
// than the one before, and slows down as it spreads. Rings are drawn at full
// size and scaled *down* at the start, so they stay crisp.
const RIPPLE_WAVES = [
  { size: 260, dur: 1500, delay: 0,   peak: 1 },
  { size: 190, dur: 1400, delay: 150, peak: 0.7 },
  { size: 120, dur: 1300, delay: 300, peak: 0.45 },
];

// Only on empty space: buttons, links, cards and fields have their own feedback
const NO_RIPPLE = "a, button, input, textarea, select, label, img, .project-card, .service-card, .exp-card, .certificates-marquee, .skill-header, .skill-card, .highlight-card, .contact-card, .ai-chat-widget, .ai-chat-window, .lightbox, .resume-preview-overlay, .mobile-nav, .navbar";
if (!reduceMotion) window.addEventListener("click", (e) => {
  if (e.target.closest && e.target.closest(NO_RIPPLE)) return;
  const ripple = document.createElement("div");
  ripple.className = "ripple";
  ripple.style.left = `${e.clientX}px`;
  ripple.style.top = `${e.clientY}px`;

  const drop = document.createElement("span");
  drop.className = "ripple-drop";
  ripple.appendChild(drop);

  const jitter = 0.9 + Math.random() * 0.2; // no two splashes exactly alike
  let longest = 0;
  RIPPLE_WAVES.forEach((w) => {
    const ring = document.createElement("span");
    ring.className = "ripple-ring";
    ring.style.setProperty("--size", `${Math.round(w.size * jitter)}px`);
    ring.style.setProperty("--peak", w.peak);
    ring.style.animationDuration = `${w.dur}ms`;
    ring.style.animationDelay = `${w.delay}ms`;
    ripple.appendChild(ring);
    longest = Math.max(longest, w.dur + w.delay);
  });

  document.body.appendChild(ripple);
  setTimeout(() => ripple.remove(), longest + 50);
});

// ===================== PROJECT LIGHTBOX =====================

const lightbox = document.getElementById("lightbox");
const lightboxImg = document.getElementById("lightbox-img");
const lightboxClose = document.querySelector(".lightbox-close");
const projectImages = document.querySelectorAll(".project-image img");

if (lightbox && lightboxImg) {
  // The full-size image grows out of the screenshot you clicked (a "FLIP"
  // animation: measure both boxes, then tween between them) and shrinks
  // back into it on close.
  lightbox.classList.add("flip");
  let source = null;
  let closing = false;

  const offsetFrom = (rect) => {
    const to = lightboxImg.getBoundingClientRect();
    return {
      x: rect.left + rect.width / 2 - (to.left + to.width / 2),
      y: rect.top + rect.height / 2 - (to.top + to.height / 2),
      scale: rect.width / to.width,
    };
  };

  const openLightbox = (img) => {
    source = img;
    closing = false;
    gsap.killTweensOf(lightboxImg);
    gsap.set(lightboxImg, { clearProps: "transform" });
    lightboxImg.src = img.currentSrc || img.src;
    lightboxImg.alt = img.alt;
    lightbox.classList.remove("closing");
    lightbox.classList.add("active");
    document.body.style.overflow = "hidden";
    if (reduceMotion) return;
    const grow = () => {
      if (closing || source !== img || !lightbox.classList.contains("active")) return;
      img.style.visibility = "hidden";
      gsap.fromTo(lightboxImg, offsetFrom(img.getBoundingClientRect()), { x: 0, y: 0, scale: 1, duration: 0.65, ease: "expo.out" });
    };
    if (lightboxImg.complete && lightboxImg.naturalWidth) grow();
    else lightboxImg.addEventListener("load", grow, { once: true });
  };

  projectImages.forEach((img) => {
    img.style.cursor = "zoom-in";
    img.addEventListener("click", (e) => {
      e.stopPropagation(); // no ripple
      openLightbox(img);
    });
  });

  const finishClose = () => {
    lightbox.classList.remove("active", "closing");
    document.body.style.overflow = "";
    if (source) source.style.visibility = "";
    gsap.set(lightboxImg, { clearProps: "transform" });
    closing = false;
  };

  const closeLightbox = () => {
    if (closing || !lightbox.classList.contains("active")) return;
    closing = true;
    const target = source && source.getBoundingClientRect();
    const visible = target && target.bottom > 0 && target.top < window.innerHeight;
    // Still loading (nothing to morph yet): just fade out
    const loaded = lightboxImg.naturalWidth > 0 && lightboxImg.getBoundingClientRect().width > 0;
    if (reduceMotion || !visible || !loaded) {
      gsap.killTweensOf(lightboxImg);
      lightbox.classList.add("closing");
      lightbox.classList.remove("active");
      if (source) source.style.visibility = "";
      setTimeout(finishClose, 300);
      return;
    }
    lightbox.classList.add("closing");
    gsap.to(lightboxImg, { ...offsetFrom(target), duration: 0.5, ease: "expo.inOut", onComplete: finishClose });
  };

  if (lightboxClose) lightboxClose.addEventListener("click", closeLightbox);
  lightbox.addEventListener("click", (e) => {
    if (e.target === lightbox) closeLightbox();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && lightbox.classList.contains("active")) closeLightbox();
  });
}


// ===================== 3D TILT PROJECT CARDS =====================

const projectCards = reduceMotion ? [] : document.querySelectorAll(".project-card, .exp-card");

projectCards.forEach((card) => {
  // Add Glare Element dynamically
  const glare = document.createElement("div");
  glare.classList.add("card-glare");
  card.appendChild(glare);

  // The card's flat (untilted) box, measured once when the pointer arrives.
  // Measuring the card while it is tilted gives a different box every frame,
  // which made the angle wobble; and a tilted card can slide out from under
  // the pointer, firing mouseleave -> flat -> mouseenter -> tilt (flicker).
  let rect = null;

  const inside = (e) =>
    rect && e.clientX >= rect.left && e.clientX <= rect.right &&
    e.clientY >= rect.top && e.clientY <= rect.bottom;

  const tilt = (e) => {
    if (!rect) rect = card.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;

    // Wide cards get a gentler tilt so their far edge doesn't swing too far
    const maxDeg = Math.max(3, Math.min(8, 8 * 700 / rect.width));
    const rotateY = ((x - centerX) / centerX) * maxDeg; // mouse right -> right side goes back
    const rotateX = ((centerY - y) / centerY) * maxDeg; // mouse top -> top goes back

    const glareX = (x / rect.width) * 100;
    const glareY = (y / rect.height) * 100;

    // Browsers stop hit-testing the half of a card that tilts *behind* the page,
    // so the screenshot stopped responding to hover and clicks. Lift the whole
    // card toward the viewer by more than its edges can swing back, and shrink
    // it by the same amount so it still shows at a steady 1.02x.
    const rad = (maxDeg * Math.PI) / 180;
    const lift = Math.ceil(centerX * Math.sin(rad) + centerY * Math.sin(rad)) + 2;
    const scale = (1.02 * (1000 - lift)) / 1000;
    card.style.transform = `perspective(1000px) translateZ(${lift}px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale(${scale})`;
    glare.style.background = `radial-gradient(circle at ${glareX}% ${glareY}%, rgba(255, 255, 255, 0.3), transparent 80%)`;
    glare.style.opacity = "1";
  };

  const reset = () => {
    rect = null;
    card.style.transform = "perspective(1000px) rotateX(0) rotateY(0) scale(1)";
    glare.style.opacity = "0";
    document.removeEventListener("mousemove", watch);
    window.removeEventListener("scroll", reset);
  };

  // After a "false" mouseleave, keep following the pointer until it really
  // exits the card's flat box.
  function watch(e) {
    if (inside(e)) tilt(e);
    else reset();
  }

  card.addEventListener("mouseenter", () => {
    document.removeEventListener("mousemove", watch); // back on the card itself
    if (rect) return; // returning from a false mouseleave: keep the flat box
    rect = card.getBoundingClientRect();
    window.addEventListener("scroll", reset, { passive: true, once: true });
  });

  card.addEventListener("mousemove", tilt);

  card.addEventListener("mouseleave", (e) => {
    if (inside(e)) {
      document.addEventListener("mousemove", watch);
    } else {
      reset();
    }
  });
});

// ===================== PROJECT IMAGE PARALLAX =====================
// Each screenshot drifts a little inside its frame while the card scrolls by.
// Uses the CSS `translate` property (via --py) so it doesn't clash with the
// hover zoom and 3D tilt, which use `transform`.
if (!reduceMotion) {
  document.querySelectorAll(".project-image img").forEach((img) => {
    gsap.fromTo(img, { "--py": "-14px" }, {
      "--py": "14px",
      ease: "none",
      scrollTrigger: { trigger: img.closest(".project-card"), start: "top bottom", end: "bottom top", scrub: true },
    });
  });
}

// ===================== PROJECT HOVER: SCAN LINE + STATS =====================
// Hovering a project sweeps a red scan line over the screenshot and counts up
// its headline numbers (CSS handles the sweep and slide-in).
function countUp(el) {
  const target = parseFloat(el.dataset.count);
  const decimals = parseInt(el.dataset.decimals || "0", 10);
  const prefix = el.dataset.prefix || "";
  const suffix = el.dataset.suffix || "";
  const show = (v) => { el.textContent = prefix + (decimals ? v.toFixed(decimals) : Math.round(v).toLocaleString("en-US")) + suffix; };
  if (reduceMotion) return show(target);
  const n = { v: 0 };
  gsap.to(n, { v: target, duration: 0.9, ease: "power2.out", onUpdate: () => show(n.v), overwrite: true });
}
document.querySelectorAll(".project-card").forEach((card) => {
  card.addEventListener("mouseenter", () => card.querySelectorAll(".project-stats b[data-count]").forEach(countUp));
});

// ===================== ACTIVE SCROLL SPY =====================

const sections = document.querySelectorAll("section");
const navItems = document.querySelectorAll(".nav-links a, .mobile-nav a");

const observerOptions = {
  root: null,
  rootMargin: "-20% 0px -60% 0px", // Trigger when section is near top
  threshold: 0
};

// A soft red pill glides to the active menu item
const navPill = document.querySelector(".nav-links .nav-pill");
function moveNavPill() {
  if (!navPill) return;
  const link = document.querySelector(".nav-links a.active");
  if (!link) { navPill.style.opacity = "0"; return; }
  navPill.style.opacity = "1";
  navPill.style.width = `${link.offsetWidth + 22}px`;
  navPill.style.transform = `translateX(${link.offsetLeft - 11}px)`;
}

function setActiveNav(id) {
  navItems.forEach((link) => link.classList.toggle("active", !!id && link.getAttribute("href") === `#${id}`));
  moveNavPill();
}

const observer = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) setActiveNav(entry.target.getAttribute("id"));
  });
}, observerOptions);

// Back at the top (hero) nothing is highlighted
const firstSection = document.getElementById("about");
window.addEventListener("scroll", () => {
  if (firstSection && window.scrollY < firstSection.offsetTop - window.innerHeight * 0.5) setActiveNav(null);
}, { passive: true });
window.addEventListener("resize", moveNavPill);
if (document.fonts && document.fonts.ready) document.fonts.ready.then(moveNavPill);

sections.forEach((section) => {
  observer.observe(section);
});

// ===================== BACKGROUND COLOUR JOURNEY =====================
// The two big background glows shift colour gently from section to section.
const GLOW_BY_SECTION = {
  top: ["#E21C34", "#500B28"],
  about: ["#b3122b", "#3b0a24"],
  dashboard: ["#8a1230", "#1e293b"],
  education: ["#8a1230", "#1e2a4a"],
  services: ["#a3162e", "#2a0f3a"],
  projects: ["#7a1430", "#12306a"],
  skills: ["#b3122b", "#1e293b"],
  experience: ["#8a1230", "#3b0a24"],
  certificates: ["#a3162e", "#1e2a4a"],
  contact: ["#E21C34", "#500B28"],
};
if (!reduceMotion) {
  Object.entries(GLOW_BY_SECTION).forEach(([id, [a, b]]) => {
    const el = document.getElementById(id);
    if (!el) return;
    const shift = () => gsap.to(document.documentElement, { "--glow-1": a, "--glow-2": b, duration: 1.4, ease: "sine.inOut", overwrite: "auto" });
    ScrollTrigger.create({ trigger: el, start: "top 55%", end: "bottom 55%", onEnter: shift, onEnterBack: shift });
  });
}

// ===================== MAGNETIC BUTTONS =====================

const magneticButtons = reduceMotion ? [] : document.querySelectorAll(".btn, .social-btn, .nav-cta, .hero-download-btn");

magneticButtons.forEach((btn) => {
  btn.addEventListener("mousemove", (e) => {
    const rect = btn.getBoundingClientRect();
    const x = e.clientX - rect.left - rect.width / 2;
    const y = e.clientY - rect.top - rect.height / 2;

    gsap.to(btn, {
      x: x * 0.2,
      y: y * 0.2,
      duration: 0.3,
      ease: "power2.out"
    });
  });

  btn.addEventListener("mouseleave", () => {
    gsap.to(btn, {
      x: 0,
      y: 0,
      duration: 0.5,
      ease: "elastic.out(1, 0.3)"
    });
  });
});

// ===================== SKILL PROGRESS BARS =====================

const progressBars = document.querySelectorAll(".progress-bar span");

progressBars.forEach((bar) => {
  const targetWidth = bar.getAttribute("data-width") || bar.style.width || "90%";
  
  // Set width immediately for safety
  bar.style.width = targetWidth;
  if (reduceMotion) return;

  ScrollTrigger.create({
    trigger: bar,
    start: "top 95%",
    once: true,
    onEnter: () => {
      gsap.fromTo(bar,
        { width: "0%" },
        { width: targetWidth, duration: 1.2, ease: "power2.out" }
      );
    }
  });
});

// ===================== SERVICES ANIMATION =====================

// Service Card Hover Effect (GSAP to handle transform conflict)
document.querySelectorAll(".service-card").forEach(card => {
  card.addEventListener("mouseenter", () => {
    gsap.to(card, {
      y: -15, 
      scale: 1.02, 
      duration: 0.3, 
      ease: "power2.out",
      overwrite: "auto"
    });
  });
  
  card.addEventListener("mouseleave", () => {
    gsap.to(card, {
      y: 0, 
      scale: 1, 
      duration: 0.5, 
  });
});
});

// ===================== CONTACT FORM =====================
// Posts to the site's own /api/contact function, which emails the message
// through Resend (see api/contact.js). The form itself is a calm card; the
// terminal only appears on Send, when the footer turns into a typing log.

const CONTACT_EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const MESSAGE_MAX = 5000;

function sendContactMessage(form) {
  const reason = form.querySelector('input[name="type"]:checked');
  return fetch("/api/contact", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: form.from_name.value,
      email: form.from_email.value,
      message: form.message.value,
      type: reason ? reason.value : "",
      website: form.website ? form.website.value : "", // spam trap, empty for people
    }),
  }).then(
    async (res) => {
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || `Server error (${res.status}).`);
      return data;
    },
    () => { throw new Error("Couldn't reach the mail server. Check your connection."); }
  );
}

const contactForm = document.getElementById("contact-form");
const submitBtn = contactForm && contactForm.querySelector(".cf-send");
const cfFooter = contactForm && contactForm.querySelector(".cf-footer");
const cfTerminal = contactForm && contactForm.querySelector(".cf-terminal");
const cfAgain = contactForm && contactForm.querySelector(".cf-again");
const sqlLog = document.getElementById("sql-log");

// Types a line into the terminal log, one character at a time
function typeLogLine(text, type = "") {
  return new Promise((resolve) => {
    if (!sqlLog) return resolve();
    const line = document.createElement("div");
    line.className = `sql-log-line ${type}`;
    sqlLog.appendChild(line);
    if (reduceMotion) { line.textContent = text; return resolve(); }
    let i = 0;
    const timer = setInterval(() => {
      line.textContent = text.slice(0, ++i);
      if (i >= text.length) { clearInterval(timer); resolve(); }
    }, 16);
  });
}
const pause = (ms) => new Promise((r) => setTimeout(r, ms));

if (contactForm && submitBtn) {
  const fields = {
    from_name: { check: (v) => (v ? "" : "Please enter your name.") },
    from_email: {
      check: (v) => (!v ? "Please enter your email so I can reply." : CONTACT_EMAIL_RE.test(v) ? "" : "That doesn't look like an email address."),
    },
    message: {
      check: (v) => (!v ? "Please write a message." : v.length < 10 ? "A little more detail, please (10+ characters)." : ""),
    },
  };

  // Shows the problem under a field (nothing when it's fine); returns true when valid
  function validateField(name) {
    const input = contactForm[name];
    const msg = document.getElementById(input.getAttribute("aria-describedby").split(" ")[0]);
    const problem = fields[name].check(input.value.trim());
    input.setAttribute("aria-invalid", problem ? "true" : "false");
    if (msg) {
      msg.className = `field-msg ${problem ? "err" : ""}`;
      msg.textContent = problem;
    }
    return !problem;
  }

  // Footer <-> terminal swap
  const showTerminal = () => {
    cfTerminal.hidden = false;
    cfAgain.hidden = true;
    if (!reduceMotion) gsap.fromTo(cfTerminal, { height: 0, opacity: 0 }, { height: "auto", opacity: 1, duration: 0.4, ease: "power2.out" });
  };
  const showFooter = () => {
    cfFooter.hidden = false;
    if (!reduceMotion) gsap.fromTo(cfFooter, { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.3, ease: "power2.out" });
  };
  cfAgain.addEventListener("click", () => {
    cfTerminal.hidden = true;
    if (sqlLog) sqlLog.innerHTML = "";
    showFooter();
    contactForm.from_name.focus();
  });

  Object.keys(fields).forEach((name) => {
    const input = contactForm[name];
    // Check when leaving a field (once something was typed), re-check while fixing it
    input.addEventListener("blur", () => { if (input.value.trim() || input.dataset.touched) validateField(name); });
    input.addEventListener("input", () => {
      input.dataset.touched = "1";
      if (input.getAttribute("aria-invalid") === "true") validateField(name);
    });
  });

  // Character counter
  const counter = document.getElementById("cf-count");
  const updateCount = () => {
    const n = contactForm.message.value.length;
    counter.textContent = `${n} / ${MESSAGE_MAX}`;
    counter.classList.toggle("near-limit", n > MESSAGE_MAX * 0.9);
  };
  contactForm.message.addEventListener("input", updateCount);

  // Ctrl+Enter (Cmd+Enter on Mac) sends from anywhere in the form
  const isMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
  const modKey = document.getElementById("cf-mod");
  if (isMac && modKey) modKey.textContent = "⌘";
  contactForm.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      contactForm.requestSubmit();
    }
  });

  // Reason flags: clicking the selected one again clears it (it's optional)
  contactForm.querySelectorAll('.flag-chip input').forEach((radio) => {
    radio.addEventListener("click", () => {
      if (radio.dataset.wasChecked === "1") { radio.checked = false; radio.dataset.wasChecked = ""; }
      else {
        contactForm.querySelectorAll('.flag-chip input').forEach((r) => { r.dataset.wasChecked = ""; });
        radio.dataset.wasChecked = "1";
      }
    });
  });

  let sending = false;
  contactForm.addEventListener("submit", function (e) {
    e.preventDefault();
    if (sending) return;

    // Check every field first; point at the first problem
    const results = Object.keys(fields).map((name) => validateField(name));
    if (results.includes(false)) {
      const firstBad = Object.keys(fields)[results.indexOf(false)];
      contactForm[firstBad].focus();
      return;
    }
    sending = true;

    // The send button gives way to the terminal log
    submitBtn.disabled = true;
    cfFooter.hidden = true;
    if (sqlLog) sqlLog.innerHTML = "";
    showTerminal();

    const chars = this.message.value.length;
    const progress = (async () => {
      await typeLogLine("→ resolving mail server ............ ok");
      await pause(120);
      await typeLogLine(`→ packing payload (${chars} chars) ...... ok`);
      await pause(120);
      await typeLogLine("→ transmitting ......................");
    })();

    const request = sendContactMessage(this);
    request.catch(() => {}); // handled below, after the progress lines

    Promise.all([request, progress])
      .then(async () => {
        // The message "travels" out through the background network
        const from = cfTerminal.getBoundingClientRect();
        window.dispatchEvent(new CustomEvent("network-pulse", { detail: { x: from.left + from.width / 2, y: from.top + from.height / 2 } }));
        await typeLogLine("✓ 200 OK, message delivered. Devansh will get back to you soon.", "ok");
        contactForm.reset();
        updateCount();
        contactForm.querySelectorAll(".field-msg").forEach((m) => { m.textContent = ""; m.className = "field-msg"; });
        Object.keys(fields).forEach((name) => { contactForm[name].removeAttribute("aria-invalid"); delete contactForm[name].dataset.touched; });
        contactForm.querySelectorAll(".flag-chip input").forEach((r) => { r.dataset.wasChecked = ""; });
        cfAgain.hidden = false;
      })
      .catch(async (error) => {
        console.error("Contact form:", error);
        await progress;
        await typeLogLine(`✗ ${error.message} You can also email devanshrahatal@gmail.com.`, "err");
        showFooter(); // their text is still in the form: they can just try again
      })
      .finally(() => {
        submitBtn.disabled = false;
        sending = false;
      });
  });
}

// Copy-to-clipboard buttons (the email in the contact panel)
document.querySelectorAll(".copy-btn[data-copy]").forEach((btn) => {
  btn.addEventListener("click", async () => {
    const text = btn.dataset.copy;
    let ok = false;
    try { await navigator.clipboard.writeText(text); ok = true; }
    catch (e) {
      // Fallback for browsers without clipboard access
      const ta = document.createElement("textarea");
      ta.value = text; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select();
      try { ok = document.execCommand("copy"); } catch (err) { ok = false; }
      ta.remove();
    }
    btn.textContent = ok ? "copied ✓" : "press Ctrl+C";
    btn.classList.toggle("copied", ok);
    clearTimeout(btn._resetTimer);
    btn._resetTimer = setTimeout(() => { btn.textContent = "copy"; btn.classList.remove("copied"); }, 2000);
  });
});

// Devansh's local time (India), refreshed every 30 seconds
const localTimeEl = document.getElementById("contact-localtime");
if (localTimeEl) {
  const fmt = new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", hour: "numeric", minute: "2-digit", hour12: true });
  const tick = () => { localTimeEl.textContent = `${fmt.format(new Date()).toUpperCase()} IST`; };
  tick();
  setInterval(tick, 30000);
}

// ===================== GLITCH TEXT REVEAL =====================
const glitchHeadings = reduceMotion ? [] : document.querySelectorAll("[data-glitch]");

glitchHeadings.forEach(heading => {
  const originalText = heading.dataset.glitch;
  // Capture the original HTML (with spans/colors) to restore later
  const originalHTML = heading.innerHTML;
  
  const chars = "!<>-_\\/[]{}—=+*^?#________";
  
  ScrollTrigger.create({
    trigger: heading,
    start: "top 85%",
    once: true, // scramble the first time only, not on every scroll past
    onEnter: () => {
      let iterations = 0;
      const interval = setInterval(() => {
        heading.innerText = originalText // Use innerText to avoid breaking during scramble
          .split("")
          .map((letter, index) => {
            if (index < iterations) {
              return originalText[index];
            }
            return chars[Math.floor(Math.random() * chars.length)];
          })
          .join("");
        
        if (iterations >= originalText.length) { 
          clearInterval(interval);
          // Restore the full original HTML with spans/colors
          heading.innerHTML = originalHTML;
        }
        
        iterations += 1 / 3; // speed
      }, 30);
      
      // Safety cleanup
      setTimeout(() => {
        clearInterval(interval);
        if (heading.innerHTML !== originalHTML) {
          heading.innerHTML = originalHTML;
        }
      }, 1500); // Slightly longer safety buffer
    }
  });
});

// ===================== ADVANCED SCROLL ANIMATIONS =====================

// 3. About Me Text Scrubbing
const scrubTexts = document.querySelectorAll(".scrub-text");
scrubTexts.forEach(text => {
  gsap.to(text, {
    backgroundPositionX: "0%",
    ease: "none",
    scrollTrigger: {
      trigger: text,
      start: "top 85%",
      end: "bottom 50%",
      scrub: 1 // smooth scrubbing
    }
  });
});

// ===================== SKILL ANALYTICS RADAR CHART =====================
const radarCenter = 150;
const radarAxesDirs = [
  { dx: 0, dy: -115 },     // Python
  { dx: 99.6, dy: -57.5 }, // SQL
  { dx: 99.6, dy: 57.5 },  // Visualization
  { dx: 0, dy: 115 },      // Statistics
  { dx: -99.6, dy: 57.5 }, // ML
  { dx: -99.6, dy: -57.5 } // Excel
];
const radarTargetSkills = [0.94, 0.92, 0.90, 0.88, 0.85, 0.90]; // Python, SQL, Vis, Stats, ML, Excel

const radarProgress = { val: 1 };

function drawRadar(progressVal) {
  const points = radarAxesDirs.map((dir, i) => {
    const scale = radarTargetSkills[i] * progressVal;
    const x = radarCenter + dir.dx * scale;
    const y = radarCenter + dir.dy * scale;
    return `${x},${y}`;
  }).join(" ");
  
  const polygon = document.getElementById("radar-data");
  if (polygon) {
    polygon.setAttribute("points", points);
  }
  
  const clipPolygon = document.getElementById("radar-clip-polygon");
  if (clipPolygon) {
    clipPolygon.setAttribute("points", points);
  }
  
  const dotsContainer = document.getElementById("radar-dots");
  if (dotsContainer) {
    dotsContainer.innerHTML = "";
    radarAxesDirs.forEach((dir, i) => {
      const scale = radarTargetSkills[i] * progressVal;
      const x = radarCenter + dir.dx * scale;
      const y = radarCenter + dir.dy * scale;
      
      const circle = document.createElementNS("http://www.w3.org/2000/svg", "circle");
      circle.setAttribute("cx", x);
      circle.setAttribute("cy", y);
      circle.setAttribute("r", 4);
      dotsContainer.appendChild(circle);
    });
  }
}

// Initial draw (Full scale)
drawRadar(1);

// Radar draws itself on first view: grid rings and axes trace in, the skill
// shape grows from the centre, then the points pop in one by one.
if (document.getElementById("radar-chart")) {
  const radarSvg = document.getElementById("radar-chart");
  const gridParts = radarSvg.querySelectorAll(".radar-grid, .radar-axis");
  if (!reduceMotion) {
    gridParts.forEach((el) => el.setAttribute("pathLength", "1"));
    gsap.set(gridParts, { strokeDasharray: 1, strokeDashoffset: 1 });
    gsap.set("#radar-data, .radar-inner-glow", { opacity: 0 });
    gsap.set(".radar-label", { opacity: 0, y: 6 });
    drawRadar(0.05);
  }
  ScrollTrigger.create({
    trigger: "#radar-chart",
    start: "top 85%",
    once: true,
    onEnter: () => {
      if (reduceMotion) return;
      const tlRadar = gsap.timeline();
      tlRadar
        .to(gridParts, { strokeDashoffset: 0, duration: 0.9, stagger: 0.06, ease: "power2.inOut" })
        .to("#radar-data, .radar-inner-glow", { opacity: 1, duration: 0.3 }, "-=0.3")
        .to(radarProgress, {
          val: 1,
          duration: 1.2,
          ease: "power3.out",
          onStart: () => { radarProgress.val = 0.05; },
          onUpdate: () => drawRadar(radarProgress.val),
          onComplete: () => {
            gsap.from("#radar-dots circle", { attr: { r: 0 }, duration: 0.45, stagger: 0.08, ease: "back.out(3)" });
          },
        }, "<")
        .to(".radar-label", { opacity: 1, y: 0, duration: 0.4, stagger: 0.07, ease: "power2.out" }, "-=0.8");
    }
  });

  // Label Hover Interactivity
  const radarLabels = document.querySelectorAll(".radar-label");
  radarLabels.forEach((label, index) => {
    const highlightDot = () => {
      const circles = document.querySelectorAll("#radar-dots circle");
      if (circles[index]) {
        gsap.to(circles[index], {
          r: 7,
          fill: "#ffffff",
          stroke: "var(--accent)",
          duration: 0.25,
          ease: "power1.out"
        });
      }
      label.style.color = "var(--accent)";
      label.style.textShadow = "0 0 10px rgba(226, 28, 52, 0.4)";
    };

    const unhighlightDot = () => {
      const circles = document.querySelectorAll("#radar-dots circle");
      if (circles[index]) {
        gsap.to(circles[index], {
          r: 4,
          fill: "#ffffff",
          stroke: "var(--accent)",
          duration: 0.25,
          ease: "power1.out"
        });
      }
      label.style.color = "";
      label.style.textShadow = "";
    };

    label.addEventListener("mouseenter", highlightDot);
    label.addEventListener("mouseleave", unhighlightDot);
  });
}

// Ensure calculation is correct after all DOM loaded
setTimeout(() => { ScrollTrigger.refresh(); }, 500);


// ===================== ANIMATED STAT COUNTERS =====================

document.querySelectorAll(".stat-value[data-target]").forEach(statEl => {
  const target = parseFloat(statEl.getAttribute("data-target"));
  const decimals = parseInt(statEl.getAttribute("data-decimals") || "0", 10);
  const suffix = statEl.getAttribute("data-suffix") || "";
  const format = (v) => v.toFixed(decimals) + suffix; // 9.15 counts 0.00 -> 9.15

  // Set initial text to full value by default
  statEl.textContent = format(target);
  if (reduceMotion) return; // just show the final number
  
  ScrollTrigger.create({
    trigger: statEl,
    start: "top 95%",
    once: true,
    onEnter: () => {
      const counter = { val: 0 };
      gsap.fromTo(counter, 
        { val: 0 },
        {
          val: target,
          duration: 1.8,
          ease: "power2.out",
          onUpdate: () => {
            statEl.textContent = format(counter.val);
          }
        }
      );
    }
  });
});

// ================= CERTIFICATE MARQUEE: DRAG (mouse + touch) =================
// Hovering pauses the strip (CSS). Dragging moves it by hand; on release it
// carries on scrolling from where it was left instead of jumping back.
const certMarquee = document.getElementById("certificates-marquee");
const certTrack = document.getElementById("certificates-track");

if (certMarquee && certTrack && !reduceMotion) {
  const DURATION_S = 40; // must match the .certificates-track animation
  let dragging = false;
  let moved = false;
  let startX = 0;
  let startOffset = 0;
  let offset = 0;

  const loopWidth = () => certTrack.scrollWidth / 2; // the track holds two copies
  const wrap = (x) => { const w = loopWidth(); return -((((-x) % w) + w) % w); }; // keep in (-w, 0]

  const onMove = (e) => {
    if (!dragging) return;
    const dx = e.clientX - startX;
    if (Math.abs(dx) > 5) moved = true;
    offset = wrap(startOffset + dx);
    certTrack.style.transform = `translateX(${offset}px)`;
  };

  const onUp = () => {
    if (!dragging) return;
    dragging = false;
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("pointerup", onUp);
    window.removeEventListener("pointercancel", onUp);
    // Restart the CSS animation at the matching point of its loop
    const progress = -offset / loopWidth();
    certTrack.style.transform = "";
    certTrack.style.animation = "";
    certTrack.style.animationDelay = `${-progress * DURATION_S}s`;
    certMarquee.classList.remove("dragging");
  };

  certMarquee.addEventListener("pointerdown", (e) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    dragging = true;
    moved = false;
    startX = e.clientX;
    startOffset = offset = new DOMMatrix(getComputedStyle(certTrack).transform).m41;
    certTrack.style.animation = "none";
    certTrack.style.transform = `translateX(${offset}px)`;
    certMarquee.classList.add("dragging");
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
  });

  // A drag shouldn't also open the certificate it started on
  certMarquee.addEventListener("click", (e) => {
    if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; }
  }, true);
  certMarquee.addEventListener("dragstart", (e) => e.preventDefault());
}

// ===================== RADAR HOVER / TOUCH DETAIL POPUPS =====================

const radarPopup = document.getElementById("radar-popup");
const radarPopupTitle = radarPopup ? radarPopup.querySelector(".radar-popup-title") : null;
const radarPopupSkills = radarPopup ? radarPopup.querySelector(".radar-popup-skills") : null;
const chartContainer = document.querySelector(".radar-chart-container");

if (radarPopup && chartContainer) {
  const radarLabelsAll = document.querySelectorAll(".radar-label");
  
  const showPopupForLabel = (label) => {
    const skillName = label.textContent;
    const subskillsData = label.getAttribute("data-subskills");
    if (!subskillsData) return;
    
    // Parse sub-skills
    const subskills = subskillsData.split(",").map(item => {
      const [name, value] = item.split(":");
      return { name: name.trim(), value: parseInt(value, 10) };
    });
    
    // Build popup content
    radarPopupTitle.textContent = skillName;
    radarPopupSkills.innerHTML = subskills.map(skill => `
      <div class="radar-sub-skill">
        <div class="radar-sub-skill-header">
          <span>${skill.name}</span>
          <span>${skill.value}%</span>
        </div>
        <div class="radar-sub-skill-bar">
          <div class="radar-sub-skill-fill" style="width: 0%;" data-width="${skill.value}%"></div>
        </div>
      </div>
    `).join("");
    
    // Position popup relative to chart container
    const containerRect = chartContainer.getBoundingClientRect();
    const labelRect = label.getBoundingClientRect();
    
    let popupLeft = labelRect.left - containerRect.left + labelRect.width / 2;
    let popupTop = labelRect.top - containerRect.top + labelRect.height + 8;
    
    // Keep popup within container bounds
    const popupWidth = 240;
    if (popupLeft + popupWidth > containerRect.width) {
      popupLeft = containerRect.width - popupWidth - 10;
    }
    if (popupLeft < 10) popupLeft = 10;
    
    // If near bottom, show above
    if (popupTop + 200 > containerRect.height) {
      popupTop = labelRect.top - containerRect.top - 200;
    }
    
    radarPopup.style.left = popupLeft + "px";
    radarPopup.style.top = popupTop + "px";
    radarPopup.classList.add("active");
    
    // Animate bars after a tiny delay
    requestAnimationFrame(() => {
      radarPopup.querySelectorAll(".radar-sub-skill-fill").forEach(bar => {
        bar.style.width = bar.getAttribute("data-width");
      });
    });
  };

  const hidePopup = () => {
    radarPopup.classList.remove("active");
    radarPopup.querySelectorAll(".radar-sub-skill-fill").forEach(bar => {
      bar.style.width = "0%";
    });
  };

  radarLabelsAll.forEach(label => {
    // Mouse hover (desktop)
    label.addEventListener("mouseenter", () => showPopupForLabel(label));
    label.addEventListener("mouseleave", hidePopup);

    // Touch / Click toggle (mobile & desktop)
    label.addEventListener("click", (e) => {
      e.stopPropagation();
      if (radarPopup.classList.contains("active") && radarPopupTitle.textContent === label.textContent) {
        hidePopup();
      } else {
        showPopupForLabel(label);
      }
    });
  });

  // Close popup when tapping outside
  document.addEventListener("click", (e) => {
    if (!e.target.closest("#radar-popup") && !e.target.closest(".radar-label")) {
      hidePopup();
    }
  });
}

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
initAIChatbot();

/* ===================== DEVANSH AI ASSISTANT (DevBot) LOGIC ===================== */
function initAIChatbot() {
  const toggleBtn = document.getElementById("ai-chat-toggle");
  const windowEl = document.getElementById("ai-chat-window");
  const closeBtn = document.getElementById("ai-chat-close");
  const messagesEl = document.getElementById("ai-chat-messages");
  const formEl = document.getElementById("ai-chat-form");
  const inputEl = document.getElementById("ai-chat-input");
  const chipsContainer = document.getElementById("ai-chat-chips");
  if (!toggleBtn || !windowEl || !messagesEl || !formEl || !inputEl) return;

  // Electric sparks: every 0.9-2.6s a small burst shoots out from a random
  // point on the pill's border (the streak and flashes are pure CSS).
  if (!reduceMotion) {
    const spawnSparkBurst = () => {
      const w = toggleBtn.offsetWidth;
      const h = toggleBtn.offsetHeight;
      const r = h / 2;
      // Pick a point on the stadium-shaped outline and its outward direction
      let x, y, nx, ny;
      const straight = w - h;
      const pick = Math.random() * (2 * straight + 2 * Math.PI * r);
      if (pick < straight) { x = r + pick; y = 0; nx = 0; ny = -1; }
      else if (pick < 2 * straight) { x = r + (pick - straight); y = h; nx = 0; ny = 1; }
      else {
        const a = Math.random() * Math.PI - Math.PI / 2; // half circle
        const right = Math.random() < 0.5;
        nx = right ? Math.cos(a) : -Math.cos(a);
        ny = Math.sin(a);
        x = (right ? w - r : r) + nx * r;
        y = r + ny * r;
      }
      const base = Math.atan2(nx, -ny) * 180 / Math.PI; // rotation that points "up" along the normal
      for (let i = 0; i < 4; i++) {
        const s = document.createElement("span");
        s.className = "bot-spark";
        s.style.left = `${x - 1}px`;
        s.style.top = `${y - 12}px`;
        s.style.setProperty("--spark-rot", `${base + (Math.random() * 60 - 30)}deg`);
        s.style.animationDelay = `${i * 40}ms`;
        toggleBtn.appendChild(s);
        s.addEventListener("animationend", () => s.remove());
      }
    };
    const loopSparks = () => {
      if (!document.hidden) spawnSparkBurst();
      setTimeout(loopSparks, 900 + Math.random() * 1700);
    };
    setTimeout(loopSparks, 1500);
  }

  // Open/close: the window oozes out of the HeroBot pill and melts back into it
  windowEl.classList.add("goo-managed");
  let chatBusy = false;
  async function openChat() {
    if (chatBusy || !windowEl.classList.contains("hidden")) return;
    chatBusy = true;
    document.body.classList.add("chat-open");
    await gooMorph(toggleBtn.getBoundingClientRect(), windowEl.getBoundingClientRect(), { opening: true, zIndex: 2000 });
    windowEl.classList.remove("hidden");
    toggleBtn.setAttribute("aria-expanded", "true");
    // On phones, focusing would pop the keyboard over the welcome cards
    if (window.matchMedia("(hover: hover)").matches) inputEl.focus();
    chatBusy = false;
  }
  async function closeChat() {
    if (chatBusy || windowEl.classList.contains("hidden")) return;
    chatBusy = true;
    const from = windowEl.getBoundingClientRect();
    windowEl.classList.add("hidden");
    toggleBtn.setAttribute("aria-expanded", "false");
    await gooMorph(from, toggleBtn.getBoundingClientRect(), { opening: false, zIndex: 2000 });
    document.body.classList.remove("chat-open");
    chatBusy = false;
  }
  toggleBtn.setAttribute("aria-expanded", "false");
  toggleBtn.setAttribute("aria-controls", "ai-chat-window");
  toggleBtn.addEventListener("click", () => (windowEl.classList.contains("hidden") ? openChat() : closeChat()));
  if (closeBtn) closeBtn.addEventListener("click", closeChat);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !windowEl.classList.contains("hidden")) {
      closeChat();
      toggleBtn.focus();
    }
  });

  // ---------- Starting points: welcome cards, then the chip row ----------
  const welcomeEl = document.getElementById("ai-welcome-cards");
  const chipsWrap = document.getElementById("ai-chips-wrapper");
  let started = false;
  function foldWelcome() {
    if (started) return;
    started = true;
    if (chipsWrap) chipsWrap.classList.remove("is-collapsed");
    if (!welcomeEl) return;
    if (reduceMotion) { welcomeEl.remove(); return; }
    gsap.to(welcomeEl, { height: 0, opacity: 0, marginTop: 0, marginBottom: 0, duration: 0.35, ease: "power2.inOut", onComplete: () => welcomeEl.remove() });
  }
  if (welcomeEl) {
    welcomeEl.addEventListener("click", (e) => {
      const card = e.target.closest(".ai-welcome-card");
      if (card) handleUserQuery(card.dataset.query);
    });
  }
  if (chipsContainer) {
    chipsContainer.addEventListener("click", (e) => {
      const chip = e.target.closest(".ai-chip");
      if (chip) handleUserQuery(chip.dataset.query || chip.innerText);
    });
    // A normal mouse wheel scrolls the chip row sideways
    chipsContainer.addEventListener("wheel", (e) => {
      if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
        chipsContainer.scrollLeft += e.deltaY;
        e.preventDefault();
      }
    }, { passive: false });
    // Fade only the edges that have more chips beyond them
    const edges = () => {
      const max = chipsContainer.scrollWidth - chipsContainer.clientWidth;
      chipsWrap.classList.toggle("fade-left", chipsContainer.scrollLeft > 4);
      chipsWrap.classList.toggle("fade-right", chipsContainer.scrollLeft < max - 4);
    };
    chipsContainer.addEventListener("scroll", edges, { passive: true });
    window.addEventListener("resize", edges);
    new ResizeObserver(edges).observe(chipsContainer);
  }

  // ---------- Sending ----------
  const sendBtn = formEl.querySelector(".ai-chat-send-btn");
  const syncSend = () => sendBtn && sendBtn.classList.toggle("ready", inputEl.value.trim().length > 0);
  inputEl.addEventListener("input", syncSend);
  formEl.addEventListener("submit", (e) => {
    e.preventDefault();
    const query = inputEl.value.trim();
    if (!query) return;
    inputEl.value = "";
    syncSend();
    handleUserQuery(query);
  });

  // ---------- Links and buttons inside answers ----------
  messagesEl.addEventListener("click", (e) => {
    const copy = e.target.closest("[data-chat-copy]");
    if (copy) {
      const text = copy.dataset.chatCopy;
      const done = () => { copy.textContent = "copied ✓"; setTimeout(() => (copy.textContent = "copy"), 1600); };
      if (navigator.clipboard) navigator.clipboard.writeText(text).then(done, done); else done();
      return;
    }
    const go = e.target.closest("[data-goto]");
    if (!go) return;
    e.preventDefault();
    const projectIdx = go.dataset.project;
    const target = projectIdx != null ? document.querySelectorAll(".project-card")[+projectIdx] : document.querySelector(go.dataset.goto);
    if (!target) return;
    // Sections above can still shift while their reveal animations finish, so
    // check where the target ended up and finish the trip if it moved
    const settle = (tries) => {
      const off = target.getBoundingClientRect().top - 90;
      if (Math.abs(off) < 24 || tries > 3) return;
      if (lenis) lenis.scrollTo(target, { offset: -90, duration: 0.6, onComplete: () => settle(tries + 1) });
      else window.scrollBy({ top: off, behavior: "auto" });
    };
    if (lenis) lenis.scrollTo(target, { offset: -90, onComplete: () => settle(0) });
    else {
      target.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
      setTimeout(() => settle(0), reduceMotion ? 50 : 900);
    }
    // On small screens the chat covers the page, so get out of the way
    if (window.innerWidth < 760) closeChat();
    if (projectIdx != null) {
      setTimeout(() => {
        target.classList.remove("chat-highlight");
        void target.offsetWidth;
        target.classList.add("chat-highlight");
      }, 700);
      setTimeout(() => target.classList.remove("chat-highlight"), 3200);
    }
  });

  const botAvatar = () => {
    const s = document.createElement("span");
    s.className = "ai-msg-avatar";
    s.setAttribute("aria-hidden", "true");
    s.innerHTML = toggleBtn.querySelector("svg").outerHTML;
    return s;
  };

  function appendMessage(sender) {
    const msgDiv = document.createElement("div");
    msgDiv.className = `ai-message ${sender}`;
    if (sender === "bot") msgDiv.appendChild(botAvatar());
    const contentDiv = document.createElement("div");
    contentDiv.className = "ai-msg-content";
    msgDiv.appendChild(contentDiv);
    messagesEl.appendChild(msgDiv);
    return { msgDiv, contentDiv };
  }

  // Keep the newest message in view, but never scroll its first line away
  function followMessage(msgDiv) {
    const bottom = messagesEl.scrollHeight - messagesEl.clientHeight;
    messagesEl.scrollTop = Math.min(bottom, msgDiv.offsetTop - 10);
  }

  // Reveal an answer word by word; cards and buttons (.ai-rich) fade in last
  function streamInto(msgDiv, contentDiv, html) {
    contentDiv.innerHTML = html;
    if (reduceMotion) { followMessage(msgDiv); return Promise.resolve(); }
    const rich = [...contentDiv.querySelectorAll(".ai-rich")];
    rich.forEach((el) => el.classList.add("ai-pending"));
    const walker = document.createTreeWalker(contentDiv, NodeFilter.SHOW_TEXT, {
      acceptNode: (n) => (!n.nodeValue.trim() || n.parentElement.closest(".ai-rich") ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
    });
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    const words = [];
    nodes.forEach((node) => {
      const frag = document.createDocumentFragment();
      node.nodeValue.split(/(\s+)/).forEach((part) => {
        if (!part) return;
        if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
        const w = document.createElement("span");
        w.className = "ai-word";
        w.textContent = part;
        frag.appendChild(w);
        words.push(w);
      });
      node.replaceWith(frag);
    });
    const step = Math.max(8, Math.min(32, 900 / Math.max(words.length, 1)));
    return new Promise((resolve) => {
      let i = 0;
      const tick = () => {
        // Reveal a couple of words per tick when the answer is long
        const per = step <= 8 ? 2 : 1;
        for (let k = 0; k < per && i < words.length; k++) words[i++].classList.add("in");
        followMessage(msgDiv);
        if (i < words.length) { setTimeout(tick, step); return; }
        rich.forEach((el, k) => setTimeout(() => { el.classList.remove("ai-pending"); followMessage(msgDiv); }, 80 + k * 90));
        setTimeout(resolve, 80 + rich.length * 90);
      };
      tick();
    });
  }

  let answering = false;
  async function handleUserQuery(query) {
    if (answering) return;
    answering = true;
    foldWelcome();
    const user = appendMessage("user");
    user.contentDiv.textContent = query;
    followMessage(user.msgDiv);

    const typing = appendMessage("bot");
    typing.msgDiv.classList.add("typing-msg");
    typing.contentDiv.classList.add("typing-indicator");
    typing.contentDiv.innerHTML = "<span></span><span></span><span></span>";
    typing.contentDiv.setAttribute("aria-label", "HeroBot is typing");
    followMessage(typing.msgDiv);
    messagesEl.setAttribute("aria-busy", "true");

    await new Promise((r) => setTimeout(r, reduceMotion ? 150 : 550 + Math.random() * 350));
    typing.msgDiv.remove();
    const reply = appendMessage("bot");
    await streamInto(reply.msgDiv, reply.contentDiv, generateAIResponse(query).html);
    messagesEl.setAttribute("aria-busy", "false");
    answering = false;
  }

  // ---------- Answers ----------
  const ICON = {
    arrow: '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
    down: '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v12M6 11l6 6 6-6M5 20h14"/></svg>',
    open: '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg>',
  };
  const goBtn = (label, sel) => `<a href="${sel}" class="ai-action-btn" data-goto="${sel}">${label} ${ICON.arrow}</a>`;
  const RESUME = "./assets/Devansh_Resume.pdf";

  const PROJECTS = [
    { name: "ISMS Manager", img: "./assets/projects-images/isms-manager.webp", line: "ISO 27001 compliance portal: 93 controls, 4-Eyes approvals", tags: "React · TypeScript · Supabase" },
    { name: "Zomato Ops Intelligence", img: "./assets/projects-images/zomato.webp", line: "15-city delivery analytics on 119K+ orders, 38 DAX measures", tags: "Power BI · DAX · SQL" },
    { name: "ReadmitIQ", img: "./assets/projects-images/readmitIQ.webp", line: "Predicts patient readmission risk from 100K+ records", tags: "XGBoost · FastAPI · Power BI" },
    { name: "DriveGuard", img: "./assets/projects-images/driveguard.webp", line: "Real-time driver fatigue detection at 30 FPS with SOS alerts", tags: "OpenCV · MediaPipe · Python" },
  ];

  function generateAIResponse(q) {
    const query = q.toLowerCase();
    const has = (...words) => words.some((w) => query.includes(w));

    // Experience is checked first so "Work Experience" isn't caught by the
    // generic "work" keyword in Projects below.
    if (has("experience", "job", "intern", "trainee", "lecturer", "role", "gdg", "worked", "naabhik", "sap", "current")) {
      return { html: `
        Devansh has held <strong>4 roles</strong> so far:
        <ol class="ai-timeline ai-rich">
          <li><b>Data Management &amp; Software Development Intern</b><span>Naabhik Solutions LLP · Oct 2026 – Present</span></li>
          <li><b>Data Analyst Trainee</b><span>LinuxWorld Informatics · Jun – Jul 2026</span></li>
          <li><b>University Lecturer, System Programming</b><span>ITM SLS Baroda University · Jun – Nov 2025</span></li>
          <li><b>Web Tech Coordinator</b><span>GDG on Campus ITMBU · Aug 2024 – May 2025</span></li>
        </ol>
        <div class="ai-btn-group ai-rich">${goBtn("View timeline", "#experience")}</div>` };
    }

    if (has("project", "work", "readmit", "driveguard", "zomato", "isms", "build", "portfolio")) {
      return { html: `
        Here are Devansh's <strong>4 flagship projects</strong>:
        <div class="ai-project-list ai-rich">
          ${PROJECTS.map((p, i) => `
            <button type="button" class="ai-project" data-goto="#projects" data-project="${i}">
              <img src="${p.img}" alt="" loading="lazy" width="64" height="40" />
              <span class="ai-project-text"><b>${p.name}</b><small>${p.line}</small><em>${p.tags}</em></span>
              <span class="ai-project-go" aria-hidden="true">${ICON.arrow}</span>
            </button>`).join("")}
        </div>` };
    }

    if (has("certif", "course", "training", "edunet", "linuxworld")) {
      return { html: `
        Devansh holds <strong>4 certifications</strong>:
        <ul class="ai-list ai-rich">
          <li><b>Industrial Training in Data Analytics &amp; BI</b><span>LinuxWorld Informatics · 2026</span></li>
          <li><b>Analytics Project Certification</b><span>LinuxWorld Informatics · 2026</span></li>
          <li><b>Advanced Course in ML, Deep Learning &amp; SAP Analytics</b><span>Edunet Foundation · SAP Code Unnati · 2026</span></li>
          <li><b>Foundation Course in Python, Data Analysis &amp; AI</b><span>Edunet Foundation · SAP Code Unnati · 2025</span></li>
        </ul>
        <div class="ai-btn-group ai-rich">${goBtn("See certificates", "#certificates")}</div>` };
    }

    if (has("cpi", "education", "college", "gpa", "degree", "study", "university", "grade", "school")) {
      return { html: `
        Devansh is studying <strong>B.Tech in AI &amp; Data Science</strong> at ITM SLS Baroda University (2023 – 2027).
        <div class="ai-stats ai-rich">
          <div class="ai-stat ai-stat-main"><b>9.13</b><span>CGPA</span></div>
          <div class="ai-stat"><b>84%</b><span>10th · 2021</span></div>
          <div class="ai-stat"><b>72%</b><span>12th · 2023</span></div>
        </div>
        <div class="ai-btn-group ai-rich">${goBtn("Jump to education", "#education")}</div>` };
    }

    if (has("skill", "tech", "stack", "power bi", "sql", "python", "dax", "tools")) {
      const group = (title, items) => `<div class="ai-skill-group"><b>${title}</b><div>${items.map((t) => `<span>${t}</span>`).join("")}</div></div>`;
      return { html: `
        Devansh's toolkit, grouped by what he uses it for:
        <div class="ai-skills ai-rich">
          ${group("BI &amp; visualisation", ["Power BI", "DAX", "Power Query", "Matplotlib", "Seaborn"])}
          ${group("SQL &amp; modelling", ["MySQL", "Star schemas", "CTEs", "Window functions"])}
          ${group("Python &amp; ML", ["Pandas", "NumPy", "Scikit-Learn", "EDA", "Statistics"])}
          ${group("Enterprise data", ["SAP S/4HANA", "Master data", "Data governance", "ETL & migration"])}
          ${group("Engineering", ["FastAPI", "Docker", "React", "TypeScript", "Supabase", "Git"])}
        </div>
        <div class="ai-btn-group ai-rich">${goBtn("View skills", "#skills")}</div>` };
    }

    if (has("resume", "cv", "download", "pdf")) {
      return { html: `
        Here's Devansh's resume as a PDF.
        <div class="ai-file ai-rich">
          <span class="ai-file-icon" aria-hidden="true">PDF</span>
          <span class="ai-file-text"><b>Devansh_Resume.pdf</b><small>Data Analyst · updated Dec 2026</small></span>
        </div>
        <div class="ai-btn-group ai-rich">
          <a href="${RESUME}" download="Devansh_Resume.pdf" class="ai-action-btn ai-action-primary">Download ${ICON.down}</a>
          <a href="${RESUME}" target="_blank" rel="noopener" class="ai-action-btn">Open ${ICON.open}</a>
        </div>` };
    }

    if (has("contact", "email", "reach", "hire", "freelance", "location", "mail")) {
      return { html: `
        The quickest way to reach Devansh is email. He's based in Vadodara, India, and open to work.
        <div class="ai-file ai-rich">
          <span class="ai-file-icon ai-file-mail" aria-hidden="true">@</span>
          <span class="ai-file-text"><b>devanshrahatal<wbr>@gmail.com</b><small>Usually the fastest route</small></span>
          <button type="button" class="ai-copy" data-chat-copy="devanshrahatal@gmail.com">copy</button>
        </div>
        <div class="ai-btn-group ai-rich"><a href="#contact" class="ai-action-btn ai-action-primary" data-goto="#contact">Open contact form ${ICON.arrow}</a></div>` };
    }

    if (/\b(hi|hello|hey|help|yo)\b|who are you|what can you/.test(query)) {
      return { html: `
        Hey! I can tell you about Devansh's <strong>projects</strong>, <strong>skills</strong>, <strong>experience</strong>, <strong>education</strong>, <strong>certifications</strong> or share his <strong>resume</strong>. Pick a chip below or just ask.` };
    }

    return { html: `
      I'm not sure about that one, but I can help with:
      <ul class="ai-list ai-rich">
        <li><b>Projects</b><span>ISMS Manager, Zomato, ReadmitIQ, DriveGuard</span></li>
        <li><b>Skills</b><span>SQL, Power BI, Python, DAX</span></li>
        <li><b>Experience &amp; education</b><span>4 roles · 9.13 CGPA</span></li>
      </ul>
      <div class="ai-btn-group ai-rich">
        <a href="${RESUME}" download="Devansh_Resume.pdf" class="ai-action-btn">Download CV ${ICON.down}</a>
        ${goBtn("Contact Devansh", "#contact")}
      </div>` };
  }
}

// ===================== PROJECT CASE STUDIES =====================
// "Case study" on a project card opens a side panel that walks through
// Problem → Data → Approach → Results → Next steps.
const CASES = {
  readmitiq: {
    title: "ReadmitIQ",
    sub: "Patient readmission risk analyzer",
    img: "./assets/projects-images/readmitIQ.webp",
    github: "https://github.com/devanshrahatal/patient-readmission-risk",
    problem: "30-day hospital readmissions cost healthcare systems over $26B a year and raise patient mortality. Spotting high-risk patients in messy EHR data by hand is slow and error-prone.",
    data: "100,000+ patient EHR records, modelled into a 6-table MySQL star schema: dim_patient, dim_diagnosis, dim_medication, dim_hospital, fact_admissions and fact_shap_scores.",
    steps: [
      ["Warehouse", "Built an ETL pipeline that loads the raw records into the star schema."],
      ["Model", "Trained XGBoost on 11 clinical features, balancing classes with SMOTE and validating with 5-fold cross-validation."],
      ["Explain", "Computed SHAP risk explanations for every patient, so each score comes with its reasons."],
      ["Serve", "Wrapped the model in a FastAPI REST API, containerised with Docker Compose."],
      ["Report", "Designed a 4-page Power BI dashboard: Executive Overview, Clinical Risk, Patient Explorer, Model Performance."],
    ],
    results: [["0.65", "ROC-AUC"], ["43.4%", "Recall"], ["<100ms", "API response"], ["4", "Dashboard pages"]],
    next: [
      "Push recall above 43.4% with threshold tuning and richer features such as prior admissions.",
      "Benchmark against a logistic-regression baseline for easier clinical sign-off.",
      "Monitor drift as new admissions arrive.",
    ],
  },
  driveguard: {
    title: "DriveGuard",
    sub: "Driver state monitoring & safety analytics",
    img: "./assets/projects-images/driveguard.webp",
    github: "https://github.com/devanshrahatal/driver-state-monitor",
    problem: "Drowsy and distracted driving is behind over 20% of serious highway accidents, yet fleets rarely have real-time alerts or a way to audit a drive afterwards.",
    data: "A live webcam feed at 30 FPS, tracked with MediaPipe's 3D Face Mesh, plus a 10-metric CSV telemetry log written for every session.",
    steps: [
      ["Detect", "Measured Eye Aspect Ratio (EAR < 0.23) and Mouth Aspect Ratio (MAR > 0.6) on every frame with OpenCV and MediaPipe."],
      ["Score", "Combined blink rate, yawning and 3D head pose (yaw, pitch, roll) into a 0–100% fatigue score."],
      ["Alert", "Escalated from audio sirens to voice break timers, then an automatic SOS email within 15 s of no response, with a 5-second video clip attached."],
      ["Audit", "Built a post-drive engine that turns the telemetry into 3 trend charts, Gemini AI recommendations and an A–F graded PDF safety report."],
    ],
    results: [["30 FPS", "Real-time vision"], ["15 s", "SOS trigger"], ["10", "Metrics logged"], ["A–F", "Graded reports"]],
    next: [
      "Validate the thresholds on a labelled drowsiness dataset and report precision and recall.",
      "Calibrate per driver, since glasses and lighting shift the baseline.",
      "Add a fleet dashboard that compares sessions across drivers.",
    ],
  },
  isms: {
    title: "ISMS Manager",
    sub: "Information security & compliance portal",
    img: "./assets/projects-images/isms-manager.webp",
    problem: "Running an ISO/IEC 27001 programme from scattered files makes audits slow and leaves no reliable record of who approved or changed each policy.",
    data: "93 Annex A controls of ISO/IEC 27001:2022 across 2 legal entities, with their policies, evidence documents and revision history, stored in 16 normalized PostgreSQL tables on Supabase.",
    steps: [
      ["API", "Engineered 37 REST endpoints in Node.js and Express."],
      ["Access", "Added 6-role access control and 4-Eyes approval workflows, so no document is approved by one person alone."],
      ["Hygiene", "Automated document hygiene scanning and revision tracking."],
      ["Audit", "Kept an immutable audit log and built 1-click exports for auditors."],
    ],
    results: [["93", "Annex A controls"], ["37", "API endpoints"], ["6", "Access roles"], ["16", "Database tables"]],
  },
  zomato: {
    title: "Zomato Operations Intelligence",
    sub: "Executive & logistics dashboard",
    img: "./assets/projects-images/zomato.webp",
    github: "https://github.com/devanshrahatal/Zomato-Operations-Intelligence",
    problem: "Delivery across 15+ cities suffers SLA breaches in the monsoon, restaurant prep bottlenecks and customer churn, with no single view of operations.",
    data: "A Python simulation of 18 months (Jan 2024 – Jun 2025): 15 cities, 1,287 restaurants, 669 riders, 119,994 orders and 123,275 payment attempts, stored in a MySQL star schema with 7 dimension and 2 fact tables.",
    steps: [
      ["Simulate", "Generated realistic orders with weather and monsoon delays and payment-gateway drop-offs built in."],
      ["Model", "Designed the star schema around fact_orders and fact_payments."],
      ["Measure", "Wrote 38 DAX measures for revenue, SLA, ratings and churn."],
      ["Report", "Built a 3-page Power BI dashboard: Executive & Financial, Operations & Delivery, Customer Behaviour & Churn."],
    ],
    results: [["119,994", "Orders"], ["38", "DAX measures"], ["15", "Cities"], ["3", "Dashboard pages"]],
    insights: [
      "Orders peak twice a day: 12 PM (14,223 orders) and 8 PM (15,298).",
      "Mumbai and Delhi alone account for over a third of all orders.",
      "Cash on delivery succeeds 92.8% of the time, against about 95% for digital payments.",
    ],
    next: [
      "Forecast hourly demand to plan rider shifts around the lunch and dinner peaks.",
      "Re-run the dashboard on a public delivery dataset to compare with the simulation.",
    ],
  },
};

(function initCaseStudies() {
  const root = document.getElementById("case-study");
  const body = document.getElementById("case-body");
  if (!root || !body) return;
  const panel = root.querySelector(".case-panel");
  const backdrop = root.querySelector(".case-backdrop");
  let opener = null;

  const render = (c) => `
    <img class="case-hero" src="${c.img}" alt="" />
    <p class="case-kicker">Case study</p>
    <h2 id="case-title">${c.title}</h2>
    <p class="case-sub">${c.sub}</p>
    <div class="case-results">${c.results.map(([v, l]) => `<div><b>${v}</b><span>${l}</span></div>`).join("")}</div>
    <section><h3><span>01</span>Problem</h3><p>${c.problem}</p></section>
    <section><h3><span>02</span>Data</h3><p>${c.data}</p></section>
    <section><h3><span>03</span>Approach</h3><ol class="case-steps">${c.steps.map(([t, d]) => `<li><b>${t}</b><p>${d}</p></li>`).join("")}</ol></section>
    ${c.insights ? `<section><h3><span>04</span>What the data shows</h3><ul class="case-list">${c.insights.map((i) => `<li>${i}</li>`).join("")}</ul></section>` : ""}
    ${c.next ? `<section><h3><span>${c.insights ? "05" : "04"}</span>What I'd improve next</h3><ul class="case-list">${c.next.map((i) => `<li>${i}</li>`).join("")}</ul></section>` : ""}
    ${c.github ? `<a class="btn-sm case-gh" href="${c.github}" target="_blank" rel="noopener">View code on GitHub</a>` : ""}`;

  function open(key, btn) {
    const c = CASES[key];
    if (!c) return;
    opener = btn;
    body.innerHTML = render(c);
    root.hidden = false;
    document.body.style.overflow = "hidden";
    body.scrollTop = 0;
    if (!reduceMotion) {
      gsap.fromTo(backdrop, { opacity: 0 }, { opacity: 1, duration: 0.35 });
      gsap.fromTo(panel, { xPercent: 100 }, { xPercent: 0, duration: 0.6, ease: "expo.out" });
      gsap.from(body.children, { y: 18, opacity: 0, duration: 0.5, stagger: 0.05, delay: 0.15, ease: "power2.out" });
    }
    root.querySelector(".case-close").focus();
  }

  function close() {
    if (root.hidden) return;
    const done = () => {
      root.hidden = true;
      document.body.style.overflow = "";
      if (opener) opener.focus();
    };
    if (reduceMotion) return done();
    gsap.to(backdrop, { opacity: 0, duration: 0.3 });
    gsap.to(panel, { xPercent: 100, duration: 0.4, ease: "power3.in", onComplete: done });
  }

  document.querySelectorAll("[data-case]").forEach((btn) => btn.addEventListener("click", () => open(btn.dataset.case, btn)));
  root.addEventListener("click", (e) => { if (e.target.closest("[data-close]")) close(); });
  document.addEventListener("keydown", (e) => {
    if (root.hidden) return;
    if (e.key === "Escape") close();
    // Keep Tab inside the panel while it's open
    if (e.key === "Tab") {
      const f = [...panel.querySelectorAll("a[href], button")];
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
})();

// ===================== EASTER EGG: type "sql" =====================
(function initEasterEgg() {
  let typed = "";
  let busy = false;
  document.addEventListener("keydown", (e) => {
    const t = e.target;
    if (busy || e.ctrlKey || e.metaKey || e.altKey) return;
    if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
    if (e.key.length !== 1) return;
    typed = (typed + e.key.toLowerCase()).slice(-3);
    if (typed === "sql") { typed = ""; fire(); }
  });

  function toast() {
    const el = document.createElement("div");
    el.className = "egg-toast";
    el.setAttribute("role", "status");
    el.innerHTML = '<code>SELECT * FROM easter_eggs;</code><span>1 row returned. Nice find.</span>';
    document.body.appendChild(el);
    requestAnimationFrame(() => el.classList.add("show"));
    setTimeout(() => { el.classList.remove("show"); setTimeout(() => el.remove(), 400); }, 3200);
  }

  function fire() {
    busy = true;
    toast();
    if (reduceMotion) { setTimeout(() => (busy = false), 3200); return; }
    const c = document.createElement("canvas");
    c.className = "egg-rain";
    document.body.appendChild(c);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = (c.width = innerWidth * dpr), h = (c.height = innerHeight * dpr);
    const g = c.getContext("2d");
    const size = 16 * dpr;
    const glyphs = "SELECTFROMWHEREJOIN01{}()<>=*;ΣΔ∑".split("");
    const drops = Array.from({ length: Math.ceil(w / size) }, () => -Math.random() * h / size);
    const start = performance.now();
    const DURATION = 3200;
    (function frame(now) {
      const t = now - start;
      g.fillStyle = "rgba(5, 8, 22, 0.16)";
      g.fillRect(0, 0, w, h);
      g.font = `${size}px monospace`;
      drops.forEach((y, i) => {
        const ch = glyphs[(Math.random() * glyphs.length) | 0];
        g.fillStyle = Math.random() < 0.08 ? "#ffffff" : "#E21C34";
        g.fillText(ch, i * size, y * size);
        drops[i] = y * size > h && Math.random() > 0.97 ? 0 : y + 1;
      });
      c.style.opacity = t > DURATION - 700 ? String(Math.max(0, (DURATION - t) / 700)) : "1";
      if (t < DURATION) requestAnimationFrame(frame);
      else { c.remove(); busy = false; }
    })(start);
  }
})();
