// Checks that Buddy's official sources still say what Buddy says. Needs internet. No dependencies.
// Run from the repo root:   node application-buddy-extension/test/check-sources.mjs
// A weekly GitHub Action runs it and opens an issue (label: aside-task) when something changed.
import { readFileSync } from "node:fs";
import vm from "node:vm";

const ctx = { console };
ctx.globalThis = ctx;
vm.createContext(ctx);
vm.runInContext(readFileSync(new URL("../buddy-data.js", import.meta.url), "utf8"), ctx);
const D = ctx.BuddyData;

const problems = [], notes = [];
const UA = { "user-agent": "Mozilla/5.0 (Application Buddy source check; +https://github.com/lilaibikesha/Sourced)" };
const cache = new Map();
async function get(url) {
  if (cache.has(url)) return cache.get(url);
  let res;
  try {
    const r = await fetch(url, { redirect: "follow", headers: UA });
    res = { status: r.status, finalUrl: r.url, text: r.ok ? await r.text() : "" };
  } catch (e) { res = { status: 0, finalUrl: url, text: "", error: String(e.message || e) }; }
  cache.set(url, res);
  return res;
}
const plain = html => html.replace(/<script[\s\S]*?<\/script>/gi, " ").replace(/<style[\s\S]*?<\/style>/gi, " ")
  .replace(/<[^>]+>/g, " ").replace(/&nbsp;|&#160;/g, " ").replace(/&amp;/g, "&").replace(/&#x27;|&#39;|&rsquo;/g, "'").replace(/\s+/g, " ");

// 1. Every source link still loads (and doesn't bounce to the homepage)
const urls = new Set();
Object.entries(D.SOURCES).forEach(([k, u]) => { if (!["issues", "webApp"].includes(k)) urls.add(u); });
D.FACTS.forEach(f => f.sources.forEach(s => urls.add(s.url)));
D.AID_STEPS.forEach(a => urls.add(a.link.url));
for (const u of urls) {
  const r = await get(u);
  const home = /^https:\/\/(www\.)?minerva\.edu\/?$/.test(r.finalUrl) && !/^https:\/\/(www\.)?minerva\.edu\/?$/.test(u);
  if (r.status !== 200 || home) problems.push(`Source link broken: ${u} -> ${r.status || r.error} ${r.finalUrl !== u ? "(now " + r.finalUrl + ")" : ""}`);
}
notes.push(`${urls.size} source links checked`);

// 2. The deadline table on minerva.edu/apply still has Buddy's dates
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const long = iso => { const [, m, d] = iso.split("-").map(Number); return MONTHS[m - 1] + " " + d; };
const apply = plain((await get(D.SOURCES.apply)).text);
if (!apply) problems.push("Could not read " + D.SOURCES.apply);
else D.DEADLINES.forEach(r => ["admissions", "aid", "decisions"].forEach(k => {
  if (!apply.includes(long(r[k]))) problems.push(`Deadline not found on /apply: ${r.round} ${k} = ${long(r[k])}`);
}));

// 3. Key numbers and phrases Buddy repeats, on the pages it cites
const must = [
  [D.SOURCES.aid, ["$59,600", "6033", "last 12 months", "does not offer CSS Profile fee waivers", "Title IV", "$5,000"]],
  [D.SOURCES.faqs, ["no application fee", "May 1", "within 24 hours", "one sitting", "over the age of 16"]],
  [D.SOURCES.admissions, ["6× more likely", "three years", "Regular Decision is non-binding"]],
  [D.SOURCES.wscuc, ["Accredited"]],
];
for (const [url, phrases] of must) {
  const t = plain((await get(url)).text).toLowerCase().replace(/\u00d7/g, "×");
  if (!t) { problems.push("Could not read " + url); continue; }
  phrases.forEach(p => { if (!t.includes(p.toLowerCase())) problems.push(`Phrase no longer on ${url}: "${p}"`); });
}

console.log(notes.join("\n"));
if (problems.length) {
  console.log("\nPROBLEMS (" + problems.length + "):\n- " + problems.join("\n- "));
  console.log("\nBuddy's facts were last checked " + D.CHECKED_ON + ". Recheck the pages above and update buddy-data.js.");
  process.exit(1);
}
console.log("All sources and facts still match (" + D.CHECKED_ON + " check).");
