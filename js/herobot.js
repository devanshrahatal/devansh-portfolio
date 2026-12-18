// js/herobot.js: HeroBot chat assistant: open/close, welcome cards, streamed answers and the answer content.
// Files load in order (see the <script> tags at the end of index.html) and share top-level names.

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
