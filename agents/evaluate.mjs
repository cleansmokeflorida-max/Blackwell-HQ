#!/usr/bin/env node
// OPERATION BLACKWELL pitch evaluation. Every business idea (business_model_pitch) goes through four stages:
//   1. Compliance gate   the rules checker; any error eliminates the pitch
//   2. Model test        unit economics computed from the pitch's OWN assumptions (projections, never results)
//   3. Owner rubric      the owner's 1-5 scores from agents/evaluations/judges.json (nobody else scores)
//   4. Verified trial    real numbers the owner recorded, with a source, in agents/evaluations/trials.json
// The best verified trial wins; the rubric breaks ties. No verified trial, no winner. This file never invents numbers.
// Friendly competition: every competitor tries to beat Claude's pitches (the house champion), and earns team credit
// when a pitch that credits their work (buildsOn) reaches a verified trial.
// Usage: node agents/evaluate.mjs [--submissions dir] [--judges file] [--trials file] [--out file]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkSubmission, loadBrief } from './check-submission.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PITCH = 'business_model_pitch';
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const cents = usd => Math.round(Number(usd) * 100);
const usd = c => (c < 0 ? '-' : '') + '$' + (Math.abs(c) / 100).toFixed(2);
const latest = arr => [...arr].sort((a, b) => String(a.date || a.end || '').localeCompare(String(b.date || b.end || ''))).at(-1);

export const pitchKey = (sub, item) => `${sub.competitor}/${sub.brand}/${sub.week}/${item.id}`;

/** Assist notes that passed the checker: who helped whom. */
export function collectAssists(submissions, brief = loadBrief()) {
  const out = [];
  for (const sub of submissions) {
    if (!Array.isArray(sub?.items) || !sub.items.some(i => i?.type === 'assist')) continue;
    const r = checkSubmission(sub, brief);
    for (const item of sub.items.filter(i => i?.type === 'assist')) {
      if (r.errors.some(e => !e.itemId || e.itemId === item.id)) continue;
      out.push({ from: sub.competitor, for: item.for, to: String(item.for).split('/')[0], tip: item.copy });
    }
  }
  return out;
}

/** Stage 1: run every submission through the checker and pull out the pitches. */
export function collectPitches(submissions, brief = loadBrief()) {
  const out = [];
  for (const sub of submissions) {
    if (!Array.isArray(sub?.items)) continue;
    const r = checkSubmission(sub, brief);
    for (const item of sub.items.filter(i => i?.type === PITCH)) {
      const errors = r.errors.filter(e => !e.itemId || e.itemId === item.id);
      out.push({ key: pitchKey(sub, item), competitor: sub.competitor, brand: sub.brand, week: sub.week, item,
        gate: { ok: errors.length === 0, errors, warnings: r.warnings.filter(w => !w.itemId || w.itemId === item.id) } });
    }
  }
  return out;
}

/** Stage 2: projections from the pitch's own assumptions, in integer cents. */
export function modelTest(item, brief = loadBrief()) {
  const ev = brief.evaluation, ue = item.unitEconomics || {}, tp = item.testPlan || {};
  const feePct = Number(ue.paymentFeePct ?? ev.modelAssumptions.paymentFeePct);
  const feeFixed = cents(ue.paymentFeeFixedUsd ?? ev.modelAssumptions.paymentFeeFixedUsd);
  const price = cents(ue.revenuePerUnitUsd || 0), variable = cents(ue.variableCostPerUnitUsd || 0), fixed = cents(ue.monthlyFixedCostUsd || 0);
  const units = Math.max(0, Math.floor(Number(ue.unitsPerMonthAssumption) || 0));
  const fee = Math.round(price * feePct / 100) + feeFixed;
  const net = price - fee - variable;
  const failures = [], notes = [];
  if (price <= 0) failures.push('No revenue per sale');
  else if (net <= 0) failures.push(`Loses ${usd(-net)} on every sale after the assumed payment fee and costs`);
  if (tp.costUsd !== 0) failures.push('The test must cost $0 (authorized spending is $0)');
  if (!(tp.durationDays >= 1 && tp.durationDays <= ev.maxTrialDays)) failures.push(`The test must run 1 to ${ev.maxTrialDays} days`);
  if (fixed > 0) notes.push(`Needs ${usd(fixed)} a month in fixed costs: the owner must approve that budget first`);
  if (ue.paymentFeePct === undefined) notes.push(`Payment fee assumed at ${ev.modelAssumptions.paymentFeePct}% + ${usd(cents(ev.modelAssumptions.paymentFeeFixedUsd))} (${ev.modelAssumptions.note})`);
  return {
    ok: failures.length === 0, failures, notes,
    label: "Projection from the pitch's own assumptions. Not a result.",
    numbers: {
      netPerSale: usd(net),
      marginPct: price > 0 ? Math.round(net / price * 1000) / 10 : 0,
      monthlyProfitAtAssumedVolume: usd(net * units - fixed),
      assumedSalesPerMonth: units,
      breakEvenSalesPerMonth: net > 0 ? Math.ceil(fixed / net) : null,
    },
  };
}

/** Stage 3: owner rubric, 0-100. Only entries with judge "owner" count. */
export function rubricScore(entry, brief = loadBrief()) {
  const errors = [];
  if (entry?.judge !== 'owner') errors.push('Only the owner scores pitches (judge must be "owner")');
  if (!DATE.test(String(entry?.date || ''))) errors.push('Rubric entry needs a date YYYY-MM-DD');
  let total = 0;
  for (const c of brief.evaluation.rubric) {
    const v = entry?.scores?.[c.id];
    if (!Number.isInteger(v) || v < 1 || v > 5) errors.push(`${c.name}: score must be a whole number from 1 to 5`);
    else total += c.weight * v / 5;
  }
  return errors.length ? { ok: false, errors } : { ok: true, errors, score: Math.round(total * 10) / 10 };
}

const days = (a, b) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86400000) + 1;

/** Stage 4: a verified trial the owner recorded. Points per 1,000 impressions, weighted by metric. */
export function trialScore(entry, item, brief = loadBrief()) {
  const ev = brief.evaluation, errors = [];
  const metric = ev.trialMetrics.find(m => m.id === entry?.metric);
  if (entry?.recordedBy !== 'owner') errors.push('Trial numbers are recorded by the owner only (recordedBy must be "owner")');
  if (typeof entry?.source !== 'string' || entry.source.trim().length < 8) errors.push('Trial needs a source: where the number came from (analytics report, export, dashboard and date)');
  if (!metric) errors.push(`Unknown metric "${entry?.metric}"`);
  else if (entry.metric !== item?.testPlan?.metric) errors.push(`Trial metric ${entry.metric} does not match the pitch's test metric ${item?.testPlan?.metric}`);
  if (!Number.isInteger(entry?.count) || entry.count < 0) errors.push('count must be a whole number of 0 or more');
  if (!Number.isInteger(entry?.impressions) || entry.impressions < 1) errors.push('impressions must be a whole number of 1 or more (from the platform or site analytics)');
  if (Number.isInteger(entry?.count) && Number.isInteger(entry?.impressions) && entry.count > entry.impressions && entry.metric !== 'replies') errors.push('count is higher than impressions; check the numbers');
  if (!DATE.test(String(entry?.start || '')) || !DATE.test(String(entry?.end || ''))) errors.push('Trial needs start and end dates YYYY-MM-DD');
  else if (days(entry.start, entry.end) < 1 || days(entry.start, entry.end) > ev.maxTrialDays) errors.push(`Trial must run 1 to ${ev.maxTrialDays} days`);
  if (errors.length) return { ok: false, errors };
  const points = entry.count * metric.weight;
  return {
    ok: true, errors, metric: entry.metric, count: entry.count, impressions: entry.impressions, source: entry.source,
    per1000: Math.round(points / entry.impressions * 1000 * 100) / 100,
    hitThreshold: entry.count >= item.testPlan.successThreshold,
    eligibleToWin: entry.impressions >= ev.minImpressionsToWin,
  };
}

/** Runs all four stages and picks a winner only from verified trials. */
export function evaluate({ submissions = [], judges = [], trials = [], brief = loadBrief() } = {}) {
  const pitches = collectPitches(submissions, brief);
  const keys = new Set(pitches.map(p => p.key));
  const warnings = [];
  for (const j of judges) if (!keys.has(j?.pitch)) warnings.push(`Rubric entry for unknown pitch "${j?.pitch}"`);
  for (const t of trials) if (!keys.has(t?.pitch)) warnings.push(`Trial entry for unknown pitch "${t?.pitch}"`);

  const rows = pitches.map(p => {
    const credits = Array.isArray(p.item.buildsOn) ? p.item.buildsOn.map(c => String(c?.item || '').split('/')[0]).filter(c => c && c !== p.competitor) : [];
    const row = { key: p.key, competitor: p.competitor, brand: p.brand, week: p.week, title: p.item.title || p.item.id, credits: [...new Set(credits)], gate: p.gate, model: null, rubric: null, trial: null };
    if (!p.gate.ok) return { ...row, stage: 'eliminated: compliance gate' };
    row.model = modelTest(p.item, brief);
    if (!row.model.ok) return { ...row, stage: 'eliminated: model test' };
    const js = judges.filter(j => j?.pitch === p.key);
    if (js.length > 1) warnings.push(`${p.key}: ${js.length} rubric entries; using the latest`);
    row.rubric = js.length ? rubricScore(latest(js), brief) : null;
    const ts = trials.filter(t => t?.pitch === p.key);
    if (ts.length > 1) warnings.push(`${p.key}: ${ts.length} trial entries; using the latest`);
    row.trial = ts.length ? trialScore(latest(ts), p.item, brief) : null;
    if (row.trial?.ok) return { ...row, stage: row.trial.eligibleToWin ? 'trial complete' : `trial below ${brief.evaluation.minImpressionsToWin} impressions` };
    if (row.trial) return { ...row, stage: 'trial entry rejected' };
    return { ...row, stage: row.rubric?.ok ? 'awaiting trial' : 'awaiting owner rubric' };
  });
  for (const t of trials) {
    const row = rows.find(r => r.key === t?.pitch);
    if (row && !row.gate.ok) warnings.push(`${row.key}: trial ignored because the pitch failed the compliance gate`);
    else if (row && row.model && !row.model.ok) warnings.push(`${row.key}: trial ignored because the pitch failed the model test`);
  }

  const rub = r => (r.rubric?.ok ? r.rubric.score : -1);
  const rank = r => (r.stage === 'trial complete' ? 4 : r.trial?.ok ? 3 : r.rubric?.ok ? 2 : r.gate.ok && r.model?.ok ? 1 : 0);
  rows.sort((a, b) => rank(b) - rank(a) || (b.trial?.ok ? b.trial.per1000 : 0) - (a.trial?.ok ? a.trial.per1000 : 0) || rub(b) - rub(a) || a.key.localeCompare(b.key));
  const winner = rows.find(r => r.stage === 'trial complete') || null;

  const benchId = brief.competition.benchmark?.id;
  const entrants = [...brief.competition.competitors.filter(c => c.status === 'active').map(c => c.id), benchId].filter(Boolean);
  const byCompetitor = Object.fromEntries(entrants.map(id => [id, { pitches: 0, passedGate: 0, passedModel: 0, verifiedTrials: 0, wins: 0 }]));
  for (const r of rows) {
    const c = (byCompetitor[r.competitor] ||= { pitches: 0, passedGate: 0, passedModel: 0, verifiedTrials: 0, wins: 0 });
    c.pitches++; if (r.gate.ok) c.passedGate++; if (r.model?.ok) c.passedModel++; if (r.trial?.ok) c.verifiedTrials++; if (winner && r.key === winner.key) c.wins++;
  }

  // Teamwork: credits only count from someone else's pitch that passed the gate and the model test; team credits need a verified trial.
  const assists = collectAssists(submissions, brief);
  const team = Object.fromEntries(entrants.map(id => [id, { assistsGiven: 0, creditedBy: 0, teamCredits: 0, creditOnWinner: false }]));
  for (const a of assists) if (team[a.from]) team[a.from].assistsGiven++;
  for (const r of rows) {
    if (!r.model?.ok) continue;
    for (const c of r.credits) {
      if (!team[c]) continue;
      team[c].creditedBy++;
      if (r.trial?.ok) team[c].teamCredits++;
      if (winner && r.key === winner.key) team[c].creditOnWinner = true;
    }
  }

  // Beat Claude: each competitor's best verified trial against Claude's best.
  const best = id => rows.filter(r => r.competitor === id && r.stage === 'trial complete').sort((a, b) => b.trial.per1000 - a.trial.per1000)[0] || null;
  const champ = benchId ? best(benchId) : null;
  const beatClaude = brief.competition.competitors.filter(c => c.status === 'active').map(c => {
    const mine = best(c.id);
    const status = !mine ? 'no verified trial yet'
      : !champ ? "has a verified trial; Claude's pitches have none yet"
      : mine.trial.per1000 > champ.trial.per1000 ? 'beat Claude'
      : mine.trial.per1000 === champ.trial.per1000 ? 'tied with Claude' : 'behind Claude';
    return { competitor: c.id, name: c.name, status, best: mine ? mine.trial.per1000 : null };
  });
  return { rows, winner, byCompetitor, team, assists, beatClaude, champion: champ, warnings };
}

export function renderLeaderboard(result, brief = loadBrief()) {
  const ev = brief.evaluation;
  const L = [`# ${brief.operation}: pitch leaderboard`, '',
    'Generated by `node agents/evaluate.mjs`. Stages: compliance gate, model test, owner rubric, verified trial.',
    'Model numbers are projections from each pitch\'s own assumptions, not results. Trial numbers come only from the owner, with a source. Nothing here is estimated.', ''];
  const benchId = brief.competition.benchmark?.id;
  const w = result.winner;
  L.push('## Winner', w
    ? `**${w.title}** (${w.competitor}, ${w.brand}): ${w.trial.per1000} points per 1,000 impressions from ${w.trial.count} ${w.trial.metric} on ${w.trial.impressions} impressions. Source: ${w.trial.source}.${w.competitor === benchId ? ' Claude holds the title; the competitors try again next round.' : ''}${w.credits?.length ? ` Team-up credit: ${w.credits.join(', ')}.` : ''}`
    : `No winner yet: no verified trial has reached ${ev.minImpressionsToWin} impressions.`, '');
  const claudePitches = result.rows.filter(r => r.competitor === benchId);
  L.push('## Beat Claude', '', claudePitches.length
    ? `Claude's champion pitches: ${claudePitches.map(r => `**${r.title}** (${r.brand}, ${r.stage})`).join('; ')}.`
    : 'Claude has not entered a pitch this round.', '');
  L.push('| Competitor | Best verified trial (points per 1k) | Against Claude |', '|---|---|---|');
  for (const b of result.beatClaude) L.push(`| ${b.name} | ${b.best ?? 'awaiting'} | ${b.status} |`);
  L.push(`| Claude (house champion) | ${result.champion ? result.champion.trial.per1000 : 'awaiting'} | the bar to beat |`, '');
  L.push('## Pitches', '');
  if (!result.rows.length) L.push('No pitches submitted yet.');
  else {
    L.push('| Pitch | Competitor | Brand | Gate | Model test (projection) | Owner rubric | Verified trial | Stage |', '|---|---|---|---|---|---|---|---|');
    for (const r of result.rows) {
      const gate = r.gate.ok ? 'pass' : `fail (${r.gate.errors.length})`;
      const model = !r.model ? '-' : r.model.ok ? `pass: ${r.model.numbers.netPerSale}/sale, ${r.model.numbers.marginPct}% margin` : `fail: ${r.model.failures[0]}`;
      const rubric = !r.model?.ok ? '-' : !r.rubric ? 'awaiting' : r.rubric.ok ? `${r.rubric.score}/100` : 'rejected';
      const trial = !r.model?.ok ? '-' : !r.trial ? 'awaiting' : r.trial.ok ? `${r.trial.per1000}/1k (${r.trial.count} ${r.trial.metric}, ${r.trial.impressions} impr.)${r.trial.hitThreshold ? ', hit target' : ''}` : 'rejected';
      L.push(`| ${r.title.replace(/\|/g, '/')} | ${r.competitor} | ${r.brand} | ${gate} | ${model} | ${rubric} | ${trial} | ${r.stage} |`);
    }
  }
  L.push('', '## By competitor', '');
  const comps = Object.entries(result.byCompetitor);
  if (!comps.length) L.push('No pitches yet.');
  else {
    L.push('| Competitor | Pitches | Passed gate | Passed model test | Verified trials | Wins |', '|---|---|---|---|---|---|');
    for (const [c, s] of comps) L.push(`| ${c} | ${s.pitches} | ${s.passedGate} | ${s.passedModel} | ${s.verifiedTrials} | ${s.wins} |`);
  }
  L.push('', '## Team play', '', 'Team credits come from someone else\'s pitch that credits your work (buildsOn) and reaches a verified trial. Assist notes are friendly tips logged for the owner.', '');
  L.push('| Competitor | Assist notes given | Credited by passing pitches | Team credits (verified trials) | Credit on the winner |', '|---|---|---|---|---|');
  for (const [c, t] of Object.entries(result.team)) L.push(`| ${c} | ${t.assistsGiven} | ${t.creditedBy} | ${t.teamCredits} | ${t.creditOnWinner ? 'yes' : 'no'} |`);
  if (result.warnings.length) L.push('', '## Warnings', '', ...result.warnings.map(x => `- ${x}`));
  return L.join('\n') + '\n';
}

function readJsonFiles(dir) {
  if (!fs.existsSync(dir)) return [];
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const f = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...readJsonFiles(f));
    else if (e.name.endsWith('.json')) { try { out.push(JSON.parse(fs.readFileSync(f, 'utf8'))); } catch (err) { console.error(`skip ${f}: ${err.message}`); } }
  }
  return out;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const arg = (name, def) => { const i = process.argv.indexOf(`--${name}`); return i > 0 ? process.argv[i + 1] : def; };
  const brief = loadBrief();
  const submissions = readJsonFiles(arg('submissions', path.join(HERE, 'submissions')));
  const load = (f, k) => (fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8'))[k] || [] : []);
  const judges = load(arg('judges', path.join(HERE, 'evaluations', 'judges.json')), 'scores');
  const trials = load(arg('trials', path.join(HERE, 'evaluations', 'trials.json')), 'trials');
  const result = evaluate({ submissions, judges, trials, brief });
  const out = arg('out', path.join(HERE, 'evaluations', 'LEADERBOARD.md'));
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, renderLeaderboard(result, brief));
  console.log(`${result.rows.length} pitches, winner: ${result.winner ? result.winner.key : 'none yet'}. Wrote ${path.relative(process.cwd(), out)}`);
}
