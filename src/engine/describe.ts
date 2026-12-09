import type { MatchPlan, PlanOut, RStep, Source, Tile, TipOut } from './types.ts';
import { mainLine } from './scene.ts';
import { colToLane } from './zones.ts';
import type { Hand } from './types.ts';

const pct = (x: number) => `${Math.round(x * 100)}%`;
const MODE: Record<PlanOut['mode'], string> = { best: 'Best bet', explore: 'Worth a try', pinned: 'Keep doing' };

/** Lines for a branching step tree. */
export function describeTree(root: RStep, indent = '  '): string[] {
  const lines: string[] = [];
  let myStep = 0;
  const go = (s: RStep, pre: string, depth: number) => {
    if (s.actor === 'me') {
      myStep += 1;
      lines.push(`${pre}[${s.id}] YOU: ${s.text}${s.cue ? `  (cue: ${s.cue})` : ''}${s.fact ? `  [data: ${s.fact}]` : ''}`);
      for (const n of s.next) go(n, pre + indent, depth + 1);
    } else {
      const prob = s.p !== undefined ? ` ${pct(s.p)}` : '';
      lines.push(`${pre}↳ IF${prob}: ${s.text}`);
      for (const n of s.next) go(n, pre + indent, depth + 1);
    }
  };
  go(root, indent, 0);
  return lines;
}

export function describePlan(p: PlanOut, i: number, opts: { why?: boolean } = {}): string[] {
  const lines = [
    `PLAN ${i + 1} · ${MODE[p.mode]} · ${p.title}   [${p.kind}]`,
    `  ${p.summary}`,
    `  chance it pays off ≈ ${pct(p.mean)} (you execute ${pct(p.exec)} × works vs them ${pct(p.eff)})`,
    ...describeTree(p.root),
  ];
  if (opts.why !== false) {
    lines.push('  Why?');
    for (const w of p.why) lines.push(`   ${w.w > 0 ? '+' : w.w < 0 ? '−' : '·'} ${w.text}`);
    for (const l of p.learned) lines.push(`   ★ ${l}`);
    for (const a of p.assumptions) lines.push(`   ? ${a}`);
  }
  return lines;
}

export function describeTip(t: TipOut): string[] {
  const lines = [`${t.kind === 'avoid' ? '✕ AVOID' : '✓ DO'}: ${t.text}`];
  for (const w of t.why.slice(0, 2)) lines.push(`    why: ${w.text}`);
  return lines;
}

export function describeMatch(mp: MatchPlan, opts: { why?: boolean; court?: boolean; meHand?: Hand; oppHand?: Hand } = {}): string {
  const out: string[] = [];
  mp.plans.forEach((p, i) => {
    out.push(...describePlan(p, i, opts));
    if (opts.court) out.push(...asciiCourt(mainLine(p.root), opts.meHand ?? 'R', opts.oppHand ?? 'R'));
    out.push('');
  });
  out.push('GENERAL TIPS');
  for (const t of mp.tips) out.push(...describeTip(t).map((l) => `  ${l}`));
  if (mp.askNext) out.push('', `? ${mp.askNext.question}`);
  for (const a of mp.assumptions) out.push(`? ${a}`);
  return out.join('\n');
}

/** ASCII court: 3x3 tiles per half, step numbers where the ball lands on the main line. */
export function asciiCourt(path: RStep[], meHand: Hand, oppHand: Hand, marks: { tile: Tile; ch: string }[] = []): string[] {
  const cell = (half: 'top' | 'bottom', n: number): string => {
    const labels: string[] = [];
    path.forEach((s, i) => {
      if (s.tile.half === half && s.tile.n === n) labels.push(String(i + 1));
    });
    for (const m of marks) if (m.tile.half === half && m.tile.n === n) labels.push(m.ch);
    const txt = labels.join(',');
    return txt.padStart(Math.ceil((7 + txt.length) / 2)).padEnd(7);
  };
  const laneRow = (half: 'top' | 'bottom', hand: Hand) =>
    '      ' + [0, 1, 2].map((c) => colToLane(c as 0 | 1 | 2, hand, half).padStart(5).padEnd(8)).join('');
  const sep = '      +-------+-------+-------+';
  const row = (half: 'top' | 'bottom', r: number, label: string) =>
    `  ${label.padEnd(3)} |${[0, 1, 2].map((c) => cell(half, r * 3 + c + 1)).join('|')}|`;
  const lines = [`            OPPONENT (${oppHand})`, laneRow('top', oppHand), sep];
  lines.push(row('top', 2, 'L'), sep, row('top', 1, 'HL'), sep, row('top', 0, 'S'));
  lines.push('  ====+=======+=======+=======+==== net');
  lines.push(row('bottom', 0, 'S'), sep, row('bottom', 1, 'HL'), sep, row('bottom', 2, 'L'), sep);
  lines.push(laneRow('bottom', meHand), `            YOU (${meHand})`);
  return lines;
}

export function describeSources(sources: Source[]): string {
  return sources.map((s) => `- [${s.title}](${s.url}): ${s.author} (${s.kind})${s.note ? `. ${s.note}` : ''}`).join('\n');
}
