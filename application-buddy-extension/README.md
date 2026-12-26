# Minerva Application Buddy

A free helper for students applying to Minerva University's undergraduate program. It shows your next step, spreads the rest of the application over your week, and answers questions using only official sources.

It comes in two versions built from the same code: a **website** and a **Chrome side panel**.

Independent student project. Not affiliated with Minerva University. Official requirements are always at [minerva.edu/apply](https://www.minerva.edu/apply/).

**Privacy in one line:** your progress stays in your own browser. Buddy has no server, no account and no tracking. See [PRIVACY.md](PRIVACY.md).

## Try it

- **Use it in your browser** (nothing to install): https://lilaibikesha.github.io/Sourced/application-buddy/app/
- **Practice run** (a fake application next to the real panel): https://lilaibikesha.github.io/Sourced/application-buddy-extension/test/run-fake-application.html
- **Landing page**: https://lilaibikesha.github.io/Sourced/application-buddy/
- **Add Buddy to your own site**: https://lilaibikesha.github.io/Sourced/application-buddy/share.html
- **What changed**: [CHANGELOG.md](CHANGELOG.md)

## What it does (v0.12)

**Progress tab**
- Progress and time left for the 16 required steps of the real application, in the real order and with the real lock rules. Financial aid is optional and not counted.
- Your round's deadline with a countdown, plus its financial aid and decision dates. A small **change** link switches rounds.
- One **next step** that fits the time you have, with what to have ready. **Mark done** has an Undo and sets off fireworks (off if your computer is set to reduce motion).
- **More help** (closed by default): counselor emails in English, Spanish or Russian with a follow-up after 7 days, financial aid in 3 steps, what counts as an accomplishment, a description checker, and free workshops.
- A **checklist** with an ⓘ per step, a view-only link for family or a counselor (the family summary is in English, Spanish or Russian), backup and restore, and reset.

**My plan tab**
- Your finish date and next 3 study days (**Show all** for the rest).
- **Change my schedule**: time per day, weekdays, days off, finishing 2 days early, and optional study-day reminders in the extension.
- Never more than 2 timed challenges in a day. If the plan doesn't fit, Buddy suggests a daily time that does, or the next round.
- **Add to my calendar**: a file that works with Google, Apple and Outlook calendars. It's made on your device.

**Ask Buddy tab**
- A chat with 28 answers in 5 topics. Every answer links to its source, and Buddy says when it doesn't know instead of guessing.
- Tell it about an accomplishment and it helps you sort it and make it stronger.
- It isn't an AI service. It runs on your device, and nothing you type is saved or sent.

**In Chrome**, the toolbar icon shows your progress ("5/16"). **Alt+Shift+B** opens the panel.

## Install the Chrome extension

1. Download `application-buddy-<version>.zip` from the [latest release](https://github.com/lilaibikesha/Sourced/releases/latest) and unzip it.
2. Open `chrome://extensions` and turn on **Developer mode** (top right).
3. Click **Load unpacked** and choose the unzipped folder.
4. Click the toolbar icon (pin it from the puzzle-piece menu).

> Versions 0.12.0 and older say Regular Decision I closes on January 5. The correct date is **January 12, 2027**. If there is no newer release yet, use the website, which is up to date.

## Auto-detect (prototype, practice pages only)

On practice and test pages, Buddy can tick steps off by itself. It reads status labels such as "Challenge Complete" and counts the accomplishment slots. It never reads form fields or typed answers.

It runs only in the online practice run and on local pages (`localhost` and `127.0.0.1`). It does **not** run on minerva.edu, and won't unless Minerva's privacy review approves it. The Chrome Web Store build leaves it out completely.

## Files

| File | What it is |
|---|---|
| `buddy-data.js` | Everything Buddy knows: steps, times, deadlines, answers and their sources. **Edit content here.** |
| `buddy-core.js` | The rules: locks, next step, plan, calendar file, emails, backup, reminders. |
| `panel.html`, `panel.css`, `panel.js` | What you see. The website uses these files too. |
| `background.js` | Chrome only: opens the panel, shows the badge and sends reminders. |
| `detector.js`, `content.js` | The auto-detect prototype. |
| `storage-shim.js` | Lets the panel save progress when it runs as a normal web page. |
| `package.sh` | Builds the zip. Add `--store` for the Chrome Web Store version. |
| `test/` | Tests, the fake application and the practice run. |
| [`../application-buddy/`](../application-buddy/) | The website: landing page, web app (`app/`) and embed code. |

## Tests

From the repo root:

```bash
node application-buddy-extension/test/core-tests.mjs        # 69 checks: steps, plan, deadlines, emails, chat
node application-buddy-extension/test/background-tests.mjs  # 9 checks: badge and reminders
node application-buddy-extension/test/check-sources.mjs     # compares Buddy with Minerva's live pages (needs internet)
```

For the browser tests, run `python3 -m http.server 8765` and open these under `http://127.0.0.1:8765/application-buddy-extension/test/`:

- `detector-test.html`: 15 auto-detect cases
- `panel-smoke-test.html`: 40 checks that click through the panel
- `web-app-test.html`: 14 website checks. It erases Buddy progress saved at that local address.

GitHub runs the core, background and browser tests whenever these folders change. The source check runs every Monday and opens an issue if Minerva's pages change.

## Updating facts and dates

1. Open the official page first. Only change what it supports.
2. Edit `buddy-data.js`. If you rechecked every fact, update `CHECKED_ON` too.
3. Deadlines are also in [`../data.json`](../data.json) for the Application Planner. Change both.
4. Run the tests. Some check exact dates on purpose, so update them when a date changes.
5. Add a line to `CHANGELOG.md`. Bump `version` in `manifest.json` when you make a release.
