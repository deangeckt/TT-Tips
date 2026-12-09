import type { Pattern } from '../../engine/types.ts';
import { me, opp, t } from '../dsl.ts';

export const RECEIVE_PATTERNS: Pattern[] = [
  {
    id: 'rcv-drop-short', kind: 'receive', title: 'Drop it short: deny the 3rd-ball loop',
    summary: 'Touch their short serve back short and low, so the server can\'t loop. Attack the long push that follows.',
    tags: ['shortReceive', 'drop', 'shortGame'], skills: ['shortPush', 'fhLoopBs'],
    difficulty: 2, base: 3.2, src: ['zhou2022', 'hodges-receive-mistakes', 'hodges-push-short'],
    zhou: { seq: 'serve S → touch SM → touch', rate: 0.591 },
    terms: [
      t('opp.style.looper', 1, '{opp} wants a long ball to loop; a short drop takes away the 3rd-ball attack.', 'hodges-receive-mistakes'),
      t('opp.style.fhAttacker', 1, '{opp} is a forehand attacker waiting for your long push.'),
      t('opp.temper.attacksFirst', 0.8, '{opp} wants to attack first: a short drop takes away their opener.', 'hodges-receive-mistakes'),
      t('opp.dist.mid', 0.6, '{opp} hangs back from the table, so short balls pull them in.'),
      t('opp.dist.far', 0.6, '{opp} plays far back, so short balls pull them in.'),
      t('opp.weak.shortPush', 0.8, '{opp}\'s short game is weak.'),
      t('me.strong.shortPush', 0.8, 'Your short push is a strength.'),
      t('opp.grip.pen', -0.8, 'Penholders are strong in short-game battles.', 'horscroft-pen'),
    ],
    root: opp('o0', 'serve', 'back', 'slow', 'me.S.MID', 'They serve short backspin to {to}.', {
      next: [me('m1', 'drop', 'back', 'slow', 'opp.S.MID', 'Touch it short and low to {to}.', {
        cue: 'Contact early, at the top of the bounce.',
        next: [
          opp('o1', 'push', 'back', 'med', 'me.L.BH', 'They push long to {to}.', {
            p: 3.3,
            next: [me('m2', 'loop', 'top', 'med', 'opp.L.$weakLane', 'Attack the push with topspin to {to} (4th-ball attack).')],
          }),
          opp('o1b', 'drop', 'back', 'slow', 'me.S.MID', 'They drop it short again to {to}.', {
            p: 2.8,
            next: [me('m2b', 'drop', 'back', 'slow', 'opp.S.FH', 'Drop short again, to {to}.', { fact: 'As receiver you win short–short exchanges: 59% of points at elite level.' })],
          }),
          opp('o1c', 'push', 'back', 'med', 'me.L.MID', 'They push long to your elbow, {to}.', {
            p: 2.5,
            next: [me('m2c', 'loop', 'top', 'med', 'opp.L.BH', 'Move your feet first, then loop to {to}. Your elbow is the risky zone here (34%).', {
              cue: 'Decide FH or BH early.',
            })],
          }),
        ],
      })],
    }),
  },
  {
    id: 'rcv-banana-flick', kind: 'receive', title: 'Banana-flick the short serve',
    summary: 'Take the initiative on the receive: flick their short serve into the weak side, then counter the 4th ball.',
    tags: ['shortReceive', 'flick', 'aggressive', 'bhAttack'], skills: ['bhBanana', 'bhRally'],
    difficulty: 3, base: 3.0, src: ['grycan2023', 'hodges-receive-mistakes', 'hodges-flick'],
    terms: [
      t('me.strong.bhBanana', 1.5, 'Your banana flick is a weapon.'),
      t('opp.weakBH', 0.6, '{opp}\'s backhand is weak, so they will block your flick passively.'),
      t('me.lvl.advanced', 0.6, 'At your level, receive-attack wins more and more points (24% of receive winners in 2016–21).', 'grycan2023'),
      t('opp.serve.shortBack', 0.4, '{opp} serves short backspin a lot.'),
    ],
    root: opp('o0', 'serve', 'back', 'slow', 'me.S.MID', 'They serve short to {to}.', {
      next: [me('m1', 'banana', 'top', 'fast', 'opp.L.$weakLane', 'Banana-flick to {to}.', {
        wing: 'BH', cue: 'Step in with your right foot under the table (left for lefties).',
        next: [
          opp('o1', 'counter', 'top', 'fast', 'me.L.BH', 'They counter to {to}.', {
            next: [me('m2', 'counter', 'top', 'fast', 'opp.L.$openLane', 'Block or counter {dir} to {to}.')],
          }),
          opp('o1b', 'block', 'top', 'med', 'me.L.MID', 'They block to {to}.', {
            next: [me('m2b', 'loop', 'top', 'fast', 'opp.L.$openLane', 'Loop to {to}.', { wing: 'FH' })],
          }),
        ],
      })],
    }),
  },
  {
    id: 'rcv-long-push-counter', kind: 'receive', title: 'Heavy deep push, then counter',
    summary: 'A quick, low, heavy push deep into the corner. If they loop it, counter-topspin rather than block passively.',
    tags: ['shortReceive', 'longPush', 'counter'], skills: ['longPush', 'bhRally', 'fhRally'],
    difficulty: 1, base: 2.8, src: ['zhou2022', 'hodges-vary-receive', 'lodziak-top10'],
    zhou: { seq: 'push LB → loop → block', rate: 0.33 },
    terms: [
      t('me.strong.longPush', 1, 'Your long push is a strength.'),
      t('opp.weak.fhLoopBs', 1.2, '{opp} struggles to loop backspin with the FH, so a heavy long push is safe.', 'lodziak-top10'),
      t('opp.weak.bhLoopBs', 1.2, '{opp} struggles to loop backspin with the BH.'),
      t('opp.style.blocker', 0.8, 'Blockers rarely loop heavy backspin hard.'),
      t('opp.style.looper', -1, 'Loopers feast on long pushes.', 'hodges-receive-mistakes'),
      t('opp.strong.fhLoopBs', -0.8, '{opp}\'s FH loop vs backspin is a strength.'),
    ],
    root: opp('o0', 'serve', 'back', 'slow', 'me.S.FH', 'They serve short backspin to {to}.', {
      next: [me('m1', 'push', 'heavyBack', 'fast', 'opp.L.$weakLane', 'Push quick, low, heavy and DEEP to {to}. Switch direction late if they lean.', {
        cue: 'Plan to counter-topspin the next ball, not to block it passively.',
        next: [
          opp('o1', 'loop', 'top', 'slow', 'me.L.BH', 'They slow-loop to {to}.', {
            p: 3.3,
            next: [me('m2', 'counter', 'top', 'med', 'opp.L.MID', 'Counter-topspin to {to}, not a passive block.', { wing: 'BH', fact: 'A passive block here wins only 33% of points at elite level.' })],
          }),
          opp('o1b', 'push', 'back', 'med', 'me.L.FH', 'They push it back to {to}.', {
            p: 2.7, pt: [t('opp.style.pusher', 1.5, '')],
            next: [me('m2b', 'loop', 'top', 'med', 'opp.L.MID', 'Open with a steady loop to {to}.')],
          }),
        ],
      })],
    }),
  },
  {
    id: 'rcv-loop-long-serve', kind: 'receive', title: 'Loop their long serve',
    summary: 'Don\'t be passive against deep serves: loop the receive to the elbow, then attack the open corner.',
    tags: ['longReceive', 'loop', 'aggressive'], skills: ['fhLoopBs', 'bhLoopBs', 'fhRally'],
    difficulty: 2, base: 3.0, src: ['hodges-receive-mistakes', 'zhou2022'],
    terms: [
      t('opp.serveLongAny', 1.2, '{opp} serves long, so don\'t be passive: loop it.', 'hodges-receive-mistakes'),
      t('opp.serve.longFastBH', 0.5, '{opp} likes fast serves to your backhand.'),
      t('me.strong.fhRally', 0.6, 'Your FH topspin is a strength.'),
      t('me.strong.bhLoopBs', 0.6, 'Your BH loop is a strength.'),
    ],
    root: opp('o0', 'serve', 'sideTop', 'fast', 'me.L.BH', 'They serve long and fast to {to}.', {
      next: [me('m1', 'loop', 'top', 'med', 'opp.L.MID', 'Loop it to {to}, with the BH or a step-around FH.', {
        wing: 'BH',
        next: [
          opp('o1', 'block', 'top', 'med', 'me.L.BH', 'They block to {to}.', {
            next: [me('m2', 'loop', 'top', 'fast', 'opp.L.$openLane', 'Loop to {to}.')],
          }),
          opp('o1b', 'counter', 'top', 'fast', 'me.L.FH', 'They counter-loop to {to}.', {
            next: [me('m2b', 'counter', 'top', 'fast', 'opp.L.MID', 'Counter to {to}, staying half a step back.')],
          }),
        ],
      })],
    }),
  },
  {
    id: 'rcv-fh-flick', kind: 'receive', title: 'Forehand flick to the weak side',
    summary: 'Flick their short serve to your forehand firmly into the weak side, then attack the block.',
    tags: ['shortReceive', 'flick', 'fhAttack'], skills: ['fhFlick', 'fhRally'],
    difficulty: 2, base: 2.7, src: ['hodges-vary-receive', 'hodges-flick'],
    terms: [
      t('me.strong.fhFlick', 1.5, 'Your FH flick is a strength.'),
      t('opp.serve.shortSide', 0.5, '{opp} serves short sidespin to your forehand.'),
      t('opp.weakBH', 0.5, '{opp}\'s backhand blocks are weak.'),
      t('opp.lvl.weaker', 0.4, 'Against weaker players, a firm flick takes the initiative.'),
    ],
    root: opp('o0', 'serve', 'sideBack', 'slow', 'me.S.FH', 'They serve short to {to}.', {
      next: [me('m1', 'flick', 'top', 'fast', 'opp.L.$weakLane', 'Flick firmly to {to}: open the racket and take it at the top of the bounce.', {
        next: [opp('o1', 'block', 'top', 'med', 'me.L.MID', 'They block to {to}.', {
          next: [me('m2', 'loop', 'top', 'fast', 'opp.L.$openLane', 'Attack {dir} to {to}.')],
        })],
      })],
    }),
  },
  {
    id: 'rcv-lefty-drop-fh', kind: 'receive', title: 'Opposite-hander: drop to their forehand',
    summary: 'Against an opposite-hander, don\'t push long to their backhand. Drop short to their forehand, then loop to the wide FH.',
    tags: ['shortReceive', 'lefty', 'drop', 'wideFH'], skills: ['shortPush', 'bhRally'],
    difficulty: 2, base: 3.0, src: ['fullen-lefty', 'xiao-lefty', 'lodziak-lefty'],
    requires: 'pair.oppHand',
    terms: [
      t('pair.oppHand', 1, 'Opposite-handed: a long push to their BH gets looped hard into your corners.', 'fullen-lefty'),
      t('me.strong.shortPush', 0.6, 'Your short push is a strength.'),
    ],
    root: opp('o0', 'serve', 'sideBack', 'slow', 'me.S.MID', 'They serve short to {to}.', {
      next: [me('m1', 'drop', 'back', 'slow', 'opp.S.FH', 'Drop it short to their forehand, {to}.', {
        next: [
          opp('o1', 'push', 'back', 'med', 'me.L.BH', 'They push long to {to}.', {
            next: [me('m2', 'loop', 'top', 'med', 'opp.L.FH', 'Loop {dir} to their wide forehand {to}.', { wing: 'BH' })],
          }),
          opp('o1b', 'flick', 'top', 'fast', 'me.L.FH', 'They flick to {to}.', {
            p: 2.5,
            next: [me('m2b', 'block', 'top', 'med', 'opp.L.BH', 'Block {dir} to {to}.')],
          }),
        ],
      })],
    }),
  },
  {
    id: 'rcv-chopper-drop', kind: 'receive', title: 'Make the chopper come in',
    summary: 'Choppers serve and step back. Drop short to pull them in, then loop at the middle as they retreat.',
    tags: ['shortReceive', 'chopper', 'drop', 'pullIn'], skills: ['shortPush', 'fhLoopBs'],
    difficulty: 2, base: 3.4, src: ['xiao-choppers', 'hodges-choppers'],
    requires: 'opp.style.chopper',
    terms: [t('opp.style.chopper', 1, 'Choppers are weakest when pulled in and then forced back.', 'xiao-choppers')],
    root: opp('o0', 'serve', 'back', 'slow', 'me.S.MID', 'They serve short to {to} and step back.', {
      next: [me('m1', 'drop', 'back', 'slow', 'opp.S.FH', 'Drop short to {to} to make them come in.', {
        next: [opp('o1', 'push', 'back', 'slow', 'me.L.BH', 'They push long to {to}.', {
          next: [me('m2', 'loop', 'top', 'med', 'opp.L.MID', 'Loop at the middle, {to}, while they back off out of position.', { wing: 'FH', move: 'me.close.BH' })],
        })],
      })],
    }),
  },
  {
    id: 'rcv-lp-push', kind: 'receive', title: 'Push to the long pips, loop the float',
    summary: 'Pips can\'t create backspin. Push long to the pips side and loop the light-topspin float to the inverted side.',
    tags: ['shortReceive', 'pips', 'longPush'], skills: ['longPush', 'fhLoopBs'],
    difficulty: 2, base: 3.2, src: ['xiao-pips', 'bfly-pips-problem', 'horscroft-lp'],
    requires: 'opp.lpAny',
    terms: [
      t('opp.lpAny', 1, 'Long pips can\'t create backspin, so your push comes back as light topspin or float.', 'bfly-pips-problem'),
      t('opp.bh.lpOX', 0.5, 'OX (no sponge) pips reverse spin the most.', 'ttd-ox'),
      t('opp.style.blocker', 0.4, '{opp} blocks with the pips, so the float comes back predictably.'),
      t('opp.twiddles', -0.8, '{opp} twiddles: check which side made contact.', 'ps-twiddler'),
    ],
    root: opp('o0', 'serve', 'none', 'slow', 'me.S.MID', 'They serve short, often no-spin, to {to}.', {
      next: [me('m1', 'push', 'back', 'med', 'opp.L.$pipsLane', 'Push long to their pips side, {to}.', {
        cue: 'Pips can\'t make their own backspin, so expect light topspin or a float.',
        next: [opp('o1', 'push', 'float', 'slow', 'me.L.MID', 'A float or light-topspin return comes to {to}.', {
          next: [me('m2', 'loop', 'top', 'fast', 'opp.L.$invLane', 'Loop to their inverted side, {to}, or hard at the elbow.', { wing: 'FH' })],
        })],
      })],
    }),
  },
  {
    id: 'rcv-safe-deep', kind: 'receive', title: 'Stronger opponent: deep to the elbow',
    summary: 'Deny the stronger player\'s first attack: push deep, low and heavy into the elbow, then block steadily.',
    tags: ['shortReceive', 'safe', 'deep', 'elbow'], skills: ['longPush', 'bhBlock'],
    difficulty: 1, base: 3.0, src: ['hodges-5placements', 'hodges-big-shot', 'lodziak-underestimate'],
    requires: 'opp.lvl.stronger',
    terms: [
      t('opp.lvl.muchStronger', 0.8, '{opp} is much stronger: deny their first attack with depth and the elbow.', 'hodges-big-shot'),
      t('opp.temper.impatient', 0.6, '{opp} is impatient: one more ball often brings the error.'),
      t('opp.zoneWeak.MID', 0.5, 'You marked {opp}\'s elbow as weak.'),
    ],
    root: opp('o0', 'serve', 'back', 'slow', 'me.S.MID', 'They serve short to {to}.', {
      next: [me('m1', 'push', 'heavyBack', 'med', 'opp.L.MID', 'Push deep, low and heavy at their elbow, {to}.', {
        next: [opp('o1', 'loop', 'top', 'med', 'me.L.BH', 'They loop to {to}.', {
          next: [me('m2', 'block', 'top', 'med', 'opp.L.$openLane', 'Block steadily {dir} to {to}. Make them hit one more ball.')],
        })],
      })],
    }),
  },
  {
    id: 'rcv-push-wide-fh', kind: 'receive', title: 'Push wide to the forehand of a backhand player',
    summary: 'Their backhand is the weapon, so don\'t auto-push there. Push long and wide to the forehand instead.',
    tags: ['shortReceive', 'longPush', 'wideFH'], skills: ['longPush', 'fhBlock'],
    difficulty: 1, base: 2.8, src: ['lodziak-top10', 'hodges-inner-fh'],
    terms: [
      t('opp.strongBH', 1.2, '{opp}\'s backhand is the strength, so don\'t feed it.', 'lodziak-top10'),
      t('opp.weakFH', 0.8, '{opp}\'s forehand is the weaker wing.'),
      t('opp.weak.fhLoopBs', 0.8, '{opp} struggles to loop backspin with the FH.'),
    ],
    root: opp('o0', 'serve', 'back', 'slow', 'me.S.MID', 'They serve short backspin to {to}.', {
      next: [me('m1', 'push', 'back', 'fast', 'opp.L.FH', 'Push long and wide to their forehand, {to}.', {
        next: [opp('o1', 'loop', 'top', 'med', 'me.L.FH', 'They FH-loop {dir} to {to}.', {
          next: [me('m2', 'block', 'top', 'med', 'opp.L.BH', 'Block {dir} to {to}.', { wing: 'FH' })],
        })],
      })],
    }),
  },
];
