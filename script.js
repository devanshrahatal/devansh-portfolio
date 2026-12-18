// ================= INIT =================

gsap.registerPlugin(ScrollTrigger);

// Visitors who ask their OS for less motion get a calm page: no ambient loops,
// particles, ripples, scrambles, tilts or typewriter.
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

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

if (!reduceMotion) {
  gsap.to(".floating-badge", {
    y: 8,
    repeat: -1,
    yoyo: true,
    ease: "power1.inOut",
    duration: 1.5,
  });

  gsap.to(".hero-image-wrapper", {
    y: -12,
    repeat: -1,
    yoyo: true,
    ease: "sine.inOut",
    duration: 3,
  });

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

[
  ".section-title, .dashboard-subtitle, .education-subtitle, .services-subtitle, .projects-subtitle, .skills-subtitle, .experience-subtitle, .certificates-subtitle, .contact-subtitle",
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
    window.scrollTo({ top: 0, behavior: "smooth" });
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

  // Smooth ring animation loop
  function animateRing() {
    ringX += (mouseX - ringX) * ringSpeed;
    ringY += (mouseY - ringY) * ringSpeed;

    cursorRing.style.left = `${ringX}px`;
    cursorRing.style.top = `${ringY}px`;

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
      this.size = Math.random() * 2 + 1; // Small dots
      
      // Theme colors (Red/Maroon/White)
      const colors = ["#E21C34", "#500B28", "#e2e8f0"]; 
      this.color = colors[Math.floor(Math.random() * colors.length)];
    }

    update() {
      this.x += this.vx;
      this.y += this.vy;

      // Bounce off edges
      if (this.x < 0 || this.x > width) this.vx *= -1;
      if (this.y < 0 || this.y > height) this.vy *= -1;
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

        // While a pulse passes, lines reach further and glow red
        const lit = pulse ? pulseAt((particles[i].x + particles[j].x) / 2, (particles[i].y + particles[j].y) / 2) : 0;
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
          
          // Slight attraction to mouse (optional, keeps it interactive)
          if(distance < mouseDistance - 50) {
             particles[i].x -= dx * 0.01;
             particles[i].y -= dy * 0.01;
          }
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

if (!reduceMotion) window.addEventListener("click", (e) => {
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
  // Open Lightbox
  projectImages.forEach(img => {
    img.style.cursor = "zoom-in"; // Indicate clickable
    img.addEventListener("click", (e) => {
      e.stopPropagation(); // Prevent ripple
      lightboxImg.src = img.src;
      lightbox.classList.add("active");
      document.body.style.overflow = "hidden"; // Disable scroll
    });
  });

  // Close Lightbox function
  const closeLightbox = () => {
    lightbox.classList.remove("active");
    document.body.style.overflow = ""; // Enable scroll
    setTimeout(() => {
      lightboxImg.src = ""; // Clear src after fade out
    }, 300);
  };

  // Event Listeners for closing
  if (lightboxClose) lightboxClose.addEventListener("click", closeLightbox);
  
  // Close on backdrop click
  lightbox.addEventListener("click", (e) => {
    if (e.target === lightbox) closeLightbox();
  });
  
  // Close on Escape key
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && lightbox.classList.contains("active")) {
      closeLightbox();
    }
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

    // scale(1.02) gives it a slight lift
    card.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale(1.02)`;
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

// ===================== ACTIVE SCROLL SPY =====================

const sections = document.querySelectorAll("section");
const navItems = document.querySelectorAll(".nav-links a, .mobile-nav a");

const observerOptions = {
  root: null,
  rootMargin: "-20% 0px -60% 0px", // Trigger when section is near top
  threshold: 0
};

const observer = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) {
      const id = entry.target.getAttribute("id");
      
      // Remove active from all
      navItems.forEach(link => {
        link.classList.remove("active");
        if (link.getAttribute("href") === `#${id}`) {
          link.classList.add("active");
        }
      });
    }
  });
}, observerOptions);

sections.forEach((section) => {
  observer.observe(section);
});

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

// Animate radar chart on scroll — expand from center on first view
if (document.getElementById("radar-chart")) {
  // Reset to small, then animate to full on scroll enter
  ScrollTrigger.create({
    trigger: "#radar-chart",
    start: "top 95%",
    once: true,
    onEnter: () => {
      radarProgress.val = 0.15;
      drawRadar(0.15);
      gsap.to(radarProgress, {
        val: 1,
        duration: 1.4,
        ease: "power2.out",
        onUpdate: () => {
          drawRadar(radarProgress.val);
        }
      });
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

// ===================== RESUME PREVIEW POPUP =====================

const resumeOverlay = document.getElementById("resumePreviewOverlay");
const resumePopup = document.getElementById("resumePreviewPopup");
const resumeCloseBtn = document.getElementById("resumeCloseBtn");
const resumeDownloadBtn = document.getElementById("resumeDownloadBtn");

// Track if popup has been shown this session
let resumePopupShown = false;

function openResumePreview() {
  if (!resumeOverlay) return;
  resumeOverlay.classList.remove("closing");
  resumeOverlay.classList.add("active");
}

function closeResumePreview() {
  if (!resumeOverlay) return;
  // Add closing class for shrink-back animation
  resumeOverlay.classList.add("closing");
  resumeOverlay.classList.remove("active");
  // After animation completes, remove closing class
  setTimeout(() => {
    resumeOverlay.classList.remove("closing");
  }, 500);
}

// Auto-trigger 5 seconds after preloader finishes
// The preloader dispatches its finish around line 43-51 (hidden class added after ~3.4s)
// We listen for the preloader becoming hidden, then wait 5 more seconds
if (resumeOverlay) {
  const preloaderEl = document.getElementById("preloader");

  if (preloaderEl && !preloaderEl.classList.contains("hidden")) {
    // Use MutationObserver to detect when preloader gets the "hidden" class
    const observer = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => {
        if (mutation.type === "attributes" && mutation.attributeName === "class") {
          if (preloaderEl.classList.contains("hidden") && !resumePopupShown) {
            resumePopupShown = true;
            observer.disconnect();
            // Wait 5 seconds after homepage is visible
            setTimeout(() => {
              openResumePreview();
            }, 5000);
          }
        }
      });
    });

    observer.observe(preloaderEl, { attributes: true });
  } else {
    // No preloader, show after 5 seconds
    if (!resumePopupShown) {
      resumePopupShown = true;
      setTimeout(() => {
        openResumePreview();
      }, 5000);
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
  const bannerEl = document.getElementById("ai-chat-banner");
  const bannerTextEl = document.getElementById("ai-banner-text");

  if (!toggleBtn || !windowEl || !messagesEl || !formEl || !inputEl) return;

  // Auto-popping banner promos (every 10 seconds)
  const bannerPrompts = [
    "Ask HeroBot about Devansh's 9.15 CPI!",
    "Explore Devansh's SQL & Power BI Projects!",
    "Ask HeroBot for Devansh's Resume!",
    "Check out Devansh's Certifications!",
    "Have a question? Ask HeroBot!"
  ];
  let bannerIndex = 0;

  setInterval(() => {
    if (windowEl.classList.contains("hidden") && bannerEl && bannerTextEl) {
      bannerIndex = (bannerIndex + 1) % bannerPrompts.length;
      bannerTextEl.textContent = bannerPrompts[bannerIndex];
      bannerEl.classList.remove("hidden");

      setTimeout(() => {
        bannerEl.classList.add("hidden");
      }, 3500);
    }
  }, 10000);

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

  // Toggle chat modal
  toggleBtn.addEventListener("click", () => {
    windowEl.classList.toggle("hidden");
    if (bannerEl) bannerEl.classList.add("hidden");
    if (!windowEl.classList.contains("hidden")) {
      inputEl.focus();
    }
  });

  if (closeBtn) {
    closeBtn.addEventListener("click", () => {
      windowEl.classList.add("hidden");
    });
  }

  // Quick chips clicks & scroll controls
  const prevChipBtn = document.getElementById("ai-chip-prev");
  const nextChipBtn = document.getElementById("ai-chip-next");

  if (prevChipBtn && chipsContainer) {
    prevChipBtn.addEventListener("click", () => {
      chipsContainer.scrollBy({ left: -120, behavior: "smooth" });
    });
  }

  if (nextChipBtn && chipsContainer) {
    nextChipBtn.addEventListener("click", () => {
      chipsContainer.scrollBy({ left: 120, behavior: "smooth" });
    });
  }

  if (chipsContainer) {
    chipsContainer.addEventListener("click", (e) => {
      const chip = e.target.closest(".ai-chip");
      if (chip) {
        const query = chip.dataset.query || chip.innerText;
        handleUserQuery(query);
      }
    });
  }

  // Form submit
  formEl.addEventListener("submit", (e) => {
    e.preventDefault();
    const query = inputEl.value.trim();
    if (!query) return;
    inputEl.value = "";
    handleUserQuery(query);
  });

  function appendMessage(text, sender = "bot", isHTML = false) {
    const msgDiv = document.createElement("div");
    msgDiv.className = `ai-message ${sender}`;

    const contentDiv = document.createElement("div");
    contentDiv.className = "ai-msg-content";
    if (isHTML) {
      contentDiv.innerHTML = text;
    } else {
      contentDiv.textContent = text;
    }

    msgDiv.appendChild(contentDiv);
    messagesEl.appendChild(msgDiv);
    messagesEl.scrollTop = messagesEl.scrollHeight;
    return msgDiv;
  }

  function showTypingIndicator() {
    const typingDiv = document.createElement("div");
    typingDiv.className = "ai-message bot typing-msg";
    typingDiv.innerHTML = `
      <div class="ai-msg-content typing-indicator">
        <span></span><span></span><span></span>
      </div>
    `;
    messagesEl.appendChild(typingDiv);
    messagesEl.scrollTop = messagesEl.scrollHeight;
    return typingDiv;
  }

  function handleUserQuery(query) {
    appendMessage(query, "user");

    const typingEl = showTypingIndicator();

    setTimeout(() => {
      typingEl.remove();
      const botResponse = generateAIResponse(query);
      appendMessage(botResponse.html, "bot", true);
    }, 550);
  }

  function generateAIResponse(q) {
    const query = q.toLowerCase();

    // Experience is checked first so "Work Experience" isn't caught by the
    // generic "work" keyword in Projects below.
    if (query.includes("experience") || query.includes("job") || query.includes("intern") || query.includes("trainee") || query.includes("lecturer") || query.includes("role") || query.includes("gdg") || query.includes("worked")) {
      return {
        html: `
          <strong>Devansh's Professional Experience (3 Roles)</strong>:
          <ul>
            <li><strong>Data Analyst Trainee</strong> @ LinuxWorld Informatics (Jun 2026 – Jul 2026).</li>
            <li><strong>Lecturer Intern (System Programming)</strong> @ ITM SLS Baroda University (Jun 2025 – Nov 2025).</li>
            <li><strong>Web Tech Coordinator</strong> @ GDG on Campus ITMBU (Aug 2024 – May 2025).</li>
          </ul>
          <div class="ai-btn-group">
            <a href="#experience" class="ai-action-btn">View Experience Timeline</a>
          </div>
        `
      };
    }

    // 1. Projects
    if (query.includes("project") || query.includes("work") || query.includes("readmit") || query.includes("driveguard") || query.includes("zomato") || query.includes("build")) {
      return {
        html: `
          Here are <strong>Devansh's 3 flagship Data Analytics projects</strong>:
          <ul>
            <li><strong>ReadmitIQ</strong>: Healthcare readmission risk analyzer (100k+ EHR records, MySQL star schema, XGBoost + SMOTE, 0.65 ROC-AUC, FastAPI & Power BI).</li>
            <li><strong>DriveGuard</strong>: 30 FPS MediaPipe/OpenCV driver fatigue safety system (0-100% fatigue score, emergency SOS, CSV logs, Matplotlib trends).</li>
            <li><strong>Zomato Operations Intelligence</strong>: 18-month 15-city logistics simulation (119k+ orders, 123k+ payments, 38 DAX measures, SLA tracking).</li>
          </ul>
          <div class="ai-btn-group">
            <a href="#projects" class="ai-action-btn">View Projects Section</a>
          </div>
        `
      };
    }

    // 2. Certifications & Courses
    if (query.includes("certif") || query.includes("course") || query.includes("training") || query.includes("edunet") || query.includes("linuxworld")) {
      return {
        html: `
          <strong>Devansh's Professional Certifications</strong>:
          <ul>
            <li><strong>Data Analytics & BI Training</strong>: LinuxWorld Informatics Pvt. Ltd. (2026)</li>
            <li><strong>Analytics Project Certification</strong>: LinuxWorld Informatics Pvt. Ltd. (2026)</li>
            <li><strong>Python, Data Analysis & AI</strong>: Edunet Foundation | SAP Code Unnati (2025)</li>
            <li><strong>Machine Learning & SAP Analytics</strong>: Edunet Foundation | SAP Code Unnati (2026)</li>
          </ul>
          <div class="ai-btn-group">
            <a href="#certificates" class="ai-action-btn">View Certifications Marquee</a>
          </div>
        `
      };
    }

    // 3. Education & CPI
    if (query.includes("cpi") || query.includes("education") || query.includes("college") || query.includes("gpa") || query.includes("degree") || query.includes("study") || query.includes("university") || query.includes("grade") || query.includes("school")) {
      return {
        html: `
          <strong>Academic Credentials</strong>:
          <ul>
            <li><strong>B.Tech in A.I. & Data Science</strong>: ITM SLS Baroda University (<strong>CPI: 9.15</strong> | 2023–2027).</li>
            <li><strong>12th Grade</strong>: Kendriya Vidyalaya No. 2 Army Baroda (72% | 2023).</li>
            <li><strong>10th Grade</strong>: Kendriya Vidyalaya No. 2 Army Baroda (84% | 2021).</li>
          </ul>
          <div class="ai-btn-group">
            <a href="#education" class="ai-action-btn">Jump to Education</a>
          </div>
        `
      };
    }

    // 4. Skills & Tech Stack
    if (query.includes("skill") || query.includes("tech") || query.includes("stack") || query.includes("power bi") || query.includes("sql") || query.includes("python") || query.includes("dax") || query.includes("tools")) {
      return {
        html: `
          <strong>Devansh's Core Competencies</strong>:
          <ul>
            <li><strong>Business Intelligence & Viz</strong>: Power BI, DAX, Power Query, Executive Dashboards, Matplotlib, Seaborn.</li>
            <li><strong>Database & SQL</strong>: MySQL, 6 to 7-table Star Schemas, CTEs, Window Functions, Dimensional Modeling.</li>
            <li><strong>Python & Data Analytics</strong>: Pandas, NumPy, Exploratory Data Analysis (EDA), Scikit-Learn, Statistics.</li>
            <li><strong>Deployment</strong>: FastAPI, Docker, Git, RESTful APIs.</li>
          </ul>
          <div class="ai-btn-group">
            <a href="#skills" class="ai-action-btn">View Skills</a>
          </div>
        `
      };
    }

    // 6. Resume / CV
    if (query.includes("resume") || query.includes("cv") || query.includes("download") || query.includes("pdf")) {
      return {
        html: `
          You can download or view Devansh's official resume right now!
          <div class="ai-btn-group">
            <a href="./assets/Devansh_Resume.pdf" download="Devansh_Resume.pdf" class="ai-action-btn">Download Resume PDF</a>
          </div>
        `
      };
    }

    // 7. Contact & Hire
    if (query.includes("contact") || query.includes("email") || query.includes("phone") || query.includes("reach") || query.includes("hire") || query.includes("freelance") || query.includes("location")) {
      return {
        html: `
          <strong>Get In Touch with Devansh</strong>:
          <ul>
            <li><strong>Email</strong>: <a href="mailto:devanshrahatal@gmail.com" style="color:var(--accent);">devanshrahatal@gmail.com</a></li>
            <li><strong>Phone</strong>: [phone removed]</li>
            <li><strong>Location</strong>: Vadodara, Gujarat, India</li>
          </ul>
          <div class="ai-btn-group">
            <a href="#contact" class="ai-action-btn">Open Terminal Contact Form</a>
          </div>
        `
      };
    }

    // 8. Default Fallback
    return {
      html: `
        I'm HeroBot, Devansh's portfolio AI assistant! Here are some key topics you can ask me about:
        <ul>
          <li>Featured Projects (ReadmitIQ, DriveGuard, Zomato)</li>
          <li>Certifications (LinuxWorld, Edunet SAP Code Unnati)</li>
          <li>Core Skills (SQL, Power BI, Python, DAX)</li>
          <li>Education & CPI (9.15 CPI)</li>
          <li>Work Experience (LinuxWorld, ITMBU, GDG)</li>
        </ul>
        <div class="ai-btn-group">
          <a href="./assets/Devansh_Resume.pdf" download="Devansh_Resume.pdf" class="ai-action-btn">Download CV</a>
          <a href="#contact" class="ai-action-btn">Contact Devansh</a>
        </div>
      `
    };
  }
}
