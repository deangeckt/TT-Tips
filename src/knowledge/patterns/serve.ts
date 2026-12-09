import type { Pattern } from '../../engine/types.ts';
import { me, opp, t } from '../dsl.ts';

const NOSPIN_VS_ODD = {
  when: 'opp.oddAny' as const,
  value: 'none',
  why: 'serve no-spin: long pips/anti return your spin reversed, so give them none',
};

export const SERVE_PATTERNS: Pattern[] = [
  {
    id: 'srv-short-mid-3rd', kind: 'serve', title: 'Short to the middle, attack the long push',
    summary: 'Short serve to the elbow takes away both angles; loop the long push to the elbow, then finish to a corner.',
    tags: ['shortServe', 'serveMid', '3rdBall', 'fhLoop', 'elbow'], skills: ['serve', 'fhLoopBs', 'footwork'],
    difficulty: 2, base: 3.3, src: ['zhou2022', 'hodges-stop-3rd', 'hodges-where-short', 'mulloy'],
    zhou: { seq: 'serve SM → push LM → topspin', rate: 0.523 },
    slots: { spin: { rules: [NOSPIN_VS_ODD], default: 'back' } },
    terms: [
      t('me.strong.fhLoopBs', 1.5, 'Your FH loop vs backspin is a strength, so their long push is your ball.', 'hodges-stop-3rd'),
      t('opp.recv.pushLong', 1.2, '{opp} usually pushes short serves long: exactly the ball this play wants.'),
      t('opp.weak.longPush', 0.8, '{opp}\'s long push is weak, so the 3rd ball will be attackable.'),
      t('opp.zoneWeak.MID', 0.8, 'You marked {opp}\'s elbow as a weak zone.'),
      t('opp.recv.bhBanana', -1.5, '{opp} banana-flicks short serves to the middle: the worst serve sequence in elite data (38%).', 'zhou2022'),
      t('me.strong.serve', 0.5, 'Your serve is a strength.'),
      t('opp.temper.attacksFirst', 0.6, '{opp} wants to attack first: a short, low serve gives them nothing to open on.', 'hodges-stop-3rd'),
    ],
    root: me('s1', 'serve', '$spin', 'slow', 'opp.S.MID',
      'Serve short {spin} to {to}. Keep it low, so the 2nd bounce stays on the table.',
      {
        cue: 'Same motion for backspin and no-spin.',
        next: [
          opp('o1', 'push', 'back', 'med', 'me.L.BH', 'They push long to {to}.', {
            p: 3.5, pt: [t('opp.recv.pushLong', 1.5, '')],
            next: [me('m2', 'loop', 'top', 'med', 'opp.L.MID', 'Step around and loop to {to}. A slow, spinny opener is enough; you don\'t need power yet.', {
              wing: 'FH', move: 'me.close.BH',
              next: [opp('o2', 'block', 'top', 'med', 'me.L.BH', 'They block or chop it back to {to}.', {
                next: [me('m3', 'loop', 'heavyTop', 'fast', 'opp.L.$openLane', 'Finish to {to}.', { fact: 'Elbow then corner won 68% of points at elite level.' })],
              })],
            })],
          }),
          opp('o1b', 'drop', 'back', 'slow', 'me.S.MID', 'They drop it short to {to}.', {
            p: 2.5, pt: [t('opp.recv.drop', 2, '')],
            next: [me('m2b', 'push', 'heavyBack', 'fast', 'opp.L.BH', 'Push long, fast and heavy to {to}, then get ready to loop.')],
          }),
          opp('o1c', 'banana', 'top', 'fast', 'me.L.BH', 'They banana-flick to {to}.', {
            p: 2, pt: [t('opp.recv.bhBanana', 2.5, '')],
            next: [me('m2c', 'counter', 'top', 'med', 'opp.L.$weakLane', 'Stay close and counter firmly to {to}. Don\'t back off.', { wing: 'BH' })],
          }),
        ],
      }),
  },
  {
    id: 'srv-short-fh-touch', kind: 'serve', title: 'Short to the forehand, punish the drop',
    summary: 'Short serve to the forehand takes away the banana flick; push their short touch long and deep, then attack.',
    tags: ['shortServe', 'serveFH', '3rdBall', 'pushAttack'], skills: ['serve', 'longPush', 'fhLoopBs'],
    difficulty: 2, base: 3.4, src: ['zhou2022', 'hodges-where-short', 'lodziak-serve-combos'],
    zhou: { seq: 'serve SF → touch SM → push', rate: 0.531 },
    slots: { spin: { rules: [NOSPIN_VS_ODD], default: 'sideBack' } },
    terms: [
      t('opp.recv.bhBanana', 1.5, '{opp} likes to banana-flick: a short serve to the FH largely takes that away.', 'hodges-where-short'),
      t('opp.weak.fhFlick', 1, '{opp}\'s FH flick is weak, so they will touch or push.'),
      t('opp.recv.drop', 0.6, '{opp} drops short: touch-short then a long push was the best serve tactic in elite data (53%).', 'zhou2022'),
      t('opp.zoneWeak.FH', 0.6, 'You marked {opp}\'s forehand side as weak.'),
      t('pair.oppHand', 0.6, 'Opposite-handed: a short pendulum to their FH breaks away from them.', 'xiao-lefty'),
      t('me.strong.longPush', 0.6, 'Your long push is a strength.'),
    ],
    root: me('s1', 'serve', '$spin', 'slow', 'opp.S.FH',
      'Serve short {spin} to {to}, then shade half a step toward your forehand to cover their crosscourt angle.',
      {
        next: [
          opp('o1', 'drop', 'back', 'slow', 'me.S.MID', 'They touch it short to {to}.', {
            p: 3, pt: [t('opp.recv.drop', 2, '')],
            next: [me('m2', 'push', 'heavyBack', 'fast', 'opp.L.BH', 'Push long, fast and heavy, deep to {to}.', {
              next: [opp('o2', 'loop', 'top', 'slow', 'me.L.MID', 'They lift a slow loop to {to}.', {
                next: [me('m3', 'counter', 'top', 'fast', 'opp.L.FH', 'Counter-attack {dir} to {to}.')],
              })],
            })],
          }),
          opp('o1b', 'push', 'back', 'med', 'me.L.BH', 'They push long to {to}.', {
            p: 3, pt: [t('opp.recv.pushLong', 1.5, '')],
            next: [me('m2b', 'loop', 'top', 'med', 'opp.L.MID', 'Loop to {to}, then aim the next ball at their wide backhand.', { wing: 'FH', move: 'me.close.BH' })],
          }),
          opp('o1c', 'flick', 'top', 'fast', 'me.L.FH', 'They flick {dir} to {to}.', {
            p: 2, pt: [t('opp.recv.fhFlick', 2, '')],
            next: [me('m2c', 'counter', 'top', 'med', 'opp.L.$weakLane', 'Counter-loop to {to}.')],
          }),
        ],
      }),
  },
  {
    id: 'srv-long-elbow', kind: 'serve', title: 'Fast long serve at the elbow',
    summary: 'A surprise fast serve into the crossover point jams them. Attack the corner they move away from.',
    tags: ['longServe', 'elbow', 'surprise'], skills: ['serve', 'fhRally', 'bhBlock'],
    difficulty: 2, base: 2.6, src: ['hodges-when-long', 'hodges-fast-serves', 'ps-elbow-serve'],
    slots: { spin: { rules: [NOSPIN_VS_ODD], default: 'sideTop' } },
    terms: [
      t('opp.dist.close', 0.8, '{opp} crowds the table, so long serves catch them out.', 'hodges-when-long'),
      t('opp.recvAggressive', 0.8, '{opp} leans in looking for short serves to flick.', 'hodges-serve-receivers'),
      t('opp.mob.slow', 1.2, '{opp} has slow feet: a fast serve at the elbow forces a cramped return.'),
      t('opp.height.tall', 0.8, 'Tall players are most vulnerable at the elbow.', 'hodges-tall-short'),
      t('me.serve.longFastMID', 1, 'Fast serves to the elbow are in your repertoire.'),
      t('opp.style.looper', -1, 'Strong loopers love long serves.', 'hodges-serve-mistakes'),
      t('opp.style.fhAttacker', -0.8, 'FH attackers step around long serves and attack.'),
    ],
    root: me('s1', 'serve', '$spin', 'fast', 'opp.L.MID', 'Serve fast and long, {spin}, right at {to}.', {
      cue: 'Use it 2–3 times a game as a surprise.',
      next: [
        opp('o1', 'block', 'top', 'med', 'me.L.MID', 'They return a cramped block to {to}.', {
          p: 3.3, pt: [t('opp.mob.slow', 1, '')],
          next: [me('m2', 'loop', 'top', 'fast', 'opp.L.$openLane', 'Attack the corner they moved away from: {to}.')],
        }),
        opp('o1b', 'loop', 'top', 'med', 'me.L.BH', 'They loop it to {to}.', {
          p: 2.8, pt: [t('opp.style.looper', 1.5, '')],
          next: [me('m2b', 'block', 'top', 'med', 'opp.L.FH', 'Block firmly {dir} to {to}, then recover.', { wing: 'BH' })],
        }),
      ],
    }),
  },
  {
    id: 'srv-halflong-back', kind: 'serve', title: 'Half-long backspin: make them hesitate',
    summary: 'A half-long serve lands its second bounce on their end line. Too short to loop comfortably, too long to touch short.',
    tags: ['halfLongServe', 'backspin', '3rdBall'], skills: ['serve', 'fhLoopBs'],
    difficulty: 3, base: 2.9, src: ['hodges-depth', 'hodges-serve-receivers'],
    terms: [
      t('opp.style.looper', 1.2, '{opp} loops long serves well; half-long makes them hesitate between loop and push.', 'hodges-depth'),
      t('opp.style.fhAttacker', 1, '{opp} is a forehand attacker who waits for long balls.'),
      t('me.serve.halfLong', 1.2, 'Half-long serves are in your repertoire.'),
      t('me.lvl.advanced', 0.5, 'You have the touch to control half-long length.'),
      t('me.lvl.beginner', -0.8, 'Half-long length is hard to control early on.'),
    ],
    root: me('s1', 'serve', 'heavyBack', 'slow', 'opp.HL.$weakLane',
      'Serve half-long heavy backspin to {to}. The 2nd bounce should land right on their end line.', {
        cue: 'They can neither loop it comfortably nor drop it short.',
        next: [
          opp('o1', 'push', 'back', 'med', 'me.L.BH', 'They push it to {to}.', {
            p: 3.3,
            next: [me('m2', 'loop', 'top', 'med', 'opp.L.MID', 'Loop to {to}.', { wing: 'FH', move: 'me.close.BH' })],
          }),
          opp('o1b', 'loop', 'top', 'slow', 'me.L.FH', 'They lift a slow, table-limited loop to {to}.', {
            p: 2.8, pt: [t('opp.style.looper', 1, '')],
            next: [me('m2b', 'counter', 'top', 'fast', 'opp.L.$openLane', 'Counter-loop {dir} to {to}. Their loop is slow, so you have time to hit it hard.')],
          }),
        ],
      }),
  },
  {
    id: 'srv-short-bh-bhattack', kind: 'serve', title: 'Short to the backhand, backhand opener',
    summary: 'Serve short to their backhand: no angle into your wide forehand, and their crosscourt push comes to your BH loop.',
    tags: ['shortServe', 'serveBH', 'bhAttack', '3rdBall'], skills: ['serve', 'bhLoopBs'],
    difficulty: 2, base: 2.8, src: ['hodges-where-short', 'grycan2023'],
    terms: [
      t('me.strong.bhLoopBs', 1.5, 'Your BH loop vs backspin is strong: their crosscourt push comes right to it.'),
      t('me.strong.bhRally', 0.8, 'Your backhand is a strength in rallies.', 'grycan2023'),
      t('opp.weak.longPush', 0.6, '{opp}\'s long push is weak.'),
      t('opp.zoneWeak.BH', 0.6, 'You marked {opp}\'s backhand side as weak.'),
    ],
    root: me('s1', 'serve', 'back', 'slow', 'opp.S.BH',
      'Serve short backspin to {to}. There is no angle into your wide FH, so you can shade toward your backhand.', {
        next: [
          opp('o1', 'push', 'back', 'med', 'me.L.BH', 'They push crosscourt to {to}.', {
            p: 3.5,
            next: [me('m2', 'loop', 'top', 'med', 'opp.L.$weakLane', 'Backhand loop to {to}.', { wing: 'BH' })],
          }),
          opp('o1b', 'drop', 'back', 'slow', 'me.S.BH', 'They drop it short to {to}.', {
            p: 2.6, pt: [t('opp.recv.drop', 1.5, '')],
            next: [me('m2b', 'banana', 'top', 'fast', 'opp.L.$weakLane', 'BH flick to {to}.', { wing: 'BH' })],
          }),
        ],
      }),
  },
  {
    id: 'srv-nospin-fake', kind: 'serve', title: 'Disguised no-spin: kill the floater',
    summary: 'Serve no-spin with your backspin motion. Passive receivers push it up, and you kill the 3rd ball.',
    tags: ['shortServe', 'noSpin', 'deception', '3rdBall', 'smash'], skills: ['serve', 'smash', 'fhLoopBs'],
    difficulty: 2, base: 2.9, src: ['hodges-serve-receivers', 'hodges-serve-mistakes', 'lodziak-serve-combos'],
    slots: {
      t: { rules: [{ when: 'opp.recv.bhBanana', value: 'FH', why: 'serve to their forehand, away from the banana flick' }], default: 'MID' },
    },
    terms: [
      t('opp.style.pusher', 1.5, 'Passive pushers float a disguised no-spin serve.', 'hodges-serve-receivers'),
      t('opp.recvPassive', 1, '{opp} receives short serves passively.'),
      t('opp.lvl.weaker', 0.6, 'Weaker players misread no-spin more often.'),
      t('opp.weak.shortPush', 0.6, '{opp}\'s push control is weak.'),
      t('me.serve.shortNo', 1.2, 'Short no-spin serves are in your repertoire.'),
      t('me.serve.shortBack', 0.5, 'You have a backspin serve to disguise it with.'),
      t('opp.oddAny', -1, 'Long pips/anti returns no-spin as no-spin. The disguise is wasted.'),
    ],
    root: me('s1', 'serve', 'none', 'slow', 'opp.S.$t',
      'Serve short NO-spin to {to} with your backspin motion: exaggerate the chop, then just brush the ball.', {
        cue: 'Keep it very low. A high no-spin serve gets punished.',
        next: [
          opp('o1', 'push', 'float', 'slow', 'me.L.MID', 'Their push floats up toward {to}.', {
            p: 3.4, pt: [t('opp.style.pusher', 1, '')],
            next: [me('m2', 'smash', 'top', 'fast', 'opp.L.$openLane', 'Attack it hard: drive or kill-loop to {to}.', { wing: 'FH' })],
          }),
          opp('o1b', 'push', 'back', 'med', 'me.L.BH', 'They read it and push long to {to}.', {
            p: 2.8,
            next: [me('m2b', 'loop', 'top', 'med', 'opp.L.MID', 'Loop to {to}. Next point, serve real heavy backspin with the same motion.', { wing: 'FH', move: 'me.close.BH' })],
          }),
        ],
      }),
  },
  {
    id: 'srv-long-fast-weak', kind: 'serve', title: 'Fast long serve to the weak side',
    summary: 'A fast breaking serve deep to their weak side, then hit the same spot again.',
    tags: ['longServe', 'surprise', 'pin'], skills: ['serve', 'fhRally'],
    difficulty: 1, base: 2.6, src: ['lodziak-serve-combos', 'hodges-same-spot', 'lodziak-top10'],
    terms: [
      t('opp.zoneWeak.L', 1.2, 'You marked {opp}\'s deep zones as weak.'),
      t('opp.weakBH', 0.6, '{opp}\'s backhand is the weaker wing.'),
      t('opp.recvAggressive', 0.8, '{opp} leans in for short serves.'),
      t('me.serve.longFastBH', 1.2, 'Fast long serves are in your repertoire.'),
      t('opp.style.looper', -1, 'Loopers attack long serves.', 'hodges-serve-mistakes'),
    ],
    root: me('s1', 'serve', 'sideTop', 'fast', 'opp.L.$weakLane', 'Serve fast and long to {to}, with sidespin breaking away from them.', {
      cue: 'Mix it with a short backspin serve to their forehand.',
      next: [
        opp('o1', 'block', 'top', 'med', 'me.L.MID', 'They block or chop it back to {to}.', {
          p: 3.2,
          next: [me('m2', 'loop', 'top', 'fast', 'opp.L.$weakLane', 'Follow up to the same spot: {to}.')],
        }),
        opp('o1b', 'loop', 'top', 'fast', 'me.L.BH', 'They attack it to {to}.', {
          p: 2.6, pt: [t('opp.strongBH', 1, '')],
          next: [me('m2b', 'block', 'top', 'med', 'opp.L.MID', 'Block to {to} and reset.', { wing: 'BH' })],
        }),
      ],
    }),
  },
  {
    id: 'srv-lp-deep-nospin', kind: 'serve', title: 'Deep no-spin to the pips, loop the float',
    summary: 'Long pips return your spin reversed. Serve deep with little spin to the pips side and loop the floaty return.',
    tags: ['longServe', 'noSpin', 'pips', '3rdBall'], skills: ['serve', 'fhLoopBs'],
    difficulty: 2, base: 3.2, src: ['xiao-pips', 'horscroft-lp', 'ps-anti', 'lodziak-lp-anti'],
    requires: 'opp.oddAny',
    slots: {
      spin: { rules: [{ when: 'opp.antiAny', value: 'back', why: 'serve backspin: into anti it comes back as attackable topspin' }], default: 'none' },
    },
    terms: [
      t('opp.lpAny', 1.2, 'Long pips return your spin reversed: little spin in means an easy float back.', 'xiao-pips', 'horscroft-lp'),
      t('opp.antiAny', 1, 'Anti can hardly attack deep serves.', 'ps-anti'),
      t('opp.style.blocker', 0.5, '{opp} blocks with the pips: give them nothing to block.'),
      t('opp.twiddles', -0.6, '{opp} twiddles: watch which side makes contact.', 'ps-twiddler'),
    ],
    root: me('s1', 'serve', '$spin', 'med', 'opp.L.$pipsLane', 'Serve long {spin} to {to} (their pips side).', {
      cue: 'Keep spin light, because long pips send your spin back to you.',
      next: [
        opp('o1', 'block', 'float', 'slow', 'me.L.MID', 'A floaty, low-spin ball comes back to {to}.', {
          p: 3.5,
          next: [me('m2', 'loop', 'top', 'med', 'opp.L.MID', 'Loop it (don\'t push it!) firmly to {to}.', {
            wing: 'FH',
            next: [opp('o2', 'chop', 'heavyBack', 'slow', 'me.L.BH', 'Your topspin comes back as backspin to {to}.', {
              next: [me('m3', 'push', 'back', 'slow', 'opp.L.$pipsLane', 'Push it back to {to}. Their return will be light topspin you can attack.', { wing: 'BH' })],
            })],
          })],
        }),
        opp('o1b', 'push', 'back', 'slow', 'me.S.MID', 'They chop-block it short to {to}.', {
          p: 2.6,
          next: [me('m2b', 'push', 'none', 'med', 'opp.L.$pipsLane', 'Push deep to {to} and wait for the floater.')],
        }),
      ],
    }),
  },
  {
    id: 'srv-chopper-pullin', kind: 'serve', title: 'Pull the chopper in',
    summary: 'Short serve draws the chopper forward. Slow heavy loop to the middle, then drop short and attack as they lunge in.',
    tags: ['shortServe', 'chopper', 'pullIn', 'middle'], skills: ['serve', 'fhLoopBs', 'shortPush'],
    difficulty: 2, base: 3.4, src: ['xiao-choppers', 'hodges-choppers', 'ett-chopper'],
    requires: 'opp.style.chopper',
    terms: [
      t('opp.style.chopper', 1, 'Choppers hate being pulled in: the first ball after they step in wins the most points.', 'xiao-choppers'),
      t('me.strong.fhLoopBs', 0.8, 'Your FH loop vs backspin can handle their chops.'),
      t('opp.zoneWeak.MID', 0.6, 'You marked {opp}\'s middle as weak.'),
    ],
    root: me('s1', 'serve', 'back', 'slow', 'opp.S.MID', 'Serve short backspin to {to} to pull them in.', {
      next: [
        opp('o1', 'push', 'back', 'slow', 'me.L.BH', 'They push long to {to}.', {
          p: 3.4,
          next: [me('m2', 'loop', 'heavyTop', 'slow', 'opp.L.MID', 'Slow, heavy loop to {to}, because the middle is the chopper\'s weakest spot.', {
            wing: 'FH', move: 'me.close.BH',
            next: [opp('o2', 'chop', 'heavyBack', 'slow', 'me.L.MID', 'A heavy chop comes back to {to}.', {
              next: [me('m3', 'drop', 'back', 'slow', 'opp.S.FH', 'Drop it short to {to}. When they lunge in, attack the middle.', { cue: 'Push several, attack one.' })],
            })],
          })],
        }),
        opp('o1b', 'drop', 'back', 'slow', 'me.S.MID', 'They push it short to {to}.', {
          p: 2.5,
          next: [me('m2b', 'push', 'back', 'fast', 'opp.L.BH', 'Push long and fast to {to}, then loop the next chop.')],
        }),
      ],
    }),
  },
  {
    id: 'srv-penhold-long-bh', kind: 'serve', title: 'Long to the penholder\'s backhand',
    summary: 'Deep balls to the wide backhand force a weak push or a risky step-around; then switch wide to the forehand.',
    tags: ['longServe', 'penhold', 'wideBH', '3rdBall'], skills: ['serve', 'fhLoopBs', 'fhRally'],
    difficulty: 2, base: 3.3, src: ['xiao-penhold', 'horscroft-pen'],
    requires: 'opp.grip.pen',
    terms: [
      t('opp.bh.none', 1, 'Traditional penholders struggle with deep balls to the wide backhand.', 'xiao-penhold'),
      t('opp.weakBH', 0.8, '{opp}\'s backhand is the weaker wing.'),
      t('opp.mob.slow', 0.6, '{opp} moves slowly, so the step-around is costly.'),
    ],
    root: me('s1', 'serve', 'back', 'med', 'opp.L.BH', 'Serve long backspin to {to} to force a push or a step-around.', {
      next: [
        opp('o1', 'push', 'back', 'med', 'me.L.BH', 'They push it to {to}.', {
          p: 3.3,
          next: [me('m2', 'loop', 'top', 'med', 'opp.L.BH', 'Loop to the WIDE backhand {to}.', {
            wing: 'FH', move: 'me.close.BH',
            next: [opp('o2', 'block', 'top', 'med', 'me.L.MID', 'They block to {to}.', {
              next: [me('m3', 'loop', 'top', 'fast', 'opp.L.FH', 'Switch to the wide forehand {to}.')],
            })],
          })],
        }),
        opp('o1b', 'loop', 'top', 'med', 'me.L.FH', 'They step around and FH-attack to {to}.', {
          p: 2.5, pt: [t('opp.mob.fast', 1, '')],
          next: [me('m2b', 'block', 'top', 'fast', 'opp.L.FH', 'Quick block to their wide-open forehand {to}.')],
        }),
      ],
    }),
  },
  {
    id: 'srv-lefty-wide-fh', kind: 'serve', title: 'Pendulum wide to the opposite-hander\'s forehand',
    summary: 'Opposite-handed matchup: a pendulum serve breaks wide to their forehand. Open crosscourt to the wide FH, then switch.',
    tags: ['shortServe', 'lefty', 'wideFH', 'pendulum'], skills: ['serve', 'bhRally', 'fhLoopBs'],
    difficulty: 2, base: 3.1, src: ['xiao-lefty', 'lodziak-lefty', 'fullen-lefty', 'horscroft-lefty'],
    requires: 'pair.oppHand',
    terms: [
      t('pair.oppHand', 1, 'Opposite-handed: your pendulum serve breaks wide to their forehand.', 'xiao-lefty', 'lodziak-lefty'),
      t('me.serve.shortSide', 1, 'Pendulum sidespin serves are in your repertoire.'),
      t('opp.weakFH', 0.6, '{opp}\'s forehand is the weaker wing.'),
    ],
    root: me('s1', 'serve', 'sideBack', 'slow', 'opp.S.FH', 'Serve a short, heavy pendulum to {to}, breaking wide.', {
      next: [
        opp('o1', 'push', 'back', 'med', 'me.L.BH', 'They push long to {to}.', {
          p: 3.3,
          next: [me('m2', 'loop', 'top', 'med', 'opp.L.FH', 'Loop {dir} to their wide forehand {to}.', {
            next: [opp('o2', 'block', 'top', 'med', 'me.L.FH', 'They block {dir} to {to}.', {
              next: [me('m3', 'loop', 'top', 'fast', 'opp.L.BH', 'Switch to their wide backhand {to}.')],
            })],
          })],
        }),
        opp('o1b', 'flick', 'top', 'fast', 'me.L.FH', 'They flick down the line to {to}.', {
          p: 2.4, pt: [t('opp.recv.fhFlick', 1.5, '')],
          next: [me('m2b', 'counter', 'top', 'med', 'opp.L.BH', 'Counter to {to}.')],
        }),
      ],
    }),
  },
  {
    id: 'srv-sp-nospin-fh', kind: 'serve', title: 'Low no-spin to the short-pips hitter',
    summary: 'Short pips can\'t flat-hit a very low no-spin ball. Jam them short, then loop heavy and deep.',
    tags: ['shortServe', 'noSpin', 'pips', 'sp'], skills: ['serve', 'fhLoopBs', 'fhRally'],
    difficulty: 2, base: 3.2, src: ['hodges-sp', 'xiao-pips', 'pingskills-sp'],
    requires: 'opp.spAny',
    terms: [
      t('opp.spAny', 1, 'Short pips can\'t flat-hit a very low no-spin serve; it jams them in.', 'hodges-sp'),
      t('opp.style.pipsHitter', 0.8, '{opp} is a flat pips hitter: heavy deep spin breaks their rhythm.', 'pingskills-sp'),
    ],
    root: me('s1', 'serve', 'none', 'slow', 'opp.S.FH', 'Serve short, very low no-spin to {to}.', {
      next: [
        opp('o1', 'push', 'float', 'med', 'me.L.MID', 'They poke a dead return to {to}.', {
          p: 3.3,
          next: [me('m2', 'loop', 'heavyTop', 'med', 'opp.L.BH', 'Heavy, deep loop to {to}. Short pips hit flat, and deep, heavy spin makes that hard.')],
        }),
        opp('o1b', 'drive', 'none', 'fast', 'me.L.BH', 'They flat-hit it to {to}.', {
          p: 2.5,
          next: [me('m2b', 'block', 'top', 'med', 'opp.L.MID', 'Punch-block to {to}. Add pace yourself, because their ball won\'t carry back on its own.', { wing: 'BH' })],
        }),
      ],
    }),
  },
  {
    id: 'srv-topspin-vs-pusher', kind: 'serve', title: 'Topspin serve: no backspin to push',
    summary: 'All-backspin serves invite push rallies. Serve side-topspin so the pusher must block, then open with steady loops.',
    tags: ['halfLongServe', 'topspin', 'pusher', 'rallyStart'], skills: ['serve', 'fhRally'],
    difficulty: 1, base: 3.1, src: ['lodziak-top10', 'hodges-pusher'],
    requires: 'opp.style.pusher',
    terms: [
      t('opp.style.pusher', 1, '{opp} wants push rallies; a topspin serve takes that away.', 'lodziak-top10'),
      t('opp.weak.fhRally', 0.6, '{opp} is weak in FH topspin rallies.'),
      t('opp.weak.bhRally', 0.6, '{opp} is weak in BH topspin rallies.'),
    ],
    root: me('s1', 'serve', 'sideTop', 'med', 'opp.HL.$weakLane', 'Serve half-long side-topspin to {to}.', {
      cue: 'All-backspin serves invite push rallies.',
      next: [
        opp('o1', 'block', 'top', 'slow', 'me.L.MID', 'They block or pat it back to {to}.', {
          p: 3.4,
          next: [me('m2', 'loop', 'top', 'med', 'opp.L.MID', 'Steady, consistent loop to {to}. A pusher rarely survives three good topspins in a row.')],
        }),
        opp('o1b', 'push', 'float', 'slow', 'me.L.FH', 'They try to push it and it floats to {to}.', {
          p: 2.6,
          next: [me('m2b', 'smash', 'top', 'fast', 'opp.L.$openLane', 'Kill it to {to}.')],
        }),
      ],
    }),
  },
];
