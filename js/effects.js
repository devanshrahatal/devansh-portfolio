// js/effects.js: Visual effects: custom cursor, experience timeline, typewriter, background particle network, click ripples, image lightbox, 3D card tilt, image parallax and project hover stats.
// Files load in order (see the <script> tags at the end of index.html) and share top-level names.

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
