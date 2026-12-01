# Application Buddy share links (for Parent Hub and other apps)

Last updated Dec 1, 2026. Written so Parent Hub (Amira) or any other tool can read an applicant's progress without a server or an account.

## What the applicant does

In Buddy's checklist they tap **Copy view-only link** and send the link (by message, email, or by pasting it into Parent Hub).

## What the link looks like

```
https://lilaibikesha.github.io/Sourced/application-buddy/app/#view=<code>
```

Opening it shows the progress read-only on Buddy's website. Nothing is stored on any server: the progress travels inside the link, after `#view=` (the part after `#` is never sent to a web server).

## Reading the code in another app

`<code>` is URL-safe base64 (`-` instead of `+`, `_` instead of `/`, no `=` padding) of a small JSON object:

```json
{ "v": 1, "d": ["part1", "understanding", "creativity"], "a": true, "r": "rd1", "t": "2026-12-01" }
```

| Key | Meaning |
|-|-|
| `v` | Format version. Always `1` for now. Ignore links with another version. |
| `d` | Step ids that are done (see the list below). |
| `a` | `true` if the applicant asked their counselor to send academic records. |
| `r` | Round: `ea` (Early Action), `rd1` (Regular Decision I) or `rd2` (Regular Decision II), or `null`. |
| `t` | Date the link was made (YYYY-MM-DD, the applicant's local date). |

JavaScript to read it:

```js
function readBuddyLink(url) {
  const code = (url.match(/#view=([A-Za-z0-9_-]+)/) || [])[1];
  if (!code) return null;
  const json = atob(code.replace(/-/g, "+").replace(/_/g, "/"));
  const data = JSON.parse(json);
  return data.v === 1 ? data : null;
}
```

## Step ids (16 required, in order, plus optional financial aid)

| Id | Step |
|-|-|
| `part1` | Part 1: Basic Information |
| `understanding`, `creativity`, `math`, `reasoning`, `writing`, `expression` | Part 2 challenges |
| `closePart2` | Close Part 2 |
| `accomplishments` | Accomplishments (at least 3, up to 6) |
| `closePart3` | Close Part 3 |
| `academic` | Academic Performance (school records verified) |
| `verifyId` | Verify your ID |
| `parentGuardian` | Parent/Guardian contact information |
| `disciplinary` | Disciplinary Record |
| `closeDocs` | Close Official Documents section |
| `submit` | Submit your application |
| `financialAid` | Financial aid: apply or skip (optional) |

The source of truth is `STEPS` in `application-buddy-extension/buddy-data.js`; `shareCode` and `readShareCode` in `buddy-core.js` make and read the code, and `test/core-tests.mjs` checks the round trip.

## Privacy

The link holds only step ids, the round and a date. No name, email, answers or accomplishments. Anyone with the link can see it, so applicants should share it only with people they trust.
