import React from 'react';
import { BREAKTHROUGH_CHOICES } from '../game/data';
import { getCultivationRankDef } from '../game/rogueliteEngine';
import type { BreakthroughChoice, PlayerState } from '../game/types';
import { CornerOrnaments, HairlineDivider } from './ClairFrame';

interface BreakthroughModalProps {
  player: PlayerState;
  onChoose: (choice: BreakthroughChoice) => void;
}

export const BreakthroughModal: React.FC<BreakthroughModalProps> = ({ player, onChoose }) => {
  const rank = getCultivationRankDef(player);
  const options = BREAKTHROUGH_CHOICES.slice(0, 3);

  return (
    <div className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center p-4 bg-[#06080b]/90">
      <div className="relative w-full max-w-3xl border border-[#e5ca87]/70 bg-[#0b0e13] p-6 sm:p-8 ink-cut-modal">
        <CornerOrnaments tone="brass" size={14} />

        <p className="text-xs tracking-[0.2em]" style={{ color: rank.accentHex }}>
          Cultivation Breakthrough · {rank.chineseTitle}
        </p>
        <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#f2ece1] mt-1">
          {rank.name}
        </h2>
        <p className="mt-1 text-sm text-[#b8b0a3]">{rank.summary}</p>
        <p className="mt-2 text-xs text-[#76ab9d] font-medium">
          +1 Meridian Point awakened ({player.meridianPoints ?? 0} unspent — open Meridians from the Character panel).
        </p>

        <HairlineDivider tone="brass" className="my-5" />

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {options.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => onChoose(opt)}
              className="group relative flex flex-col justify-between border border-[#cbb06a]/45 bg-[#12161e] p-5 text-left hover:border-[#e5ca87] hover:bg-[#1a1812] transition-colors cursor-pointer"
            >
              <div>
                <div className="text-[11px] font-medium mb-1" style={{ color: opt.accentHex }}>
                  {opt.subtitle}
                </div>
                <div className="font-display text-xl font-bold text-[#f2ece1]">
                  {opt.name}
                </div>
                <p className="mt-2.5 text-xs text-[#bdb5a8] leading-relaxed">
                  {opt.description}
                </p>
              </div>
              <div className="mt-5 border-t border-white/10 pt-2.5 text-xs font-semibold text-[#e5ca87]">
                Embrace Enlightenment →
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
