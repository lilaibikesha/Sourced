/* Application Buddy: side panel UI.
   The rules live in buddy-core.js and the facts in buddy-data.js. This file only reads
   state, draws the panel and saves changes to chrome.storage.local.

   1. Setup and storage      4. Plan tab
   2. Progress tab           5. Trust tab
   3. Checklist              6. Events and start-up */
(function () {
  "use strict";
  const D = window.BuddyData, C = window.BuddyCore;
  const STORAGE_KEY = "minervaBuddy.v2";        // same key as v0.2, so saved progress carries over
  const AUTO_KEY = "minervaBuddy.auto.v1";       // written by content.js
  const COUNT_KEY = "minervaBuddy.counts.v1";    // written by content.js: { accomplishments: { n, at } }
  const $ = id => document.getElementById(id);
  const reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  let state = C.freshState();
  let auto = {};
  let counts = {};
  const today = () => C.todayISO();
  const M = () => C.model(state, auto, today());

  /* =====================================================================
     1. STORAGE
     ===================================================================== */
  async function load() {
    try {
      const saved = await chrome.storage.local.get([STORAGE_KEY, AUTO_KEY, COUNT_KEY]);
      state = C.normalizeState(saved[STORAGE_KEY]);
      auto = C.normalizeAuto(saved[AUTO_KEY]);
      counts = normalizeCounts(saved[COUNT_KEY]);
    } catch (e) { state = C.freshState(); auto = {}; counts = {}; }
  }
  function normalizeCounts(raw) {
    const a = raw && raw.accomplishments;
    return a && Number.isInteger(a.n) && a.n >= 0 && a.n <= 6 ? { accomplishments: a.n } : {};
  }
  function save() { try { chrome.storage.local.set({ [STORAGE_KEY]: state, [AUTO_KEY]: auto }); } catch (e) { /* storage unavailable */ } }

  // Call after ANY change: save, then redraw everything.
  function update() { save(); renderAll(); }
  function renderAll() { renderProgressTab(); renderChecklist(); renderPlan(); celebrateNewSteps(); }

  /* Fireworks when a step gets done (ticked, "Mark done", the plan, or detected on the page).
     Small show for a step, bigger for closing a part, the full show when you submit.
     Skipped for "reduce motion", on the first render, and for big jumps (restoring a backup). */
  let doneBefore = null;
  function celebrateNewSteps() {
    const m = M();
    const now = new Set(C.REQUIRED.filter(st => m.isDone(st.id)).map(st => st.id));
    const fresh = doneBefore ? [...now].filter(id => !doneBefore.has(id)) : [];
    doneBefore = now;
    if (!fresh.length || fresh.length > 3) return;
    if (fresh.includes("submit") || now.size === C.REQUIRED.length) fireworks(9);
    else if (fresh.some(id => /^close/.test(id))) fireworks(5);
    else fireworks(3);
  }

  function fireworks(rockets) {
    if (reduceMotion) return;
    const cv = document.createElement("canvas");
    cv.className = "fireworks"; cv.setAttribute("aria-hidden", "true");
    document.body.appendChild(cv);
    const dpr = window.devicePixelRatio || 1;
    const W = window.innerWidth, H = window.innerHeight;
    cv.width = W * dpr; cv.height = H * dpr;
    const ctx = cv.getContext("2d"); ctx.scale(dpr, dpr);
    const colors = ["#f0b91e", "#f0871e", "#8fb000", "#e8590c", "#d9a510", "#ff9f43"];
    const shells = [], sparks = [];
    for (let i = 0; i < rockets; i++) {
      shells.push({ x: W * (0.15 + Math.random() * 0.7), y: H, vy: -(H * 0.016 + Math.random() * H * 0.006),
                    peak: H * (0.15 + Math.random() * 0.3), color: colors[i % colors.length], wait: i * 14 + Math.random() * 8 });
    }
    function explode(sh) {
      const n = 64;
      for (let i = 0; i < n; i++) {
        const a = (Math.PI * 2 * i) / n, sp = 2.5 + Math.random() * 3.5;
        sparks.push({ x: sh.x, y: sh.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 1,
                      decay: 0.010 + Math.random() * 0.010, color: Math.random() < 0.2 ? "#f0b91e" : sh.color });
      }
    }
    let frames = 0;
    (function tick() {
      frames++;
      ctx.clearRect(0, 0, W, H);
      shells.forEach(sh => {
        if (sh.done) return;
        if (sh.wait > 0) { sh.wait--; return; }
        sh.y += sh.vy; sh.vy *= 0.985;
        ctx.fillStyle = sh.color; ctx.beginPath(); ctx.arc(sh.x, sh.y, 3, 0, Math.PI * 2); ctx.fill();
        if (sh.y <= sh.peak || sh.vy > -1.5) { sh.done = true; explode(sh); }
      });
      for (let i = sparks.length - 1; i >= 0; i--) {
        const p = sparks[i];
        p.x += p.vx; p.y += p.vy; p.vx *= 0.97; p.vy = p.vy * 0.97 + 0.06; p.life -= p.decay;
        if (p.life <= 0) { sparks.splice(i, 1); continue; }
        ctx.globalAlpha = p.life; ctx.fillStyle = p.color;
        ctx.beginPath(); ctx.arc(p.x, p.y, 3, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
      if ((shells.some(sh => !sh.done) || sparks.length) && frames < 600) requestAnimationFrame(tick);
      else cv.remove();
    })();
  }

  async function copyText(text) {
    try { await navigator.clipboard.writeText(text); return true; } catch (e) { /* fall back */ }
    try {
      const ta = document.createElement("textarea");
      ta.value = text; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select();
      const ok = document.execCommand("copy"); ta.remove(); return ok;
    } catch (e) { return false; }
  }
  function flash(btn, okText, ok) {
    const label = btn.dataset.label || (btn.dataset.label = btn.textContent);
    btn.textContent = ok ? okText : "Couldn't copy. Try again.";
    btn.classList.toggle("copied", ok);
    clearTimeout(btn._t);
    btn._t = setTimeout(() => { btn.textContent = label; btn.classList.remove("copied"); }, 2000);
  }
  function download(name, type, text) {
    const url = URL.createObjectURL(new Blob([text], { type }));
    const a = document.createElement("a");
    a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  // Small message at the bottom with an optional Undo (6 seconds).
  let toastTimer = null;
  function toast(text, undo) {
    const el = $("toast");
    el.innerHTML = "<span>" + esc(text) + "</span>" + (undo ? '<button type="button">Undo</button>' : "");
    el.hidden = false;
    const b = el.querySelector("button");
    if (b) b.onclick = () => { undo(); el.hidden = true; };
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.hidden = true; }, 6000);
  }

  /* =====================================================================
     2. PROGRESS TAB
     ===================================================================== */
  function renderProgressTab() {
    const m = M();
    $("welcomeCard").hidden = state.welcomed || m.doneCount() > 0;
    renderProgress(m); renderTimeLeft(m); renderAid(m); renderCounselor(m); renderNext(m);
    renderMeter(m); renderChips(); renderDeadline(m); renderTodayLine(m); renderAidSteps(m); renderAfter(m); renderEmailLang();
  }

  // "Today's plan: Math + Reasoning (40 min)" under the next-step card, linking to the Plan tab.
  function renderTodayLine(m) {
    const plan = C.buildPlan(m, planOpts());
    const d = C.planDay(plan, m.today);
    $("todayLine").hidden = !d;
    if (d) $("todayLine").innerHTML = "<strong>Today's plan:</strong> " + esc(d.items.map(i => i.name).join(" + ")) +
      " (" + esc(C.formatMinutes(d.total)) + ") <span>See plan →</span>";
  }

  function renderProgress(m) {
    const n = m.doneCount(), total = m.total, pct = Math.round((n / total) * 100);
    const autoN = C.REQUIRED.filter(s => m.isAuto(s.id)).length;
    $("progressText").textContent = n + " of " + total + " steps done" + (autoN ? " (" + autoN + " detected)" : "");
    $("progressPct").textContent = pct + "%";
    $("progressFill").style.width = pct + "%";
    $("progressFill").classList.toggle("complete", n === total);
    const bar = $("progressBar");
    bar.setAttribute("aria-valuemax", total); bar.setAttribute("aria-valuenow", n);
    bar.setAttribute("aria-valuetext", n + " of " + total + " steps done");
    const w = m.weekCount();
    $("momentum").hidden = !w || n === total;
    $("momentum").textContent = w === 1 ? "1 step done this week. Keep going!" : w + " steps done this week. Nice momentum!";
  }

  let shownMinutes = null, timeAnim = null;
  function renderTimeLeft(m) {
    const open = m.openSteps(), target = m.minutesLeft("mid");
    $("timeRange").textContent = open.length
      ? "range " + C.formatMinutes(m.minutesLeft("min")) + " – " + C.formatMinutes(m.minutesLeft("max"))
      : "All " + m.total + " steps are complete.";
    const paint = v => {
      $("timeLeft").textContent = Math.round(v) > 0 ? "About " + C.formatMinutes(v) + " of work left"
        : m.isDone("submit") ? "Nothing left to do." : "No work left. Just submit!";
    };
    cancelAnimationFrame(timeAnim);
    if (shownMinutes === null || reduceMotion) { shownMinutes = target; paint(target); return; }
    const from = shownMinutes, start = performance.now();
    const tick = now => {
      const p = Math.min(1, (now - start) / 500);
      shownMinutes = from + (target - from) * (1 - Math.pow(1 - p, 3));
      paint(p < 1 ? shownMinutes : target);
      if (p < 1) timeAnim = requestAnimationFrame(tick); else shownMinutes = target;
    };
    timeAnim = requestAnimationFrame(tick);
  }

  function renderAid(m) {
    const a = m.aidAlert();
    $("aidCard").hidden = !a;
    if (!a) return;
    $("aidTitle").textContent = "Financial aid (" + a.round.short + ") is due " +
      (a.days === 0 ? "today" : a.days === 1 ? "tomorrow" : "in " + a.days + " days") + ", on " + C.longDate(a.round.aid) + ".";
  }

  function renderCounselor(m) {
    const f = m.followUp();
    $("counselorCard").hidden = state.asked;
    $("followUpCard").hidden = !(f && f.due);
    $("counselorNote").hidden = !state.asked || !!(f && f.due);
    if (f && f.due) $("followUpTitle").textContent = "You asked your counselor " + f.days + " days ago. Time to follow up.";
    $("counselorNoteText").textContent = m.isDone("academic") ? "Counselor asked and Academic Performance is done."
      : f ? "Counselor asked " + (f.days === 0 ? "today" : f.days === 1 ? "yesterday" : f.days + " days ago") + ". I'll remind you to follow up after " + D.FOLLOW_UP_DAYS + " days."
      : "Counselor asked. Follow up if nothing arrives.";
  }

  let lastNextKey = null;
  function renderNext(m) {
    const next = m.nextStep();
    const card = $("nextCard"), title = $("nextTitle"), why = $("nextWhy"), note = $("nextNote"), btn = $("nextBtn");
    let key, prep = [];
    card.classList.remove("celebrate");
    $("celebrateArt").setAttribute("hidden", "");
    $("nextEyebrow").textContent = "Your next step"; $("nextTime").textContent = ""; $("nextCopyEmail").hidden = true;
    note.hidden = true; btn.hidden = false; $("nextOpen").hidden = false;

    if (next.kind === "done") {
      key = "done";
      const r = m.round();
      card.classList.add("celebrate");
      $("celebrateArt").removeAttribute("hidden");
      $("nextEyebrow").textContent = "All done";
      title.textContent = "Application submitted!";
      why.textContent = "Well done. Here's what happens next.";
      btn.hidden = true; $("nextOpen").hidden = true;
    } else if (next.kind === "counselor") {
      key = "counselor";
      title.textContent = "Email your counselor";
      $("nextTime").textContent = "5 min";
      why.textContent = next.why + " Copy the ready-made email, send it, then tick this off.";
      $("nextCopyEmail").hidden = false;
      btn.textContent = "I emailed my counselor";
      btn.setAttribute("aria-label", "Mark counselor email done");
      $("nextOpen").hidden = true;
    } else if (next.kind === "step") {
      key = "step-" + next.step.id;
      title.textContent = next.step.name;
      $("nextTime").textContent = next.step.max >= 60 ? C.formatMinutes(next.step.min) + "–" + C.formatMinutes(next.step.max) : C.rangeText(next.step);
      why.textContent = next.why + " " + next.step.desc;
      if (next.note) { note.textContent = next.note; note.hidden = false; }
      prep = (next.step.type === "timed" ? D.PREP.timed : []).concat(D.PREP[next.step.id] || D.PREP[next.step.type === "verify" ? "verify" : ""] || []);
      btn.textContent = "Mark done";
      btn.setAttribute("aria-label", "Mark " + next.step.name + " done");
    } else {
      key = "none";
      $("nextEyebrow").textContent = "With the time you have";
      title.textContent = "Not enough time for a full step.";
      why.textContent = m.isDone("accomplishments")
        ? "Use it to review what you've already finished."
        : "Use it to list possible accomplishments and gather links or files for them.";
      btn.hidden = true;
    }
    $("nextPrep").hidden = !prep.length;
    $("nextPrepList").innerHTML = prep.map(p => "<li>" + esc(p) + "</li>").join("");

    if (lastNextKey !== null && key !== lastNextKey && !reduceMotion) {
      card.classList.remove("swap"); void card.offsetWidth; card.classList.add("swap");
      if (key === "done") burstConfetti(card);
    }
    lastNextKey = key;
  }

  function burstConfetti(container) {
    const colors = ["#ffffff", "#f0b91e", "#f0871e", "#b4d200", "#f0ebe6"];
    for (let i = 0; i < 28; i++) {
      const c = document.createElement("span");
      c.className = "confetti";
      c.style.left = (5 + Math.random() * 90) + "%";
      c.style.background = colors[i % colors.length];
      c.style.setProperty("--dx", (Math.random() * 80 - 40) + "px");
      c.style.setProperty("--rot", (Math.random() * 720 - 360) + "deg");
      c.style.animationDelay = (Math.random() * 0.25) + "s";
      container.appendChild(c);
      setTimeout(() => c.remove(), 1900);
    }
  }

  function renderEmailLang() {
    document.querySelectorAll("[data-elang]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.elang === state.emailLang)));
  }

  function renderAfter(m) {
    const r = m.round(), show = m.isDone("submit") && !!r;
    $("afterCard").hidden = !show;
    if (!show) return;
    const items = [
      ["Within 24 hours", "A confirmation email from Minerva. Not there? Check spam, then email admissions@minerva.edu from the address you applied with."],
      !m.isDone("financialAid") && C.daysBetween(m.today, r.aid) >= 0 ? ["By " + C.longDate(r.aid), "Financial aid application (CSS Profile, questionnaire, documents), if you need aid. You can't apply after your decision."] : null,
      ["By " + C.longDate(r.decisions), "Your admissions decision. If you applied for aid, the aid decision comes with it."],
      ["If you're admitted", "Enroll by " + C.longDate(D.ENROLLMENT_DEADLINE) + " (the deadline for all rounds) by paying the $500 enrollment deposit. Binding Early Action applicants have 10 days."],
    ].filter(Boolean);
    $("afterList").innerHTML = items.map(([when, what]) => "<li><strong>" + esc(when) + "</strong><span>" + esc(what) + "</span></li>").join("");
  }

  function renderAidSteps(m) {
    const card = $("aidSteps");
    card.hidden = m.isDone("submit") && m.isDone("financialAid");
    const r = m.round();
    const n = D.AID_STEPS.filter(a => state.aidSteps[a.id]).length;
    $("aidCount").textContent = n ? n + " of 3" : (r ? "due " + C.longDate(r.aid) : "");
    D.AID_STEPS.forEach(a => { const box = document.querySelector('[data-aid="' + a.id + '"]'); if (box) box.checked = !!state.aidSteps[a.id]; });
  }

  function placeMeter(m) {
    const next = m.nextStep(), card = $("meterCard");
    const wantTop = next.kind === "step" && next.step.id === "accomplishments";
    const anchor = wantTop ? $("todayLine") : $("aidSteps");
    if (card.previousElementSibling !== anchor) anchor.after(card);
  }

  function renderMeter(m) {
    placeMeter(m);
    const show = m.isDone("part1") && !m.isDone("closePart3");
    $("meterCard").hidden = !show;
    if (!show) return;
    const detected = Number.isInteger(counts.accomplishments);
    const n = detected ? counts.accomplishments : state.accomplishments;
    $("accMinus").hidden = $("accPlus").hidden = detected;
    $("accDetected").hidden = !detected;
    $("accMeter").innerHTML = [1, 2, 3, 4, 5, 6].map(i =>
      '<span class="seg' + (i <= n ? " on" : "") + (i === 3 ? " min" : "") + '"></span>').join("");
    $("accMeter").setAttribute("aria-valuenow", n);
    $("accMeter").setAttribute("aria-valuetext", D.ACCOMPLISHMENT_LABELS[n]);
    $("accLabel").textContent = D.ACCOMPLISHMENT_LABELS[n];
    $("accMinus").disabled = n === 0; $("accPlus").disabled = n === 6;
    $("accTip").textContent = n < 3 ? "Minerva needs at least 3 (up to 6). Its tips suggest 3 or 4 strong ones. Draft your strongest three first."
      : n < 6 ? (m.isDone("accomplishments") ? "Enough to close Part 3. Add more only if they are strong (up to 6)." : "You have the minimum. Minerva's tips suggest 3 or 4 strong ones; you can add up to 6.")
      : "Perfect. Read them over once more, then close Part 3.";
  }

  function renderChips() {
    document.querySelectorAll("#timeChips .chip").forEach(chip =>
      chip.setAttribute("aria-pressed", String(Number(chip.dataset.minutes) === state.time)));
    $("timeAssume").hidden = state.time !== null;
  }

  function renderDeadline(m) {
    const r = m.round();
    const sel = $("roundSelect");
    sel.innerHTML = D.DEADLINES.map(x => {
      const closed = C.daysBetween(m.today, x.admissions) < 0;
      return '<option value="' + x.id + '"' + (closed ? " disabled" : "") + (r && r.id === x.id ? " selected" : "") + ">" +
        esc(x.round + " (" + C.shortDate(x.admissions).replace(/, \d{4}$/, "") + ")" + (closed ? ", closed" : "")) + "</option>";
    }).join("");
    document.querySelector(".deadline").classList.remove("urgent"); $("deadlineUrgent").hidden = true; $("roundChange").hidden = true;
    if (!r) {
      $("deadlineMain").textContent = "All application deadlines for this cycle have passed.";
      $("deadlineSub").textContent = "Check minerva.edu/apply for next year's dates.";
      return;
    }
    $("timeBlock").hidden = m.isDone("submit");
    sel.closest("label").hidden = m.isDone("submit");
    $("roundChange").hidden = m.isDone("submit") || !r;
    $("workshopLink").hidden = m.isDone("submit");
    if (m.isDone("submit")) {
      $("deadlineMain").innerHTML = "Submitted for <strong>" + esc(r.round) + "</strong>.";
      $("deadlineSub").textContent = "Decision by " + C.longDate(r.decisions) + ".";
      return;
    }
    const d = C.daysBetween(m.today, r.admissions);
    const left = d === 0 ? "due today" : d + (d === 1 ? " day" : " days") + " left";
    const urgent = d <= 7;
    document.querySelector(".deadline").classList.toggle("urgent", urgent);
    $("deadlineUrgent").hidden = !urgent;
    if (urgent) $("deadlineUrgent").textContent = (d <= 1 ? "Final stretch. " : "Less than a week left. ") +
      "Try not to leave everything to the last evening, in case your computer or internet has a problem.";
    $("deadlineMain").innerHTML = esc(r.round) + ": <strong>" + left + "</strong> (" + esc(C.longDate(r.admissions)) + ")";
    $("deadlineSub").textContent = "Financial aid due " + C.longDate(r.aid) + " (midnight Pacific). Decision by " + C.longDate(r.decisions) + "." +
      (m.roundChoiceExpired() ? " Your earlier round has closed, so I moved you to this one." : "");
  }

  /* =====================================================================
     3. CHECKLIST
     ===================================================================== */
  function buildChecklist() {
    const items = [];
    let group = null;
    D.STEPS.forEach(s => {
      if (s.group !== group) {
        group = s.group;
        items.push('<p class="check-group">' + (group === "Official Documents" ? "Official Documents &amp; Information" : esc(group)) + "</p>");
      }
      if (s.id === "academic") {
        items.push('<div class="check-row"><label class="check" data-row="asked"><input type="checkbox" data-asked> <span>I asked my school counselor to send my academic records</span></label></div>');
      }
      const prep = (s.type === "timed" ? D.PREP.timed : []).concat(D.PREP[s.id] || (s.type === "verify" ? D.PREP.verify : []));
      items.push('<div class="check-row" data-row="' + s.id + '">' +
        '<label class="check"><input type="checkbox" data-step="' + s.id + '"> <span>' + esc(s.name) +
        "<small>" + D.TYPE_LABEL[s.type] + " · " + C.rangeText(s) + '<em class="auto-tag" hidden> · detected on page</em><em class="done-tag" hidden></em><em class="lock-tag" hidden></em></small></span></label>' +
        '<button class="info-btn" type="button" aria-expanded="false" aria-controls="info-' + s.id + '" aria-label="About ' + esc(s.short) + '">ⓘ</button>' +
        '<div class="check-info" id="info-' + s.id + '" hidden><p>' + esc(s.desc) + "</p>" +
        (prep.length ? "<ul>" + prep.map(p => "<li>" + esc(p) + "</li>").join("") + "</ul>" : "") + "</div></div>");
    });
    $("checklistItems").innerHTML = items.join("");

    $("checklistItems").addEventListener("change", e => {
      const box = e.target;
      if (box.hasAttribute("data-asked")) C.setAsked(state, box.checked, today());
      else if (box.dataset.step) C.setStepDone(state, auto, box.dataset.step, box.checked, today());
      update();
    });
    $("checklistItems").addEventListener("click", e => {
      const b = e.target.closest(".info-btn");
      if (!b) return;
      const panel = $(b.getAttribute("aria-controls"));
      panel.hidden = !panel.hidden;
      b.setAttribute("aria-expanded", String(!panel.hidden));
    });
  }

  function renderChecklist() {
    const m = M();
    D.STEPS.forEach(s => {
      const box = document.querySelector('[data-step="' + s.id + '"]');
      const row = box.closest(".check-row");
      const locked = m.isLocked(s) && !m.isDone(s.id);
      box.checked = m.isDone(s.id);
      box.disabled = locked;
      row.classList.toggle("locked", locked);
      row.querySelector(".auto-tag").hidden = !m.isAuto(s.id);
      const doneText = C.doneLabel(state, auto, s.id);
      const dt = row.querySelector(".done-tag");
      dt.hidden = !doneText;
      dt.textContent = doneText ? " · " + doneText : "";
      const lt = row.querySelector(".lock-tag");
      lt.hidden = !locked;
      lt.textContent = !locked ? "" : m.isDone("part1") ? " · " + m.lockReason(s).replace("Needs: ", "needs ") : " · after Part 1";
      row.title = m.isAuto(s.id) ? "Detected on the application page (" + auto[s.id].signal + ")" : "";
    });
    document.querySelector("[data-asked]").checked = state.asked;
  }

  /* =====================================================================
     4. PLAN TAB
     ===================================================================== */
  const DAY_ORDER = [1, 2, 3, 4, 5, 6, 0];   // show Monday first
  const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  let currentPlan = null;

  function planOpts() { return { minutes: state.plan.minutes, days: state.plan.days, finishEarly: state.plan.finishEarly, offDates: state.plan.offDates }; }

  function renderPlanAidNote(m) {
    const r = m.round(), show = !!r && !m.isDone("financialAid") && C.daysBetween(m.today, r.aid) >= 0;
    $("planAidNote").hidden = !show;
    if (show) $("planAidNote").innerHTML = "<strong>Applying for financial aid?</strong> It isn't in this plan. Do its 3 steps by " + esc(C.longDate(r.aid)) +
      ' (midnight Pacific). <button class="link-btn" type="button" id="planAidLink">See the steps</button>';
  }

  function renderPlan() {
    document.querySelectorAll("#planMinutes .chip").forEach(c => c.setAttribute("aria-pressed", String(Number(c.dataset.minutes) === state.plan.minutes)));
    document.querySelectorAll("#planDays .chip").forEach(c => c.setAttribute("aria-pressed", String(!!state.plan.days[Number(c.dataset.day)])));
    $("planEarly").checked = state.plan.finishEarly;
    const offs = state.plan.offDates.filter(d => d >= today());
    $("offDateList").innerHTML = offs.map(d => '<li><span>' + esc(C.dayLabel(d)) + '</span><button class="link-btn" type="button" data-off="' + esc(d) +
      '" aria-label="Remove day off ' + esc(C.dayLabel(d)) + '">Remove</button></li>').join("");
    $("offDateList").hidden = !offs.length;
    $("offDateInput").min = today();
    $("remindOn").checked = state.reminder.on;
    $("remindTime").value = state.reminder.time;
    $("remindTimeRow").classList.toggle("off", !state.reminder.on);
    renderPlanAidNote(M());

    const m = M();
    const plan = currentPlan = C.buildPlan(m, planOpts());
    const sum = $("planSummary");
    sum.classList.remove("ok", "warn");
    if (!plan.days.length) {
      sum.innerHTML = "<strong>Nothing left to plan.</strong> " + (m.isDone("submit") ? "Your application is submitted." : "Everything is ticked.");
      sum.classList.add("ok");
    } else if (!plan.round) {
      sum.innerHTML = "<strong>" + plan.days.length + " study days</strong>, finishing " + esc(C.dayLabel(plan.finish)) + ". No open deadline this cycle.";
    } else if (plan.fits) {
      sum.classList.add("ok");
      sum.innerHTML = "<strong>Done by " + esc(C.dayLabel(plan.finish)) + "</strong><br><span class=\"plan-sum-sub\">" + plan.days.length + " study days · " +
        plan.spareDays + " day" + (plan.spareDays === 1 ? "" : "s") + " before the " + esc(C.longDate(plan.round.admissions)) + " deadline</span>";
    } else {
      sum.classList.add("warn");
      const sug = C.suggestMinutes(m, planOpts());
      const next = D.DEADLINES.find(x => x.admissions > plan.round.admissions && C.daysBetween(m.today, x.admissions) >= 0);
      sum.innerHTML = "<strong>This plan ends " + esc(C.dayLabel(plan.finish)) + ", after your target of " + esc(C.dayLabel(plan.target)) + ".</strong> " +
        (sug ? "Try <button class='inline-btn' data-suggest='" + sug + "'>" + C.formatMinutes(sug) + " a day</button> or add more days."
             : "Even 3 hours a day won't fit before " + esc(C.longDate(plan.round.admissions)) + "." +
               (next ? " Consider " + esc(next.round) + " (" + esc(C.longDate(next.admissions)) + ")." : ""));
    }
    const lockedIn = id => id !== "counselor" && m.isLocked(C.stepById(id));
    $("planList").innerHTML = plan.days.map(d => {
      const isToday = d.date === m.today;
      return '<li class="plan-day' + (isToday ? " today" : "") + '"><div class="plan-date"><strong>' + (isToday ? "Today" : esc(C.dayLabel(d.date))) +
        "</strong><span>" + esc(C.formatMinutes(d.total)) + "</span></div><ul>" +
        d.items.map(i => {
          const tickable = !i.part || i.lastPart;   // only the last Accomplishments sitting ticks the step
          const label = tickable
            ? '<label' + (lockedIn(i.id) ? ' class="locked" title="' + esc(m.lockReason(C.stepById(i.id))) + '"' : "") + '><input type="checkbox" data-plan-step="' +
              esc(i.id) + '"' + (lockedIn(i.id) ? " disabled" : "") + "> " + esc(i.name) + "</label>"
            : "<span class=\"plan-name\">" + esc(i.name) + "</span>";
          return "<li" + (i.over ? ' class="over" title="Longer than your daily time. Timed challenges can\'t be split."' : "") + ">" +
            label + " <span>" + esc(C.itemTime(i)) + "</span></li>";
        }).join("") + "</ul></li>";
    }).join("");
    $("planActions").hidden = !plan.days.length;
    // Keep the tab short: the next 3 study days, the rest behind "Show all".
    const extra = plan.days.length - 3;
    $("planList").classList.toggle("all", planShowAll);
    $("planMore").hidden = extra <= 0;
    if (extra > 0) $("planMore").textContent = planShowAll ? "Show less" : "Show all " + plan.days.length + " days";
    // "Mon–Sat" instead of "Mon, Tue, Wed, Thu, Fri, Sat"
    const runs = []; DAY_ORDER.forEach((d, i) => { if (!state.plan.days[d]) return;
      const last = runs[runs.length - 1]; if (last && last.end === i - 1) last.end = i; else runs.push({ start: i, end: i }); });
    const on = runs.map(r => r.end - r.start >= 2 ? DAY_NAMES[DAY_ORDER[r.start]] + "–" + DAY_NAMES[DAY_ORDER[r.end]]
      : DAY_ORDER.slice(r.start, r.end + 1).map(d => DAY_NAMES[d]).join(", "));
    const offN = state.plan.offDates.filter(d => d >= today()).length;
    $("planSettingsSum").textContent = C.formatMinutes(state.plan.minutes) + " a day · " + (state.plan.days.every(Boolean) ? "every day" : on.join(", ")) +
      (offN ? " · " + offN + " day" + (offN === 1 ? "" : "s") + " off" : "") + (state.reminder.on ? " · reminder " + state.reminder.time : "");
  }
  let planShowAll = false;

  /* =====================================================================
     5. TRUST TAB
     ===================================================================== */
  let factTopic = "all";
  function renderFacts(query) {
    const q = (query || "").trim().toLowerCase();
    const words = q.split(/\s+/).filter(Boolean);
    const topic = D.FACT_TOPICS.find(t => t.id === factTopic);
    const list = D.FACTS.filter(f => {
      if (!q && topic && !topic.ids.includes(f.id)) return false;     // a search looks through every topic
      const hay = (f.q + " " + f.a + " " + f.tags).toLowerCase();
      return words.every(w => hay.includes(w));
    });
    const open = q ? list.length <= 3 : false;                         // a narrow search opens its answers
    $("factList").innerHTML = list.map(f =>
      '<details class="card fact"' + (open ? " open" : "") + '><summary class="card-q">' + esc(f.q) + "</summary><p>" + esc(f.a) + '</p><ul class="sources">' +
      f.sources.map(s => '<li><a class="text-link" href="' + esc(s.url) + '" target="_blank" rel="noopener">' + esc(s.label) + "</a>" +
        (s.independent ? ' <span class="badge">Independent source</span>' : "") + "</li>").join("") +
      '</ul><p class="checked">Checked ' + esc(C.shortDate(D.CHECKED_ON)) + " on the official page</p></details>").join("") ||
      '<div class="card no-source"><p><strong>No sourced answer for that yet.</strong> Buddy only answers when an official page backs it up, so it won\'t guess.</p>' +
      '<p class="card-small">Try another word, ask <a href="mailto:admissions@minerva.edu">admissions@minerva.edu</a>, or <a href="' + D.SOURCES.issues + encodeURIComponent(q) + '" target="_blank" rel="noopener">suggest this question</a>.</p></div>';
    $("factCount").textContent = q ? list.length + " of " + D.FACTS.length + " answers"
      : (topic ? list.length + " answers about " + topic.label.toLowerCase().replace("?", "") : D.FACTS.length + " answers, each with its official source") + ". Tap a question to see the answer.";
    $("factTopics").querySelectorAll(".chip").forEach(c => c.setAttribute("aria-pressed", String(!q && c.dataset.topic === factTopic)));
  }

  function renderDatesTable() {
    const t = today();
    const md = iso => C.shortDate(iso).replace(/, \d{4}$/, "");     // "Jan 5" (the year is in the card title)
    const rows = D.DEADLINES.map(r => {
      const closed = C.daysBetween(t, r.admissions) < 0;
      return "<tr" + (closed ? ' class="closed"' : "") + "><td>" + esc(r.short) + (r.note ? "<small>" + esc(r.note) + "</small>" : "") + "</td><td>" +
        esc(md(r.admissions)) + "</td><td>" + esc(md(r.aid)) + "</td><td>" + esc(md(r.decisions)) + "</td></tr>";
    }).join("");
    $("datesTable").innerHTML = "<thead><tr><th scope='col'>Round</th><th scope='col'>Apply by</th><th scope='col'>Aid by</th><th scope='col'>Decision by</th></tr></thead><tbody>" + rows + "</tbody>";
    $("datesNote").innerHTML = 'Early Action dates were in 2026, the rest are in 2027. Aid is due by midnight US Pacific Time. Enrollment deadline: ' + esc(C.longDateYear(D.ENROLLMENT_DEADLINE)) +
      '. <a class="text-link" href="' + D.SOURCES.apply + '" target="_blank" rel="noopener">Source: minerva.edu/apply</a>';
  }

  /* =====================================================================
     6. EVENTS AND START-UP
     ===================================================================== */
  function bind() {
    // Tabs (click + arrow keys)
    const tabs = [$("tabBtnProgress"), $("tabBtnPlan"), $("tabBtnTrust"), $("tabBtnAsk")];
    const selectTab = tab => tabs.forEach(t => {
      const on = t === tab;
      t.setAttribute("aria-selected", String(on)); t.tabIndex = on ? 0 : -1;
      $(t.getAttribute("aria-controls")).hidden = !on;
    });
    window.showTab = id => selectTab($(id));
    tabs.forEach((t, i) => {
      t.addEventListener("click", () => selectTab(t));
      t.addEventListener("keydown", e => {
        const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
        if (!step) return;
        const other = tabs[(i + step + tabs.length) % tabs.length];
        selectTab(other); other.focus();
      });
    });

    // Right-now time chips (click again to clear)
    $("timeChips").innerHTML = D.TIME_CHOICES.map(c =>
      '<button class="chip" type="button" aria-pressed="false" data-minutes="' + c.minutes + '">' + c.label + "</button>").join("");
    $("timeChips").addEventListener("click", e => {
      const chip = e.target.closest(".chip"); if (!chip) return;
      const v = Number(chip.dataset.minutes);
      state.time = state.time === v ? null : v; update();
    });

    $("nextBtn").addEventListener("click", () => {
      const next = M().nextStep();
      const before = JSON.stringify(state);
      if (next.kind === "step") C.setStepDone(state, auto, next.step.id, true, today());
      else if (next.kind === "counselor") C.setAsked(state, true, today());
      update();
      toast((next.kind === "step" ? next.step.short : "Counselor email") + " marked done.", () => { state = C.normalizeState(JSON.parse(before)); update(); });
      if ($("nextBtn").hidden) $("nextCard").focus();
    });

    $("copyEmailBtn").addEventListener("click", async e => flash(e.currentTarget, "Copied!", await copyText(C.counselorEmail(M().round(), state.emailLang))));
    $("roundChange").addEventListener("click", () => {
      const open = $("roundPick").classList.toggle("collapsed") === false;
      $("roundChange").setAttribute("aria-expanded", String(open));
      $("roundChange").textContent = open ? "done" : "change";
      if (open) $("roundSelect").focus();
    });
    $("nextCopyEmail").addEventListener("click", async e => flash(e.currentTarget, "Copied! Paste it in an email", await copyText(C.counselorEmail(M().round(), state.emailLang))));
    document.querySelectorAll(".email-lang").forEach(g => g.addEventListener("click", e => {
      const b = e.target.closest("[data-elang]"); if (!b) return;
      state.emailLang = b.dataset.elang; update();
    }));
    $("copyFollowUpBtn").addEventListener("click", async e => {
      const f = M().followUp();
      const ok = await copyText(C.followUpEmail(M().round(), f ? f.days : 7, state.emailLang));
      flash(e.currentTarget, "Copied!", ok);
      if (ok) { state.askedOn = today(); update(); }      // restart the follow-up clock
    });
    $("aidDoneBtn").addEventListener("click", () => { C.setStepDone(state, auto, "financialAid", true, today()); update(); });

    $("accMinus").addEventListener("click", () => { state.accomplishments = Math.max(0, state.accomplishments - 1); update(); });
    $("accPlus").addEventListener("click", () => { state.accomplishments = Math.min(6, state.accomplishments + 1); update(); });

    $("roundSelect").addEventListener("change", e => { state.round = e.target.value; update(); });

    // Description check: reads the textarea only, never saves it
    const runCheck = () => {
      const r = C.checkDescription($("descText").value);
      $("descCount").textContent = r.length + " / 500 characters";
      $("descCount").classList.toggle("over", r.left < 0);
      $("descResults").innerHTML = r.length ? r.checks.map(c =>
        '<li class="' + (c.ok ? "ok" : c.hard ? "bad" : "warn") + '">' + (c.ok ? "✓ " : c.hard ? "✗ " : "• ") + esc(c.label) + "</li>").join("") : "";
    };
    $("descText").addEventListener("input", runCheck);
    $("descClear").addEventListener("click", () => { $("descText").value = ""; runCheck(); $("descText").focus(); });

    $("welcomeBtn").addEventListener("click", () => { state.welcomed = true; update(); });
    $("shareLinkBtn").addEventListener("click", async () => {
      const url = D.SOURCES.webApp + "#view=" + C.shareCode(state, today());
      const ok = await copyText(url);
      $("toolsMsg").textContent = ok ? "Link copied. Anyone with it sees which steps are done (nothing else), as of today." : "Couldn't copy. Try again.";
    });
    $("shareBtn").addEventListener("click", async () => {
      const ok = await copyText(C.progressSummary(M()));
      $("toolsMsg").textContent = ok ? "Copied. Paste it in a message to your counselor, mentor or family." : "Couldn't copy. Try again.";
    });

    // Backup / restore / reset
    $("exportBtn").addEventListener("click", () => {
      download("application-buddy-backup-" + today() + ".json", "application/json", C.exportBackup(state, auto));
      $("toolsMsg").textContent = "Backup downloaded. It holds ticks and settings only.";
    });
    $("importBtn").addEventListener("click", () => $("importFile").click());
    $("importFile").addEventListener("change", async e => {
      const file = e.target.files[0]; e.target.value = "";
      if (!file) return;
      try {
        const back = C.importBackup(await file.text());
        state = back.state; auto = back.auto; update();
        $("toolsMsg").textContent = "Restored: " + M().doneCount() + " of " + C.REQUIRED.length + " steps done.";
      } catch (err) { $("toolsMsg").textContent = err.message; }
    });
    $("resetBtn").addEventListener("click", e => {
      const b = e.currentTarget;
      if (!b.classList.contains("confirm")) {          // two clicks, so a slip can't wipe progress
        b.classList.add("confirm"); b.textContent = "Click again to erase everything";
        clearTimeout(b._t); b._t = setTimeout(() => { b.classList.remove("confirm"); b.textContent = "Reset my progress"; }, 4000);
        return;
      }
      clearTimeout(b._t); b.classList.remove("confirm"); b.textContent = "Reset my progress";
      state = C.freshState(); auto = {}; counts = {};
      try { chrome.storage.local.set({ [COUNT_KEY]: {} }); } catch (err) { /* ignore */ }
      update();
      $("toolsMsg").textContent = "Progress reset.";
    });

    // Plan tab
    $("planMinutes").innerHTML = D.PLAN_CHOICES.map(v =>
      '<button class="chip" type="button" aria-pressed="false" data-minutes="' + v + '">' + C.formatMinutes(v) + "</button>").join("");
    $("planMinutes").addEventListener("click", e => {
      const c = e.target.closest(".chip"); if (!c) return;
      state.plan.minutes = Number(c.dataset.minutes); update();
    });
    $("planDays").innerHTML = DAY_ORDER.map(d =>
      '<button class="chip" type="button" aria-pressed="false" data-day="' + d + '">' + DAY_NAMES[d] + "</button>").join("");
    $("planDays").addEventListener("click", e => {
      const c = e.target.closest(".chip"); if (!c) return;
      const d = Number(c.dataset.day), days = state.plan.days.slice();
      days[d] = !days[d];
      if (!days.some(Boolean)) return;                // keep at least one day
      state.plan.days = days; update();
    });
    $("planEarly").addEventListener("change", e => { state.plan.finishEarly = e.target.checked; update(); });
    $("offDateAdd").addEventListener("click", () => {
      const why = C.addOffDate(state, $("offDateInput").value, today());
      $("offDateMsg").textContent = why;
      if (!why) { $("offDateInput").value = ""; update(); }
    });
    $("offDateList").addEventListener("click", e => {
      const b = e.target.closest("[data-off]"); if (!b) return;
      C.removeOffDate(state, b.dataset.off); $("offDateMsg").textContent = ""; update();
    });
    $("remindOn").addEventListener("change", e => { state.reminder.on = e.target.checked; update(); });
    $("remindTime").addEventListener("change", e => {
      if (/^\d{2}:\d{2}$/.test(e.target.value)) { state.reminder.time = e.target.value; update(); }
    });
    $("todayLine").addEventListener("click", () => window.showTab("tabBtnPlan"));
    $("planAidNote").addEventListener("click", e => {
      if (!e.target.closest("#planAidLink")) return;
      window.showTab("tabBtnProgress"); $("aidSteps").open = true;
      $("aidSteps").scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
    });
    $("planList").addEventListener("change", e => {
      const id = e.target.dataset.planStep; if (!id) return;
      const before = JSON.stringify(state);
      if (id === "counselor") C.setAsked(state, true, today()); else C.setStepDone(state, auto, id, true, today());
      update();
      toast("Nice. " + (id === "counselor" ? "Counselor email" : C.stepById(id).short) + " done.", () => { state = C.normalizeState(JSON.parse(before)); update(); });
    });
    $("planMore").addEventListener("click", () => { planShowAll = !planShowAll; renderPlan(); });
    $("planSummary").addEventListener("click", e => {
      const b = e.target.closest("[data-suggest]"); if (!b) return;
      state.plan.minutes = Number(b.dataset.suggest); update();
    });
    $("icsBtn").addEventListener("click", () => {
      if (currentPlan) download("minerva-application-plan.ics", "text/calendar", C.planToICS(currentPlan));
    });
    $("copyPlanBtn").addEventListener("click", async e => { if (currentPlan) flash(e.currentTarget, "Copied!", await copyText(C.planToText(currentPlan))); });

    // Ask tab (on-device; text is never saved)
    let askMode = "auto";
    const TRY = ["Is there an application fee?", "Do I need the SAT or ACT?", "Can I apply on my phone?",
      "I worked 15 hours a week at a bakery for two years to help my family pay rent."];
    $("askTry").innerHTML = '<p class="muted small">Try:</p>' + TRY.map(t => '<button class="link-btn ask-try-btn" type="button">' + esc(t) + "</button>").join("");
    $("askTry").addEventListener("click", e => { const b = e.target.closest(".ask-try-btn"); if (!b) return; $("askInput").value = b.textContent; askNow(); });
    document.querySelector(".ask-modes").addEventListener("click", e => {
      const c = e.target.closest("[data-ask-mode]"); if (!c) return;
      askMode = c.dataset.askMode;
      document.querySelectorAll("[data-ask-mode]").forEach(x => x.setAttribute("aria-pressed", String(x === c)));
      $("askInput").placeholder = askMode === "accomplishment" ? "Paste one accomplishment: what you did, your role, and any numbers…"
        : askMode === "question" ? "e.g. Can international students get financial aid?" : "e.g. Do I need the SAT?  or  I volunteer at an animal shelter every weekend…";
    });
    $("askForm").addEventListener("submit", e => { e.preventDefault(); askNow(); });
    $("askInput").addEventListener("keydown", e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); askNow(); } });
    $("askClear").addEventListener("click", () => { $("askLog").innerHTML = ""; $("askInput").value = ""; $("askTry").hidden = false; $("askInput").focus(); });
    function askNow() {
      const text = $("askInput").value.trim(); if (!text) return;
      const r = C.askBuddy(text, askMode);
      const you = '<div class="ask-msg you"><p>' + esc(text) + "</p></div>";
      let html = "";
      if (r.kind === "answer") {
        const top = r.matches[0], rel = r.matches.slice(1).filter(x => x.score >= top.score * 0.75);
        html = '<p class="ask-q">' + esc(top.fact.q) + "</p><p>" + esc(top.fact.a) + '</p><ul class="sources">' +
          top.fact.sources.map(x => '<li><a class="text-link" href="' + esc(x.url) + '" target="_blank" rel="noopener">' + esc(x.label) + "</a></li>").join("") + "</ul>" +
          (rel.length ? '<p class="muted small">Related: ' + rel.map(x => '<button class="link-btn ask-rel" type="button">' + esc(x.fact.q) + "</button>").join(" · ") + "</p>" : "");
      } else if (r.kind === "none") {
        html = "<p><strong>I don't have a sourced answer for that.</strong> Buddy only answers from Minerva's official pages, so it won't guess.</p>" +
          '<p class="muted small">Try other words, look in <button class="link-btn" type="button" data-go-qa>Q&amp;A</button>, or ask <a href="mailto:admissions@minerva.edu">admissions@minerva.edu</a>. ' +
          "Describing an accomplishment? Choose <strong>Sort my accomplishment</strong> above.</p>";
      } else if (r.kind === "accomplishment") {
        const cats = r.categories;
        html = (cats.length
          ? '<p class="ask-q">Sounds like: ' + cats.map(c => '<span class="ask-cat">' + esc(c.cat.label) + "</span>").join(" ") + "</p>" +
            '<p class="muted small">Because you mentioned ' + esc([...new Set(cats.flatMap(c => c.hits.map(h => h.trim())))].slice(0, 4).map(h => '"' + h + '"').join(", ")) + ".</p>"
          : '<p class="ask-q">I couldn\'t tell which kind of accomplishment this is.</p><p class="muted small">Say what you did and your role, like "I led…", "I worked…", "I built…". Minerva counts jobs, family responsibilities, leadership, projects, competitions, research, art, volunteering, programs and overcoming obstacles.</p>') +
          (r.classwork ? '<p class="ask-warn">This sounds like regular classwork (grades, valedictorian, exam scores). Minerva asks you not to list that: it sees your grades in your transcript.</p>' : "") +
          (cats[0] ? "<p><strong>Make it strong. Answer these:</strong></p><ul>" + cats[0].cat.ask.map(q => "<li>" + esc(q) + "</li>").join("") + "</ul>" +
            "<p><strong>Good evidence:</strong> " + esc(cats[0].cat.good) + "</p><p><strong>Weak evidence:</strong> " + esc(cats[0].cat.weak) + "</p>" +
            "<p>" + esc(D.ACC_GUIDE.contact) + "</p>" : "") +
          '<p class="muted small">Description check: ' + r.check.checks.map(c => (c.ok ? "✓ " : "• ") + esc(c.label)).join(" · ") + ".</p>" +
          '<p class="muted small">Based on Minerva\'s advice: <a class="text-link" href="' + D.SOURCES.accTips + '" target="_blank" rel="noopener">4 tips</a> · ' +
          '<a class="text-link" href="' + D.SOURCES.accExamples + '" target="_blank" rel="noopener">good vs. weak examples</a>. Category is Buddy\'s guess; Minerva doesn\'t ask you to pick one.</p>';
      }
      $("askLog").insertAdjacentHTML("beforeend", you + '<div class="ask-msg buddy">' + html + "</div>");
      $("askInput").value = ""; $("askTry").hidden = true;
      const last = $("askLog").lastElementChild; if (last && last.scrollIntoView) last.scrollIntoView({ block: "nearest", behavior: reduceMotion ? "auto" : "smooth" });
    }
    $("askLog").addEventListener("click", e => {
      const rel = e.target.closest(".ask-rel"); if (rel) { $("askInput").value = rel.textContent; const prev = askMode; askMode = "question"; askNow(); askMode = prev; return; }
      if (e.target.closest("[data-go-qa]")) window.showTab("tabBtnTrust");
    });

    // Trust tab
    $("aidList").innerHTML = D.AID_STEPS.map(a =>
      '<li><label class="check"><input type="checkbox" data-aid="' + a.id + '"> <span><strong>' + esc(a.name) + "</strong><br><small>" + esc(a.detail) +
      ' <a class="text-link" href="' + esc(a.link.url) + '" target="_blank" rel="noopener">' + esc(a.link.label) + "</a></small></span></label></li>").join("");
    $("aidList").addEventListener("change", e => {
      const id = e.target.dataset.aid; if (!id) return;
      if (e.target.checked) state.aidSteps[id] = true; else delete state.aidSteps[id];
      const all = D.AID_STEPS.every(a => state.aidSteps[a.id]);
      if (all && !M().isDone("financialAid")) { C.setStepDone(state, auto, "financialAid", true, today()); toast("Financial aid application done. Well done!"); }
      update();
    });
    const G = D.ACC_GUIDE;
    $("accGuideBody").innerHTML =
      '<p class="guide-h">What counts</p><ul class="guide-list">' + G.counts.map(c => "<li>" + esc(c) + "</li>").join("") + "</ul>" +
      '<p class="guide-no"><strong>Skip:</strong> ' + esc(G.notCounts) + "</p>" +
      '<p class="guide-h">Make it strong: answer these</p><ul class="guide-list">' + G.ask.map(c => "<li>" + esc(c) + "</li>").join("") + "</ul>" +
      '<p class="guide-h">Evidence</p><p><strong>Good:</strong> ' + esc(G.evidenceGood) + "</p><p><strong>Weak:</strong> " + esc(G.evidenceWeak) + "</p><p>" + esc(G.contact) + "</p>" +
      '<p class="card-small muted">From Minerva\'s own advice: <a class="text-link" href="' + D.SOURCES.accTips + '" target="_blank" rel="noopener">4 tips</a> · ' +
      '<a class="text-link" href="' + D.SOURCES.accExamples + '" target="_blank" rel="noopener">good vs. weak examples</a></p>';
    $("factSearch").addEventListener("input", e => renderFacts(e.target.value));
    $("factTopics").innerHTML = [{ id: "all", label: "All" }].concat(D.FACT_TOPICS).map(t =>
      '<button class="chip" type="button" aria-pressed="false" data-topic="' + t.id + '">' + esc(t.label) + "</button>").join("");
    $("factTopics").addEventListener("click", e => {
      const c = e.target.closest(".chip"); if (!c) return;
      factTopic = c.dataset.topic; $("factSearch").value = ""; renderFacts("");
    });
    $("reportLink").href = D.SOURCES.issues;
    renderFacts("");
    renderDatesTable();

    $("closeBtn").addEventListener("click", () => window.close());
  }

  (async function start() {
    await load();
    bind();
    buildChecklist();
    renderAll();

    // Keep several open panels (and the page detector) in sync
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area !== "local") return;
      if (changes[STORAGE_KEY]) state = C.normalizeState(changes[STORAGE_KEY].newValue);
      if (changes[AUTO_KEY]) auto = C.normalizeAuto(changes[AUTO_KEY].newValue);
      if (changes[COUNT_KEY]) counts = normalizeCounts(changes[COUNT_KEY].newValue);
      if (changes[STORAGE_KEY] || changes[AUTO_KEY] || changes[COUNT_KEY]) renderAll();
    });

    // Midnight rollover: deadlines and "today" in the plan stay right if the panel stays open
    let day = today();
    setInterval(() => { if (today() !== day) { day = today(); renderAll(); renderDatesTable(); } }, 60000);
  })();
})();
