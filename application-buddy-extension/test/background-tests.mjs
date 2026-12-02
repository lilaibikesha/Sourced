// Tests for background.js, with a small fake `chrome` object (no browser needed).
// Run from the repo root:   node application-buddy-extension/test/background-tests.mjs
import fs from "node:fs";
import vm from "node:vm";
import path from "node:path";
import { fileURLToPath } from "node:url";

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const log = { badge: [], color: [], title: [], alarms: {}, notes: [], tabs: [] };
const listeners = { changed: [], installed: [], startup: [], alarm: [], click: [] };
const store = {};

const chrome = {
  sidePanel: { setPanelBehavior: async () => {} },
  action: {
    setBadgeText: async o => log.badge.push(o.text),
    setBadgeBackgroundColor: async o => log.color.push(o.color),
    setBadgeTextColor: async () => {},
    setTitle: async o => log.title.push(o.title),
  },
  storage: {
    local: {
      get: async keys => Object.fromEntries([].concat(keys).filter(k => k in store).map(k => [k, structuredClone(store[k])])),
      set: async items => {
        const changes = {};
        for (const [k, v] of Object.entries(items)) { changes[k] = { oldValue: store[k], newValue: v }; store[k] = structuredClone(v); }
        listeners.changed.forEach(fn => fn(changes, "local"));
      },
    },
    onChanged: { addListener: fn => listeners.changed.push(fn) },
  },
  runtime: { onInstalled: { addListener: fn => listeners.installed.push(fn) }, onStartup: { addListener: fn => listeners.startup.push(fn) } },
  alarms: {
    clear: async name => { delete log.alarms[name]; return true; },
    create: async (name, info) => { log.alarms[name] = info; },
    onAlarm: { addListener: fn => listeners.alarm.push(fn) },
  },
  notifications: {
    create: async (id, opts) => log.notes.push({ id, ...opts }),
    clear: async () => {},
    onClicked: { addListener: fn => listeners.click.push(fn) },
  },
  tabs: { create: o => log.tabs.push(o.url) },
};

const ctx = vm.createContext({ chrome, console, structuredClone, Date, setTimeout });
ctx.globalThis = ctx;
ctx.importScripts = (...files) => files.forEach(f => vm.runInContext(fs.readFileSync(path.join(dir, f), "utf8"), ctx, { filename: f }));
vm.runInContext(fs.readFileSync(path.join(dir, "background.js"), "utf8"), ctx, { filename: "background.js" });

const settle = () => new Promise(r => setTimeout(r, 30));
let passed = 0, failed = 0;
async function test(name, fn) {
  try { await fn(); passed++; console.log("  ok   " + name); }
  catch (e) { failed++; console.log("  FAIL " + name + "\n       " + e.message); }
}
const ok = (c, m) => { if (!c) throw new Error(m || "expected true"); };
const KEY = "minervaBuddy.v2";
const everyday = [true, true, true, true, true, true, true];

console.log("background.js");
await test("install sets an empty badge (nothing done yet)", async () => {
  listeners.installed.forEach(fn => fn()); await settle();
  ok(log.badge.at(-1) === "", "badge " + JSON.stringify(log.badge.at(-1)));
});
await test("ticking Part 1 updates the badge to 1/16 and the tooltip", async () => {
  await chrome.storage.local.set({ [KEY]: { done: { part1: true }, plan: { minutes: 60, days: everyday, finishEarly: true } } }); await settle();
  ok(log.badge.at(-1) === "1/16", log.badge.at(-1)); ok(/1 of 16/.test(log.title.at(-1)));
});
await test("reminders are off by default: no alarm", async () => { ok(!log.alarms["buddy-reminder"]); });
await test("turning reminders on schedules one alarm in the next 24 hours", async () => {
  await chrome.storage.local.set({ [KEY]: { ...store[KEY], reminder: { on: true, time: "17:00" } } }); await settle();
  const a = log.alarms["buddy-reminder"]; ok(a, "no alarm");
  const ms = a.when - Date.now(); ok(ms > 0 && ms <= 86400000, "when in " + ms + " ms");
});
await test("the alarm shows today's plan as a notification, then reschedules", async () => {
  listeners.alarm.forEach(fn => fn({ name: "buddy-reminder" })); await settle();
  const n = log.notes.at(-1); ok(n && n.title === "Today's Minerva application plan", JSON.stringify(n));
  ok(/min\)/.test(n.message), n.message); ok(log.alarms["buddy-reminder"], "not rescheduled");
});
await test("clicking the notification opens Minerva's application", async () => {
  listeners.click.forEach(fn => fn("buddy-today"));
  ok(log.tabs.at(-1) === "https://www.minerva.edu/application/1/", log.tabs.at(-1));
});
await test("no 'today's plan' notification on a day off", async () => {
  const before = log.notes.length;
  await chrome.storage.local.set({ [KEY]: { ...store[KEY], plan: { ...store[KEY].plan, offDates: [ctx.BuddyCore.todayISO()] } } }); await settle();
  listeners.alarm.forEach(fn => fn({ name: "buddy-reminder" })); await settle();
  ok(!log.notes.slice(before).some(n => n.title === "Today's Minerva application plan"), JSON.stringify(log.notes.slice(before)));
  await chrome.storage.local.set({ [KEY]: { ...store[KEY], plan: { ...store[KEY].plan, offDates: [] } } }); await settle();
});
await test("turning reminders off clears the alarm", async () => {
  await chrome.storage.local.set({ [KEY]: { ...store[KEY], reminder: { on: false, time: "17:00" } } }); await settle();
  ok(!log.alarms["buddy-reminder"]);
});
await test("submitted: badge is a check mark in lime", async () => {
  const done = {}; ["part1", "understanding", "creativity", "math", "reasoning", "writing", "expression", "closePart2", "accomplishments",
    "closePart3", "academic", "verifyId", "parentGuardian", "disciplinary", "closeDocs", "submit"].forEach(k => done[k] = true);
  await chrome.storage.local.set({ [KEY]: { ...store[KEY], done, asked: true } }); await settle();
  ok(log.badge.at(-1) === "✓", log.badge.at(-1)); ok(log.color.at(-1) === "#b4d200");
});

console.log("\n" + passed + " passed, " + failed + " failed");
process.exit(failed ? 1 : 0);
