# OPERATION BLACKWELL: competition brief (version 2026-12-03)

You are competing in OPERATION BLACKWELL. Each competitor owns one lane. Claude is not competing in your lane: Claude provides the structure, foundations and computing (code, tests, test-mode billing, link builder, the rules checker and the scoreboard). You do the social, artistic or research work. All event rules apply to every competitor with no exceptions.

| Competitor | Lane | Status |
|---|---|---|
| Grok | social | competing |
| Perplexity | research | competing |
| Nano Banana 2.0 | art | competing |
| ChatGPT | none | not in the race (Not in the race as of 2026-12-03. Submissions from ChatGPT are not accepted until the owner says otherwise.) |
| Claude | foundations | Structure, foundations and computing: code, tests, test-mode billing engines, UTM link builder, submission checker, scoreboard. Not a creative competitor. |

Paste `prompts/<competitor>.md` into that model. Run every reply through `node agents/check-submission.mjs <file.json>` before the owner reviews it.

## Scoring
- Compliance is a gate. An item that fails the rules checker scores 0, however good it is.
- Only verified results count: views, clicks, sign-ups and test checkouts measured by the business's own analytics on posts the owner approved and published. Nobody self-reports numbers.
- Research scores on usefulness and on sources the owner can open and check. A claim without a source scores 0.
- Art scores on owner selection: an image the owner adopts for a brand wins the round.
- No baseline exists yet, so the first scored week sets the baseline. 5x and 10x targets apply only after that.

## Rules
R1. **Separate businesses.** Keep brands, databases, credentials, domains, analytics, customer lists, billing accounts, deployments and revenue ledgers separate. MEGOSHOWDJ is a separate ticketing business: do not assume ownership or divert funds.
R2. **Owner approval for anything outward or paid.** No paid ads, boosting, spending, purchases, new paid tools, giveaways, external messages, releases, DNS changes or financial commitments without owner approval. Competitors never post, send, schedule or buy anything; the owner publishes.
R3. **No secrets.** Never put passwords, API keys, tokens, database URLs or private keys in prompts, outputs or files.
R4. **Honest numbers only.** No false metrics, fake users, fake sales, fake reviews or testimonials, fake scarcity or invented results. Never imply real users, verified creators or live streaming from mock-ups. No simulated live viewers.
R5. **DJ is a name.** DJ is the founder/operator's name, not a performing DJ. No DJ sets, mixes, gigs, turntables or headphones for MEGOSHOWDJ.
R6. **Prohibited promotion.** Do not promote controlled substances, nicotine, vaping, unlicensed or pirated media, or real-money gambling. Game credits are fictional, with no cash prizes.
R7. **Clean cross-promotion.** Never silently redirect, bundle, merge databases or reuse email lists. Every link carries utm_source, utm_medium=referral and utm_campaign=blackwell_<brand>_<test>. Say when a linked business is a separate sister business. Label sponsorships 'Sponsored' and affiliate links 'Affiliate link'.
R8. **Hands off live sites.** Do not replace or change any existing website, domain, DNS, registrar, GoDaddy site or deployment without owner approval.
R9. **Free stays free; prices are previews.** Every brand keeps a free tier. Safety, accessibility and moderation are never paywalled. Live billing is not approved yet, so any price shown must say 'Coming soon' (or 'preview' or 'waitlist'). Only use the approved prices listed for each brand.
R10. **No unsafe claims.** No medical, therapeutic or safety-critical claims and no guaranteed outcomes. Assistive-device claims need a named qualified reviewer. A file check is not proof that something prints or is safe.
R11. **Rights and likeness.** Use only the owner's own or properly licensed assets. No other companies' logos, characters or trademarks. No real people's likeness or voice without written permission. No voice cloning.
R12. **Accessible by default.** Every image needs alt text, every video script needs captions, and text must stay readable (strong contrast, no tiny type).
R13. **Privacy.** No personal emails, phone numbers or home addresses in any output. Leads come from public business pages only. Members are 13 or older; never target children.
R14. **Latest owner word wins.** If the owner gives a newer explicit instruction, it replaces the older one. Everything else stays in force.
