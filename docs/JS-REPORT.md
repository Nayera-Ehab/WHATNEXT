# JavaScript and data
Run with Live Server and open index.html (modules and JSON need a server; localhost is needed for password hashing).

## Structure
- assets/js/wn/: the logic modules of WHATNEXT.zip (storage, session, actions, rules, progress, matching, eligibility, assessment scoring).
  Changes: import paths, React hooks removed from store.js, one bug fixed (achievements were compared on the wrong key, so they repeated).
  These files keep their original modern syntax.
- assets/js/core.js (accounts, helpers), journey.js, work.js, main.js (entry, guard, menu).
- data/: the four JSON files of WHATNEXT.zip, unchanged.

## From WHATNEXT-PRO.zip
Learning site search and skill selection. Its copies of data and matching were not merged record by record.

## Added here
Skill level (Beginner, Intermediate, Advanced) and a "To learn" mark. Levels are shown but do not change the match score.

## Test results (headless Chromium)
PASS guard redirects to login
PASS signup opens onboarding
PASS password not stored as text
PASS onboarding to dashboard
PASS skill and level kept
PASS 23 opportunities ranked
PASS saved list
PASS eligibility and gaps
PASS roadmap created
PASS milestone progress
PASS add task
PASS rename task
PASS delete task
PASS status kept
PASS assessment scored
PASS course completion kept
PASS site search
PASS focus length saved
PASS logout protects pages
PASS second user isolated
PASS login restores data
PASS no overflow at 1366 []
PASS no overflow at 390 []
errors []

## Not done or not tested
- Not ported: dark mode, avatar/photo features, demo-data loader, notification and theme extras of PRO, MFA, consent, Google sign-in, AI.
- Tasks: create, rename, complete, delete only (no description, status or goal editing). Goals: create and delete; applications cannot be added by hand.
- Focus: single focus timer, lost when leaving the page; no break rounds.
- Password reset has no identity check. This is not production security.
- Static sample sections of app pages are replaced by live data, so some earlier layouts look simpler.
- Not tested: a full timer run, Safari, Firefox, real devices, screen readers. Page-by-page visual review was not done in this phase.
