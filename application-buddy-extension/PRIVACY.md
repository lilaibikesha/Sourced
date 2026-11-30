# Privacy policy: Minerva Application Buddy

Last updated: November 29, 2026 (version 0.4.0)

Application Buddy is an independent student project. It is not made by, affiliated with, or endorsed by Minerva University.

## The short version

- Everything Buddy saves stays in your browser, in `chrome.storage.local`.
- Buddy makes **no network requests**. It has no server, no analytics, no ads and no trackers.
- Buddy never stores your application answers, your name, your email or anything you type into Minerva's application.

## What is stored, and where

All of this lives in `chrome.storage.local` on your computer:

| What | Example | Why |
|---|---|---|
| Steps you ticked, and the day you ticked them | `{ "part1": true }`, `{ "part1": "2026-11-29" }` | To show your progress and "steps done this week" |
| Whether you asked your counselor, and the date | `true`, `2026-11-29` | To remind you to follow up after 7 days |
| Your choices | time available, round, plan days, minutes per day, reminder time | To build your next step and plan |
| How many accomplishments you saved | `4` | For the Part 3 meter. A number only, never the titles |
| Steps detected on a page (test pages only) | `{ "math": { "at": "2026-11-29T18:00:00Z", "signal": "card-challenge-complete" } }` | To tick steps for you |

## Auto-detection

Buddy's page reader only runs on local test pages (`localhost` and `127.0.0.1`). It does **not** run on minerva.edu. On those test pages it reads visible status labels such as "Challenge Complete" and counts empty "Achievement N" slots. It never reads form fields or typed answers (one of the automated tests checks this), and it never stores names, answers or accomplishment titles. Only step ids, a timestamp, the label that matched, and a count leave the page, and only into your own browser storage. If detection is ever enabled on Minerva's site, it will only be after Minerva's privacy review, and this policy will be updated first.

## Permissions

| Permission | Used for |
|---|---|
| `storage` | Saving the progress listed above in your browser |
| `sidePanel` | Showing Buddy in Chrome's side panel |
| `alarms` | The optional study-day reminder (off unless you turn it on) |
| `notifications` | Showing that reminder |

Buddy does not ask for access to your browsing history, tabs or any website (except local test pages for the detection prototype).

## The description checker

"Check a description before you paste it" reads only the text box inside the panel, to count characters and run its rules of thumb. That text is never stored, not even in your browser, and it disappears when the panel closes.

## Files you create

"Download backup" and "Add to my calendar (.ics)" create files on your device. Buddy does not upload them anywhere. What you do with them (for example, importing the calendar file into Google Calendar) is up to you.

## Removing your data

Use **Reset my progress** in the checklist, or remove the extension at `chrome://extensions`. Both delete everything Buddy stored.

## Links

Buddy links to official pages (minerva.edu, wscuc.org). Opening a link takes you to that website, which has its own privacy policy.

## Contact

Questions or problems: open an issue at https://github.com/lilaibikesha/Sourced/issues
