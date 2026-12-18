// js/interface.js: Page furniture: scroll reveals and section titles, skills accordion, back-to-top button and the mobile menu.
// Files load in order (see the <script> tags at the end of index.html) and share top-level names.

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
