/* buddy-data.js: everything Application Buddy knows about the Minerva application.
   Edit times, text, dates and facts HERE. No logic lives in this file.

   Where the facts come from (all rechecked on Nov 29, 2026):
   - Steps, lock rules and on-screen wording: Ben's staging screenshot set,
     mapped in docs/application-buddy/SCREEN-MAP.md.
   - Deadlines: https://www.minerva.edu/apply and /undergraduate/admissions (same table on both).
   - Everything in FACTS: the official page linked in each entry. Independent sources
     (like the accreditor's own directory) are listed before Minerva's pages.

   Loaded by panel.html (window), background.js (service worker, importScripts)
   and test/core-tests.mjs (Node). */
(function (root) {
  "use strict";

  const CHECKED_ON = "2026-12-01";   // date the facts below were last rechecked

  const SOURCES = {
    application: "https://www.minerva.edu/application/1/",
    apply: "https://www.minerva.edu/apply/",
    admissions: "https://www.minerva.edu/undergraduate/admissions/",
    aid: "https://www.minerva.edu/undergraduate/financial-aid/",
    faqs: "https://www.minerva.edu/faqs/",
    accreditation: "https://www.minerva.edu/accreditation/",
    wscuc: "https://www.wscuc.org/institutions/minerva-university/",
    events: "https://www.minerva.edu/events/",
    webApp: "https://lilaibikesha.github.io/Sourced/application-buddy/app/",
    accTips: "https://www.minerva.edu/blog/application-advice-4-tips-for-your-accomplishments/",
    accExamples: "https://www.minerva.edu/blog/application-advice---how-to-best-present-your-accomplishments/",
    issues: "https://github.com/lilaibikesha/Sourced/issues/new?title=Application%20Buddy%3A%20",
  };

  const CHALLENGES = ["understanding", "creativity", "math", "reasoning", "writing", "expression"];

  /* Things to have ready before a step. Short, practical, and each one traceable to
     Minerva's admissions page, the FAQ, or the screen map. */
  const PREP = {
    timed: [
      "A laptop or desktop with a stable internet connection (not a phone).",
      "A quiet room where nobody will interrupt you. Once you start a timed challenge you must finish it in one sitting.",
      "Webcam and microphone working. The setup step asks you to share your screen and turn on your webcam.",
      "Do the practice round first if the challenge offers one. The graded round is the one that counts.",
    ],
    math: ["A stand-alone calculator. The Math challenge asks you to agree to the calculator rules first."],
    expression: ["Finish Verify your ID first, or the graded Expression challenge will not start.",
                 "You record 5 video answers, up to 2 minutes each."],
    writing: ["One essay in 20 minutes, and no practice round. Plan for 2 minutes, write for 15, check for 3."],
    creativity: ["No practice round. You give single nouns for each prompt word."],
    verify: ["Your government photo ID (passport, national ID card or driver's license).",
             "A webcam. You take a photo of your face, then of your ID."],
    accomplishments: [
      "For each one: your role, what you actually did, and what changed because of it.",
      "Dates, plus optional links or files as evidence.",
      "Optional contact person who is not a relative or friend.",
      "The description box allows 500 characters.",
    ],
    academic: ["Your school's exact name (pick it from the list), enrollment dates, grading scale and grades.",
               "Your most recent three years of records. A counselor or school official verifies them."],
    financialAid: ["CSS Profile (Minerva's school code is 6033, no fee waivers), then Minerva's Financial Aid Questionnaire.",
                   "Income statements (tax returns or local equivalents) and parent or guardian bank statements for the last 12 months.",
                   "Start several weeks early. Banks and offices are often slow near the deadline.",
                   "Aid is due by midnight US Pacific Time on the deadline shown in your Financial Aid Center."],
    disciplinary: ["One yes/no question and a certification checkbox. If you answer yes, add a short statement."],
    parentGuardian: ["Name, email and phone of a parent or guardian. Often already filled in from Part 1."],
    part1: ["Contact details, address, citizenship and your intended concentration.",
            "An email address you check. Minerva sends a verification link."],
  };

  /* min / max = minutes, mid = value used for totals and plans.
     type: form | timed | writing | verify | action | decision
     needs: step ids that must be done first (on top of Part 1, which unlocks everything).
     optional: shown, but not counted in progress (financial aid). */
  const STEPS = [
    { id: "part1", group: "Part 1", name: "Part 1: Basic Information", short: "Part 1", type: "form", min: 10, max: 15, mid: 12,
      desc: "Contact details, address, important details and agreements. Creates your account and unlocks the Admission Center." },

    { id: "understanding", group: "Part 2", name: "Understanding challenge", short: "Understanding", type: "timed", min: 7, max: 7, mid: 7,
      desc: "7 questions about one passage in 7 minutes. Optional 3-minute practice first." },
    { id: "creativity", group: "Part 2", name: "Creativity challenge", short: "Creativity", type: "timed", min: 8, max: 8, mid: 8,
      desc: "Graded only, no practice. Give single nouns for each prompt word in 8 minutes." },
    { id: "math", group: "Part 2", name: "Math challenge", short: "Math", type: "timed", min: 8, max: 8, mid: 8,
      desc: "20 multiple-choice questions in 8 minutes. A stand-alone calculator is allowed. Optional practice." },
    { id: "reasoning", group: "Part 2", name: "Reasoning challenge", short: "Reasoning", type: "timed", min: 21, max: 21, mid: 21,
      desc: "13 visual pattern questions in 21 minutes. Optional practice." },
    { id: "writing", group: "Part 2", name: "Writing challenge", short: "Writing", type: "timed", min: 20, max: 20, mid: 20,
      desc: "One essay prompt in 20 minutes. Graded only, no practice." },
    { id: "expression", group: "Part 2", name: "Expression challenge", short: "Expression", type: "timed", min: 15, max: 25, mid: 20,
      needs: ["verifyId"],
      desc: "5 video answers, up to 2 minutes each. Needs ID verification before it will start." },
    { id: "closePart2", group: "Part 2", name: "Close Part 2", short: "Close Part 2", type: "action", min: 1, max: 1, mid: 1,
      needs: CHALLENGES,
      desc: "Click \"Close Part 2\" in the Admission Center once all six challenges say Challenge Complete." },

    { id: "accomplishments", group: "Part 3", name: "Accomplishments (at least 3, up to 6)", short: "Accomplishments", type: "writing",
      min: 120, max: 180, mid: 120, approx: true,
      desc: "Set aside 2–3 hours. You need at least 3 and can add up to 6; Minerva's tips suggest 3 or 4 strong ones. List up to six possible achievements, draft your strongest three first, then refine them and add more if they are strong. Make your role, actions, and impact clear. Minerva grades all entries and uses your three highest scores." },
    { id: "closePart3", group: "Part 3", name: "Close Part 3", short: "Close Part 3", type: "action", min: 1, max: 1, mid: 1,
      needs: ["accomplishments"],
      desc: "You can edit accomplishments until you close Part 3." },

    { id: "academic", group: "Official Documents", name: "Academic Performance (add your school)", short: "Academic Performance", type: "form",
      min: 10, max: 15, mid: 12, external: true,
      desc: "School, dates, grading scale and grades. Your school contacts send the official records." },
    { id: "financialAid", group: "Official Documents", name: "Financial aid: apply or skip", short: "Financial aid", type: "decision",
      min: 2, max: 2, mid: 2, optional: true,
      desc: "Optional. Apply in the Financial Aid Center (CSS Profile, tax forms, bank statements) or choose \"Skip for now\"." },
    { id: "verifyId", group: "Official Documents", name: "Verify your ID", short: "Verify ID", type: "verify", min: 5, max: 5, mid: 5,
      desc: "Webcam photo of your face and of a government photo ID. Needed before the Expression challenge." },
    { id: "parentGuardian", group: "Official Documents", name: "Parent/Guardian contact information", short: "Parent/Guardian", type: "form",
      min: 2, max: 3, mid: 2,
      desc: "Contact details for a parent or guardian. Required if you are under 18. If you are 18 or older you can leave them out, but Minerva notes they may then miss important information about your application." },
    { id: "disciplinary", group: "Official Documents", name: "Disciplinary Record", short: "Disciplinary Record", type: "form", min: 2, max: 5, mid: 3,
      desc: "One yes/no question plus the certification checkbox." },
    { id: "closeDocs", group: "Official Documents", name: "Close Official Documents section", short: "Close Documents", type: "action",
      min: 1, max: 1, mid: 1,
      needs: ["academic", "verifyId", "parentGuardian", "disciplinary"],
      desc: "Click \"Close This Section\" once every row is done." },

    { id: "submit", group: "Submit", name: "Submit your application", short: "Submit", type: "action", min: 2, max: 2, mid: 2,
      needs: ["part1", "closePart2", "closePart3", "closeDocs"],
      desc: "Submit, then \"Mark as Complete\". If you skipped financial aid you confirm that first." },
  ];

  /* Undergraduate rounds for Fall 2027 entry (minerva.edu/apply, checked Nov 29, 2026).
     Dates are YYYY-MM-DD. The financial aid deadline is midnight US Pacific Time (FAQ). */
  const DEADLINES = [
    { id: "ea",  round: "Early Action",        short: "EA",   admissions: "2026-11-01", aid: "2026-11-08", decisions: "2026-12-18",
      note: "Binding optional" },
    { id: "rd1", round: "Regular Decision I",  short: "RD I", admissions: "2027-01-12", aid: "2027-01-12", decisions: "2027-02-26" },
    { id: "rd2", round: "Regular Decision II", short: "RD II", admissions: "2027-03-02", aid: "2027-03-09", decisions: "2027-04-12" },
  ];
  const ENROLLMENT_DEADLINE = "2027-05-01";

  /* Q&A answers. Each one quotes or closely restates the linked page.
     status: "verified" = the linked official page says this directly. */
  const FACTS = [
    { id: "accredited", q: "Is Minerva a real, accredited university?",
      a: "Yes. Minerva University is accredited by the WASC Senior College and University Commission (WSCUC), a US regional accreditor. You can check it on WSCUC's own directory, not just on Minerva's site.",
      sources: [{ label: "WSCUC directory: Minerva University", url: SOURCES.wscuc, independent: true },
                { label: "Minerva's accreditation page", url: SOURCES.accreditation }],
      tags: "legit scam real accreditation wscuc" },
    { id: "fee", q: "Does it cost money to apply?",
      a: "No. Minerva's FAQ says there is no application fee. If you apply for financial aid, the CSS Profile (run by the College Board) has its own fee, and Minerva does not offer CSS Profile fee waivers.",
      sources: [{ label: "Minerva FAQ: \"Is there an application fee?\"", url: SOURCES.faqs },
                { label: "Financial aid page: Step 1, CSS Profile", url: SOURCES.aid }],
      tags: "fee cost free money price" },
    { id: "tests", q: "Do I need the SAT or ACT?",
      a: "No. Standardized test scores are not required. You may add them in the application, but they are optional. You take Minerva's own online challenges instead.",
      sources: [{ label: "Minerva FAQ: standardized test scores", url: SOURCES.faqs },
                { label: "Admissions page: How You Think", url: SOURCES.admissions }],
      tags: "sat act test scores standardized exam" },
    { id: "prepare", q: "Do I need to study for the challenges?",
      a: "Minerva says the challenges need no prior preparation. Some include a short practice round so you can get used to the format. Plan about 2 hours in total for all of them.",
      sources: [{ label: "Admissions page: What to expect", url: SOURCES.admissions },
                { label: "Minerva FAQ: how long the application takes", url: SOURCES.faqs }],
      tags: "study prepare practice challenges time how long" },
    { id: "time", q: "How long does the whole application take?",
      a: "Part One takes about 5–10 minutes (FAQ) or 10–15 minutes (admissions page). The challenges take about 2 hours. Accomplishments are listed at about 60 minutes, though Buddy plans 2–3 hours so you can draft and refine. You can save and come back any time, but once you start a timed challenge you must finish it in one sitting.",
      sources: [{ label: "Minerva FAQ", url: SOURCES.faqs }, { label: "Admissions page", url: SOURCES.admissions }],
      tags: "time long hours minutes save return sitting pause break" },
    { id: "deadlines", q: "When are the deadlines?",
      a: "Early Action: Nov 1 (aid Nov 8, decision by Dec 18). Regular Decision I: Jan 12 (aid Jan 12, decision by Feb 26). Regular Decision II: Mar 2 (aid Mar 9, decision by Apr 12). If admitted, the enrollment deadline is May 1.",
      sources: [{ label: "Apply page: Know Your Timeline", url: SOURCES.apply }, { label: "Minerva FAQ: enrollment deadline", url: SOURCES.faqs }],
      tags: "deadline date when round early action regular decision" },
    { id: "cost", q: "How much does a year at Minerva cost?",
      a: "Minerva estimates $59,600 for 2027/28: tuition and program fee $31,300, residential services $19,900, student services $2,800, and about $5,600 of living costs you pay yourself. Flights between cities, visas, a laptop and health insurance ($700–$800 per semester) come on top.",
      sources: [{ label: "Tuition & financial aid page: Understanding the Full Cost", url: SOURCES.aid }],
      tags: "cost price tuition expensive money fees housing how much" },
    { id: "aidWho", q: "Can international students get financial aid?",
      a: "Yes. Minerva says its aid is available regardless of citizenship or residency. It is need-based (plus a few automatic merit awards) and mixes scholarships, low-interest loans and work-study of up to about $5,000 a year. There are no full rides: every family has an expected contribution. Aid is need-aware, so it may be considered in admissions decisions.",
      sources: [{ label: "Financial aid page: Need-Based Financial Aid", url: SOURCES.aid }],
      tags: "financial aid international scholarship loan work-study full ride citizenship" },
    { id: "aidLate", q: "Can I apply for financial aid after I'm admitted?",
      a: "No. If you can only attend with aid, apply before your admission decision. Aid applications are only considered during your admissions cycle, with no extensions or exceptions. Minerva also says to allow several weeks, because bank statements and tax papers often take longer than expected.",
      sources: [{ label: "Financial aid page: What to Know", url: SOURCES.aid }],
      tags: "financial aid late after admitted decision extension" },
    { id: "fafsa", q: "Can I use FAFSA, Pell Grants or US federal loans?",
      a: "No. Minerva does not take part in US federal (Title IV) aid programs, so federal loans and Pell Grants can't be used for Minerva. Minerva suggests outside scholarships to add to its own aid. Aid questions: newstudentaid@minerva.edu.",
      sources: [{ label: "Financial aid page: What to Know", url: SOURCES.aid }],
      tags: "fafsa pell federal loan title iv us american" },
    { id: "aidTime", q: "What time is the financial aid deadline?",
      a: "Midnight US Pacific Time on the deadline shown in your Financial Aid Center. You need both the CSS Profile and Minerva's Financial Aid Center by then. Minerva recommends applying early because aid funding is limited.",
      sources: [{ label: "Minerva FAQ: financial aid deadline", url: SOURCES.faqs }, { label: "Financial aid page", url: SOURCES.aid }],
      tags: "financial aid deadline midnight pacific css profile money scholarship" },
    { id: "received", q: "How do I know Minerva got my application?",
      a: "You get an email confirmation within 24 hours of submitting. If it isn't in your inbox or spam folder, email admissions@minerva.edu from the address you used in the application.",
      sources: [{ label: "Minerva FAQ: \"How do I know that Minerva received my application?\"", url: SOURCES.faqs }],
      tags: "confirmation email received submitted" },
    { id: "accommodations", q: "I have a disability. Can I get accommodations?",
      a: "Yes. Email disabilityservices@minerva.edu BEFORE you start any timed challenge.",
      sources: [{ label: "Minerva FAQ: special accommodations", url: SOURCES.faqs }],
      tags: "disability accommodations extra time accessibility" },
    { id: "techIssues", q: "Something broke during a challenge. What do I do?",
      a: "Email admissions@minerva.edu with a detailed description of the problem and attach screenshots.",
      sources: [{ label: "Minerva FAQ: technical issues", url: SOURCES.faqs }],
      tags: "technical problem error broke crashed internet" },
    { id: "commonApp", q: "Can I apply through the Common App?",
      a: "Yes, but you still complete Minerva's own steps. Within 48 hours of finishing the Common App you get an email inviting you to continue. Minerva recommends applying directly on its site.",
      sources: [{ label: "Minerva FAQ: Common Application", url: SOURCES.faqs }, { label: "Admissions page", url: SOURCES.admissions }],
      tags: "common app commonapp" },
    { id: "binding", q: "What does \"binding\" mean?",
      a: "Binding is only offered in Early Action. If admitted, you must enroll (paying the $500 enrollment deposit) and withdraw other applications within 10 days. Binding applicants must also finish the financial aid application within 5 days of submitting. Regular Decision is never binding.",
      sources: [{ label: "Admissions page: Binding Admission", url: SOURCES.admissions }, { label: "Minerva FAQ: Binding Enrollment", url: SOURCES.faqs }],
      tags: "binding early action enroll commit deposit" },
    { id: "once", q: "Can I apply more than once?",
      a: "Only once per admissions year. If you are not admitted, you can reapply in a future year and complete the full process again.",
      sources: [{ label: "Admissions page: Application Policies", url: SOURCES.admissions }, { label: "Minerva FAQ", url: SOURCES.faqs }],
      tags: "reapply again twice once" },
    { id: "counselor", q: "Why does Minerva need my counselor?",
      a: "Minerva reviews your most recent three years of academic records, and a counselor or other school official has to verify them. That depends on someone else, so ask early. If your school sends transcripts through Parchment, Scoir or a similar service, have them sent to admissions@minerva.edu; a school official must still complete Minerva's academic form.",
      sources: [{ label: "Admissions page: Your Academic Background", url: SOURCES.admissions }, { label: "Minerva FAQ: counselor", url: SOURCES.faqs }],
      tags: "counselor transcript records school official grades parchment scoir" },
    { id: "workshops", q: "Is there free help with the application?",
      a: "Yes, and it's free. Minerva runs application workshops and live Q&A sessions. Minerva says attendees are 6× more likely to complete their application, and 2 in 3 attendees completed every challenge. As of Dec 1, 2026 the events page lists a Challenges workshop (Dec 23), Accomplishments workshops (Dec 29 and Jan 3) and a last-minute Q&A (Jan 4) before the Regular Decision I deadline.",
      sources: [{ label: "Minerva events", url: SOURCES.events }, { label: "Admissions page: Get Support", url: SOURCES.admissions }],
      tags: "help workshop support question q&a event webinar" },
    { id: "age", q: "Is there a minimum age to apply?",
      a: "Yes. Minerva's FAQ says applicants must be over the age of 16. Applicants under 18 also give a parent or guardian's contact details.",
      sources: [{ label: "Minerva FAQ", url: SOURCES.faqs }, { label: "Admissions page", url: SOURCES.admissions }],
      tags: "age old young minimum 16 17 18 under parent" },
    { id: "device", q: "Can I do the application on my phone?",
      a: "Not the challenges. Minerva asks for a desktop or laptop computer (no tablets or phones) and a quiet space. Buddy's website works on a phone, so you can check your plan anywhere.",
      sources: [{ label: "Admissions page: What to expect", url: SOURCES.admissions }],
      tags: "phone mobile tablet ipad laptop computer device webcam" },
    { id: "accWhat", q: "What counts as an accomplishment?",
      a: "More than awards. Minerva lists work experience, leadership (with or without a title), personal projects, competitions like Olympiads or Model UN, research, art, volunteering, summer programs and overcoming obstacles. Don't list regular classwork like being valedictorian or high exam marks: Minerva sees that in your transcript. You need at least 3 and can add up to 6; Minerva suggests at least 3 or 4.",
      sources: [{ label: "Minerva blog: 4 tips for your accomplishments", url: SOURCES.accTips }, { label: "Minerva blog: how to present your accomplishments", url: SOURCES.accExamples }],
      tags: "accomplishment achievement count what activities extracurricular job work family award classwork valedictorian" },
    { id: "accEvidence", q: "What evidence do I attach to an accomplishment?",
      a: "Something that proves your role and the numbers: a certificate, news article, website or video link, or a letter from someone close to the project. Photos of you taking part or slides are weak evidence. You also name a contact person who can confirm it, who can't be a family member or friend.",
      sources: [{ label: "Minerva blog: how to present your accomplishments", url: SOURCES.accExamples }, { label: "Minerva blog: 4 tips", url: SOURCES.accTips }],
      tags: "evidence proof attach certificate contact reference letter photo accomplishment" },
    { id: "wCss", q: "What is the CSS Profile?",
      a: "A financial aid form run by the College Board (not by Minerva). Every Minerva aid applicant fills it in, as a dependent, using Minerva's school code 6033. It has a fee, and Minerva offers no fee waivers for it.",
      sources: [{ label: "Financial aid page: Step 1", url: SOURCES.aid }],
      tags: "css profile college board form what is word meaning 6033 code" },
    { id: "wTranscript", q: "What are \"academic records\" or a transcript?",
      a: "The official list of your courses and grades from school. Minerva reviews your most recent three years, and a counselor or other school official verifies them.",
      sources: [{ label: "Admissions page: Your Academic Background", url: SOURCES.admissions }],
      tags: "transcript records grades marks report card what is word meaning" },
    { id: "wRounds", q: "What are Early Action and Regular Decision?",
      a: "They are application rounds, each with its own deadlines. Early Action (Nov 1) has an optional binding choice; Regular Decision I (Jan 12) and II (Mar 2) are never binding. Pick any open round: you only apply once a year.",
      sources: [{ label: "Apply page: Know Your Timeline", url: SOURCES.apply }, { label: "Admissions page", url: SOURCES.admissions }],
      tags: "early action regular decision round cycle what is word meaning ea rd" },
    { id: "wNeedAware", q: "What does \"need-aware\" mean?",
      a: "Minerva says financial aid availability may be considered in admissions decisions. Aid is need-based, limited, and there are no full-ride packages; every family is expected to contribute something.",
      sources: [{ label: "Financial aid page: Minerva's Approach", url: SOURCES.aid }],
      tags: "need aware need-blind admissions aid what is word meaning efc contribution" },
    { id: "wWorkStudy", q: "What is work-study?",
      a: "A part of some aid packages where you work while studying. Minerva says students can earn up to about $5,000 a year this way. Packages can also include scholarships (not repaid) and low-interest loans.",
      sources: [{ label: "Financial aid page: Types of support", url: SOURCES.aid }],
      tags: "work study job earn scholarship loan what is word meaning package" },
  ];

  const TYPE_LABEL = { form: "Form", timed: "Timed", writing: "Writing", verify: "Webcam", action: "Button", decision: "Optional" };

  // Time picker choices for "right now" (minutes). "2+ hours" counts as 120.
  const TIME_CHOICES = [
    { label: "15 min", minutes: 15 }, { label: "30 min", minutes: 30 },
    { label: "1 hour", minutes: 60 }, { label: "2+ hours", minutes: 120 },
  ];
  // Plan tab: minutes per study day
  const PLAN_CHOICES = [15, 30, 45, 60, 90, 120, 180];

  // Financial aid, step by step. Everything here is from minerva.edu/undergraduate/financial-aid (checked Dec 1, 2026).
  const AID_STEPS = [
    { id: "css", name: "Complete the CSS Profile",
      detail: "On the College Board site, as a dependent, with Minerva's school code 6033. It has a fee and Minerva offers no fee waivers. Minerva can't process your aid application until it's submitted and paid.",
      link: { label: "CSS Profile", url: "https://cssprofile.collegeboard.org/" } },
    { id: "questionnaire", name: "Fill in Minerva's Financial Aid Questionnaire",
      detail: "In the Financial Aid Center, after the CSS Profile. It asks more about your family's finances.",
      link: { label: "Financial Aid Center", url: "https://www.minerva.edu/application/login/?next=/financial-aid-center/" } },
    { id: "documents", name: "Upload your documents",
      detail: "Income statements (tax returns, W-2s or your country's equivalent) and parent or guardian bank statements for the last 12 months (checking, savings and investments). Start several weeks early: banks and offices can be slow.",
      link: { label: "Step 3 on the financial aid page", url: SOURCES.aid } },   // the Handbook on Google Drive asks visitors to sign in (401), so link the public page
  ];

  // Accomplishments helper. Every line is from Minerva's two official blog posts (SOURCES.accTips, SOURCES.accExamples).
  const ACC_GUIDE = {
    counts: ["Work experience, including a job you do to help your family", "Leading something, with or without a formal title",
      "Personal projects, a startup, or something you created", "Competitions like Olympiads or Model UN", "Original research",
      "Awards or honors", "Art, music, writing or performance", "Volunteering and community projects",
      "Summer programs, exchanges, or courses you took on your own (like an online course)", "Overcoming a significant obstacle"],
    notCounts: "Regular classwork, like being valedictorian or high marks on school or admissions exams. Minerva sees those in your transcript.",
    ask: ["How many people did you compete against, lead, or help?", "How much money did you raise or manage?",
      "What exactly was your role?", "What changed because of you?"],
    evidenceGood: "A certificate, a news article, a website or video link, or a letter from someone close to the project that confirms your role and numbers.",
    evidenceWeak: "Photos of you taking part, slides, or a certificate with only your name on it.",
    contact: "You also give a contact person who can confirm it. Not a family member or a friend.",
  };

  /* "Ask" tab: accomplishment categories. The categories, the questions and the good/weak evidence
     come from Minerva's two official blog posts on accomplishments (SOURCES.accExamples, SOURCES.accTips).
     Keywords are Buddy's own, only used to guess the category on this device. */
  const ACC_CATEGORIES = [
    { id: "competition", label: "Competition", words: ["competition", "competed", "olympiad", "model un", "mun", "debate", "hackathon", "tournament", "contest", "championship", "finalist", "semifinal", "best delegate", "placed", "ranked", "won", "winner", "league", "cup"],
      ask: ["How many people or teams competed?", "What level was it (school, city, national, international)?", "What exactly did you win, and what does that award mean (top 10, first place)?"],
      good: "A certificate for the award, plus proof of the competition's level: a news article, results page or recommendation letter.",
      weak: "A photo of you taking part." },
    { id: "volunteering", label: "Volunteering & community", words: ["volunteer", "volunteered", "charity", "fundrais", "gofundme", "ngo", "nonprofit", "non-profit", "community", "donat", "homeless", "red cross", "orphanage", "shelter", "clean-up", "cleanup", "food drive", "underprivileged", "raised", "tutor", "tutoring", "library", "younger kids", "children", "mentor"],
      ask: ["How many people did you lead?", "How much money or how many supplies did you raise (with numbers)?", "How many people did it help?"],
      good: "A screenshot of the fundraiser and a reference letter that describes your role and how many people it helped.",
      weak: "Random photos of volunteers, or a certificate of appreciation with only your name on it." },
    { id: "leadership", label: "Leadership", words: ["president", "vice president", "vice-president", "captain", "founded", "founder", "co-founded", "led ", "lead ", "leader", "head of", "student council", "organized", "organised", "managed", "chair", "coordinator", "club"],
      ask: ["How many people did you oversee?", "What did you start or change?", "What happened because of your leadership (events, members, money, coverage)?"],
      good: "A link or article about what you led, or a letter from an adviser or someone close to the project.",
      weak: "A title with nothing showing what you did." },
    { id: "startup", label: "Startup or personal project", words: ["startup", "start-up", "company", "business", "app", "website", "software", "launched", "customers", "clients", "revenue", "users", "product", "built", "developed", "coded", "github", "store", "brand", "youtube channel"],
      ask: ["What did you build, and with how many people?", "Is it launched? How many users or customers?", "Any revenue or other concrete results so far?"],
      good: "A link to the website or product, reference letters from customers, or a revenue ledger.",
      weak: "A pitch deck or business plan. Minerva's example says a project still in development without concrete results is a weak entry." },
    { id: "work", label: "Work or family commitment", words: ["job", "worked", "work ", "part-time", "part time", "employ", "shift", "cashier", "waiter", "tutor", "babysit", "family", "siblings", "brother", "sister", "mother", "father", "parents", "caregiver", "caring for", "hours a week", "earned", "earn", "salary", "farm", "family business"],
      ask: ["How many hours a week, and for how long?", "What did you take on, and how did it help (money earned, care given)?", "Did you keep up with school at the same time?"],
      good: "A reference person or letter that confirms the details, or proof of employment.",
      weak: "A letter that only confirms the family situation, without your role." },
    { id: "program", label: "Program, exchange or course", words: ["summer program", "summer school", "pre-college", "precollege", "exchange", "yes program", "flex", "camp", "fellowship", "selected", "accepted into", "acceptance rate", "coursera", "edx", "khan", "online course", "course", "certificate", "bootcamp", "academy", "workshop"],
      ask: ["How selective was it (acceptance rate, number of applicants)?", "What did you achieve there (award, project, next step)?", "If it's a course: how long, how many hours a week, and what did you complete?"],
      good: "The acceptance letter, a link with the program's selection statistics, or a certificate with your name and the course name.",
      weak: "Photos of you at the program, slides, or just a link to the course description." },
    { id: "research", label: "Research", words: ["research", "researched", "paper", "published", "publication", "journal", "lab", "laboratory", "professor", "mentor", "study ", "experiment", "conference", "thesis", "survey", "data analysis", "findings"],
      ask: ["What was the topic and your part in it?", "Was it published or presented? Where?", "How was it selected (out of how many papers or applicants)?"],
      good: "The publication reference or link, a reference from the professor, or the conference invitation.",
      weak: "Photos from the conference, slides, or a picture with the professor." },
    { id: "arts", label: "Arts & performance", words: ["music", "sing", "choir", "band", "orchestra", "piano", "guitar", "violin", "art ", "artist", "painting", "drawing", "exhibition", "gallery", "theater", "theatre", "drama", "dance", "film", "video", "photography", "poetry", "poem", "novel", "wrote a book", "writing", "perform", "concert", "audience"],
      ask: ["How big was the group, and how much time did it take (hours a week)?", "Where did you perform or show it, and to how many people?", "Was it selected or recognized?"],
      good: "A link to the work or an article about it, or a letter from a teacher with details about the event.",
      weak: "A photo with no details about the event or your part." },
    { id: "award", label: "Award or honor", words: ["award", "awarded", "honor", "honour", "prize", "medal", "scholarship", "recognized", "recognised", "nominated", "laureate", "grant"],
      ask: ["Who gave it, and how many people were considered?", "What was it for?", "What does it mean (top 1%, one of 10 chosen)?"],
      good: "The certificate or letter, plus a link that shows how selective it is.",
      weak: "A certificate with only your name and no context." },
    { id: "obstacle", label: "Overcoming an obstacle", words: ["overcame", "overcome", "despite", "illness", "disability", "refugee", "immigrat", "moved to", "new country", "language barrier", "lost my", "financial hardship", "difficult", "obstacle", "struggle", "challenge", "first in my family", "first-generation", "first generation"],
      ask: ["What was the obstacle, in one or two sentences?", "What did you do about it?", "What changed, with a concrete result if you have one?"],
      good: "A reference person or letter that supports the details.",
      weak: "Only describing the hardship, without what you did about it." },
  ];

  // Topics for the Q&A tab. Every fact id appears in exactly one topic (a core test checks this).
  const FACT_TOPICS = [
    { id: "legit",    label: "Is it legit?",  ids: ["accredited", "fee", "commonApp", "binding", "once", "age"] },
    { id: "applying", label: "Applying",      ids: ["tests", "prepare", "time", "device", "accWhat", "accEvidence", "counselor", "received", "accommodations", "techIssues", "workshops"] },
    { id: "money",    label: "Cost & aid",    ids: ["cost", "aidWho", "aidLate", "fafsa", "aidTime"] },
    { id: "dates",    label: "Deadlines",     ids: ["deadlines"] },
    { id: "words",    label: "Words to know", ids: ["wCss", "wTranscript", "wRounds", "wNeedAware", "wWorkStudy"] },
  ];

  // Accomplishments meter labels, copied from the real Part 3 page
  const ACCOMPLISHMENT_LABELS = ["None yet", "1 Achievement", "2 Achievements", "3 Achievements Minimum",
    "4 Achievements", "5 Achievements Excellent!", "6 Achievements Perfect!"];

  root.BuddyData = {
    CHECKED_ON, SOURCES, CHALLENGES, PREP, STEPS, DEADLINES, ENROLLMENT_DEADLINE, FACTS, FACT_TOPICS, ACC_GUIDE, AID_STEPS, ACC_CATEGORIES,
    TYPE_LABEL, TIME_CHOICES, PLAN_CHOICES, ACCOMPLISHMENT_LABELS,
    DEFAULT_MINUTES: 60,     // "right now" time when none is picked
    FOCUS_BUFFER: 5,         // timed steps need their max time + 5 min
    MAX_TIMED_PER_DAY: 2,    // plans never stack more than 2 graded challenges in a day
    FOLLOW_UP_DAYS: 7,       // nudge to follow up with the counselor after this many days
    AID_WARNING_DAYS: 21,    // show the financial aid reminder this close to the aid deadline
  };
})(typeof window !== "undefined" ? window : globalThis);
