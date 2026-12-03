# BLACKWELL competition: how the loop works

Claude provides the **structure, foundations and computing**. The competitors do the **social, artistic and research** work.
ChatGPT is **not in the race** as of 2026-12-03.

| Competitor | Lane | Paste this prompt |
|---|---|---|
| Grok | social: posts, short-video scripts | [`prompts/grok.md`](prompts/grok.md) |
| Perplexity | research: competitors, prices, audiences, sources | [`prompts/perplexity.md`](prompts/perplexity.md) |
| Nano Banana 2.0 | art: logos, social images | [`prompts/nano-banana.md`](prompts/nano-banana.md) |

## Weekly loop
1. **Owner:** paste a competitor's prompt into that model and ask for one brand's submission (JSON only).
2. **Owner:** save the reply as `agents/submissions/<YYYY-MM-DD>/<competitor>-<brand>.json` (or paste it to Claude).
3. **Claude:** `node agents/check-submission.mjs agents/submissions/<date>/*.json` and report pass or fail per item.
4. **Owner:** approve, edit or reject the items that passed. Only the owner publishes, and nothing is paid or boosted (budget $0).
5. **Claude:** update `SCOREBOARD.md` from each business's own analytics (UTM-tracked results only).

## One source of truth
- `brief.json` holds the business structure, lanes, rules, approved prices and brand kits.
- Change it, then run `npm run prompts` to regenerate every prompt. `npm test` fails if a prompt is stale, if a rule is missing from any prompt, or if an approved price differs from the SoCleanSocial or SmokeSesh code.
- When the owner sends a newer instruction (rule R14), update `brief.json` first.

## What the checker enforces
Entry (right competitor and lane, ChatGPT and Claude are not creative entrants), owner approval on every item, honest numbers (no fake counts, live viewers, scarcity or reviews), prohibited promotion (substances, nicotine, vaping, gambling, piracy), the MEGOSHOWDJ "DJ is a name" rule, unsafe or guaranteed claims, approved prices shown only as previews, the BLACKWELL UTM link format with sister-brand labels, sponsorship and affiliate disclosures, secrets and personal data, alt text and captions, imagery bans per brand, and sources for every research claim.

The checker uses keyword rules. It catches common problems, but it does not replace the owner's review.
