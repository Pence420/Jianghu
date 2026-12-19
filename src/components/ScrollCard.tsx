import { type CSSProperties } from 'react';
import { ALL_MARTIAL_ARTS } from '../game/data';
import type { MartialArtId } from '../game/types';
import { ScrollArt, pigment } from './ScrollArt';

export function ScrollCard({
  id,
  number,
  action,
  onPick,
}: {
  id: MartialArtId;
  number?: number;
  action: string;
  onPick: () => void;
}) {
  const art = ALL_MARTIAL_ARTS[id];
  return (
    <button
      type="button"
      className="scripture"
      onClick={onPick}
      style={{ '--paint': pigment(id) } as CSSProperties}
    >
      <div className="print-frame">
        <ScrollArt id={id} />
        <span className="ink-seal">{art.chineseTitle}</span>
        <span className="scroll-cost">
          {art.apCost}
          <small>AP</small>
        </span>
      </div>
      <div className="scripture-body">
        <span className="scroll-role">{art.strategicRole}</span>
        <strong>{art.name}</strong>
        <div className="scroll-stats">
          {art.damageType} <i />{' '}
          {art.isDefensive ? art.grantShield + ' shield' : art.hits + ' hit' + (art.hits > 1 ? 's' : '')}{' '}
          <i /> {art.qiCost ? '−' + art.qiCost : '+' + (art.qiGain ?? 0)} Qi
        </div>
        <p>{art.description}</p>
      </div>
      <div className="learn">
        {number && <kbd>{number}</kbd>}
        {action}
        <span>↗</span>
      </div>
    </button>
  );
}
