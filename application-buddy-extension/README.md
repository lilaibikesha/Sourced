# Minerva Application Buddy (Chrome extension)

A side panel that shows applicants where they are in the Minerva University undergraduate application, what to do next, and how to fit the rest into their week. It also answers "can I trust this?" questions with links to official sources.

Independent student project. Not affiliated with Minerva University.

**Privacy in one line:** progress is stored only in this browser (`chrome.storage.local`). The extension makes no network requests and has no server. See [PRIVACY.md](PRIVACY.md).

- Landing page: https://lilaibikesha.github.io/Sourced/application-buddy/
- Try it without installing (fake application + real panel): https://lilaibikesha.github.io/Sourced/application-buddy-extension/test/run-fake-application.html
- What changed: [CHANGELOG.md](CHANGELOG.md)

## What it does (v0.4.0)

**Progress tab**
- Progress bar and "about X of work left" for the 16 required steps of the real Admission Center (Part 1, six challenges, Close Part 2, Accomplishments, Close Part 3, Academic Performance, Verify ID, Parent/Guardian, Disciplinary Record, Close This Section, Submit). Financial aid is optional and not counted.
- **Next step** that fits the time you have right now (15 min, 30 min, 1 hour, 2+ hours), following the real lock rules: everything opens after Part 1, Expression needs Verify ID, each Close needs its section, Submit needs all four parts closed.
- **What to have ready** for that step (laptop and webcam for challenges, a stand-alone calculator for Math, a photo ID for Verify ID, and so on).
- **Accommodations reminder** before the first timed challenge (email disabilityservices@minerva.edu first, from Minerva's FAQ).
- **Counselor**: copy a ready email, then a follow-up nudge with a second email after 7 days if Academic Performance isn't done.
- **Accomplishments meter** with the same labels as the real Part 3 page (3 Minimum, 5 Excellent!, 6 Perfect!). On test pages the count is detected automatically.
- **Check a description before you paste it**: a 500-character counter (the form's real limit) and three rules of thumb from Minerva's tips (says what you did, shows impact, no vague filler). Never saved.
- **Round picker** (Regular Decision I or II; closed rounds are greyed out) with a live countdown, aid deadline and decision date.
- **Financial aid reminder** in the last 21 days before the aid deadline, if you haven't decided yet.
- **Checklist** with an ⓘ per step, plus backup to a file, restore, and a two-click reset.
- **Copy progress summary**: a plain-text list of done and remaining steps (no answers) to paste into a message to a counselor, mentor or family. A first-run welcome card and a "steps done this week" line keep it friendly.
- **Undo** after every "Mark done", and steps can be ticked right in the plan.

**My plan tab**
- Pick minutes per day and which weekdays you can work. Buddy spreads the remaining steps over your study days in a valid order, never puts more than 2 timed challenges on one day, and splits Accomplishments into sittings.
- Tells you the day you'll finish and how many days that leaves before the deadline. If it doesn't fit, it suggests the smallest daily time that does, or points to the next round.
- **Add to my calendar (.ics)**: all-day events for each study day plus the deadline and aid deadline. Works with Google Calendar, Apple Calendar and Outlook. The file is made on your device.
- **Remind me on study days** (opt-in): one notification at the time you pick, only on days with planned work and in the last 3 days before the deadline.

**Ask Buddy tab** (a chat; it replaced the "Can I trust this?" / Q&A tab)
- 19 searchable answers (accreditation, fee, SAT/ACT, timing, deadlines, cost, aid for international students, applying for aid late, FAFSA, aid deadline time, confirmation email, accommodations, technical problems, Common App, binding, reapplying, counselors, free workshops). Every answer links to its source, and independent sources (like the accreditor's own directory) are marked. All were rechecked on Nov 29, 2026.
- Key dates table, contact links, and a "Report a mistake" link.

**Looks**
- Minerva application style, with **dark mode** that follows your computer.

**Toolbar**
- The icon's badge shows progress ("5/16", then a check mark). Shortcut: **Alt+Shift+B** opens the panel (change it at `chrome://extensions/shortcuts`).

**Auto-detection (prototype, test pages only)**
- `detector.js` reads the status labels the Admission Center shows ("Challenge Complete", a part card saying "Complete", "Verification Complete!", "your application has been submitted") and, on the Part 3 page, counts empty "Achievement N" slots.
- `content.js` stores only `{ stepId: { at, signal } }` and an accomplishments count (a number). It never reads form values or typed answers, and never stores names or accomplishment titles.
- The content script matches only `http://localhost/*` and `http://127.0.0.1/*`. It does **not** run on minerva.edu until Minerva's privacy review is done. To pilot on staging later, add that origin to `content_scripts.matches` after the review.

## Install (developer mode)

1. Download [application-buddy-0.4.0.zip](https://github.com/lilaibikesha/Sourced/releases/download/buddy-v0.4.0/application-buddy-0.4.0.zip) from the [latest release](https://github.com/lilaibikesha/Sourced/releases) and unzip it (or use this folder from a copy of the repo).
2. Open `chrome://extensions` and turn on **Developer mode** (top right).
3. Click **Load unpacked** and choose the unzipped folder (or this `application-buddy-extension` folder, not the repo root, which has its own unrelated `manifest.json`).
4. Click the toolbar icon (pin it from the puzzle-piece menu) or press Alt+Shift+B.

Progress from v0.2 carries over: v0.3 uses the same storage key and adds new fields with defaults.

## Files

| File | What it is |
|---|---|
| `buddy-data.js` | Everything Buddy knows: steps, times, prep lists, deadlines, facts and their sources. **Edit content here.** |
| `buddy-core.js` | The rules, with no DOM: locks, next step, plan builder, calendar file, emails, backup, badge, reminders. |
| `panel.html`, `panel.css`, `panel.js` | The side panel UI. |
| `background.js` | Service worker: opens the panel, badge, reminder alarm and notification. |
| `detector.js`, `content.js` | Auto-detection prototype (local test pages only). |
| `storage-shim.js` | Lets `panel.html` run as a normal web page for tests and the public demo. Does nothing inside the extension. |
| `package.sh` | Builds `application-buddy-<version>.zip` (developer build). `--store` builds `application-buddy-<version>-store.zip` for the Chrome Web Store, without the localhost detector. |
| `test/` | Tests, the fake portal and the demo page. |

## Tests

From the repo root:

```bash
node application-buddy-extension/test/core-tests.mjs        # 57 checks: steps, locks, plan, reminders, calendar, backup
node application-buddy-extension/test/background-tests.mjs  # 8 checks: badge, alarms, notifications (fake chrome object)
```

Browser checks: serve the repo (`python3 -m http.server 8765`) and open `http://127.0.0.1:8765/application-buddy-extension/test/detector-test.html` (14 detector cases) and `.../test/panel-smoke-test.html` (22 UI checks that click through the real panel). The fake end-to-end run is `.../test/run-fake-application.html`. GitHub Actions runs all four suites (101 checks) on every change and attaches both packaged zips to the run.

## Updating facts and dates

1. Reopen the official page first. Only change what the page supports.
2. Edit `buddy-data.js` (`DEADLINES`, `FACTS`, `PREP`, `STEPS`) and update `CHECKED_ON`.
3. Run the core tests. One test pins the deadline table, so update it on purpose when the dates change.
4. Bump `version` in `manifest.json` and add a line to `CHANGELOG.md`.
