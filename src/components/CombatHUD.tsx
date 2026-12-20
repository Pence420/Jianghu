import { FighterPortrait } from './FighterPortrait';
import { pathBonus, pathRank, paths, linkRule } from '../game/paths';
import { BeatMeter } from './BeatMeter';
import { TechniqueCard } from './TechniqueCard';
import { IntentMark } from './StageMarks';
import { heroLane, lane } from '../game/inkStage';
import { Heart, Coins, Droplet, Flame, FlaskRound } from 'lucide-react';
import { DefenseControls, DuelWheel } from './DuelControls';
import React, { useEffect, useState } from 'react';
import { BookOpen, Pause, Shield, SlidersHorizontal, Volume2, VolumeX } from 'lucide-react';
import {
  ALL_MARTIAL_ARTS,
  CONSUMABLES,
  CONSUMABLE_IDS,
  DAMAGE_TYPE_META,
  MAX_CONSUMABLE_SLOTS,
  RELICS,
  STATUS_EFFECT_META,
} from '../game/data';
import {
  canExecuteEnemy,
  computeDamagePreview,
  computeEffectiveBasicAttack,
  getCultivationRankDef,
  getEnemyPatternById,
  getGuardShieldAmount,
  getWeaponClassDef,
} from '../game/rogueliteEngine';
import type {
  ActiveQTEState,
  AnimationSpeed,
  AppSettings,
  CombatLogEntry,
  CombatPhase,
  CombatantTurn,
  ConsumableId,
  DamagePopup,
  DamagePreviewInfo,
  EnemyIntentType,
  EnemyRuntime,
  MartialArtDef,
  MartialArtId,
  PlayerState,
  ReactionPromptState,
} from '../game/types';

import {
  ClairRadialArc,
  CornerOrnaments,
  DiamondApCrest,
  HairlineDivider,
  InkBrushBackdrop,
} from './ClairFrame';
import { CombatLogPanel } from './CombatLogPanel';
import { InfoTooltip } from './InfoTooltip';

interface CombatHUDProps {
  player: PlayerState;
  enemies: EnemyRuntime[];
  selectedTargetUid: string;
  turnQueue: CombatantTurn[];
  combatPhase: CombatPhase;
  qteState: ActiveQTEState;
  reactionState: ReactionPromptState;
  popups: DamagePopup[];
  combatBanner: string | null;
  combatLog: CombatLogEntry[];
  settings: AppSettings;
  isFirstAttackInBattle?: boolean;
  onSelectTarget: (uid: string) => void;
  onSelectSkill: (artId: MartialArtId) => void;
  onExecuteEnemy: () => void;
  onGuardTurn: () => void;
  onUseConsumable: (cid: ConsumableId) => void;
  onTriggerQte: () => void;
  onReactionInput: (kind: 'parry' | 'dodge') => void;
  onContinuePhase2: () => void;
  onOpenMartialArts: () => void;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onTogglePause: () => void;
  onSubmenuOpenChange?: (isOpen: boolean) => void;
  submenuCloseKey?: number;
  hotkeysDisabled?: boolean;
}

const INTENT_META: Record<EnemyIntentType, { label: string; color: string }> = {
  attack: { label: 'Strike', color: '#e06d76' },
  heavy: { label: 'Heavy Blow', color: '#d9793b' },
  multi_hit: { label: 'Multi-Hit', color: '#e5ca87' },
  delayed: { label: 'Delayed', color: '#82bec9' },
  charge: { label: 'Charging Qi', color: '#b57edc' },
  counter: { label: 'Counter Stance', color: '#cbb06a' },
  debuff: { label: 'Venom / Debuff', color: '#63b584' },
  ultimate: { label: 'ULTIMATE', color: '#f5e1a8' },
};

type RadialSubmenu = 'root' | 'arts' | 'items';

const KeycapBadge: React.FC<{
  label: string;
  accentHex?: string;
  solid?: boolean;
  muted?: boolean;
}> = ({ label, accentHex = '#cbb06a', solid = false, muted = false }) => (
  <span
    className={`relative z-10 w-8 h-8 shrink-0 rounded-full flex items-center justify-center font-mono-tabular ${
      label.length > 1 ? 'text-[9px] tracking-tighter' : 'text-[12px]'
    } font-bold border transition-transform duration-150 group-hover:scale-110 ${
      muted ? 'opacity-60' : ''
    }`}
    style={{
      borderColor: accentHex,
      backgroundColor: solid ? accentHex : 'rgba(8, 11, 16, 0.94)',
      color: solid ? '#0a0d12' : '#f5f0e6',
      boxShadow: `0 0 0 2px rgba(5, 7, 10, 0.85), 0 0 12px ${accentHex}44`,
    }}
  >
    {label}
  </span>
);

export const CombatHUD: React.FC<CombatHUDProps> = ({
  player,
  enemies,
  selectedTargetUid,
  turnQueue,
  combatPhase,
  qteState,
  reactionState,
  popups,
  combatBanner,
  combatLog,
  settings,
  isFirstAttackInBattle = false,
  onSelectTarget,
  onSelectSkill,
  onExecuteEnemy,
  onGuardTurn,
  onUseConsumable,
  onTriggerQte,
  onReactionInput,
  onContinuePhase2,
  onOpenMartialArts,
  onUpdateSettings,
  onTogglePause,
  onSubmenuOpenChange,
  submenuCloseKey = 0,
  hotkeysDisabled = false,
}) => {
  const [submenu, setSubmenu] = useState<RadialSubmenu>('root');
  const [logOpen, setLogOpen] = useState(false);
  const [preview, setPreview] = useState<DamagePreviewInfo | null>(null);
  const isPlayerTurn = combatPhase === 'player_select';

  const basicAttack = computeEffectiveBasicAttack(player);
  const rankDef = getCultivationRankDef(player);
  const selectedEnemy =
    enemies.find((e) => e.uid === selectedTargetUid && e.alive) ?? enemies.find((e) => e.alive) ?? null;
  const boss = enemies.find(e=>e.tier==='boss');
  const targetExecutable = canExecuteEnemy(player, selectedEnemy);
  const guardShieldAmt = getGuardShieldAmount(player);
  const momentumPct = Math.max(0, Math.min(100, player.momentum ?? 0));
  const canLink = player.lastArt && player.equippedMartialArts.some((id) => id !== player.lastArt);
  const equippedArts = player.equippedMartialArts
    .map((id) => ALL_MARTIAL_ARTS[id])
    .filter((a): a is MartialArtDef => Boolean(a));
  const ownedConsumables = CONSUMABLE_IDS.filter((cid) => (player.consumables[cid] ?? 0) > 0);
  const totalConsumables = ownedConsumables.reduce((sum, cid) => sum + (player.consumables[cid] ?? 0), 0);
  const hasAffordableArt = equippedArts.some(
    (art) => player.ap >= art.apCost && player.qi >= (art.qiCost ?? 0),
  );

  // Reset submenu back to root when turn switches away or Escape requested by App
  useEffect(() => {
    if (!isPlayerTurn) {
      setSubmenu('root');
      setPreview(null);
    }
  }, [isPlayerTurn]);

  useEffect(() => {
    if (submenuCloseKey > 0) {
      setSubmenu('root');
    }
  }, [submenuCloseKey]);

  useEffect(() => {
    onSubmenuOpenChange?.(isPlayerTurn && submenu !== 'root');
  }, [isPlayerTurn, onSubmenuOpenChange, submenu]);

  // Quick keyboard navigation for the Clair Obscur radial menu
  useEffect(() => {
    if (!isPlayerTurn || hotkeysDisabled) return;
    const onKey = (ev: KeyboardEvent) => {
      if (ev.repeat) return;
      const k = ev.key.toLowerCase();
      if (submenu === 'root') {
        if (k === 'a' || k === 'f') {
          ev.preventDefault();
          onSelectSkill('basic_slash');
        } else if (k === 'w' || k === 'q') {
          ev.preventDefault();
          setSubmenu('arts');
        } else if (k === 'i') {
          ev.preventDefault();
          setSubmenu('items');
        } else if (k === 'g') {
          ev.preventDefault();
          onGuardTurn();
        } else if (k === 'x' && targetExecutable) {
          ev.preventDefault();
          onExecuteEnemy();
        }
      } else if (submenu === 'arts') {
        const idx = ['1', '2', '3', '4'].indexOf(k);
        if (idx >= 0 && equippedArts[idx]) {
          const art = equippedArts[idx];
          const affordable = player.ap >= art.apCost && player.qi >= (art.qiCost ?? 0);
          if (affordable) {
            ev.preventDefault();
            onSelectSkill(art.id);
          }
        }
      } else if (submenu === 'items') {
        const idx = ['1', '2', '3'].indexOf(k);
        if (idx >= 0 && ownedConsumables[idx]) {
          ev.preventDefault();
          onUseConsumable(ownedConsumables[idx]);
          setSubmenu('root');
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [
    equippedArts,
    hotkeysDisabled,
    isPlayerTurn,
    onExecuteEnemy,
    onGuardTurn,
    onSelectSkill,
    onUseConsumable,
    ownedConsumables,
    player.ap,
    player.qi,
    submenu,
    targetExecutable,
  ]);

  const qiPct = Math.max(0, Math.min(100, (player.qi / Math.max(1, player.maxQi)) * 100));

  return (
    <div className="battle-stage pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-3 sm:p-4 select-none">
      {/* Dramatic Clair Obscur ink edge framing */}
      <div className="pointer-events-none fixed inset-0 combat-ink-vignette -z-10" aria-hidden="true" />

      {/* Floating Damage, Resonance & Status Popups */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {popups.map((p) => {
          const color =
            p.tone === 'crit' || p.tone === 'parry' || p.tone === 'stagger' || p.tone === 'cultivation'
              ? '#e5ca87'
              : p.tone === 'resonance'
                ? '#f5a962'
                : p.tone === 'heal' || p.tone === 'poison'
                  ? '#76ab9d'
                  : p.tone === 'dodge' || p.tone === 'relic' || p.tone === 'freeze'
                    ? '#82bec9'
                    : p.tone === 'burn'
                      ? '#d9793b'
                      : p.tone === 'enemy' || p.tone === 'bleed'
                        ? '#c94954'
                        : '#f2ece1';
          return (
            <div
              key={p.id}
              style={{ left: `${p.x}%`, top: `${p.y}%`, color }}
              className="damage-pop absolute -translate-x-1/2 -translate-y-1/2 text-center font-mono-tabular"
            >
              <div className="text-xl sm:text-2xl font-bold drop-shadow-[0_2px_4px_rgba(0,0,0,0.92)]">
                {p.text}
              </div>
              {p.subtext && (
                <div className="text-[11px] font-sans font-semibold text-[#f2ece1] bg-[#080a0f]/88 px-1.5 py-0.5 border border-white/15 whitespace-nowrap">
                  {p.subtext}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="stage-head war-band">
        <div className="stage-stock">
          <span title="Health">
            <Heart fill="currentColor" />
            {player.hp}
            <small>/{player.maxHp}</small>
          </span>
          <span title="Gold">
            <Coins />
            {player.gold}
          </span>
          <span title="Qi">
            <Droplet fill="currentColor" />
            {player.qi}
            <small>/{player.maxQi}</small>
          </span>
          <span title="Momentum">
            <Flame />
            {momentumPct}
            <small>/100</small>
          </span>
          <span title="Consumables">
            <FlaskRound />
            {totalConsumables}
          </span>
        </div>
        <div className="initiative" aria-label="Turn order">
          {turnQueue.slice(0, 5).map((t, idx) => {
            const foe = enemies.find((e) => e.uid === t.uid);
            return (
              <span
                key={t.uid + '_' + idx}
                className={t.kind}
                title={t.name}
                aria-label={t.name}
                aria-current={idx === 0 ? 'step' : undefined}
              >
                <FighterPortrait id={foe?.archetypeId ?? 'player'} phase2={foe?.phase === 2} />
              </span>
            );
          })}
        </div>
        <div className="path-strip">
          <b>{rankDef.name}</b>
          {Array.from(new Set(player.paths)).map((id) => (
            <span
              key={id}
              style={{ color: paths[id].color }}
              title={paths[id].name + ' · ' + paths[id].effect(pathRank(player, id))}
            >
              {paths[id].seal} ×{pathRank(player, id)}
            </span>
          ))}
          {player.paths.length === 0 && (
            <span>
              {player.cultivationXp} / {player.cultivationXpNext} XP
            </span>
          )}
        </div>
        {/* Enemy Target Cards (1 to 3 simultaneous enemies) */}
        <div className="target-lanes">
          {enemies.map((enemy, index) => {
            const isSelected = enemy.uid === selectedTargetUid && enemy.alive;
            const hpPct = Math.max(0, Math.min(100, (enemy.hp / enemy.maxHp) * 100));
            const posturePct = Math.max(0, Math.min(100, (enemy.posture / enemy.maxPosture) * 100));
            const nextPat = getEnemyPatternById(enemy, enemy.nextPatternId);
            const intentMeta = INTENT_META[nextPat.intent] ?? INTENT_META.attack;

            const x = lane(index, enemies.length) * 100;
            const intent =
              enemy.staggeredTurns > 0
                ? 'Broken (+40% DMG)'
                : enemy.counterStance
                  ? 'Counter stance'
                  : enemy.chargeTurns > 0 || nextPat.isUnparryable
                    ? 'Unparryable'
                    : intentMeta.label + (nextPat.hits > 1 ? ' ×' + nextPat.hits : '');
            return (
              <React.Fragment key={enemy.uid}>
                {enemy.alive && isPlayerTurn && (
                  <IntentMark
                    x={x}
                    count={enemies.length}
                    selected={isSelected}
                    label={intent}
                    color={intentMeta.color}
                  />
                )}
                <button
                  type="button"
                  disabled={!enemy.alive}
                  aria-pressed={isSelected}
                  title={enemy.name + ' · ' + intent + ' · ' + nextPat.name}
                  onClick={() => enemy.alive && onSelectTarget(enemy.uid)}
                  className="stage-mark foe pointer-events-auto"
                  data-party={enemies.length}
                  style={{
                    left: x + '%',
                    width: enemies.length === 1 ? '21vw' : enemies.length === 2 ? '16vw' : '13vw',
                  }}
                >
                  <FighterPortrait id={enemy.archetypeId} phase2={enemy.phase === 2} />
                  <strong>{enemy.name}</strong>
                  <div className="plate-type">
                    {enemy.tier}
                    {enemy.phase === 2 ? ' · Phase II' : ''}
                  </div>
                  <div className="life-track">
                    <i style={{ width: hpPct + '%' }} />
                    <b>{enemy.alive ? enemy.hp + '/' + enemy.maxHp : 'Defeated'}</b>
                  </div>
                  <div className="posture-track">
                    <i style={{ width: posturePct + '%' }} />
                  </div>
                  {enemy.alive && (
                    <span className="plate-resource">
                      Posture {enemy.posture}/{enemy.maxPosture}
                    </span>
                  )}
                  {/* Statuses with InfoTooltip */}
                  {enemy.statuses.length > 0 && (
                    <div className="mt-1 flex flex-wrap gap-2 text-[10px]">
                      {enemy.statuses.map((st) => {
                        const meta = STATUS_EFFECT_META[st.id];
                        return (
                          <InfoTooltip
                            key={st.id}
                            title={meta.name}
                            chineseTitle={meta.wuxiaName}
                            subtitle={`Stacks: ${st.stacks} · ${st.turnsRemaining} turns left`}
                            body={meta.shortDesc}
                            accentHex={meta.colorHex}
                            position="top"
                          >
                            <span
                              style={{ color: meta.colorHex }}
                              className="underline decoration-dotted underline-offset-2"
                            >
                              {meta.name} ×{st.stacks} ({st.turnsRemaining}t)
                            </span>
                          </InfoTooltip>
                        );
                      })}
                    </div>
                  )}
                </button>
              </React.Fragment>
            );
          })}
        </div>

        {selectedEnemy && (
          <div className="stage-weakness">
            <span>{selectedEnemy.name}</span>
            <span>
              Weak{' '}
              {selectedEnemy.weaknesses.map((w) => (
                <b key={w} style={{ color: DAMAGE_TYPE_META[w].colorHex }}>
                  {' '}
                  {DAMAGE_TYPE_META[w].label}
                </b>
              ))}
            </span>
            <span>Res {selectedEnemy.resistances.map((w) => DAMAGE_TYPE_META[w].label).join('/')}</span>
          </div>
        )}
        {/* Top-Right Compact Utility Controls */}
        <div className="war-tools pointer-events-auto flex items-center gap-1.5">
          <button
            type="button"
            onClick={onOpenMartialArts}
            title="Inspect Martial Arts, Resonances & Relics"
            className="flex items-center gap-1 border border-[#cbb06a]/30 bg-[#090c11]/92 px-2.5 py-1.5 text-xs text-[#dfd8cc] hover:border-[#cbb06a] cursor-pointer"
          >
            <BookOpen className="w-3.5 h-3.5 text-[#cbb06a]" />
            <span className="hidden sm:inline">Scrolls</span>
          </button>

          <div className="flex items-center border border-[#cbb06a]/30 bg-[#090c11]/92 p-0.5">
            {([1, 1.5, 2] as AnimationSpeed[]).map((spd) => (
              <button
                key={spd}
                type="button"
                onClick={() => onUpdateSettings({ animationSpeed: spd, fastMode: spd > 1 })}
                className={`px-1.5 py-1 text-[10px] cursor-pointer ${
                  settings.animationSpeed === spd
                    ? 'bg-[#76ab9d] text-[#090c10] font-semibold'
                    : 'text-[#b0a89b] hover:text-[#f2ece1]'
                }`}
              >
                {spd}x
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => onUpdateSettings({ showDebug: !settings.showDebug })}
            title="Performance Overlay"
            className={`border px-2 py-1.5 text-xs cursor-pointer ${
              settings.showDebug
                ? 'border-[#cbb06a] bg-[#1d1911] text-[#e5ca87]'
                : 'border-[#cbb06a]/30 bg-[#090c11]/92 text-[#b0a89b]'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() => onUpdateSettings({ muted: !settings.muted })}
            aria-label="Toggle Mute"
            className="border border-[#cbb06a]/30 bg-[#090c11]/92 p-1.5 text-[#b0a89b] hover:text-[#f2ece1] cursor-pointer"
          >
            {settings.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={onTogglePause}
            aria-label="Pause Menu"
            className="border border-[#cbb06a]/30 bg-[#090c11]/92 p-1.5 text-[#b0a89b] hover:text-[#f2ece1] cursor-pointer"
          >
            <Pause className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* CLAIR OBSCUR: EXPEDITION 33 STYLE RADIAL INK-BRUSH COMMAND HUB */}
      {isPlayerTurn && (
        <div
          className="pointer-events-none fixed z-30 hidden md:block desktop-commands"
          data-count={enemies.length}
          data-submenu={submenu}
        >
          <div className="relative w-12 h-12">
            {/* Golden Astrolabe Crescent & Sumi-e Gold Leaf Splash */}
            <ClairRadialArc activeGlow={submenu !== 'root' || hasAffordableArt} />

            <div className="command-crest">
              <DiamondApCrest ap={player.ap} activeGlow={player.ap > 0} />
              {player.swordIntent > 0 && <span>{player.swordIntent} Intent</span>}
            </div>

            {/* ROOT RADIAL FAN */}
            {submenu === 'root' && (
              <>
                {/* LEFT FLANK: Guard (mirroring Expedition 33's Aim [LT]) */}
                <div
                  className="pointer-events-auto absolute -left-[205px] -top-[48px] -rotate-[9deg] ink-slice-item"
                  style={{ '--stagger': 1 } as React.CSSProperties}
                >
                  <button
                    type="button"
                    onClick={onGuardTurn}
                    onMouseEnter={() =>
                      setPreview({
                        label: 'Guard Stance',
                        minDamage: 0,
                        maxDamage: 0,
                        postureDamage: 0,
                        tag: 'neutral',
                        note: `+${guardShieldAmt} Shield · +1 Qi · +10 Momentum`,
                      })
                    }
                    onMouseLeave={() => setPreview(null)}
                    className="group relative flex items-center justify-end gap-3 h-[48px] w-[198px] pr-3 pl-5 text-right cursor-pointer transition-transform duration-150 hover:-translate-x-2 hover:scale-[1.03]"
                  >
                    <InkBrushBackdrop direction="left" accentHex="#cbb06a" />
                    <div className="relative z-10 min-w-0">
                      <div className="font-display text-[23px] font-semibold leading-none tracking-[0.02em] text-[#f2ece1] group-hover:text-[#f5e1a8] drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)]">
                        Guard
                      </div>
                      <div className="text-[12px] text-[#cfc5b4]/90 mt-0.5 tracking-wide">
                        +{guardShieldAmt} Shield · +1 Qi
                      </div>
                    </div>
                    <KeycapBadge label="G" accentHex="#cbb06a" />
                  </button>
                </div>

                {/* CONDITIONAL LEFT FLANK: Execute [X] when target is Staggered & Low HP */}
                {targetExecutable && selectedEnemy && (
                  <div
                    className="pointer-events-auto absolute -left-[207px] top-[31px] rotate-[6deg] ink-slice-item"
                    style={{ '--stagger': 0 } as React.CSSProperties}
                  >
                    <button
                      type="button"
                      onClick={onExecuteEnemy}
                      onMouseEnter={() =>
                        setPreview(
                          computeDamagePreview(player, basicAttack, selectedEnemy, { isExecute: true }),
                        )
                      }
                      onMouseLeave={() => setPreview(null)}
                      className="group relative flex items-center justify-end gap-3 h-[50px] w-[208px] pr-3 pl-5 text-right cursor-pointer transition-transform duration-150 hover:-translate-x-2 hover:scale-[1.04]"
                    >
                      <InkBrushBackdrop direction="left" active accentHex="#c94954" />
                      <div className="relative z-10 min-w-0">
                        <div className="font-display text-[23px] font-bold leading-none tracking-[0.03em] text-[#ffb2aa] group-hover:text-[#fff1ef] drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)]">
                          Execute
                        </div>
                        <div className="text-[12px] text-[#f2b8b3] mt-0.5">Finish {selectedEnemy.name}</div>
                      </div>
                      <KeycapBadge label="X" accentHex="#c94954" solid />
                    </button>
                  </div>
                )}

                {/* RIGHT ARC TOP: Items [I] */}
                <div
                  className="pointer-events-auto absolute left-[69px] -top-[71px] -rotate-[13deg] ink-slice-item"
                  style={{ '--stagger': 0 } as React.CSSProperties}
                >
                  <button
                    type="button"
                    onClick={() => setSubmenu('items')}
                    className="group relative flex items-center gap-2.5 h-[50px] w-[223px] pl-2.5 pr-7 text-left cursor-pointer transition-transform duration-150 hover:translate-x-2.5 hover:scale-[1.03]"
                  >
                    <InkBrushBackdrop direction="right" active={totalConsumables > 0} accentHex="#82bec9" />
                    <KeycapBadge
                      label="I"
                      accentHex={totalConsumables > 0 ? '#e5ca87' : '#82bec9'}
                      solid={totalConsumables > 0}
                    />
                    <div className="relative z-10 min-w-0">
                      <div className="font-display text-[23px] font-semibold leading-none tracking-[0.02em] text-[#f2ece1] group-hover:text-[#d9f3f8] drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)]">
                        Items
                      </div>
                      <div className="text-[12px] text-[#a9cfd6] mt-0.5">
                        {totalConsumables}/{MAX_CONSUMABLE_SLOTS} Vials
                      </div>
                    </div>
                  </button>
                </div>

                {/* RIGHT ARC MID: Martial Arts / Skills [W] */}
                <div
                  className="pointer-events-auto absolute left-[87px] -top-[2px] -rotate-[2deg] ink-slice-item"
                  style={{ '--stagger': 1 } as React.CSSProperties}
                >
                  <button
                    type="button"
                    onClick={() => setSubmenu('arts')}
                    className="group relative flex items-center gap-2.5 h-[54px] w-[237px] pl-2.5 pr-7 text-left cursor-pointer transition-transform duration-150 hover:translate-x-2.5 hover:scale-[1.03]"
                  >
                    <InkBrushBackdrop
                      direction="right"
                      active={hasAffordableArt || equippedArts.length > 0}
                      accentHex="#76ab9d"
                    />
                    <KeycapBadge label="W" accentHex="#76ab9d" />
                    <div className="relative z-10 min-w-0">
                      <div className="font-display text-[23px] font-bold leading-none tracking-[0.02em] text-[#f5f0e6] group-hover:text-[#e5ca87] drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)]">
                        Skills
                      </div>
                      <div className="text-[12px] text-[#a7cfc2] mt-0.5">
                        {equippedArts.length}/4 Arts{hasAffordableArt ? ' · Ready' : ''}
                      </div>
                    </div>
                  </button>
                </div>

                {/* RIGHT ARC BOTTOM: Primary Attack / Evolved Blade [A] */}
                <div
                  className="pointer-events-auto absolute left-[69px] top-[69px] rotate-[10deg] ink-slice-item"
                  style={{ '--stagger': 2 } as React.CSSProperties}
                >
                  <button
                    type="button"
                    onClick={() => onSelectSkill('basic_slash')}
                    onMouseEnter={() =>
                      setPreview(
                        computeDamagePreview(player, basicAttack, selectedEnemy, {
                          isFirstAttack: isFirstAttackInBattle,
                        }),
                      )
                    }
                    onMouseLeave={() => setPreview(null)}
                    className="group relative flex items-center gap-2.5 h-[52px] w-[236px] pl-2.5 pr-7 text-left cursor-pointer transition-transform duration-150 hover:translate-x-2.5 hover:scale-[1.03]"
                  >
                    <InkBrushBackdrop direction="right" active accentHex={basicAttack.accentHex} />
                    <KeycapBadge label="A" accentHex="#76ab9d" />
                    <div className="relative z-10 min-w-0">
                      <div
                        className="font-display text-[23px] font-bold leading-none tracking-[0.02em] truncate drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)]"
                        style={{ color: basicAttack.accentHex }}
                      >
                        {basicAttack.name}
                      </div>
                      <div className="text-[12px] text-[#d6cebf] mt-0.5">+1 AP · +1 Qi</div>
                    </div>
                  </button>
                </div>
              </>
            )}

            {submenu !== 'root' && (
              <div className="technique-hand pointer-events-auto">
                <button type="button" onClick={() => setSubmenu('root')} className="hand-back">
                  ← Back · Esc
                </button>
                {submenu === 'arts' ? (
                  equippedArts.length === 0 ? (
                    <div className="empty-hand">
                      No active techniques. Find a scroll on the map, or equip one between battles.
                    </div>
                  ) : (
                    equippedArts.map((art, idx) => (
                      <TechniqueCard
                        key={art.id}
                        entry={art}
                        artId={art.id}
                        bonus={pathBonus(player, art, selectedEnemy)}
                        shortcut={idx + 1}
                        angle={(idx - (equippedArts.length - 1) / 2) * 5}
                        disabled={player.ap < art.apCost || player.qi < (art.qiCost ?? 0)}
                        onClick={() => onSelectSkill(art.id)}
                        onMouseEnter={() =>
                          setPreview(
                            computeDamagePreview(player, art, selectedEnemy, {
                              isFirstAttack: isFirstAttackInBattle,
                            }),
                          )
                        }
                        onMouseLeave={() => setPreview(null)}
                      >
                        {player.upgradedMartialArts.includes(art.id) ? '+ ' : ''}
                        {DAMAGE_TYPE_META[art.damageType].label} · {art.apCost} AP{' '}
                        {art.qiCost ? ' · ' + art.qiCost + ' Qi' : ''}
                      </TechniqueCard>
                    ))
                  )
                ) : ownedConsumables.length === 0 ? (
                  <div className="empty-hand">Satchel empty. No vials or elixirs remaining.</div>
                ) : (
                  ownedConsumables.map((cid, idx) => {
                    const c = CONSUMABLES[cid];
                    return (
                      <TechniqueCard
                        key={cid}
                        entry={c}
                        shortcut={idx + 1}
                        angle={(idx - (ownedConsumables.length - 1) / 2) * 5}
                        onClick={() => {
                          onUseConsumable(cid);
                          setSubmenu('root');
                        }}
                      >
                        ×{player.consumables[cid]} · {c.isOffensive ? selectedEnemy?.name : 'Self'}
                      </TechniqueCard>
                    );
                  })
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* CENTER OVERLAYS: Combat Banner / QTE / Reaction / Boss Phase 2 */}
      <div className="combat-overlay my-auto flex flex-col items-center justify-center gap-3">
        {combatBanner && combatPhase !== 'enemy_reaction' && combatPhase !== 'boss_phase2' && (
          <div className="persona-banner-snap relative px-10 py-2">
            <InkBrushBackdrop direction="right" active accentHex="#e5ca87" />
            <div className="relative z-10 font-display text-lg font-bold tracking-[0.06em] text-[#f5efe2] drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)]">
              {combatBanner}
            </div>
          </div>
        )}

        {/* Technique timing ring */}
        {combatPhase === 'player_qte' && qteState.active && (
          <BeatMeter target={selectedEnemy?lane(selectedEnemy.slotIndex,enemies.length):.81} state={qteState} onStrike={onTriggerQte} />
        )}

        {combatPhase === 'enemy_reaction' && reactionState.active && (
          <DefenseControls state={reactionState} respond={onReactionInput} />
        )}

        {/* Boss Phase 2 Banner */}
        {combatPhase === 'boss_phase2' && (
          <div className="pointer-events-auto relative border border-[#cbb06a] bg-[#090b10]/96 px-8 py-6 max-w-lg text-center shadow-[0_18px_50px_rgba(0,0,0,0.8)]">
            <CornerOrnaments tone="brass" size={14} />
            <div className="text-xs tracking-[0.2em] text-[#c94954] mb-1">Phase II Awakening</div>
            <h3 className="font-display text-3xl font-bold text-[#f2ece1]">{boss?.name} · Phase II</h3>
            <HairlineDivider tone="brass" className="my-3" />
            <p className="text-sm text-[#c4bcb0]">
              {boss?.archetypeId === 'magistrate_yan'
                ? boss.exposedSeal
                  ? 'The court has seen the seal. Parry the first stroke to break it.'
                  : 'Yan stamps the final order. Dodge both strokes of his seal.'
                : boss?.archetypeId === 'abbot_shen' ? 'Four voices answer the roll. Dodge when Shen’s shadow rises.':boss?.archetypeId==='tide_sovereign' ? 'The drowned fleet rises. Parry the four breakers, then dodge the anchor when the tide recedes.' :
              boss?.archetypeId==='crimson_empress' ? 'The lotus blooms in fire. Watch for four waves of burning petals.' :
              'Four spirit blades ignite. Prepare for fourfold combos and a celestial ultimate!'}
            </p>
            <button
              type="button"
              onClick={onContinuePhase2}
              className="mt-5 border border-[#cbb06a] bg-[#cbb06a] px-6 py-2.5 font-display text-lg font-bold text-[#0a0d12] hover:bg-[#e5ca87] cursor-pointer"
            >
              Face Phase II (Space)
            </button>
          </div>
        )}
      </div>

      {(reactionState.active || isPlayerTurn) && (
        <div className="compact-vitals pointer-events-none fixed bottom-1 left-2 px-2 py-1 bg-black/80 text-xs text-[#e5ca87]">
          HP {player.hp}/{player.maxHp} · Qi {player.qi}/{player.maxQi} · AP {player.ap}
        </div>
      )}
      <div className="battle-footer flex flex-col md:flex-row md:items-end justify-between gap-2.5">
        <div
          className="stage-mark hero pointer-events-auto"
          data-party={enemies.length}
          style={{ left: heroLane * 100 + '%' }}
        >
          <FighterPortrait id="player" />
          <strong>
            {player.name}{' '}
            {player.shield > 0 && (
              <span className="inline-flex items-center text-[#96e6fc]">
                <Shield size={14} />
                {player.shield}
              </span>
            )}
          </strong>
          <div className="plate-type">
            {getWeaponClassDef(player).id} · Qi {player.qi}/{player.maxQi}
          </div>
          <div className="life-track">
            <i style={{ width: Math.min(100, (100 * player.hp) / player.maxHp) + '%' }} />
            <b>
              {player.hp}/{player.maxHp}
            </b>
          </div>
          <div className="posture-track">
            <i style={{ width: qiPct + '%', background: '#78def7' }} />
          </div>
          {/* AP Diamonds + Intent + Chain */}
          <div className="mt-1.5 flex flex-wrap items-center justify-between text-[10px]">
            <div className="flex items-center gap-1">
              <span className="text-[#9e9689] mr-0.5">AP</span>
              {Array.from({ length: player.maxAp }).map((_, idx) => (
                <span
                  key={idx}
                  className={`w-2 h-2 rotate-45 border transition-colors ${
                    idx < player.ap ? 'bg-[#e5ca87] border-[#f5e1a8]' : 'bg-transparent border-[#cbb06a]/35'
                  }`}
                />
              ))}
              <span className="ml-0.5 font-mono-tabular text-[#e5ca87]">
                {player.ap}/{player.maxAp}
              </span>
            </div>
            <div className="flex items-center gap-2 font-mono-tabular text-[10px]">
              {player.swordIntent > 0 && (
                <span className="text-[#e5ca87]">Intent {player.swordIntent}</span>
              )}
              {player.parryChain > 0 && <span className="text-[#82bec9]">Chain {player.parryChain}</span>}
            </div>
          </div>

          {/* Compact Rank, Buffs & Relics */}
          <div className="mt-1 border-t border-[#cbb06a]/20 pt-1 text-[9px] text-[#a59d90] space-y-0.5">
            {(player.jadeReady || player.mirrorReady || canLink) && (
              <div className="path-readiness">
                {player.jadeReady && (
                  <span style={{ color: paths.bt_expand_dantian.color }}>Jade ready</span>
                )}
                {player.mirrorReady && (
                  <span style={{ color: paths.bt_still_mirror.color }}>Mirror ready</span>
                )}
                {player.lastArt && canLink && (
                  <span title={linkRule + ' Last art · ' + ALL_MARTIAL_ARTS[player.lastArt].name}>
                    Link ready
                  </span>
                )}
              </div>
            )}
            {(player.flowingWaterActive || player.empoweredNextAttack || player.statuses.length > 0) && (
              <div className="flex flex-wrap gap-2">
                {player.flowingWaterActive && <span className="text-[#82bec9]">Flowing Water</span>}
                {player.empoweredNextAttack && <span className="text-[#e5ca87]">+45% Next Hit</span>}
                {player.statuses.map((st) => (
                  <span key={st.id} style={{ color: STATUS_EFFECT_META[st.id].colorHex }}>
                    {STATUS_EFFECT_META[st.id].name}×{st.stacks}
                  </span>
                ))}
              </div>
            )}
            {player.relics.length > 0 && (
              <div className="flex flex-wrap gap-x-2 gap-y-0.5 text-[#8f877b]">
                {player.relics.slice(0, 3).map((id) => {
                  const r = RELICS[id];
                  if (!r) return null;
                  return (
                    <InfoTooltip
                      key={id}
                      title={r.name}
                      chineseTitle={r.chineseTitle}
                      subtitle={r.rarity === 'cursed' ? 'Cursed Relic' : r.triggerTag}
                      body={r.description}
                      drawback={r.drawbackText}
                      accentHex={r.accentHex}
                      position="top"
                    >
                      <span
                        className="underline decoration-dotted underline-offset-2"
                        style={{ color: r.rarity === 'cursed' ? '#f09ba2' : '#c7bfa9' }}
                      >
                        {r.name}
                      </span>
                    </InfoTooltip>
                  );
                })}
                {player.relics.length > 3 ? ` +${player.relics.length - 3}` : ''}
              </div>
            )}
          </div>
        </div>

        {/* Center-Right: Damage Preview + Combat Log Toggle */}
        <div className="hidden md:flex flex-col items-end gap-2">
          {isPlayerTurn && preview && (
            <div className="damage-estimate border border-[#cbb06a]/55 bg-[#0c0a09]/92 px-3.5 py-2 text-right shadow-[0_12px_28px_rgba(0,0,0,0.72)] max-w-[260px]">
              <div className="text-[10px] uppercase tracking-[0.18em] text-[#cbb06a]">{preview.label}</div>
              {preview.maxDamage > 0 ? (
                <div className="font-mono-tabular text-sm font-bold text-[#f5ecd7]">
                  {preview.minDamage === preview.maxDamage
                    ? `${preview.minDamage} DMG`
                    : `${preview.minDamage}–${preview.maxDamage} DMG`}
                  <span className="ml-2 text-[11px] font-normal text-[#e5ca87]">
                    +{preview.postureDamage} Post.
                  </span>
                </div>
              ) : (
                <div className="text-xs font-semibold text-[#76ab9d]">Defensive Action</div>
              )}
              {preview.note && (
                <div
                  className={`text-[10px] mt-0.5 ${
                    preview.tag === 'weak'
                      ? 'text-[#f2d68d]'
                      : preview.tag === 'resist'
                        ? 'text-[#e08b93]'
                        : 'text-[#bfb49d]'
                  }`}
                >
                  {preview.note}
                </div>
              )}
            </div>
          )}

          <CombatLogPanel entries={combatLog} open={logOpen} onToggle={() => setLogOpen((v) => !v)} />
        </div>

        {isPlayerTurn && (
          <div className="md:hidden touch-commands">
            {submenu === 'root' ? (
              <DuelWheel
                ap={player.ap}
                commands={[
                  { label: 'Guard', key: 'G', hint: '+' + guardShieldAmt + ' Shield', run: onGuardTurn },
                  {
                    label: 'Items',
                    key: 'I',
                    hint: totalConsumables + ' vials',
                    run: () => setSubmenu('items'),
                  },
                  {
                    label: 'Skills',
                    key: 'W',
                    hint: equippedArts.length + ' arts',
                    run: () => setSubmenu('arts'),
                  },
                  {
                    label: 'Basic Slash',
                    key: 'A',
                    hint: '+1 AP · +1 Qi',
                    run: () => onSelectSkill('basic_slash'),
                  },
                ]}
              />
            ) : (
              <div className="duel-panel">
                <button className="text-[#e5ca87]" onClick={() => setSubmenu('root')}>
                  ← Back
                </button>
                {submenu === 'arts' ? (
                  equippedArts.length ? (
                    equippedArts.map((art) => (
                      <button
                        key={art.id}
                        className="block w-full text-left border-t border-white/15 disabled:opacity-50"
                        disabled={player.ap < art.apCost || player.qi < (art.qiCost ?? 0)}
                        onClick={() => onSelectSkill(art.id)}
                      >
                        {art.name} · {art.apCost} AP · {art.qiCost ?? 0} Qi
                      </button>
                    ))
                  ) : (
                    <p>No arts equipped</p>
                  )
                ) : ownedConsumables.length ? (
                  ownedConsumables.map((id) => (
                    <button
                      className="block w-full text-left border-t border-white/15"
                      key={id}
                      onClick={() => {
                        setSubmenu('root');
                        onUseConsumable(id);
                      }}
                    >
                      {CONSUMABLES[id].name} ×{player.consumables[id]}
                    </button>
                  ))
                ) : (
                  <p>Satchel empty</p>
                )}
              </div>
            )}
            {targetExecutable && (
              <button
                className="pointer-events-auto fixed bottom-24 right-4 bg-red-950 p-3"
                onClick={onExecuteEnemy}
              >
                Execute
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
