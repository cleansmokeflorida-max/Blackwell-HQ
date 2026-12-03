# Project Requirements Registry & Assignment Tracker

Statuses: `pending` · `in progress` · `completed` · `tested` · `blocked`
Last updated: 2026-12-03

## HQ
| ID | Assignment | Status | Notes |
|---|---|---|---|
| HQ-1 | Build BLACKWELL-HQ framework (instructions, registry, scoreboard, fund, reports) | completed | Local git repo; see HQ-2 |
| HQ-2 | Persist HQ + all project repos on GitHub | **blocked** | `gh` token invalid → cannot create new repos. Owner must create empty private repos `BLACKWELL-HQ`, `SmokeSesh`, `SoCleanSocial`, `MEGOSHOWDJ` (or fix GitHub auth) |
| HQ-3 | Daily executive report | in progress | Recurring; first: `reports/2026-12-03.md` |

## SmokeSesh
| ID | Assignment | Status | Notes |
|---|---|---|---|
| SS-1 | Verify tools/permissions | completed | git, node 22, python 3.13 OK; gh auth invalid |
| SS-2 | Extract supplied SmokeSesh project | **blocked** | No files uploaded; no SmokeSesh repo on GitHub |
| SS-3 | Independent GitHub repo | **blocked** | Same as HQ-2 |
| SS-4 | Build & test application | tested | Membership module: 10/10 tests pass |
| SS-5 | Weekly + monthly membership prototypes | tested | $4.99/wk, $14.99/mo (placeholders) |
| SS-6 | Customer acquisition & revenue system | tested | Promos, referrals, UTM, MRR metrics + GROWTH.md |
| SS-7 | Commit completed work | completed | Local commit only (see HQ-2) |
| SS-8 | Evidence of execution | completed | TEST_RESULTS.md |
| SS-9 | Merge module into real SmokeSesh app | blocked | Needs SS-2 |
| SS-10 | Swap mock payments for Stripe | pending | Requires owner authorization |
| SS-11 | Persistence (DB) for memberships | pending | Depends on real app's stack (SS-2) |

## SoCleanSocial
| ID | Assignment | Status | Notes |
|---|---|---|---|
| SC-1 | Verify tools | completed | Shared with SS-1 |
| SC-2 | Extract supplied project | **blocked** | No files, no repo found |
| SC-3 | Independent GitHub repo | **blocked** | Same as HQ-2 |
| SC-4 | Build & test | blocked | Needs SC-2 |
| SC-5 | Weekly + monthly memberships | blocked | Needs SC-2 (and a description of the product) |
| SC-6 | Acquisition & revenue system | blocked | Needs SC-2 |
| SC-7 | Commit + evidence | pending | After SC-4..6 |

## MEGOSHOWDJ
| ID | Assignment | Status | Notes |
|---|---|---|---|
| MG-1 | Locate MEGOSHOWDJ source | in progress | Found `megoshow-feed` (posts.json + n8n workflow). Main site code (with `feed.js`) not found on GitHub |
| MG-2 | Standard repo docs set | completed | Local `MEGOSHOWDJ/` repo |
| MG-3 | Revenue strategy | completed | REVENUE.md (ticketing/booking/membership ideas) |
| MG-4 | Build & test site | blocked | Needs MG-1 |
