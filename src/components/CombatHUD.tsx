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
import { CharacterPortrait } from './CharacterPortrait';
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
  playerHubPos: { x: number; y: number };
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

/** Curved arc slot offsets & rotations mirroring Clair Obscur: Expedition 33's radial ink menu */
const ART_FAN_SLOTS = [
  'left-[66px] -top-[106px] -rotate-[12deg]',
  'left-[96px] -top-[34px] -rotate-[3deg]',
  'left-[92px] top-[38px] rotate-[5deg]',
  'left-[62px] top-[110px] rotate-[13deg]',
];

const ITEM_FAN_SLOTS = [
  'left-[76px] -top-[74px] -rotate-[10deg]',
  'left-[96px] -top-[2px] rotate-[0deg]',
  'left-[76px] top-[70px] rotate-[10deg]',
];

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
  playerHubPos,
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
  const selectedEnemy = enemies.find((e) => e.uid === selectedTargetUid && e.alive) ?? enemies.find((e) => e.alive) ?? null;
  const targetExecutable = canExecuteEnemy(player, selectedEnemy);
  const guardShieldAmt = getGuardShieldAmount(player);
  const momentumPct = Math.max(0, Math.min(100, player.momentum ?? 0));
  const equippedArts = player.equippedMartialArts
    .map((id) => ALL_MARTIAL_ARTS[id])
    .filter((a): a is MartialArtDef => Boolean(a));
  const ownedConsumables = CONSUMABLE_IDS.filter((cid) => (player.consumables[cid] ?? 0) > 0);
  const totalConsumables = ownedConsumables.reduce(
    (sum, cid) => sum + (player.consumables[cid] ?? 0),
    0
  );
  const hasAffordableArt = equippedArts.some(
    (art) => player.ap >= art.apCost && player.qi >= (art.qiCost ?? 0)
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
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-3 sm:p-4 select-none">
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

      {/* TOP BAR: Turn Order | Enemy Target Cards w/ Intent & Weakness | Utility Controls */}
      <div className="flex flex-wrap items-start justify-between gap-2.5">
        {/* Turn Order Strip */}
        <div className="pointer-events-auto border border-[#cbb06a]/30 bg-[#090c11]/92 px-3 py-2 min-w-[158px]">
          <div className="text-[11px] text-[#cbb06a] font-medium mb-1">Turn Order</div>
          <div className="space-y-1">
            {turnQueue.slice(0, 5).map((t, idx) => (
              <div
                key={`${t.uid}_${idx}`}
                className={`flex items-center justify-between gap-3 text-xs ${
                  idx === 0
                    ? t.kind === 'player'
                      ? 'text-[#e5ca87] font-semibold'
                      : 'text-[#e06d76] font-semibold'
                    : 'text-[#9d9589]'
                }`}
              >
                <span className="truncate max-w-[118px]">
                  {idx === 0 ? '▸ ' : ''}
                  {t.name}
                </span>
                <span className="font-mono-tabular text-[10px]">
                  {idx === 0 ? 'Now' : `+${idx}`}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Enemy Target Cards (1 to 3 simultaneous enemies) */}
        <div className="pointer-events-auto flex flex-wrap items-start justify-center gap-2.5 flex-1 max-w-3xl">
          {enemies.map((enemy) => {
            const isSelected = enemy.uid === selectedTargetUid && enemy.alive;
            const hpPct = Math.max(0, Math.min(100, (enemy.hp / enemy.maxHp) * 100));
            const posturePct = Math.max(0, Math.min(100, (enemy.posture / enemy.maxPosture) * 100));
            const nextPat = getEnemyPatternById(enemy, enemy.nextPatternId);
            const intentMeta = INTENT_META[nextPat.intent] ?? INTENT_META.attack;

            return (
              <button
                key={enemy.uid}
                type="button"
                disabled={!enemy.alive}
                onClick={() => enemy.alive && onSelectTarget(enemy.uid)}
                className={`relative text-left border px-3 py-2 transition-colors min-w-[208px] max-w-[258px] ${
                  !enemy.alive
                    ? 'border-white/10 bg-[#090b0e]/70 opacity-45 cursor-default'
                    : isSelected
                    ? 'border-[#e5ca87] bg-[#12161e]/95 cursor-pointer'
                    : 'border-[#c94954]/40 bg-[#090c11]/92 hover:border-[#cbb06a]/70 cursor-pointer'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <CharacterPortrait
                    characterId={enemy.archetypeId}
                    sizeClass="w-10 h-10"
                    tone={isSelected ? 'brass' : 'crimson'}
                    fallen={!enemy.alive}
                    active={isSelected}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-sm font-bold text-[#f2ece1] truncate">
                        {enemy.name}
                      </span>
                      {isSelected && (
                        <span className="text-[10px] font-medium text-[#e5ca87] whitespace-nowrap">
                          Target
                        </span>
                      )}
                    </div>
                    <div className="text-[10px] truncate" style={{ color: enemy.alive ? intentMeta.color : '#8a8275' }}>
                      {!enemy.alive
                        ? 'Defeated'
                        : enemy.staggeredTurns > 0
                        ? 'Broken (+40% DMG)'
                        : enemy.counterStance
                        ? 'Counter Stance Active'
                        : enemy.chargeTurns > 0
                        ? 'Charged: Unparryable Next'
                        : `Next: ${intentMeta.label}${nextPat.hits > 1 ? ` ×${nextPat.hits}` : ''}`}
                    </div>
                  </div>
                </div>

                {/* HP & Posture Bars */}
                <div className="mt-1.5 space-y-0.5 font-mono-tabular">
                  <div className="flex items-center justify-between text-[10px] text-[#e0dcd4]">
                    <span>HP</span>
                    <span>
                      {enemy.hp}/{enemy.maxHp}
                    </span>
                  </div>
                  <div className="h-1.5 w-full bg-[#1a1e26]">
                    <div
                      className="h-full bg-[#c94954] transition-all duration-200"
                      style={{ width: `${hpPct}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[10px] text-[#b4ab9d]">
                    <span>Posture</span>
                    <span>
                      {enemy.posture}/{enemy.maxPosture}
                    </span>
                  </div>
                  <div className="h-1 w-full bg-[#1a1e26]">
                    <div
                      className="h-full bg-[#cbb06a] transition-all duration-200"
                      style={{ width: `${posturePct}%` }}
                    />
                  </div>
                </div>

                {/* Weaknesses / Resistances */}
                {enemy.alive && (
                  <div className="mt-1.5 flex items-center justify-between gap-2 text-[9px] text-[#a9a093] border-t border-white/10 pt-1">
                    <span className="truncate">
                      Weak:{' '}
                      {enemy.weaknesses.map((w) => (
                        <span key={w} className="mr-1 font-medium" style={{ color: DAMAGE_TYPE_META[w].colorHex }}>
                          {DAMAGE_TYPE_META[w].label}
                        </span>
                      ))}
                    </span>
                    <span className="truncate text-[#80796f]">
                      Res:{' '}
                      {enemy.resistances.map((r) => DAMAGE_TYPE_META[r].label).join('/')}
                    </span>
                  </div>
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
                          position="bottom"
                        >
                          <span style={{ color: meta.colorHex }} className="underline decoration-dotted underline-offset-2">
                            {meta.name} ×{st.stacks} ({st.turnsRemaining}t)
                          </span>
                        </InfoTooltip>
                      );
                    })}
                  </div>
                )}
              </button>
            );
          })}
        </div>

        {/* Top-Right Compact Utility Controls */}
        <div className="pointer-events-auto flex items-center gap-1.5">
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
          className="pointer-events-none fixed z-30 hidden md:block"
          style={{
            left: `${Number.isFinite(playerHubPos.x) ? playerHubPos.x : 40}%`,
            top: `${Number.isFinite(playerHubPos.y) ? playerHubPos.y : 54}%`,
            transform: 'translate(-50%, -50%)',
          }}
        >
          <div className="relative w-12 h-12">
            {/* Golden Astrolabe Crescent & Sumi-e Gold Leaf Splash */}
            <ClairRadialArc activeGlow={submenu !== 'root' || hasAffordableArt} />

            {/* Central Hero Crest: Lin Feng + Glowing Diamond AP Badge (echoing Gustave ◇ 6) */}
            <div className="pointer-events-none absolute right-[20px] top-1/2 -translate-y-1/2 flex items-center gap-2.5 z-20 whitespace-nowrap">
              <div className="text-right">
                <div className="font-display text-[22px] font-bold leading-none tracking-[0.02em] text-[#f5f0e4] drop-shadow-[0_2px_8px_rgba(0,0,0,0.95)]">
                  {player.name}
                </div>
                {player.qi > 0 && (
                  <div className="mt-0.5 font-mono-tabular text-[10px] tracking-[0.08em] text-[#9ad5e0] drop-shadow-[0_1px_4px_rgba(0,0,0,0.95)]">
                    {player.qi} QI{player.swordIntent > 0 ? ` · ${player.swordIntent} INTENT` : ''}
                  </div>
                )}
              </div>
              <DiamondApCrest ap={player.ap} activeGlow={player.ap > 0} />
            </div>

            {/* ROOT RADIAL FAN */}
            {submenu === 'root' && (
              <>
                {/* LEFT FLANK: Guard (mirroring Expedition 33's Aim [LT]) */}
                <div
                  className="pointer-events-auto absolute -left-[228px] -top-[70px] -rotate-[9deg] ink-slice-item"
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
                      <div className="text-[10px] text-[#cfc5b4]/90 mt-0.5 tracking-wide">
                        +{guardShieldAmt} Shield · +1 Qi
                      </div>
                    </div>
                    <KeycapBadge label="G" accentHex="#cbb06a" />
                  </button>
                </div>

                {/* CONDITIONAL LEFT FLANK: Execute [X] when target is Staggered & Low HP */}
                {targetExecutable && selectedEnemy && (
                  <div
                    className="pointer-events-auto absolute -left-[236px] top-[14px] rotate-[6deg] ink-slice-item"
                    style={{ '--stagger': 0 } as React.CSSProperties}
                  >
                    <button
                      type="button"
                      onClick={onExecuteEnemy}
                      onMouseEnter={() =>
                        setPreview(computeDamagePreview(player, basicAttack, selectedEnemy, { isExecute: true }))
                      }
                      onMouseLeave={() => setPreview(null)}
                      className="group relative flex items-center justify-end gap-3 h-[50px] w-[208px] pr-3 pl-5 text-right cursor-pointer transition-transform duration-150 hover:-translate-x-2 hover:scale-[1.04]"
                    >
                      <InkBrushBackdrop direction="left" active accentHex="#c94954" />
                      <div className="relative z-10 min-w-0">
                        <div className="font-display text-[23px] font-bold leading-none tracking-[0.03em] text-[#ffb2aa] group-hover:text-[#fff1ef] drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)]">
                          Execute
                        </div>
                        <div className="text-[10px] text-[#f2b8b3] mt-0.5">
                          Finish {selectedEnemy.name}
                        </div>
                      </div>
                      <KeycapBadge label="X" accentHex="#c94954" solid />
                    </button>
                  </div>
                )}

                {/* RIGHT ARC TOP: Items [I] */}
                <div
                  className="pointer-events-auto absolute left-[64px] -top-[88px] -rotate-[13deg] ink-slice-item"
                  style={{ '--stagger': 0 } as React.CSSProperties}
                >
                  <button
                    type="button"
                    onClick={() => setSubmenu('items')}
                    className="group relative flex items-center gap-3.5 h-[50px] w-[262px] pl-2.5 pr-10 text-left cursor-pointer transition-transform duration-150 hover:translate-x-2.5 hover:scale-[1.03]"
                  >
                    <InkBrushBackdrop direction="right" active={totalConsumables > 0} accentHex="#82bec9" />
                    <KeycapBadge
                      label="I"
                      accentHex={totalConsumables > 0 ? '#e5ca87' : '#82bec9'}
                      solid={totalConsumables > 0}
                    />
                    <div className="relative z-10 min-w-0">
                      <div className="font-display text-[24px] font-semibold leading-none tracking-[0.02em] text-[#f2ece1] group-hover:text-[#d9f3f8] drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)]">
                        Items
                      </div>
                      <div className="text-[10px] text-[#a9cfd6] mt-0.5">
                        {totalConsumables}/{MAX_CONSUMABLE_SLOTS} Vials in Satchel
                      </div>
                    </div>
                  </button>
                </div>

                {/* RIGHT ARC MID: Martial Arts / Skills [W] */}
                <div
                  className="pointer-events-auto absolute left-[96px] -top-[6px] -rotate-[2deg] ink-slice-item"
                  style={{ '--stagger': 1 } as React.CSSProperties}
                >
                  <button
                    type="button"
                    onClick={() => setSubmenu('arts')}
                    className="group relative flex items-center gap-3.5 h-[54px] w-[282px] pl-2.5 pr-10 text-left cursor-pointer transition-transform duration-150 hover:translate-x-2.5 hover:scale-[1.03]"
                  >
                    <InkBrushBackdrop
                      direction="right"
                      active={hasAffordableArt || equippedArts.length > 0}
                      accentHex="#76ab9d"
                    />
                    <KeycapBadge label="W" accentHex="#76ab9d" />
                    <div className="relative z-10 min-w-0">
                      <div className="font-display text-[27px] font-bold leading-none tracking-[0.02em] text-[#f5f0e6] group-hover:text-[#e5ca87] drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)]">
                        Skills
                      </div>
                      <div className="text-[10px] text-[#a7cfc2] mt-0.5">
                        {equippedArts.length}/4 Martial Arts{hasAffordableArt ? ' · Ready' : ''}
                      </div>
                    </div>
                  </button>
                </div>

                {/* RIGHT ARC BOTTOM: Primary Attack / Evolved Blade [A] */}
                <div
                  className="pointer-events-auto absolute left-[74px] top-[76px] rotate-[10deg] ink-slice-item"
                  style={{ '--stagger': 2 } as React.CSSProperties}
                >
                  <button
                    type="button"
                    onClick={() => onSelectSkill('basic_slash')}
                    onMouseEnter={() =>
                      setPreview(
                        computeDamagePreview(player, basicAttack, selectedEnemy, {
                          isFirstAttack: isFirstAttackInBattle,
                        })
                      )
                    }
                    onMouseLeave={() => setPreview(null)}
                    className="group relative flex items-center gap-3.5 h-[52px] w-[274px] pl-2.5 pr-10 text-left cursor-pointer transition-transform duration-150 hover:translate-x-2.5 hover:scale-[1.03]"
                  >
                    <InkBrushBackdrop direction="right" active accentHex={basicAttack.accentHex} />
                    <KeycapBadge label="A" accentHex="#76ab9d" />
                    <div className="relative z-10 min-w-0">
                      <div
                        className="font-display text-[24px] font-bold leading-none tracking-[0.02em] truncate drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)]"
                        style={{ color: basicAttack.accentHex }}
                      >
                        {basicAttack.name}
                      </div>
                      <div className="text-[10px] text-[#d6cebf] mt-0.5">+1 AP · +1 Qi</div>
                    </div>
                  </button>
                </div>
              </>
            )}

            {/* SUB-FAN: Martial Arts Skills (1-4 angled sumi-e ink ribbons along the golden crescent) */}
            {submenu === 'arts' && (
              <>
                {/* Left Flank Back Ribbon */}
                <div
                  className="pointer-events-auto absolute -left-[220px] -top-[70px] -rotate-[9deg] ink-slice-item"
                  style={{ '--stagger': 0 } as React.CSSProperties}
                >
                  <button
                    type="button"
                    onClick={() => setSubmenu('root')}
                    className="group relative flex items-center justify-end gap-3 h-[44px] w-[186px] pr-3 pl-5 text-right cursor-pointer transition-transform duration-150 hover:-translate-x-2 hover:scale-[1.03]"
                  >
                    <InkBrushBackdrop direction="left" accentHex="#cbb06a" subtle />
                    <div className="relative z-10">
                      <div className="font-display text-[20px] font-semibold leading-none text-[#e5ca87]">
                        ← Back
                      </div>
                      <div className="text-[10px] text-[#bfb5a4] mt-0.5">Commands</div>
                    </div>
                    <KeycapBadge label="Esc" accentHex="#cbb06a" />
                  </button>
                </div>

                {equippedArts.length === 0 ? (
                  <div className="pointer-events-auto absolute left-[88px] -top-[20px] -rotate-[2deg] ink-slice-item">
                    <div className="relative px-6 py-4 w-[285px]">
                      <InkBrushBackdrop direction="right" accentHex="#cbb06a" />
                      <div className="relative z-10">
                        <div className="font-display text-lg font-bold text-[#e5ca87]">
                          No Scriptures Learned
                        </div>
                        <p className="text-[11px] text-[#cfc6b6] mt-0.5 leading-snug">
                          Claim Martial Arts from Combat Rewards, Mystery Events, or Merchants.
                        </p>
                      </div>
                    </div>
                  </div>
                ) : (
                  equippedArts.map((art, idx) => {
                    const affordable = player.ap >= art.apCost && player.qi >= (art.qiCost ?? 0);
                    const upgraded = player.upgradedMartialArts.includes(art.id);
                    const slotPos = ART_FAN_SLOTS[idx] ?? ART_FAN_SLOTS[1];
                    return (
                      <div
                        key={art.id}
                        className={`pointer-events-auto absolute ${slotPos} ink-slice-item`}
                        style={{ '--stagger': idx } as React.CSSProperties}
                      >
                        <button
                          type="button"
                          disabled={!affordable}
                          onClick={() => onSelectSkill(art.id)}
                          onMouseEnter={() =>
                            setPreview(
                              computeDamagePreview(player, art, selectedEnemy, {
                                isFirstAttack: isFirstAttackInBattle,
                              })
                            )
                          }
                          onMouseLeave={() => setPreview(null)}
                          className={`group relative flex items-center gap-3.5 h-[52px] w-[292px] pl-2.5 pr-11 text-left transition-transform duration-150 ${
                            affordable
                              ? 'cursor-pointer hover:translate-x-2.5 hover:scale-[1.03]'
                              : 'opacity-45 cursor-not-allowed'
                          }`}
                        >
                          <InkBrushBackdrop
                            direction="right"
                            active={affordable}
                            accentHex={art.accentHex}
                          />
                          <KeycapBadge
                            label={String(idx + 1)}
                            accentHex={affordable ? art.accentHex : '#7b7468'}
                            solid={affordable && idx === 0}
                            muted={!affordable}
                          />
                          <div className="relative z-10 min-w-0 flex-1">
                            <div
                              className="font-display text-[22px] font-bold leading-none truncate drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)]"
                              style={{ color: affordable ? art.accentHex : '#a8a094' }}
                            >
                              {art.name}
                              {upgraded ? ' +' : ''}
                            </div>
                            <div className="text-[10px] text-[#d6cebf] mt-0.5 truncate">
                              <span style={{ color: DAMAGE_TYPE_META[art.damageType].colorHex }}>
                                {DAMAGE_TYPE_META[art.damageType].label}
                              </span>
                              {' · '}
                              <span className="font-mono-tabular">{art.apCost} AP</span>
                              {art.qiCost ? (
                                <span className="font-mono-tabular text-[#9ad5e0]">
                                  {' · '}
                                  {art.qiCost} Qi
                                </span>
                              ) : null}
                            </div>
                          </div>
                        </button>
                      </div>
                    );
                  })
                )}
              </>
            )}

            {/* SUB-FAN: Consumables */}
            {submenu === 'items' && (
              <>
                <div
                  className="pointer-events-auto absolute -left-[220px] -top-[70px] -rotate-[9deg] ink-slice-item"
                  style={{ '--stagger': 0 } as React.CSSProperties}
                >
                  <button
                    type="button"
                    onClick={() => setSubmenu('root')}
                    className="group relative flex items-center justify-end gap-3 h-[44px] w-[186px] pr-3 pl-5 text-right cursor-pointer transition-transform duration-150 hover:-translate-x-2 hover:scale-[1.03]"
                  >
                    <InkBrushBackdrop direction="left" accentHex="#cbb06a" subtle />
                    <div className="relative z-10">
                      <div className="font-display text-[20px] font-semibold leading-none text-[#e5ca87]">
                        ← Back
                      </div>
                      <div className="text-[10px] text-[#bfb5a4] mt-0.5">Commands</div>
                    </div>
                    <KeycapBadge label="Esc" accentHex="#cbb06a" />
                  </button>
                </div>

                {ownedConsumables.length === 0 ? (
                  <div className="pointer-events-auto absolute left-[88px] -top-[20px] -rotate-[2deg] ink-slice-item">
                    <div className="relative px-6 py-4 w-[265px]">
                      <InkBrushBackdrop direction="right" accentHex="#82bec9" />
                      <div className="relative z-10">
                        <div className="font-display text-lg font-bold text-[#d9f3f8]">
                          Satchel Empty
                        </div>
                        <p className="text-[11px] text-[#b4c6cb] mt-0.5">
                          No vials or elixirs remaining.
                        </p>
                      </div>
                    </div>
                  </div>
                ) : (
                  ownedConsumables.map((cid, idx) => {
                    const c = CONSUMABLES[cid];
                    const qty = player.consumables[cid] ?? 0;
                    const slotPos = ITEM_FAN_SLOTS[idx] ?? ITEM_FAN_SLOTS[1];
                    return (
                      <div
                        key={cid}
                        className={`pointer-events-auto absolute ${slotPos} ink-slice-item`}
                        style={{ '--stagger': idx } as React.CSSProperties}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            onUseConsumable(cid);
                            setSubmenu('root');
                          }}
                          title={c.description}
                          className="group relative flex items-center gap-3.5 h-[50px] w-[274px] pl-2.5 pr-11 text-left cursor-pointer transition-transform duration-150 hover:translate-x-2.5 hover:scale-[1.03]"
                        >
                          <InkBrushBackdrop direction="right" active accentHex={c.accentHex} />
                          <KeycapBadge label={String(idx + 1)} accentHex="#82bec9" />
                          <div className="relative z-10 min-w-0">
                            <div className="font-display text-[21px] font-bold leading-none text-[#f2ece1] truncate drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)]">
                              {c.name}
                            </div>
                            <div className="text-[10px] text-[#a9c7cf] mt-0.5 font-mono-tabular">
                              ×{qty} · {c.isOffensive ? selectedEnemy?.name : 'Self'}
                            </div>
                          </div>
                        </button>
                      </div>
                    );
                  })
                )}
              </>
            )}
          </div>
        </div>
      )}

      {/* CENTER OVERLAYS: Combat Banner / QTE / Reaction / Boss Phase 2 */}
      <div className="my-auto flex flex-col items-center justify-center gap-3">
        {combatBanner && combatPhase !== 'boss_phase2' && (
          <div className="persona-banner-snap relative px-10 py-2">
            <InkBrushBackdrop direction="right" active accentHex="#e5ca87" />
            <div className="relative z-10 font-display text-lg font-bold tracking-[0.06em] text-[#f5efe2] drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)]">
              {combatBanner}
            </div>
          </div>
        )}

        {/* Timed Attack QTE Bar */}
        {combatPhase === 'player_qte' && qteState.active && (
          <div className="pointer-events-auto relative border border-[#cbb06a]/70 bg-[#080b10]/94 px-6 py-4 w-full max-w-md text-center shadow-[0_14px_40px_rgba(0,0,0,0.65)]">
            <CornerOrnaments tone="brass" size={12} />
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="font-display text-xl font-bold text-[#e5ca87] leading-none">
                {qteState.label}
              </span>
              <span className="font-mono-tabular text-[#c8bfb0]">
                Strike {qteState.hitsDone + 1}/{qteState.totalHits}
              </span>
            </div>
            <HairlineDivider tone="brass" className="mb-2.5" />
            <div className="relative h-4 w-full bg-[#151a22] border border-[#cbb06a]/35 overflow-hidden">
              <div
                className="absolute top-0 bottom-0 bg-[#cbb06a]/40 border-x border-[#f5e1a8]"
                style={{
                  left: `${qteState.sweetStart * 100}%`,
                  width: `${(qteState.sweetEnd - qteState.sweetStart) * 100}%`,
                }}
              />
              <div
                className="absolute top-0 bottom-0 w-1.5 bg-[#f7f2e6]"
                style={{ left: `${Math.min(98, qteState.progress * 100)}%` }}
              />
            </div>
            <button
              type="button"
              onClick={onTriggerQte}
              className="mt-3.5 border border-[#e5ca87] bg-[#cbb06a] px-6 py-1.5 font-display text-base font-bold tracking-[0.04em] text-[#0a0d12] hover:bg-[#e5ca87] cursor-pointer transition-colors"
            >
              Strike Timing (Space)
            </button>
          </div>
        )}

        {/* Enemy Telegraph */}
        {combatPhase === 'enemy_telegraph' && reactionState.active && (
          <div className="persona-banner-snap relative px-10 py-3.5 max-w-lg text-center">
            <InkBrushBackdrop
              direction="right"
              active
              accentHex={
                reactionState.isUnparryable
                  ? '#d9793b'
                  : reactionState.intent === 'ultimate'
                  ? '#f5e1a8'
                  : '#c94954'
              }
            />
            <div className="relative z-10">
              <div
                className="text-[11px] font-semibold tracking-[0.08em]"
                style={{ color: INTENT_META[reactionState.intent].color }}
              >
                {reactionState.attackerName} · {INTENT_META[reactionState.intent].label}
                {reactionState.isUnparryable ? ' · UNPARRYABLE' : ''}
                {reactionState.isDelayed ? ' · DELAYED' : ''}
              </div>
              <div className="font-display text-2xl font-bold text-[#f5efe2] leading-tight">
                {reactionState.attackName}
              </div>
              <p className="mt-0.5 text-xs text-[#d6cec0]">{reactionState.telegraph}</p>
            </div>
          </div>
        )}

        {/* Real-Time Parry / Dodge Timing Bar */}
        {combatPhase === 'enemy_reaction' && reactionState.active && (
          <div className="pointer-events-auto relative border border-[#c94954]/70 bg-[#080a0f]/95 px-6 py-4 w-full max-w-lg shadow-[0_14px_40px_rgba(0,0,0,0.7)]">
            <CornerOrnaments tone="crimson" size={12} />
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="font-display text-xl font-bold text-[#f5efe2] leading-none">
                {reactionState.attackName}
                {reactionState.isUnparryable && (
                  <span className="ml-2 font-sans text-[11px] font-semibold text-[#d9793b]">
                    (Dodge Only)
                  </span>
                )}
              </span>
              <span className="font-mono-tabular text-[#e5ca87]">
                Hit {reactionState.hitIndex}/{reactionState.totalHits}
              </span>
            </div>
            <HairlineDivider tone="crimson" className="mb-2.5" />

            <div className="relative h-5 w-full bg-[#151921] border border-white/15 overflow-hidden">
              {/* Dodge Window */}
              <div
                className="absolute top-0 bottom-0 bg-[#82bec9]/30"
                style={{
                  left: `${reactionState.windowStart * 100}%`,
                  width: `${(reactionState.windowEnd - reactionState.windowStart) * 100}%`,
                }}
              />
              {/* Parry Sweet Window (hidden if unparryable) */}
              {!reactionState.isUnparryable && (
                <div
                  className="absolute top-0 bottom-0 bg-[#e5ca87]/55 border-x border-[#f5e1a8]"
                  style={{
                    left: `${reactionState.parryWindowStart * 100}%`,
                    width: `${(reactionState.parryWindowEnd - reactionState.parryWindowStart) * 100}%`,
                  }}
                />
              )}
              {/* Moving Cursor */}
              <div
                className="absolute top-0 bottom-0 w-1.5 bg-[#f7f2e6]"
                style={{ left: `${Math.min(98, reactionState.progress * 100)}%` }}
              />
            </div>

            <div className="mt-3 flex items-center justify-between gap-3">
              <button
                type="button"
                disabled={reactionState.isUnparryable}
                onClick={() => onReactionInput('parry')}
                className={`flex-1 border py-2 font-display text-base font-bold tracking-[0.03em] transition-colors ${
                  reactionState.isUnparryable
                    ? 'border-white/15 bg-[#12141a] text-[#6d6860] cursor-not-allowed'
                    : 'border-[#cbb06a] bg-[#211b10] text-[#f5e1a8] hover:bg-[#cbb06a] hover:text-[#0a0d12] cursor-pointer'
                }`}
              >
                {reactionState.isUnparryable ? 'Unparryable' : 'Parry (E)'}
              </button>
              <button
                type="button"
                onClick={() => onReactionInput('dodge')}
                className="flex-1 border border-[#82bec9]/85 bg-[#102026] py-2 font-display text-base font-bold tracking-[0.03em] text-[#d9f3f8] hover:bg-[#82bec9] hover:text-[#0a0d12] transition-colors cursor-pointer"
              >
                Dodge (Space)
              </button>
            </div>

            {reactionState.feedback && (
              <div
                className={`mt-2 text-center font-display text-lg font-bold leading-none ${
                  reactionState.feedbackTone === 'parry'
                    ? 'text-[#e5ca87]'
                    : reactionState.feedbackTone === 'dodge'
                    ? 'text-[#82bec9]'
                    : 'text-[#e06d76]'
                }`}
              >
                {reactionState.feedback}
              </div>
            )}
          </div>
        )}

        {/* Boss Phase 2 Banner */}
        {combatPhase === 'boss_phase2' && (
          <div className="pointer-events-auto relative border border-[#cbb06a] bg-[#090b10]/96 px-8 py-6 max-w-lg text-center shadow-[0_18px_50px_rgba(0,0,0,0.8)]">
            <CornerOrnaments tone="brass" size={14} />
            <div className="text-xs tracking-[0.2em] text-[#c94954] mb-1">
              Phase II Awakening
            </div>
            <h3 className="font-display text-3xl font-bold text-[#f2ece1]">
              Ten Thousand Swords Return
            </h3>
            <HairlineDivider tone="brass" className="my-3" />
            <p className="text-sm text-[#c4bcb0]">
              The Nameless Sword Saint shatters the courtyard mist. Four spirit blades ignite—prepare for fourfold combos and his celestial ultimate!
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

      {/* BOTTOM HUD: Compact Lin Feng Panel + Mobile Action Fallback */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-2.5">
        {/* Compact Lin Feng Info Block (Slightly Smaller) */}
        <div className="pointer-events-auto relative border border-[#cbb06a]/40 bg-[#090c11]/94 px-2.5 py-2 min-w-[232px] max-w-[266px]">
          <CornerOrnaments tone="brass" size={8} />
          <div className="flex items-center gap-2.5">
            <CharacterPortrait
              characterId="player"
              sizeClass="w-10 h-10"
              tone="brass"
              active={isPlayerTurn}
            />
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-1.5">
                <span className="font-display text-sm font-bold text-[#f2ece1] truncate">
                  {player.name}
                </span>
                <div className="flex items-center gap-2 font-mono-tabular text-[10px]">
                  {player.shield > 0 && (
                    <span className="flex items-center gap-0.5 text-[#82bec9]">
                      <Shield className="w-3 h-3" />
                      {player.shield}
                    </span>
                  )}
                  <span className="text-[#cbb06a]">{player.gold}g</span>
                </div>
              </div>

              {/* HP Bar */}
              <div className="mt-0.5 flex items-center justify-between text-[10px] font-mono-tabular text-[#e2dcd1]">
                <span>HP</span>
                <span>
                  {player.hp}/{player.maxHp}
                </span>
              </div>
              <div className="h-1.5 w-full bg-[#191e26]">
                <div
                  className="h-full bg-[#76ab9d] transition-all duration-200"
                  style={{ width: `${Math.max(0, Math.min(100, (player.hp / player.maxHp) * 100))}%` }}
                />
              </div>

              {/* Qi Bar */}
              <div className="mt-1 flex items-center justify-between text-[9px] font-mono-tabular text-[#9ad5e0]">
                <span>Qi</span>
                <span>
                  {player.qi}/{player.maxQi}
                </span>
              </div>
              <div className="h-1 w-full bg-[#191e26]">
                <div
                  className="h-full bg-[#82bec9] transition-all duration-200"
                  style={{ width: `${qiPct}%` }}
                />
              </div>

              {/* Martial Momentum Bar */}
              <div className="mt-1 flex items-center justify-between text-[9px] font-mono-tabular text-[#e5ca87]">
                <span>{momentumPct >= 100 ? 'MOMENTUM MAX!' : 'Momentum'}</span>
                <span>{Math.round(momentumPct)}/100</span>
              </div>
              <div className="h-1 w-full bg-[#191e26]">
                <div
                  className={`h-full transition-all duration-200 ${
                    momentumPct >= 100 ? 'bg-[#f5e1a8]' : 'bg-[#d9793b]'
                  }`}
                  style={{ width: `${momentumPct}%` }}
                />
              </div>
            </div>
          </div>

          {/* AP Diamonds + Intent + Chain */}
          <div className="mt-1.5 flex items-center justify-between text-[10px]">
            <div className="flex items-center gap-1">
              <span className="text-[#9e9689] mr-0.5">AP</span>
              {Array.from({ length: player.maxAp }).map((_, idx) => (
                <span
                  key={idx}
                  className={`w-2 h-2 rotate-45 border transition-colors ${
                    idx < player.ap
                      ? 'bg-[#e5ca87] border-[#f5e1a8]'
                      : 'bg-transparent border-[#cbb06a]/35'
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
              {player.parryChain > 0 && (
                <span className="text-[#82bec9]">Chain {player.parryChain}</span>
              )}
            </div>
          </div>

          {/* Compact Rank, Buffs & Relics */}
          <div className="mt-1 border-t border-[#cbb06a]/20 pt-1 text-[9px] text-[#a59d90] space-y-0.5">
            <div className="flex items-center justify-between gap-2">
              <span style={{ color: rankDef.accentHex }} className="truncate">
                {rankDef.name} · {getWeaponClassDef(player).id.toUpperCase()}
              </span>
              {player.relics.length > 0 && (
                <span className="font-mono-tabular shrink-0 text-[#cbb06a]">
                  {player.relics.length} Relics
                </span>
              )}
            </div>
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
            <div className="border border-[#cbb06a]/55 bg-[#0c0a09]/92 px-3.5 py-2 text-right shadow-[0_12px_28px_rgba(0,0,0,0.72)] max-w-[260px]">
              <div className="text-[10px] uppercase tracking-[0.18em] text-[#cbb06a]">
                {preview.label}
              </div>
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

          <CombatLogPanel
            entries={combatLog}
            open={logOpen}
            onToggle={() => setLogOpen((v) => !v)}
          />
        </div>

        {/* Mobile/Narrow Screen Action Strip Fallback */}
        <div className="pointer-events-auto flex md:hidden flex-wrap items-center justify-end gap-1.5">
          <button
            type="button"
            disabled={!isPlayerTurn}
            onClick={() => onSelectSkill('basic_slash')}
            className="border border-[#cbb06a]/65 bg-[#0e1218]/95 px-3 py-2 text-xs font-bold text-[#e5ca87] disabled:opacity-40"
          >
            {basicAttack.name}
          </button>
          {targetExecutable && isPlayerTurn && (
            <button
              type="button"
              onClick={onExecuteEnemy}
              className="border border-[#c94954] bg-[#2a1214]/95 px-2.5 py-2 text-xs font-bold text-[#ffb2aa]"
            >
              Execute
            </button>
          )}
          {equippedArts.map((art) => {
            const ok = isPlayerTurn && player.ap >= art.apCost && player.qi >= (art.qiCost ?? 0);
            return (
              <button
                key={art.id}
                type="button"
                disabled={!ok}
                onClick={() => onSelectSkill(art.id)}
                className="border border-[#cbb06a]/45 bg-[#0e1218]/95 px-2.5 py-2 text-xs text-[#f2ece1] disabled:opacity-40"
              >
                {art.name} ({art.apCost})
              </button>
            );
          })}
          <button
            type="button"
            disabled={!isPlayerTurn}
            onClick={onGuardTurn}
            className="border border-[#82bec9]/50 bg-[#0d1a20]/95 px-2.5 py-2 text-xs text-[#82bec9] disabled:opacity-40"
          >
            Guard (+{guardShieldAmt})
          </button>
        </div>
      </div>
    </div>
  );
};
