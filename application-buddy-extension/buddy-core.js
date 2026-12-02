/* buddy-core.js: Application Buddy's rules, with no DOM and no chrome.* calls,
   so the same code runs in the side panel, the background worker and Node tests.

   Contents
   1. Dates            calendar-day math in YYYY-MM-DD strings (no time-zone surprises)
   2. State            what the applicant has done, cleaned up on load
   3. Model            isDone / isLocked / next step, from state + auto-detected steps
   4. Plan             spread the remaining steps over study days before the deadline
   5. Calendar file    turn a plan into an .ics file (made locally, never uploaded)
   6. Text             formatting, emails, backup files, the toolbar badge

   Needs buddy-data.js loaded first. */
(function (root) {
  "use strict";
  const D = root.BuddyData;
  const REQUIRED = D.STEPS.filter(s => !s.optional);
  const stepById = id => D.STEPS.find(s => s.id === id);

  /* =====================================================================
     1. DATES  (YYYY-MM-DD strings, compared as whole calendar days)
     ===================================================================== */
  const pad = n => String(n).padStart(2, "0");
  function todayISO(now) {
    const d = now || new Date();
    return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  }
  function dayValue(iso) { const [y, m, d] = iso.split("-").map(Number); return Date.UTC(y, m - 1, d); }
  function fromValue(v) { const d = new Date(v); return d.getUTCFullYear() + "-" + pad(d.getUTCMonth() + 1) + "-" + pad(d.getUTCDate()); }
  function addDays(iso, n) { return fromValue(dayValue(iso) + n * 86400000); }
  function daysBetween(fromISO, toISO) { return Math.round((dayValue(toISO) - dayValue(fromISO)) / 86400000); }
  function weekday(iso) { return new Date(dayValue(iso)).getUTCDay(); }   // 0 = Sunday
  function isISODate(s) { return typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && fromValue(dayValue(s)) === s; }
  const fmt = (iso, opts) => new Date(dayValue(iso)).toLocaleDateString("en-US", Object.assign({ timeZone: "UTC" }, opts));
  const longDate = iso => fmt(iso, { month: "long", day: "numeric" });                       // January 5
  const longDateYear = iso => fmt(iso, { month: "long", day: "numeric", year: "numeric" });   // January 5, 2027
  const shortDate = iso => fmt(iso, { month: "short", day: "numeric", year: "numeric" });     // Jan 5, 2027
  const dayLabel = iso => fmt(iso, { weekday: "short", month: "short", day: "numeric" });     // Tue, Jan 5

  /* =====================================================================
     2. STATE
     done:      { stepId: true }          ticked by hand      doneOn: { stepId: YYYY-MM-DD } when
     welcomed:  the first-run card was dismissed
     asked:     counselor asked?          askedOn: YYYY-MM-DD it was ticked (for follow-ups)
     time:      minutes free right now, or null
     round:     "rd1" | "rd2" | ... or null (= the next open round)
     accomplishments: 0-6, how many the applicant has saved in Part 3 (a number only)
     plan:      { minutes, days: [7 booleans, Sunday first], finishEarly, offDates: [YYYY-MM-DD, up to 10] }
     reminder:  { on, time: "HH:MM" }   opt-in daily notification on study days
     Nothing here is a name, an answer or anything typed into the application.
     ===================================================================== */
  function freshState() {
    return { done: {}, doneOn: {}, welcomed: false, asked: false, askedOn: null, time: null, round: null, accomplishments: 0,
      plan: { minutes: 60, days: [false, true, true, true, true, true, true], finishEarly: true, offDates: [] },
      reminder: { on: false, time: "17:00" }, aidSteps: {}, emailLang: "en" };
  }

  function normalizeState(raw) {
    const clean = freshState();
    if (!raw || typeof raw !== "object") return clean;
    if (raw.done && typeof raw.done === "object") D.STEPS.forEach(s => { if (raw.done[s.id] === true) clean.done[s.id] = true; });
    if (raw.doneOn && typeof raw.doneOn === "object") Object.keys(clean.done).forEach(id => { if (isISODate(raw.doneOn[id])) clean.doneOn[id] = raw.doneOn[id]; });
    clean.welcomed = raw.welcomed === true;
    clean.asked = raw.asked === true;
    if (clean.asked && isISODate(raw.askedOn)) clean.askedOn = raw.askedOn;
    if (D.TIME_CHOICES.some(c => c.minutes === raw.time)) clean.time = raw.time;
    if (D.DEADLINES.some(r => r.id === raw.round)) clean.round = raw.round;
    if (Number.isInteger(raw.accomplishments)) clean.accomplishments = Math.max(0, Math.min(6, raw.accomplishments));
    if (raw.plan && typeof raw.plan === "object") {
      if (D.PLAN_CHOICES.includes(raw.plan.minutes)) clean.plan.minutes = raw.plan.minutes;
      if (Array.isArray(raw.plan.days) && raw.plan.days.length === 7) clean.plan.days = raw.plan.days.map(Boolean);
      if (typeof raw.plan.finishEarly === "boolean") clean.plan.finishEarly = raw.plan.finishEarly;
      if (Array.isArray(raw.plan.offDates)) clean.plan.offDates = [...new Set(raw.plan.offDates.filter(isISODate))].sort().slice(0, MAX_OFF_DATES);
    }
    if (EMAIL_LANGS.includes(raw.emailLang)) clean.emailLang = raw.emailLang;
    if (raw.aidSteps && typeof raw.aidSteps === "object") D.AID_STEPS.forEach(a => { if (raw.aidSteps[a.id] === true) clean.aidSteps[a.id] = true; });
    if (raw.reminder && typeof raw.reminder === "object") {
      clean.reminder.on = raw.reminder.on === true;
      if (/^([01]\d|2[0-3]):[0-5]\d$/.test(raw.reminder.time)) clean.reminder.time = raw.reminder.time;
    }
    return clean;
  }

  // Auto-detected steps written by content.js: { stepId: { at, signal } }. Keep known ids only.
  function normalizeAuto(raw) {
    const clean = {};
    if (raw && typeof raw === "object") {
      D.STEPS.forEach(s => {
        const v = raw[s.id];
        if (v && typeof v === "object") clean[s.id] = { at: String(v.at || "").slice(0, 40), signal: String(v.signal || "").slice(0, 60) };
      });
    }
    return clean;
  }

  // State changes that keep related fields consistent. They return nothing and edit `state` in place.
  function setStepDone(state, auto, id, value, today) {
    if (value) { state.done[id] = true; if (today && !state.doneOn[id]) state.doneOn[id] = today; }
    else { delete state.done[id]; delete state.doneOn[id]; delete auto[id]; }   // un-ticking also clears a detected tick
    if (id === "academic" && value && !state.asked) { state.asked = true; state.askedOn = today || null; }
  }
  // "done Dec 1" for a step ticked by hand, from doneOn. Detected steps say "detected on page" instead,
  // and steps ticked before dates were saved show nothing.
  function doneLabel(state, auto, id) {
    if (state.done[id] !== true || (auto && auto[id]) || !isISODate(state.doneOn[id])) return "";
    return "done " + fmt(state.doneOn[id], { month: "short", day: "numeric" });
  }
  function setAsked(state, value, today) {
    state.asked = !!value;
    state.askedOn = value ? (today || null) : null;
    if (!value) delete state.done.academic;             // records can't be in if nobody was asked
  }

  // Days off (exams, travel): specific dates the plan skips, on top of the weekday chips.
  // Returns "" when added, or a short reason it wasn't. Past days off are dropped to make room.
  const MAX_OFF_DATES = 10;
  function addOffDate(state, iso, today) {
    if (!isISODate(iso)) return "Pick a date first.";
    const list = state.plan.offDates.filter(d => !today || d >= today);
    if (today && iso < today) return "That day has already passed.";
    if (list.includes(iso)) return "That day is already off.";
    if (list.length >= MAX_OFF_DATES) return "You can have up to " + MAX_OFF_DATES + " days off. Remove one first.";
    state.plan.offDates = list.concat(iso).sort();
    return "";
  }
  function removeOffDate(state, iso) { state.plan.offDates = state.plan.offDates.filter(d => d !== iso); }

  /* =====================================================================
     3. MODEL  (answers questions about one moment: state + auto + today)
     ===================================================================== */
  function model(state, auto, today) {
    auto = auto || {};
    today = today || todayISO();
    const isDone = id => state.done[id] === true || !!auto[id];
    const isAuto = id => !!auto[id];
    const doneCount = () => REQUIRED.filter(s => isDone(s.id)).length;
    const isLocked = step => {
      if (step.id !== "part1" && !isDone("part1")) return true;
      return !!step.needs && !step.needs.every(isDone);
    };
    const lockReason = step => {
      if (step.id !== "part1" && !isDone("part1")) return "Locked until Part 1 is submitted";
      const missing = (step.needs || []).filter(id => !isDone(id)).map(id => stepById(id).short);
      return missing.length ? "Needs: " + missing.join(", ") : "";
    };
    const openSteps = () => REQUIRED.filter(s => !isDone(s.id));
    const minutesLeft = key => openSteps().reduce((t, s) => t + s[key || "mid"], 0);

    // The round the applicant is aiming for: their choice if still open, otherwise the next open round.
    const round = () => {
      const open = D.DEADLINES.filter(r => daysBetween(today, r.admissions) >= 0);
      return open.find(r => r.id === state.round) || open[0] || null;
    };
    const roundChoiceExpired = () => !!state.round && round() && round().id !== state.round;

    // Next step: plain rules, no AI.
    const nextStep = () => {
      if (doneCount() === REQUIRED.length) return { kind: "done" };
      if (!isDone("part1")) return { kind: "step", step: stepById("part1"), why: "The Admission Center unlocks after Part 1." };
      if (!state.asked) return { kind: "counselor", why: "This one depends on someone else, so start it first." };
      const available = state.time ?? D.DEFAULT_MINUTES;
      const firstTimed = !REQUIRED.some(s => s.type === "timed" && isDone(s.id));
      for (const step of orderedOpenSteps()) {
        if (isLocked(step)) continue;
        if (available < neededMinutes(step)) continue;
        const r = { kind: "step", step,
          why: "First open step that fits " + (state.time ? "your " + choiceLabel(state.time) : "about 1 hour") + "." };
        if (step.type === "timed" && firstTimed) r.note = "Need accommodations? Email disabilityservices@minerva.edu before your first timed challenge.";
        return r;
      }
      return { kind: "none" };
    };

    // Open required steps in an order that respects "needs" (Verify ID moves ahead of Expression).
    function orderedOpenSteps() {
      const placed = new Set(D.STEPS.filter(s => isDone(s.id)).map(s => s.id));
      const left = openSteps();
      const out = [];
      while (left.length) {
        let i = left.findIndex(s => (s.id === "part1" || placed.has("part1")) && (s.needs || []).every(n => placed.has(n)));
        if (i < 0) i = 0;
        const s = left.splice(i, 1)[0];
        placed.add(s.id);
        out.push(s);
      }
      return out;
    }

    // Counselor follow-up: days since they were asked, and whether it's time to nudge.
    const followUp = () => {
      if (!state.asked || !state.askedOn || isDone("academic")) return null;
      const days = daysBetween(state.askedOn, today);
      return { days, due: days >= D.FOLLOW_UP_DAYS };
    };

    // Financial aid reminder: optional step not decided yet, aid deadline close.
    const aidAlert = () => {
      const r = round();
      if (!r || isDone("financialAid")) return null;
      const days = daysBetween(today, r.aid);
      return days >= 0 && days <= D.AID_WARNING_DAYS ? { days, round: r } : null;
    };

    // Steps finished in the last 7 days (ticked by hand or detected), for a little encouragement.
    const weekCount = () => C_REQUIRED_IDS.filter(id => {
      const when = state.doneOn[id] || (auto[id] && auto[id].at ? auto[id].at.slice(0, 10) : null);
      return isDone(id) && isISODate(when) && daysBetween(when, today) >= 0 && daysBetween(when, today) < 7;
    }).length;

    return { state, auto, today, isDone, isAuto, doneCount, weekCount, isLocked, lockReason, openSteps, orderedOpenSteps,
      minutesLeft, round, roundChoiceExpired, nextStep, followUp, aidAlert, total: REQUIRED.length };
  }

  const C_REQUIRED_IDS = REQUIRED.map(s => s.id);
  const neededMinutes = step => step.type === "timed" ? step.max + D.FOCUS_BUFFER : step.mid;
  const choiceLabel = min => (D.TIME_CHOICES.find(c => c.minutes === min) || {}).label || min + " min";

  /* =====================================================================
     4. PLAN  (greedy: keep the real order, fill each study day up to its minutes)
     Rules: timed challenges are never split and at most MAX_TIMED_PER_DAY go on one day.
     Days off (opts.offDates) are skipped like unticked weekdays.
     Writing (Accomplishments) can be split across days. A step bigger than a whole day
     gets a day to itself and is flagged "over".
     ===================================================================== */
  function buildPlan(m, opts) {
    const minutes = opts.minutes;
    const days = Array.isArray(opts.days) && opts.days.some(Boolean) ? opts.days : [true, true, true, true, true, true, true];
    const start = opts.start || m.today;
    const r = opts.round === undefined ? m.round() : opts.round;
    const target = r ? addDays(r.admissions, opts.finishEarly ? -2 : 0) : null;
    const off = new Set(Array.isArray(opts.offDates) ? opts.offDates : []);

    const tasks = [];
    if (!m.state.asked) tasks.push({ id: "counselor", name: "Email your counselor", minutes: 5 });
    m.orderedOpenSteps().forEach(s => tasks.push({ id: s.id, name: s.short, minutes: neededMinutes(s),
      timed: s.type === "timed", split: s.type === "writing", base: s.type === "timed" ? s.max : null }));

    const out = [];
    let date = start, day = null, guard = 0;
    const nextStudyDay = () => {
      while ((!days[weekday(date)] || off.has(date)) && guard++ < 800) date = addDays(date, 1);
      day = { date, items: [], total: 0, timed: 0 };
      out.push(day);
      date = addDays(date, 1);
    };
    const room = () => minutes - day.total;
    const put = (t, mins, extra) => { day.items.push(Object.assign({ id: t.id, name: t.name, minutes: mins }, t.base ? { base: t.base } : null, extra)); day.total += mins; if (t.timed) day.timed++; };

    for (const t of tasks) {
      if (!day) nextStudyDay();
      if (t.split) {
        let left = t.minutes;
        while (left > 0) {
          if (room() < 15) nextStudyDay();
          const chunk = Math.min(left, room());
          put(t, chunk, { part: true });
          left -= chunk;
        }
        continue;
      }
      const fitsHere = room() >= t.minutes && (!t.timed || day.timed < D.MAX_TIMED_PER_DAY);
      if (!fitsHere && day.items.length) nextStudyDay();
      put(t, t.minutes, t.minutes > minutes ? { over: true } : null);
    }
    // Label split steps "(1 of 2)"
    const counts = {};
    out.forEach(d => d.items.forEach(i => { if (i.part) counts[i.id] = (counts[i.id] || 0) + 1; }));
    const seen = {};
    out.forEach(d => d.items.forEach(i => {
      if (!i.part) return;
      seen[i.id] = (seen[i.id] || 0) + 1;
      i.lastPart = seen[i.id] === counts[i.id];   // ticking the last sitting ticks the whole step
      if (counts[i.id] > 1) i.name += " (" + seen[i.id] + " of " + counts[i.id] + ")";
    }));

    const finish = out.length ? out[out.length - 1].date : null;
    return {
      days: out, finish, round: r, target, minutes,
      totalMinutes: out.reduce((t, d) => t + d.total, 0),
      fits: !finish || !target || daysBetween(finish, target) >= 0,
      spareDays: finish && r ? daysBetween(finish, r.admissions) : null,
    };
  }

  // Smallest minutes-per-day choice that finishes in time (null if none does).
  function suggestMinutes(m, opts) {
    for (const minutes of D.PLAN_CHOICES) {
      if (buildPlan(m, Object.assign({}, opts, { minutes })).fits) return minutes;
    }
    return null;
  }

  // The plan's entry for one date (or null): used for "Today's plan" and reminders.
  function planDay(plan, iso) { return plan.days.find(d => d.date === iso) || null; }

  // Next time a daily "HH:MM" reminder should fire, as a local Date strictly after `now`.
  function nextReminderTime(time, now) {
    const [h, mi] = time.split(":").map(Number);
    const t = new Date(now.getFullYear(), now.getMonth(), now.getDate(), h, mi, 0, 0);
    if (t <= now) t.setDate(t.getDate() + 1);
    return t;
  }

  // What a reminder should say today, or null to stay quiet.
  function reminderMessage(m, plan) {
    if (m.isDone("submit")) return null;
    const r = m.round();
    const d = planDay(plan, m.today);
    if (d) return { title: "Today's Minerva application plan",
      message: d.items.map(i => i.name).join(" + ") + " (" + formatMinutes(d.total) + "). Open Application Buddy to start." };
    if (r) {
      const left = daysBetween(m.today, r.admissions);
      if (left >= 0 && left <= 3) return { title: "Minerva deadline " + (left === 0 ? "today" : "in " + left + " day" + (left === 1 ? "" : "s")),
        message: m.doneCount() + " of " + m.total + " steps done. " + r.round + " closes " + longDate(r.admissions) + "." };
    }
    return null;
  }

  /* =====================================================================
     5. CALENDAR FILE (.ics, all-day events so time zones never shift them)
     ===================================================================== */
  function icsEscape(s) { return String(s).replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n"); }
  function icsFold(line) {
    const out = [];
    while (line.length > 74) { out.push(line.slice(0, 74)); line = " " + line.slice(74); }
    out.push(line);
    return out.join("\r\n");
  }
  function planToICS(plan, now) {
    const stamp = (now || new Date()).toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "");
    const ymd = iso => iso.replace(/-/g, "");
    const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Sourced//Minerva Application Buddy//EN", "CALSCALE:GREGORIAN",
      "X-WR-CALNAME:Minerva application plan"];
    const event = (uid, date, summary, description) => {
      lines.push("BEGIN:VEVENT", "UID:" + uid + "@application-buddy.sourced", "DTSTAMP:" + stamp,
        "DTSTART;VALUE=DATE:" + ymd(date), "DTEND;VALUE=DATE:" + ymd(addDays(date, 1)),
        icsFold("SUMMARY:" + icsEscape(summary)), icsFold("DESCRIPTION:" + icsEscape(description)), "TRANSP:TRANSPARENT", "END:VEVENT");
    };
    plan.days.forEach((d, i) => {
      const names = d.items.map(it => it.name);
      event("plan-" + d.date + "-" + i, d.date,
        "Minerva application: " + names.join(" + ") + " (" + formatMinutes(d.total) + ")",
        d.items.map(it => "- " + it.name + " (" + itemTime(it) + ")").join("\n") +
        "\n\nOpen the application: " + D.SOURCES.application + "\nMade by Application Buddy. Nothing was uploaded.");
    });
    if (plan.round) {
      event("deadline-" + plan.round.id, plan.round.admissions, "Minerva " + plan.round.round + " application deadline",
        "Submit your Minerva application by today. Deadlines: " + D.SOURCES.apply);
      event("aid-" + plan.round.id, plan.round.aid, "Minerva financial aid deadline (" + plan.round.short + ")",
        "Financial aid is due by midnight US Pacific Time on the deadline shown in your Financial Aid Center. " + D.SOURCES.faqs);
    }
    lines.push("END:VCALENDAR");
    return lines.join("\r\n") + "\r\n";
  }

  /* =====================================================================
     6. TEXT
     ===================================================================== */
  const roundTo5 = min => Math.round(min / 5) * 5;
  function formatMinutes(min) {           // 130 -> "2 h 10 min", 180 -> "3 h", 7 -> "7 min"
    const m = min < 10 ? Math.round(min) : roundTo5(min);
    if (m <= 0) return "0 min";
    const h = Math.floor(m / 60), r = m % 60;
    if (!h) return r + " min";
    return r ? h + " h " + r + " min" : h + " h";
  }
  function rangeText(step) {
    if (step.min === step.max) return (step.approx ? "about " : "") + step.min + " min";
    return step.min + "–" + step.max + " min";
  }
  // "7 min + 5 setup" for timed challenges, "35 min" otherwise
  const itemTime = i => i.base ? i.base + " min + " + (i.minutes - i.base) + " setup" : i.minutes + " min";
  function planToText(plan) {
    const lines = ["My Minerva application plan" + (plan.round ? " (" + plan.round.round + ", due " + longDateYear(plan.round.admissions) + ")" : "")];
    plan.days.forEach(d => lines.push("", dayLabel(d.date) + " · " + formatMinutes(d.total),
      ...d.items.map(i => "  - " + i.name + " (" + itemTime(i) + ")")));
    return lines.join("\n");
  }

  /* Accomplishment description check: plain rules of thumb, NOT Minerva's scoring.
     The 500-character limit is the real form's limit (screen map). The other checks follow
     the tips on Minerva's admissions page: "Be specific about your contributions and impact"
     and "Use clear examples rather than general statements". The text is never stored. */
  const ACTION_VERBS = /\b(i|we)\s+(?:\w+\s+)?(led|built|started|founded|created|designed|organi[sz]ed|ran|managed|coordinated|taught|tutored|coached|wrote|developed|launched|raised|planned|trained|directed|produced|researched|invented|programmed|coded|recruited|mentored|negotiated|volunteered|competed|won|published|performed|initiated|grew|helped|made|set up)\b/i;
  const IMPACT = /(\d|\b(people|students|members|children|families|customers|users|volunteers|viewers|readers|participants|attendees|patients|residents)\b|\b(increased|reduced|raised|grew|reached|served|won|placed|awarded|improved|saved|doubled|tripled)\b|%|\$)/i;
  const VAGUE = /\b(various|many things|lots of|a lot|stuff|things like|etc\.?|and so on|helped with|was involved in|responsible for|participated in)\b/gi;
  // Minerva asks applicants not to list regular classwork (official blog: "how to present your accomplishments").
  const CLASSWORK = /\b(valedictorian|salutatorian|gpa|grade point|straight a'?s|top of (my|the) class|class rank|honou?r roll|(high|good|top|full) (marks|grades|scores)|exam (score|result)s?|scored \d+ ?%)/i;
  function checkDescription(text) {
    const t = String(text || "").trim();
    const length = t.length;
    const vague = [...new Set((t.match(VAGUE) || []).map(v => v.toLowerCase()))];
    const checks = [
      { id: "length", ok: length > 0 && length <= 500, hard: true,
        label: length > 500 ? "Over the 500-character limit by " + (length - 500) : "Fits the 500-character limit" },
      { id: "role", ok: ACTION_VERBS.test(t), label: "Says what you did (\"I led…\", \"I built…\")" },
      { id: "impact", ok: IMPACT.test(t), label: "Shows impact (a number, who it helped, what changed)" },
      { id: "specific", ok: vague.length === 0, label: vague.length ? "Vague words: " + vague.join(", ") : "No vague filler words" },
      { id: "classwork", ok: !CLASSWORK.test(t), label: CLASSWORK.test(t) ? "Sounds like classwork (grades, valedictorian, exam scores). Minerva sees that in your transcript" : "Not regular classwork" },
    ];
    return { length, left: 500 - length, checks, okCount: checks.filter(c => c.ok).length };
  }

  /* View-only share links: the progress is packed into the link itself (after "#view="),
     so nothing is stored on a server. Only step ids, the round and the date go in. */
  function shareCode(state, today) {
    const d = STEP_IDS().filter(id => state.done[id]);
    const json = JSON.stringify({ v: 1, d, a: !!state.asked, r: state.round || null, t: today || null });
    const b64 = typeof btoa === "function" ? btoa(json) : Buffer.from(json, "utf8").toString("base64");
    return b64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  function readShareCode(code) {
    try {
      const b64 = String(code).replace(/-/g, "+").replace(/_/g, "/");
      const json = typeof atob === "function" ? atob(b64) : Buffer.from(b64, "base64").toString("utf8");
      const o = JSON.parse(json);
      if (!o || o.v !== 1 || !Array.isArray(o.d)) return null;
      const state = freshState();
      o.d.forEach(id => { if (STEP_IDS().includes(id)) state.done[id] = true; });
      state.asked = o.a === true || !!state.done.academic;
      if (D.DEADLINES.some(r => r.id === o.r)) state.round = o.r;
      state.welcomed = true;
      return { state, date: isISODate(o.t) ? o.t : null };
    } catch (e) { return null; }
  }
  function STEP_IDS() { return D.STEPS.map(s => s.id); }

  /* "Ask" tab: a small on-device helper. Not a chatbot and no network: it answers questions only with
     Buddy's sourced Q&A, and sorts an accomplishment into the categories from Minerva's own advice. */
  const STOP = new Set("a an the is are was were be do does did i im i'm my me we you your it its to of in on at for and or but if can could would should will how what when where which who why with about from this that there any have has had need much many get".split(" "));
  const SYN = { price: "cost", tuition: "cost", expensive: "cost", pay: "cost", money: "cost", scholarship: "aid", loan: "aid", fafsa: "fafsa",
    sat: "sat", act: "act", exam: "test", tests: "test", scores: "test", deadline: "deadline", due: "deadline", date: "deadline", dates: "deadline",
    legit: "legit", scam: "legit", real: "legit", accredited: "accreditation", binding: "binding", phone: "phone", mobile: "phone", age: "age", old: "age",
    transcript: "transcript", grades: "transcript", counselor: "counselor", counsellor: "counselor", disability: "disability", accommodations: "accommodations" };
  const tokens = t => String(t || "").toLowerCase().replace(/[^a-z0-9\u00c0-\u024f\s'-]/g, " ").split(/\s+/)
    .map(w => w.replace(/^'+|'+$/g, "")).filter(w => w.length > 1 && !STOP.has(w)).map(w => SYN[w] || w);
  function searchFacts(question, limit) {
    const qw = [...new Set(tokens(question))];
    if (!qw.length) return [];
    const stem = w => w.slice(0, 5);
    return D.FACTS.map(f => {
      const tq = tokens(f.q), tt = tokens(f.tags), ta = tokens(f.a);
      let score = 0;
      qw.forEach(w => {
        const hit = arr => arr.some(x => x === w || (w.length > 4 && x.length > 4 && stem(x) === stem(w)));
        if (hit(tt)) score += 3; if (hit(tq)) score += 2; if (hit(ta)) score += 1;
      });
      return { fact: f, score: score / Math.sqrt(qw.length) };
    }).filter(r => r.score >= 2).sort((a, b) => b.score - a.score).slice(0, limit || 3);
  }
  function categorizeAccomplishment(text) {
    const t = " " + String(text || "").toLowerCase().replace(/\s+/g, " ") + " ";
    const scored = D.ACC_CATEGORIES.map(c => {
      const hits = c.words.filter(w => t.includes(w.trim().length < w.length ? " " + w.trim() + " " : w));
      return { cat: c, score: hits.length, hits };
    }).filter(r => r.score > 0).sort((a, b) => b.score - a.score);
    return scored.slice(0, 2).filter((r, i) => i === 0 || r.score >= scored[0].score - 1);
  }
  // Chat small talk and commands, checked before searching. Returns an intent name or null.
  function chatIntent(text) {
    const t = String(text || "").trim().toLowerCase().replace(/[!.?,]+$/g, "");
    if (!t) return null;
    if (/^(hi|hey|hello|hiya|yo|good (morning|afternoon|evening)|hola|привет|здравствуйте|salam|salem)( buddy)?$/.test(t)) return "greet";
    if (/^(thanks|thank you|thx|ty|спасибо|gracias|great|cool|ok|okay|got it|nice)( (so much|a lot|buddy))?$/.test(t)) return "thanks";
    if (/^(who|what) are you|what can you do|how does this work|help$|^help me$/.test(t)) return "about";
    if (/(help|sort|categori[sz]e|check|review|look at|improve).{0,30}(accomplishment|achievement|activity|extracurricular)|^accomplishment$|^(sort|check) (it|this|mine)$/.test(t)) return "accHelp";
    if (/^(topics|what can i ask|show (me )?(all )?(topics|questions)|list( questions)?|all questions|faq)$/.test(t)) return "topics";
    if (/(talk|speak) to (a )?(person|human|someone)|contact (admissions|minerva)|real person|^email admissions$/.test(t)) return "person";
    if (/^(key )?dates$|^(all )?deadlines$|deadline table/.test(t)) return "dates";
    return null;
  }

  // Decides what the user meant. mode: "auto" | "question" | "accomplishment"
  function askBuddy(text, mode) {
    const t = String(text || "").trim();
    if (!t) return { kind: "empty" };
    const looksLikeQuestion = /\?\s*$/.test(t) || /^(is|are|do|does|can|how|what|when|where|which|who|why|should|will|am)\b/i.test(t);
    const firstPerson = /\b(i|my|we|our)\b/i.test(t);
    const kind = mode === "question" || mode === "accomplishment" ? mode
      : (!looksLikeQuestion && (t.length > 60 || firstPerson)) ? "accomplishment" : "question";
    if (kind === "accomplishment") {
      return { kind, categories: categorizeAccomplishment(t), check: checkDescription(t), classwork: CLASSWORK.test(t) };
    }
    const matches = searchFacts(t, 3);
    return matches.length ? { kind: "answer", matches } : { kind: "none" };
  }

  // Plain-text progress summary to share with a counselor, mentor or parent. Steps only, no answers.
  function progressSummary(m) {
    const r = m.round(), next = m.nextStep();
    const done = REQUIRED.filter(s => m.isDone(s.id)).map(s => s.short);
    const left = m.openSteps().map(s => s.short);
    const nextText = next.kind === "done" ? "Submitted!" : next.kind === "counselor" ? "Email my counselor"
      : next.kind === "step" ? next.step.name : "Getting ready for the next step";
    return [
      "My Minerva application progress (" + longDateYear(m.today) + ")",
      "",
      m.doneCount() + " of " + m.total + " steps done" + (r ? ". " + r.round + " deadline: " + longDateYear(r.admissions) + " (" + daysBetween(m.today, r.admissions) + " days left)." : "."),
      "Next: " + nextText,
      "",
      "Done: " + (done.length ? done.join(", ") : "nothing yet"),
      "Still to do: " + (left.length ? left.join(", ") : "nothing"),
      "Counselor asked: " + (m.state.asked ? "yes" : "not yet"),
      "",
      "(From Application Buddy, an unofficial helper. Official info: " + D.SOURCES.apply + ")",
    ].join("\n");
  }

  // Counselor emails in English, Spanish or Russian (many counselors outside the US don't read English).
  const EMAIL_LANGS = ["en", "es", "ru"];
  function dateIn(lang, iso) {
    if (lang === "en") return longDateYear(iso);
    try { return new Date(iso + "T12:00:00Z").toLocaleDateString(lang, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }); }
    catch (e) { return iso; }
  }
  function counselorEmail(r, lang) {
    lang = EMAIL_LANGS.includes(lang) ? lang : "en";
    const d = r ? dateIn(lang, r.admissions) : null;
    const T = {
      en: ["Subject: Transcript request for my Minerva University application", "", "Hi [Counselor's name],", "",
        "I'm applying to Minerva University" + (r ? " (" + r.round + ", deadline " + d + ")" : "") + ".",
        "Minerva reviews my most recent three years of academic records, and a counselor or school official needs to verify them.",
        "Could you please send my records and complete the verification when Minerva contacts you?",
        "If our school sends transcripts through Parchment, Scoir or a similar service, they go to admissions@minerva.edu, and Minerva still needs a school official to complete its academic form.", "",
        "Thank you so much for your help!", "", "Best,", "[Your name]"],
      es: ["Asunto: Solicitud de certificado de notas para mi postulación a Minerva University", "", "Estimado/a [nombre del orientador/a]:", "",
        "Estoy postulando a Minerva University" + (r ? " (" + r.round + ", fecha límite: " + d + ")" : "") + ".",
        "Minerva revisa mis calificaciones de los últimos tres años, y un orientador u otro responsable de la escuela tiene que verificarlas.",
        "¿Podría por favor enviar mis calificaciones y completar la verificación cuando Minerva se comunique con usted?",
        "Si la escuela envía los certificados por Parchment, Scoir u otro servicio similar, deben ir a admissions@minerva.edu, y Minerva igualmente necesita que un responsable de la escuela complete su formulario académico.",
        "Minerva se comunica en inglés.", "",
        "¡Muchas gracias por su ayuda!", "", "Saludos cordiales,", "[Su nombre]"],
      ru: ["Тема: Запрос документов об успеваемости для поступления в Minerva University", "", "Здравствуйте, [имя консультанта]!", "",
        "Я подаю заявку в Minerva University" + (r ? " (" + r.round + ", дедлайн: " + d + ")" : "") + ".",
        "Minerva рассматривает мои оценки за последние три года, и школьный консультант или другой сотрудник школы должен их подтвердить.",
        "Не могли бы вы, пожалуйста, отправить мои оценки и пройти подтверждение, когда Minerva свяжется с вами?",
        "Если школа отправляет документы через Parchment, Scoir или похожий сервис, их нужно отправить на admissions@minerva.edu, и всё равно сотрудник школы должен заполнить академическую форму Minerva.",
        "Minerva общается на английском языке.", "",
        "Большое спасибо за помощь!", "", "С уважением,", "[Ваше имя]"],
    };
    return T[lang].join("\n");
  }
  function followUpEmail(r, daysAgo, lang) {
    lang = EMAIL_LANGS.includes(lang) ? lang : "en";
    const d = r ? dateIn(lang, r.admissions) : null;
    const T = {
      en: ["Subject: Following up: records for my Minerva University application", "", "Hi [Counselor's name],", "",
        "I wanted to follow up on my request from " + (daysAgo === 1 ? "yesterday" : daysAgo + " days ago") + " about my academic records for Minerva University.",
        r ? "My application deadline is " + d + ", so I'd be grateful if they could be sent before then." : null,
        "Please let me know if you need anything from me.", "", "Thank you!", "", "Best,", "[Your name]"],
      es: ["Asunto: Seguimiento: calificaciones para mi postulación a Minerva University", "", "Estimado/a [nombre del orientador/a]:", "",
        "Le escribo para dar seguimiento a mi solicitud de " + (daysAgo === 1 ? "ayer" : "hace " + daysAgo + " días") + " sobre mis calificaciones para Minerva University.",
        r ? "Mi fecha límite es el " + d + ", así que le agradecería mucho si pudieran enviarse antes." : null,
        "Por favor, avíseme si necesita algo de mi parte.", "", "¡Muchas gracias!", "", "Saludos cordiales,", "[Su nombre]"],
      ru: ["Тема: Напоминание: документы для поступления в Minerva University", "", "Здравствуйте, [имя консультанта]!", "",
        "Хочу напомнить о моей просьбе " + (daysAgo === 1 ? "от вчерашнего дня" : daysAgo + " дн. назад") + " насчёт моих оценок для Minerva University.",
        r ? "Мой дедлайн: " + d + ", поэтому буду очень благодарен(-на), если их отправят до этой даты." : null,
        "Пожалуйста, дайте знать, если от меня что-то нужно.", "", "Спасибо!", "", "С уважением,", "[Ваше имя]"],
    };
    return T[lang].filter(l => l !== null).join("\n");
  }


  // Backup file: progress only. Versioned so later versions can read old backups.
  function exportBackup(state, auto, now) {
    return JSON.stringify({ app: "minerva-application-buddy", version: 3, exportedAt: (now || new Date()).toISOString(),
      state, auto }, null, 2);
  }
  function importBackup(text) {
    let data;
    try { data = JSON.parse(text); } catch (e) { throw new Error("That file isn't a Buddy backup (not valid JSON)."); }
    if (!data || data.app !== "minerva-application-buddy") throw new Error("That file isn't a Buddy backup.");
    return { state: normalizeState(data.state), auto: normalizeAuto(data.auto) };
  }

  // Toolbar badge: "5/16" while working, "✓" when submitted, "" before anything is done.
  function badgeText(m) {
    const n = m.doneCount();
    if (n === m.total) return "✓";
    return n ? n + "/" + m.total : "";
  }

  root.BuddyCore = {
    REQUIRED, stepById, neededMinutes, choiceLabel,
    todayISO, addDays, daysBetween, weekday, isISODate, longDate, longDateYear, shortDate, dayLabel,
    freshState, normalizeState, normalizeAuto, setStepDone, setAsked, doneLabel,
    model, buildPlan, suggestMinutes, planDay, nextReminderTime, reminderMessage, planToICS, planToText,
    formatMinutes, rangeText, itemTime, progressSummary, shareCode, readShareCode, checkDescription, askBuddy, chatIntent, searchFacts, categorizeAccomplishment, counselorEmail, followUpEmail, EMAIL_LANGS, exportBackup, importBackup, badgeText,
  };
  Object.assign(root.BuddyCore, { MAX_OFF_DATES, addOffDate, removeOffDate });   // days off (My plan)
})(typeof window !== "undefined" ? window : globalThis);
