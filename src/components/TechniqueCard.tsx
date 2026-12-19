import type { CSSProperties, ButtonHTMLAttributes } from 'react';
import type { MartialArtDef, MartialArtId } from '../game/types';
import { FlaskRound } from 'lucide-react';
import { ScrollArt, pigment } from './ScrollArt';

type CardProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  entry: Pick<MartialArtDef, 'name' | 'description' | 'accentHex'>;
  artId?: MartialArtId;
  shortcut?: number;
  angle?: number;
};

export function TechniqueCard({ entry, artId, shortcut, angle = 0, children, ...props }: CardProps) {
  return (
    <button
      type="button"
      className="technique"
      title={entry.description}
      style={
        { '--tone': artId ? pigment(artId) : entry.accentHex, '--angle': angle + 'deg' } as CSSProperties
      }
      {...props}
    >
      {shortcut && <kbd>{shortcut}</kbd>}
      <div className="sigil">{artId ? <ScrollArt id={artId} /> : <FlaskRound size={30} />}</div>
      <strong>{entry.name}</strong>
      <span>{children}</span>
    </button>
  );
}
