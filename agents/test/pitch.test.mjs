import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkSubmission, loadBrief } from '../check-submission.mjs';
import { examplePitch } from '../build-prompts.mjs';
import { collectPitches, modelTest, rubricScore, trialScore, evaluate, renderLeaderboard } from '../evaluate.mjs';

// All numbers below are test fixtures that exercise the code. None of them is a real result.
const brief = loadBrief();
const base = () => JSON.parse(examplePitch(brief, { id: 'grok', lane: 'social' }));
const withPitch = (edit = () => {}, o = {}) => { const s = { ...base(), ...o }; edit(s.items[0]); return s; };
const rules = s => checkSubmission(s, brief).errors.map(e => e.rule);
const key = (s, i = 0) => `${s.competitor}/${s.brand}/${s.week}/${s.items[i].id}`;

test('pitch: the example passes; the video base and the model parts are required', () => {
  assert.equal(checkSubmission(base(), brief).ok, true);
  assert.ok(rules(withPitch(p => { delete p.video; })).includes('R17'), 'no video');
  assert.ok(rules(withPitch(p => { p.video.captions = false; })).includes('R12'));
  assert.ok(rules(withPitch(p => { p.video.aiDisclosure = false; })).includes('R15'));
  assert.ok(rules(withPitch(p => { p.video.durationSec = 10; p.video.scenes.forEach(sc => { sc.seconds = 2; }); })).includes('R17'), 'too short');
  assert.ok(rules(withPitch(p => { p.video.durationSec = 90; })).includes('R17'), 'scene seconds must add up');
  assert.ok(rules(withPitch(p => { p.video.scenes = p.video.scenes.filter(sc => sc.role !== 'how_it_makes_money'); p.video.durationSec = 30; })).includes('R17'), 'must explain how it makes money');
  assert.ok(rules(withPitch(p => { p.video.scenes[0].keyframePrompt = 'Flat vector illustration of a broken printer'; })).includes('R16'));
  assert.ok(rules(withPitch(p => { p.video.voice = 'clone the founder voice from a podcast'; })).includes('R11'));
  for (const k of ['problem', 'customer', 'offer', 'revenueMechanics']) assert.ok(rules(withPitch(p => { delete p[k]; })).includes('R17'), k);
  assert.ok(rules(withPitch(p => { p.assumptions = []; })).includes('R17'));
  assert.ok(rules(withPitch(p => { p.unitEconomics.revenuePerUnitUsd = 'lots'; })).includes('R17'));
});

test('pitch: free, short, organic tests only', () => {
  assert.ok(rules(withPitch(p => { p.testPlan.costUsd = 50; })).includes('R2'));
  assert.ok(rules(withPitch(p => { p.testPlan.organicOnly = false; })).includes('R2'));
  assert.ok(rules(withPitch(p => { p.testPlan.durationDays = 30; })).includes('R17'));
  assert.ok(rules(withPitch(p => { p.testPlan.metric = 'vibes'; })).includes('R17'));
  assert.ok(rules(withPitch(p => { p.testPlan.successThreshold = 0; })).includes('R17'));
  const three = base(); three.items.push({ ...three.items[0], id: 'pitch-02' }, { ...three.items[0], id: 'pitch-03' });
  assert.ok(rules(three).includes('R17'), 'up to 2 pitches per brand per week');
});

test('pitch: prices are approved with a preview label, or proposed and labeled', () => {
  assert.ok(rules(withPitch(p => { p.pricing[0].priceUsd = 5.99; })).includes('R9'), 'approved status with an unapproved price');
  assert.ok(rules(withPitch(p => { p.video.scenes[3].voiceover = 'Maker Plus is $4.99 a week.'; p.video.scenes[3].onScreenText = 'Maker Plus $4.99/week'; })).includes('R9'), 'approved price without Coming soon');
  assert.ok(rules(withPitch(p => { p.video.scenes[3].voiceover = 'Maker Plus at $7.99 a week, coming soon.'; })).includes('R9'), 'price not in pricing');
  const proposal = withPitch(p => {
    p.pricing.push({ name: 'Maker Plus yearly', priceUsd: 149.99, interval: 'year', status: 'proposed' });
    p.video.scenes[3].voiceover = 'A yearly plan at a proposed $149.99 is on the table, plus Maker Plus coming soon at $4.99 a week or $16.99 a month.';
  });
  assert.equal(checkSubmission(proposal, brief).ok, true, JSON.stringify(checkSubmission(proposal, brief).errors));
  const unlabeled = withPitch(p => { p.pricing.push({ name: 'Yearly', priceUsd: 149.99, interval: 'year', status: 'proposed' }); p.video.scenes[3].onScreenText = 'Yearly $149.99'; });
  assert.ok(rules(unlabeled).includes('R9'), "a proposal must say 'proposed'");
});

test('pitch: MEGOSHOWDJ pitches may propose prices for the owner; the DJ rule applies to keyframes', () => {
  const mego = withPitch(p => {
    delete p.buildsOn;
    p.title = 'Promo Pass for local organizers';
    p.problem = 'Small organizers struggle to get their events seen.';
    p.customer = 'Independent event organizers.';
    p.offer = 'Free listings stay free. Promo Pass adds featured placement and a weekly city digest slot.';
    p.revenueMechanics = 'Weekly or monthly organizer subscription.';
    p.pricing = [{ name: 'Promo Pass monthly', priceUsd: 29, interval: 'month', status: 'proposed' }];
    p.unitEconomics.revenuePerUnitUsd = 29;
    p.link = null;
    p.video.scenes[3].voiceover = 'Promo Pass, at a proposed $29 a month, puts your event at the top of the city digest.';
    p.video.scenes[3].onScreenText = 'Promo Pass: proposed $29/month';
    p.video.scenes.forEach(sc => { sc.keyframePrompt = 'Hyper-real photo of paper admission tickets in a hand at a venue gate at dusk, shot on a 35mm lens'; sc.visual = 'Tickets at a venue gate'; });
  }, { brand: 'megoshowdj' });
  const r = checkSubmission(mego, brief);
  assert.equal(r.ok, true, JSON.stringify(r.errors));
  mego.items[0].video.scenes[0].keyframePrompt = 'Hyper-real photo of DJ turntables under club lights, 35mm lens';
  assert.ok(rules(mego).includes('R5'));
});

test('pitch: assumptions and risks are internal notes, but still never hold secrets or personal data', () => {
  assert.equal(checkSubmission(withPitch(p => { p.risks.push('Never call a part food-safe or child-safe.'); }), brief).ok, true);
  assert.ok(rules(withPitch(p => { p.assumptions.push('Assumption: email the list at someone@example.com'); })).includes('R13'));
  assert.ok(rules(withPitch(p => { p.offer = 'Guaranteed perfect prints'; })).includes('R10'), 'public parts are fully checked');
});

test('model test: integer-cent projections from the pitch\'s own assumptions', () => {
  const p = base().items[0];
  const m = modelTest(p, brief);
  assert.equal(m.ok, true);
  // $16.99 - round(1699 x 2.9%) 49c - 30c fee - 50c cost = $15.70
  assert.equal(m.numbers.netPerSale, '$15.70');
  assert.equal(m.numbers.monthlyProfitAtAssumedVolume, '$157.00');
  assert.match(m.label, /Not a result/);
  const losing = modelTest({ ...p, unitEconomics: { ...p.unitEconomics, revenuePerUnitUsd: 0.5 } }, brief);
  assert.equal(losing.ok, false); assert.match(losing.failures[0], /Loses/);
  const paid = modelTest({ ...p, testPlan: { ...p.testPlan, costUsd: 20 } }, brief);
  assert.equal(paid.ok, false);
  const fixed = modelTest({ ...p, unitEconomics: { ...p.unitEconomics, monthlyFixedCostUsd: 31.4 } }, brief);
  assert.equal(fixed.ok, true); assert.equal(fixed.numbers.breakEvenSalesPerMonth, 2); assert.ok(fixed.notes.some(n => /owner must approve/.test(n)));
});

test('rubric and trial entries: owner only, sourced, matching metric, no more than 14 days', () => {
  const p = base().items[0];
  const scores = { clarity: 5, revenue: 4, speed: 3, brandFit: 5, risk: 4, video: 3 };
  assert.equal(rubricScore({ judge: 'owner', date: '2026-12-10', scores }, brief).score, 82);
  assert.equal(rubricScore({ judge: 'grok', date: '2026-12-10', scores }, brief).ok, false);
  assert.equal(rubricScore({ judge: 'owner', date: '2026-12-10', scores: { ...scores, video: 9 } }, brief).ok, false);
  const t = { recordedBy: 'owner', start: '2026-12-07', end: '2026-12-20', metric: 'waitlist_signups', count: 12, impressions: 2400, source: 'Instagram insights + waitlist export, 2026-12-20' };
  const ok = trialScore(t, p, brief);
  assert.equal(ok.ok, true); assert.equal(ok.per1000, 40); assert.equal(ok.hitThreshold, false); assert.equal(ok.eligibleToWin, true);
  assert.equal(trialScore({ ...t, source: '' }, p, brief).ok, false, 'needs a source');
  assert.equal(trialScore({ ...t, recordedBy: 'perplexity' }, p, brief).ok, false);
  assert.equal(trialScore({ ...t, metric: 'utm_clicks' }, p, brief).ok, false, 'metric must match the plan');
  assert.equal(trialScore({ ...t, end: '2027-01-30' }, p, brief).ok, false, 'too long');
  assert.equal(trialScore({ ...t, count: 5000 }, p, brief).ok, false, 'count above impressions');
});

test('evaluate: no trials means no winner; the best verified trial wins; the rubric breaks ties', () => {
  const a = base(); const b = base(); b.competitor = 'nano-banana';
  const bad = withPitch(p => { p.id = 'pitch-bad'; p.offer = 'Guaranteed perfect prints'; }, { competitor: 'perplexity' });
  bad.items[0].sources = [{ url: 'https://example.com/x', title: 'x', accessed: '2026-12-01' }];
  const none = evaluate({ submissions: [a, b, bad], brief });
  assert.equal(none.winner, null);
  assert.match(renderLeaderboard(none, brief), /No winner yet/);
  assert.equal(none.rows.find(r => r.key === key(bad)).stage, 'eliminated: compliance gate');
  assert.ok(none.rows.filter(r => r.gate.ok).every(r => r.stage === 'awaiting owner rubric'));

  const trial = (s, count, impressions) => ({ pitch: key(s), recordedBy: 'owner', start: '2026-12-07', end: '2026-12-20', metric: 'waitlist_signups', count, impressions, source: 'Owner analytics export, 2026-12-20' });
  const judge = (s, clarity) => ({ pitch: key(s), judge: 'owner', date: '2026-12-08', scores: { clarity, revenue: 4, speed: 4, brandFit: 4, risk: 4, video: 4 } });
  const won = evaluate({ submissions: [a, b, bad], judges: [judge(a, 3), judge(b, 5)], trials: [trial(a, 20, 1000), trial(b, 10, 1000), trial(bad, 99, 1000)], brief });
  assert.equal(won.winner.key, key(a), 'higher trial score beats higher rubric');
  assert.ok(won.warnings.some(w => /failed the compliance gate/.test(w)), 'trial for an eliminated pitch is ignored');
  assert.equal(won.byCompetitor.grok.wins, 1);

  const tie = evaluate({ submissions: [a, b], judges: [judge(a, 3), judge(b, 5)], trials: [trial(a, 10, 1000), trial(b, 10, 1000)], brief });
  assert.equal(tie.winner.key, key(b), 'rubric breaks the tie');

  const small = evaluate({ submissions: [a], trials: [trial(a, 50, 100)], brief });
  assert.equal(small.winner, null, `under ${brief.evaluation.minImpressionsToWin} impressions cannot win`);
  assert.ok(collectPitches([a], brief)[0].gate.ok);
});

test('friendly race: Claude enters pitches under the same rules; credits and assists must help someone else', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const dir = path.join(path.dirname(new URL(import.meta.url).pathname), '..', 'submissions', brief.competition.round.week);
  const champs = fs.readdirSync(dir).filter(f => f.startsWith('claude-')).map(f => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')));
  assert.equal(champs.length, 3, 'one champion pitch per brand');
  for (const c of champs) {
    const r = checkSubmission(c, brief);
    assert.equal(r.ok, true, `${c.brand}: ${JSON.stringify(r.errors)}`);
    assert.equal(modelTest(c.items[0], brief).ok, true, c.brand);
  }
  const claudePost = { competitor: 'claude', brand: 'socleansocial', week: '2026-11-30', items: [{ id: 'x', type: 'image_asset', imagePrompt: 'Hyper-real photo, 50mm lens', altText: 'AI-generated photo: a workshop.', needsOwnerApproval: true }] };
  assert.match(checkSubmission(claudePost, brief).errors[0].message, /pitches and assists only/, 'Claude never makes images');

  assert.ok(rules(withPitch(p => { p.buildsOn = [{ item: key(base()), what: 'my own work' }]; })).includes('R18'), 'cannot credit yourself');
  assert.ok(rules(withPitch(p => { p.buildsOn = [{ item: 'perplexity/socleansocial/2026-11-30/r1' }]; })).includes('R18'), 'credit says how it helped');
  assert.ok(rules(withPitch(p => { p.buildsOn = [{ item: 'chatgpt/socleansocial/2026-11-30/r1', what: 'idea' }]; })).includes('R18'), 'ChatGPT is not in the race');
  assert.ok(rules(withPitch(p => { p.offer = 'Way better than that pathetic Claude idea.'; })).includes('R18'), 'no trash talk');

  const assist = o => ({ competitor: 'perplexity', brand: 'socleansocial', week: '2026-11-30', items: [{ id: 'as1', type: 'assist', for: 'claude/socleansocial/2026-11-30/claude-pitch-01', copy: 'Show the before-and-after file report in the offer scene; it proves the value.', needsOwnerApproval: true, ...o }] });
  assert.equal(checkSubmission(assist({}), brief).ok, true, 'Perplexity assists need no sources');
  assert.ok(rules(assist({ for: 'perplexity/socleansocial/2026-11-30/p1' })).includes('R18'), 'assist someone else');
  assert.ok(rules(assist({ for: 'claude/smokesesh/2026-11-30/claude-pitch-01' })).includes('R18'), 'same brand');
  assert.ok(rules(assist({ copy: 'nice' })).includes('R18'), 'specific tip');
  const many = assist({}); for (const n of [2, 3, 4]) many.items.push({ ...many.items[0], id: `as${n}` });
  assert.ok(rules(many).includes('R18'), 'up to 3 assists');
});

test('friendly race: beat-Claude table and team credits come only from verified trials', () => {
  const champ = { competitor: 'claude', brand: 'socleansocial', week: '2026-11-30', items: [{ ...base().items[0], id: 'claude-pitch-01' }] };
  delete champ.items[0].buildsOn;
  const grok = base();
  grok.items[0].buildsOn = [{ item: 'nano-banana/socleansocial/2026-11-30/logo-photo-01', what: 'Uses the workshop sign photo as the hook keyframe' }];
  const assistSub = { competitor: 'perplexity', brand: 'socleansocial', week: '2026-11-30', items: [{ id: 'as1', type: 'assist', for: key(grok), copy: 'Lead with the failed-print shot; it stops the scroll faster than the laptop.', needsOwnerApproval: true }] };
  const trial = (s, count) => ({ pitch: key(s), recordedBy: 'owner', start: '2026-12-07', end: '2026-12-20', metric: 'waitlist_signups', count, impressions: 1000, source: 'Owner analytics export, 2026-12-20' });

  const before = evaluate({ submissions: [champ, grok, assistSub], brief });
  assert.equal(before.team['nano-banana'].creditedBy, 1);
  assert.equal(before.team['nano-banana'].teamCredits, 0, 'no verified trial, no team credit');
  assert.equal(before.team.perplexity.assistsGiven, 1);
  assert.ok(before.beatClaude.every(b => b.status === 'no verified trial yet'));

  const after = evaluate({ submissions: [champ, grok, assistSub], trials: [trial(champ, 10), trial(grok, 15)], brief });
  assert.equal(after.beatClaude.find(b => b.competitor === 'grok').status, 'beat Claude');
  assert.equal(after.winner.competitor, 'grok');
  assert.equal(after.team['nano-banana'].teamCredits, 1);
  assert.equal(after.team['nano-banana'].creditOnWinner, true, 'team-up award');
  assert.match(renderLeaderboard(after, brief), /Team-up credit: nano-banana/);

  const held = evaluate({ submissions: [champ, grok], trials: [trial(champ, 20), trial(grok, 15)], brief });
  assert.equal(held.beatClaude.find(b => b.competitor === 'grok').status, 'behind Claude');
  assert.match(renderLeaderboard(held, brief), /Claude holds the title/);
});
