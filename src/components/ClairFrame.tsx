import React from 'react';

interface CornerOrnamentsProps {
  tone?: 'brass' | 'crimson' | 'jade';
  size?: number;
}

export const CornerOrnaments: React.FC<CornerOrnamentsProps> = ({ tone = 'brass', size = 11 }) => {
  const strokeColor = tone === 'crimson' ? '#c94954' : tone === 'jade' ? '#76ab9d' : '#cbb06a';

  return (
    <>
      <svg
        width={size}
        height={size}
        viewBox="0 0 12 12"
        className="pointer-events-none absolute -top-px -left-px"
        aria-hidden="true"
      >
        <path d="M1 11 V1 H11" fill="none" stroke={strokeColor} strokeWidth="1.35" />
        <rect x="0.5" y="0.5" width="2.4" height="2.4" fill={strokeColor} />
      </svg>
      <svg
        width={size}
        height={size}
        viewBox="0 0 12 12"
        className="pointer-events-none absolute -top-px -right-px"
        aria-hidden="true"
      >
        <path d="M1 1 H11 V11" fill="none" stroke={strokeColor} strokeWidth="1.35" />
        <rect x="9.1" y="0.5" width="2.4" height="2.4" fill={strokeColor} />
      </svg>
      <svg
        width={size}
        height={size}
        viewBox="0 0 12 12"
        className="pointer-events-none absolute -bottom-px -left-px"
        aria-hidden="true"
      >
        <path d="M1 1 V11 H11" fill="none" stroke={strokeColor} strokeWidth="1.35" />
        <rect x="0.5" y="9.1" width="2.4" height="2.4" fill={strokeColor} />
      </svg>
      <svg
        width={size}
        height={size}
        viewBox="0 0 12 12"
        className="pointer-events-none absolute -bottom-px -right-px"
        aria-hidden="true"
      >
        <path d="M1 11 H11 V1" fill="none" stroke={strokeColor} strokeWidth="1.35" />
        <rect x="9.1" y="9.1" width="2.4" height="2.4" fill={strokeColor} />
      </svg>
    </>
  );
};

export const HairlineDivider: React.FC<{ tone?: 'brass' | 'crimson' | 'jade'; className?: string }> = ({
  tone = 'brass',
  className = '',
}) => {
  const lineHex = tone === 'crimson' ? '#c94954' : tone === 'jade' ? '#76ab9d' : '#cbb06a';
  return (
    <div className={`flex items-center gap-2 ${className}`} aria-hidden="true">
      <span
        className="h-px flex-1"
        style={{
          background: `linear-gradient(90deg, transparent 0%, ${lineHex}80 100%)`,
        }}
      />
      <span
        className="w-1.5 h-1.5 rotate-45 border"
        style={{ borderColor: lineHex, backgroundColor: `${lineHex}35` }}
      />
      <span
        className="h-px flex-1"
        style={{
          background: `linear-gradient(90deg, ${lineHex}80 0%, transparent 100%)`,
        }}
      />
    </div>
  );
};

/**
 * Authentic Clair Obscur-inspired wide sumi-e dry-bristle ink-brush ribbon
 * with feathered splatter tails and antique-gold art-deco filigree on the outer tip.
 */
export const InkBrushBackdrop: React.FC<{
  direction?: 'right' | 'left' | 'center';
  active?: boolean;
  accentHex?: string;
  subtle?: boolean;
}> = ({ direction = 'right', active = false, accentHex = '#cbb06a', subtle = false }) => {
  const flipClass = direction === 'left' ? '-scale-x-100' : '';

  return (
    <svg
      viewBox="0 0 320 64"
      preserveAspectRatio="none"
      className={`pointer-events-none absolute -inset-x-4 -inset-y-1.5 w-[calc(100%+2rem)] h-[calc(100%+0.75rem)] overflow-visible transition-opacity duration-150 ${flipClass}`}
      aria-hidden="true"
    >
      {/* Feathered Outer Ink Bleed Halo */}
      <path
        d="M16 14 Q68 9 148 11 L276 6 L252 15 L296 19 L264 26 L312 31 L262 39 L288 46 L236 53 Q142 56 64 52 L14 55 L28 44 L4 36 L26 28 L8 20 Z"
        fill={active ? 'rgba(6, 8, 12, 0.72)' : 'rgba(5, 7, 10, 0.56)'}
        opacity={subtle ? 0.65 : 1}
      />

      {/* Primary Dense Ragged Sumi-e Brush Body */}
      <path
        d="M22 17 Q72 13 136 14 L256 9 Q280 8 294 12 L272 19 L298 24 L268 31 L292 38 L248 47 Q152 50 76 47 L22 49 L34 40 L14 33 L32 26 L12 20 Z"
        fill={active ? 'rgba(9, 11, 16, 0.94)' : 'rgba(5, 7, 10, 0.88)'}
      />

      {/* Dry-Bristle Horizontal Streaking & Splatter Tails */}
      <path
        d="M236 10 L304 5 M250 14 L314 11 M228 47 L300 44 M242 51 L308 50 M10 23 L62 21 M6 39 L58 38 M268 30 L318 28"
        stroke="rgba(5, 7, 10, 0.86)"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
      <path
        d="M286 15 L310 13 M278 41 L306 40 M20 16 L46 15 M16 45 L42 46"
        stroke="rgba(7, 9, 14, 0.62)"
        strokeWidth="1.2"
        strokeLinecap="round"
      />

      {/* Subtle Brushed Accent Sheen on Active/Hover */}
      <path
        d="M28 17 L246 11 L240 20 L30 23 Z"
        fill={accentHex}
        opacity={active ? 0.12 : 0.04}
        className="transition-opacity duration-150 group-hover:opacity-20"
      />

      {/* Intricate Gold Art-Deco Filigree Block at Outer Tip (echoing Expedition 33 brush ribbons) */}
      <g
        stroke={accentHex}
        fill="none"
        strokeWidth="1.05"
        opacity={active ? 0.88 : 0.52}
        className="transition-opacity duration-150 group-hover:opacity-95"
      >
        {/* Top & bottom gilded brush edge lines */}
        <line x1="26" y1="15" x2="226" y2="11" strokeOpacity={active ? 0.72 : 0.34} />
        <line x1="28" y1="48" x2="218" y2="47" strokeOpacity={active ? 0.52 : 0.22} />

        {/* Outer geometric gilded seal */}
        <g transform="translate(91 5) scale(.82)">
          <path d="M214 14 H248 V46 H214" />
          <path d="M220 19 H242 V41 H220 Z" strokeOpacity="0.8" />
          <path d="M225 24 H237 V36 H225 Z" strokeOpacity="0.6" />
          <line x1="231" y1="14" x2="231" y2="46" strokeOpacity="0.7" />
          <line x1="214" y1="30" x2="248" y2="30" strokeOpacity="0.7" />
          <circle cx="231" cy="30" r="1.8" fill={accentHex} opacity="0.85" />

          {/* Stepped inner bracket ticks */}
          <path d="M206 16 V44" strokeOpacity="0.38" />
          <path d="M198 18 L206 18 M198 42 L206 42" strokeOpacity="0.38" />
        </g>
      </g>

      {/* Tiny flecks of ink/gold dust beyond the tail */}
      <circle cx="299" cy="18" r="1.4" fill="rgba(5, 7, 10, 0.85)" />
      <circle cx="308" cy="35" r="1.1" fill={accentHex} opacity={active ? 0.65 : 0.28} />
      <circle cx="288" cy="52" r="1.5" fill="rgba(5, 7, 10, 0.78)" />
    </svg>
  );
};

/**
 * Faceted Clair Obscur Diamond Crest used for the central AP numeral on the radial hub.
 */
export const DiamondApCrest: React.FC<{ ap: number; activeGlow?: boolean }> = ({
  ap,
  activeGlow = true,
}) => {
  return (
    <div className="relative w-12 h-12 flex items-center justify-center shrink-0" aria-label={`${ap} AP`}>
      <svg
        viewBox="0 0 60 60"
        className="pointer-events-none absolute inset-0 w-full h-full overflow-visible"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="clairApVermilion" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#f47d51" />
            <stop offset="48%" stopColor="#b82e20" />
            <stop offset="100%" stopColor="#5f0f10" />
          </linearGradient>
          <linearGradient id="clairApGold" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#f8e8b8" />
            <stop offset="55%" stopColor="#cbb06a" />
            <stop offset="100%" stopColor="#6e5729" />
          </linearGradient>
        </defs>

        {/* Outer halo diamond */}
        <polygon
          points="30,1 59,30 30,59 1,30"
          fill="rgba(5, 8, 12, 0.88)"
          stroke="url(#clairApGold)"
          strokeWidth={activeGlow ? '1.8' : '1.2'}
        />
        {/* Inner faceted jewel diamond */}
        <polygon
          points="30,7 53,30 30,53 7,30"
          fill="url(#clairApVermilion)"
          stroke="#ffc992"
          strokeWidth="0.9"
          strokeOpacity="0.85"
        />
        {/* Top facet specular glint */}
        <polygon points="30,7 53,30 30,27 7,30" fill="rgba(255,255,255,0.22)" />
        {/* Fine corner pins */}
        <circle cx="30" cy="1" r="1.7" fill="#f8e8b8" />
        <circle cx="30" cy="59" r="1.7" fill="#f8e8b8" />
        <circle cx="1" cy="30" r="1.7" fill="#f8e8b8" />
        <circle cx="59" cy="30" r="1.7" fill="#f8e8b8" />
      </svg>
      <span className="relative z-10 font-display text-[26px] leading-none font-bold text-[#f7f4ec] drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]">
        {ap}
      </span>
    </div>
  );
};

/**
 * Dramatic Clair Obscur Golden Astrolabe Crescent & Sumi-e Gold Leaf Splash
 * anchored directly behind the active hero and carrying the circular keycaps.
 */
export const ClairRadialArc: React.FC<{ activeGlow?: boolean }> = ({ activeGlow = false }) => {
  return (
    <svg
      viewBox="0 0 320 340"
      className="pointer-events-none absolute -left-[155px] -top-[146px] w-[320px] h-[340px] overflow-visible"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="clairGoldArcMain" x1="0%" y1="0%" x2="80%" y2="100%">
          <stop offset="0%" stopColor="#f8e7b2" stopOpacity="0.95" />
          <stop offset="48%" stopColor="#cbb06a" stopOpacity="0.82" />
          <stop offset="100%" stopColor="#5e4921" stopOpacity="0.16" />
        </linearGradient>
        <linearGradient id="clairGoldLeaf" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#e5ca87" stopOpacity="0.34" />
          <stop offset="60%" stopColor="#9c7f3f" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#3a2e16" stopOpacity="0.02" />
        </linearGradient>
      </defs>

      {/* Bold Sumi-e Ink & Gold-Leaf Brush Splash sweeping behind the hero silhouette */}
      <path
        d="M118 58 C68 78 36 126 32 184 C28 232 62 272 114 282 C82 260 68 228 74 188 C80 144 98 92 142 66 Z"
        fill="rgba(5, 7, 10, 0.72)"
      />
      <path
        d="M132 70 C88 92 64 134 58 188 C54 226 78 260 120 274 C98 250 88 218 94 180 C100 138 118 98 156 76 Z"
        fill="url(#clairGoldLeaf)"
      />
      {/* Dry ink tendrils off left splash */}
      <path
        d="M44 142 L18 134 M36 176 L10 174 M48 216 L22 224 M74 252 L48 268"
        stroke="rgba(203, 176, 106, 0.24)"
        strokeWidth="1.6"
        strokeLinecap="round"
      />

      {/* Primary Outer Golden Astrolabe Crescent */}
      <path
        d="M148 22 A148 148 0 0 1 148 318"
        fill="none"
        stroke="url(#clairGoldArcMain)"
        strokeWidth={activeGlow ? '2.8' : '2.1'}
      />
      {/* Secondary Companion Arc (Right) */}
      <path
        d="M142 38 A132 132 0 0 1 142 302"
        fill="none"
        stroke="#e5ca87"
        strokeOpacity={activeGlow ? 0.56 : 0.34}
        strokeWidth="1"
        strokeDasharray="6 8"
      />
      {/* Inner Precision Arc */}
      <path
        d="M144 58 A112 112 0 0 1 144 282"
        fill="none"
        stroke="#cbb06a"
        strokeOpacity="0.26"
        strokeWidth="0.9"
      />
      {/* Subtle Counter-Crescent Behind Hero */}
      <path
        d="M126 68 A106 106 0 0 0 126 272"
        fill="none"
        stroke="#cbb06a"
        strokeOpacity="0.22"
        strokeWidth="1"
      />

      {/* Astrolabe Radial Ticks along the right crescent */}
      <g stroke="#f5e1a8" strokeOpacity={activeGlow ? 0.65 : 0.42} strokeWidth="1">
        <line x1="214" y1="38" x2="222" y2="31" />
        <line x1="258" y1="78" x2="269" y2="71" />
        <line x1="286" y1="128" x2="298" y2="124" />
        <line x1="292" y1="170" x2="305" y2="170" />
        <line x1="286" y1="212" x2="298" y2="216" />
        <line x1="258" y1="262" x2="269" y2="269" />
        <line x1="214" y1="302" x2="222" y2="309" />
      </g>

      {/* Luminous Gold Anchor Nodes */}
      <circle cx="245" cy="61" r="2.6" fill="#f8e7b2" opacity="0.92" />
      <circle cx="288" cy="128" r="2.6" fill="#f8e7b2" opacity="0.92" />
      <circle cx="294" cy="170" r="3" fill="#82bec9" opacity="0.88" />
      <circle cx="288" cy="212" r="2.6" fill="#f8e7b2" opacity="0.92" />
      <circle cx="245" cy="279" r="2.6" fill="#f8e7b2" opacity="0.92" />
    </svg>
  );
};
