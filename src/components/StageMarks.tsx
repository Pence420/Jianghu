import { heroLane, lane } from '../game/inkStage';
import { Swords, Crosshair } from 'lucide-react';

export function DrillMarks({ weapon, name, attack }: { weapon: string; name: string; attack: string }) {
  return (
    <>
      <div className="stage-mark hero" style={{ left: heroLane * 100 + '%' }}>
        <strong>Lin Feng</strong>
        <div className="seal-rule" />
        <span>{weapon}</span>
      </div>
      <div className="stage-mark foe" style={{ left: lane(0, 1) * 100 + '%' }}>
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
    <span className="intent-mark" style={{ left: x + '%', color, maxWidth: count > 1 ? '13vw' : '24vw' }}>
      <Icon size={16} />
      {label}
    </span>
  );
}
