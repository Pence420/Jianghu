import { FighterPortrait } from './FighterPortrait';
import type { EnemyArchetypeId } from '../game/types';
import { heroLane, lane } from '../game/inkStage';
import { Swords, Crosshair } from 'lucide-react';

export function DrillMarks({
  weapon,
  name,
  attack,
  enemy,
  phase2,
  phase3,
}: {
  phase2?: boolean;
  phase3?: boolean;
  enemy: EnemyArchetypeId;
  weapon: string;
  name: string;
  attack: string;
}) {
  return (
    <>
      <div className="stage-mark hero" style={{ left: heroLane * 100 + '%' }}>
        <FighterPortrait id="player" />
        <strong>Lin Feng</strong>
        <div className="seal-rule" />
        <span>{weapon}</span>
      </div>
      <div className="stage-mark foe" style={{ left: lane(0, 1) * 100 + '%' }}>
        <FighterPortrait id={enemy} phase2={phase2} phase3={phase3} />
        <strong>{name}</strong>
        <div className="seal-rule" />
        <span>{attack}</span>
      </div>
    </>
  );
}

export function IntentMark({
  selected,
  label,
  color,
  x,
  count,
}: {
  selected: boolean;
  label: string;
  color: string;
  x: number;
  count: number;
}) {
  const Icon = selected ? Crosshair : Swords;
  return (
    <span data-selected={selected} className="intent-mark" style={{ left: x + '%', color, maxWidth: count > 1 ? '13vw' : '24vw' }}>
      <Icon size={16} />
      {label}
    </span>
  );
}
