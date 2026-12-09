import type { Expr, Principle, StepMatch, Term } from '../engine/types.ts';

interface PIn {
  id: string;
  kind: 'do' | 'avoid';
  topic: string;
  text: string;
  /** gate; also the primary reason term */
  when?: Expr;
  because: string;
  base: number;
  src: string[];
  terms?: Term[];
  target?: string[];
  avoid?: string[];
  forbid?: StepMatch;
  universal?: boolean;
  excludes?: Expr;
}

function P(x: PIn): Principle {
  const reason: Term = { when: x.when ?? true, w: 0.3, why: x.because, src: x.src };
  return {
    id: x.id, kind: x.kind, topic: x.topic, text: x.text, requires: x.when, excludes: x.excludes,
    base: x.base, terms: [reason, ...(x.terms ?? [])], src: x.src, universal: x.universal,
    highlight: x.target || x.avoid ? { target: x.target, avoid: x.avoid } : undefined, forbid: x.forbid,
  };
}

export const PRINCIPLES: Principle[] = [
  // ---------- long pips ----------
  P({ id: 'lp-reversal', kind: 'do', topic: 'lp-spin', base: 3.9, when: 'opp.lpAny', src: ['xiao-pips', 'horscroft-lp', 'killerspin-lp'],
    text: 'Expect your own spin back, reversed: topspin returns as backspin, and backspin returns as a float or light topspin.',
    because: '{opp} uses long pips, which mostly return your spin rather than making their own.' }),
  P({ id: 'lp-no-side-serve', kind: 'avoid', topic: 'lp-serve-side', base: 3.6, when: 'opp.lpAny', src: ['horscroft-lp'],
    text: 'Don\'t serve heavy sidespin into the long pips. They neutralise it, and you misread the return.',
    because: 'Sidespin into long pips comes back unpredictable.', avoid: ['opp.*.$pipsLane'],
    forbid: { stroke: ['serve'], spin: ['side', 'sideBack', 'sideTop'], to: ['opp.*.$pipsLane'] } }),
  P({ id: 'lp-no-push-float', kind: 'avoid', topic: 'lp-float', base: 3.6, when: 'opp.lpAny', src: ['xiao-pips', 'bfly-pips-problem'],
    text: 'Don\'t push the floaty ball that comes back off the pips. It carries light topspin and pops up; loop it instead.',
    because: 'Your backspin comes back from long pips as light topspin.' }),
  P({ id: 'lp-change-pace', kind: 'do', topic: 'lp-pace', base: 3.5, when: { any: ['opp.lpAny', 'opp.antiAny'] }, src: ['xiao-pips'],
    text: 'Change pace suddenly. Medium-pace attacks are the easiest balls for pips and anti to block or chop.',
    because: 'Pips and anti players thrive on rhythm.' }),
  P({ id: 'lp-close-elbow', kind: 'do', topic: 'lp-target', base: 3.6, src: ['horscroft-lp'],
    when: { all: ['opp.lpAny', { any: ['opp.dist.close', 'opp.style.blocker'] }] },
    text: 'Against a close long-pips blocker, attack the elbow.', because: '{opp} blocks with long pips close to the table.',
    target: ['opp.L.MID'] }),
  P({ id: 'lp-back-wide', kind: 'do', topic: 'lp-target', base: 3.5, src: ['horscroft-lp', 'xiao-pips'],
    when: { all: ['opp.lpAny', { any: ['opp.dist.mid', 'opp.dist.far', 'opp.style.chopper'] }] },
    text: 'The long-pips defender stands back, so go wide to both corners.', because: '{opp} defends from distance with long pips.',
    target: ['opp.L.FH', 'opp.L.BH'] }),
  P({ id: 'lp-combo-inverted', kind: 'do', topic: 'lp-combo', base: 3.7, src: ['horscroft-lp'],
    when: { all: ['opp.combo', 'opp.lpAny'] }, excludes: 'opp.twiddles',
    text: 'Attack their inverted side, which blocks and chops worse. If they shade over to cover it, go wide to the pips corner.',
    because: '{opp} uses a combination bat without twiddling.', target: ['opp.L.$invLane'] }),
  P({ id: 'lp-twiddle', kind: 'do', topic: 'lp-twiddle', base: 3.8, when: 'opp.twiddles', src: ['ps-twiddler', 'horscroft-lp'],
    text: 'They twiddle: watch the contact and listen to the sound, not the bat. Rely on depth and placement more than spin.',
    because: '{opp} flips the bat between rubbers.' }),
  P({ id: 'lp-ox', kind: 'do', topic: 'lp-ox', base: 3.75, when: { any: ['opp.bh.lpOX', 'opp.fh.lpOX'] }, src: ['bfly-pips-problem', 'ttd-ox'],
    text: 'OX pips can\'t make backspin of their own. Your backspin push comes back as light topspin, so be ready to loop.',
    because: '{opp} uses long pips without sponge (OX), which reverse spin the most.' }),
  P({ id: 'lp-patience', kind: 'do', topic: 'lp-patience', base: 3.45, when: 'opp.lpAny', src: ['ttd-lp-low', 'lodziak-lp-anti'],
    text: 'Be patient: slow down and make the ball. Club players usually lose to pips through their own errors on low-spin balls.',
    because: 'Low-spin pips balls punish rushed shots.', terms: [{ when: 'me.lvl.beginner', w: 0.4, why: 'Early in your development, consistency beats power.' }] }),
  P({ id: 'lp-no-heavy-repeat', kind: 'avoid', topic: 'lp-loop-heavy', base: 3.5, when: 'opp.lpAny', src: ['horscroft-lp'],
    text: 'Don\'t loop slow, heavy topspin into the long pips again and again. It comes back as heavier backspin and you net it.',
    because: 'Long pips turn heavy topspin into heavy backspin.' }),
  P({ id: 'lp-attacker', kind: 'do', topic: 'lp-attacker', base: 3.7, src: ['hodges-lp-attacker'],
    when: { all: ['opp.lpAny', { any: ['opp.style.pipsHitter', 'opp.style.fhAttacker'] }] },
    text: 'Against a long-pips attacker, keep the ball deep with topspin or no-spin, or step back and loop. Expect a dead backspin ball next.',
    because: '{opp} attacks with long pips against backspin and weak balls.', target: ['opp.L.$pipsLane'] }),

  // ---------- short pips ----------
  P({ id: 'sp-heavy-low', kind: 'do', topic: 'sp-spin', base: 3.7, when: 'opp.spAny', src: ['pingskills-sp', 'xiao-pips'],
    text: 'Heavy, low spin (backspin or topspin) breaks the flat rhythm of short pips.', because: '{opp} plays short pips, which are least affected by light spin.' }),
  P({ id: 'sp-no-high', kind: 'avoid', topic: 'sp-high', base: 3.7, when: 'opp.spAny', src: ['hodges-sp', 'pingskills-sp'],
    text: 'Never give a short-pips hitter a high ball or a medium-spin ball. That is exactly what they smash.', because: 'Short pips flat-hit anything that sits up.' }),
  P({ id: 'sp-stay-close', kind: 'do', topic: 'sp-position', base: 3.5, when: 'opp.spAny', src: ['xiao-pips'],
    text: 'Stay close. Short-pips blocks come back short and dead, and don\'t kick forward.', because: 'Short-pips balls lose pace after the bounce.' }),
  P({ id: 'sp-deep', kind: 'do', topic: 'sp-target', base: 3.6, when: 'opp.spAny', src: ['hodges-sp'],
    text: 'Loop deep to their forehand and middle. They can\'t smash deep loops consistently.', because: 'Deep topspin is the hardest ball for short pips.',
    target: ['opp.L.FH', 'opp.L.MID'] }),

  // ---------- anti ----------
  P({ id: 'anti-deep-serve', kind: 'do', topic: 'anti-serve', base: 3.8, when: 'opp.antiAny', src: ['ps-anti'],
    text: 'Serve deep to the anti side, as close to the end line as you can. Anti can hardly attack it.', because: '{opp} uses anti-spin.',
    target: ['opp.L.$pipsLane'] }),
  P({ id: 'anti-no-short', kind: 'avoid', topic: 'anti-short', base: 3.6, when: 'opp.antiAny', src: ['ps-anti'],
    text: 'Avoid short serves to the anti side. They give the anti player wide angles.', because: 'Short balls let anti players angle the ball away.',
    avoid: ['opp.S.$pipsLane'], forbid: { stroke: ['serve'], to: ['opp.S.$pipsLane'] } }),
  P({ id: 'anti-test', kind: 'do', topic: 'anti-test', base: 3.5, when: 'opp.antiAny', src: ['letts-anti'],
    text: 'Test backspin, no-spin and topspin early. When unsure, hit slowly with maximum spin, or fast and flat at a target.',
    because: 'Anti returns vary by rubber and player.' }),

  // ---------- choppers ----------
  P({ id: 'chop-middle', kind: 'do', topic: 'chop-target', base: 3.9, when: 'opp.style.chopper', src: ['hodges-choppers', 'xiao-choppers'],
    text: 'Attack the middle first. It is the weakest spot for nearly all choppers.', because: '{opp} is a chopper.', target: ['opp.L.MID'] }),
  P({ id: 'chop-pull-in', kind: 'do', topic: 'chop-pullin', base: 3.7, when: 'opp.style.chopper', src: ['xiao-choppers', 'hodges-choppers'],
    text: 'Pull them in with short balls, then attack the first ball after they step in.', because: 'Choppers are weakest moving forward and then back.' }),
  P({ id: 'chop-no-medium', kind: 'avoid', topic: 'chop-steady', base: 3.6, when: 'opp.style.chopper', src: ['xiao-choppers'],
    text: 'Don\'t feed steady medium-pace loops to the corners. Choppers move well from side to side.', because: 'Medium loops to the corners are the chopper\'s comfort zone.' }),
  P({ id: 'chop-no-smash-low', kind: 'avoid', topic: 'chop-smash', base: 3.5, when: 'opp.style.chopper', src: ['hodges-choppers'],
    text: 'Don\'t smash good low chops. Pick-hit only the high ones, and push or loop in between.', because: 'Low heavy chops punish rushed attacks.' }),
  P({ id: 'chop-vary', kind: 'do', topic: 'chop-vary', base: 3.5, when: 'opp.style.chopper', src: ['hodges-dummy', 'ett-chopper'],
    text: 'Vary your loops: heavy ones, then dummy (no-spin) loops with the same motion. Light loops bring back floaty chops.',
    because: 'Choppers live on reading your spin.' }),
  P({ id: 'chop-push-var', kind: 'do', topic: 'chop-push', base: 3.4, when: 'opp.style.chopper', src: ['hodges-choppers'],
    text: 'After a few heavy pushes, push one with no spin. Their chop comes back higher.', because: 'Push variation changes the height of their return.' }),

  // ---------- penhold ----------
  P({ id: 'pen-deep', kind: 'do', topic: 'pen-depth', base: 3.8, when: 'opp.grip.pen', src: ['xiao-penhold', 'horscroft-pen'],
    text: 'Serve and receive deeper than usual. Traditional penholders love the short game.', because: '{opp} is a traditional penholder.',
    target: ['opp.L.BH'] }),
  P({ id: 'pen-no-short', kind: 'avoid', topic: 'pen-short', base: 3.5, when: 'opp.grip.pen', src: ['horscroft-pen'],
    text: 'Avoid short-game battles with a penholder.', because: 'Penholders\' wrists dominate short exchanges.' }),
  P({ id: 'pen-wide-bh', kind: 'do', topic: 'pen-wide', base: 3.6, when: 'opp.grip.pen', src: ['xiao-penhold'],
    text: 'Attack the wide backhand, mixed with the wide forehand so they can\'t step around early.', because: 'The penhold backhand has limited reach.',
    target: ['opp.L.BH', 'opp.L.FH'] }),
  P({ id: 'rpb-no-spinny-bh', kind: 'avoid', topic: 'rpb', base: 3.5, when: 'opp.grip.penRPB', src: ['xiao-penhold'],
    text: 'Reverse-backhand penholders move well on the backhand side. Avoid spinny loops straight into their backhand.',
    because: '{opp} uses a reverse penhold backhand.' }),
  P({ id: 'pen-mid-distance', kind: 'do', topic: 'pen-distance', base: 3.4, when: { any: ['opp.grip.pen', 'opp.grip.penRPB'] }, src: ['xiao-penhold'],
    text: 'Open the game up to mid-distance rallies. Penholders often start fast and are less comfortable from further back.',
    because: 'Longer rallies favour the shakehand player.' }),

  // ---------- handedness ----------
  P({ id: 'hand-geometry', kind: 'do', topic: 'hand-geometry', base: 3.9, when: 'pair.oppHand', src: ['hodges-lefty', 'xiao-lefty'],
    text: 'Opposite-handed: your usual crosscourt ball to their backhand now goes to their forehand. Their wide forehand is crosscourt from YOUR backhand.',
    because: 'You and {opp} play with different hands.', target: ['opp.L.FH'] }),
  P({ id: 'hand-no-long-push-bh', kind: 'avoid', topic: 'hand-push', base: 3.6, when: 'pair.oppHand', src: ['fullen-lefty'],
    text: 'Don\'t push long to the opposite-hander\'s backhand. They loop it hard into your corners.', because: 'Opposite-handed matchup.',
    avoid: ['opp.L.BH'], forbid: { stroke: ['push'], to: ['opp.L.BH'] } }),
  P({ id: 'hand-receive', kind: 'do', topic: 'hand-receive', base: 3.5, when: 'pair.oppHand', src: ['xiao-lefty', 'horscroft-lefty'],
    text: 'When receiving, stand nearer the middle. Their pendulum serves break the other way, and they serve long to both corners.',
    because: 'Opposite-handed serves curve the "wrong" way.' }),
  P({ id: 'hand-fake-line', kind: 'do', topic: 'hand-fake', base: 3.4, when: 'pair.oppHand', src: ['hodges-lefty'],
    text: 'Fake down the line, then go crosscourt.', because: 'Opposite-handers expect your ball down the line to their forehand.' }),

  // ---------- blockers / loopers ----------
  P({ id: 'blk-deep', kind: 'do', topic: 'blk-depth', base: 3.8, when: 'opp.style.blocker', src: ['letts-blocker'],
    text: 'Keep everything deep against the blocker: serves, pushes and loops into the last few inches.', because: '{opp} is a close-to-table blocker.',
    target: ['opp.L.*'] }),
  P({ id: 'blk-no-outblock', kind: 'avoid', topic: 'blk-outblock', base: 3.6, when: 'opp.style.blocker', src: ['letts-blocker', 'lodziak-top10'],
    text: 'Don\'t try to out-block a blocker. Use spin and move them in and out instead.', because: 'Blocking rallies are their home ground.' }),
  P({ id: 'blk-push-more', kind: 'do', topic: 'blk-push', base: 3.4, when: 'opp.style.blocker', src: ['lodziak-top10', 'letts-blocker'],
    text: 'Push more, because backspin beats a block. Attack when you get a good ball.', because: 'Blockers need pace to work with.' }),
  P({ id: 'loop-no-long-serve', kind: 'avoid', topic: 'serve-length', base: 3.6, when: { any: ['opp.style.looper', 'opp.style.fhAttacker'] },
    src: ['hodges-serve-mistakes', 'hodges-serve-receivers'],
    text: 'Don\'t serve long to a strong looper. Keep serves short or half-long, and low.', because: '{opp} loops long serves.',
    avoid: ['opp.L.*'], forbid: { stroke: ['serve'], to: ['opp.L.*'] } }),
  P({ id: 'serve-long-surprise', kind: 'do', topic: 'serve-length', base: 3.4, when: { any: ['opp.dist.close', 'opp.recvAggressive'] },
    src: ['hodges-when-long'],
    text: 'Mix in a fast long serve 2–3 times a game. They crowd the table expecting short serves.', because: '{opp} leans in to receive.',
    target: ['opp.L.MID'] }),
  P({ id: 'loop-short-balls', kind: 'do', topic: 'loop-backoff', base: 3.6, src: ['hodges-positioning', 'letts-blocker'],
    when: { all: ['opp.style.looper', { any: ['opp.dist.mid', 'opp.dist.far'] }] },
    text: 'When they back off to loop, bring them forward with short blocks and short balls, then go deep.', because: '{opp} loops from mid-distance.',
    target: ['opp.S.MID'] }),
  P({ id: 'loop-elbow-block', kind: 'do', topic: 'loop-elbow', base: 3.4, when: 'opp.style.looper', src: ['hodges-5placements'],
    text: 'Fast blocks to the elbow trouble two-wing loopers.', because: '{opp} loops from both wings and must choose at the elbow.',
    target: ['opp.L.MID'] }),

  // ---------- receiver types ----------
  P({ id: 'recv-aggressive', kind: 'do', topic: 'recv-type', base: 3.7, when: 'opp.recvAggressive', src: ['hodges-serve-receivers'],
    text: 'They attack short serves, so serve short or half-long, LOW and varied. If they lean over the table, go long.',
    because: '{opp} flicks short serves.' }),
  P({ id: 'recv-passive', kind: 'do', topic: 'recv-type', base: 3.6, when: 'opp.recvPassive', src: ['hodges-serve-receivers'],
    text: 'They receive passively. Serve long backspin or no-spin, then loop the push.', because: '{opp} mostly pushes the receive.' }),
  P({ id: 'recv-flicker-fh', kind: 'do', topic: 'recv-flick', base: 3.7, when: 'opp.recv.bhBanana', src: ['hodges-where-short', 'zhou2022'],
    text: 'They banana-flick. Serve short to their forehand to take it away; short to the middle feeds the flick.',
    because: 'Serve to the middle → banana flick was the worst serve sequence in elite data.',
    target: ['opp.S.FH'], avoid: ['opp.S.MID'] }),

  // ---------- body / mobility ----------
  P({ id: 'tall-elbow', kind: 'do', topic: 'body', base: 3.6, when: 'opp.height.tall', src: ['hodges-tall-short'],
    text: 'Tall player: be aggressive to the elbow. Aim slightly toward their backhand if they stand off the table, toward their forehand if close.',
    because: '{opp} is tall, with long reach but a slow crossover.', target: ['opp.L.MID'] }),
  P({ id: 'short-angles', kind: 'do', topic: 'body', base: 3.5, when: 'opp.height.short', src: ['hodges-tall-short'],
    text: 'Shorter player: use wide angles, side to side, or twice to the same wide spot.', because: '{opp} has less reach.',
    target: ['opp.L.FH', 'opp.L.BH'] }),
  P({ id: 'slow-wide-fh-first', kind: 'do', topic: 'mobility', base: 3.7, when: 'opp.mob.slow', src: ['hodges-5placements', 'hodges-quicker'],
    text: 'Slow feet: go wide to the forehand first, then the backhand, and vary the depth. They can\'t hide a weak side.',
    because: '{opp} moves slowly.', target: ['opp.L.FH'] }),
  P({ id: 'fast-middle', kind: 'do', topic: 'mobility', base: 3.4, when: 'opp.mob.fast', src: ['hodges-5placements'],
    text: 'Fast mover: they will cover the corners. Use the middle and changes of depth.', because: '{opp} moves very well.',
    target: ['opp.L.MID'] }),

  // ---------- wings ----------
  P({ id: 'weak-bh-pin', kind: 'do', topic: 'wing', base: 3.7, when: { all: ['opp.weakBH', { not: 'opp.weakFH' }] }, excludes: 'opp.strongFH', src: ['hodges-5placements', 'xiao-penhold'],
    text: 'Pin their weak backhand. Go wide to the forehand once so they can\'t step around, then come back.', because: '{opp}\'s backhand is the weak wing.',
    target: ['opp.L.BH'] }),
  P({ id: 'weak-bh-pin-elbow', kind: 'do', topic: 'wing', base: 3.7, when: { all: ['opp.weakBH', 'opp.strongFH', { not: 'opp.weakFH' }] }, src: ['hodges-5placements', 'hodges-threat'],
    text: 'Pin their weak backhand. To move them, switch to the elbow, not the wide forehand: their forehand is a weapon.', because: '{opp}\'s backhand is weak but their forehand is strong.',
    target: ['opp.L.BH', 'opp.L.MID'] }),
  P({ id: 'weak-fh', kind: 'do', topic: 'wing', base: 3.7, when: { all: ['opp.weakFH', { not: 'opp.weakBH' }] }, src: ['hodges-5placements'],
    text: 'Their forehand is weak. Play the forehand corner, going wide when they cover the other angle.', because: '{opp}\'s forehand is the weak wing.',
    target: ['opp.L.FH'] }),
  P({ id: 'strong-bh-inner-fh', kind: 'do', topic: 'middle', base: 3.6, when: { all: ['opp.strongBH', { not: 'opp.strongFH' }] }, src: ['hodges-inner-fh'],
    text: 'Strong backhand: aim the middle 15–30 cm toward their forehand side (the "inner forehand"), not their backhand.',
    because: '{opp} is a backhand-dominant player.', target: ['opp.L.MID'] }),
  P({ id: 'avoid-strong-fh', kind: 'avoid', topic: 'strong-wing', base: 3.6, when: { all: ['opp.strongFH', { not: 'opp.strongBH' }] }, src: ['hodges-threat', 'hodges-big-shot'],
    text: 'Don\'t feed their forehand: it\'s their weapon. Start rallies to the backhand or the elbow.', because: '{opp}\'s forehand is the big threat.',
    avoid: ['opp.L.FH'], excludes: 'opp.fh.lp', forbid: { stroke: ['push', 'block', 'serve'], to: ['opp.L.FH', 'opp.HL.FH'] } }),
  // pips/anti backhands get their own, more specific tips (a "strong" pips block is beaten by reversal tactics)
  P({ id: 'avoid-strong-bh', kind: 'avoid', topic: 'strong-wing', base: 3.6, when: { all: ['opp.strongBH', { not: 'opp.strongFH' }] }, src: ['lodziak-top10'],
    text: 'Don\'t auto-push or block to their backhand: it\'s their weapon.', because: '{opp}\'s backhand is the big threat.',
    avoid: ['opp.L.BH'], excludes: 'opp.oddAny', forbid: { stroke: ['push', 'block'], to: ['opp.*.BH'] } }),
  P({ id: 'deny-threat', kind: 'do', topic: 'threat', base: 3.4, src: ['hodges-threat', 'hodges-big-shot'],
    when: { any: ['opp.strong.fhLoopBs', 'opp.strong.bhLoopBs', 'opp.strong.smash', 'opp.strong.bhBanana'] },
    text: 'Name their biggest shot. Deny it with placement and length, and rehearse your answer to it.', because: '{opp} has a clear weapon.' }),

  // ---------- serve variation ----------
  P({ id: 'spin-pairs', kind: 'do', topic: 'serve-var', base: 3.5, src: ['hodges-serve-mistakes', 'lodziak-serve-combos'],
    when: { any: ['opp.lvl.weaker', 'opp.recvPassive', 'opp.weak.shortPush'] },
    text: 'Pair heavy-backspin and no-spin serves that use the same motion and a short follow-through.', because: '{opp} is likely to misread spin.' }),
  P({ id: 'nospin-low', kind: 'avoid', topic: 'serve-height', base: 3.4, when: 'me.serve.shortNo', src: ['hodges-serve-mistakes'],
    text: 'Never let a no-spin serve sit up. Keep it very low, or it gets attacked.', because: 'You use no-spin serves.' }),

  // ---------- temperament / how they play ----------
  P({ id: 'attacker-deny', kind: 'do', topic: 'temper-attack', base: 3.6, when: 'opp.temper.attacksFirst', src: ['hodges-serve-receivers', 'hodges-stop-3rd'],
    text: 'They want to attack first. Serve short and low, receive short, and give them no loose long ball to open on.', because: '{opp} attacks at the first chance.' }),
  P({ id: 'blocker-patience', kind: 'do', topic: 'temper-block', base: 3.6, when: 'opp.temper.blocksBack', src: ['letts-blocker'],
    text: 'They block and wait for your mistake. Be patient: slow, spinny loops and changes of pace before you hit through.', because: '{opp} likes to block and wait.' }),
  P({ id: 'impatient-grind', kind: 'do', topic: 'temper', base: 3.7, when: 'opp.temper.impatient', src: ['hodges-quicker'],
    text: 'Impatient opponent: keep the ball deep and in play, change the pace, and give no easy balls.', because: '{opp} goes for winners early.' }),
  P({ id: 'nervous-attack', kind: 'do', topic: 'temper-pressure', base: 3.6, when: 'opp.temper.nervous', src: ['hodges-nervous'],
    text: 'On big points they get tight. Keep attacking, and use your best serve and whatever worked earlier.', because: '{opp} gets nervous on big points.' }),
  P({ id: 'adjuster-vary', kind: 'do', topic: 'temper-adjust', base: 3.6, when: 'opp.temper.adjuster', src: ['hodges-first-game', 'hodges-no-change'],
    text: 'They adjust quickly, so vary your serves and patterns more and switch before they settle.', because: '{opp} adapts to repeated tactics.' }),
  P({ id: 'keep-winning-tactic', kind: 'do', topic: 'temper-adjust', base: 3.1, universal: true, excludes: 'opp.temper.adjuster', src: ['hodges-no-change'],
    text: 'If a tactic is winning, keep it until they visibly adjust. Intermediates change too early.', because: 'Changing a winning tactic gives the opponent a free reset.' }),
  P({ id: 'pusher-no-push', kind: 'avoid', topic: 'pusher', base: 3.8, when: 'opp.style.pusher', src: ['lodziak-top10', 'hodges-pusher'],
    text: 'Don\'t try to out-push a pusher. Open with topspin; they handle topspin rallies poorly.', because: '{opp} is a pusher.' }),
  P({ id: 'pusher-topspin-serve', kind: 'do', topic: 'pusher-serve', base: 3.5, when: 'opp.style.pusher', src: ['lodziak-top10'],
    text: 'All-backspin serves invite push rallies. Serve topspin or side-topspin.', because: '{opp} wants to push.' }),
  P({ id: 'fast-attacker-deep', kind: 'do', topic: 'fastattacker', base: 3.5, src: ['hodges-quicker'],
    when: { any: ['opp.style.fhAttacker', { all: ['opp.style.looper', 'opp.mob.fast'] }] },
    text: 'Against a quick attacker: mostly deep balls, half a step back, aimed at the middle. An occasional short ball breaks their rhythm.',
    because: '{opp} is a quick attacker.', target: ['opp.L.MID'] }),

  // ---------- level ----------
  P({ id: 'stronger-free', kind: 'do', topic: 'level', base: 3.5, when: 'opp.lvl.stronger', src: ['lodziak-underestimate', 'ps-weaker'],
    text: 'They\'re stronger. Play free and aggressive, because you have nothing to lose, and use your best serves early.', because: '{opp} is rated above you.' }),
  P({ id: 'weaker-70', kind: 'do', topic: 'level', base: 3.6, when: 'opp.lvl.weaker', src: ['lodziak-top10', 'ps-weaker'],
    text: 'They\'re weaker. Play at about 70% power, keep it on the table, and make them win the point.', because: '{opp} is rated below you.' }),

  // ---------- me ----------
  P({ id: 'me-serve-attack', kind: 'do', topic: 'me-3rd', base: 3.4, when: { any: ['me.strong.fhLoopBs', 'me.strong.bhLoopBs'] }, src: ['hodges-5ball', 'zhou2022'],
    text: 'Serve and attack: you have a strong opening loop, so plan the 3rd ball before you serve.',
    because: 'Your opening loop is a strength. The 3rd ball wins about 22% of points at elite level.' }),
  P({ id: 'me-slow-step-back', kind: 'do', topic: 'me-position', base: 3.4, when: 'me.mob.slow', src: ['hodges-quicker'],
    text: 'Your feet are slower. Stand half a step back, use shorter strokes, and cover the middle with your backhand.', because: 'You rated your mobility as slow.' }),

  // ---------- universal ----------
  P({ id: 'u-vary-receive', kind: 'do', topic: 'u-receive', base: 3.1, universal: true, src: ['hodges-receive-mistakes'],
    text: 'Vary your receive between short, long and flick, so the server can\'t predict it.', because: 'Predictable receive is the #1 receiving mistake.' }),
  P({ id: 'u-test-early', kind: 'do', topic: 'u-first-game', base: 3.1, universal: true, src: ['hodges-first-game'],
    text: 'In the first game, test their receive with short, long and no-spin serves, and note what they struggle with.', because: 'Early information shapes the rest of the match.' }),
  P({ id: 'u-placement', kind: 'do', topic: 'u-placement', base: 3.0, universal: true, src: ['hodges-5placements', 'hodges-wide-angles'],
    text: 'Placement beats power. Wide FH, wide BH and the elbow are the three targets.', because: 'Placement creates errors without risk.',
    target: ['opp.L.FH', 'opp.L.BH', 'opp.L.MID'] }),
  P({ id: 'u-crosscourt', kind: 'avoid', topic: 'u-crosscourt', base: 2.9, universal: true, src: ['hodges-wide-angles'],
    text: 'Don\'t go crosscourt every time. The elbow and the wide forehand are often better targets.', because: 'Club players go crosscourt too often.' }),
  P({ id: 'u-recover', kind: 'do', topic: 'u-recover', base: 2.9, universal: true, src: ['hodges-positioning'],
    text: 'Recover after every shot, shading toward the angle you just gave them.', because: 'Your placement decides where their return can go.' }),
  P({ id: 'u-5th-ball', kind: 'do', topic: 'u-5ball', base: 3.0, universal: true, src: ['mcafee-5ball', 'hodges-5ball'],
    text: 'Plan the 5th ball: a slow, deep 3rd-ball loop, then finish on the 5th. Most points end by stroke 5.', because: 'About 80% of points end within 5 strokes.' }),
  P({ id: 'u-timeout', kind: 'do', topic: 'u-timeout', base: 2.8, universal: true, src: ['hodges-timeout', 'lodziak-deciding'],
    text: 'Take your time-out while the game is still close, not in desperation.', because: 'A time-out is most useful before the game slips away.' }),
];
