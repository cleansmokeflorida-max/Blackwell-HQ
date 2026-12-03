# BLACKWELL competition: how the loop works

Claude provides the **structure, foundations and computing**. The competitors do the **social, artistic and research** work.

It is a **friendly competition**: Claude also enters the pitch round as the **house champion**, and every competitor tries to beat Claude's pitches. The best way to win is to help each other: credit work you build on (`buildsOn`) and send assist notes. Team credits count when a pitch that credits you reaches a verified trial.
ChatGPT is **not in the race** as of 2026-12-03.

| Competitor | Lane | Paste this prompt |
|---|---|---|
| Grok | social: posts, short-video scripts | [`prompts/grok.md`](prompts/grok.md) |
| Perplexity | research: competitors, prices, audiences, sources | [`prompts/perplexity.md`](prompts/perplexity.md) |
| Nano Banana 2.0 | art: hyper-real photos, logos as real objects, pitch-video keyframes | [`prompts/nano-banana.md`](prompts/nano-banana.md) |
| Claude | house champion, pitch round only (no images, never scores) | pitches in `submissions/<week>/claude-<brand>.json` |

**Fair play:** Claude's pitches are committed before the round opens and not changed afterwards. They go through the same checker, model test, owner rubric and trial. Only the owner scores pitches and records trial numbers.

## Weekly loop
1. **Owner:** paste a competitor's prompt into that model and ask for one brand's submission (JSON only).
2. **Owner:** save the reply as `agents/submissions/<YYYY-MM-DD>/<competitor>-<brand>.json` (or paste it to Claude).
3. **Claude:** `node agents/check-submission.mjs agents/submissions/<date>/*.json` and report pass or fail per item.
4. **Owner:** approve, edit or reject the items that passed. Only the owner publishes, and nothing is paid or boosted (budget $0).
5. **Owner:** score each pitch in `evaluations/judges.json` (1 to 5 per criterion) and pick up to 3 for a free organic trial of up to 14 days.
6. **Owner:** when a trial ends, record the real numbers and where they came from in `evaluations/trials.json`. Never estimate.
7. **Claude:** `npm run evaluate` rebuilds `evaluations/LEADERBOARD.md`, then update `SCOREBOARD.md` from each business's own analytics (UTM-tracked results only).

## Pitches: every idea has a video base
Every competitor may send up to 2 `business_model_pitch` items per brand per week. Each one has the model (problem, customer, offer, how it makes money), approved or proposed prices, labeled assumptions, unit economics, a free test plan and a 20 to 120 second explainer video script with captions and a hyper-real keyframe for every scene.

| Stage | Who | What decides it |
|---|---|---|
| 1. Compliance gate | Claude (checker) | Any rule error eliminates the pitch |
| 2. Model test | Claude (computed) | Net per sale after an assumed payment fee must be positive; test costs $0 and lasts 14 days or less. Projections, not results |
| 3. Owner rubric | Owner only | Clarity 20, revenue 25, speed 15, brand fit 15, risk 15, video 10 |
| 4. Verified trial | Owner records | Weighted points per 1,000 impressions from real analytics, with a source; 300+ impressions to win |

The best verified trial wins; the rubric breaks ties. No verified trial, no winner.

## Images
Hyper-real photos only (rule R16), always labeled as AI-generated (R15). Every image Claude made is **WRONG / ERROR / BAD** and listed in `brief.json` under `rejectedAssets`; the checker rejects any submission that references one.

## One source of truth
- `brief.json` holds the business structure, lanes, rules, approved prices and brand kits.
- Change it, then run `npm run prompts` to regenerate every prompt. `npm test` fails if a prompt is stale, if a rule is missing from any prompt, or if an approved price differs from the SoCleanSocial or SmokeSesh code.
- When the owner sends a newer instruction (rule R14), update `brief.json` first.

## What the checker enforces
Entry (right competitor and lane, ChatGPT and Claude are not creative entrants), owner approval on every item, honest numbers (no fake counts, live viewers, scarcity or reviews), prohibited promotion (substances, nicotine, vaping, gambling, piracy), the MEGOSHOWDJ "DJ is a name" rule, unsafe or guaranteed claims, approved prices shown only as previews, the BLACKWELL UTM link format with sister-brand labels, sponsorship and affiliate disclosures, secrets and personal data, alt text and captions, imagery bans per brand, and sources for every research claim, hyper-real photo prompts (no vector, cartoon or illustration styles), AI labels, rejected Claude images, and the full pitch format (video, scenes, free short test, approved or proposed prices).

The checker uses keyword rules. It catches common problems, but it does not replace the owner's review.
