// Tests for buddy-data.js + buddy-core.js. No dependencies.
// Run from the repo root:   node application-buddy-extension/test/core-tests.mjs
// Each test says WHY the rule matters, so a failing test explains itself.
import fs from "node:fs";
import vm from "node:vm";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
for (const f of ["../buddy-data.js", "../buddy-core.js"]) vm.runInThisContext(fs.readFileSync(path.join(here, f), "utf8"), { filename: f });
const D = globalThis.BuddyData, C = globalThis.BuddyCore;

let passed = 0, failed = 0;
function test(name, fn) {
  try { fn(); passed++; console.log("  ok   " + name); }
  catch (e) { failed++; console.log("  FAIL " + name + "\n       " + e.message); }
}
function eq(got, want, msg) {
  const g = JSON.stringify(got), w = JSON.stringify(want);
  if (g !== w) throw new Error((msg ? msg + ": " : "") + "got " + g + ", expected " + w);
}
function ok(cond, msg) { if (!cond) throw new Error(msg || "expected true"); }

const fresh = () => C.freshState();
const doneAll = (s, except = []) => { C.REQUIRED.forEach(st => { if (!except.includes(st.id)) s.done[st.id] = true; }); s.asked = true; return s; };

console.log("Data");
test("16 required steps plus optional financial aid (matches the real Admission Center)", () => {
  eq(C.REQUIRED.length, 16); eq(D.STEPS.filter(s => s.optional).map(s => s.id), ["financialAid"]);
});
test("every 'needs' points at a real step", () => {
  D.STEPS.forEach(s => (s.needs || []).forEach(n => ok(C.stepById(n), s.id + " needs unknown " + n)));
});
test("deadline rows are real dates in order (admissions <= aid < decision)", () => {
  D.DEADLINES.forEach(r => { ok(C.isISODate(r.admissions) && C.isISODate(r.aid) && C.isISODate(r.decisions), r.id);
    ok(r.admissions <= r.aid && r.aid < r.decisions, r.id + " order"); });
});
test("deadlines match minerva.edu/apply as checked Dec 26, 2026", () => {
  eq(D.DEADLINES.map(r => [r.admissions, r.aid, r.decisions]),
     [["2026-11-01", "2026-11-08", "2026-12-18"], ["2027-01-12", "2027-01-12", "2027-02-26"], ["2027-03-02", "2027-03-09", "2027-04-12"]]);
});
test("every fact has at least one https source", () => {
  D.FACTS.forEach(f => { ok(f.sources.length > 0, f.id); f.sources.forEach(s => ok(/^https:\/\//.test(s.url), f.id + " " + s.url)); });
});

test("every fact sits in exactly one topic, and every topic id is a real fact", () => {
  const all = D.FACT_TOPICS.flatMap(t => t.ids);
  eq(all.length, new Set(all).size, "a fact is in two topics");
  eq([...all].sort().join(","), D.FACTS.map(f => f.id).sort().join(","), "topics and facts differ");
});

console.log("State");
test("garbage in storage becomes a clean fresh state", () => {
  eq(C.normalizeState("nope"), fresh()); eq(C.normalizeState({ done: { hack: true, part1: "yes" } }).done, {});
});
test("v0.2 saves still load (same key, new fields get defaults)", () => {
  const s = C.normalizeState({ done: { part1: true, math: true }, asked: true, time: 30 });
  eq(s.done, { part1: true, math: true }); eq(s.time, 30); eq(s.accomplishments, 0); eq(s.plan.minutes, 60);
});
test("accomplishments count is clamped to 0-6", () => {
  eq(C.normalizeState({ accomplishments: 99 }).accomplishments, 6); eq(C.normalizeState({ accomplishments: -2 }).accomplishments, 0);
});
test("un-asking the counselor also un-ticks Academic Performance", () => {
  const s = fresh(); s.asked = true; s.done.academic = true; C.setAsked(s, false); eq(s.done.academic, undefined); eq(s.askedOn, null);
});
test("ticking Academic Performance implies the counselor was asked, and dates it", () => {
  const s = fresh(); C.setStepDone(s, {}, "academic", true, "2026-12-01"); eq([s.asked, s.askedOn], [true, "2026-12-01"]);
});
test("un-ticking a step also clears an auto-detected tick", () => {
  const s = fresh(), a = { math: { at: "x", signal: "y" } }; C.setStepDone(s, a, "math", false); eq(a, {});
});

console.log("Next step");
const TODAY = "2026-11-29";
test("first thing is always Part 1", () => { eq(C.model(fresh(), {}, TODAY).nextStep().step.id, "part1"); });
test("after Part 1, ask the counselor first (it depends on someone else)", () => {
  const s = fresh(); s.done.part1 = true; eq(C.model(s, {}, TODAY).nextStep().kind, "counselor");
});
test("15 free minutes fit the 7-minute Understanding challenge (7 + 5 min focus buffer = 12)", () => {
  const s = fresh(); s.done.part1 = true; s.asked = true; s.time = 15;
  eq(C.model(s, {}, TODAY).nextStep().step.id, "understanding");
});
test("first timed challenge comes with the accommodations reminder", () => {
  const s = fresh(); s.done.part1 = true; s.asked = true;
  ok(/disabilityservices@minerva\.edu/.test(C.model(s, {}, TODAY).nextStep().note));
});
test("Expression is never suggested before Verify ID", () => {
  const s = fresh(); s.done.part1 = true; s.asked = true; s.time = 120;
  ["understanding", "creativity", "math", "reasoning", "writing"].forEach(id => s.done[id] = true);
  const n = C.model(s, {}, TODAY).nextStep(); ok(n.step.id !== "expression", "got " + n.step.id);
});
test("15 free minutes and only Accomplishments left: 'not enough time' instead of a bad suggestion", () => {
  const s = doneAll(fresh(), ["accomplishments", "closePart3", "submit"]); s.time = 15;
  eq(C.model(s, {}, TODAY).nextStep().kind, "none");
});
test("auto-detected steps count as done", () => {
  const m = C.model(fresh(), { part1: { at: "", signal: "hub-visible" } }, TODAY); ok(m.isDone("part1")); eq(m.doneCount(), 1);
});
test("all 16 done = done (financial aid is optional)", () => { eq(C.model(doneAll(fresh()), {}, TODAY).nextStep().kind, "done"); });

console.log("Rounds and reminders");
test("on Nov 29, 2026 Early Action is closed, so the round is RD I", () => { eq(C.model(fresh(), {}, TODAY).round().id, "rd1"); });
test("picking RD II is respected", () => { const s = fresh(); s.round = "rd2"; eq(C.model(s, {}, TODAY).round().id, "rd2"); });
test("a picked round that has passed falls forward to the next open one", () => {
  const s = fresh(); s.round = "rd1"; const m = C.model(s, {}, "2027-01-17"); eq(m.round().id, "rd2"); ok(m.roundChoiceExpired());
});
test("counselor follow-up is due after 7 days, not before", () => {
  const s = fresh(); s.asked = true; s.askedOn = "2026-11-20";
  eq(C.model(s, {}, "2026-11-26").followUp().due, false); eq(C.model(s, {}, "2026-11-27").followUp().due, true);
});
test("no follow-up once Academic Performance is done", () => {
  const s = fresh(); s.asked = true; s.askedOn = "2026-11-01"; s.done.academic = true; eq(C.model(s, {}, TODAY).followUp(), null);
});
test("financial aid reminder shows within 21 days of the aid deadline", () => {
  eq(C.model(fresh(), {}, TODAY).aidAlert(), null);                  // Jan 12 is 44 days away
  eq(C.model(fresh(), {}, "2026-12-25").aidAlert().days, 18);
  const s = fresh(); s.done.financialAid = true; eq(C.model(s, {}, "2026-12-25").aidAlert(), null);
});

console.log("Plan");
const everyday = [true, true, true, true, true, true, true];
test("a fresh plan schedules every step once, in a valid order", () => {
  const p = C.buildPlan(C.model(fresh(), {}, TODAY), { minutes: 60, days: everyday, finishEarly: true });
  const ids = p.days.flatMap(d => d.items.map(i => i.id)).filter((id, i, a) => a.indexOf(id) === i);
  eq(ids.length, 17, "16 steps + counselor"); eq(ids[0], "counselor");
  ok(ids.indexOf("verifyId") < ids.indexOf("expression"), "Verify ID before Expression");
  ok(ids.indexOf("closePart2") > ids.indexOf("expression"), "Close Part 2 after all challenges");
  eq(ids[ids.length - 1], "submit");
});
test("never more than 2 timed challenges on one day", () => {
  const p = C.buildPlan(C.model(fresh(), {}, TODAY), { minutes: 180, days: everyday });
  p.days.forEach(d => ok(d.timed <= 2, d.date + " has " + d.timed));
});
test("days never go over the daily minutes unless one step is bigger than a day", () => {
  const p = C.buildPlan(C.model(fresh(), {}, TODAY), { minutes: 30, days: everyday });
  p.days.forEach(d => ok(d.total <= 30 || d.items.some(i => i.over), d.date + " " + d.total));
});
test("Accomplishments are split across days and labelled (1 of 4) etc. at 30 min/day", () => {
  const p = C.buildPlan(C.model(fresh(), {}, TODAY), { minutes: 30, days: everyday });
  const parts = p.days.flatMap(d => d.items).filter(i => i.id === "accomplishments");
  eq(parts.reduce((t, i) => t + i.minutes, 0), 120); ok(parts.length >= 4); ok(/\(1 of \d\)/.test(parts[0].name), parts[0].name);
  eq(parts.map(i => i.lastPart), parts.map((_, k) => k === parts.length - 1), "only the last sitting is marked last");
});
test("only picked weekdays are used (Saturday + Sunday only)", () => {
  const p = C.buildPlan(C.model(fresh(), {}, TODAY), { minutes: 60, days: [true, false, false, false, false, false, true] });
  p.days.forEach(d => ok([0, 6].includes(C.weekday(d.date)), d.date));
});
test("plan fits RD I at 60 min/day from Nov 29, and reports spare days", () => {
  const p = C.buildPlan(C.model(fresh(), {}, TODAY), { minutes: 60, days: everyday, finishEarly: true });
  ok(p.fits); ok(p.spareDays > 20, "spare " + p.spareDays);
});
test("too little time is reported, with a suggestion that does fit", () => {
  const m = C.model(fresh(), {}, "2026-12-29");
  const opts = { minutes: 15, days: everyday, finishEarly: true };
  eq(C.buildPlan(m, opts).fits, false);
  const sug = C.suggestMinutes(m, opts); ok(sug && C.buildPlan(m, Object.assign({}, opts, { minutes: sug })).fits, "suggest " + sug);
});
test("3 days before the deadline nothing fits, so no suggestion (the panel then points to the next round)", () => {
  eq(C.suggestMinutes(C.model(fresh(), {}, "2027-01-08"), { days: everyday, finishEarly: true }), null);
});
test("days off are skipped, and the real order + 2-timed-a-day rules still hold", () => {
  const off = ["2026-11-30", "2026-12-01", "2026-12-03"];
  const p = C.buildPlan(C.model(fresh(), {}, TODAY), { minutes: 180, days: everyday, offDates: off });
  p.days.forEach(d => { ok(!off.includes(d.date), d.date + " is a day off"); ok(d.timed <= 2, d.date + " has " + d.timed); });
  eq(p.days.slice(0, 3).map(d => d.date), ["2026-11-29", "2026-12-02", "2026-12-04"]);
  const ids = p.days.flatMap(d => d.items.map(i => i.id)).filter((id, i, a) => a.indexOf(id) === i);
  ok(ids.indexOf("verifyId") < ids.indexOf("expression") && ids[ids.length - 1] === "submit", ids.join(","));
  const without = C.buildPlan(C.model(fresh(), {}, TODAY), { minutes: 180, days: everyday });
  eq(C.daysBetween(without.finish, p.finish), 3, "3 days off push the finish 3 days later");
});
test("days off: saved as sorted unique dates (max 10), past ones dropped when adding, junk rejected", () => {
  eq(C.normalizeState({ plan: { offDates: ["2026-12-05", "nope", "2026-12-01", "2026-12-05", "2026-02-30"] } }).plan.offDates, ["2026-12-01", "2026-12-05"]);
  eq(C.normalizeState({}).plan.offDates, []);
  const many = Array.from({ length: 14 }, (_, i) => C.addDays("2026-12-01", i));
  eq(C.normalizeState({ plan: { offDates: many } }).plan.offDates.length, 10);
  const s = fresh(); s.plan.offDates = ["2026-11-20"];
  eq(C.addOffDate(s, "2026-12-05", TODAY), ""); eq(s.plan.offDates, ["2026-12-05"], "past day off dropped");
  ok(/already off/.test(C.addOffDate(s, "2026-12-05", TODAY))); ok(/passed/.test(C.addOffDate(s, "2026-11-28", TODAY)));
  ok(/Pick a date/.test(C.addOffDate(s, "", TODAY)));
  many.slice(0, 10).forEach(d => C.addOffDate(s, d, TODAY)); eq(s.plan.offDates.length, 10);
  ok(/up to 10/.test(C.addOffDate(s, "2027-01-01", TODAY)));
  C.removeOffDate(s, "2026-12-05"); ok(!s.plan.offDates.includes("2026-12-05"));
});
test("finished application = empty plan that fits", () => {
  const p = C.buildPlan(C.model(doneAll(fresh()), {}, TODAY), { minutes: 60, days: everyday }); eq(p.days.length, 0); ok(p.fits);
});

console.log("Reminders");
test("reminder settings are off by default and validated", () => {
  eq(fresh().reminder, { on: false, time: "17:00" });
  eq(C.normalizeState({ reminder: { on: true, time: "25:99" } }).reminder, { on: true, time: "17:00" });
  eq(C.normalizeState({ reminder: { on: "yes", time: "07:30" } }).reminder, { on: false, time: "07:30" });
});
test("next reminder: later today if the time hasn't passed, otherwise tomorrow", () => {
  const now = new Date(2026, 10, 29, 16, 0);
  eq(C.nextReminderTime("17:00", now).getTime(), new Date(2026, 10, 29, 17, 0).getTime());
  eq(C.nextReminderTime("09:00", now).getTime(), new Date(2026, 10, 30, 9, 0).getTime());
  eq(C.nextReminderTime("16:00", now).getTime(), new Date(2026, 10, 30, 16, 0).getTime(), "exactly now = tomorrow");
});
test("reminder names today's plan items", () => {
  const m = C.model(fresh(), {}, "2026-11-30");
  const msg = C.reminderMessage(m, C.buildPlan(m, { minutes: 60, days: everyday }));
  ok(msg && /Email your counselor \+ Part 1/.test(msg.message), JSON.stringify(msg));
});
test("no study day today: quiet, unless the deadline is 3 days away or less", () => {
  const noToday = { minutes: 60, days: [false, false, false, false, false, false, false].map((v, i) => i === 3) };  // Wednesdays only
  const m1 = C.model(fresh(), {}, "2026-11-29");                       // a Sunday, 44 days out
  eq(C.reminderMessage(m1, C.buildPlan(m1, noToday)), null);
  const m2 = C.model(fresh(), {}, "2027-01-10");                       // a Sunday, 2 days out
  ok(/in 2 days/.test(C.reminderMessage(m2, C.buildPlan(m2, noToday)).title));
});
test("submitted: never remind", () => {
  const m = C.model(doneAll(fresh()), {}, "2027-01-11"); eq(C.reminderMessage(m, C.buildPlan(m, { minutes: 60, days: everyday })), null);
});

console.log("Momentum and sharing");
test("ticking a step records the day; un-ticking removes it", () => {
  const s = fresh(); C.setStepDone(s, {}, "math", true, "2026-11-29"); eq(s.doneOn, { math: "2026-11-29" });
  C.setStepDone(s, {}, "math", false, "2026-11-30"); eq(s.doneOn, {});
});
test("doneOn survives a reload only for steps that are still done", () => {
  eq(C.normalizeState({ done: { math: true }, doneOn: { math: "2026-11-29", writing: "2026-11-29" } }).doneOn, { math: "2026-11-29" });
});
test("checklist shows 'done Dec 1' for hand-ticked steps only", () => {
  const s = fresh(); C.setStepDone(s, {}, "math", true, "2026-12-01");
  eq(C.doneLabel(s, {}, "math"), "done Dec 1");
  eq(C.doneLabel(s, { math: { at: "2026-12-01T10:00:00.000Z", signal: "x" } }, "math"), "", "detected steps keep 'detected on page'");
  eq(C.doneLabel(s, {}, "writing"), "", "not done");
  s.done.writing = true; eq(C.doneLabel(s, {}, "writing"), "", "ticked before dates were saved: no date, no guess");
  C.setStepDone(s, {}, "math", false); eq(C.doneLabel(s, {}, "math"), "", "un-ticked");
});
test("'this week' counts the last 7 days, hand-ticked or detected", () => {
  const s = fresh(); s.done = { part1: true, math: true, writing: true };
  s.doneOn = { part1: "2026-11-20", math: "2026-11-27" };
  const m = C.model(s, { understanding: { at: "2026-11-29T10:00:00.000Z", signal: "x" } }, "2026-11-29");
  eq(m.weekCount(), 2, "math + detected understanding (part1 is 9 days old, writing has no date)");
});
test("progress summary lists steps only, never anything typed", () => {
  const s = fresh(); s.done.part1 = true; s.asked = true;
  const t = C.progressSummary(C.model(s, {}, "2026-11-29"));
  ok(t.includes("1 of 16 steps done. Regular Decision I deadline: January 12, 2027 (44 days left)."), t);
  ok(t.includes("Next: Understanding challenge")); ok(t.includes("Counselor asked: yes"));
});

console.log("Description check");
const byId = (r, id) => r.checks.find(c => c.id === id).ok;
test("a strong description passes all five checks", () => {
  const r = C.checkDescription("I founded a coding club at my school and taught 25 students Python. Three of them won the regional hackathon.");
  eq(r.okCount, 5, JSON.stringify(r.checks));
});
test("over 500 characters fails the hard limit and says by how much", () => {
  const r = C.checkDescription("I led ".padEnd(520, "x")); eq(byId(r, "length"), false); ok(/by 20/.test(r.checks[0].label), r.checks[0].label);
});
test("classwork (valedictorian, grades) is flagged; a real project is not", () => {
  eq(byId(C.checkDescription("I was valedictorian with a 4.0 GPA."), "classwork"), false);
  eq(byId(C.checkDescription("I scored 100% in Physics and got a medal."), "classwork"), false);
  eq(byId(C.checkDescription("I founded a coding club and taught 25 students Python."), "classwork"), true);
});
test("every accomplishments-guide line is non-empty text", () => {
  const G = D.ACC_GUIDE; ok(G.counts.length >= 8 && G.ask.length >= 3); ok([G.notCounts, G.evidenceGood, G.evidenceWeak, G.contact].every(x => typeof x === "string" && x.length > 20));
});
test("no 'I did' sentence: role check fails", () => { eq(byId(C.checkDescription("The club grew to 40 members."), "role"), false); });
test("no number or outcome: impact check fails", () => { eq(byId(C.checkDescription("I organized meetings for the club."), "impact"), false); });
test("'at my school' is not impact by itself", () => { eq(byId(C.checkDescription("I organized events at my school with my team."), "impact"), false); });
test("vague filler is named", () => {
  const r = C.checkDescription("I was involved in various activities, helped with events, etc.");
  eq(byId(r, "specific"), false); ok(/various/.test(r.checks[3].label) && /helped with/.test(r.checks[3].label), r.checks[3].label);
});
test("empty text fails length (nothing to save yet)", () => { eq(byId(C.checkDescription("   "), "length"), false); });

console.log("Calendar, text, backup");
test(".ics has one event per study day plus 2 deadlines, CRLF line endings, folded lines", () => {
  const p = C.buildPlan(C.model(fresh(), {}, TODAY), { minutes: 60, days: everyday });
  const ics = C.planToICS(p, new Date("2026-11-29T12:00:00Z"));
  eq((ics.match(/BEGIN:VEVENT/g) || []).length, p.days.length + 2);
  eq((ics.match(/DTSTART;VALUE=DATE:20270112/g) || []).length, 2, "admissions and aid are both due Jan 12"); ok(!/[^\r]\n/.test(ics), "bare LF found");
  ics.split("\r\n").forEach(l => ok(l.length <= 75, "long line: " + l.slice(0, 30)));
});
test("ics escapes commas and semicolons in text", () => {
  const ics = C.planToICS({ days: [{ date: "2026-12-01", total: 5, items: [{ name: "A, B; C", minutes: 5 }] }], round: null });
  ok(ics.includes("A\\, B\\; C"));
});
test("formatMinutes", () => {
  eq([C.formatMinutes(7), C.formatMinutes(45), C.formatMinutes(130), C.formatMinutes(180), C.formatMinutes(0)], ["7 min", "45 min", "2 h 10 min", "3 h", "0 min"]);
});
test("counselor email names the chosen round and its deadline", () => {
  ok(C.counselorEmail(D.DEADLINES[2]).includes("Regular Decision II, deadline March 2, 2027"));
});
test("follow-up email has no blank 'null' lines", () => { ok(!C.followUpEmail(null, 8).includes("null")); });
test("backup round-trips and rejects other files", () => {
  const s = fresh(); s.done.part1 = true; s.accomplishments = 4;
  const back = C.importBackup(C.exportBackup(s, { math: { at: "t", signal: "x" } }));
  eq(back.state.done, { part1: true }); eq(back.state.accomplishments, 4); eq(Object.keys(back.auto), ["math"]);
  let threw = false; try { C.importBackup("{\"a\":1}"); } catch (e) { threw = true; } ok(threw);
});
test("view-only share code round-trips steps, round and date, and rejects junk", () => {
  const s = fresh(); C.setStepDone(s, {}, "part1", true, TODAY); C.setStepDone(s, {}, "math", true, TODAY); s.round = "rd2"; s.asked = true;
  const code = C.shareCode(s, TODAY);
  ok(/^[A-Za-z0-9_-]+$/.test(code), "url-safe");
  const back = C.readShareCode(code);
  eq(Object.keys(back.state.done).sort().join(","), "math,part1"); eq(back.state.round, "rd2"); eq(back.state.asked, true); eq(back.date, TODAY);
  eq(C.readShareCode("not-a-code"), null); eq(C.readShareCode(""), null);
});
test("financial aid sub-steps: known ids kept, junk dropped, and every step has an https link", () => {
  eq(Object.keys(C.normalizeState({ aidSteps: { css: true, documents: true, hack: true, questionnaire: "yes" } }).aidSteps).sort().join(","), "css,documents");
  eq(D.AID_STEPS.length, 3); ok(D.AID_STEPS.every(a => /^https:\/\//.test(a.link.url)));
});
test("counselor emails exist in English, Spanish and Russian, with the round's deadline in that language", () => {
  const r = D.DEADLINES.find(x => x.id === "rd1");
  ok(/Transcript request/.test(C.counselorEmail(r, "en")) && /January 12, 2027/.test(C.counselorEmail(r, "en")));
  ok(/Asunto:/.test(C.counselorEmail(r, "es")) && /enero/.test(C.counselorEmail(r, "es")) && /admissions@minerva\.edu/.test(C.counselorEmail(r, "es")));
  ok(/Тема:/.test(C.counselorEmail(r, "ru")) && /января/.test(C.counselorEmail(r, "ru")));
  ok(/Seguimiento/.test(C.followUpEmail(r, 7, "es")) && /hace 7 días/.test(C.followUpEmail(r, 7, "es")));
  eq(C.counselorEmail(r, "xx"), C.counselorEmail(r, "en"), "unknown language falls back to English");
  eq(C.normalizeState({ emailLang: "ru" }).emailLang, "ru"); eq(C.normalizeState({ emailLang: "fr" }).emailLang, "en");
});
test("Ask: questions find the sourced answer, off-topic gets no guess", () => {
  eq(C.askBuddy("Do I need the SAT?", "auto").matches[0].fact.id, "tests");
  eq(C.askBuddy("Is there an application fee?", "auto").matches[0].fact.id, "fee");
  eq(C.askBuddy("Is Minerva accredited or a scam?", "auto").matches[0].fact.id, "accredited");
  eq(C.askBuddy("Can I apply on my phone?", "auto").matches[0].fact.id, "device");
  eq(C.askBuddy("what is the weather in Berlin", "auto").kind, "none");
  eq(C.askBuddy("", "auto").kind, "empty");
});
test("Ask: accomplishments are sorted into Minerva's categories, classwork is flagged", () => {
  const cat = t => C.askBuddy(t, "auto").categories.map(c => c.cat.id);
  ok(cat("I worked 15 hours a week at a bakery to help my family pay rent for two years").includes("work"));
  ok(cat("I organized a fundraiser on GoFundMe and raised $2,000 for the local shelter").includes("volunteering"));
  ok(cat("I sing in my school choir of 26 members and we performed for 1,200 people").includes("arts"));
  ok(cat("I published a paper with a professor and presented it at a conference").includes("research"));
  const v = C.askBuddy("I was valedictorian with a 4.0 GPA", "accomplishment"); eq(v.kind, "accomplishment"); eq(v.classwork, true);
  ok(D.ACC_CATEGORIES.every(c => c.ask.length >= 3 && c.good && c.weak && c.words.length >= 5));
});
test("chat: small talk and commands are recognised, real questions are not", () => {
  eq(C.chatIntent("hi"), "greet"); eq(C.chatIntent("Hello!"), "greet"); eq(C.chatIntent("thanks so much"), "thanks");
  eq(C.chatIntent("what can you do?"), "about"); eq(C.chatIntent("help me categorize my accomplishment"), "accHelp");
  eq(C.chatIntent("show all topics"), "topics"); eq(C.chatIntent("I want to talk to a real person"), "person"); eq(C.chatIntent("key dates"), "dates");
  eq(C.chatIntent("Do I need the SAT?"), null); eq(C.chatIntent("I volunteer at a shelter"), null);
});
test("badge text", () => {
  eq(C.badgeText(C.model(fresh(), {}, TODAY)), ""); const s = fresh(); s.done.part1 = true;
  eq(C.badgeText(C.model(s, {}, TODAY)), "1/16"); eq(C.badgeText(C.model(doneAll(fresh()), {}, TODAY)), "✓");
});

console.log("\n" + passed + " passed, " + failed + " failed");
process.exit(failed ? 1 : 0);
