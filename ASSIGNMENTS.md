# Project Requirements Registry & Assignment Tracker

Statuses: `pending` · `in progress` · `completed` · `tested` · `blocked`
Last updated: 2026-12-03

## HQ
| ID | Assignment | Status | Notes |
|---|---|---|---|
| HQ-1 | Build BLACKWELL-HQ framework (instructions, registry, scoreboard, fund, reports) | completed | Local git repo; see HQ-2 |
| HQ-2 | Persist HQ + all project repos on GitHub | completed | Owner created repos; pushed 2026-12-03 to cleansmokeflorida-max/{blackwell-hq, smokesesh, socleansocial, megoshowdj} |
| HQ-3 | Daily executive report | in progress | Recurring; first: `reports/2026-12-03.md` |
| HQ-4 | AI competition framework: brief, per-model prompts, rules checker | tested | `agents/`: Grok (social), Perplexity (research), Nano Banana 2.0 (art); ChatGPT not in the race. 17 rules (R15 AI labels, R16 hyper-real photos only, R17 every idea has a video and a test). 18/18 tests |
| HQ-5 | Brand images and logos | in progress | Hyper-real photos only, made by Nano Banana 2.0 (art lane) and adopted by the owner. Claude makes no images. **WRONG / ERROR / BAD (rejected, never use):** Canva drafts DAHcqFONPeo (SoCleanSocial), DAHcqNUaD-c (SmokeSesh), DAHcqGET3fw (MEGOSHOWDJ), DAHcqKZkIGM (CLEANSMOKE Makers), and every SVG/WebP image Claude made (deleted from all repos; SoCleanSocial site now ships no images, enforced by test). Waiting on: owner's original gold-globe files |
| HQ-7 | Friendly competition: competitors try to beat Claude and help each other | tested | Claude is the house champion in the pitch round only (no images, never scores). Round 1 champion pitches committed: SoCleanSocial "Fix-it review right after a failed check" ($25 approved), SmokeSesh "Creator launch kit" ($19 approved), MEGOSHOWDJ "Friday Spotlight" (proposed $15, owner decides). Rule R18: no trash talk; credit work in buildsOn; up to 3 assist notes per brand per week. Leaderboard shows Beat Claude and Team play. 20/20 tests |
| HQ-6 | Pitch evaluation: every idea has a video base, then evaluation, test and trial | tested | `agents/evaluate.mjs`: compliance gate, model test (integer cents, from the pitch's own assumptions), owner rubric (`evaluations/judges.json`), verified trial (`evaluations/trials.json`, owner-recorded with a source). Best verified trial wins; rubric breaks ties; no trial, no winner. Leaderboard: `agents/evaluations/LEADERBOARD.md` (empty until pitches arrive) |

## SmokeSesh
| ID | Assignment | Status | Notes |
|---|---|---|---|
| SS-1 | Verify tools/permissions | completed | git, node 22, python 3.13 OK; gh auth invalid |
| SS-2 | Extract supplied SmokeSesh project | completed | Owner package imported; black-and-gold Framer branding recovered |
| SS-3 | Independent GitHub repo | completed | cleansmokeflorida-max/smokesesh |
| SS-4 | Build & test application | tested | Branch feature/first-pilot (9c57b83): 46 unit/HTTP tests, 47 RLS checks, browser check pass |
| SS-5 | Weekly + monthly memberships | tested | Community Plus $3.99/wk or $12.99/mo; Creator Studio $9.99/wk or $34.99/mo; test-mode billing |
| SS-6 | Customer acquisition & revenue system | tested | Promos, referrals, UTM, MRR metrics + GROWTH.md |
| SS-7 | Commit completed work | completed | Pushed to GitHub |
| SS-8 | Evidence of execution | completed | TEST_RESULTS.md |
| SS-9 | Merge module into real SmokeSesh app | blocked | Needs SS-2 |
| SS-10 | Swap mock payments for Stripe | pending | Requires owner authorization |
| SS-11 | Persistence (DB) for memberships | pending | Depends on real app's stack (SS-2) |

## SoCleanSocial
| ID | Assignment | Status | Notes |
|---|---|---|---|
| SC-1 | Verify tools | completed | Shared with SS-1 |
| SC-2 | Extract supplied project | completed | Starter package v1 imported (main c895fa9); Framer "SO SOCIAL" preview captured read-only. Originals still missing: iOS app, D-Bot source, gold-globe art |
| SC-3 | Independent GitHub repo | completed | cleansmokeflorida-max/socleansocial |
| SC-4 | Build & test | in progress | Pilot on feature/first-pilot (d855156): print-file checker, D-Bot, check-ins, marketplace review queue, services, web app. Claude-made images removed; hero shows a labeled slot for an owner-approved photo. 42/42 tests. Next: security/a11y tests, RLS migration, browser check, docs |
| SC-5 | Weekly + monthly memberships | tested | Maker Plus $4.99/wk or $16.99/mo; Creator Pro $9.99/wk or $34.99/mo; test-mode billing |
| SC-6 | Acquisition & revenue system | tested | Promo FOUNDINGMAKER, ORBIT- referrals, UTM attribution; kit $15 and three services |
| SC-7 | Commit + evidence | in progress | Pilot pushed to feature/first-pilot as work in progress |

## MEGOSHOWDJ
| ID | Assignment | Status | Notes |
|---|---|---|---|
| MG-1 | Locate MEGOSHOWDJ source | in progress | Found `megoshow-feed` (posts.json + n8n workflow). Main site code (with `feed.js`) not found on GitHub |
| MG-2 | Standard repo docs set | completed | cleansmokeflorida-max/megoshowdj |
| MG-3 | Revenue strategy | in progress | REVENUE.md wrongly treats the founder as a performing DJ; must be rewritten around ticketing, Promo Pass, featured listings (rule R5) |
| MG-4 | Build & test site | blocked | Needs MG-1 |
