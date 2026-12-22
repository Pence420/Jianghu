import {endings, type EndingId} from '../game/lastHeaven';
import React from 'react';
import { ALL_MARTIAL_ARTS, BASIC_EVOLUTIONS, EQUIPMENT, RELICS } from '../game/data';
import { getCultivationRankDef } from '../game/rogueliteEngine';
import type { PlayerState, RunMapState, RunStats } from '../game/types';
import { CornerOrnaments, HairlineDivider } from './ClairFrame';

interface RunSummaryScreenProps {
  outcome: 'victory' | 'defeat';
  ending?: EndingId;
  thread?: RunMapState['thread'];
  register?: RunMapState['register'];
  player: PlayerState;
  stats: RunStats;
  seed: number;
  ascensionLevel: number;
  unlockedNewAscension: number | null;
  onNewRun: () => void;
  onReturnTitle: () => void;
}

export const RunSummaryScreen: React.FC<RunSummaryScreenProps> = ({
  outcome,
  ending,
  thread,
  register,
  player,
  stats,
  seed,
  ascensionLevel,
  unlockedNewAscension,
  onNewRun,
  onReturnTitle,
}) => {
  const isVictory = outcome === 'victory';
  const rank = getCultivationRankDef(player);
  const basicEvo = BASIC_EVOLUTIONS[player.basicEvolution];
  const weapon = player.equippedGear?.weapon ? EQUIPMENT[player.equippedGear.weapon] : null;

  return (
    <div className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center p-4 bg-[#06080b]/92">
      <div
        className={`relative w-full max-w-2xl border bg-[#0b0e13] p-6 sm:p-8 ink-cut-modal ${
          isVictory ? 'border-[#cbb06a]' : 'border-[#c94954]/70'
        }`}
      >
        <CornerOrnaments tone={isVictory ? 'brass' : 'crimson'} size={14} />

        <p
          className={`text-xs tracking-[0.2em] ${
            isVictory ? 'text-[#cbb06a]' : 'text-[#c94954]'
          }`}
        >
          {isVictory ? 'Expedition Complete' : 'Fallen Upon the Mountain'} · Seed #{seed} · A{ascensionLevel}
        </p>
        <h2 className="font-display text-4xl font-bold text-[#f2ece1] mt-1">
          {ending ? endings[ending].title : isVictory ? (thread ? 'The Drowned Register' : register ? 'The Last Warrant' : 'The Expedition Triumphant') : 'Run Ended'}
        </h2>
        <p className="mt-2 text-sm text-[#b4ab9d]">
          {ending ? 'Ending ' + endings[ending].number + ' · ' + endings[ending].line : isVictory
            ? thread === 'cut' ? 'The school lies silent. Beyond the pass, thirteen empty scabbards turn towards the mountain.'
              : thread === 'carried' ? 'Min walks beside you. At the mountain pass, his shadow bows to something inside the rock.'
              : register === 'public'
              ? 'Thirteen names survive in the record. At dawn, a fourteenth appears in your handwriting.'
              : register === 'erased'
                ? 'No names remain in the record. At dawn, a clerk brings you a brush and a blank warrant.'
                : 'Your blade cuts through the ruined sect mist. Every technique and relic forged your victory.'
            : 'Permadeath claims this expedition. Every fallen duel sharpens the next wandering swordsman.'}
        </p>

        {unlockedNewAscension !== null && (
          <div className="mt-3 border border-[#e5ca87]/70 bg-[#1e180f] px-4 py-2 text-xs font-semibold text-[#f5e1a8]">
            Ascension {unlockedNewAscension} Unlocked! Select it on the Title Screen for your next ascent.
          </div>
        )}

        <HairlineDivider tone={isVictory ? 'brass' : 'crimson'} className="my-5" />

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 font-mono-tabular">
          <div className="border border-white/10 bg-[#12161e] p-3">
            <div className="text-[11px] text-[#9b9387]">Battles Won</div>
            <div className="text-xl font-bold text-[#f2ece1] mt-0.5">{stats.encountersCleared}</div>
          </div>
          <div className="border border-white/10 bg-[#12161e] p-3">
            <div className="text-[11px] text-[#9b9387]">Foes Defeated</div>
            <div className="text-xl font-bold text-[#f2ece1] mt-0.5">{stats.enemiesDefeated}</div>
          </div>
          <div className="border border-white/10 bg-[#12161e] p-3">
            <div className="text-[11px] text-[#9b9387]">Perfect Parries</div>
            <div className="text-xl font-bold text-[#e5ca87] mt-0.5">{stats.perfectParries}</div>
          </div>
          <div className="border border-white/10 bg-[#12161e] p-3">
            <div className="text-[11px] text-[#9b9387]">Best Parry Chain</div>
            <div className="text-xl font-bold text-[#82bec9] mt-0.5">{stats.bestParryChain}</div>
          </div>
          <div className="border border-white/10 bg-[#12161e] p-3">
            <div className="text-[11px] text-[#9b9387]">Resonances</div>
            <div className="text-xl font-bold text-[#f5a962] mt-0.5">{stats.resonancesTriggered}</div>
          </div>
          <div className="border border-white/10 bg-[#12161e] p-3">
            <div className="text-[11px] text-[#9b9387]">Posture Breaks</div>
            <div className="text-xl font-bold text-[#cbb06a] mt-0.5">{stats.breaksTriggered}</div>
          </div>
        </div>

        <div className="mt-5 space-y-1.5 text-xs text-[#b8b0a3]">
          <div>
            <span className="text-[#8d8579] mr-2">Cultivation:</span>
            <span style={{ color: rank.accentHex }}>{rank.name}</span>
          </div>
          <div>
            <span className="text-[#8d8579] mr-2">Weapon:</span>
            <span style={{ color: weapon?.accentHex ?? '#cbb06a' }}>
              {weapon ? `${weapon.name} (${weapon.weaponClass?.toUpperCase()})` : 'Unarmed'}
            </span>
          </div>
          <div>
            <span className="text-[#8d8579] mr-2">Sword Lineage:</span>
            <span style={{ color: basicEvo.accentHex }}>{basicEvo.name}</span>
          </div>
          <div>
            <span className="text-[#8d8579] mr-2">Martial Arts:</span>
            {player.acquiredMartialArts.length === 0
              ? 'Basic Slash only'
              : player.acquiredMartialArts.map((id) => ALL_MARTIAL_ARTS[id].name).join(' · ')}
          </div>
          <div>
            <span className="text-[#8d8579] mr-2">Relics:</span>
            {player.relics.length === 0
              ? 'None'
              : player.relics.map((id) => RELICS[id].name).join(' · ')}
          </div>
          <div className="pt-1 text-[11px] text-[#76ab9d]">
            Run archived to Codex &amp; History. Meridians reset for the next expedition.
          </div>
        </div>

        <div className="mt-7 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onNewRun}
            className="border border-[#cbb06a] bg-[#cbb06a] px-6 py-2.5 text-sm font-semibold text-[#0a0d12] hover:bg-[#e5ca87] cursor-pointer"
          >
            Start New Run
          </button>
          <button
            type="button"
            onClick={onReturnTitle}
            className="border border-white/25 bg-transparent px-5 py-2.5 text-sm text-[#e5ded2] hover:border-white/50 cursor-pointer"
          >
            Return to Title
          </button>
        </div>
      </div>
    </div>
  );
};

