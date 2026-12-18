// js/sections.js: Section extras: glitch headline, scroll-scrubbed text, skills radar chart and its pop-ups, stat counters and the draggable certificates strip.
// Files load in order (see the <script> tags at the end of index.html) and share top-level names.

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
