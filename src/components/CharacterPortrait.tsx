import React, { useEffect, useState } from 'react';
import { FighterPortrait } from './FighterPortrait';
import { CHARACTER_PORTRAITS } from '../game/data';
import type { EnemyArchetypeId } from '../game/types';

interface CharacterPortraitProps {
  characterId: 'player' | EnemyArchetypeId;
  sizeClass?: string;
  tone?: 'brass' | 'crimson' | 'jade';
  fallen?: boolean;
  active?: boolean;
  className?: string;
}

const croppedPortraitCache = new Map<string, string>();

export const CharacterPortrait: React.FC<CharacterPortraitProps> = ({
  characterId,
  sizeClass = 'w-12 h-12',
  tone = 'brass',
  fallen = false,
  active = false,
  className = '',
}) => {
  const meta = CHARACTER_PORTRAITS[characterId];
  const [dataUrl, setDataUrl] = useState<string | null>(() => croppedPortraitCache.get(characterId) ?? null);
  const [errored, setErrored] = useState(false);

  useEffect(() => {
    if(!meta)return;
    const cached = croppedPortraitCache.get(characterId);
    if (cached) {
      setDataUrl(cached);
      setErrored(false);
      return;
    }

    let cancelled = false;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (cancelled) return;
      try {
        const outSize = 160;
        const canvas = document.createElement('canvas');
        canvas.width = outSize;
        canvas.height = outSize;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          setDataUrl(meta.src);
          return;
        }
        const natW = img.naturalWidth || img.width;
        const natH = img.naturalHeight || img.height;
        const cropSize = Math.max(24, Math.round(Math.min(natW, natH) * meta.sizeRatio));
        const sx = Math.max(0, Math.min(natW - cropSize, Math.round(natW * meta.cxRatio - cropSize / 2)));
        const sy = Math.max(0, Math.min(natH - cropSize, Math.round(natH * meta.syRatio)));

        ctx.fillStyle = '#0d1117';
        ctx.fillRect(0, 0, outSize, outSize);
        ctx.drawImage(img, sx, sy, cropSize, cropSize, 0, 0, outSize, outSize);

        const url = canvas.toDataURL('image/png');
        croppedPortraitCache.set(characterId, url);
        setDataUrl(url);
      } catch {
        setDataUrl(meta.src);
      }
    };
    img.onerror = () => {
      if (!cancelled) setErrored(true);
    };
    img.src = meta.src;

    return () => {
      cancelled = true;
    };
  }, [characterId, meta]);

  const borderClass =
    tone === 'crimson'
      ? active
        ? 'border-[#e0525c]'
        : 'border-[#c94954]/55'
      : tone === 'jade'
      ? active
        ? 'border-[#82bec9]'
        : 'border-[#76ab9d]/55'
      : active
      ? 'border-[#e5ca87]'
      : 'border-[#cbb06a]/45';

  return (
    <div
      className={`relative shrink-0 overflow-hidden bg-[#0e1217] border ${borderClass} ${sizeClass} ${
        fallen ? 'grayscale opacity-45' : ''
      } ${className}`}
    >
      {!meta ? <FighterPortrait id={characterId}/> : !errored && dataUrl ? (
        <img
          src={dataUrl}
          alt={meta.name}
          referrerPolicy="no-referrer"
          onError={() => setErrored(true)}
          className="w-full h-full object-cover object-center"
        />
      ) : (
        <svg viewBox="0 0 64 64" className="w-full h-full" aria-label={meta.name}>
          <rect width="64" height="64" fill="#10141a" />
          <circle cx="32" cy="32" r="22" fill="none" stroke={meta.accentHex} strokeWidth="1.2" opacity="0.55" />
          <text
            x="32"
            y="38"
            textAnchor="middle"
            fill={meta.accentHex}
            fontSize="20"
            fontFamily="Cormorant Garamond, Georgia, serif"
            fontWeight="700"
          >
            {meta.name.slice(0, 1)}
          </text>
        </svg>
      )}
      <span
        className="pointer-events-none absolute inset-0 border border-black/35"
        aria-hidden="true"
      />
    </div>
  );
};
