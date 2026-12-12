# Seven-day Web Pilot: facilitator kit

This guide is ready for an internal dry run. **No students have been enrolled and no outcomes have been measured.** No ads, accounts, payments, hosted form or special editor are needed. If the app works on a phone but the learner cannot edit HTML/CSS comfortably on it, record that as a setup blocker, not a skill failure.

## Start with one dry run

1. On a device like the learner's, open the [Web Development Pilot](https://doloopskill.netlify.app/web-pilot). Start a stopwatch at the pilot page. In the one-minute walkthrough, check the sample and revise it. Verify the pilot attempt count does not change.
2. Start Challenge 1 in a plain-text editor. Create an actual first attempt, paste the HTML, read the missed check, make one revision, and save a second attempt. Confirm the first result is still visible after a reload. Record the first obstacle in a few words, not the code.
3. Before recruiting anyone, fix a recurring setup or feedback blocker. For the trial, use fictional project content only and follow applicable consent and school rules. Participation must be optional. Don't ask learners to upload code, name themselves in their work, give you proof files, or share a public link.

## Run of show

| When | What learners do | What to observe |
| --- | --- | --- |
| Day 1 | Complete the independent baseline below, then try Challenge 1. | Could they open an editor, get to the first check, and understand one missed requirement? |
| Days 2–4 | Continue the five practice challenges at their own pace. | Did they act on feedback by revising a real artifact? |
| Days 5–6 | Attempt the landing-page capstone. | Did it pass the in-app checks? Separately, did its layout behave when resized? |
| Day 7 | Complete the other independent task under the same conditions. | Compare paired scores, not just guided capstone scores. |

## Independent tasks: 25 minutes each

Use the same editor, browser, viewport widths and time limit for each attempt. Start with blank HTML and CSS for both. No DOLOOP checker, hints, tutorials, AI, or copying from prior work. Read the brief, build, and test locally. Alternating A→B and B→A by enrollment order helps reduce the effect of one prompt being easier. Use the same scoring criteria at both time points; don't share code solutions between attempts.

**Task A — Campus repair café:** Build a landing page for a free campus repair café. Write a heading and a short intro explaining who can attend. List two services offered. Add one meaningful jump link that takes visitors directly to the services. Show those services in two columns on a wide screen and one column on a narrow screen. Give the page readable spacing.

**Task B — Community seed swap:** Build a landing page for a free neighborhood seed swap. Write a heading and a short intro explaining who can attend. List two activities available. Add one meaningful jump link that takes visitors directly to the activities. Show those activities in two columns on a wide screen and one column on a narrow screen. Give the page readable spacing.

### Common scoring (0 or 20 per row)

| 20 points if the requirement is met | How to check |
| --- | --- |
| One named H1 and useful introduction in the main content | Inspect the H1/main elements and read the introduction. |
| Two distinct, readable offerings appropriate to the brief | Read both on the rendered page. |
| A descriptive jump link goes to the list | Click it and verify the target, not just matching text. |
| Two columns at 1024 px, one column at 360 px | Change the viewport and confirm both layouts. |
| Content is readable and has visible spacing with no horizontal overflow at either width | Inspect both widths. This is not an accessibility audit. |

Observe locally with permission; no recording or transfer of code is necessary. Use one consistent scorer, ideally without seeing whether a task was before or after. Scores in this rubric are **not** the in-app auto-check score. If there is no follow-up attempt, mark it missing rather than zero. A submitted attempt with unmet criteria can legitimately score zero.

## Record and interpret the result

Keep a short-lived offline tally. If pairing requires a code, use a random code with no identity lookup; do not collect names, contacts, screen recordings or source. Keep only aggregate counts afterward. Optional worksheet columns: `trial_code, task_order, first_challenge_passed, revised_after_feedback, capstone_passed, pre_score, post_score, blocker_category`. Only tally blockers such as editor unavailable, couldn't find the check, feedback unclear, or layout mismatch. Don't paste quotes that might identify the learner.

- Report first-challenge and capstone completions against all enrolled participants, including those who did not finish. For an agreed 20-person pilot, planned targets are 14 first completions and 10 capstones. For a smaller dry run, report observed counts without presenting it as the cohort.
- For skill change, compute each participant's post score minus their own pre score, then the median of those paired changes. Report the paired count and how many post attempts were missing. Target: +20 points, not a result. For example, changes of −20, +20 and +40 have a median of +20; a missing post does not enter that calculation.
- Improvement on these two tasks is an early signal, not proof that DOLOOP caused it, generalizes to other skills, or has product-market fit. Use the biggest observed blocker to choose the next change.

### Optional non-coding dry run (separate)

To explore personal skills without turning the Web Pilot into a wider launch, try the existing [room-booking recommendation](https://doloopskill.netlify.app/challenges/club-room-decision-memo). Have a reader identify the room, closing-time risk, decision deadline and fallback before and after one hint. This is a separate communication exercise, not an automated writing grade or part of Web Pilot results.
