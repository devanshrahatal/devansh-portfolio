// js/extras.js: Extras: project case-study panel and the "sql" easter egg.
// Files load in order (see the <script> tags at the end of index.html) and share top-level names.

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
