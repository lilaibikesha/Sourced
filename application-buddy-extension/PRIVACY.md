# Privacy policy: Minerva Application Buddy

Last updated: December 26, 2026 (covers version 0.12)

Application Buddy is an independent student project. It is not made by, affiliated with, or endorsed by Minerva University.

This policy covers both versions of Buddy: the **Chrome extension** and the **website**.

## The short version

- Your progress stays in your own browser. Buddy has no server, no account, no analytics, no ads and no trackers.
- The extension makes **no network requests**. The website only loads its own pages and files.
- Buddy never stores your application answers, your name, your email, or anything you type into Minerva's application.

## What is stored, and where

The extension saves this in Chrome's local storage (`chrome.storage.local`). The website saves it in your browser's storage for the site (`localStorage`). The two don't share progress.

| What | Example | Why |
|---|---|---|
| Steps you ticked, and the day you ticked them | `part1`, `2026-12-01` | To show your progress and "steps done this week" |
| Financial aid steps you ticked | `css` | To show which of the 3 aid steps are left |
| Whether you asked your counselor, and the date | `true`, `2026-12-01` | To remind you to follow up after 7 days |
| Your choices | time available, round, study days, minutes per day, days off, reminder time, email language | To build your next step, plan and emails |
| How many accomplishments you saved | `4` | For the accomplishments meter. A number only, never the titles |
| Whether you closed the welcome card | `true` | So it doesn't come back |
| Steps detected on a practice page | `math`, the time, and which label matched | To tick steps for you in the practice run |
| Language of the family summary (website only) | `es` | To remember your choice |

Days off are saved as dates only. Buddy doesn't ask why.

## Things you type

- **Ask Buddy**: your questions and accomplishments are answered on your device. They are not sent anywhere, not sent to an AI service, and not saved.
- **"Check a description before you paste it"**: the text is only used to count characters and run the tips. It is never saved, and it disappears when you close the panel.

## View-only links

"Copy view-only link" puts your progress inside the link itself: which steps are done, whether you asked your counselor, your round, and the date. It doesn't include your name or answers.

Nothing is stored on a server, but **anyone who has the link can see that progress**, and a link can't be cancelled after you share it. Opening someone's link doesn't change your own progress.

## Auto-detection

Buddy's page reader runs only on practice and test pages: the practice application on Buddy's own website, and local test pages (`localhost` and `127.0.0.1`). It does **not** run on minerva.edu.

On those pages it reads status labels such as "Challenge Complete" and counts empty "Achievement N" slots. It never reads form fields or typed answers (an automated test checks this), and it never stores names, answers or accomplishment titles.

If detection is ever enabled on Minerva's site, it will only be after Minerva's privacy review, and this policy will be updated first.

## The website

The website is hosted on GitHub Pages. GitHub logs visitors' IP addresses for security, as it does for every site it hosts. Buddy's author doesn't get those logs. See the [GitHub Privacy Statement](https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement).

If another website embeds Buddy, that website has its own privacy policy.

## Chrome extension permissions

| Permission | Used for |
|---|---|
| `storage` | Saving the progress listed above in your browser |
| `sidePanel` | Showing Buddy in Chrome's side panel |
| `alarms` | The optional study-day reminder (off unless you turn it on) |
| `notifications` | Showing that reminder |

Buddy does not ask for access to your browsing history, tabs or any website (except local test pages in the developer version).

## Files and text you copy

"Download backup" and "Add to my calendar" create files on your device. Buddy does not upload them. Copied emails and summaries go only where you paste them.

## Removing your data

- **Extension**: use **Reset my progress** in the checklist, or remove the extension at `chrome://extensions`.
- **Website**: use **Reset my progress**. To also clear the family summary language, clear this site's data in your browser settings.

## Links

Buddy links to other websites, such as minerva.edu and wscuc.org. They have their own privacy policies.

## Contact

Questions or problems: open an issue at https://github.com/lilaibikesha/Sourced/issues. Issues are public, so please don't include personal details.
