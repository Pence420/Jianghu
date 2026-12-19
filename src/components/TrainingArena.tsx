import React, { useMemo, useState } from 'react';
import { ArrowLeft, Layers, Shield, SlidersHorizontal, Swords, Zap } from 'lucide-react';
import {
  ALL_MARTIAL_ARTS,
  ENEMY_TEMPLATES,
  EQUIPMENT,
  WEAPON_CLASSES,
  createInitialPlayerState,
} from '../game/data';
import {
  buildEnemyRuntime,
  computeDamagePreview,
  equipGear,
  acquireEquipment,
  type ArenaBiomeId,
} from '../game/rogueliteEngine';
import type {
  ActiveQTEState,
  AnimationSpeed,
  EnemyArchetypeId,
  EquipmentId,
  MartialArtId,
  ReactionPromptState,
} from '../game/types';

export interface TrainingStats {
  attempts: number;
  perfects: number;
  goods: number;
  misses: number;
  streak: number;
  bestStreak: number;
  combosCleared: number;
  lastFeedback: string | null;
  lastOffsetMs: number | null;
  lastTone: 'perfect' | 'good' | 'miss' | null;
  totalAbsOffsetMs: number;
  offsetSamples: number;
}

interface TrainingArenaProps {
  selectedEnemyId: EnemyArchetypeId;
  selectedPatternIdx: number;
  selectedArtId: MartialArtId;
  selectedWeaponId: EquipmentId;
  sandboxParryBonus: boolean;
  sandboxBiome: ArenaBiomeId;
  stats: TrainingStats;
  qte: ActiveQTEState | null;
  reaction: ReactionPromptState | null;
  animationSpeed: AnimationSpeed;
  busy: boolean;
  onChangeEnemy: (id: EnemyArchetypeId) => void;
  onChangePatternIdx: (idx: number) => void;
  onChangeArtId: (id: MartialArtId) => void;
  onChangeWeaponId: (id: EquipmentId) => void;
  onToggleSandboxParryBonus: () => void;
  onChangeBiome: (biome: ArenaBiomeId) => void;
  onPracticeAttack: () => void;
  onPracticeDefense: (mode: 'parry' | 'dodge') => void;
  onTriggerQte: () => void;
  onReactionInput: (kind: 'parry' | 'dodge') => void;
  onSetAnimationSpeed: (speed: AnimationSpeed) => void;
  onResetStats: () => void;
  onExit: () => void;
}

const ALL_ENEMY_IDS = Object.keys(ENEMY_TEMPLATES) as EnemyArchetypeId[];
const ALL_ART_IDS = Object.keys(ALL_MARTIAL_ARTS) as MartialArtId[];
const SANDBOX_WEAPONS = (Object.keys(EQUIPMENT) as EquipmentId[]).filter(id=>EQUIPMENT[id].slot==='weapon');
const BIOME_OPTIONS: { id: ArenaBiomeId; label: string }[] = [
  { id: 'bamboo_mist', label: 'Bamboo Mist' },
  { id: 'amber_shrine', label: 'Amber Shrine' },
  { id: 'crimson_pavilion', label: 'Crimson' },
  { id: 'silver_moon', label: 'Silver Moon' },
];

export const TrainingArena: React.FC<TrainingArenaProps> = ({
  selectedEnemyId,
  selectedPatternIdx,
  selectedArtId,
  selectedWeaponId,
  sandboxParryBonus,
  sandboxBiome,
  stats,
  qte,
  reaction,
  animationSpeed,
  busy,
  onChangeEnemy,
  onChangePatternIdx,
  onChangeArtId,
  onChangeWeaponId,
  onToggleSandboxParryBonus,
  onChangeBiome,
  onPracticeAttack,
  onPracticeDefense,
  onTriggerQte,
  onReactionInput,
  onSetAnimationSpeed,
  onResetStats,
  onExit,
}) => {
  const [showSandbox, setShowSandbox] = useState(true);
  const tpl = ENEMY_TEMPLATES[selectedEnemyId];
  const patterns = [...tpl.patterns, ...(tpl.phase2Patterns ?? [])].filter(
    (p) => !p.chargeTurn && !p.grantsCounterStance
  );
  const activePattern = patterns[selectedPatternIdx % Math.max(1, patterns.length)] ?? tpl.patterns[0];
  const activeArt = ALL_MARTIAL_ARTS[selectedArtId] ?? ALL_MARTIAL_ARTS.basic_slash;
  const activeWeapon = EQUIPMENT[selectedWeaponId];

  const preview = useMemo(() => {
    let sim = createInitialPlayerState();
    sim = equipGear(acquireEquipment(sim, selectedWeaponId), selectedWeaponId);
    const foe = buildEnemyRuntime(selectedEnemyId, 0, 'sim_foe', 0, 0);
    return computeDamagePreview(sim, activeArt, foe, { isFirstAttack: true });
  }, [activeArt, selectedEnemyId, selectedWeaponId]);

  const avgOffset =
    stats.offsetSamples > 0 ? Math.round(stats.totalAbsOffsetMs / stats.offsetSamples) : null;

  return (
    <div className="pointer-events-none fixed inset-0 z-30 flex flex-col justify-between p-4 sm:p-5">
      {/* Top Bar */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="pointer-events-auto border border-[#cbb06a]/45 bg-[#0d0b0a]/90 px-4 py-2.5 shadow-[0_12px_30px_rgba(0,0,0,0.65)]">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onExit}
              className="flex items-center gap-1.5 border border-[#cbb06a]/35 hover:border-[#cbb06a]/80 px-2.5 py-1 text-[10px] uppercase tracking-[0.18em] text-[#e5ca87] cursor-pointer transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Exit
            </button>
            <div>
              <p className="text-[9px] uppercase tracking-[0.26em] text-[#76ab9d]">
                Training Courtyard · 練功場
              </p>
              <h2 className="font-serif-title text-[16px] tracking-[0.06em] text-[#f5ecd7]">
                Combo Drills &amp; Build Sandbox
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setShowSandbox((v) => !v)}
              className={`ml-1 flex items-center gap-1 border px-2 py-1 text-[10px] uppercase tracking-[0.14em] cursor-pointer transition-colors ${
                showSandbox
                  ? 'border-[#cbb06a] bg-[#cbb06a]/20 text-[#f5ecd7]'
                  : 'border-[#cbb06a]/30 text-[#bfb49d] hover:text-[#f5ecd7]'
              }`}
            >
              <SlidersHorizontal className="w-3 h-3" />
              Build
            </button>
          </div>
          <p className="mt-1 text-[10px] text-[#a39883]">
            Isolated practice mode — active run progress is never affected.
          </p>
        </div>

        {/* Speed + Live Timing Stats */}
        <div className="pointer-events-auto flex flex-col items-end gap-2">
          <div className="flex items-center gap-1 border border-[#cbb06a]/35 bg-[#0d0b0a]/90 p-1">
            {([1, 1.5, 2] as AnimationSpeed[]).map((spd) => (
              <button
                key={spd}
                type="button"
                onClick={() => onSetAnimationSpeed(spd)}
                className={`px-2 py-0.5 text-[10px] tracking-[0.14em] cursor-pointer transition-colors ${
                  animationSpeed === spd
                    ? 'bg-[#cbb06a] text-[#110f0d] font-semibold'
                    : 'text-[#bfb49d] hover:text-[#f5ecd7]'
                }`}
              >
                {spd}x
              </button>
            ))}
          </div>

          <div className="border border-[#cbb06a]/35 bg-[#0d0b0a]/90 px-3.5 py-2 flex items-center gap-3.5 text-[11px] tabular-nums">
            <div className="text-center">
              <div className="text-[9px] uppercase tracking-[0.14em] text-[#9b907d]">Perfect</div>
              <div className="text-[#f2d68d] font-semibold">{stats.perfects}</div>
            </div>
            <div className="text-center">
              <div className="text-[9px] uppercase tracking-[0.14em] text-[#9b907d]">Combos</div>
              <div className="text-[#c8a2f2] font-semibold">{stats.combosCleared}</div>
            </div>
            <div className="text-center">
              <div className="text-[9px] uppercase tracking-[0.14em] text-[#9b907d]">Streak</div>
              <div className="text-[#76ab9d] font-semibold">{stats.streak}</div>
            </div>
            <div className="text-center">
              <div className="text-[9px] uppercase tracking-[0.14em] text-[#9b907d]">Best</div>
              <div className="text-[#f5ecd7] font-semibold">{stats.bestStreak}</div>
            </div>
            <div className="text-center">
              <div className="text-[9px] uppercase tracking-[0.14em] text-[#9b907d]">Avg Δ</div>
              <div className="text-[#d7ccb6] font-semibold">
                {avgOffset !== null ? `${avgOffset}ms` : '—'}
              </div>
            </div>
            <button
              type="button"
              onClick={onResetStats}
              className="text-[9px] uppercase tracking-[0.16em] text-[#a39883] hover:text-[#e5ca87] border border-[#cbb06a]/25 px-2 py-1 cursor-pointer"
            >
              Reset
            </button>
          </div>
        </div>
      </div>

      {/* Middle Row: Sandbox Side Card + Center Timing Bar */}
      <div className="flex flex-row-reverse items-center justify-between gap-4 my-auto">
        {showSandbox ? (
          <div className="pointer-events-auto hidden md:block w-[275px] border border-[#cbb06a]/38 bg-[#0d0b0a]/90 p-3 space-y-2.5 shadow-[0_12px_30px_rgba(0,0,0,0.65)]">
            <div>
              <div className="flex items-center justify-between text-[9px] uppercase tracking-[0.2em] text-[#cbb06a] mb-1">
                <span>Test Martial Art</span>
                <span className="text-[#a89c86]">{activeArt.qteCount} QTE</span>
              </div>
              <select
                value={selectedArtId}
                disabled={busy}
                onChange={(e) => onChangeArtId(e.target.value as MartialArtId)}
                className="w-full border border-[#cbb06a]/35 bg-[#15120f] px-2 py-1.5 text-[11px] text-[#f5ecd7] outline-none cursor-pointer"
              >
                {ALL_ART_IDS.map((id) => (
                  <option key={id} value={id}>
                    {ALL_MARTIAL_ARTS[id].name} ({ALL_MARTIAL_ARTS[id].damageType})
                  </option>
                ))}
              </select>
              {preview && (
                <p className="mt-1 text-[10px] text-[#b4a892] tabular-nums">
                  Est: <span className="text-[#f2d68d]">{preview.minDamage}–{preview.maxDamage}</span> dmg
                  {' · '}
                  <span className="text-[#82bec9]">{preview.postureDamage}</span> posture
                </p>
              )}
            </div>

            <div>
              <div className="text-[9px] uppercase tracking-[0.2em] text-[#cbb06a] mb-1">
                Test Weapon ({activeWeapon.weaponClass?.toUpperCase() ?? 'JIAN'})
              </div>
              <select
                value={selectedWeaponId}
                disabled={busy}
                onChange={(e) => onChangeWeaponId(e.target.value as EquipmentId)}
                className="w-full border border-[#cbb06a]/35 bg-[#15120f] px-2 py-1.5 text-[11px] text-[#f5ecd7] outline-none cursor-pointer"
              >
                {SANDBOX_WEAPONS.map((wid) => {
                  const w = EQUIPMENT[wid];
                  return (
                    <option key={wid} value={wid}>
                      {w.name} [{w.weaponClass?.toUpperCase()}]
                    </option>
                  );
                })}
              </select>
              <p className="mt-1 text-[10px] text-[#cbb06a]">{WEAPON_CLASSES[activeWeapon.weaponClass ?? 'jian'].passiveDesc}</p>
            </div>

            <button
              type="button"
              disabled={busy}
              onClick={onToggleSandboxParryBonus}
              className={`w-full text-left border px-2.5 py-1.5 text-[10px] cursor-pointer transition-colors ${
                sandboxParryBonus
                  ? 'border-[#82bec9] bg-[#82bec9]/18 text-[#d4f2ea]'
                  : 'border-[#cbb06a]/22 bg-[#15120f] text-[#a39883] hover:text-[#e7decb]'
              }`}
            >
              Cloud Pivot Meridian: {sandboxParryBonus ? 'ON (+6% Window)' : 'OFF'}
            </button>

            <div>
              <div className="flex items-center gap-1 text-[9px] uppercase tracking-[0.2em] text-[#cbb06a] mb-1">
                <Layers className="w-3 h-3" />
                Arena Biome
              </div>
              <div className="grid grid-cols-2 gap-1">
                {BIOME_OPTIONS.map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => onChangeBiome(b.id)}
                    className={`px-1.5 py-1 text-[10px] border cursor-pointer transition-colors ${
                      sandboxBiome === b.id
                        ? 'border-[#cbb06a] bg-[#cbb06a]/22 text-[#f5ecd7]'
                        : 'border-[#cbb06a]/18 bg-[#15120f] text-[#9b907d] hover:text-[#eee4cf]'
                    }`}
                  >
                    {b.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="hidden md:block w-1" />
        )}

        {/* Center Timing Feedback / Active Bar */}
        <div className="flex-1 flex flex-col items-center justify-center gap-3">
          {stats.lastFeedback && !qte?.active && !reaction?.active && (
            <div
              className={`border px-5 py-2.5 text-center shadow-[0_14px_34px_rgba(0,0,0,0.75)] ${
                stats.lastTone === 'perfect'
                  ? 'border-[#e5ca87]/80 bg-[#1c170f]/94 text-[#f8e6b4]'
                  : stats.lastTone === 'good'
                    ? 'border-[#76ab9d]/75 bg-[#101a17]/94 text-[#b8e5da]'
                    : 'border-[#c94954]/75 bg-[#1b1011]/94 text-[#f2a7ae]'
              }`}
            >
              <div className="font-serif-title text-[18px] tracking-[0.12em]">
                {stats.lastFeedback}
              </div>
              {stats.lastOffsetMs !== null && (
                <div className="text-[11px] opacity-90 tabular-nums mt-0.5">
                  {stats.lastOffsetMs === 0
                    ? 'Dead-center timing (0 ms)'
                    : stats.lastOffsetMs < 0
                      ? `${Math.abs(stats.lastOffsetMs)} ms early`
                      : `${stats.lastOffsetMs} ms late`}
                </div>
              )}
            </div>
          )}

          {/* Multi-Beat Attack QTE Practice Bar */}
          {qte?.active && (
            <div className="pointer-events-auto w-[430px] max-w-[90vw] border border-[#cbb06a]/70 bg-[#0d0b0a]/92 p-4 shadow-[0_16px_40px_rgba(0,0,0,0.82)]">
              <div className="flex items-center justify-between text-[11px] uppercase tracking-[0.18em] text-[#e5ca87] mb-2">
                <span>{qte.label}</span>
                <span>
                  Beat {Math.min(qte.totalHits, qte.hitsDone + 1)}/{qte.totalHits} · Space
                </span>
              </div>
              <div className="relative h-5 w-full bg-[#1d1915] border border-[#cbb06a]/35 overflow-hidden">
                <div
                  className="absolute inset-y-0 bg-[#e5ca87]/35 border-x border-[#f4dd9b]"
                  style={{
                    left: `${qte.sweetStart * 100}%`,
                    width: `${(qte.sweetEnd - qte.sweetStart) * 100}%`,
                  }}
                />
                <div
                  className="absolute inset-y-0 w-1.5 bg-[#fff5d8] shadow-[0_0_12px_#e5ca87]"
                  style={{ left: `${Math.min(99, Math.max(0, qte.progress * 100))}%` }}
                />
              </div>
              <button
                type="button"
                onClick={onTriggerQte}
                className="mt-3 w-full border border-[#cbb06a]/65 bg-[#cbb06a]/15 hover:bg-[#cbb06a]/28 py-2 text-[11px] uppercase tracking-[0.22em] text-[#f5ecd7] cursor-pointer"
              >
                Strike Now [Space]
              </button>
            </div>
          )}

          {/* Full Multi-Hit Enemy Reaction Practice Bar */}
          {reaction?.active && (
            <div className="pointer-events-auto w-[450px] max-w-[92vw] border border-[#c94954]/70 bg-[#0d0b0a]/92 p-4 shadow-[0_16px_40px_rgba(0,0,0,0.82)]">
              <div className="flex items-baseline justify-between gap-2 mb-1">
                <span className="font-serif-title text-[15px] text-[#f5ecd7]">
                  {reaction.attackName}
                </span>
                <span className="text-[10px] uppercase tracking-[0.18em] text-[#f09ba2]">
                  Hit {reaction.hitIndex}/{reaction.totalHits}
                  {reaction.isUnparryable ? ' · Dodge Only' : ''}
                </span>
              </div>
              <p className="text-[11px] text-[#b4a892] mb-2">
                {reaction.feedback ? (
                  <span className="text-[#f2d68d] font-semibold">{reaction.feedback}</span>
                ) : (
                  reaction.telegraph
                )}
              </p>
              <div className="relative h-5 w-full bg-[#1a1614] border border-[#cbb06a]/30 overflow-hidden">
                <div
                  className="absolute inset-y-0 bg-[#76ab9d]/28 border-x border-[#76ab9d]/70"
                  style={{
                    left: `${reaction.windowStart * 100}%`,
                    width: `${Math.max(4, (reaction.windowEnd - reaction.windowStart) * 100)}%`,
                  }}
                />
                {!reaction.isUnparryable && (
                  <div
                    className="absolute inset-y-0 bg-[#e5ca87]/42 border-x border-[#f6e3a8]"
                    style={{
                      left: `${reaction.parryWindowStart * 100}%`,
                      width: `${Math.max(3, (reaction.parryWindowEnd - reaction.parryWindowStart) * 100)}%`,
                    }}
                  />
                )}
                <div
                  className="absolute inset-y-0 w-1.5 bg-[#fff5d8] shadow-[0_0_12px_#e5ca87]"
                  style={{ left: `${Math.min(99, Math.max(0, reaction.progress * 100))}%` }}
                />
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={reaction.isUnparryable}
                  onClick={() => onReactionInput('parry')}
                  className="border border-[#e5ca87]/70 bg-[#e5ca87]/15 hover:bg-[#e5ca87]/28 disabled:opacity-35 py-2 text-[11px] uppercase tracking-[0.2em] text-[#f8e6b4] cursor-pointer"
                >
                  Parry [E / F]
                </button>
                <button
                  type="button"
                  onClick={() => onReactionInput('dodge')}
                  className="border border-[#76ab9d]/70 bg-[#76ab9d]/15 hover:bg-[#76ab9d]/28 py-2 text-[11px] uppercase tracking-[0.2em] text-[#bfe9de] cursor-pointer"
                >
                  Dodge [Space]
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="hidden md:block w-[12px]" />
      </div>

      {/* Bottom Controls */}
      <div className="pointer-events-auto flex flex-col lg:flex-row items-stretch lg:items-end justify-between gap-3">
        {/* Opponent & Pattern Selector */}
        <div className="border border-[#cbb06a]/38 bg-[#0d0b0a]/90 p-3 flex-1 max-w-[740px]">
          <div className="flex flex-wrap gap-1.5 mb-2.5">
            {ALL_ENEMY_IDS.map((eid) => {
              const e = ENEMY_TEMPLATES[eid];
              const active = eid === selectedEnemyId;
              return (
                <button
                  key={eid}
                  type="button"
                  disabled={busy}
                  onClick={() => onChangeEnemy(eid)}
                  className={`px-2.5 py-1 text-[10px] uppercase tracking-[0.14em] border transition-colors cursor-pointer disabled:opacity-50 ${
                    active
                      ? 'border-[#cbb06a] bg-[#cbb06a]/20 text-[#f8f0dd]'
                      : 'border-[#cbb06a]/20 bg-[#15120f] text-[#a79c84] hover:text-[#eee4cf]'
                  }`}
                >
                  {e.name}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[9px] uppercase tracking-[0.2em] text-[#8d826e] mr-1">
              Pattern:
            </span>
            {patterns.map((pat, idx) => (
              <button
                key={pat.id}
                type="button"
                disabled={busy}
                onClick={() => onChangePatternIdx(idx)}
                className={`px-2 py-0.5 text-[10px] border cursor-pointer disabled:opacity-50 ${
                  selectedPatternIdx % Math.max(1, patterns.length) === idx
                    ? 'border-[#76ab9d] bg-[#76ab9d]/18 text-[#d4f2ea]'
                    : 'border-[#cbb06a]/18 text-[#9b907d] hover:text-[#e7decb]'
                }`}
              >
                {pat.name}
                {pat.hits > 1 ? ` ×${pat.hits}` : ''}
                {pat.isUnparryable ? ' (Dodge)' : pat.isDelayed ? ' (Delay)' : ''}
              </button>
            ))}
          </div>
          {activePattern && (
            <p className="text-[10px] text-[#a89c86] mt-1.5">
              Telegraph: <span className="text-[#dfd4be]">{activePattern.telegraphText}</span>
              {' · '}
              {activePattern.hits} hit{activePattern.hits > 1 ? 's' : ''} combo
            </p>
          )}
        </div>

        {/* Drill Action Buttons */}
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={busy || activeArt.isDefensive}
            onClick={onPracticeAttack}
            className="flex items-center gap-2 border border-[#cbb06a]/70 bg-[#1d1710]/94 hover:bg-[#2a2116] disabled:opacity-45 px-4 py-3 text-[11px] uppercase tracking-[0.18em] text-[#f5e7c2] cursor-pointer transition-colors"
          >
            <Swords className="w-4 h-4 text-[#cbb06a]" />
            {activeArt.qteCount > 1 ? `${activeArt.name} (${activeArt.qteCount}×)` : 'Attack QTE'}
          </button>
          <button
            type="button"
            disabled={busy || Boolean(activePattern?.isUnparryable)}
            onClick={() => onPracticeDefense('parry')}
            className="flex items-center gap-2 border border-[#e5ca87]/65 bg-[#1b1610]/94 hover:bg-[#272015] disabled:opacity-40 px-4 py-3 text-[11px] uppercase tracking-[0.18em] text-[#f5e4b4] cursor-pointer transition-colors"
          >
            <Shield className="w-4 h-4 text-[#e5ca87]" />
            {activePattern && activePattern.hits > 1 ? `Parry Combo (×${activePattern.hits})` : 'Parry Drill'}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => onPracticeDefense('dodge')}
            className="flex items-center gap-2 border border-[#76ab9d]/65 bg-[#101917]/94 hover:bg-[#172521] disabled:opacity-45 px-4 py-3 text-[11px] uppercase tracking-[0.18em] text-[#bfe9de] cursor-pointer transition-colors"
          >
            <Zap className="w-4 h-4 text-[#76ab9d]" />
            {activePattern && activePattern.hits > 1 ? `Dodge Combo (×${activePattern.hits})` : 'Dodge Drill'}
          </button>
        </div>
      </div>
    </div>
  );
};
