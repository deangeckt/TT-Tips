#!/usr/bin/env node
// TTtips terminal harness: test the engine's text output without the UI.
//   npm run tt -- plan --me examples/profiles/me.json --opp examples/profiles/lp-blocker.json [--seed 3] [--reroll 1] [--json]
//   npm run tt -- explain srv-short-mid-3rd --me ... --opp ...
//   npm run tt -- timeout --me ... --opp ... --problems servesAttacked,pushedIntoLoop
//   npm run tt -- feedback --me ... --opp ... --items srv-short-mid-3rd:failed:oppHandled,rcv-drop-short:worked
//   npm run tt -- ask --kind opp --out examples/profiles/new.json
//   npm run tt -- tiles [--me-hand L] [--opp-hand R]
//   npm run tt -- lint | coverage --n 2000 [--seed 1] [--json] | sim | sources [--write]
//   add --lang he to any text command for Hebrew output; npm run tt -- i18n lists untranslated strings
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createInterface } from 'node:readline/promises';
import { stdin, stdout } from 'node:process';
import { KNOWLEDGE, PROBLEMS } from '../src/knowledge/index.ts';
import { recommend } from '../src/engine/recommend.ts';
import { asciiCourt, describeMatch, describePlan } from '../src/engine/describe.ts';
import { validateKB } from '../src/engine/validate.ts';
import { runCoverage } from '../src/engine/coverage.ts';
import { buildFeatures } from '../src/engine/features.ts';
import { evalExpr, scoreGated } from '../src/engine/expr.ts';
import { buildLearning, posterior } from '../src/engine/learning.ts';
import { debriefNext, practicePlan, timeoutCard } from '../src/engine/adjust.ts';
import { makeCtx, resolveSlots } from '../src/engine/slots.ts';
import { optionsFor, visibleQuestions } from '../src/engine/questions.ts';
import { allTiles } from '../src/engine/zones.ts';
import { colToLane, zhouCode } from '../src/engine/zones.ts';
import { renderSourcesMd } from '../src/engine/sourcesMd.ts';
import { learningSim } from '../src/engine/sim.ts';
import { setLang } from '../src/engine/i18n.ts';
import { collectStrings } from '../src/engine/i18nStrings.ts';
import HE from '../src/i18n/he.json';
import type { Answers, Feedback, FeedbackItem, Hand, Problem, Profile, Reason, Side } from '../src/engine/types.ts';

const argv = process.argv.slice(2);
const cmd = argv[0];
const flag = (name: string): string | undefined => {
  const i = argv.indexOf(`--${name}`);
  return i >= 0 ? argv[i + 1] : undefined;
};
const has = (name: string) => argv.includes(`--${name}`);

// --lang he: all engine text in Hebrew (the dictionary is src/i18n/he.json)
if (flag('lang') === 'he') setLang('he', HE as Record<string, string>);

function loadProfile(path: string | undefined, kind: Side): Profile {
  if (!path) throw new Error(`missing --${kind}`);
  const p = resolve(path);
  if (!existsSync(p)) throw new Error(`no such file ${p}`);
  const j = JSON.parse(readFileSync(p, 'utf8'));
  return { createdAt: 0, updatedAt: 0, kind, ...j };
}

function pair() {
  return { me: loadProfile(flag('me') ?? 'examples/profiles/me.json', 'me'), opp: loadProfile(flag('opp'), 'opp') };
}

function cmdPlan() {
  const { me, opp } = pair();
  const mp = recommend({
    me, opp, kb: KNOWLEDGE, matchId: flag('seed') ?? 'cli', reroll: Number(flag('reroll') ?? 0),
  });
  if (has('json')) return console.log(JSON.stringify(mp, null, 2));
  console.log(`\n${me.name} vs ${opp.name}\n${'='.repeat(60)}`);
  console.log(describeMatch(mp, {
    why: !has('no-why'), court: !has('no-court'), meHand: me.answers.hand ?? 'R', oppHand: opp.answers.hand ?? 'R',
  }));
}

function cmdExplain() {
  const id = argv[1];
  const { me, opp } = pair();
  const fm = buildFeatures(me, opp);
  const p = KNOWLEDGE.patterns.find((x) => x.id === id);
  const pr = KNOWLEDGE.principles.find((x) => x.id === id);
  const item = p ?? pr;
  if (!item) throw new Error(`unknown id ${id}`);
  const sc = scoreGated(item, fm);
  console.log(`${id}: eligible=${sc.eligible} score=${sc.s.toFixed(2)} knownFrac=${sc.knownFrac.toFixed(2)}`);
  if (item.requires) console.log(`  requires → ${evalExpr(item.requires, fm)}`);
  if (item.excludes) console.log(`  excludes → ${evalExpr(item.excludes, fm)}`);
  console.log(`  base ${item.base}`);
  for (const t of item.terms) {
    const v = evalExpr(t.when, fm);
    console.log(`  ${v === undefined ? '?' : v ? '✓' : '·'} ${t.w >= 0 ? '+' : ''}${t.w}  ${JSON.stringify(t.when)}  ${t.why}`);
  }
  if (p) {
    const ctx = makeCtx(me, opp, fm);
    const slots = resolveSlots(p, ctx);
    console.log(`  slots: ${slots ? JSON.stringify(slots.values) : 'UNRESOLVABLE'}`);
    const post = posterior(p, sc.s, sc.knownFrac, me, opp, buildLearning([], [me, opp], KNOWLEDGE.patterns));
    console.log(`  prior m0=${post.m0.toFixed(3)} κ=${post.kappa.toFixed(1)} exec=${post.exec.toFixed(3)} eff=${post.eff.toFixed(3)} mean=${post.mean.toFixed(3)}`);
  }
  if (sc.unknown.length) console.log(`  unknown features: ${sc.unknown.join(', ')}`);
}

function cmdTimeout() {
  const { me, opp } = pair();
  const problems = (flag('problems') ?? 'needIdeas').split(',') as Problem[];
  const r = timeoutCard(problems, { me, opp, kb: KNOWLEDGE, matchId: 'cli-timeout' });
  console.log(`\nTIMEOUT vs ${opp.name}: ${problems.join(', ')}`);
  for (const l of r.lines) console.log(`  [${l.kind.toUpperCase()}] ${l.text}`);
  for (const s of r.suggestions) console.log(`  ? ${s.text}`);
  console.log('');
  r.plan.plans.forEach((p, i) => console.log(describePlan(p, i, { why: false }).join('\n')));
}

function cmdFeedback() {
  const { me, opp } = pair();
  const items: FeedbackItem[] = (flag('items') ?? '').split(',').filter(Boolean).map((s) => {
    const [patternId, outcome, reason] = s.split(':');
    return { patternId, slotValues: {}, used: 1, outcome: outcome as FeedbackItem['outcome'], reason: reason as Reason | undefined };
  });
  const fb: Feedback = { id: 'fb1', matchId: 'm1', oppId: opp.id, at: 1, items };
  const learning = buildLearning([fb], [me, opp], KNOWLEDGE.patterns);
  const r = debriefNext(fb, { me, opp, kb: KNOWLEDGE, learning, matchId: 'cli-next' });
  console.log(`\nDEBRIEF vs ${opp.name}`);
  for (const l of r.lines) console.log(`  [${l.kind.toUpperCase()}] ${l.text}`);
  for (const s of r.suggestions) console.log(`  ? ${s.text}`);
  console.log(`  pinned: ${r.pinned.join(', ') || '-'}   replaced: ${r.exclude.join(', ') || '-'}`);
  console.log('\nNEXT TIME TRY');
  console.log(describeMatch(r.next, { why: true, court: false }));
  console.log('\nPRACTICE PLAN');
  for (const d of practicePlan(me, learning, KNOWLEDGE)) console.log(`  • ${d.drill.title} (${d.drill.minutes} min): ${d.reason}`);
}

async function cmdAsk() {
  const kind = (flag('kind') ?? 'opp') as Side;
  const quick = has('quick');
  const rl = createInterface({ input: stdin, output: stdout });
  const name = (await rl.question('Name: ')).trim() || (kind === 'me' ? 'Me' : 'Opponent');
  const a: Answers = {};
  for (;;) {
    const qs = visibleQuestions(a, kind, quick).filter((q) => !(q.id in a) && q.type !== 'tiles');
    const q = qs[0];
    if (!q) break;
    const opts = optionsFor(q, kind);
    console.log(`\n${q.label[kind]}${q.type === 'multi' ? ' (comma-separated numbers)' : ''}`);
    opts.forEach((o, i) => console.log(`  ${i + 1}. ${o.label}`));
    console.log('  0. Don\'t know / skip');
    const ans = (await rl.question('> ')).trim();
    const nums = ans.split(',').map((x) => Number(x.trim())).filter((x) => x > 0 && x <= opts.length);
    if (!nums.length) { (a as Record<string, unknown>)[q.id] = undefined; continue; }
    (a as Record<string, unknown>)[q.id] = q.type === 'multi' ? nums.map((n) => opts[n - 1].value).slice(0, q.max ?? 99) : opts[nums[0] - 1].value;
  }
  rl.close();
  for (const k of Object.keys(a) as (keyof Answers)[]) if (a[k] === undefined) delete a[k];
  const prof = { id: name.toLowerCase().replace(/\W+/g, '-'), kind, name, answers: a };
  const out = flag('out');
  if (out) { writeFileSync(out, JSON.stringify(prof, null, 2)); console.log(`saved ${out}`); }
  else console.log(JSON.stringify(prof, null, 2));
}

function cmdTiles() {
  const meHand = (flag('me-hand') ?? 'R') as Hand;
  const oppHand = (flag('opp-hand') ?? 'R') as Hand;
  console.log(`Tile numbers (screen-fixed) and lanes. Me ${meHand}-handed at the bottom, opponent ${oppHand}-handed at the top.`);
  const marks = [...allTiles('top'), ...allTiles('bottom')].map((t) => ({ tile: t, ch: `#${t.n}` }));
  console.log(asciiCourt([], meHand, oppHand, marks).join('\n'));
  for (const half of ['top', 'bottom'] as const) {
    const hand = half === 'top' ? oppHand : meHand;
    const row = allTiles(half).map((t) => `${t.n}=${zhouCode(t.row, colToLane(t.col, hand, half))}`).join(' ');
    console.log(`${half === 'top' ? 'opp' : 'me '}: ${row}`);
  }
}

function cmdLint() {
  const r = validateKB(KNOWLEDGE);
  for (const w of r.warnings) console.log(`warn: ${w}`);
  for (const e of r.errors) console.log(`ERROR: ${e}`);
  console.log(`\n${KNOWLEDGE.patterns.length} patterns, ${KNOWLEDGE.principles.length} principles, ${KNOWLEDGE.adjustments.length} adjustments, ${KNOWLEDGE.drills.length} drills, ${KNOWLEDGE.sources.length} sources`);
  console.log(r.errors.length ? `${r.errors.length} errors` : 'KB OK');
  if (r.errors.length) process.exitCode = 1;
}

function cmdCoverage() {
  const n = Number(flag('n') ?? 2000);
  const st = runCoverage(KNOWLEDGE, { n, seed: Number(flag('seed') ?? 1) });
  if (has('json')) return console.log(JSON.stringify(st, null, 2));
  const pct = (x: number) => `${(100 * x / n).toFixed(1)}%`.padStart(6);
  console.log(`Coverage over ${n} random profile pairs\n`);
  console.log('pattern                         eligible  shown  rank1');
  for (const [id, s] of Object.entries(st.patterns).sort((a, b) => b[1].shown - a[1].shown)) {
    console.log(`  ${id.padEnd(30)} ${pct(s.eligible)} ${pct(s.shown)} ${pct(s.rank1)}`);
  }
  console.log('\ntips (top 15 by frequency)');
  for (const [id, s] of Object.entries(st.principles).sort((a, b) => b[1].shown - a[1].shown).slice(0, 15)) {
    console.log(`  ${id.padEnd(30)} ${pct(s.shown)}${s.universal ? '  (universal)' : ''}`);
  }
  const never = Object.entries(st.principles).filter(([, s]) => s.shown === 0).map(([id]) => id);
  if (never.length) console.log(`  not in the first view: ${never.join(', ')}`);
  const neverEver = never.filter((id) => st.principles[id].shownAfterReroll === 0);
  console.log(`  never shown, even after "Another idea": ${neverEver.length ? neverEver.join(', ') : 'none'}`);
  console.log(`\ndistinct plan sets: ${st.distinctPlanSets}  entropy: ${st.entropyBits.toFixed(2)} bits`);
  console.log(`kind mix: ${(100 * st.kindMixRate).toFixed(1)}%  avg tips: ${st.avgTips.toFixed(2)}  max why lines: ${st.maxWhyLines}  max why chars: ${st.maxWhyChars}`);
  const feats = Object.entries(st.features).sort((a, b) => b[1] - a[1]);
  console.log(`features contributing to outputs: ${feats.length}; top: ${feats.slice(0, 8).map(([k, v]) => `${k} ${(100 * v).toFixed(0)}%`).join(', ')}`);
  if (st.flags.length) {
    console.log('\nFLAGS');
    for (const f of st.flags) console.log(`  ! ${f}`);
    process.exitCode = 1;
  } else console.log('\nno flags ✓');
}

function cmdSim() {
  const me = loadProfile('examples/profiles/me.json', 'me');
  const opps = ['lp-blocker', 'chopper', 'pusher', 'lefty-attacker', 'trad-penholder', 'sp-hitter', 'anti', 'fast-looper']
    .map((f) => loadProfile(`examples/profiles/${f}.json`, 'opp'));
  const rows = learningSim(me, opps, KNOWLEDGE);
  for (const r of rows) {
    const a = r.after;
    console.log(`${r.oppId.padEnd(16)} top=${r.top} (vs ${r.runnerUp}, gap ${r.gap.toFixed(3)})`);
    console.log(`  after 1 fail: ${a[1].top} ${r.pass1 ? '✓' : '✗'}   2: ${a[2].top}   3: ${a[3].top} ${r.pass3 ? '✓' : '✗'}   (top mean ${r.baseMean.toFixed(3)} → ${a[1].mean.toFixed(3)} → ${a[2].mean.toFixed(3)} → ${a[3].mean.toFixed(3)})`);
  }
  const ok = rows.every((r) => r.pass1 && r.pass3);
  console.log(ok ? 'sim OK' : 'sim FAILED');
  if (!ok) process.exitCode = 1;
}

function cmdSources() {
  const md = renderSourcesMd(KNOWLEDGE);
  if (has('write')) { writeFileSync('docs/SOURCES.md', md); console.log('wrote docs/SOURCES.md'); }
  else console.log(md);
}

function cmdI18n() {
  const dict = HE as Record<string, string>;
  const missing = collectStrings(KNOWLEDGE).filter((s) => !dict[s.en]);
  for (const s of missing) console.log(`${s.where}\n  ${s.en}`);
  console.log(`${missing.length} untranslated (Hebrew dictionary: src/i18n/he.json)`);
  if (missing.length) process.exitCode = 1;
}

const CMDS: Record<string, () => void | Promise<void>> = {
  plan: cmdPlan, explain: cmdExplain, timeout: cmdTimeout, feedback: cmdFeedback, ask: cmdAsk, tiles: cmdTiles,
  lint: cmdLint, coverage: cmdCoverage, sim: cmdSim, sources: cmdSources, i18n: cmdI18n,
};

const run = CMDS[cmd ?? ''];
if (!run) {
  console.log(`usage: npm run tt -- <${Object.keys(CMDS).join('|')}> [options]\nproblems: ${PROBLEMS.map((p) => p.id).join(', ')}`);
} else {
  Promise.resolve(run()).catch((e) => { console.error(e instanceof Error ? e.message : e); process.exitCode = 1; });
}
