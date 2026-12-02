/* background.js: the extension's service worker.
   1. Opens the side panel from the toolbar icon (or Alt+Shift+B).
   2. Keeps the icon's badge showing progress ("5/16", then a check mark).
   3. Opt-in study-day reminders: one local notification at the time the applicant picked,
      only on days their plan has work (or in the last 3 days before the deadline).
   Reads chrome.storage.local only. No network requests. */
importScripts("buddy-data.js", "buddy-core.js");

const STORAGE_KEY = "minervaBuddy.v2";
const AUTO_KEY = "minervaBuddy.auto.v1";
const ALARM = "buddy-reminder";

chrome.sidePanel
  .setPanelBehavior({ openPanelOnActionClick: true })
  .catch(error => console.error(error));

async function read() {
  const saved = await chrome.storage.local.get([STORAGE_KEY, AUTO_KEY]);
  const state = BuddyCore.normalizeState(saved[STORAGE_KEY]);
  const m = BuddyCore.model(state, BuddyCore.normalizeAuto(saved[AUTO_KEY]));
  return { state, m };
}

async function refreshBadge() {
  try {
    const { m } = await read();
    const text = BuddyCore.badgeText(m);
    await chrome.action.setBadgeText({ text });
    await chrome.action.setBadgeBackgroundColor({ color: text === "✓" ? "#b4d200" : "#f0b91e" });
    if (chrome.action.setBadgeTextColor) await chrome.action.setBadgeTextColor({ color: "#000000" });
    await chrome.action.setTitle({ title: "Application Buddy: " + m.doneCount() + " of " + m.total + " steps done" });
  } catch (e) { console.error(e); }
}

// (Re)schedule the reminder alarm from the saved settings. One alarm, recomputed after each
// firing so daylight-saving changes never shift it by an hour.
async function scheduleReminder() {
  try {
    const { state } = await read();
    await chrome.alarms.clear(ALARM);
    if (!state.reminder.on || state.done.submit) return;
    const when = BuddyCore.nextReminderTime(state.reminder.time, new Date()).getTime();
    await chrome.alarms.create(ALARM, { when });
  } catch (e) { console.error(e); }
}

async function fireReminder() {
  try {
    const { state, m } = await read();
    if (state.reminder.on) {
      const plan = BuddyCore.buildPlan(m, { minutes: state.plan.minutes, days: state.plan.days, finishEarly: state.plan.finishEarly, offDates: state.plan.offDates });
      const msg = BuddyCore.reminderMessage(m, plan);
      if (msg) {
        await chrome.notifications.create("buddy-today", {
          type: "basic", iconUrl: "icons/icon128.png", title: msg.title, message: msg.message, priority: 0,
        });
      }
    }
  } catch (e) { console.error(e); }
  await scheduleReminder();
}

chrome.runtime.onInstalled.addListener(() => { refreshBadge(); scheduleReminder(); });
chrome.runtime.onStartup.addListener(() => { refreshBadge(); scheduleReminder(); });
chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== "local") return;
  if (changes[STORAGE_KEY] || changes[AUTO_KEY]) refreshBadge();
  if (changes[STORAGE_KEY]) {
    const before = BuddyCore.normalizeState(changes[STORAGE_KEY].oldValue).reminder;
    const after = BuddyCore.normalizeState(changes[STORAGE_KEY].newValue);
    if (before.on !== after.reminder.on || before.time !== after.reminder.time || !!after.done.submit) scheduleReminder();
  }
});
chrome.alarms.onAlarm.addListener(alarm => { if (alarm.name === ALARM) fireReminder(); });
// Clicking the reminder opens Minerva's application in a new tab (the side panel itself can
// only be opened by a click on the toolbar icon, a Chrome rule).
chrome.notifications.onClicked.addListener(id => {
  if (id !== "buddy-today") return;
  chrome.tabs.create({ url: BuddyData.SOURCES.application });
  chrome.notifications.clear(id);
});
