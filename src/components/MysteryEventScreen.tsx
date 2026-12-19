import React from 'react';
import { CornerOrnaments, HairlineDivider } from './ClairFrame';
import type { MysteryEventDef, MysteryEventResolution } from '../game/types';

interface MysteryEventScreenProps {
  eventDef: MysteryEventDef;
  resolution: MysteryEventResolution | null;
  onChoose: (choiceId: string) => void;
  onContinue: () => void;
}

export const MysteryEventScreen: React.FC<MysteryEventScreenProps> = ({
  eventDef,
  resolution,
  onChoose,
  onContinue,
}) => {
  return (
    <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#06080b]/88">
      <div className="relative w-full max-w-2xl border border-[#82bec9]/45 bg-[#0b0e13] p-6 sm:p-8 ink-cut-modal">
        <CornerOrnaments tone="jade" size={14} />

        <p className="text-xs tracking-[0.18em] text-[#82bec9]">
          Mystery Encounter · {eventDef.chineseTitle}
        </p>
        <h2 className="font-display text-3xl font-bold text-[#f2ece1] mt-1">
          {resolution ? resolution.title : eventDef.title}
        </h2>

        <HairlineDivider tone="jade" className="my-5" />

        {!resolution ? (
          <>
            <p className="text-sm sm:text-base text-[#cfc7b9] leading-relaxed mb-6">
              {eventDef.narrative}
            </p>
            <div className="space-y-3">
              {eventDef.choices.map((ch) => (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => onChoose(ch.id)}
                  className="w-full border border-[#cbb06a]/40 bg-[#12161e] p-4 text-left hover:border-[#e5ca87] hover:bg-[#191f2a] transition-colors cursor-pointer"
                >
                  <div className="font-display text-lg font-bold text-[#e5ca87]">{ch.label}</div>
                  <div className="mt-1 text-xs text-[#a8a092]">{ch.outcomeHint}</div>
                </button>
              ))}
            </div>
          </>
        ) : (
          <div>
            <p className="text-base text-[#e6dfd3] leading-relaxed mb-4">{resolution.logText}</p>
            <div className="flex flex-wrap gap-2 mb-6 text-xs font-mono-tabular">
              {resolution.hpDelta !== undefined && resolution.hpDelta !== 0 && (
                <span className={resolution.hpDelta > 0 ? 'text-[#76ab9d]' : 'text-[#e06d76]'}>
                  {resolution.hpDelta > 0 ? `+${resolution.hpDelta}` : resolution.hpDelta} HP
                </span>
              )}
              {resolution.maxHpDelta !== undefined && resolution.maxHpDelta > 0 && (
                <span className="text-[#82bec9]">+{resolution.maxHpDelta} Max HP</span>
              )}
              {resolution.goldDelta !== undefined && resolution.goldDelta !== 0 && (
                <span className="text-[#e5ca87]">
                  {resolution.goldDelta > 0 ? `+${resolution.goldDelta}` : resolution.goldDelta} Gold
                </span>
              )}
              {resolution.meridianPointDelta !== undefined && resolution.meridianPointDelta > 0 && (
                <span className="text-[#f5e1a8] font-semibold">
                  +{resolution.meridianPointDelta} Meridian Point
                </span>
              )}
              {resolution.gainedEquipmentId && (
                <span className="text-[#82bec9]">New Equipment Acquired</span>
              )}
              {resolution.gainedMartialArtId && (
                <span className="text-[#cbb06a]">New Martial Art Learned</span>
              )}
              {resolution.gainedRelicId && (
                <span className="text-[#d9a4f5]">New Relic Claimed</span>
              )}
              {resolution.removedCurseId && (
                <span className="text-[#76ab9d]">Curse Cleansed</span>
              )}
            </div>
            <button
              type="button"
              onClick={onContinue}
              className="border border-[#cbb06a] bg-[#cbb06a] px-6 py-2.5 text-sm font-semibold text-[#0a0d12] hover:bg-[#e5ca87] cursor-pointer"
            >
              Continue Trail
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
