# Changelog: Minerva Application Buddy

## 0.12.1 (Dec 26, 2026): Regular Decision I is January 12

- **Regular Decision I deadline is now January 12, 2027** (was January 5), matching minerva.edu/apply on Dec 26, 2026. Admissions and financial aid are now due the same day.
- Ask Buddy: the description tips now read "Try adding: …" (they used to look like things the description already did), and tutoring or mentoring younger kids also counts as volunteering.

## 0.12.0 (Dec 2, 2026): Ask Buddy is a chat, 3 tabs

- **Ask Buddy is now a chat.** It greets you, answers in conversation, offers follow-up questions as buttons, and walks you through an accomplishment ("Help with an accomplishment", then tell it what you did). It also does key dates, all topics, and how to reach a real person. Answers still come only from Minerva's official pages, it says when it doesn't know instead of guessing, and nothing you type is saved or sent.
- **Q&A tab removed**: everything in it is in the chat now. Buddy has 3 tabs: Progress, My plan, Ask Buddy.
- Removed the intro text and the Either / A question / Sort my accomplishment buttons from Ask.
- Website: the checklist column shows only next to the Progress tab.

- The "I'm applying in" round picker is tucked behind a small **change** link next to the deadline.

## 0.11.0 (Dec 1, 2026): calmer Progress tab

- **Less on screen.** Progress now shows only your progress (with time left and the deadline), the next step, and today's plan. The counselor email, time picker, accomplishments, financial aid steps and workshops are folded into one **More help** row, closed by default.
- When the next step is "Email your counselor", the **Copy the email** button is right in the next-step card.
- The accomplishments card moves up under the next step only while Accomplishments is your next step.
- Fewer colored boxes: time left is a quiet line, the deadline and today's plan are no longer filled boxes (the deadline still turns orange in the last week), and lock notes in the checklist are grey instead of orange.

## 0.10.0 (Dec 1, 2026): Q&A, Ask, shorter plan

- **"Can I trust this?" is now "Q&A".**
- **New "Ask" tab**: type a question about the application and Buddy answers with its sourced Q&A (and says so when it has no sourced answer), or paste an accomplishment and Buddy sorts it into the kinds Minerva describes (competition, volunteering, leadership, startup or project, work or family, program or course, research, arts, award, overcoming an obstacle). For each it shows the questions that make an entry strong, good vs. weak evidence (from Minerva's own examples), the contact-person rule, a classwork warning, and the description check. Runs on the device: no AI service, nothing typed is saved or sent.

- **Shorter My plan**: it opens with "Done by <date>" and the next 3 study days ("Show all" for the rest). Time per day, days, days off, "finish early" and reminders are folded into **Change my schedule**, with a one-line summary like "1 h a day · Mon–Sat". The long explanation is now one small line inside it.

## 0.9.0 (Dec 1, 2026): days off in your plan, dates on done steps, practice financial aid

- **Days off** in My plan: add up to 10 specific dates (exams, travel, a family event) on top of the weekday chips. The plan skips them, and so do the daily reminders. Each one has a Remove button; past days off drop off the list.
- **"done Dec 1"** next to each step you ticked by hand in the checklist, from the date Buddy already saves. Detected steps keep "detected on page"; steps ticked before dates were saved show no date.
- **Practice application**: the "Financial Aid Center" button now opens a clearly labeled practice version of Minerva's 3 financial aid steps (CSS Profile, Financial Aid Questionnaire, documents) with fake checkboxes only. Nothing is uploaded and no real information is asked for. Buddy still leaves financial aid as a manual tick.
- Tests: 66 core, 9 background, 31 UI smoke checks, 15 detector cases, 14 website checks.

## 0.8.0 (Dec 1, 2026): counselor emails in 3 languages, website tests, link previews

- **Counselor emails in English, Spanish or Russian** ("Email in:" on the counselor and follow-up cards), with the deadline written in that language and a line saying Minerva communicates in English. Your choice is remembered.
- UI smoke test covers the aid steps, trust topics, email language and share link (27 checks). 63 core tests.
- **Website test** (`test/web-app-test.html`, 14 checks, in CI): the panel mounts, checklist column, saving, view-only links with the family summary in Spanish and Russian, viewing never touching your own progress, and embed mode. CI now also runs when the website folder changes.
- **Link previews**: sharing the website, landing page or a view-only link in WhatsApp, Telegram, iMessage or Slack now shows a proper card (title, description and image).
- Landing page: **"How we keep the facts right"** (official sources only, weekly check, fixed fast) and short **Spanish and Russian** introductions for families.
- `docs/application-buddy/AUTO-DETECT-PROPOSAL.md`: an opt-in plan (off by default, permission asked only when switched on) to tick steps from the real Admission Center, with the questions Minerva needs to answer.

## 0.7.0 (Dec 1, 2026): for families, financial aid, after you submit

- **Family view in English, Spanish and Russian**: the view-only page can be switched to Español or Русский (summary, "How you can help", step names, dates). The full tool stays in English and says so.
- **What happens next** after you submit: a short timeline (confirmation within 24 hours, aid deadline if open, decision date, enroll by May 1 with the $500 deposit; binding EA has 10 days). The submitted screen no longer repeats the same notes three times.

- **Family view**: opening a view-only link now starts with a plain summary (steps done, next step, days to the deadline) and "How you can help" (quiet room and a laptop for the challenges, counselor records, financial aid documents, parent contact details), with Minerva's contact emails.
- **Weekly source check** (`test/check-sources.mjs`, GitHub Action "Buddy source check", Mondays): confirms every source link still loads, the deadline table on minerva.edu/apply still has Buddy's dates, and key facts (cost, CSS code, fee policy, one-sitting rule, age, 6× workshop stat, accreditation) are still on the cited pages. If anything changed it opens an `aside-task` issue, which the hourly task queue picks up.
- Found by that check: Minerva's Financial Aid Handbook link (Google Drive) asks visitors to sign in, so the aid steps now link to the public financial aid page instead.
- The website can be added to a phone's home screen (app icon and name).

- **Financial aid in 3 steps** ("Applying for financial aid?" card): CSS Profile (school code 6033, fee, no waivers), Minerva's Financial Aid Questionnaire, then income statements and 12 months of parent/guardian bank statements. Tick each one; finishing all 3 ticks the financial aid step. From Minerva's financial aid page, with links to the CSS Profile, Financial Aid Center and Financial Aid Handbook.
- **"Words to know"** topic in "Can I trust this?": CSS Profile, transcript, Early Action vs. Regular Decision, need-aware, work-study. 28 sourced answers in 5 topics.
- My plan reminds you that financial aid isn't in the plan, with its deadline and a link to the 3 steps.

- **Accessibility pass** with axe-core on the website, landing page, share page, panel and practice application, in light and dark mode: fixed low-contrast text (counselor card note, closed rounds in the dates table, practice-application labels), heading order in the trust tab, and added landmarks and a page heading. All pages now report 0 violations.
- **Install walkthrough** on the landing page: each step has a small picture of what to click in Chrome (Developer mode, Load unpacked, the puzzle piece and pin), plus "Something didn't work?" fixes for the 3 most common problems.
- `docs/application-buddy/SHARE-FORMAT.md`: how Parent Hub (or any app) can read a view-only link, with the step ids.
- Chrome Web Store screenshots retaken for the current design, and the listing text updated.

## 0.6.0 (Dec 1, 2026): help with accomplishments, deadline urgency

- **"Not sure what counts?"** in the Accomplishments card: what Minerva counts (jobs, family work, leadership without a title, projects, competitions, research, art, volunteering, programs, overcoming obstacles), what to skip (regular classwork), questions that make an entry strong, good vs. weak evidence, and the contact-person rule. Every line comes from Minerva's two official blog posts on accomplishments, linked in the card.
- The description checker has a 5th check: it flags classwork (valedictorian, GPA, exam scores), which Minerva asks you not to list.
- 2 new sourced answers: what counts as an accomplishment, and what evidence to attach. 23 in total.
- **Last week before the deadline**: the deadline box turns orange with a short "don't leave it to the last evening" note.
- The counselor email now covers schools that send transcripts through Parchment or Scoir (to admissions@minerva.edu, plus Minerva's academic form).
- Landing page: new screenshots of the current design, and a "For families, counselors and schools" section.
- 61 core tests.

## 0.5.0 (Dec 1, 2026): clearer, more accurate, shareable

**Clearer**
- The deadline and your round now sit right under your progress, not at the bottom.
- The next-step card says "Your next step" with the step name and a time badge, instead of "Next: Part 1: Basic Information (10–15 min)".
- The counselor reminder moved below the next step, so the most important thing comes first.
- "Can I trust this?" has topics (Is it legit?, Applying, Cost & aid, Deadlines) and answers open when you tap the question, instead of 19 long cards in a row.
- Website: your full checklist is always visible in the right-hand column.

**New**
- **Copy view-only link**: share exactly which steps are done with a parent, counselor or mentor (or Parent Hub). The progress travels inside the link; nothing is stored on a server, and opening it never changes the viewer's own progress.
- **Print my checklist** on the website, for family who prefer paper.
- 2 new sourced answers: minimum age (over 16) and whether you can apply on a phone (challenges need a laptop or desktop). 21 in total.

**More accurate** (all facts rechecked on Dec 1, 2026; all 8 source pages load)
- Accomplishments: "at least 3, up to 6". Minerva's own tips suggest 3 or 4 strong ones, so Buddy no longer says "6 recommended".
- Parent/Guardian: removed "Minerva contacts them only if you are admitted" (not what Minerva says). Now: required if you're under 18; if 18+ you may leave it out, but they may miss important information.
- Timed challenges must be finished in one sitting (from Minerva's FAQ), now in "What to have ready" and the "how long" answer.
- Binding answer mentions the $500 enrollment deposit. Counselor answer covers Parchment/Scoir transcripts.
- Workshop answer lists the workshops on Minerva's events page before the Jan 5 deadline.

## 0.4.1 (Dec 1, 2026): fireworks

- **Fireworks when you finish something.** A small show for each step you tick or mark done (or that Buddy detects), a bigger one for closing a part, and the full show when you submit. They're drawn on a see-through layer that never blocks clicks, and they're off if your computer is set to reduce motion. Restoring a backup doesn't set them off.
- Website and extension both have it.

## 0.5.0 (Dec 1, 2026): Buddy is a website too

- **Use Buddy in any browser, no install:** `application-buddy/app/`. Same panel, same rules and facts as the extension (it loads the extension's own `panel.html` and scripts, so there is one copy to maintain). Wide layout on a laptop, works on a phone. Progress is saved in that browser only.
- **Add Buddy to any website:** `application-buddy/share.html` has copy-and-paste code for a card, a single button, the full Buddy in an iframe, or a plain link. `application-buddy/embed.js` draws inside a shadow root, so it can't clash with the host page's styles, and it sets no cookies.
- **Simpler practice run:** the practice application is pre-filled with a sample applicant (no more "name must contain TEST" or special email rules). Click "Submit Part One" and go.
- **Financial aid "Skip for now" has a way back** in the practice application ("I changed my mind"), as flagged in team feedback. In Buddy itself you can untick the aid step or use Undo.
- Landing page leads with "Open Buddy in your browser"; the extension is the second option.
- Publishing guide: `docs/application-buddy/PUBLISHING.md`.
- The extension itself is unchanged (still v0.4.0 zip).

## 0.4.0 (Nov 29, 2026)

- **Check a description before you paste it** (in the Accomplishments card): live 500-character counter (the real form's limit) and three rules of thumb from Minerva's own tips: says what you did, shows impact, no vague filler. The text is never saved and is gone when the panel closes.
- **Dark mode** that follows your computer's setting.
- **UI smoke test** (`test/panel-smoke-test.html`, 22 checks) clicks through the real panel like an applicant. CI now runs it and the detector cases in headless Chrome over http.
- 57 core tests. 101 automated checks in total.

## 0.3.1 (Nov 29, 2026)

- **4 more sourced answers** from Minerva's financial aid page: what a year costs ($59,600 estimate for 2027/28 and what's not included), aid for international students, no aid applications after the decision, and no FAFSA/Pell/federal loans. The fee answer now notes there are no CSS Profile fee waivers. 19 answers in total.
- When there is no sourced answer, search says so plainly instead of guessing, with a link to suggest the question.
- **Welcome card** on first run, a **"steps done this week"** line, and **Copy progress summary** (steps only) to share with a counselor, mentor or family.
- Financial aid prep and reminder mention the 12 months of bank statements, starting several weeks early, and newstudentaid@minerva.edu.
- Compact key-dates table.
- After you submit, the panel shows "Submitted for <round>" and the decision date instead of a countdown, and hides the time picker.
- Chrome Web Store screenshots (1280×800) and promo tile in `docs/application-buddy/store/`.
- 50 core tests (72 checks in total).

## 0.3.0 (Nov 29, 2026)

**New**
- **My plan tab.** Spreads the remaining steps over the days and minutes you pick, in a valid order (Verify ID before Expression, Close before Submit), with at most 2 timed challenges a day and Accomplishments split into sittings. Shows your finish date and spare days, or suggests the smallest daily time that fits.
- **Calendar export (.ics)** of the plan plus the admissions and aid deadlines. Made on your device.
- **Study-day reminders** (opt-in) with one local notification at the time you pick.
- **Round picker** for Regular Decision I or II, with closed rounds greyed out. The countdown, aid date, decision date, counselor email and plan all follow it.
- **"What to have ready"** for the next step, and an ⓘ panel for every checklist step.
- **Accommodations reminder** before the first timed challenge.
- **Counselor follow-up** after 7 days, with a copyable follow-up email.
- **Accomplishments meter** with the real Part 3 labels. On test pages the count is detected (a number only), and 3 or more saved ticks the step.
- **Financial aid reminder** in the last 21 days before the aid deadline.
- **Can I trust this?** now has 15 searchable answers, each with its official source, independent sources marked, and a "checked on" date. A Report-a-mistake link was added.
- **Toolbar badge** with progress, and the Alt+Shift+B shortcut.
- **Backup and restore** to a file, and a two-click reset.
- **Tick steps off right in the plan** (locked steps stay disabled), and **Undo** after any "Mark done".
- Narrow side panels get a shorter third tab label so the tabs stay on one line.

**More precise**
- All facts and deadlines were rechecked against minerva.edu/apply, /undergraduate/admissions, /faqs and the WSCUC directory on Nov 29, 2026. Early Action now appears in the dates table (closed).
- The counselor email now says what the counselor actually does (verify your last three years of records) and uses your round's deadline.
- After submitting, the panel explains the 24-hour confirmation email and what to do if it doesn't arrive.
- The "chat with a current student, coming soon" placeholder was replaced with Minerva's real workshops and live Q&A.

**Under the hood**
- Logic moved out of the UI into `buddy-core.js` (rules) and `buddy-data.js` (content), so the same code runs in the panel, the service worker and Node tests.
- 46 core tests, 8 service-worker tests, 14 detector cases. GitHub Actions runs them on every change and packages the zip.
- Saved progress from v0.2 carries over.
- `PRIVACY.md` and a Chrome Web Store listing draft (`docs/application-buddy/STORE-LISTING.md`).
- `package.sh --store` builds a Web Store zip with no content script (no site access).

## 0.2.0 (Nov 17-18, 2026)

- Steps match the real Admission Center (16 required plus optional aid) with the real lock rules.
- Auto-detection prototype for local test pages, a fake portal, and 11 detector tests.
- Minerva application look (black header, goldenrod, serif text).

## 0.1.0 (Nov 11, 2026)

- First prototype: 9 steps, next-step card, counselor email, deadline countdown.
