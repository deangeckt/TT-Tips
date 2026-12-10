import type { Pattern } from '../../engine/types.ts';
import { me, opp, t } from '../dsl.ts';

export const RALLY_PATTERNS: Pattern[] = [
  {
    id: 'ral-elbow-corner', kind: 'rally', title: 'Elbow first, then the corner',
    summary: 'Loop deep into the crossover point; the cramped block opens a corner. This was the best 3-ball sequence in elite data (68%).',
    tags: ['rally', 'elbow', 'switch'], skills: ['fhRally', 'bhRally', 'footwork'],
    difficulty: 2, base: 3.4, src: ['zhou2022', 'hodges-5placements', 'hodges-same-spot'],
    zhou: { seq: 'loop LM → block → loop LB', rate: 0.684 },
    terms: [
      t('opp.zoneWeak.MID', 1, 'You marked {opp}\'s elbow as a weak zone.'),
      t('opp.mob.slow', 0.8, '{opp} has slow feet: the elbow forces a decision they can\'t make in time.'),
      t('opp.height.tall', 0.6, 'Tall players are most vulnerable at the elbow.', 'hodges-tall-short'),
      t('opp.style.blocker', 0.6, 'Close blockers get jammed at the crossover.', 'horscroft-lp'),
      t('opp.style.looper', 0.4, 'Fast blocks and loops to the elbow trouble two-wing loopers.'),
    ],
    root: me('m1', 'loop', 'top', 'med', 'opp.L.MID', 'Loop deep into the elbow: {to}.', {
      next: [
        opp('o1', 'block', 'top', 'med', 'me.L.BH', 'They block, cramped, to {to}.', {
          p: 3.4,
          next: [me('m2', 'loop', 'heavyTop', 'fast', 'opp.L.$openLane', 'Finish to {to}. The elbow ball pulled them to the middle, so this corner is open.')],
        }),
        opp('o1b', 'counter', 'top', 'fast', 'me.L.FH', 'They counter to {to}.', {
          next: [me('m2b', 'counter', 'top', 'fast', 'opp.L.MID', 'Back to the elbow, {to}. They expect the corner, so the same spot again catches them moving.')],
        }),
      ],
    }),
  },
  {
    id: 'ral-wide-fh-then-bh', kind: 'rally', title: 'Wide forehand, then the backhand',
    summary: 'Pull them wide to the forehand first so they can\'t step around, then attack the open backhand.',
    tags: ['rally', 'wideFH', 'switch', 'pin'], skills: ['fhRally', 'bhRally'],
    excludes: 'opp.strongFH', // a wide first ball to a forehand weapon is a gift
    difficulty: 2, base: 3.0, src: ['hodges-5placements', 'hodges-tall-short', 'xiao-penhold'],
    terms: [
      t('opp.weakBH', 1.2, '{opp}\'s backhand is weak: go wide FH once so they can\'t hide it.', 'hodges-5placements'),
      t('opp.mob.slow', 1, '{opp} moves slowly side to side.'),
      t('opp.grip.pen', 0.6, 'Penholders cover the wide backhand poorly after a wide forehand.', 'xiao-penhold'),
      t('opp.height.short', 0.6, 'Shorter players struggle with wide angles.', 'hodges-tall-short'),
    ],
    root: me('m1', 'loop', 'top', 'med', 'opp.L.FH', 'Loop wide to their forehand first: {to}.', {
      next: [opp('o1', 'loop', 'top', 'med', 'me.L.BH', 'They return from the wide forehand to {to}.', {
        next: [me('m2', 'loop', 'top', 'fast', 'opp.L.BH', 'Now attack the wide backhand, {to}. They can\'t step around in time.')],
      })],
    }),
  },
  {
    id: 'ral-pin-weak', kind: 'rally', title: 'Pin the weak side, switch once',
    summary: 'Keep playing into the weak side; switch once to the open side so they can\'t lean, then come back.',
    tags: ['rally', 'pin', 'weakSide'], skills: ['bhRally', 'fhRally'],
    difficulty: 1, base: 3.1, src: ['hodges-5placements', 'xiao-penhold', 'hodges-same-spot'],
    requires: { any: ['opp.weakBH', 'opp.weakFH', 'opp.zoneWeak.BH', 'opp.zoneWeak.FH'] },
    terms: [
      t('opp.weakBH', 0.8, '{opp}\'s backhand is the weak wing.'),
      t('opp.weakFH', 0.8, '{opp}\'s forehand is the weak wing.'),
      t('opp.mob.fast', -0.5, '{opp} moves well, so they may cover the weak side.'),
    ],
    root: me('m1', 'loop', 'top', 'med', 'opp.L.$weakLane', 'Pin them on the weak side: {to}.', {
      next: [opp('o1', 'block', 'top', 'med', 'me.L.MID', 'A weak return comes to {to}.', {
        next: [me('m2', 'loop', 'top', 'med', 'opp.L.$openLane', 'Go once to the open side, {to}, so they can\'t lean.', {
          next: [opp('o2', 'block', 'top', 'med', 'me.L.BH', 'They scramble it back to {to}.', {
            next: [me('m3', 'loop', 'top', 'fast', 'opp.L.$weakLane', 'Back to the weak side, {to}, for the winner.')],
          })],
        })],
      })],
    }),
  },
  {
    id: 'ral-slow-slow-fast', kind: 'rally', title: 'Slow, slow, fast against the blocker',
    summary: 'Give the blocker no pace to use: two slow, heavy, deep loops, then a sudden fast ball to the other corner.',
    tags: ['rally', 'pace', 'blocker'], skills: ['fhLoopBs', 'fhRally'],
    difficulty: 2, base: 3.2, src: ['letts-blocker', 'xiao-pips', 'lodziak-top10'],
    requires: { any: ['opp.style.blocker', 'opp.style.pipsHitter', 'opp.dist.close', 'opp.temper.blocksBack'] },
    terms: [
      t('opp.style.blocker', 1.2, 'Blockers feed on pace; slow heavy loops give them nothing.', 'letts-blocker'),
      t('opp.temper.blocksBack', 0.9, '{opp} likes to block, so take the pace away.', 'letts-blocker'),
      t('opp.dist.close', 0.5, '{opp} plays close to the table.'),
      t('opp.temper.impatient', 0.4, '{opp} gets impatient with slow balls.'),
    ],
    root: me('m1', 'loop', 'heavyTop', 'slow', 'opp.L.MID', 'Slow, heavy, high-arc loop deep to {to}. A blocker needs your pace, so give them none.', {
      next: [opp('o1', 'block', 'top', 'slow', 'me.L.BH', 'They block it back short-ish to {to}.', {
        next: [me('m2', 'loop', 'heavyTop', 'slow', 'opp.L.BH', 'Another slow, spinny loop to {to}.', {
          next: [opp('o2', 'block', 'top', 'med', 'me.L.MID', 'The block comes to {to}.', {
            next: [me('m3', 'loop', 'top', 'fast', 'opp.L.FH', 'Now change pace: fast to {to}.')],
          })],
        })],
      })],
    }),
  },
  {
    id: 'ral-short-deep', kind: 'rally', title: 'In and out: short, then deep',
    summary: 'Draw them in with a short ball, then loop deep while they are still forward.',
    tags: ['rally', 'depth', 'blocker'], skills: ['shortPush', 'fhLoopBs'],
    difficulty: 2, base: 2.9, src: ['letts-blocker', 'hodges-quicker'],
    terms: [
      t('opp.style.blocker', 1, 'Blockers plant their feet, so move them in and out.', 'letts-blocker'),
      t('opp.temper.blocksBack', 0.6, '{opp} blocks from one spot, so move them in and out.'),
      t('opp.mob.slow', 0.8, '{opp} moves slowly forward and back.'),
      t('opp.dist.far', 0.6, '{opp} plays far back, so short balls drag them in.'),
      t('opp.zoneWeak.S', 0.6, 'You marked {opp}\'s short zones as weak.'),
    ],
    root: me('m1', 'drop', 'back', 'slow', 'opp.S.$weakLane', 'Drop or push short to {to} to draw them in.', {
      next: [opp('o1', 'push', 'back', 'med', 'me.L.BH', 'They push long to {to}.', {
        next: [me('m2', 'loop', 'top', 'fast', 'opp.L.$openLane', 'Loop deep to {to} while they are still forward.', { wing: 'FH', move: 'me.close.BH' })],
      })],
    }),
  },
  {
    id: 'ral-lp-loop-push', kind: 'rally', title: 'Loop, push, attack against long pips',
    summary: 'Alternate loop and push into the long pips: the loop draws backspin, the push draws a float you can kill.',
    tags: ['rally', 'pips', 'loopPush', 'pace'], skills: ['fhLoopBs', 'longPush'],
    difficulty: 2, base: 3.4, src: ['horscroft-lp', 'xiao-pips', 'lodziak-lp-anti'],
    requires: 'opp.lpAny',
    terms: [
      t('opp.lpAny', 1, 'Long pips reverse your spin: loop draws backspin, push draws a float.', 'horscroft-lp'),
      t('opp.style.blocker', 0.6, '{opp} blocks with the pips close to the table.'),
      t('opp.style.chopper', 0.6, '{opp} chops with the pips.'),
    ],
    root: me('m1', 'loop', 'top', 'med', 'opp.L.$pipsLane', 'Loop to their long pips, {to}.', {
      cue: 'Use medium spin. Don\'t over-spin into pips.',
      next: [opp('o1', 'chop', 'back', 'slow', 'me.L.MID', 'Your topspin comes back as backspin to {to}.', {
        next: [me('m2', 'push', 'back', 'slow', 'opp.L.$pipsLane', 'Push it to the pips, {to}. It will come back as light topspin.', {
          next: [opp('o2', 'push', 'float', 'slow', 'me.L.FH', 'A floaty, light-topspin ball comes to {to}.', {
            next: [me('m3', 'loop', 'top', 'fast', 'opp.L.$invLane', 'Attack hard to {to} or their elbow. Change pace suddenly.')],
          })],
        })],
      })],
    }),
  },
  {
    id: 'ral-chopper-middle', kind: 'rally', title: 'Chopper: middle, wide, then smash the high one',
    summary: 'Slow heavy loops into the middle, vary the spin, and smash the first chop that comes up high.',
    tags: ['rally', 'chopper', 'middle', 'pick'], skills: ['fhLoopBs', 'smash'],
    difficulty: 2, base: 3.4, src: ['hodges-choppers', 'xiao-choppers', 'ett-chopper'],
    requires: 'opp.style.chopper',
    terms: [
      t('opp.style.chopper', 1, 'The middle is the weakest spot for nearly all choppers.', 'hodges-choppers'),
      t('opp.mob.slow', 0.5, 'Slow choppers are also vulnerable at the corners.'),
    ],
    root: me('m1', 'loop', 'heavyTop', 'slow', 'opp.L.MID', 'Slow, heavy loop into the middle, {to}.', {
      next: [opp('o1', 'chop', 'heavyBack', 'slow', 'me.L.BH', 'A heavy chop comes to {to}.', {
        next: [me('m2', 'loop', 'top', 'med', 'opp.L.FH', 'Loop again wide to {to}, lifting more.', {
          wing: 'FH', move: 'me.mid.BH',
          next: [opp('o2', 'chop', 'back', 'slow', 'me.L.MID', 'A higher chop floats to {to}.', {
            next: [me('m3', 'smash', 'top', 'fast', 'opp.L.MID', 'When a chop comes up high: smash it hard into the middle, {to}.')],
          })],
        })],
      })],
    }),
  },
  {
    id: 'ral-chopper-dummy', kind: 'rally', title: 'Dummy loop against the chopper',
    summary: 'A heavy loop, then a dummy (no-spin) loop with the same big motion. Their chop floats up; kill it.',
    tags: ['rally', 'chopper', 'dummy', 'deception'], skills: ['fhLoopBs', 'smash'],
    difficulty: 3, base: 3.5, src: ['hodges-dummy', 'ett-chopper'],
    requires: 'opp.style.chopper',
    terms: [
      t('opp.style.chopper', 0.8, 'Choppers live on reading your spin; a dummy loop exploits that.', 'hodges-dummy'),
      t('me.lvl.advanced', 0.6, 'You can disguise spin variation.'),
      t('opp.lvl.weaker', 0.3, 'Weaker choppers misread dummy loops.'),
    ],
    root: me('m1', 'loop', 'heavyTop', 'slow', 'opp.L.BH', 'Heavy loop to {to}.', {
      next: [opp('o1', 'chop', 'heavyBack', 'slow', 'me.L.FH', 'A heavy chop comes back to {to}.', {
        next: [me('m2', 'loop', 'none', 'slow', 'opp.L.MID', 'DUMMY loop to {to}: a big loop motion with almost no spin, so they misread it and chop it back high.', {
          next: [opp('o2', 'chop', 'float', 'slow', 'me.L.MID', 'Their chop floats up to {to}.', {
            next: [me('m3', 'smash', 'top', 'fast', 'opp.L.$openLane', 'Kill it to {to}.')],
          })],
        })],
      })],
    }),
  },
  {
    id: 'ral-hokey-pokey', kind: 'rally', title: 'The "hokey-pokey" fake',
    summary: 'Fake a step-around after your push. The accurate pusher switches to your forehand, where you are ready to loop.',
    tags: ['rally', 'pusher', 'deception', 'fhLoop'], skills: ['fhLoopBs', 'longPush', 'footwork'],
    difficulty: 2, base: 3.1, src: ['hodges-pusher'],
    requires: 'opp.style.pusher',
    terms: [
      t('opp.style.pusher', 1.3, '{opp} is an accurate pusher who reads your position.', 'hodges-pusher'),
      t('opp.lvl.weaker', 0.3, 'Weaker players fall for movement fakes.'),
    ],
    root: me('m1', 'push', 'back', 'med', 'opp.L.BH', 'Push to {to}, then visibly fake a step-around toward your backhand corner.', {
      move: 'me.close.BH',
      next: [opp('o1', 'push', 'back', 'med', 'me.L.FH', 'They switch their push to your forehand, {to}.', {
        next: [me('m2', 'loop', 'top', 'med', 'opp.L.MID', 'You were ready for it: FH loop to {to}.', { wing: 'FH', move: 'me.close.FH' })],
      })],
    }),
  },
  {
    id: 'ral-open-topspin', kind: 'rally', title: 'Three steady topspins',
    summary: 'Don\'t out-push a pusher. Open with a safe loop and keep the topspin coming; three strong topspins usually win.',
    tags: ['rally', 'topspin', 'consistency'], skills: ['fhLoopBs', 'fhRally'],
    difficulty: 1, base: 2.6, src: ['lodziak-top10', 'hodges-pusher'],
    requires: { any: ['opp.style.pusher', 'opp.weak.fhRally', 'opp.weak.bhRally', 'opp.recvPassive'] },
    excludes: 'opp.style.chopper',
    terms: [
      t('opp.style.pusher', 1.5, 'Most pushers handle topspin rallies poorly.', 'lodziak-top10'),
      t('opp.weak.bhRally', 0.6, '{opp} is weak in BH topspin rallies.'),
      t('opp.weak.fhRally', 0.6, '{opp} is weak in FH topspin rallies.'),
      t('opp.lvl.weaker', 0.4, 'Against weaker players, play at about 70% power and keep it on the table.', 'lodziak-top10'),
    ],
    root: me('m1', 'loop', 'top', 'slow', 'opp.L.MID', 'Open with a steady, safe loop to {to}. Making the opener matters more than power.', {
      next: [opp('o1', 'block', 'top', 'slow', 'me.L.BH', 'They block or pat it to {to}.', {
        next: [me('m2', 'loop', 'top', 'med', 'opp.L.$weakLane', 'Second topspin to {to}.', {
          next: [opp('o2', 'block', 'top', 'med', 'me.L.MID', 'Another weak block to {to}.', {
            next: [me('m3', 'loop', 'top', 'fast', 'opp.L.$openLane', 'Third topspin to {to}. Three strong topspins usually win the point.')],
          })],
        })],
      })],
    }),
  },
  {
    id: 'ral-bh-cross-wide-fh', kind: 'rally', title: 'Backhand crosscourt to the wide forehand',
    summary: '{hands}: your backhand crosscourt lands on their wide forehand. Aim outside the corner, then switch.',
    tags: ['rally', 'lefty', 'wideFH', 'bhAttack'], skills: ['bhRally'],
    difficulty: 2, base: 3.1, src: ['xiao-lefty', 'lodziak-lefty', 'horscroft-lefty'],
    requires: 'pair.oppHand',
    terms: [
      t('pair.oppHand', 1.2, 'Against {oppHand}, attacking their wide forehand from your backhand side is the core tactic.', 'xiao-lefty'),
      t('me.strong.bhRally', 0.8, 'Your backhand is a strength in rallies.'),
      t('opp.weakFH', 0.6, '{opp}\'s forehand is the weaker wing.'),
    ],
    root: me('m1', 'loop', 'top', 'med', 'opp.L.FH', 'Backhand {dir} to their WIDE forehand, {to}. Aim outside the corner.', {
      wing: 'BH',
      next: [opp('o1', 'loop', 'top', 'med', 'me.L.BH', 'They counter {dir} to {to}.', {
        next: [me('m2', 'loop', 'top', 'fast', 'opp.L.BH', 'Switch {dir} to {to}.', { wing: 'BH' })],
      })],
    }),
  },
  {
    id: 'ral-deep-grind', kind: 'rally', title: 'Grind: deep, low, one more ball',
    summary: 'Against an impatient hitter, keep everything deep and low. Give no easy balls and let them force low-percentage shots.',
    tags: ['rally', 'consistency', 'deep'], skills: ['bhBlock', 'fhBlock', 'longPush'],
    difficulty: 1, base: 2.8, src: ['hodges-quicker', 'hodges-big-shot'],
    requires: { any: ['opp.temper.impatient', 'opp.style.fhAttacker'] },
    terms: [
      t('opp.temper.impatient', 1.5, '{opp} is impatient: deep, steady balls invite low-percentage shots.', 'hodges-quicker'),
      t('opp.style.fhAttacker', 0.5, '{opp} wants one big forehand; deny it with depth.'),
      t('me.temper.steady', 0.6, 'You are a steady player: this plays to your nature.'),
    ],
    root: me('m1', 'block', 'top', 'med', 'opp.L.MID', 'Keep it deep and low to {to}, so they get no easy ball to attack.', {
      wing: 'BH',
      next: [opp('o1', 'loop', 'top', 'fast', 'me.L.BH', 'They go for a big shot to {to}.', {
        next: [me('m2', 'block', 'top', 'med', 'opp.L.$openLane', 'Block it deep to {to}. Make them hit one more ball.')],
      })],
    }),
  },
  {
    id: 'ral-sp-deep-spin', kind: 'rally', title: 'Deep heavy spin against short pips',
    summary: 'Short pips can\'t smash deep heavy loops consistently. Loop deep, stay close, and attack the elbow.',
    tags: ['rally', 'pips', 'sp', 'deep'], skills: ['fhLoopBs', 'fhRally'],
    difficulty: 2, base: 3.1, src: ['hodges-sp', 'xiao-pips', 'pingskills-sp'],
    requires: 'opp.spAny',
    terms: [
      t('opp.spAny', 1, 'Short pips can\'t smash deep heavy loops consistently.', 'hodges-sp'),
      t('opp.style.pipsHitter', 0.6, 'Flat hitters are rushed at the elbow.'),
    ],
    root: me('m1', 'loop', 'heavyTop', 'slow', 'opp.L.FH', 'Heavy deep loop to {to}.', {
      next: [opp('o1', 'block', 'top', 'med', 'me.L.MID', 'They block it short-ish to {to}.', {
        next: [me('m2', 'loop', 'top', 'fast', 'opp.L.MID', 'Stay close and loop to the elbow, {to}.')],
      })],
    }),
  },
  {
    id: 'ral-angle-middle', kind: 'rally', title: 'Big angle, then the middle',
    summary: 'A short-angled topspin pulls them off the table sideways. The next ball into the middle finds them out of position.',
    tags: ['rally', 'angle', 'middle'], skills: ['fhRally', 'bhRally'],
    difficulty: 3, base: 3.0, src: ['hodges-wide-angles', 'hodges-5placements'],
    terms: [
      t('opp.height.short', 1.3, 'Shorter players struggle with wide angles.', 'hodges-tall-short'),
      t('opp.mob.slow', 0.8, '{opp} recovers slowly from wide balls.'),
      t('me.lvl.advanced', 0.4, 'You have the control for short angles.'),
      t('opp.dist.close', 0.5, '{opp} stands close, so a short angle pulls them sideways off the table.'),
    ],
    root: me('m1', 'loop', 'top', 'med', 'opp.HL.$openLane', 'Short-angled topspin wide to {to}, to pull them off the table sideways.', {
      next: [opp('o1', 'block', 'top', 'med', 'me.L.MID', 'They stretch and return to {to}.', {
        next: [me('m2', 'loop', 'top', 'fast', 'opp.L.MID', 'Now hit the middle, {to}. They are out of position.')],
      })],
    }),
  },
  {
    id: 'ral-line-switch', kind: 'rally', title: 'Crosscourt, then a late switch down the line',
    summary: 'Let them settle into crosscourt, then change direction late off a ball you can attack firmly.',
    tags: ['rally', 'line', 'switch', 'crosscourt'], skills: ['fhRally', 'bhRally'],
    difficulty: 2, base: 2.9, src: ['hodges-down-line', 'ps-direction'],
    terms: [
      t('opp.style.looper', 0.5, 'Loopers lean into crosscourt rallies.'),
      t('opp.mob.slow', 0.6, '{opp} reacts slowly to direction changes.'),
      t('me.lvl.advanced', 0.4, 'You can change direction late.'),
      t('opp.weakFH', 0.8, 'The late switch lands on their weaker forehand.'),
    ],
    root: me('m1', 'loop', 'top', 'med', 'opp.L.BH', 'Rally to {to} and let them settle into it.', {
      wing: 'BH',
      next: [opp('o1', 'loop', 'top', 'med', 'me.L.BH', 'They return {dir} to {to}.', {
        next: [me('m2', 'loop', 'top', 'fast', 'opp.L.FH', 'Switch late, {dir}, to {to}. Change direction off a ball you can attack firmly.', { wing: 'BH' })],
      })],
    }),
  },
  {
    id: 'ral-anti-push-kill', kind: 'rally', title: 'Heavy push to the anti, kill the dead ball',
    summary: 'A fast, heavy push into the anti side comes back as a weak, dead ball. Kill it to the other side.',
    tags: ['rally', 'anti', 'pushKill'], skills: ['longPush', 'smash'],
    difficulty: 1, base: 3.3, src: ['ps-anti', 'letts-anti', 'lodziak-lp-anti'],
    requires: 'opp.antiAny',
    terms: [t('opp.antiAny', 1, 'Anti can\'t attack a heavy push; it comes back dead and high.', 'ps-anti')],
    root: me('m1', 'push', 'heavyBack', 'fast', 'opp.L.$pipsLane', 'Fast, heavy push to the anti side, {to}.', {
      next: [opp('o1', 'block', 'float', 'slow', 'me.L.MID', 'A weak, dead ball comes back to {to}.', {
        next: [me('m2', 'smash', 'top', 'fast', 'opp.L.$invLane', 'Kill it to {to}.')],
      })],
    }),
  },
];
