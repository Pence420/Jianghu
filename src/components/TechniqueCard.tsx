import type { pathBonus } from '../game/paths';
import type { CSSProperties, ButtonHTMLAttributes } from 'react';
import type { MartialArtDef, MartialArtId } from '../game/types';
import { FlaskRound } from 'lucide-react';
import { ScrollArt, pigment } from './ScrollArt';

type CardProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  entry: Pick<MartialArtDef, 'name' | 'description' | 'accentHex'>;
  artId?: MartialArtId;
  shortcut?: number;
  bonus?: ReturnType<typeof pathBonus>;
  angle?: number;
};

export function TechniqueCard({ entry, artId, shortcut, bonus, angle = 0, children, ...props }: CardProps) {
  const badge = bonus?.repeated
    ? 'Repeat −20%'
    : bonus?.finish
      ? 'Finisher'
      : bonus?.refund
        ? '+1 AP'
        : bonus?.opening.create
          ? 'Open'
          : bonus?.opening.shield
            ? '+14 Shield'
            : bonus?.power
              ? '+' + bonus.power + '%'
              : bonus?.posture
                ? '+' + bonus.posture + ' Post.'
                : bonus?.link
                  ? 'Link +12'
                  : null;
  return (
    <button
      type="button"
      className="technique"
      data-finisher={bonus?.finish}
      title={bonus?.labels ? entry.description + ' · ' + bonus.labels : entry.description}
      style={
        { '--tone': artId ? pigment(artId) : entry.accentHex, '--angle': angle + 'deg' } as CSSProperties
      }
      {...props}
    >
      {shortcut && <kbd>{shortcut}</kbd>}
      <div className="sigil">{artId ? <ScrollArt id={artId} /> : <FlaskRound size={30} />}</div>
      {badge && <b className="card-bonus">{badge}</b>}
      <strong>{entry.name}</strong>
      <span>{children}</span>
    </button>
  );
}
