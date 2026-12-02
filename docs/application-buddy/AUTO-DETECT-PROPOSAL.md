# Proposal: let Buddy tick steps on the real application (opt-in)

For Ben and Minerva Admissions. Dec 1, 2026. Decision needed before this ships.

## Why

The team's top request (Nov 23 check-in) was "auto-check-off when a section is completed, then nudge to what's next". Today applicants tick steps by hand. The detector already works, but only on the practice application and on localhost, because running it on minerva.edu needs Minerva's OK.

## What the detector reads (already built and tested: 14 cases)

- Only visible status text that the Admission Center shows, such as "Complete", "Challenge Complete", the Part cards, and the count of saved accomplishments (a number from 0 to 6).
- Never form fields, names, emails, answers, essays, uploads or accomplishment titles. It reads text nodes only; input values aren't text nodes, so it can't see them.
- Results stay in the browser (`chrome.storage.local`): a step id, a time, and the name of the rule that matched. Nothing is sent anywhere. Buddy makes no network requests.
- Steps that can't be read reliably stay manual on purpose: Academic Performance, Disciplinary Record, and whether aid was applied for.

## What would change

1. A switch in Buddy, **off by default**: "Tick steps for me from the application page".
2. Turning it on asks Chrome for permission to read pages under `https://www.minerva.edu/application/` only (an optional host permission, asked at that moment, and removable at any time in Chrome). Without the switch, Buddy keeps asking for no site access at all, as in the Chrome Web Store build today.
3. Detected ticks are labeled "detected on page" and can be unticked, as now.

## Questions for Minerva

1. Is it OK for an unofficial helper to read status labels on the Admission Center with the applicant's permission?
2. Would Admissions rather we only read the Admission Center overview page, or each part's page too?
3. If the Admission Center wording changes, can someone tell us, or should we rely on the weekly check plus applicants' reports?
4. Same question as for the store: is the name "Minerva Application Buddy" OK, or should it drop "Minerva"?

## If the answer is no

Nothing changes: Buddy keeps manual ticks, which already work everywhere (website and extension), and the detector stays limited to the practice application for demos.
