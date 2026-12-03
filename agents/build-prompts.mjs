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
  lines.push('', '**Customers**', bullets(d.customers), '', '**How it makes money**',
    bullets(d.revenueModel.map(r => `${r.stream}: ${r.how}. Price: ${r.price}.`)));
  if (d.freeTier) lines.push('', `**Free tier (always free):** ${d.freeTier}`);
  if (d.subBrands) lines.push('', '**Sub-brands**', bullets(d.subBrands.map(s => `${s.name}: ${s.what}`)));
  lines.push('', `**Status:** ${d.status}`,
    `**Approved prices you may quote:** ${d.approvedPrices.length ? d.approvedPrices.map(p => `$${Number.isInteger(p) ? p : p.toFixed(2)}`).join(', ') : 'none yet. Do not show prices for this brand.'}`,
    `**Landing URL for tracked links:** ${d.landingUrl}${d.landingUrl.startsWith('{') ? ' (placeholder: the owner will supply it)' : ''}`);
  const k = d.kit;
  lines.push('', '**Brand kit**', `- Palette: ${Object.entries(k.palette).map(([n, h]) => `${n} ${h}`).join(', ')}`, `- Voice: ${k.voice}`);
  if (lane === 'art' || lane === 'social') lines.push(`- Imagery to use: ${k.imageryUse.join(', ')}`, `- Imagery never to use: ${k.imageryAvoid.join(', ')}`);
  if (d.extraRules?.length) lines.push('', '**Brand-specific rules**', bullets(d.extraRules));
  return lines.join('\n');
}

const example = (b, comp) => {
  const div = b.divisions.find(d => d.id === 'socleansocial');
  const link = `${div.landingUrl}?utm_source=instagram&utm_medium=referral&utm_campaign=blackwell_socleansocial_maker_plus_launch&utm_content=ig-01`;
  const items = {
    social: [{ id: 'ig-01', type: 'post', channel: 'instagram', copy: `Your STL deserves a check-up before it meets the bed. Free geometry check: watertight, size, volume, fit. Maker Plus is coming soon: $4.99/week or $16.99/month. ${link}`, link, relationship: 'owned', needsOwnerApproval: true }],
    research: [{ id: 'mc-01', type: 'market_comparison', channel: 'none', copy: 'Two public examples of paid maker memberships and what they include.', sources: [{ url: 'https://example.com/pricing', title: 'Example pricing page', accessed: b.version }], claims: [{ text: 'Example Co charges $X per month for its maker plan (replace with the real figure).', source: 'https://example.com/pricing' }], needsOwnerApproval: true }],
    art: [{ id: 'logo-01', type: 'image_asset', channel: 'none', imagePrompt: 'Logo: a glossy gold globe with a tilted neon blue orbit ring and a small lime satellite, wordmark "SoCleanSocial", deep navy background #070B12', altText: 'SoCleanSocial logo: gold globe circled by a neon blue orbit with a lime satellite.', needsOwnerApproval: true }],
  }[comp.lane];
  return JSON.stringify({ competitor: comp.id, brand: 'socleansocial', week: b.version, items }, null, 2);
};

export function buildPrompt(b, comp) {
  const lane = b.lanes[comp.lane];
  const rivals = b.competition.competitors.filter(c => c.status === 'active' && c.id !== comp.id).map(c => `${c.name} (${c.lane})`);
  const benched = b.competition.competitors.filter(c => c.status !== 'active').map(c => `${c.name}: ${c.note}`);
  return `# ${b.operation}: ${comp.name}, ${comp.lane} lane

You are **${comp.name}**. ${b.competition.framing}

- **Your lane:** ${comp.lane}. ${lane.mission}
- **You are up against:** ${rivals.join(' and ')}. Each of you owns a different lane, and you are all scored the same way.
- **Foundations:** ${b.competition.foundations.name}: ${b.competition.foundations.role}
${benched.map(x => `- **Not in the race:** ${x}`).join('\n')}

## The business
${b.summary}

**Goal:** ${b.goal}

${b.divisions.map(d => divisionBlock(d, comp.lane)).join('\n\n')}

## Your weekly deliverables (per brand)
${bullets(lane.weeklyDeliverablesPerBrand)}

Item types you may submit: ${lane.itemTypes.join(', ')}.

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

## Check yourself before you submit
- Every item has needsOwnerApproval: true, and nothing is posted, sent, scheduled or bought.
- Every price is on the brand's approved list and says "Coming soon" (MEGOSHOWDJ: no prices at all yet).
- Every link uses the tracked link format, and any link to a sister brand says it is a separate business.
- No numbers you cannot prove, no "live now", no fake reviews, no guarantees, no medical claims.
- Nothing about drugs, smoking, vaping, nicotine, gambling or pirated media. MEGOSHOWDJ never DJs.
${comp.lane === 'art' ? '- Every image has alt text and the exact prompt you used. No other brands\' logos, no real people.\n' : ''}${comp.lane === 'research' ? '- Every claim points to a source URL with the date you checked it. No personal contact details.\n' : ''}${comp.lane === 'social' ? '- Every video script has captions: true and a hook in the first 2 seconds.\n' : ''}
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
| ${b.competition.foundations.name} | foundations | ${b.competition.foundations.role} |

Paste \`prompts/<competitor>.md\` into that model. Run every reply through \`node agents/check-submission.mjs <file.json>\` before the owner reviews it.

## Scoring
${bullets(b.competition.scoring)}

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
