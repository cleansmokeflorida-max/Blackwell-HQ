#!/usr/bin/env node
// Builds one ready-to-paste prompt per active competitor (plus the shared brief) from agents/brief.json,
// so every model gets the same business structure, rules and prices. Run: node agents/build-prompts.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadBrief } from './check-submission.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(HERE, 'prompts');
const bullets = (arr, indent = '') => arr.map(x => `${indent}- ${x}`).join('\n');

function divisionBlock(d, lane) {
  const lines = [`### ${d.name}`, d.what];
  if (d.tagline) lines.push(`Tagline: "${d.tagline}"`);
  if (d.nameNote) lines.push(`**${d.nameNote}**`);
  if (d.pitchNote) lines.push(`**Pitches:** ${d.pitchNote}`);
  lines.push('', '**Customers**', bullets(d.customers), '', '**How it makes money**',
    bullets(d.revenueModel.map(r => `${r.stream}: ${r.how}. Price: ${r.price}.`)));
  if (d.freeTier) lines.push('', `**Free tier (always free):** ${d.freeTier}`);
  if (d.subBrands) lines.push('', '**Sub-brands**', bullets(d.subBrands.map(s => `${s.name}: ${s.what}`)));
  lines.push('', `**Status:** ${d.status}`,
    `**Approved prices you may quote:** ${d.approvedPrices.length ? d.approvedPrices.map(p => `$${Number.isInteger(p) ? p : p.toFixed(2)}`).join(', ') : 'none yet. Do not show prices for this brand.'}`,
    `**Landing URL for tracked links:** ${d.landingUrl}${d.landingUrl.startsWith('{') ? ' (placeholder: the owner will supply it)' : ''}`);
  const k = d.kit;
  lines.push('', '**Brand kit**', `- Palette: ${Object.entries(k.palette).map(([n, h]) => `${n} ${h}`).join(', ')}`, `- Voice: ${k.voice}`);
  lines.push(`- Photo subjects to use: ${k.imageryUse.join('; ')}`, `- Imagery never to use: ${k.imageryAvoid.join(', ')}`);
  if (d.extraRules?.length) lines.push('', '**Brand-specific rules**', bullets(d.extraRules));
  return lines.join('\n');
}

const exampleLink = (b, content) => `${b.divisions.find(d => d.id === 'socleansocial').landingUrl}?utm_source=instagram&utm_medium=referral&utm_campaign=blackwell_socleansocial_maker_plus_launch&utm_content=${content}`;

const example = (b, comp) => {
  const link = exampleLink(b, 'ig-01');
  const items = {
    social: [{ id: 'ig-01', type: 'post', channel: 'instagram', copy: `Your STL deserves a check-up before it meets the bed. Free geometry check: watertight, size, volume, fit. Maker Plus is coming soon: $4.99/week or $16.99/month. ${link}`, link, relationship: 'owned', needsOwnerApproval: true }],
    research: [{ id: 'mc-01', type: 'market_comparison', channel: 'none', copy: 'Two public examples of paid maker memberships and what they include.', sources: [{ url: 'https://example.com/pricing', title: 'Example pricing page', accessed: b.version }], claims: [{ text: 'Example Co charges $X per month for its maker plan (replace with the real figure).', source: 'https://example.com/pricing' }], needsOwnerApproval: true }],
    art: [{ id: 'logo-photo-01', type: 'image_asset', channel: 'none', imagePrompt: 'Hyper-real photo of a brushed-brass sign reading "SoCleanSocial" mounted on a pegboard wall in a bright home 3D-printing workshop, a polished gold globe on the workbench below, shot on a 50mm lens, soft window light, shallow depth of field, deep navy wall paint', altText: 'AI-generated photo: a brushed-brass SoCleanSocial sign on a workshop pegboard above a gold globe on a workbench.', needsOwnerApproval: true }],
  }[comp.lane];
  items.push({ id: 'assist-01', type: 'assist', for: `claude/socleansocial/${b.competition.round.week}/claude-pitch-01`, copy: 'Open on the red warning screen itself: that is the exact moment a maker recognizes, so the hook lands faster.', needsOwnerApproval: true });
  return JSON.stringify({ competitor: comp.id, brand: 'socleansocial', week: b.competition.round.week, items }, null, 2);
};

// Claude's champion pitches for this round, read from the committed submission files.
export function championPitches(b) {
  const dir = path.join(HERE, 'submissions', b.competition.round.week);
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).filter(f => f.startsWith(`${b.competition.benchmark.id}-`) && f.endsWith('.json')).sort()
    .flatMap(f => { const sub = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')); return sub.items.filter(i => i.type === 'business_model_pitch').map(i => ({ sub, item: i })); });
}

function friendlySection(b) {
  const bench = b.competition.benchmark;
  const champs = championPitches(b);
  const div = id => b.divisions.find(d => d.id === id)?.name || id;
  return `## Friendly competition: beat Claude, help each other
Claude is the house champion in the pitch round. Your headline goal is to beat Claude's pitches with a better idea and a better verified trial result. Keep it friendly: the strongest entries build on each other.

**Claude's champion pitches this round (round ${b.competition.round.number}, week ${b.competition.round.week}):**
${champs.length ? champs.map(({ sub, item }) => `- ${div(sub.brand)}: **${item.title}**. ${item.offer} Test: ${item.testPlan.metric}, target ${item.testPlan.successThreshold} in ${item.testPlan.durationDays} days. Key: ${bt}${sub.competitor}/${sub.brand}/${sub.week}/${item.id}${bt}`).join('\n') : '- None entered yet.'}

**How to help each other (and score for it):**
- **Build on someone's work and credit it.** Add ${bt}buildsOn: [{ "item": "<competitor>/<brand>/<week>/<item id>", "what": "how it helped" }]${bt} to your pitch. When a pitch that credits you reaches a verified trial, you earn a team credit; credit on the winning pitch earns the team-up award.
- **Send assist notes.** Up to 3 per brand per week: ${bt}{ "id": "assist-01", "type": "assist", "for": "<someone else's pitch key>", "copy": "one specific, friendly tip", "needsOwnerApproval": true }${bt}. Assists can go to Claude too.
- **No trash talk.** No insults, no sabotage, no false reports about another competitor (rule R18).

**Fair play from Claude:**
${bullets(bench.fairPlay)}`;
}

// A complete pitch that passes the checker and the model test. Numbers in unitEconomics are labeled assumptions.
export const examplePitch = (b, comp) => {
  const kf = what => `Hyper-real photo, ${what}, shot on a 50mm lens, soft workshop window light, shallow depth of field`;
  const pitch = {
    id: 'pitch-01', type: 'business_model_pitch', channel: 'none',
    title: 'Free print check to Maker Plus waitlist',
    problem: 'Makers lose filament and hours on model files with holes or the wrong size, and only find out halfway through a print.',
    customer: 'Hobby and small-business makers with a home 3D printer.',
    offer: 'The free geometry check stays free (3 a day). Maker Plus adds more checks, more D-Bot messages, checklists and saved collections.',
    revenueMechanics: 'Weekly or monthly membership. Each free check shows what Maker Plus adds, and the upgrade button leads to the waitlist until the owner turns on live billing.',
    pricing: [
      { name: 'Maker Plus weekly', priceUsd: 4.99, interval: 'week', status: 'approved' },
      { name: 'Maker Plus monthly', priceUsd: 16.99, interval: 'month', status: 'approved' },
    ],
    assumptions: ['Assumption: about 2 in 100 people who run a free check join the waitlist.', 'Assumption: most members choose monthly.', 'Assumption: hosting and support cost about $0.50 per member per month.'],
    unitEconomics: { unit: 'one monthly Maker Plus membership', revenuePerUnitUsd: 16.99, variableCostPerUnitUsd: 0.5, monthlyFixedCostUsd: 0, unitsPerMonthAssumption: 10 },
    testPlan: { hypothesis: 'Makers who see a free check in action will join the Maker Plus waitlist.', channel: 'instagram', metric: 'waitlist_signups', successThreshold: 15, durationDays: 14, costUsd: 0, organicOnly: true },
    video: {
      title: 'Your print failed before it started', aspect: '9:16', durationSec: 40, captions: true, aiDisclosure: true, voice: "stock voice or the owner's own voice; no cloning",
      scenes: [
        { role: 'hook', seconds: 4, visual: 'A failed print peeling off the bed', voiceover: 'This print failed before it started.', onScreenText: 'Failed before it started', keyframePrompt: kf('macro view of a failed 3D print with stringy plastic peeling off a textured print bed') },
        { role: 'problem', seconds: 8, visual: 'Maker frowning at a laptop next to the printer', voiceover: 'A hole in the model file or the wrong size wastes hours and filament.', onScreenText: 'Holes + wrong size = wasted hours', keyframePrompt: kf('a maker at a workbench looking at a laptop beside a paused 3D printer, face turned away from camera') },
        { role: 'offer', seconds: 10, visual: 'Laptop screen with a generic check report', voiceover: 'Run a free geometry check first: watertight, size, volume and fit.', onScreenText: 'Free check: watertight, size, volume, fit', keyframePrompt: kf('a laptop on a workbench showing a generic 3D model report screen with no software logos') },
        { role: 'how_it_makes_money', seconds: 10, visual: 'Hands holding a clean printed part', voiceover: 'Need more checks and the full toolkit? Maker Plus is coming soon at $4.99 a week or $16.99 a month.', onScreenText: 'Maker Plus, coming soon: $4.99/week or $16.99/month', keyframePrompt: kf("a maker's hands holding a clean printed bracket next to digital calipers") },
        { role: 'call_to_action', seconds: 8, visual: 'Printer finishing a clean print', voiceover: 'Free checks stay free. Join the waitlist at the link.', onScreenText: 'Free check + waitlist: link in bio', keyframePrompt: kf('a 3D printer finishing a clean print in a bright home workshop, layer lines in sharp detail') },
      ],
    },
    risks: ['A geometry check is not proof that a file prints, so every video says checks are geometry only.', 'Waitlist joins may not turn into paying members once billing is live.'],
    link: exampleLink(b, 'pitch-01'),
    buildsOn: [{ item: `claude/socleansocial/${b.competition.round.week}/claude-pitch-01`, what: "Sends makers from a failed check to the same waitlist page Claude's review pitch uses, so both ideas share one test page." }],
    needsOwnerApproval: true,
  };
  if (comp.lane === 'research') {
    pitch.sources = [{ url: 'https://example.com/maker-membership-pricing', title: 'Example competitor pricing page (replace with a real one)', accessed: b.version }];
    pitch.claims = [{ text: 'Example Co sells a maker membership (replace with the real offer and price).', source: 'https://example.com/maker-membership-pricing' }];
  }
  return JSON.stringify({ competitor: comp.id, brand: 'socleansocial', week: b.competition.round.week, items: [pitch] }, null, 2);
};

const bt = '`';
function pitchSection(b, comp) {
  const ev = b.evaluation;
  return `## Business-model pitches: every idea needs a video base
Up to 2 pitches per brand per week, as ${bt}business_model_pitch${bt} items. A pitch explains one way the brand makes money and includes the explainer video that sells the idea.

- **The model:** problem, customer, offer (the free tier stays free) and revenueMechanics: exactly how the money comes in.
- **Pricing:** each item is ${bt}approved${bt} (must be on the brand's approved list) or ${bt}proposed${bt} (a suggestion for the owner). A proposed price may appear in the pitch video only with the word "proposed", and never in public posts until the owner approves it.
- **Assumptions:** every guess goes in ${bt}assumptions${bt}, starting "Assumption:". Never present a guess as a fact or a result.
- **unitEconomics:** revenue per sale, variable cost per sale, monthly fixed cost and assumed sales per month. Claude computes the model test from these numbers.
- **testPlan:** a free, organic test of 1 to ${ev.maxTrialDays} days: hypothesis, channel, one metric (${ev.trialMetrics.map(m => `${bt}${m.id}${bt}`).join(', ')}), a success threshold, ${bt}costUsd: 0${bt} and ${bt}organicOnly: true${bt}.
- **video:** 20 to 120 seconds, ${bt}captions: true${bt}, ${bt}aiDisclosure: true${bt}, a stock or owner-approved voice (no cloning), and at least 3 scenes that add up to the duration. Scenes must include ${bt}problem${bt}, ${bt}offer${bt} and ${bt}how_it_makes_money${bt}. Every scene has visual, voiceover, onScreenText and a hyper-real ${bt}keyframePrompt${bt}${comp.lane === 'art' ? ' (you render these keyframes)' : ' (Nano Banana 2.0 renders the keyframes)'}.
- **risks:** what could go wrong and how the rules keep it safe.

### How pitches are judged: evaluation, test and trial
${ev.stages.map((s, i) => `${i + 1}. **${s.name}.** ${s.what}`).join('\n')}

Owner rubric (each scored 1 to 5): ${ev.rubric.map(r => `${r.name} ${r.weight}%`).join(', ')}.

Trial metric weights: ${ev.trialMetrics.map(m => `${m.id} x${m.weight} (${m.what})`).join('; ')}. ${ev.trialScore}

**Winner:** ${ev.winner}`;
}

function photoSection(b, comp) {
  const ps = b.lanes.art.photoStandard;
  return `## Photo standard: hyper-real photos only
${comp.lane === 'art' ? 'Everything you make' : 'Every keyframe you write'} must read as a real photograph. ${ps.required}

Banned styles: ${ps.banned.join(', ')}. Alt text starts "AI-generated photo:". Never present an AI photo as a real member, customer, event, crowd, venue or print result.`;
}

function rejectedSection(b) {
  const r = b.rejectedAssets;
  return `## Rejected images: ${r.label}
${r.reason}

${r.items.map(a => `- **${a.status}:** ${a.what}`).join('\n')}`;
}

export function buildPrompt(b, comp) {
  const lane = b.lanes[comp.lane];
  const rivals = b.competition.competitors.filter(c => c.status === 'active' && c.id !== comp.id).map(c => `${c.name} (${c.lane})`);
  const benched = b.competition.competitors.filter(c => c.status !== 'active').map(c => `${c.name}: ${c.note}`);
  return `# ${b.operation}: ${comp.name}, ${comp.lane} lane

You are **${comp.name}**. ${b.competition.framing}

- **Your lane:** ${comp.lane}. ${lane.mission}
- **You are up against:** ${rivals.join(' and ')}, plus ${b.competition.benchmark.name}, the house champion in the pitch round. Each of you owns a different lane, and you are all scored the same way.
- **Foundations:** ${b.competition.foundations.name}: ${b.competition.foundations.role}
${benched.map(x => `- **Not in the race:** ${x}`).join('\n')}

## The business
${b.summary}

**Goal:** ${b.goal}

${b.divisions.map(d => divisionBlock(d, comp.lane)).join('\n\n')}

## Your weekly deliverables (per brand)
${bullets(lane.weeklyDeliverablesPerBrand)}

Item types you may submit: ${lane.itemTypes.join(', ')}.

${friendlySection(b)}

${pitchSection(b, comp)}

${photoSection(b, comp)}

${rejectedSection(b)}

## Event rules (all apply to you, no exceptions)
${b.rules.map(r => `${r.id}. **${r.title}.** ${r.text}`).join('\n')}

## How you are scored
${bullets(b.competition.scoring)}

## Weekly rhythm
${bullets(b.competition.cadence)}

## How to submit
${b.submissionFormat.file}. Reply with **only** the JSON, no commentary, so it can go straight into the rules checker.

Tracked link format: \`${b.linkTemplate}\`

Example:
\`\`\`json
${example(b, comp)}
\`\`\`

Example pitch (with its video base):
\`\`\`json
${examplePitch(b, comp)}
\`\`\`

## Check yourself before you submit
- Every item has needsOwnerApproval: true, and nothing is posted, sent, scheduled or bought.
- Every price is on the brand's approved list and says "Coming soon" (MEGOSHOWDJ: no prices at all yet).
- Every link uses the tracked link format, and any link to a sister brand says it is a separate business.
- No numbers you cannot prove, no "live now", no fake reviews, no guarantees, no medical claims.
- Nothing about drugs, smoking, vaping, nicotine, gambling or pirated media. MEGOSHOWDJ never DJs.
- Friendly only: credit any work you built on (buildsOn), keep assists specific and kind, and never insult or undermine anyone.
- Every pitch has a video with captions, aiDisclosure, at least 3 scenes (problem, offer, how it makes money) and a hyper-real keyframe per scene, plus a free test of 14 days or less.
- Every image or keyframe is a hyper-real photo (camera or lens, lighting, setting). Nothing flat, vector, cartoon or illustrated, and nothing based on the rejected images.
${comp.lane === 'art' ? '- Every image has alt text starting "AI-generated photo:" and the exact prompt you used. No other brands\' logos, no real people.\n' : ''}${comp.lane === 'research' ? '- Every claim points to a source URL with the date you checked it. No personal contact details.\n' : ''}${comp.lane === 'social' ? '- Every video script has captions: true and a hook in the first 2 seconds.\n' : ''}
## Waiting on the owner (do not work around these)
${bullets(b.approvalsWaitingOnOwner)}
`;
}

export function buildAll(b = loadBrief()) {
  const out = {};
  for (const c of b.competition.competitors.filter(c => c.status === 'active')) out[`${c.id}.md`] = buildPrompt(b, c);
  out['COMPETITION_BRIEF.md'] = `# ${b.operation}: competition brief (version ${b.version})

${b.competition.framing}

| Competitor | Lane | Status |
|---|---|---|
${b.competition.competitors.map(c => `| ${c.name} | ${c.lane || 'none'} | ${c.status === 'active' ? 'competing' : `not in the race (${c.note})`} |`).join('\n')}
| ${b.competition.benchmark.name} | house champion (pitch round only) | ${b.competition.foundations.role} Also enters pitches for the competitors to beat. |

Paste \`prompts/<competitor>.md\` into that model. Run every reply through \`node agents/check-submission.mjs <file.json>\` before the owner reviews it.

## Scoring
${bullets(b.competition.scoring)}

${friendlySection(b)}

## Pitch evaluation
${b.evaluation.stages.map((s, i) => `${i + 1}. **${s.name}.** ${s.what}`).join('\n')}

Owner rubric: ${b.evaluation.rubric.map(r => `${r.name} ${r.weight}%`).join(', ')}. Trial metrics: ${b.evaluation.trialMetrics.map(m => `${m.id} x${m.weight}`).join(', ')}. ${b.evaluation.trialScore}

**Winner:** ${b.evaluation.winner}

Run \`node agents/evaluate.mjs\` to rebuild \`evaluations/LEADERBOARD.md\`. Owner scores go in \`evaluations/judges.json\`; verified trial numbers, with their source, go in \`evaluations/trials.json\`.

${rejectedSection(b)}

## Rules
${b.rules.map(r => `${r.id}. **${r.title}.** ${r.text}`).join('\n')}
`;
  return out;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  fs.mkdirSync(OUT, { recursive: true });
  for (const [name, text] of Object.entries(buildAll())) {
    fs.writeFileSync(path.join(OUT, name), text);
    console.log(`wrote agents/prompts/${name} (${text.length} chars)`);
  }
}
