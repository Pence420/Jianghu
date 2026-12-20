import {waterForms} from '../game/chapters';
import React, { useState } from 'react';
import { Flame, GitBranch, HeartPulse, ShieldOff, Sparkles, Swords } from 'lucide-react';
import { ALL_MARTIAL_ARTS, BASIC_EVOLUTIONS, RELICS } from '../game/data';
import type { BasicEvolutionId, MartialArtId, PlayerState, RelicId } from '../game/types';
import { CornerOrnaments, HairlineDivider } from './ClairFrame';

interface MeditationScreenProps {
  player: PlayerState;
  onRest: () => void;
  onUpgradeSkill: (artId: MartialArtId,form?:PlayerState['waterStyle']) => void;
  onEvolveBasic: (evoId: BasicEvolutionId) => void;
  onTemperVitality: () => void;
  onUnlockMeridianPoint: () => void;
  onRemoveCurse: (relicId: RelicId) => void;
}

export const MeditationScreen: React.FC<MeditationScreenProps> = ({
  player,
  onRest,
  onUpgradeSkill,
  onEvolveBasic,
  onTemperVitality,
  onUnlockMeridianPoint,
  onRemoveCurse,
}) => {
  const [mode, setMode] = useState<'root' | 'upgrade' | 'evolve' | 'cleanse'>('root');
  const healAmt = Math.round(player.maxHp * 0.45);

  const allKnownArts: MartialArtId[] = ['basic_slash', ...player.acquiredMartialArts];
  const upgradableArts = allKnownArts.filter((id) => !player.upgradedMartialArts.includes(id));
  const cursedRelics = player.relics.filter((rid) => RELICS[rid]?.rarity === 'cursed');
  const evoChoices: BasicEvolutionId[] = ['flame_blade', 'frost_blade', 'blood_blade'];

  return (
    <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#06080b]/88">
      <div className="relative w-full max-w-4xl max-h-[90vh] overflow-y-auto sumi-scroll border border-[#76ab9d]/50 bg-[#0b0e13] p-6 sm:p-8 ink-cut-modal">
        <CornerOrnaments tone="jade" size={14} />

        <p className="text-xs tracking-[0.18em] text-[#76ab9d]">
          Quiet Courtyard Hearth · One Action Per Visit
        </p>
        <h2 className="font-display text-3xl font-bold text-[#f2ece1]">
          Meditation &amp; Cultivation
        </h2>
        <p className="mt-1 text-sm text-[#b0a89b]">
          Beside cold incense burners, take a single breath between battles. Choose one practice:
        </p>

        <HairlineDivider tone="jade" className="my-5" />

        {mode === 'root' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            <button
              type="button"
              onClick={onRest}
              className="border border-[#76ab9d]/45 bg-[#101819] p-4 text-left hover:border-[#82bec9] transition-colors cursor-pointer"
            >
              <Flame className="w-5 h-5 text-[#76ab9d] mb-2" />
              <div className="font-display text-lg font-bold text-[#f2ece1]">Rest &amp; Heal</div>
              <p className="mt-1.5 text-xs text-[#b5ada0] leading-relaxed">
                Restore <span className="text-[#76ab9d] font-mono-tabular font-semibold">+{healAmt} HP</span> (45% Max HP).
              </p>
            </button>

            <button
              type="button"
              onClick={() => setMode('evolve')}
              className="border border-[#d9793b]/55 bg-[#1b130f] p-4 text-left hover:border-[#e5ca87] transition-colors cursor-pointer"
            >
              <Swords className="w-5 h-5 text-[#d9793b] mb-2" />
              <div className="font-display text-lg font-bold text-[#f2ece1]">Evolve Basic Slash</div>
              <p className="mt-1.5 text-xs text-[#b5ada0] leading-relaxed">
                Awaken <span className="text-[#d9793b]">Flame</span>,{' '}
                <span className="text-[#82bec9]">Frost</span>, or{' '}
                <span className="text-[#c94954]">Blood Blade</span>.
              </p>
            </button>

            <button
              type="button"
              disabled={upgradableArts.length === 0}
              onClick={() => setMode('upgrade')}
              className={`border p-4 text-left transition-colors ${
                upgradableArts.length > 0
                  ? 'border-[#cbb06a]/45 bg-[#171410] hover:border-[#e5ca87] cursor-pointer'
                  : 'border-white/10 bg-[#0f1217] opacity-45 cursor-not-allowed'
              }`}
            >
              <Sparkles className="w-5 h-5 text-[#e5ca87] mb-2" />
              <div className="font-display text-lg font-bold text-[#f2ece1]">Refine Technique</div>
              <p className="mt-1.5 text-xs text-[#b5ada0] leading-relaxed">
                Upgrade a known Martial Art for{' '}
                <span className="text-[#e5ca87] font-semibold">+25% damage &amp; posture</span>.
              </p>
            </button>

            <button
              type="button"
              onClick={onUnlockMeridianPoint}
              className="border border-[#cbb06a]/55 bg-[#18140e] p-4 text-left hover:border-[#f5e1a8] transition-colors cursor-pointer"
            >
              <GitBranch className="w-5 h-5 text-[#e5ca87] mb-2" />
              <div className="font-display text-lg font-bold text-[#f2ece1]">Open Meridian</div>
              <p className="mt-1.5 text-xs text-[#b5ada0] leading-relaxed">
                Gain <span className="text-[#e5ca87] font-mono-tabular font-semibold">+1 Meridian Point</span>{' '}
                (now {player.meridianPoints ?? 0}) to unlock Arm, Leg, Heart, or Dantian nodes.
              </p>
            </button>

            <button
              type="button"
              onClick={onTemperVitality}
              className="border border-[#82bec9]/45 bg-[#10171d] p-4 text-left hover:border-[#82bec9] transition-colors cursor-pointer"
            >
              <HeartPulse className="w-5 h-5 text-[#82bec9] mb-2" />
              <div className="font-display text-lg font-bold text-[#f2ece1]">Temper Dantian</div>
              <p className="mt-1.5 text-xs text-[#b5ada0] leading-relaxed">
                Gain <span className="text-[#82bec9] font-mono-tabular font-semibold">+14 Max HP</span> and heal 14 HP.
              </p>
            </button>

            <button
              type="button"
              disabled={cursedRelics.length === 0}
              onClick={() => setMode('cleanse')}
              className={`border p-4 text-left transition-colors ${
                cursedRelics.length > 0
                  ? 'border-[#c94954]/60 bg-[#1a1012] hover:border-[#f09ba2] cursor-pointer'
                  : 'border-white/10 bg-[#0f1217] opacity-45 cursor-not-allowed'
              }`}
            >
              <ShieldOff className="w-5 h-5 text-[#f09ba2] mb-2" />
              <div className="font-display text-lg font-bold text-[#f2ece1]">Cleanse Curse</div>
              <p className="mt-1.5 text-xs text-[#b5ada0] leading-relaxed">
                {cursedRelics.length > 0
                  ? `Purify 1 of ${cursedRelics.length} cursed relic${cursedRelics.length > 1 ? 's' : ''} & heal +15 HP.`
                  : 'No cursed relics currently bound to you.'}
              </p>
            </button>
          </div>
        )}

        {mode === 'evolve' && (
          <div>
            <div className="flex items-center justify-between mb-3">
              <div className="text-sm text-[#e5ca87] font-medium">
                Infuse Basic Slash with an elemental lineage (current: {BASIC_EVOLUTIONS[player.basicEvolution].name}):
              </div>
              <button
                type="button"
                onClick={() => setMode('root')}
                className="text-xs text-[#a59d90] hover:text-[#f2ece1] cursor-pointer"
              >
                ← Back
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
              {evoChoices.map((evoId) => {
                const evo = BASIC_EVOLUTIONS[evoId];
                const isCurrent = player.basicEvolution === evoId;
                return (
                  <button
                    key={evoId}
                    type="button"
                    onClick={() => onEvolveBasic(evoId)}
                    className={`border p-4 text-left transition-colors cursor-pointer ${
                      isCurrent
                        ? 'border-[#e5ca87] bg-[#1a1812]'
                        : 'border-white/20 bg-[#12161d] hover:border-[#e5ca87]'
                    }`}
                  >
                    <div className="font-display text-xl font-bold" style={{ color: evo.accentHex }}>
                      {evo.name}
                    </div>
                    <div className="text-xs text-[#9c9487] mb-2">{evo.chineseTitle}</div>
                    <p className="text-xs text-[#c2bab0] leading-relaxed">{evo.description}</p>
                    {isCurrent && (
                      <div className="mt-2 text-[11px] text-[#e5ca87]">Currently Active</div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {mode === 'upgrade' && (
          <div>
            <div className="flex items-center justify-between mb-3">
              <div className="text-sm text-[#e5ca87] font-medium">
                Refine one technique (+25% potency) or choose a Flowing Water form.
              </div>
              <button
                type="button"
                onClick={() => setMode('root')}
                className="text-xs text-[#a59d90] hover:text-[#f2ece1] cursor-pointer"
              >
                ← Back
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {upgradableArts.map((id) => {
                const art = ALL_MARTIAL_ARTS[id];
                if(id==='flowing_water')return waterForms.map(form=>
                  <button key={form.uid} className="border border-[#82bec9]/60 text-left p-4 hover:border-[#f7e1a6] cursor-pointer"
                    onClick={()=>onUpgradeSkill(id,form.waterStyle)}>
                    <div className="font-display text-lg font-bold text-[#82bec9]">{art.name} → {form.title}</div>
                    <div className="text-xs text-[#a8a092] mt-1">{form.description}</div>
                  </button>);
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => onUpgradeSkill(id)}
                    className="border border-[#cbb06a]/45 bg-[#14171f] p-4 text-left hover:border-[#e5ca87] cursor-pointer"
                  >
                    <div className="font-display text-lg font-bold" style={{ color: art.accentHex }}>
                      {art.name} → {art.name} +
                    </div>
                    <div className="text-xs text-[#a8a092] mt-1">{art.description}</div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {mode === 'cleanse' && (
          <div>
            <div className="flex items-center justify-between mb-3">
              <div className="text-sm text-[#f09ba2] font-medium">
                Select one cursed relic to cast into the incense brazier (+15 HP):
              </div>
              <button
                type="button"
                onClick={() => setMode('root')}
                className="text-xs text-[#a59d90] hover:text-[#f2ece1] cursor-pointer"
              >
                ← Back
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {cursedRelics.map((rid) => {
                const relic = RELICS[rid];
                return (
                  <button
                    key={rid}
                    type="button"
                    onClick={() => onRemoveCurse(rid)}
                    className="border border-[#c94954]/55 bg-[#1a1012] p-4 text-left hover:border-[#f09ba2] cursor-pointer"
                  >
                    <div className="font-display text-lg font-bold text-[#f09ba2]">
                      {relic.name}
                    </div>
                    <div className="text-xs text-[#c2bab0] mt-1">{relic.description}</div>
                    {relic.drawbackText && (
                      <div className="text-[11px] text-[#f09ba2]/90 mt-1">
                        Drawback: {relic.drawbackText}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

