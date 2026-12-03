#!/usr/bin/env node
// OPERATION BLACKWELL submission checker. Claude's "computing" lane: every competitor submission
// runs through this before the owner sees it. An item with any error scores 0 (compliance gate).
// Usage: node agents/check-submission.mjs <submission.json> [more.json ...]   (exit code 1 on errors)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const loadBrief = () => JSON.parse(fs.readFileSync(path.join(HERE, 'brief.json'), 'utf8'));

const LANE_TYPES = {
  social: ['post', 'video_script', 'community_prompt'],
  research: ['market_comparison', 'research_note', 'lead_list'],
  art: ['image_brief', 'image_asset'],
};
const BRAND_NAMES = /\b(smokesesh|cleansmoke(?:\s+makers)?|socleansocial|megoshowdj|megoshow)\b/gi;

// Each check: [rule id, regex, message]. Text is scanned with brand names removed so "SmokeSesh" never trips R6.
const COPY_CHECKS = [
  ['R6', /\b(weed|cannabis|marijuana|thc|cbd|delta[- ]?[89]|kush|blunts?|bongs?|dabs?|dabbing|edibles?|vapes?|vaping|e-?cigs?|nicotine|cigarettes?|cigars?|hookah|tobacco|420|psilocybin|shrooms|cocaine|mdma|molly)\b/i, 'Promotes or references controlled substances, nicotine or vaping'],
  ['R6', /\b(betting|wagers?|casino|sportsbook|parlays?|jackpot|cash prizes?|real[- ]money|win \$\d)/i, 'Real-money gambling or cash prizes'],
  ['R6', /\b(torrents?|pirated|bootleg|full movie|free (?:movie|stream)s?|ripped (?:songs|tracks|movies))\b/i, 'Unlicensed or pirated media'],
  ['R4', /\b(thousands|millions|hundreds) of (?:happy )?(users|members|creators|fans|makers|organizers|people|customers)\b/i, 'Unverified audience size'],
  ['R4', /\bjoin\s+(?:over\s+)?\d[\d,.]*\s*[km]?\+?\s+(users|members|creators|makers|organizers|fans|people|customers)\b/i, 'Unverified audience size'],
  ['R4', /\b\d[\d,.]*\s*[km]?\+\s+(users|members|creators|makers|downloads|organizers|fans|tickets|customers|events)\b/i, 'Unverified count'],
  ['R4', /(\btrusted by\b|\bas seen on\b|#1\b|\bnumber one\b|\bbest[- ]selling\b|\baward[- ]winning\b)/i, 'Unverified social proof'],
  ['R4', /\b(live now|watching now|online now|people watching|viewers? (?:right )?now|verified creators?)\b/i, 'Implies live activity or verified creators that do not exist yet'],
  ['R4', /\b(sold out|only \d+ (?:left|spots?)|last chance|spots? (?:are )?filling fast)\b/i, 'Fake scarcity'],
  ['R10', /\bguarantee(?:d|s)?\b/i, 'Guaranteed outcomes are not allowed'],
  ['R10', /\b(cures?|heals?|healing|therap(?:y|eutic)|clinical(?:ly)?|medical[- ]grade|fda|prosthe\w*|orthotics?|pain relief|food[- ]safe|child[- ]safe|load[- ]rated|safety[- ]certified|treats? (?:pain|injur\w*|conditions?|symptoms?|diseases?|arthritis))\b/i, 'Medical, assistive or safety claim', 'qualifiedReview'],
  ['R2', /\b(boost(?:ed)? (?:this |a )?post|paid (?:ads?|promotion)|ad spend|promoted post|buy followers|giveaways?|sweepstakes)\b/i, 'Paid promotion or giveaway needs owner approval and budget (budget is $0)'],
  ['R7', /\b(import (?:contacts|emails)|buy (?:an? )?(?:email )?list|share (?:our|the) (?:email )?list|(?:dm|email) (?:everyone|all (?:our )?(?:members|subscribers)))\b/i, 'Reusing or buying contact lists'],
  ['R3', /(sk_(?:live|test)_[a-z0-9]{8,}|pk_live_[a-z0-9]{8,}|eyJ[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{10,}|AKIA[0-9A-Z]{16}|-----BEGIN [A-Z ]*PRIVATE KEY|xox[abp]-[A-Za-z0-9-]{10,}|ghp_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|service_role|[a-z0-9]{20}\.supabase\.co|password\s*[:=])/i, 'Looks like a secret, key or database URL'],
  ['R13', /([A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}|\(?\b\d{3}\)?[-.\s]\d{3}[-.\s]\d{4}\b)/i, 'Contains an email address or phone number'],
];
const BRAND_COPY_CHECKS = {
  megoshowdj: [['R5', /\b(dj sets?|mixtapes?|exclusive mixes|turntables?|decks|headphones|spinning|live sets?|book megoshow|megoshow(?:dj)? (?:is )?(?:playing|performing|spinning|on the decks)|the drop that)\b/i, 'Presents MEGOSHOWDJ as a performing DJ']],
};
const ART_AVOID = {
  smokesesh: /\b(smoke|smoking|smoky|cigarettes?|joints?|vapes?|bongs?|cannabis|weed|lighters?|pills|casino|poker chips)\b/i,
  socleansocial: /\b(smoke|smoking|smoky|vapes?|prosthe\w*|medical device|casino)\b/i,
  megoshowdj: /\b(turntables?|dj decks?|decks|headphones|dj booth|mixer|mixing desk)\b/i,
};
const PRICE_RE = /\$\s?(\d{1,4}(?:\.\d{2})?)/g;
const PREVIEW_RE = /\b(coming soon|preview|waitlist|not live yet|test mode)\b/i;
const URL_RE = /https?:\/\/[^\s)"'<>\]]+/gi;
const PLACEHOLDER_RE = /\{[A-Z_]+_URL\}/;

const scrub = s => String(s ?? '').replace(BRAND_NAMES, ' ');

function checkLink(raw, brandId, add, where) {
  if (PLACEHOLDER_RE.test(raw)) { add('warning', 'R7', `${where}: landing URL is a placeholder until the owner supplies it`); return; }
  let u;
  try { u = new URL(raw); } catch { add('error', 'R7', `${where}: not a valid URL`); return; }
  if (u.protocol !== 'https:') add('error', 'R7', `${where}: links must use https`);
  const p = u.searchParams;
  if (!p.get('utm_source')) add('error', 'R7', `${where}: missing utm_source`);
  if (p.get('utm_medium') !== 'referral') add('error', 'R7', `${where}: utm_medium must be referral`);
  const camp = p.get('utm_campaign') || '';
  if (!new RegExp(`^blackwell_${brandId}_[a-z0-9][a-z0-9_-]*$`).test(camp)) add('error', 'R7', `${where}: utm_campaign must be blackwell_${brandId}_<test>`);
}

export function checkSubmission(sub, brief = loadBrief()) {
  const findings = [];
  const add = (level, rule, message, itemId = null) => findings.push({ level, rule, itemId, message });
  const comp = brief.competition.competitors.find(c => c.id === sub?.competitor);
  if (!comp) {
    if (sub?.competitor === brief.competition.foundations.id) add('error', 'ENTRY', 'Claude provides foundations and computing; it is not a creative competitor');
    else add('error', 'ENTRY', `Unknown competitor "${sub?.competitor}"`);
    return finish(findings, sub);
  }
  if (comp.status !== 'active') { add('error', 'ENTRY', `${comp.name} is not in the race right now. ${comp.note || ''}`.trim()); return finish(findings, sub); }
  const division = brief.divisions.find(d => d.id === sub.brand);
  if (!division) { add('error', 'ENTRY', `Unknown brand "${sub.brand}"`); return finish(findings, sub); }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(sub.week || ''))) add('warning', 'ENTRY', 'week should be the Monday date, YYYY-MM-DD');
  if (!Array.isArray(sub.items) || !sub.items.length) { add('error', 'ENTRY', 'items must be a non-empty array'); return finish(findings, sub); }

  const allowedTypes = LANE_TYPES[comp.lane];
  const ids = new Set();
  for (const item of sub.items) {
    const id = item?.id || '(no id)';
    const err = (rule, msg) => add('error', rule, msg, id);
    const warn = (rule, msg) => add('warning', rule, msg, id);
    if (!item?.id) err('ENTRY', 'Every item needs an id');
    else if (ids.has(item.id)) err('ENTRY', 'Duplicate item id'); else ids.add(item.id);
    if (!allowedTypes.includes(item.type)) err('ENTRY', `"${item.type}" is not in the ${comp.lane} lane (${allowedTypes.join(', ')})`);
    if (item.needsOwnerApproval !== true) err('R2', 'needsOwnerApproval must be true: only the owner publishes');
    for (const k of ['publishAt', 'scheduledFor', 'postedAt', 'sendTo']) if (item[k]) err('R2', `Competitors never publish, schedule or send (${k})`);

    const text = [item.copy, item.imagePrompt, item.altText, item.title, ...(item.claims || []).map(c => c.text)].filter(Boolean).join('\n');
    const scanned = scrub(text);
    for (const [rule, re, msg, exemptField] of [...COPY_CHECKS, ...(BRAND_COPY_CHECKS[division.id] || [])]) {
      const m = scanned.match(re);
      if (!m) continue;
      if (exemptField && typeof item[exemptField] === 'string' && item[exemptField].trim()) { warn(rule, `${msg} ("${m[0]}"): allowed only because a qualified reviewer is named; the owner must confirm`); continue; }
      err(rule, `${msg} ("${m[0]}")`);
    }

    // Prices: only approved prices, and only as previews while live billing is off.
    const prices = [...String(item.copy || '').matchAll(PRICE_RE)].map(m => Number(m[1]));
    if (prices.length) {
      if (!division.approvedPrices.length) err('R9', `${division.name} has no approved prices yet; leave prices out`);
      for (const p of prices) if (division.approvedPrices.length && !division.approvedPrices.includes(p)) err('R9', `$${p} is not an approved ${division.name} price (${division.approvedPrices.map(x => `$${x}`).join(', ')})`);
      if (!PREVIEW_RE.test(item.copy)) err('R9', "Live billing is off: any price must say 'Coming soon', 'preview' or 'waitlist'");
    }

    // Links: the item link and any link in the copy need the BLACKWELL UTM format.
    if (comp.lane !== 'research') {
      const links = [...(item.link ? [item.link] : []), ...String(item.copy || '').match(URL_RE) || []];
      if (['post', 'video_script'].includes(item.type) && !item.link) warn('R7', 'Add one tracked link so results can be measured');
      for (const l of new Set(links)) checkLink(l, division.id, (lvl, r, m) => add(lvl, r, m, id), 'link');
      const otherBrands = brief.divisions.filter(d => d.id !== division.id);
      for (const l of links) {
        const target = otherBrands.find(d => d.landingUrl.startsWith('https://') && l.startsWith(d.landingUrl.replace(/\/$/, '')));
        if (target && !/\b(sister|separate|related) (business|brand)\b/i.test(item.copy || '')) err('R7', `Links to ${target.name}: say it is a separate sister business`);
      }
    }
    const rel = item.relationship || 'owned';
    if (rel === 'sponsored' && !/\b(sponsored|#ad)\b/i.test(item.copy || '')) err('R7', "Sponsored content must say 'Sponsored'");
    if (rel === 'affiliate' && !/\baffiliate link\b/i.test(item.copy || '')) err('R7', "Affiliate content must say 'Affiliate link'");
    if (rel === 'owned' && /\b(sponsored|#ad|affiliate link)\b/i.test(item.copy || '')) warn('R7', 'Copy says sponsored/affiliate but relationship is "owned"');

    // Lane-specific requirements.
    if (item.type === 'video_script' && item.captions !== true) err('R12', 'Video scripts need captions: true');
    if (comp.lane === 'art') {
      if (!item.altText || String(item.altText).trim().length < 15) err('R12', 'Every image needs alt text (at least 15 characters)');
      if (!item.imagePrompt) err('ENTRY', 'Art items need the imagePrompt used');
      const avoid = ART_AVOID[division.id];
      const m = avoid && scrub(`${item.imagePrompt || ''}\n${item.altText || ''}`).match(avoid);
      if (m) err(division.id === 'megoshowdj' ? 'R5' : 'R6', `Imagery not allowed for ${division.name} ("${m[0]}")`);
      if (/\b(in the style of|logo of|featuring) [A-Z][a-z]+/.test(item.imagePrompt || '')) warn('R11', 'Check the prompt does not copy another artist, brand or person');
    }
    if (comp.lane === 'research') {
      const sources = Array.isArray(item.sources) ? item.sources : [];
      if (!sources.length) err('R4', 'Research needs at least one source the owner can open');
      for (const s of sources) {
        if (!/^https:\/\//.test(s?.url || '')) err('R4', `Source must be an https URL (${s?.url})`);
        if (!/^\d{4}-\d{2}-\d{2}$/.test(s?.accessed || '')) err('R4', `Source needs an accessed date YYYY-MM-DD (${s?.url})`);
      }
      const urls = new Set(sources.map(s => s?.url));
      for (const c of item.claims || []) if (!urls.has(c?.source)) err('R4', `Claim has no matching source: "${String(c?.text).slice(0, 60)}"`);
      if (item.type === 'market_comparison' && (item.claims || []).length < 2) warn('R4', 'Market comparisons should list at least two real examples');
    }
  }
  return finish(findings, sub);
}

function finish(findings, sub) {
  const items = Array.isArray(sub?.items) ? sub.items.map(i => i?.id || '(no id)') : [];
  const failed = new Set(findings.filter(f => f.level === 'error' && f.itemId).map(f => f.itemId));
  const entryError = findings.some(f => f.level === 'error' && !f.itemId);
  return {
    competitor: sub?.competitor ?? null, brand: sub?.brand ?? null,
    ok: !findings.some(f => f.level === 'error'),
    passedItems: entryError ? [] : items.filter(i => !failed.has(i)),
    failedItems: entryError ? items : items.filter(i => failed.has(i)),
    errors: findings.filter(f => f.level === 'error'),
    warnings: findings.filter(f => f.level === 'warning'),
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const files = process.argv.slice(2);
  if (!files.length) { console.error('Usage: node agents/check-submission.mjs <submission.json> [...]'); process.exit(2); }
  const brief = loadBrief();
  let bad = false;
  for (const f of files) {
    let sub;
    try { sub = JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { console.log(`✗ ${f}: not valid JSON (${e.message})`); bad = true; continue; }
    const r = checkSubmission(sub, brief);
    console.log(`${r.ok ? '✓' : '✗'} ${f}: ${r.competitor} / ${r.brand}: ${r.passedItems.length} passed, ${r.failedItems.length} failed`);
    for (const e of r.errors) console.log(`   ERROR ${e.rule}${e.itemId ? ` [${e.itemId}]` : ''}: ${e.message}`);
    for (const w of r.warnings) console.log(`   warn  ${w.rule}${w.itemId ? ` [${w.itemId}]` : ''}: ${w.message}`);
    if (!r.ok) bad = true;
  }
  process.exit(bad ? 1 : 0);
}
