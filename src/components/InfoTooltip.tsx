import React, { useState } from 'react';

interface InfoTooltipProps {
  title: string;
  chineseTitle?: string;
  subtitle?: string;
  body: string;
  stats?: { label: string; value: string; tone?: 'gold' | 'jade' | 'crimson' | 'neutral' }[];
  drawback?: string;
  accentHex?: string;
  position?: 'top' | 'bottom' | 'left' | 'right';
  children: React.ReactNode;
}

export const InfoTooltip: React.FC<InfoTooltipProps> = ({
  title,
  chineseTitle,
  subtitle,
  body,
  stats,
  drawback,
  accentHex = '#cbb06a',
  position = 'top',
  children,
}) => {
  const [open, setOpen] = useState(false);

  const posClass =
    position === 'bottom'
      ? 'top-full left-1/2 -translate-x-1/2 mt-2'
      : position === 'left'
      ? 'right-full top-1/2 -translate-y-1/2 mr-2'
      : position === 'right'
      ? 'left-full top-1/2 -translate-y-1/2 ml-2'
      : 'bottom-full left-1/2 -translate-x-1/2 mb-2';

  const toneClass = (tone?: 'gold' | 'jade' | 'crimson' | 'neutral') =>
    tone === 'jade'
      ? 'text-[#76ab9d]'
      : tone === 'crimson'
      ? 'text-[#f09ba2]'
      : tone === 'gold'
      ? 'text-[#e5ca87]'
      : 'text-[#d8d3c8]';

  return (
    <span
      className="relative inline-flex"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onFocus={() => setOpen(true)}
      onBlur={() => setOpen(false)}
    >
      {children}
      {open && (
        <span
          role="tooltip"
          className={`pointer-events-none fixed sm:absolute ${posClass} z-[90] w-[235px] max-w-[82vw] border border-[#cbb06a]/55 bg-[#0e0c0b]/96 px-3 py-2.5 text-left shadow-[0_14px_34px_rgba(0,0,0,0.82)]`}
          style={{ borderTopColor: accentHex, borderTopWidth: '2px' }}
        >
          <span className="flex items-baseline justify-between gap-2">
            <span className="font-serif-title text-[12px] tracking-[0.06em] text-[#f5ecd7]">
              {title}
            </span>
            {chineseTitle && (
              <span className="text-[10px] tracking-[0.12em] text-[#cbb06a]/85 shrink-0">
                {chineseTitle}
              </span>
            )}
          </span>
          {subtitle && (
            <span className="block mt-0.5 text-[9px] uppercase tracking-[0.18em] text-[#a79c84]">
              {subtitle}
            </span>
          )}
          <span className="block mt-1.5 text-[11px] leading-[1.42] text-[#dfd7c8]">
            {body}
          </span>
          {stats && stats.length > 0 && (
            <span className="mt-2 pt-1.5 border-t border-[#cbb06a]/20 grid grid-cols-2 gap-x-2 gap-y-1">
              {stats.map((st, idx) => (
                <span key={idx} className="flex items-center justify-between text-[10px]">
                  <span className="text-[#9e937d] uppercase tracking-[0.1em]">{st.label}</span>
                  <span className={`font-semibold tabular-nums ${toneClass(st.tone)}`}>
                    {st.value}
                  </span>
                </span>
              ))}
            </span>
          )}
          {drawback && (
            <span className="block mt-2 pt-1.5 border-t border-[#c94954]/35 text-[10px] leading-[1.35] text-[#f09ba2]">
              Drawback: {drawback}
            </span>
          )}
        </span>
      )}
    </span>
  );
};
