import React from 'react';
import { CornerOrnaments, HairlineDivider } from './ClairFrame';
import type { RewardOption } from '../game/types';

interface RewardModalProps {
  goldEarned: number;
  rewards: RewardOption[];
  onPickReward: (reward: RewardOption) => void;
  onSkip: () => void;
}

const CATEGORY_LABELS: Record<RewardOption['category'], string> = {
  martial_art: 'Martial Art Scripture',
  passive: 'Passive Cultivation',
  relic: 'Ancient Relic',
  equipment: 'Armament & Gear',
  attribute: 'Attribute Training',
  consumable: 'Consumable Vial',
};

export const RewardModal: React.FC<RewardModalProps> = ({
  goldEarned,
  rewards,
  onPickReward,
  onSkip,
}) => {
  return (
    <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#06080b]/88">
      <div className="relative w-full max-w-4xl border border-[#cbb06a]/50 bg-[#0b0e13] p-6 sm:p-8 ink-cut-modal">
        <CornerOrnaments tone="brass" size={14} />

        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <div>
            <p className="text-xs tracking-[0.18em] text-[#cbb06a]">Encounter Cleared</p>
            <h2 className="font-display text-3xl font-bold text-[#f2ece1]">
              Choose Your Spoils
            </h2>
          </div>
          <div className="text-sm font-mono-tabular text-[#e5ca87]">
            +{goldEarned} Gold Collected
          </div>
        </div>

        <HairlineDivider tone="brass" className="my-5" />

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {rewards.map((rew) => (
            <button
              key={rew.uid}
              type="button"
              onClick={() => onPickReward(rew)}
              className="group relative flex flex-col justify-between border border-[#cbb06a]/35 bg-[#12161e] p-5 text-left hover:border-[#e5ca87] hover:bg-[#191f2a] transition-colors cursor-pointer"
            >
              <div>
                <div className="text-xs text-[#9e9689] mb-1">
                  {CATEGORY_LABELS[rew.category]}
                </div>
                <h3
                  className="font-display text-xl font-bold"
                  style={{ color: rew.accentHex }}
                >
                  {rew.title}
                </h3>
                <div className="mt-1 text-xs text-[#c7bfb2]">{rew.subtitle}</div>
                <p className="mt-3 text-sm text-[#a69e92] leading-relaxed">
                  {rew.description}
                </p>
              </div>

              <div className="mt-5 pt-3 border-t border-white/10 text-xs font-semibold text-[#e5ca87] group-hover:translate-x-1 transition-transform">
                Claim Reward →
              </div>
            </button>
          ))}
        </div>

        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={onSkip}
            className="border border-white/20 bg-transparent px-4 py-2 text-xs text-[#b8b0a3] hover:border-white/40 hover:text-[#f2ece1] cursor-pointer"
          >
            Skip Reward
          </button>
        </div>
      </div>
    </div>
  );
};
