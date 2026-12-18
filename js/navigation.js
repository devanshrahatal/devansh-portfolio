// js/navigation.js: Navigation and scroll: active-section nav pill, background colour journey, magnetic buttons, skill bars and service-card hover.
// Files load in order (see the <script> tags at the end of index.html) and share top-level names.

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
