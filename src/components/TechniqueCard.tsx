import type { CSSProperties, ButtonHTMLAttributes } from 'react';
import type { MartialArtDef, MartialArtId } from '../game/types';
import {
  Sword,
  Moon,
  Hand,
  Flower2,
  Swords,
  Waves,
  Zap,
  Snowflake,
  Skull,
  Mountain,
  MoonStar,
  Wind,
  CloudLightning,
  FlaskRound,
} from 'lucide-react';

const crests: Record<MartialArtId, typeof Sword> = {
  basic_slash: Sword,
  crescent_sword_qi: Moon,
  thunder_palm: Hand,
  crimson_lotus: Flower2,
  shadow_blade: Swords,
  flowing_water: Waves,
  azure_dragon_slash: Zap,
  jade_frost_needle: Snowflake,
  venom_mist_palm: Skull,
  iron_mountain_shoulder: Mountain,
  blood_moon_flurry: MoonStar,
  heavenly_gale_thrust: Wind,
  solstice_thunder_arc: CloudLightning,
};

type CardProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  entry: Pick<MartialArtDef, 'name' | 'description' | 'accentHex'>;
  artId?: MartialArtId;
  shortcut?: number;
  angle?: number;
};

export function TechniqueCard({ entry, artId, shortcut, angle = 0, children, ...props }: CardProps) {
  const Icon = artId ? crests[artId] : FlaskRound;
  return (
    <button
      type="button"
      className="technique"
      title={entry.description}
      style={{ '--tone': entry.accentHex, '--angle': angle + 'deg' } as CSSProperties}
      {...props}
    >
      {shortcut && <kbd>{shortcut}</kbd>}
      <div className="sigil">
        <svg viewBox="0 0 160 72" preserveAspectRatio="none" aria-hidden>
          <circle cx="80" cy="36" r="31" stroke="currentColor" fill="none" />
          <path
            fill="currentColor"
            opacity=".4"
            d="M0 22L14 31 18 29 52 60 67 67 112 42 143 36 160 21V72H0Z"
          />
          <path fill="#0b171f" d="M0 38L20 51 29 49 58 67 86 72 112 59 137 49 142 51 160 34V72H0Z" />
          <path
            fill="#fff0ca"
            d="M0 59Q29 69 57 55Q39 71 0 63M100 17Q134 2 160 18Q136 9 100 17M127 29l2 6 5 2-5 1-2 6-1-6-6-1 6-2Z"
          />
        </svg>
        <Icon size={38} strokeWidth={1.6} />
      </div>
      <strong>{entry.name}</strong>
      <span>{children}</span>
    </button>
  );
}
