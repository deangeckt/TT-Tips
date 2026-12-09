import { colToLane } from '../../engine/zones.ts';
import type { Depth, Hand, Lane, Side, ZoneKey } from '../../engine/types.ts';
import { t, type Key } from '../i18n.ts';

const DEPTH_LABEL: Record<Depth, Key> = { S: 'tShort', HL: 'tHalfLong', L: 'tLong' };
const LANE_LABEL: Record<Lane, Key> = { FH: 'tFH', MID: 'tElbow', BH: 'tBH' };

/** Mini table half, oriented exactly like the court (their half at the top, net at the bottom). */
export function TilePicker({ side, hand, value, onChange }: { side: Side; hand: Hand; value: ZoneKey[]; onChange: (v: ZoneKey[]) => void }) {
  const half = side === 'opp' ? 'top' : 'bottom';
  const rows: Depth[] = side === 'opp' ? ['L', 'HL', 'S'] : ['S', 'HL', 'L'];
  const cols = [0, 1, 2] as const;
  const toggle = (k: ZoneKey) => onChange(value.includes(k) ? value.filter((x) => x !== k) : [...value, k]);
  return (
    <div class={`tilepicker tilepicker--${half}`} dir="ltr">
      {side === 'me' && <div class="tilepicker-net">{t('net')}</div>}
      <div class="tilepicker-grid" role="group">
        {rows.map((d) => cols.map((c) => {
          const lane = colToLane(c, hand, half);
          const k = `${d}.${lane}` as ZoneKey;
          const on = value.includes(k);
          return (
            <button type="button" key={k} class={`tp-cell${on ? ' tp-cell--on' : ''}`} aria-pressed={on} onClick={() => toggle(k)}>
              <span>{t(DEPTH_LABEL[d])}</span>
              <b>{t(LANE_LABEL[lane])}</b>
            </button>
          );
        }))}
      </div>
      {side === 'opp' && <div class="tilepicker-net">{t('net')}</div>}
    </div>
  );
}
