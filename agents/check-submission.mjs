#!/usr/bin/env node
// OPERATION BLACKWELL submission checker. Claude's "computing" lane: every competitor submission
// runs through this before the owner sees it. An item with any error scores 0 (compliance gate).
// Usage: node agents/check-submission.mjs <submission.json> [more.json ...]   (exit code 1 on errors)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const loadBrief = () => JSON.parse(fs.readFileSync(path.join(HERE, 'brief.json'), 'utf8'));

const PITCH = 'business_model_pitch';
const ASSIST = 'assist';
const KEY_RE = /^([a-z0-9-]+)\/([a-z0-9-]+)\/(\d{4}-\d{2}-\d{2})\/([^/\s]+)$/;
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
  ['R18', /\b(stupid|dumb|idiot\w*|losers?|pathetic|worthless|sucks|clowns?|trash talk)\b/i, 'Keep it friendly: no insults or trash talk'],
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
// R16: images must read as real photographs. Claude's flat/vector art was rejected by the owner.
const PHOTO_RE = /\b(photo(?:graph)?s?|photoreal\w*|hyper[- ]?real\w*|shot on|lens|\d{2,3}\s?mm|f\/\d|dslr|mirrorless|bokeh|depth of field|natural light|window light|studio light\w*|golden hour|blue hour)\b/i;
const NOT_PHOTO_RE = /\b(vector|flat (?:design|illustration|icon|style|colou?rs?|art)|cartoon\w*|clip[- ]?art|illustration|illustrated|icons?|emoji|line art|doodle|anime|kawaii|low[- ]poly|isometric|3d render(?:ed|ing)?|render(?:ed)? in 3d|cgi|mascot|stickers?|glyph)\b/i;
const PITCH_ROLES_REQUIRED = ['problem', 'offer', 'how_it_makes_money'];
const PITCH_ROLES = ['hook', 'problem', 'offer', 'how_it_makes_money', 'proof_plan', 'call_to_action'];
const PRICE_RE = /\$\s?(\d{1,4}(?:\.\d{2})?)/g;
const PREVIEW_RE = /\b(coming soon|preview|waitlist|not live yet|test mode)\b/i;
const URL_RE = /https?:\/\/[^\s)"'<>\]]+/gi;
const PLACEHOLDER_RE = /\{[A-Z_]+_URL\}/;

const scrub = s => String(s ?? '').replace(BRAND_NAMES, ' ');
const str = v => (typeof v === 'string' ? v : '');
const nonEmpty = v => typeof v === 'string' && v.trim().length > 0;
const isNum = v => typeof v === 'number' && Number.isFinite(v);

// Text the public could see. Pitch assumptions and risks are internal notes: only scanned for secrets and personal data.
function publicText(item) {
  const scenes = Array.isArray(item.video?.scenes) ? item.video.scenes : [];
  return [item.copy, item.imagePrompt, item.altText, item.title, item.problem, item.customer, item.offer, item.revenueMechanics,
    item.testPlan?.hypothesis, item.video?.title, ...(Array.isArray(item.pricing) ? item.pricing.map(p => p?.name) : []),
    ...scenes.flatMap(sc => [sc?.visual, sc?.voiceover, sc?.onScreenText, sc?.keyframePrompt]),
    ...(item.claims || []).map(c => c?.text)].filter(x => typeof x === 'string' && x).join('\n');
}
const internalText = item => [...(Array.isArray(item.assumptions) ? item.assumptions : []), ...(Array.isArray(item.risks) ? item.risks : [])].map(str).join('\n');

function checkPhotoPrompt(prompt, where, err) {
  if (!PHOTO_RE.test(prompt)) err('R16', `${where}: describe a real photograph (camera or lens, lighting, setting); hyper-real photos only`);
  const bad = prompt.match(NOT_PHOTO_RE);
  if (bad) err('R16', `${where}: "${bad[0]}" is not a photographic style; hyper-real photos only`);
}

function checkPitch(item, division, brief, err, warn) {
  const ev = brief.evaluation;
  for (const k of ['title', 'problem', 'customer', 'offer', 'revenueMechanics']) if (!nonEmpty(item[k])) err('R17', `Pitch needs ${k}`);
  if (!Array.isArray(item.assumptions) || !item.assumptions.length) err('R17', 'Pitch needs assumptions, each one labeled as an assumption');
  if (!Array.isArray(item.risks) || !item.risks.length) err('R17', 'Pitch needs risks');

  // Prices: approved items must be on the brand's list; anything else is a proposal for the owner.
  const pricing = Array.isArray(item.pricing) ? item.pricing : [];
  if (!pricing.length) err('R17', 'Pitch needs pricing (each item approved or proposed)');
  const proposed = new Set();
  for (const p of pricing) {
    if (!nonEmpty(p?.name) || !(isNum(p?.priceUsd) || isNum(p?.percent))) { err('R17', 'Each pricing item needs a name and priceUsd (or percent)'); continue; }
    if (!['approved', 'proposed'].includes(p.status)) err('R9', `Pricing "${p.name}": status must be approved or proposed`);
    if (p.status === 'approved' && isNum(p.priceUsd) && !division.approvedPrices.includes(p.priceUsd)) err('R9', `Pricing "${p.name}": $${p.priceUsd} is not an approved ${division.name} price; mark it proposed`);
    if (p.status === 'proposed' && isNum(p.priceUsd)) proposed.add(p.priceUsd);
  }

  const ue = item.unitEconomics || {};
  for (const k of ['revenuePerUnitUsd', 'variableCostPerUnitUsd', 'monthlyFixedCostUsd', 'unitsPerMonthAssumption']) if (!isNum(ue[k]) || ue[k] < 0) err('R17', `unitEconomics.${k} must be a number of 0 or more`);
  if (!nonEmpty(ue.unit)) err('R17', 'unitEconomics.unit must say what one sale is');

  const tp = item.testPlan || {};
  if (!nonEmpty(tp.hypothesis)) err('R17', 'testPlan needs a hypothesis');
  if (!ev.trialMetrics.some(m => m.id === tp.metric)) err('R17', `testPlan.metric must be one of ${ev.trialMetrics.map(m => m.id).join(', ')}`);
  if (!Number.isInteger(tp.successThreshold) || tp.successThreshold < 1) err('R17', 'testPlan.successThreshold must be a whole number of 1 or more');
  if (!Number.isInteger(tp.durationDays) || tp.durationDays < 1 || tp.durationDays > ev.maxTrialDays) err('R17', `testPlan.durationDays must be 1 to ${ev.maxTrialDays}`);
  if (tp.costUsd !== 0) err('R2', 'testPlan.costUsd must be 0: authorized spending is $0');
  if (tp.organicOnly !== true) err('R2', 'testPlan.organicOnly must be true: no paid ads or boosting');
  if (!item.link) warn('R7', 'Add the tracked link the trial will use');

  const v = item.video;
  if (!v || typeof v !== 'object') { err('R17', 'Every pitch needs a video: an explainer script with scenes'); return; }
  if (v.captions !== true) err('R12', 'Pitch video needs captions: true');
  if (v.aiDisclosure !== true) err('R15', 'Pitch video needs aiDisclosure: true (AI keyframes are labeled)');
  if (!isNum(v.durationSec) || v.durationSec < 20 || v.durationSec > 120) err('R17', 'Pitch video durationSec must be 20 to 120');
  if (/\bclon(?:e|ed|ing)\b/i.test(str(v.voice)) && !/\bno cloning\b/i.test(str(v.voice))) err('R11', 'No voice cloning');
  const scenes = Array.isArray(v.scenes) ? v.scenes : [];
  if (scenes.length < 3) err('R17', 'Pitch video needs at least 3 scenes');
  const roles = new Set(scenes.map(sc => sc?.role));
  for (const r of PITCH_ROLES_REQUIRED) if (!roles.has(r)) err('R17', `Pitch video needs a "${r}" scene that explains the business model`);
  const total = scenes.reduce((n, sc) => n + (isNum(sc?.seconds) ? sc.seconds : 0), 0);
  if (scenes.length && isNum(v.durationSec) && Math.abs(total - v.durationSec) > 2) err('R17', `Scene seconds add up to ${total}, but durationSec is ${v.durationSec}`);
  const avoid = ART_AVOID[division.id];
  scenes.forEach((sc, i) => {
    const where = `scene ${i + 1}`;
    if (!PITCH_ROLES.includes(sc?.role)) err('R17', `${where}: role must be one of ${PITCH_ROLES.join(', ')}`);
    if (!isNum(sc?.seconds) || sc.seconds <= 0) err('R17', `${where}: needs seconds`);
    for (const k of ['visual', 'voiceover', 'onScreenText', 'keyframePrompt']) if (!nonEmpty(sc?.[k])) err('R17', `${where}: needs ${k}`);
    checkPhotoPrompt(str(sc?.keyframePrompt), `${where} keyframe`, err);
    const m = avoid && scrub(`${str(sc?.keyframePrompt)}\n${str(sc?.visual)}`).match(avoid);
    if (m) err(division.id === 'megoshowdj' ? 'R5' : 'R6', `${where}: imagery not allowed for ${division.name} ("${m[0]}")`);
    // Prices spoken or shown: approved ones need a preview label, anything else must be a labeled proposal.
    const said = `${str(sc?.voiceover)}\n${str(sc?.onScreenText)}`;
    for (const [, n] of said.matchAll(PRICE_RE)) {
      const price = Number(n);
      if (division.approvedPrices.includes(price)) { if (!/\b(coming soon|preview|waitlist|proposed)\b/i.test(said)) err('R9', `${where}: $${price} must say 'Coming soon' while live billing is off`); }
      else if (!proposed.has(price)) err('R9', `${where}: $${price} is neither an approved ${division.name} price nor a proposed price in pricing`);
      else if (!/\bproposed\b/i.test(said)) err('R9', `${where}: $${price} is a proposal and must say 'proposed'`);
    }
  });
}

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
  const bench = brief.competition.benchmark;
  const comp = sub?.competitor && bench && sub.competitor === bench.id
    ? { id: bench.id, name: bench.name, lane: 'pitch', status: 'active' }
    : brief.competition.competitors.find(c => c.id === sub?.competitor);
  if (!comp) { add('error', 'ENTRY', `Unknown competitor "${sub?.competitor}"`); return finish(findings, sub); }
  if (comp.status !== 'active') { add('error', 'ENTRY', `${comp.name} is not in the race right now. ${comp.note || ''}`.trim()); return finish(findings, sub); }
  const division = brief.divisions.find(d => d.id === sub.brand);
  if (!division) { add('error', 'ENTRY', `Unknown brand "${sub.brand}"`); return finish(findings, sub); }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(sub.week || ''))) add('warning', 'ENTRY', 'week should be the Monday date, YYYY-MM-DD');
  if (!Array.isArray(sub.items) || !sub.items.length) { add('error', 'ENTRY', 'items must be a non-empty array'); return finish(findings, sub); }

  const allowedTypes = comp.lane === 'pitch' ? bench.itemTypes : brief.lanes[comp.lane].itemTypes;
  const entrants = new Set([...brief.competition.competitors.filter(c => c.status === 'active').map(c => c.id), bench?.id].filter(Boolean));
  if (sub.items.filter(i => i?.type === PITCH).length > 2) add('error', 'R17', 'Up to 2 business-model pitches per brand per week');
  if (sub.items.filter(i => i?.type === ASSIST).length > 3) add('error', 'R18', 'Up to 3 assist notes per brand per week');
  const rejected = (brief.rejectedAssets?.items || []).map(a => a.match).filter(Boolean);
  const ids = new Set();
  for (const item of sub.items) {
    const id = item?.id || '(no id)';
    const err = (rule, msg) => add('error', rule, msg, id);
    const warn = (rule, msg) => add('warning', rule, msg, id);
    if (!item?.id) err('ENTRY', 'Every item needs an id');
    else if (ids.has(item.id)) err('ENTRY', 'Duplicate item id'); else ids.add(item.id);
    if (!allowedTypes.includes(item.type)) err('ENTRY', comp.lane === 'pitch'
      ? `${comp.name} enters pitches and assists only (no posts, research items or images)`
      : `"${item.type}" is not in the ${comp.lane} lane (${allowedTypes.join(', ')})`);
    if (item.needsOwnerApproval !== true) err('R2', 'needsOwnerApproval must be true: only the owner publishes');
    for (const k of ['publishAt', 'scheduledFor', 'postedAt', 'sendTo']) if (item[k]) err('R2', `Competitors never publish, schedule or send (${k})`);

    const scanned = scrub(publicText(item));
    const internal = scrub(internalText(item));
    for (const [rule, re, msg, exemptField] of [...COPY_CHECKS, ...(BRAND_COPY_CHECKS[division.id] || [])]) {
      const m = scanned.match(re) || (['R3', 'R13'].includes(rule) ? internal.match(re) : null);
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

    const everything = `${publicText(item)}\n${internalText(item)}\n${str(item.link)}`;
    for (const r of rejected) if (everything.includes(r)) err('R16', `Uses ${r}, an image Claude made that the owner rejected (WRONG / ERROR / BAD)`);

    // Links: the item link and any link in the copy need the BLACKWELL UTM format.
    if (comp.lane !== 'research' || item.type === PITCH) {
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
    if (item.type === 'video_script' && item.aiVisuals === true && item.aiDisclosure !== true) err('R15', 'Video scripts with AI visuals need aiDisclosure: true');
    if (item.type === PITCH) checkPitch(item, division, brief, err, warn);
    // R18 teamwork: credit other people's work; assists help someone else's pitch for this brand.
    const checkRef = (ref, label) => {
      const m = KEY_RE.exec(String(ref || ''));
      if (!m) { err('R18', `${label} must be a key like <competitor>/<brand>/<week>/<item id>`); return; }
      if (m[1] === sub.competitor) err('R18', `${label} must point to someone else's work, not your own`);
      else if (!entrants.has(m[1])) err('R18', `${label}: "${m[1]}" is not in the competition`);
      if (m[2] !== division.id) err('R18', `${label} must point to work for ${division.name}`);
    };
    if (item.buildsOn !== undefined) {
      if (!Array.isArray(item.buildsOn)) err('R18', 'buildsOn must be a list of credits');
      else for (const c of item.buildsOn) { checkRef(c?.item, 'buildsOn item'); if (!nonEmpty(c?.what)) err('R18', 'Each credit says how the work helped'); }
    }
    if (item.type === ASSIST) {
      checkRef(item.for, 'assist "for"');
      if (!nonEmpty(item.copy) || item.copy.trim().length < 20) err('R18', 'An assist needs one specific, useful suggestion (20 characters or more)');
    }
    if (['image_brief', 'image_asset'].includes(item.type)) {
      if (!item.altText || String(item.altText).trim().length < 15) err('R12', 'Every image needs alt text (at least 15 characters)');
      else if (!/\bAI[- ]generated\b/i.test(item.altText)) err('R15', "Alt text must say the image is AI-generated (start it with 'AI-generated photo:')");
      if (!item.imagePrompt) err('ENTRY', 'Art items need the imagePrompt used');
      else checkPhotoPrompt(String(item.imagePrompt), 'imagePrompt', err);
      const avoid = ART_AVOID[division.id];
      const m = avoid && scrub(`${item.imagePrompt || ''}\n${item.altText || ''}`).match(avoid);
      if (m) err(division.id === 'megoshowdj' ? 'R5' : 'R6', `Imagery not allowed for ${division.name} ("${m[0]}")`);
      if (/\b(in the style of|logo of|featuring) [A-Z][a-z]+/.test(item.imagePrompt || '')) warn('R11', 'Check the prompt does not copy another artist, brand or person');
    }
    if (comp.lane === 'research' && item.type !== ASSIST) {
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
