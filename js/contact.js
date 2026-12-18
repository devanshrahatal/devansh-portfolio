// js/contact.js: Contact section: form validation and sending (to /api/contact), the terminal log, copy buttons and local time.
// Files load in order (see the <script> tags at the end of index.html) and share top-level names.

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
