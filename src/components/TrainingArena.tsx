import { maForms, practicePhase, practicePatterns } from '../game/lastHeaven';
import { forms, hasForm } from '../game/drowned';
import { drawBout } from '../game/defense';
import { BeatMeter } from './BeatMeter';
import { ScrollCard } from './ScrollCard';
import { TechniqueCard } from './TechniqueCard';
import { DrillMarks } from './StageMarks';
import { Swords, ScanEye, Settings2 } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { openingRule } from '../game/paths';
import { DefenseControls, DuelWheel } from './DuelControls';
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
  opening?: boolean;
  openingResult?: string;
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
  onPracticeAttack: (id: MartialArtId) => void;
  onPracticeDefense: (index?: number) => void;
  onTriggerQte: () => void;
  onReactionInput: (kind: 'parry' | 'dodge') => void;
  onSetAnimationSpeed: (speed: AnimationSpeed) => void;
  onResetStats: () => void;
  onInspect: (view: number) => void;
  onExit: () => void;
}

const ALL_ENEMY_IDS = Object.keys(ENEMY_TEMPLATES) as EnemyArchetypeId[];
const ALL_ART_IDS = Object.keys(ALL_MARTIAL_ARTS) as MartialArtId[];
const SANDBOX_WEAPONS = (Object.keys(EQUIPMENT) as EquipmentId[]).filter(
  (id) => EQUIPMENT[id].slot === 'weapon',
);
const BIOME_OPTIONS: { id: ArenaBiomeId; label: string }[] = [
  { id: 'bamboo_mist', label: 'Bamboo Mist' },
  { id: 'amber_shrine', label: 'Amber Shrine' },
  { id: 'crimson_pavilion', label: 'Crimson' },
  { id: 'silver_moon', label: 'Silver Moon' },
  { id: 'hollow_bell', label: 'The Hollow Bell' },
  { id: 'eclipse', label: 'Heaven Has Teeth' },
  { id: 'drowned', label: 'The Drowned Register' },
  { id: 'vermilion', label: 'The Vermilion Court' },
  { id: 'tidefall', label: 'Tidefall Harbor' },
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
  onInspect,
  onExit,
}) => {
  const [view, setView] = useState(0);
  React.useEffect(() => {
    onInspect(view);
    return () => onInspect(0);
  }, [view, onInspect]);
  const [panel, setPanel] = useState<'Skills' | 'Weapons' | 'Arena' | 'Defense' | null>(null);
  const [inspectedArt, setInspectedArt] = useState(selectedArtId);
  const tpl = ENEMY_TEMPLATES[selectedEnemyId];
  const patterns = practicePatterns(tpl);
  const activePattern = patterns[selectedPatternIdx % Math.max(1, patterns.length)] ?? tpl.patterns[0];
  const phase = practicePhase(tpl, activePattern.name);
  const finalBoss = selectedEnemyId === 'cheonma';
  const form = finalBoss
    ? maForms[phase === 3 ? 3 : 2]
    : hasForm(selectedEnemyId)
      ? forms[selectedEnemyId]
      : null;
  const changed = !!form && selectedPatternIdx >= tpl.patterns.length;
  const activeArt = ALL_MARTIAL_ARTS[selectedArtId] ?? ALL_MARTIAL_ARTS.basic_slash;
  const activeWeapon = EQUIPMENT[selectedWeaponId];

  const preview = useMemo(() => {
    let sim = createInitialPlayerState();
    sim = equipGear(acquireEquipment(sim, selectedWeaponId), selectedWeaponId);
    const foe = buildEnemyRuntime(selectedEnemyId, 0, 'sim_foe', 0, 0);
    if (changed && form) {
      foe.phase = phase;
      foe.weaknesses = [...form[1]];
      foe.resistances = [...form[2]];
    }
    foe.opening = stats.opening;
    return computeDamagePreview(sim, activeArt, foe, { isFirstAttack: true });
  }, [activeArt, selectedEnemyId, selectedWeaponId, stats.opening, changed, form, phase]);

  const [bout, setBout] = useState<{ picks: number[]; round: number; start: TrainingStats } | null>(null);
  const [repeat, setRepeat] = useState<'attack' | 'defense' | 'bout'>('attack');
  const startBout = () => {
    const picks = drawBout(patterns);
    if (!picks.length) return;
    setPanel(null);
    setRepeat('bout');
    setBout({ picks, round: 0, start: stats });
    onPracticeDefense(picks[0]);
  };
  const drill = () => {
    setPanel(null);
    setBout(null);
    setRepeat('defense');
    onPracticeDefense();
  };
  React.useEffect(() => {
    if (!bout || busy || bout.round >= bout.picks.length) return;
    const next = bout.round + 1;
    setBout({ ...bout, round: next });
    if (next < bout.picks.length) onPracticeDefense(bout.picks[next]);
  }, [bout, busy, onPracticeDefense]);
  const playing = !!bout && bout.round < bout.picks.length;
  const result =
    bout && !playing
      ? {
          clean: stats.combosCleared - bout.start.combosCleared,
          perfect: stats.perfects - bout.start.perfects,
          missed: stats.misses - bout.start.misses,
        }
      : null;
  const clearResult = () => {
    setBout(null);
    setRepeat('attack');
  };
  const attack = (id: MartialArtId) => {
    clearResult();
    setPanel(null);
    onChangeArtId(id);
    onPracticeAttack(id);
  };
  const commands = [
    { label: 'Guard', hint: 'Parry / Dodge', key: 'G', run: () => setPanel('Defense') },
    { label: 'Weapons', hint: activeWeapon.name, key: 'I', run: () => setPanel('Weapons') },
    {
      label: 'Skills',
      hint: activeArt.name,
      key: 'W',
      run: () => {
        setInspectedArt(selectedArtId);
        setPanel('Skills');
      },
    },
    {
      label: 'Basic Slash',
      hint: WEAPON_CLASSES[activeWeapon.weaponClass ?? 'jian'].passiveName,
      key: 'A',
      run: () => attack('basic_slash'),
    },
  ];
  React.useEffect(() => {
    function keydown(e: KeyboardEvent) {
      if (e.repeat || busy || playing || e.target instanceof HTMLSelectElement) return;
      if (view) {
        if (e.code === 'Escape') {
          e.stopPropagation();
          setView(0);
        }
        return;
      }
      if (panel) {
        if (e.key === 'Escape') {
          e.preventDefault();
          setPanel(null);
        }
        return;
      }
      commands.find((c) => e.code === 'Key' + c.key)?.run();
    }
    window.addEventListener('keydown', keydown, true);
    return () => window.removeEventListener('keydown', keydown, true);
  });
  return (
    <section className="dojo pointer-events-none absolute inset-0 safe-area-pad flex flex-col justify-between text-[#f6ebd4]">
      <header className="stage-head pointer-events-auto">
        <button className="shrink-0 border border-[#cbb06a]/60 bg-black/75 px-3 py-3" onClick={onExit}>
          ← Exit
        </button>
        {view ? (
          <div className="flex bg-black/80 border-b border-[#cbb06a]">
            {['Back to training', 'Lin Feng', 'Opponent', 'Duel'].map((label, i) => (
              <button
                key={label}
                onClick={() => setView(i)}
                aria-pressed={i === view}
                className="px-4 py-3 aria-pressed:bg-[#dfc289] aria-pressed:text-black"
              >
                {label}
              </button>
            ))}
          </div>
        ) : (
          <div className="stage-title">
            <Swords size={19} /> Training Arena <i />{' '}
            <span>{BIOME_OPTIONS.find((b) => b.id === sandboxBiome)?.label}</span>
          </div>
        )}
        {!view ? (
          <div className="flex gap-2">
            <button
              disabled={busy || playing}
              className="border border-[#cbb06a]/60 bg-black/75 px-3 py-3"
              onClick={() => setView(1)}
            >
              <ScanEye size={15} /> Inspect
            </button>
            <button
              disabled={busy || playing}
              className="shrink-0 border border-[#cbb06a]/60 bg-black/75 px-3 py-3"
              onClick={() => setPanel('Arena')}
            >
              <Settings2 size={15} /> Arena
            </button>
          </div>
        ) : (
          <div className="w-16" />
        )}
      </header>
      {!busy && !playing && !view && !panel && (
        <DrillMarks
          enemy={selectedEnemyId}
          phase2={changed}
          phase3={phase === 3}
          weapon={activeWeapon.name}
          name={changed && form ? form[0] : tpl.name}
          attack={activePattern.name + ' · ×' + activePattern.hits}
        />
      )}
      {!busy && !playing && !view && !panel && <DuelWheel commands={commands} />}
      {panel && (
        <div className="pointer-events-auto fixed inset-0 z-40 bg-black/25" onClick={() => setPanel(null)}>
          <div className="duel-panel" role="dialog" aria-label={panel} onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between items-center sticky z-10 -top-4 bg-[#090d12] border-b border-[#cbb06a]/40 mb-2">
              <h2 className="font-display text-xl font-bold">{panel}</h2>
              <button className="px-3 text-[#e5ca87]" onClick={() => setPanel(null)}>
                Close ×
              </button>
            </div>
            {panel === 'Skills' && (
              <>
                <div className="scroll-library">
                  {ALL_ART_IDS.map((id) => {
                    const art = ALL_MARTIAL_ARTS[id];
                    return (
                      <TechniqueCard
                        key={id}
                        aria-current={id === inspectedArt}
                        entry={art}
                        artId={id}
                        onMouseEnter={() => setInspectedArt(id)}
                        onFocus={() => setInspectedArt(id)}
                        onClick={() => attack(id)}
                      >
                        {art.damageType} ·{' '}
                        {art.qteCount
                          ? art.qteCount + (art.qteCount === 1 ? ' beat' : ' beats')
                          : 'Instant'}
                      </TechniqueCard>
                    );
                  })}
                </div>
                <ScrollCard id={inspectedArt} action="Practice" onPick={() => attack(inspectedArt)} />
              </>
            )}
            {panel === 'Weapons' &&
              SANDBOX_WEAPONS.map((id) => {
                const w = EQUIPMENT[id];
                return (
                  <button
                    key={id}
                    className="block w-full text-left py-2 border-b border-white/15"
                    aria-pressed={selectedWeaponId === id}
                    onClick={() => {
                      onChangeWeaponId(id);
                      setPanel(null);
                    }}
                  >
                    <span className="text-[#e5ca87]">
                      {selectedWeaponId === id ? '✓ ' : ''}
                      {w.name}
                    </span>
                    <span className="block text-xs text-[#bdcfc9]">{w.passiveText}</span>
                  </button>
                );
              })}
            {(panel === 'Arena' || panel === 'Defense') && (
              <>
                <label>
                  Opponent
                  <select
                    value={selectedEnemyId}
                    onChange={(e) => {
                      clearResult();
                      onChangeEnemy(e.target.value as EnemyArchetypeId);
                    }}
                  >
                    {ALL_ENEMY_IDS.map((id) => (
                      <option key={id} value={id}>
                        {ENEMY_TEMPLATES[id].name}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Attack pattern
                  <select
                    value={selectedPatternIdx}
                    onChange={(e) => onChangePatternIdx(Number(e.target.value))}
                  >
                    {patterns.map((pat, i) => (
                      <option key={pat.id + i} value={i}>
                        {form && ['', 'I · ', 'II · ', 'III · '][practicePhase(tpl, pat.name)]}
                        {pat.name} ×{pat.hits}
                      </option>
                    ))}
                  </select>
                </label>
                {form && (
                  <button
                    type="button"
                    className="w-full border border-[#79dacc]"
                    onClick={() => {
                      onChangePatternIdx(
                        finalBoss && phase === 2
                          ? tpl.patterns.length + (tpl.phase2Patterns?.length ?? 0)
                          : changed
                            ? 0
                            : tpl.patterns.length,
                      );
                      setPanel(null);
                    }}
                  >
                    {finalBoss && phase === 2
                      ? 'Transform into ' + maForms[3][0]
                      : changed
                        ? 'Restore ' + tpl.name
                        : 'Transform into ' + form[0]}
                  </button>
                )}
                {panel === 'Arena' ? (
                  <>
                    <label>
                      Biome
                      <select
                        value={sandboxBiome}
                        onChange={(e) => onChangeBiome(e.target.value as ArenaBiomeId)}
                      >
                        {BIOME_OPTIONS.map((b) => (
                          <option key={b.id} value={b.id}>
                            {b.label}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Speed
                      <select
                        value={animationSpeed}
                        onChange={(e) => onSetAnimationSpeed(Number(e.target.value) as AnimationSpeed)}
                      >
                        {[1, 1.5, 2].map((v) => (
                          <option key={v} value={v}>
                            {v}×
                          </option>
                        ))}
                      </select>
                    </label>
                    <button onClick={onToggleSandboxParryBonus}>
                      Cloud Pivot Meridian · {sandboxParryBonus ? 'ON' : 'OFF'}
                    </button>
                    <div className="text-xs text-[#accac4]">
                      {stats.perfects} perfect · {stats.goods} good · {stats.misses} missed ·{' '}
                      {stats.combosCleared} combos · Best streak {stats.bestStreak}
                    </div>
                    <button
                      onClick={() => {
                        clearResult();
                        onResetStats();
                      }}
                    >
                      Reset stats
                    </button>
                  </>
                ) : (
                  <>
                    <p className="mb-2 text-sm text-[#e5ca87]">{activePattern.telegraphText}</p>
                    <p className="mb-3 text-xs text-[#92ffdc]">
                      {activePattern.isUnparryable ? 'Dodge' : 'Parry'} to open this foe. Your next
                      offensive art deals at least 12 extra posture.
                    </p>
                    <button className="w-full border border-[#e5ca87]" onClick={drill}>
                      Start drill · {activePattern.isUnparryable ? 'Dodge only' : 'E / Space'}
                    </button>
                    <div className="mt-5 border-t border-[#bfa36d55] pt-4">
                      <p className="font-display text-xl text-[#ffdfac]">Blind sparring</p>
                      <p className="mt-1 mb-3 text-sm text-[#b9c9c6]">
                        Survive three hidden patterns. Watch the weapon. Gold can be parried, red must be
                        dodged.
                      </p>
                      <button
                        className="w-full bg-[#e4c381] font-semibold text-[#141819]"
                        onClick={startBout}
                      >
                        Start sparring
                      </button>
                    </div>
                  </>
                )}
              </>
            )}
          </div>
        </div>
      )}
      {playing && (
        <div className="fixed top-[13%] left-1/2 -translate-x-1/2 bg-black/70 px-4 py-1 tracking-widest uppercase text-xs text-[#eed398]">
          Blind sparring　{bout.round + 1} / 3
        </div>
      )}
      {reaction?.active && <DefenseControls state={reaction} blind={playing} respond={onReactionInput} />}
      <footer className="fixed inset-x-0 bottom-[3%] flex justify-center">
        {qte?.active && <BeatMeter state={qte} onStrike={onTriggerQte} />}
        {view >= 2 && (
          <label className="pointer-events-auto bg-black/85 border-b border-[#dfc289] px-4 py-2">
            <span className="text-xs tracking-widest uppercase text-[#dfc289] mr-3">Opponent</span>
            <select
              className="bg-[#10151d] p-2"
              value={selectedEnemyId}
              onChange={(e) => {
                clearResult();
                onChangeEnemy(e.target.value as EnemyArchetypeId);
              }}
            >
              {ALL_ENEMY_IDS.map((id) => (
                <option key={id} value={id}>
                  {ENEMY_TEMPLATES[id].name}
                </option>
              ))}
            </select>
          </label>
        )}
        {!busy && !playing && !view && !panel && (
          <div className="drill-repeat flex max-w-full items-center gap-3 border-l-2 border-[#e5ca87] bg-[#090c10]/90 px-3 py-2 text-xs">
            <div className="min-w-0">
              <div className="text-[#e5ca87] truncate">
                {result
                  ? 'Blind sparring · ' + result.clean + '/3 clean'
                  : repeat === 'defense'
                    ? activePattern.name
                    : activeArt.name}
              </div>
              <div className="text-[#bdd1c9]">
                {result
                  ? result.perfect + ' perfect · ' + result.missed + ' missed'
                  : (stats.lastFeedback ??
                      (preview ? preview.minDamage + '–' + preview.maxDamage + ' DMG' : '')) +
                    ' · Streak ' +
                    stats.streak}
              </div>
              {(stats.opening || stats.openingResult) && (
                <div className="text-[#92ffdc]" title={openingRule}>
                  {stats.opening
                    ? '◆ Opening · Next offensive art +12 posture or more'
                    : stats.openingResult}
                </div>
              )}
            </div>
            <button
              className="pointer-events-auto shrink-0 border border-[#cbb06a]/50 p-3"
              onClick={() =>
                repeat === 'bout' ? startBout() : repeat === 'defense' ? drill() : attack(selectedArtId)
              }
            >
              Repeat
            </button>
          </div>
        )}
      </footer>
    </section>
  );
};
