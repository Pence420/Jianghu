import React, { useState } from 'react';
import {
  BookOpen,
  Dices,
  Lock,
  Play,
  RotateCcw,
  SlidersHorizontal,
  Swords,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { ASCENSION_MODIFIERS } from '../game/data';
import type { AnimationSpeed, AppSettings, MetaProgressState, RunSaveState } from '../game/types';
import { CornerOrnaments, HairlineDivider } from './ClairFrame';

interface TitleScreenProps {
  savedRun: RunSaveState | null;
  settings: AppSettings;
  meta: MetaProgressState;
  onStartNewRun: (seed?: number, ascensionLevel?: number) => void;
  onContinueRun: () => void;
  onOpenTraining: () => void;
  onOpenCodex: () => void;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  savedRun,
  settings,
  meta,
  onStartNewRun,
  onContinueRun,
  onOpenTraining,
  onOpenCodex,
  onUpdateSettings,
}) => {
  const canContinue = Boolean(savedRun && savedRun.active && savedRun.outcome === 'ongoing');
  const [seedInput, setSeedInput] = useState('');
  const [ascension, setAscension] = useState(0);

  const selectedAsc = ASCENSION_MODIFIERS[Math.min(ascension, ASCENSION_MODIFIERS.length - 1)];

  const handleStart = () => {
    const cleaned = seedInput.trim();
    const parsed = cleaned ? parseInt(cleaned.replace(/\D/g, ''), 10) : NaN;
    onStartNewRun(Number.isFinite(parsed) && parsed > 0 ? parsed : undefined, ascension);
  };

  const handleRandomSeed = () => {
    setSeedInput(String(Math.floor(100_000 + Math.random() * 899_999)));
  };

  return (
    <div className="pointer-events-auto absolute inset-0 z-20 overflow-y-auto overflow-x-hidden flex flex-col justify-between p-5 sm:p-9 bg-gradient-to-r from-[#07090d]/88 via-[#07090d]/48 to-transparent">
      {/* Top Settings Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="text-xs tracking-wider text-[#9d9589]">
          I　Tidefall Harbor　·　II　The Hollow Bell　·　III　The Vermilion Court
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center border border-[#cbb06a]/30 bg-[#0b0e14]/92 p-0.5">
            {(['low', 'medium', 'high'] as const).map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => onUpdateSettings({ graphicsQuality: q })}
                className={`px-2.5 py-1 text-xs capitalize transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  settings.graphicsQuality === q
                    ? 'bg-[#cbb06a] text-[#090c10] font-semibold'
                    : 'text-[#b5aea2] hover:text-[#f2ece1]'
                }`}
              >
                {q}
              </button>
            ))}
          </div>

          <div className="flex items-center border border-[#cbb06a]/30 bg-[#0b0e14]/92 p-0.5">
            {([1, 1.5, 2] as AnimationSpeed[]).map((spd) => (
              <button
                key={spd}
                type="button"
                onClick={() => onUpdateSettings({ animationSpeed: spd, fastMode: spd > 1 })}
                className={`px-2 py-1 text-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  settings.animationSpeed === spd
                    ? 'bg-[#76ab9d] text-[#090c10] font-semibold'
                    : 'text-[#b5aea2] hover:text-[#f2ece1]'
                }`}
              >
                {spd}x
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => onUpdateSettings({ showDebug: !settings.showDebug })}
            className={`flex items-center gap-1.5 border px-3 py-1.5 text-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              settings.showDebug
                ? 'border-[#cbb06a]/70 bg-[#1c1810] text-[#f3dfaa]'
                : 'border-[#cbb06a]/30 bg-[#0b0e14]/92 text-[#b5aea2] hover:text-[#f2ece1]'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Stats</span>
          </button>

          <button
            type="button"
            onClick={() => onUpdateSettings({ muted: !settings.muted })}
            aria-label={settings.muted ? 'Unmute audio' : 'Mute audio'}
            className="flex items-center gap-1.5 border border-[#cbb06a]/30 bg-[#0b0e14]/92 px-3 py-1.5 text-xs text-[#b5aea2] hover:text-[#f2ece1] cursor-pointer"
          >
            {settings.muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Main Left Editorial Anchor */}
      <div className="my-auto max-w-xl">
        <div className="relative border border-[#cbb06a]/35 bg-[#090c11]/92 p-6 sm:p-8 clair-chamfer">
          <CornerOrnaments tone="brass" size={14} />

          <p className="text-xs tracking-[0.22em] text-[#cbb06a] mb-2">
            Single-Character Turn-Based Wuxia Roguelite
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-wide text-[#f2ece1] leading-none">
            Jianghu Obscura
          </h1>
          <p className="mt-3 text-sm text-[#b8b0a3] leading-relaxed">
            Ascend the mist-shrouded ruins as wandering swordsman{' '}
            <strong className="text-[#f2ece1] font-medium">Lin Feng</strong>. Master timed strikes,
            parries, meridians, and ancient relics to challenge the rulers of the mountain and the sea.
          </p>

          {/* Seed & Ascension Controls */}
          <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3 border border-[#cbb06a]/22 bg-[#101319]/90 p-3">
            <div>
              <label className="block text-[10px] uppercase tracking-[0.18em] text-[#a79c84] mb-1">
                Expedition Seed (optional)
              </label>
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={seedInput}
                  onChange={(e) => setSeedInput(e.target.value)}
                  placeholder="Random"
                  maxLength={7}
                  className="w-full border border-[#cbb06a]/30 bg-[#0b0e13] px-2.5 py-1.5 text-xs font-mono-tabular text-[#f2ece1] placeholder:text-[#6f685c] focus:outline-none focus:border-[#cbb06a]"
                />
                <button
                  type="button"
                  onClick={handleRandomSeed}
                  title="Generate random seed"
                  className="border border-[#cbb06a]/35 bg-[#161410] hover:border-[#cbb06a] p-1.5 text-[#e5ca87] cursor-pointer"
                >
                  <Dices className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div>
              <label className="block text-[10px] uppercase tracking-[0.18em] text-[#a79c84] mb-1">
                Ascension ({meta.ascensionUnlocked > 0 ? `0–${meta.ascensionUnlocked} Unlocked` : 'Win to Unlock'})
              </label>
              <div className="flex items-center gap-1">
                {ASCENSION_MODIFIERS.map((mod) => {
                  const locked = mod.level > meta.ascensionUnlocked;
                  const active = ascension === mod.level;
                  return (
                    <button
                      key={mod.level}
                      type="button"
                      disabled={locked}
                      onClick={() => setAscension(mod.level)}
                      title={locked ? 'Victory on previous Ascension unlocks this tier' : mod.summary}
                      className={`flex-1 flex items-center justify-center gap-0.5 border py-1.5 text-xs font-mono-tabular transition-colors ${
                        active
                          ? 'border-[#e5ca87] bg-[#cbb06a] text-[#090c10] font-bold cursor-pointer'
                          : locked
                          ? 'border-white/10 bg-[#0b0d11] text-[#5e584e] cursor-not-allowed'
                          : 'border-[#cbb06a]/30 bg-[#12161d] text-[#d6cebc] hover:border-[#cbb06a] cursor-pointer'
                      }`}
                    >
                      {locked ? <Lock className="w-3 h-3" /> : mod.level}
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="sm:col-span-2 text-[11px] text-[#a9a08f] leading-snug">
              <span className="text-[#e5ca87]">{selectedAsc.name}:</span> {selectedAsc.summary}
            </div>
          </div>

          <HairlineDivider tone="brass" className="my-5" />

          <div className="flex flex-wrap items-center gap-2.5">
            {canContinue && (
              <button
                type="button"
                onClick={onContinueRun}
                className="flex items-center gap-2 border border-[#cbb06a] bg-[#cbb06a] px-5 py-2.5 text-sm font-semibold text-[#0a0d12] hover:bg-[#e5ca87] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Play className="w-4 h-4" />
                <span>Resume Run</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleStart}
              className={`flex items-center gap-2 border px-5 py-2.5 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                canContinue
                  ? 'border-[#cbb06a]/60 bg-[#13171e] text-[#f2ece1] hover:border-[#cbb06a]'
                  : 'border-[#cbb06a] bg-[#cbb06a] text-[#0a0d12] hover:bg-[#e5ca87]'
              }`}
            >
              <RotateCcw className="w-4 h-4" />
              <span>{canContinue ? 'New Run' : 'Begin Expedition'}</span>
            </button>

            <button
              type="button"
              onClick={onOpenTraining}
              className="flex items-center gap-1.5 border border-[#76ab9d]/55 bg-[#101a18] hover:border-[#82bec9] px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-[#bfe9de] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Swords className="w-3.5 h-3.5" />
              <span>Training</span>
            </button>

            <button
              type="button"
              onClick={onOpenCodex}
              className="flex items-center gap-1.5 border border-[#cbb06a]/38 bg-[#12141a] hover:border-[#cbb06a]/80 px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-[#e5ca87] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Codex</span>
            </button>
          </div>

          {canContinue && savedRun && (
            <div className="mt-3.5 text-xs text-[#9e9689] font-mono-tabular">
              Saved Run: Seed #{savedRun.seed} · A{savedRun.ascensionLevel ?? 0} ·{' '}
              {savedRun.player.hp}/{savedRun.player.maxHp} HP ·{' '}
              {savedRun.map.chapter===3?"III":savedRun.map.chapter===2?"II":"I"} · {savedRun.map.completedNodeIds.length} Cleared
            </div>
          )}
        </div>
      </div>

      {/* Bottom Compact Controls Guide */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#cbb06a]/20 pt-3 text-xs text-[#a49c8f]">
        <div>
          Combat: <span className="text-[#f2ece1]">Space</span> Match the gold ring / Dodge ·{' '}
          <span className="text-[#e5ca87]">E</span> Parry ·{' '}
          <span className="text-[#f09ba2]">X</span> Execute ·{' '}
          <span className="text-[#76ab9d]">G</span> Guard
        </div>
        <div>Auto-Saves After Every Node · {meta.victories} Victories Recorded</div>
      </div>
    </div>
  );
};

