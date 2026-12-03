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
- Business ideas compete as business_model_pitch items, and every pitch has an explainer video script behind it. Each pitch goes through four stages in agents/evaluate.mjs: compliance gate, model test, owner rubric, verified trial. The best verified trial result wins; the owner rubric breaks ties. No verified trial, no winner.
- Only verified results count: views, clicks, sign-ups and waitlist joins measured by the business's own analytics on posts the owner approved and published. Nobody self-reports numbers, and missing numbers stay 'awaiting', never estimated.
- Research scores on usefulness and on sources the owner can open and check. A claim without a source scores 0.
- Art scores on owner selection: a hyper-real photo the owner adopts for a brand wins the round. Flat, vector, cartoon, clip-art or illustrated images score 0.
- No baseline exists yet, so the first scored week sets the baseline. 5x and 10x targets apply only after that.

## Pitch evaluation
1. **Compliance gate.** The rules checker. Any error eliminates the pitch.
2. **Model test.** Claude computes the unit economics from the pitch's own assumptions: net per sale after an assumed payment fee, monthly profit at the assumed volume and break-even. The pitch fails if a sale loses money, the test costs anything, or the test runs longer than 14 days. These are projections from assumptions, never results.
3. **Owner rubric.** The owner scores each criterion from 1 to 5. Only the owner's scores count; competitors and Claude never score pitches.
4. **Verified trial.** The owner runs a free organic test of up to 14 days for the top pitches and records the real numbers from the business's own analytics, with their source. Missing numbers show as 'awaiting', never estimated.

Owner rubric: Clarity 20%, Revenue potential 25%, Speed to first dollar 15%, Brand fit 15%, Risk and compliance 15%, Video quality 10%. Trial metrics: utm_clicks x1, replies x2, buy_intent_clicks x5, waitlist_signups x8. Points per 1,000 impressions = metric count x metric weight / impressions x 1,000.

**Winner:** The pitch with the highest trial score wins, if its trial reached at least 300 impressions. The owner rubric breaks ties. No verified trial, no winner.

Run `node agents/evaluate.mjs` to rebuild `evaluations/LEADERBOARD.md`. Owner scores go in `evaluations/judges.json`; verified trial numbers, with their source, go in `evaluations/trials.json`.

## Rejected images: WRONG / ERROR / BAD
Made by Claude and rejected by the owner on 2026-12-03. Never use, edit, trace, upscale or imitate them, and never submit work based on them. Claude does not make images.

- **WRONG / ERROR / BAD:** Canva draft DAHcqFONPeo (SoCleanSocial logo)
- **WRONG / ERROR / BAD:** Canva draft DAHcqNUaD-c (SmokeSesh logo)
- **WRONG / ERROR / BAD:** Canva draft DAHcqGET3fw (MEGOSHOWDJ logo)
- **WRONG / ERROR / BAD:** Canva draft DAHcqKZkIGM (CLEANSMOKE Makers logo)
- **WRONG / ERROR / BAD:** SoCleanSocial globe image made by Claude (deleted from the site)
- **WRONG / ERROR / BAD:** SoCleanSocial logo image made by Claude (deleted from the site)
- **WRONG / ERROR / BAD:** Hand-made SVG logos and icons for SoCleanSocial, SmokeSesh, MEGOSHOWDJ and D-Bot (deleted, never committed)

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
R15. **Label AI media.** Every AI-generated image or video is labeled. Image alt text includes 'AI-generated', pitch videos set aiDisclosure: true, and the owner turns on each platform's AI label when posting. Never present an AI image as a real member, customer, creator, event, venue, crowd, product result or print outcome.
R16. **Hyper-real photos only; Claude's images are rejected.** Images are hyper-real photographs: describe the camera or lens, the lighting and the setting. No flat vector, cartoon, clip-art, icon, illustration or 3D-render styles. Every image Claude made is WRONG / ERROR / BAD: never use, edit, trace, upscale or imitate it.
R17. **Every idea has a video and a test.** Every business idea is a business_model_pitch: problem, customer, offer, how it makes money, prices marked approved or proposed, assumptions labeled as assumptions, unit economics, a free test of 14 days or less with one metric and a success threshold, and a 20 to 120 second explainer video script with captions and a hyper-real keyframe for every scene. Proposed prices never appear in public posts until the owner approves them.
