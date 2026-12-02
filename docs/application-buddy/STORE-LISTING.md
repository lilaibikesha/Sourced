# Chrome Web Store listing (draft for v0.12.0)

Everything needed to publish Application Buddy, ready to paste into the Chrome Web Store developer dashboard. **Not submitted yet.** Publishing needs a developer account ($5 one-time fee) and, because the extension helps with Minerva's process, Minerva's OK first (see "Before publishing").

## Package

Run `bash application-buddy-extension/package.sh --store` (or download it from the latest GitHub Actions run). Upload **`application-buddy-0.12.0-store.zip`** (also attached to the [v0.12.0 release](https://github.com/lilaibikesha/Sourced/releases/tag/buddy-v0.12.0)). The store build is the same extension without the localhost-only detection prototype, so it asks for no site access at all.

## Store listing tab

**Name** (manifest): Minerva Application Buddy

**Summary** (132 characters max, from the manifest):
> Unofficial helper for the Minerva application: next step, day-by-day plan and sourced facts. Your progress stays on your device.

**Category:** Education (Productivity is an alternative)

**Language:** English

**Description:**
> Applying to Minerva University and not sure what to do next? Application Buddy sits in Chrome's side panel next to the application and keeps it simple.
>
> WHAT TO DO NEXT
> • Your progress through the 16 required steps, and about how much work is left
> • The next step that fits the time you have right now, following the real order (for example, Verify ID before the Expression challenge)
> • What to have ready before each step: laptop and webcam, a stand-alone calculator for Math, a photo ID for Verify ID
> • A ready-to-send email for your school counselor, and a follow-up reminder a week later
> • What counts as an accomplishment, good vs. weak evidence, and a checker for your description, all based on Minerva's own advice (never saved)
> • Share a view-only link of your progress with a parent, counselor or mentor
> • Fireworks when you finish a step
>
> A PLAN FOR YOUR WEEK
> • Pick how many minutes a day and which days you can work
> • Buddy spreads what's left over your days, never more than two timed challenges in one day
> • See the day you'll finish, add the plan to Google, Apple or Outlook calendar, and get optional study-day reminders
>
> ASK BUDDY
> • A chat with straight answers in 5 topics (Is Minerva accredited? Is there a fee? What does it cost? Do I need the SAT? What counts as an accomplishment?) with a link to the official source for each one
> • Key dates for each round, including the financial aid deadline
>
> PRIVATE BY DESIGN
> • Your progress stays in your browser. No account, no server, no analytics, no network requests.
> • Buddy never stores your application answers or personal details.
>
> Application Buddy is an independent student project. It is not affiliated with or endorsed by Minerva University. Always confirm requirements on minerva.edu.

**Screenshots** (ready, 1280×800, in [`store/`](store/)): retaken Dec 1, 2026 for v0.6.0 from `test/run-fake-application.html` (the practice application with a made-up "Sample Student"), so no real application or person appears.
1. `screenshot-1-next-step.png`: Progress tab next to the practice Admission Center (deadline, your next step, today's plan)
2. `screenshot-2-my-plan.png`: My plan tab with the finish date and day list
3. `screenshot-3-can-i-trust-this.png`: sourced answers with the independent WSCUC source
4. `screenshot-4-checklist.png`: the accomplishments helper ("Not sure what counts?")

**Small promo tile** (ready, 440×280): [`store/promo-tile-440x280.png`](store/promo-tile-440x280.png).

## Privacy practices tab

**Single purpose:**
> Helps applicants track their progress through the Minerva University undergraduate application and plan the remaining steps.

**Permission justifications:**

| Permission | Justification |
|---|---|
| `storage` | Saves the applicant's ticked steps and settings locally so progress is still there next time. |
| `sidePanel` | The whole interface is a side panel shown next to the application. |
| `alarms` | Schedules the optional daily study reminder at the time the user picks. Off by default. |
| `notifications` | Shows that optional study reminder. |
| (no host permissions) | The store build has no content script. The localhost-only detector exists only in the developer zip. |

**Remote code:** No, I am not using remote code.

**Data usage:** Check **none** of the data types. Nothing is collected or transmitted. Certify all three statements (not sold, not used for unrelated purposes, not used for creditworthiness).

**Privacy policy URL:** https://github.com/lilaibikesha/Sourced/blob/main/application-buddy-extension/PRIVACY.md (or the Pages copy at https://lilaibikesha.github.io/Sourced/application-buddy/#privacy)

## Before publishing

1. **Ask Minerva (Ben).** The name uses "Minerva" and the extension guides people through Minerva's process. Get written OK for the name and listing, or rename to something like "Application Buddy for Minerva applicants".
2. **Use the `-store` zip.** It leaves out the localhost detector, which keeps the review simple. If Minerva later approves detection on its site, add that origin to a store build and update PRIVACY.md first.
3. **Recheck facts** in `buddy-data.js` on the day you submit, and bump `CHECKED_ON`.
4. **Visibility:** start as **Unlisted** so only people with the link (the cohort, Minerva staff) can install it, then switch to Public after feedback.
