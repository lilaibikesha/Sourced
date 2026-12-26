# Publishing Application Buddy: next steps

Last updated Dec 26, 2026. Three ways to get Buddy to applicants, from easiest to most work.
They are not either/or: the website is live now, and the others build on it.

## Option A: share the link (live today, nothing to approve)

- Web app: https://lilaibikesha.github.io/Sourced/application-buddy/app/
- Landing page (explains Buddy, links the extension): https://lilaibikesha.github.io/Sourced/application-buddy/
- Extension download (developer mode): https://github.com/lilaibikesha/Sourced/releases/download/buddy-v0.12.1/application-buddy-0.12.1.zip

Next steps:
1. Put the web app link in the cohort "Your work" page and the Human Shaped Apps page ("Where it runs").
2. Send it to 3 to 5 real applicants or first-year students and ask one question: "What was confusing?"
3. Optional: a short custom address (for example a free GitHub Pages custom domain) is easier to say out loud than the github.io URL.

## Option B: put Buddy on a Minerva page (needs the page owner's approval)

Copy-and-paste code for every option is at https://lilaibikesha.github.io/Sourced/application-buddy/share.html

Recommended (a card with two buttons):

```html
<div data-application-buddy></div>
<script src="https://lilaibikesha.github.io/Sourced/application-buddy/embed.js" async></script>
```

If the page editor removes `<script>` tags, use a plain link instead:

```html
<a href="https://lilaibikesha.github.io/Sourced/application-buddy/app/" target="_blank" rel="noopener">Plan your Minerva application with Application Buddy</a>
```

Next steps:
1. Ask Ben (manager) who owns the admissions pages on minerva.edu and send them the share page link.
2. Agree on wording: Buddy calls itself an unofficial student-made tool. If Minerva adopts it, update that line (in `embed.js`, `app/index.html` and the landing page) together with them.
3. If Minerva wants it on its own domain, they can copy the `application-buddy/` and `application-buddy-extension/` folders to any static host. There is no server or database.
4. Before a wide launch, someone from admissions should reread the facts in `application-buddy-extension/buddy-data.js` (each one lists its source and the date it was checked).

## Option C: Chrome Web Store (one-click install for everyone)

1. Confirm with Ben that the name "Minerva Application Buddy" is OK, or pick a name without "Minerva" (stores reject names that look official without permission).
2. Create a Chrome Web Store developer account at https://chrome.google.com/webstore/devconsole (one-time $5 fee, needs 2-step verification). Ideally use a team or Minerva-owned Google account, not a personal one.
3. Build the store zip: `bash application-buddy-extension/package.sh --store`, or download `application-buddy-0.12.1-store.zip` from the v0.12.1 release.
4. Upload it, then copy the listing text, screenshots and permission justifications from `docs/application-buddy/STORE-LISTING.md` and `docs/application-buddy/store/`.
5. Privacy policy URL: https://github.com/lilaibikesha/Sourced/blob/main/application-buddy-extension/PRIVACY.md
6. Submit for review (usually a few days). When it is approved, replace the "Get the Chrome extension" install steps on the landing page with the store link.

## What still needs a decision

- Reading progress from the real application automatically (the team's top request). The detector works on the practice application, but running it on minerva.edu needs a privacy review and Minerva's OK. Until then, applicants tick steps themselves. The opt-in plan and the questions for Minerva are in [AUTO-DETECT-PROPOSAL.md](AUTO-DETECT-PROPOSAL.md).
- Syncing progress with Parent Hub: done on Buddy's side. Applicants can share a view-only link, and [SHARE-FORMAT.md](SHARE-FORMAT.md) shows how Parent Hub can read it (a few lines of JavaScript, no server).
