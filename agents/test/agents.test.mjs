import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkSubmission, loadBrief } from '../check-submission.mjs';
import { buildAll } from '../build-prompts.mjs';

const brief = loadBrief();
const HERE = path.dirname(fileURLToPath(import.meta.url));
const link = (brand, base = 'https://socleansocial.com/') => `${base}?utm_source=instagram&utm_medium=referral&utm_campaign=blackwell_${brand}_launch&utm_content=x1`;
const post = (o = {}) => ({ id: 'p1', type: 'post', channel: 'instagram', copy: 'Check your STL before it meets the bed. Free geometry check today.', link: link('socleansocial'), relationship: 'owned', needsOwnerApproval: true, ...o });
const sub = (items, o = {}) => ({ competitor: 'grok', brand: 'socleansocial', week: '2026-11-30', items, ...o });
const rules = r => r.errors.map(e => e.rule);

test('brief: lanes, competitors and rules are complete; ChatGPT is out of the race', () => {
  const ids = brief.competition.competitors.map(c => c.id);
  assert.deepEqual(ids, ['grok', 'perplexity', 'nano-banana', 'chatgpt']);
  assert.equal(brief.competition.competitors.find(c => c.id === 'chatgpt').status, 'not_in_race');
  assert.deepEqual(brief.rules.map(r => r.id), Array.from({ length: 18 }, (_, i) => `R${i + 1}`));
  for (const lane of Object.values(brief.lanes)) assert.ok(lane.itemTypes.includes('business_model_pitch'), 'every lane can pitch');
  assert.match(brief.lanes.art.mission, /hyper-real photographs/);
  assert.ok(brief.rejectedAssets.items.every(a => a.status === 'WRONG / ERROR / BAD'));
  for (const d of brief.divisions) assert.doesNotMatch(d.kit.imageryUse.join(' '), /neon blue orbit|lime satellite|chat bubbles|play buttons|sparkles/, `${d.id} still uses Claude's rejected concepts`);
  assert.deepEqual(brief.divisions.map(d => d.id), ['megoshowdj', 'smokesesh', 'socleansocial']);
  assert.equal(brief.divisions.find(d => d.id === 'megoshowdj').approvedPrices.length, 0, 'MEGOSHOWDJ prices wait for the owner');
});

test('approved prices match the SoCleanSocial and SmokeSesh code catalogs when those repos are present', async () => {
  const repos = { socleansocial: '../../../SoCleanSocial/src/catalog.js', smokesesh: '../../../SmokeSesh/src/catalog.js' };
  for (const [id, rel] of Object.entries(repos)) {
    const file = path.join(HERE, rel);
    if (!fs.existsSync(file)) continue;
    const cat = (await import(file)).publicCatalog();
    const fromCode = new Set([...cat.tiers.flatMap(t => [t.prices.weekly, t.prices.monthly]), ...cat.products.map(p => p.priceCents)].filter(c => c > 0).map(c => c / 100));
    assert.deepEqual([...fromCode].sort(), [...brief.divisions.find(d => d.id === id).approvedPrices].sort(), id);
  }
});

test('prompts: one per active competitor, each carries framing, every rule, prices and the bench note', () => {
  const out = buildAll(brief);
  assert.deepEqual(Object.keys(out).sort(), ['COMPETITION_BRIEF.md', 'grok.md', 'nano-banana.md', 'perplexity.md']);
  for (const [name, text] of Object.entries(out)) {
    for (const r of brief.rules) assert.ok(text.includes(r.text), `${name} misses ${r.id}`);
    assert.match(text, /ChatGPT/);
    assert.match(text, /not in the race/i);
    assert.doesNotMatch(text, /sk_live_|service_role|BEGIN [A-Z ]*PRIVATE KEY/);
  }
  assert.match(out['grok.md'], /You are \*\*Grok\*\*\. You are competing in OPERATION BLACKWELL, a friendly competition\./);
  for (const name of ['grok.md', 'perplexity.md', 'nano-banana.md', 'COMPETITION_BRIEF.md']) {
    assert.match(out[name], /beat Claude, help each other/, `${name} explains the friendly race`);
    assert.match(out[name], /Fix-it review right after a failed check/, `${name} names Claude's champion pitch`);
  }
  assert.match(out['grok.md'], /Your lane:\*\* social\./);
  assert.match(out['grok.md'], /\$4\.99, \$16\.99/);
  assert.match(out['perplexity.md'], /Every claim points to a source URL/);
  assert.match(out['nano-banana.md'], /Imagery never to use: turntables/);
  assert.match(out['nano-banana.md'], /structure, foundations and computing/);
  for (const name of ['grok.md', 'perplexity.md', 'nano-banana.md', 'COMPETITION_BRIEF.md']) {
    assert.match(out[name], /WRONG \/ ERROR \/ BAD/, `${name} lists the rejected images`);
    assert.match(out[name], /Verified trial/, `${name} explains the trial stage`);
  }
  for (const name of ['grok.md', 'perplexity.md', 'nano-banana.md']) {
    assert.match(out[name], /every idea needs a video base/);
    assert.match(out[name], /hyper-real photos only/);
  }
});

test('generated prompt files on disk are up to date with brief.json', () => {
  for (const [name, text] of Object.entries(buildAll(brief))) {
    const file = path.join(HERE, '..', 'prompts', name);
    assert.ok(fs.existsSync(file), `${name} missing: run npm run prompts`);
    assert.equal(fs.readFileSync(file, 'utf8'), text, `${name} is stale: run npm run prompts`);
  }
});

test('every example inside every prompt passes the checker, and each prompt has a pitch example', () => {
  for (const [name, text] of Object.entries(buildAll(brief))) {
    const blocks = [...text.matchAll(/```json\n([\s\S]+?)\n```/g)].map(m => JSON.parse(m[1]));
    if (name !== 'COMPETITION_BRIEF.md') assert.ok(blocks.some(b => b.items[0].type === 'business_model_pitch'), `${name} has no pitch example`);
    for (const b of blocks) {
      const r = checkSubmission(b, brief);
      assert.equal(r.ok, true, `${name}: ${JSON.stringify(r.errors)}`);
    }
  }
});

test('checker: a clean post passes; entry rules reject ChatGPT, Claude, unknown brands and wrong lanes', () => {
  assert.equal(checkSubmission(sub([post()]), brief).ok, true);
  const gpt = checkSubmission(sub([post()], { competitor: 'chatgpt' }), brief);
  assert.equal(gpt.ok, false); assert.match(gpt.errors[0].message, /not in the race/);
  assert.match(checkSubmission(sub([post()], { competitor: 'claude' }), brief).errors[0].message, /pitches and assists only/, 'Claude never posts or makes images');
  assert.equal(checkSubmission(sub([post()], { brand: 'blackwell-casino' }), brief).ok, false);
  assert.ok(rules(checkSubmission(sub([post({ type: 'image_asset' })]), brief)).includes('ENTRY'));
  assert.ok(rules(checkSubmission(sub([post({ needsOwnerApproval: false })]), brief)).includes('R2'));
  assert.ok(rules(checkSubmission(sub([post({ publishAt: '2026-12-05T10:00:00Z' })]), brief)).includes('R2'));
  assert.ok(rules(checkSubmission(sub([post(), post()]), brief)).includes('ENTRY'), 'duplicate ids');
});

test('checker: honesty, prohibited promotion, DJ rule and unsafe claims are caught', () => {
  const bad = copy => rules(checkSubmission(sub([post({ copy })]), brief));
  assert.ok(bad('Join 10,000+ members who print smarter').includes('R4'));
  assert.ok(bad('Trusted by makers everywhere').includes('R4'));
  assert.ok(bad('Rooms are live now with 300 people watching').includes('R4'));
  assert.ok(bad('Only 3 spots left!').includes('R4'));
  assert.ok(bad('This grip gives pain relief for arthritis').includes('R10'));
  assert.ok(bad('Guaranteed perfect prints').includes('R10'));
  assert.ok(bad('Pairs great with your vape').includes('R6'));
  assert.ok(bad('Win cash prizes in Chill$ociety').includes('R6'));
  assert.ok(bad('Boost this post for $20').includes('R2'));
  assert.ok(bad('Email me at someone@example.com').includes('R13'));
  assert.ok(bad('key: sk_live_abcdefghijklmnop').includes('R3'));
  const dj = checkSubmission(sub([post({ copy: 'Catch the MEGOSHOWDJ live set on the turntables', link: link('megoshowdj', 'https://example.org/') })], { brand: 'megoshowdj' }), brief);
  assert.ok(rules(dj).includes('R5'));
  assert.equal(checkSubmission(sub([post({ copy: 'SmokeSesh rooms are where the crew hangs out. Free rooms stay free.', link: link('smokesesh', 'https://example.org/') })], { brand: 'smokesesh' }), brief).ok, true, 'the brand name itself is fine');
  const reviewed = checkSubmission(sub([post({ copy: 'Adaptive pen grip with pain relief claims reviewed', qualifiedReview: 'Licensed OT, reviewed 2026-12-01' })]), brief);
  assert.equal(reviewed.ok, true); assert.ok(reviewed.warnings.some(w => w.rule === 'R10'));
});

test('checker: prices must be approved and shown as previews; MEGOSHOWDJ has none yet', () => {
  assert.equal(checkSubmission(sub([post({ copy: 'Maker Plus is coming soon: $4.99/week or $16.99/month.' })]), brief).ok, true);
  assert.ok(rules(checkSubmission(sub([post({ copy: 'Maker Plus: $4.99/week.' })]), brief)).includes('R9'), 'no preview label');
  assert.ok(rules(checkSubmission(sub([post({ copy: 'Coming soon: Maker Plus $3.99/week.' })]), brief)).includes('R9'), 'wrong price');
  assert.ok(rules(checkSubmission(sub([post({ copy: 'Promo Pass coming soon for $29.99/month', link: link('megoshowdj', 'https://example.org/') })], { brand: 'megoshowdj' }), brief)).includes('R9'));
});

test('checker: links need the BLACKWELL UTM format; sister-brand links must say so; disclosures enforced', () => {
  assert.ok(rules(checkSubmission(sub([post({ link: 'https://socleansocial.com/' })]), brief)).includes('R7'));
  assert.ok(rules(checkSubmission(sub([post({ link: 'http://socleansocial.com/?utm_source=x&utm_medium=referral&utm_campaign=blackwell_socleansocial_t' })]), brief)).includes('R7'));
  assert.ok(rules(checkSubmission(sub([post({ link: link('smokesesh') })]), brief)).includes('R7'), 'campaign must name the posting brand');
  const ph = checkSubmission(sub([post({ link: '{SMOKESESH_URL}' })], { brand: 'smokesesh' }), brief);
  assert.equal(ph.ok, true); assert.ok(ph.warnings.some(w => /placeholder/.test(w.message)));
  const cross = sub([post({ copy: 'Need a print check? Try SoCleanSocial.', link: link('smokesesh') })], { brand: 'smokesesh' });
  assert.ok(checkSubmission(cross, brief).errors.some(e => /separate sister business/.test(e.message)));
  cross.items[0].copy = 'Need a print check? Try SoCleanSocial, our separate sister business.';
  assert.equal(checkSubmission(cross, brief).ok, true);
  assert.ok(rules(checkSubmission(sub([post({ relationship: 'sponsored' })]), brief)).includes('R7'));
  assert.equal(checkSubmission(sub([post({ relationship: 'affiliate', copy: 'Our favorite calipers (Affiliate link).' })]), brief).ok, true);
});

test('checker: video captions, hyper-real photos, AI labels, rejected images, imagery bans, research sources', () => {
  assert.ok(rules(checkSubmission(sub([post({ id: 'v1', type: 'video_script' })]), brief)).includes('R12'));
  assert.ok(rules(checkSubmission(sub([post({ id: 'v2', type: 'video_script', captions: true, aiVisuals: true })]), brief)).includes('R15'));
  const art = (o, brand = 'smokesesh') => checkSubmission({ competitor: 'nano-banana', brand, week: '2026-11-30', items: [{ id: 'a1', type: 'image_asset', imagePrompt: 'Hyper-real photo of a brushed-gold SmokeSesh sign on a black marble wall in a lounge, shot on a 35mm lens, warm practical lighting', altText: 'AI-generated photo: a brushed-gold SmokeSesh sign on a black marble lounge wall.', needsOwnerApproval: true, ...o }] }, brief);
  assert.equal(art({}).ok, true);
  assert.ok(rules(art({ altText: '' })).includes('R12'));
  assert.ok(rules(art({ altText: 'A brushed-gold SmokeSesh sign on a lounge wall.' })).includes('R15'), 'alt text must say AI-generated');
  assert.ok(rules(art({ imagePrompt: 'Gold chat bubble with a play symbol on black' })).includes('R16'), 'not described as a photo');
  assert.ok(rules(art({ imagePrompt: 'Flat vector logo, gold chat bubble icon, photo-style lighting' })).includes('R16'), 'vector or icon style is banned');
  assert.ok(rules(art({ imagePrompt: 'Cartoon mascot holding a phone, 50mm lens' })).includes('R16'));
  assert.ok(rules(art({ imagePrompt: 'Hyper-real photo remake of Canva draft DAHcqNUaD-c, 50mm lens' })).includes('R16'), 'rejected Claude image');
  assert.ok(rules(art({ imagePrompt: 'Hyper-real photo of a gold lounge with soft smoke rising, 35mm lens' })).includes('R6'));
  assert.ok(rules(art({ imagePrompt: 'Hyper-real photo of a ticket stub next to DJ turntables, 35mm lens' }, 'megoshowdj')).includes('R5'));
  const research = o => checkSubmission({ competitor: 'perplexity', brand: 'megoshowdj', week: '2026-11-30', items: [{ id: 'r1', type: 'research_note', copy: 'Event data sources', sources: [{ url: 'https://example.org/api-terms', title: 'API terms', accessed: '2026-12-02' }], claims: [{ text: 'The API allows commercial use with attribution.', source: 'https://example.org/api-terms' }], needsOwnerApproval: true, ...o }] }, brief);
  assert.equal(research({}).ok, true);
  assert.ok(rules(research({ sources: [] })).includes('R4'));
  assert.ok(rules(research({ claims: [{ text: 'Unsourced claim', source: 'https://nowhere.example' }] })).includes('R4'));
  assert.ok(rules(research({ sources: [{ url: 'http://x.example', title: 't' }] })).includes('R4'));
});
