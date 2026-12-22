import { defenseTiming, getAnimSpeedScale } from './game/defense';
import {ChapterPage} from './components/ChapterPage';
import { endingFor, practicePatterns, practicePhase } from './game/lastHeaven';
import { afterWound, hasForm, unfold } from './game/drowned';
import { campaignXp, chapterLoot, storyAfter, turnPage, openingAid } from './game/chapters';
import { beatSeconds, judgeBeat, timing } from './game/skillTiming';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { clearPathCharges, earnsOpening, openingBonus, pathBonus, resolvePaths } from './game/paths';
import { BreakthroughModal } from './components/BreakthroughModal';
import { CodexHistoryModal } from './components/CodexHistoryModal';
import { CombatHUD } from './components/CombatHUD';
import { CornerOrnaments, HairlineDivider } from './components/ClairFrame';
import { InkMapScreen } from './components/InkMapScreen';
import { MartialArtsModal } from './components/MartialArtsModal';
import { MeditationScreen } from './components/MeditationScreen';
import { MerchantScreen } from './components/MerchantScreen';
import { MysteryEventScreen } from './components/MysteryEventScreen';
import { PerfDebugOverlay } from './components/PerfDebugOverlay';
import { RewardModal } from './components/RewardModal';
import { RunSummaryScreen } from './components/RunSummaryScreen';
import { TitleScreen } from './components/TitleScreen';
import { TrainingArena, type TrainingStats } from './components/TrainingArena';
import { soundEngine } from './game/audio';
import {
  ALL_MARTIAL_ARTS,
  WEAPON_CLASSES,
  CONSUMABLES,
  CONSUMABLE_IDS,
  ENEMY_TEMPLATES,
  EQUIPMENT,
  MAX_CONSUMABLE_SLOTS,
  MYSTERY_EVENTS,
  RELICS,
  RELIC_IDS,
  STATUS_EFFECT_META,
  createInitialPlayerState,
} from './game/data';
import {
  acquireEquipment,
  acquireMartialArt,
  addCodexDiscovery,
  addConsumableCapped,
  applyBreakthroughChoice,
  applyCultivationXp,
  applyRewardChoice,
  applyStatusToList,
  buildEnemyRuntime,
  canExecuteEnemy,
  clearRunSave,
  computeEffectiveBasicAttack,
  computeWeaknessMultiplier,
  createInitialRunStats,
  createNewRunSave,
  equipGear,
  evaluateResonances,
  evolveBasicSlash,
  learnScroll,
  generateMerchantInventory,
  getArenaBiomeForLayer,
  stanceShield,
  getAscensionDef,
  type ArenaBiomeId,
  getConsumableTotalCount,
  getEnemyDamageTakenMultiplier,
  getEnemyPatternById,
  getGuardShieldAmount,
  getWeaponClassDef,
  getPlayerParryWindowBonus,
  getPlayerPostureMultiplier,
  getPlayerResonanceBonusPct,
  getPlayerStartApBonus,
  getPlayerTurnRegen,
  getStatusDamageTakenMultiplier,
  getStatusPostureTakenMultiplier,
  hasMeridian,
  loadAppSettings,
  loadMetaProgress,
  loadSavedRun,
  pickNextEnemyPattern,
  processStatusesAtTurnStart,
  recomputePlayerStats,
  recordRunHistory,
  resolveMysteryEventChoice,
  runRelicTriggerBus,
  saveActiveRun,
  saveAppSettings,
  sellConsumable,
  sellEquipment,
  sellRelic,
  simulateTurnTimeline,
  toggleEquipMartialArt,
  unlockMeridian,
} from './game/rogueliteEngine';
import { SceneEngine } from './game/sceneEngine';
import type {
  ActiveQTEState,
  AnimationSpeed,
  AppSettings,
  CombatLogEntry,
  CombatPhase,
  CombatantTurn,
  ConsumableId,
  DamagePopup,
  DamageType,
  EnemyArchetypeId,
  EnemyIntentType,
  EnemyRuntime,
  EquipmentId,
  GameScreen,
  MartialArtDef,
  MartialArtId,
  MerchantListing,
  MetaProgressState,
  MysteryEventDef,
  MysteryEventResolution,
  PerfMetrics,
  PlayerState,
  ReactionPromptState,
  RelicId,
  ResonanceId,
  RunMapNode,
  RunMapState,
  RunSaveState,
  RunStats,
  StatusEffectId,
} from './game/types';

const INITIAL_QTE: ActiveQTEState = {
  active: false,
  label: '',
  progress: 0,
  ...timing,
  hitsDone: 0,
  totalHits: 1,
  lastResult: null,
};

const INITIAL_REACTION: ReactionPromptState = {
  active: false,
  attackerUid: '',
  attackerName: '',
  attackName: '',
  telegraph: '',
  intent: 'attack',
  isUnparryable: false,
  isDelayed: false,
  hitIndex: 1,
  totalHits: 1,
  progress: 0,
  windowStart: 0.56,
  windowEnd: 0.92,
  parryWindowStart: 0.68,
  parryWindowEnd: 0.88,
  feedback: null,
  feedbackTone: null,
};

const INITIAL_TRAINING_STATS: TrainingStats = {
  attempts: 0,
  perfects: 0,
  goods: 0,
  misses: 0,
  streak: 0,
  bestStreak: 0,
  combosCleared: 0,
  lastFeedback: null,
  lastOffsetMs: null,
  lastTone: null,
  totalAbsOffsetMs: 0,
  offsetSamples: 0,
};

const preview = new URLSearchParams(location.search).get('arena');
const courtPreview = preview === 'court';
const bellPreview = preview === 'bell';
const sectPreview = preview === 'sects';
const deepPreview = preview === 'deep';
const finalPreview = preview === 'cheonma';
const arenaPreview = finalPreview || deepPreview || sectPreview || courtPreview || bellPreview || preview === 'tidefall';
export default function App() {
  const [sceneError,setSceneError]=useState(false);
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<SceneEngine | null>(null);
  const inspect = useCallback((view: number) => engineRef.current?.inspectPlayer(view), []);

  const [settings, setSettings] = useState<AppSettings>(() => loadAppSettings());
  const [metaProgress, setMetaProgress] = useState<MetaProgressState>(() => loadMetaProgress());
  const [savedRun, setSavedRun] = useState<RunSaveState | null>(() => loadSavedRun());
  const [screen, setScreen] = useState<GameScreen>(arenaPreview ? 'training' : 'title');

  const [player, setPlayer] = useState<PlayerState>(() => createInitialPlayerState());
  const [mapState, setMapState] = useState<RunMapState>(() => createNewRunSave().map);
  const [runStats, setRunStats] = useState<RunStats>(() => createInitialRunStats());
  const [runSeed, setRunSeed] = useState<number>(100001);
  const [runAscension, setRunAscension] = useState<number>(0);
  const [runOutcome, setRunOutcome] = useState<'victory' | 'defeat'>('victory');
  const [unlockedNewAscension, setUnlockedNewAscension] = useState<number | null>(null);
  const [activeNode, setActiveNode] = useState<RunMapNode | null>(null);

  const [enemies, setEnemies] = useState<EnemyRuntime[]>([]);
  const [selectedTargetUid, setSelectedTargetUid] = useState<string>('');
  const [turnQueue, setTurnQueue] = useState<CombatantTurn[]>([]);
  const [combatPhase, setCombatPhase] = useState<CombatPhase>('player_select');
  const [qteState, setQteState] = useState<ActiveQTEState>(INITIAL_QTE);
  const [reactionState, setReactionState] = useState<ReactionPromptState>(INITIAL_REACTION);
  const [popups, setPopups] = useState<DamagePopup[]>([]);
  const [combatBanner, setCombatBanner] = useState<string | null>(null);
  const [combatLog, setCombatLog] = useState<CombatLogEntry[]>([]);
  const [paused, setPaused] = useState(false);
  const [showMartialArtsModal, setShowMartialArtsModal] = useState(false);
  const [martialArtsInitialTab, setMartialArtsInitialTab] = useState<'arts' | 'meridians' | 'equipment' | 'relics'>('arts');
  const [showCodexModal, setShowCodexModal] = useState(false);

  const [merchantListings, setMerchantListings] = useState<MerchantListing[]>([]);
  const [merchantRerolls, setMerchantRerolls] = useState(0);
  const [activeEvent, setActiveEvent] = useState<MysteryEventDef | null>(null);
  const [eventResolution, setEventResolution] = useState<MysteryEventResolution | null>(null);
  const [treasureInfo, setTreasureInfo] = useState<{ title: string; detail: string } | null>(null);

  // Isolated Training Arena state (never touches active run or meta progress)
  const [trainingEnemyId, setTrainingEnemyId] = useState<EnemyArchetypeId>(
    finalPreview ? 'cheonma' : deepPreview ? 'tutor_wen' : sectPreview ? 'red_headsman' : courtPreview ? 'magistrate_yan' : bellPreview ? 'abbot_shen' : arenaPreview ? 'tide_sovereign' : 'bandit_swordsman',
  );
  const [trainingPatternIdx, setTrainingPatternIdx] = useState(
    finalPreview ? ENEMY_TEMPLATES.cheonma.patterns.length + (ENEMY_TEMPLATES.cheonma.phase2Patterns?.length ?? 0)
    : deepPreview ? ENEMY_TEMPLATES.tutor_wen.patterns.length : 0);
  const [trainingArtId, setTrainingArtId] = useState<MartialArtId>(sectPreview ? 'cinder_fan' : 'basic_slash');
  const [trainingWeaponId, setTrainingWeaponId] = useState<EquipmentId>('iron_jian');
  const [trainingParryBonus, setTrainingParryBonus] = useState(false);
  const [trainingBiome, setTrainingBiome] = useState<ArenaBiomeId>(
    finalPreview ? 'eclipse' : deepPreview ? 'drowned' : sectPreview || courtPreview ? 'vermilion' : bellPreview ? 'hollow_bell' : arenaPreview ? 'tidefall' : 'bamboo_mist',
  );
  const [trainingStats, setTrainingStats] = useState<TrainingStats>(INITIAL_TRAINING_STATS);
  const [trainingQte, setTrainingQte] = useState<ActiveQTEState | null>(null);
  const [trainingReaction, setTrainingReaction] = useState<ReactionPromptState | null>(null);
  const [trainingBusy, setTrainingBusy] = useState(false);

  const [submenuCloseKey, setSubmenuCloseKey] = useState(0);

  const [perfMetrics, setPerfMetrics] = useState<PerfMetrics>({
    fps: 60,
    triangles: 0,
    drawCalls: 0,
    activeClips: 'Hero: combat_idle',
  });

  // Authoritative refs for RAF/timeout callbacks
  const playerRef = useRef(player);
  const enemiesRef = useRef(enemies);
  const mapRef = useRef(mapState);
  const statsRef = useRef(runStats);
  const metaRef = useRef(metaProgress);
  const runSeedRef = useRef(runSeed);
  const runAscensionRef = useRef(runAscension);
  const activeNodeRef = useRef(activeNode);
  const selectedTargetRef = useRef(selectedTargetUid);
  const turnGaugesRef = useRef<Record<string, number>>({});
  const phaseRef = useRef(combatPhase);
  const screenRef = useRef(screen);
  const pausedRef = useRef(paused);
  const animSpeedRef = useRef<AnimationSpeed>(settings.animationSpeed);
  const popupIdRef = useRef(1);
  const logIdRef = useRef(1);
  const turnNumberRef = useRef(1);
  const parriedSinceLastTurnRef = useRef(false);
  const firstAttackUsedInBattleRef = useRef(false);
  const pendingPhase2Ref = useRef(false);
  const radialSubmenuOpenRef = useRef(false);
  const combatEpochRef = useRef(0);
  const activeTimeoutsRef = useRef<Set<number>>(new Set());

  const trainingEnemyIdRef = useRef<EnemyArchetypeId>(trainingEnemyId);
  const trainingPatternIdxRef = useRef(trainingPatternIdx);
  const trainingArtIdRef = useRef<MartialArtId>(trainingArtId);
  const trainingWeaponRef = useRef(trainingWeaponId);
  const trainingParryBonusRef = useRef(trainingParryBonus);
  const trainingQteRef = useRef<{
    active: boolean;
    artName: string;
    progress: number;
    hitsDone: number;
    totalHits: number;
    perfectHits: number;
    goodHits: number;
    respondedThisBeat: boolean;
  } | null>(null);
  const trainingReactionRef = useRef<{
    active: boolean;

    interruptible?: boolean;
    isDelayed: boolean;
    isUltimate: boolean;
    attackName: string;
    isUnparryable: boolean;
    hitIndex: number;
    totalHits: number;
    defendedHits: number;
    success: boolean;
    parries: number;
    progress: number;
    duration: number;
    intervals: number[];
    parrySeconds: number;
    dodgeSeconds: number;
    parryStart: number;
    parryEnd: number;
    dodgeStart: number;
    dodgeEnd: number;
    responded: boolean;
    chromaColor: string;
    isRanged: boolean;
    animationClip?: MartialArtDef['animationClip'];
  } | null>(null);

  playerRef.current = player;
  enemiesRef.current = enemies;
  mapRef.current = mapState;
  statsRef.current = runStats;
  metaRef.current = metaProgress;
  runSeedRef.current = runSeed;
  runAscensionRef.current = runAscension;
  activeNodeRef.current = activeNode;
  selectedTargetRef.current = selectedTargetUid;
  phaseRef.current = combatPhase;
  screenRef.current = screen;
  pausedRef.current = paused;
  animSpeedRef.current = settings.animationSpeed;
  trainingEnemyIdRef.current = trainingEnemyId;
  trainingPatternIdxRef.current = trainingPatternIdx;
  trainingArtIdRef.current = trainingArtId;
  trainingWeaponRef.current = trainingWeaponId;
  trainingParryBonusRef.current = trainingParryBonus;

  const qteSessionRef = useRef<{
    active: boolean;
    skill: MartialArtDef;
    targetUid: string;
    progress: number;
    hitsDone: number;
    totalHits: number;
    perfectHits: number;
    goodHits: number;
    respondedThisBeat: boolean;
  } | null>(null);

  const reactionSessionRef = useRef<{
    active: boolean;
    attackerUid: string;
    attackerName: string;
    attackName: string;
    telegraph: string;
    intent: EnemyIntentType;
    isUnparryable: boolean;
    isDelayed: boolean;
    interruptible?: boolean;
    isUltimate: boolean;
    animationClip?: MartialArtDef['animationClip'];
    hitIndex: number;
    totalHits: number;
    damagePerHit: number;
    isRanged: boolean;
    chromaColor: string;
    inflictStatus?: { id: StatusEffectId; stacks: number; turns: number };
    progress: number;
    duration: number;
    intervals: number[];
    parrySeconds: number;
    dodgeSeconds: number;
    parryWindowStart: number;
    parryWindowEnd: number;
    dodgeWindowStart: number;
    dodgeWindowEnd: number;
    responded: 'parry' | 'dodge' | 'early_miss' | null;
    parriedCount: number;
    perfectParriesInPattern: number;
  } | null>(null);

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      if (patch.animationSpeed !== undefined) {
        next.fastMode = patch.animationSpeed > 1;
      }
      saveAppSettings(next);
      return next;
    });
  }, []);

  const appendLog = useCallback((tone: CombatLogEntry['tone'], text: string) => {
    const id = logIdRef.current++;
    setCombatLog((prev) => [...prev.slice(-49), { id, turn: turnNumberRef.current, tone, text }]);
  }, []);

  const recordMetaDiscovery = useCallback(
    (patch: {
      martialArt?: MartialArtId;
      relic?: RelicId;
      equipment?: EquipmentId;
      enemy?: EnemyArchetypeId;
      resonance?: ResonanceId;
      status?: StatusEffectId;
    }) => {
      const next = addCodexDiscovery(metaRef.current, patch);
      if (next !== metaRef.current) {
        metaRef.current = next;
        setMetaProgress(next);
      }
    },
    []
  );

  const clearCombatTimers = useCallback(() => {
    combatEpochRef.current += 1;
    activeTimeoutsRef.current.forEach((id) => window.clearTimeout(id));
    activeTimeoutsRef.current.clear();
    qteSessionRef.current = null;
    reactionSessionRef.current = null;
    trainingQteRef.current = null;
    trainingReactionRef.current = null;
  }, []);

  const scheduleCombatTimeout = useCallback((fn: () => void, delayMs: number) => {
    const epoch = combatEpochRef.current;
    const id = window.setTimeout(() => {
      activeTimeoutsRef.current.delete(id);
      if (combatEpochRef.current !== epoch) return;
      fn();
    }, delayMs);
    activeTimeoutsRef.current.add(id);
    return id;
  }, []);

  useEffect(() => {
    return () => {
      clearCombatTimers();
      soundEngine.setBattleMood('silent');
    };
  }, [clearCombatTimers]);

  // Initialize SceneEngine once
  useEffect(() => {
    const el = canvasMountRef.current;
    if (!el) return;
    let engine: SceneEngine;
    try {
      engine = new SceneEngine(el, settings.graphicsQuality);
    } catch (error) {
      console.error('Arena initialization failed',error);
      setSceneError(true);
      return;
    }
    const reportFailure=()=>setSceneError(true);
    el.addEventListener('arenaerror',reportFailure);
    engine.setAnimationSpeed(settings.animationSpeed);
    engine.setPerfCallback(setPerfMetrics);
    engine.setEnemyClickCallback((uid) => {
      if (phaseRef.current === 'player_select') {
        const target = enemiesRef.current.find((e) => e.uid === uid && e.alive);
        if (target) {
          setSelectedTargetUid(uid);
          engine.setSelectedTarget(uid);
        }
      }
    });
    if (arenaPreview) {
      engine.setEncounterEnemies([{ uid: 'training_dummy', archetypeId: trainingEnemyIdRef.current }]);
    }
    engineRef.current = engine;

    return () => {
      el.removeEventListener('arenaerror',reportFailure);
      engine.dispose();
      engineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    engineRef.current?.setGraphicsQuality(settings.graphicsQuality);
    engineRef.current?.setAnimationSpeed(settings.animationSpeed);
    soundEngine.setMuted(settings.muted);
  }, [settings]);

  const weaponClass = screen === 'training'
    ? EQUIPMENT[trainingWeaponId].weaponClass ?? 'jian'
    : getWeaponClassDef(player).id;
  useEffect(() => {
    engineRef.current?.setPlayerWeaponClass(weaponClass);
  }, [weaponClass]);

  // Camera, Biome & Music Mood sync
  useEffect(() => {
    const eng = engineRef.current;
    if (!eng) return;

    const setBiome = (id: ArenaBiomeId, phase2 = false, sky = 1) => {
      soundEngine.setBiomeAmbient(id, phase2);
      eng.setArenaBiome(id, phase2, screen === 'combat' && mapState.bell === 'broken', sky);
    };
    eng.titleCovered = screen === 'title';
    if (screen === 'title' || screen === 'summary') {
      setBiome('bamboo_mist', false);
      eng.setCameraMode('title');
      soundEngine.setBattleMood('calm');
    } else if (screen === 'training') {
      const trainingTemplate = ENEMY_TEMPLATES[trainingEnemyId];
      const drillPhase = practicePhase(trainingTemplate,
        trainingReaction?.attackName ?? practicePatterns(trainingTemplate)[trainingPatternIdx]?.name);
      const transformed = (trainingEnemyId === 'cheonma' || hasForm(trainingEnemyId)) && drillPhase >= 2;
      setBiome(trainingBiome, transformed, trainingEnemyId === 'cheonma' ? drillPhase : 1);
      eng.syncEnemyVisual('training_dummy', { alive:true, staggered:false, phase2:transformed, phase3: drillPhase===3, statuses:[] });
      eng.setCameraMode(trainingReaction ? 'combat_enemy' : 'combat_player', 'training_dummy');
      soundEngine.setBattleMood('calm');
    } else if (screen === 'combat') {
      const node = activeNode;
      const biome = getArenaBiomeForLayer(
        node?.layer ?? mapState.completedNodeIds.length,
        node?.type === 'boss',
        node?.encounterEnemyIds?.[0],
        mapState.totalLayers,
        mapState.chapter,
      );
      const hasBossPhase2 = enemies.some((e) => e.alive && e.phase >= 2);
      setBiome(biome.id, hasBossPhase2 || combatPhase === 'boss_phase2', enemies.find(e=>e.archetypeId==='cheonma')?.phase);

      if (combatPhase === 'boss_phase2') {
        eng.setCameraMode('combat_boss_phase2');
      } else if (combatPhase === 'enemy_telegraph' || combatPhase === 'enemy_reaction') {
        eng.setCameraMode('combat_enemy');
      } else {
        eng.setCameraMode('combat_player', selectedTargetUid || null);
      }
      soundEngine.setBattleMood(paused ? 'silent' : hasBossPhase2 ? 'enraged' : 'combat');
    } else {
      const mapBiome = getArenaBiomeForLayer(
        mapState.completedNodeIds.length,
        false,
        undefined,
        mapState.totalLayers,
        mapState.chapter,
      );
      setBiome(mapBiome.id, false);
      eng.setCameraMode('map');
      soundEngine.setBattleMood('calm');
    }
  }, [screen, combatPhase, selectedTargetUid, paused, enemies, activeNode, mapState.completedNodeIds.length, mapState.totalLayers, mapState.chapter, mapState.bell, trainingBiome, trainingPatternIdx, trainingEnemyId, trainingReaction?.attackName]);

  const spawnPopup = useCallback(
    (
      target: 'player' | string,
      text: string,
      tone: DamagePopup['tone'],
      subtext?: string
    ) => {
      const pos = engineRef.current?.getActorScreenPosition(target) ?? {
        x: target === 'player' ? 36 : 55,
        y: target === 'player' ? 62 : 34,
      };
      const id = popupIdRef.current++;
      const jitterX = (Math.random() - 0.5) * 6;
      const jitterY = (Math.random() - 0.5) * 4;
      setPopups((prev) => [
        ...prev,
        { id, text, subtext, tone, x: pos.x + jitterX, y: pos.y + jitterY },
      ]);
      window.setTimeout(() => {
        setPopups((prev) => prev.filter((p) => p.id !== id));
      }, 960);
    },
    []
  );

  const syncVisuals = useCallback((p: PlayerState, foes: EnemyRuntime[]) => {
    const eng = engineRef.current;
    if (!eng) return;
    eng.syncPlayerVisual(
      p.hp > 0,
      p.shield,
      p.statuses.map((s) => s.id),
      p.flowingWaterActive
    );
    foes.forEach((f) => {
      eng.syncEnemyVisual(f.uid, {
        alive: f.alive,
        staggered: f.staggeredTurns > 0,
        phase2: f.phase >= 2,
        phase3: f.phase === 3,
        chargeTurns: f.chargeTurns,
        counterStance: f.counterStance,
        statuses: f.statuses.map((s) => s.id),
      });
    });
  }, []);

  const grantMomentum = useCallback(
    (p: PlayerState, amount: number): PlayerState => {
      const prev = p.momentum ?? 0;
      const nextMom = Math.min(100, Math.max(0, prev + amount));
      let nextP: PlayerState = { ...p, momentum: nextMom };
      if (prev < 100 && nextMom >= 100) {
        if (hasMeridian(nextP, 'dantian_surge')) {
          nextP = {
            ...nextP,
            ap: Math.min(nextP.maxAp, nextP.ap + 1),
            qi: Math.min(nextP.maxQi, nextP.qi + 1),
          };
          spawnPopup('player', 'FULL MOMENTUM', 'parry', '+1 AP · +1 Qi (Surge)');
          appendLog('system', 'Martial Momentum reached 100! Celestial Core Surge grants +1 AP & +1 Qi.');
        } else {
          spawnPopup('player', 'MOMENTUM 100', 'parry', 'Next Strike +35%');
          appendLog('system', 'Martial Momentum full! Next attack deals +35% damage & +20 Posture.');
        }
      }
      return nextP;
    },
    [appendLog, spawnPopup]
  );

  const persistProgress = useCallback(
    (nextPlayer: PlayerState, nextMap: RunMapState, nextStats: RunStats) => {
      const save: RunSaveState = {
        version: 1,
        active: true,
        outcome: 'ongoing',
        seed: runSeedRef.current,
        ascensionLevel: runAscensionRef.current,
        player: nextPlayer,
        map: nextMap,
        stats: nextStats,
        currentNodeId: nextMap.currentNodeId,
      };
      setSavedRun(save);
      saveActiveRun(save);
    },
    []
  );

  const finishChronicle = useCallback((progressedPlayer: PlayerState, updatedStats: RunStats) => {
    const hist = recordRunHistory(metaRef.current, {
      seed: runSeedRef.current,
      ascension: runAscensionRef.current,
      outcome: 'victory',
      ending: mapRef.current.chapter===5 ? endingFor(mapRef.current) : undefined,
      ferry: mapRef.current.ferry,
      bell: mapRef.current.bell, register: mapRef.current.register, thread: mapRef.current.thread,
      encountersCleared: updatedStats.encountersCleared,
      enemiesDefeated: updatedStats.enemiesDefeated,
      bestParryChain: updatedStats.bestParryChain,
      cultivationRank: progressedPlayer.cultivationRank,
      basicEvolution: progressedPlayer.basicEvolution,
      weaponId: progressedPlayer.equippedGear?.weapon ?? null,
      relicCount: progressedPlayer.relics.length,
      martialArtCount: progressedPlayer.acquiredMartialArts.length,
    });
    metaRef.current = hist.nextMeta;
    setMetaProgress(hist.nextMeta);
    setUnlockedNewAscension(hist.unlockedNewAscension);
    clearRunSave();
    setSavedRun(null);
    setRunOutcome('victory');
    setScreen('summary');
  }, []);

  const advanceChapter = (second: boolean) => {
    const map = mapRef.current;
    if (!map.story || map.spoils) return;
    soundEngine.playUiClick();
    if (map.story === 'epilogue') {
      finishChronicle(playerRef.current, statsRef.current);
      return;
    }
    if (map.story === 'manifest' || map.story === 'bell') soundEngine.playBell();
    const next = turnPage(map, second);
    const p = { ...playerRef.current };
    if (map.story === 'manifest' || map.story === 'aftermath' || map.story === 'verdict' || map.story === 'ebb') p.hp = p.maxHp;
    if (map.story === 'orders') p.hp = Math.min(p.maxHp, p.hp + Math.ceil(0.45 * p.maxHp));
    playerRef.current = p;
    setPlayer(p);
    mapRef.current = next;
    setMapState(next);
    setActiveNode(null);
    persistProgress(p, next, statsRef.current);
  };

  const claimSpoils = (p: PlayerState) => {
    const next = { ...mapRef.current, spoils: undefined };
    playerRef.current = p;
    setPlayer(p);
    mapRef.current = next;
    setMapState(next);
    persistProgress(p, next, statsRef.current);
    engineRef.current?.clearEncounterEnemies();
    setScreen('map');
  };

  const markNodeCompleted = useCallback(
    (
      nodeId: string,
      nextPlayer: PlayerState,
      nextStats: RunStats,
      loot?: ReturnType<typeof chapterLoot>,
    ) => {
      const curMap = mapRef.current;
      const nextMap: RunMapState = {
        ...curMap,
        ...loot,
        story: storyAfter(curMap, curMap.nodes.find((n) => n.id === nodeId)?.layer ?? -1),
        currentNodeId: nodeId,
        completedNodeIds: curMap.completedNodeIds.includes(nodeId)
          ? curMap.completedNodeIds
          : [...curMap.completedNodeIds, nodeId],
        nodes: curMap.nodes.map((n) => (n.id === nodeId ? { ...n, visited: true } : n)),
      };
      mapRef.current = nextMap;
      setMapState(nextMap);
      persistProgress(nextPlayer, nextMap, nextStats);
    },
    [persistProgress],
  );

  const advanceTurnOrderRef = useRef<(p: PlayerState, foes: EnemyRuntime[]) => void>(() => {});

  const startPlayerTurn = useCallback(
    (p: PlayerState, foes: EnemyRuntime[]) => {
      turnNumberRef.current += 1;
      statsRef.current = { ...statsRef.current, turnsTaken: statsRef.current.turnsTaken + 1 };
      setRunStats(statsRef.current);

      let nextPlayer: PlayerState = { ...p, flowingWaterActive: false };

      // Meridian: Iron Will Vessel — delayed Shield after unblocked hit
      if (nextPlayer.ironWillShieldPending && hasMeridian(nextPlayer, 'heart_iron_will')) {
        nextPlayer.shield += 14;
        nextPlayer.ironWillShieldPending = false;
        spawnPopup('player', '+14 Shield', 'dodge', 'Iron Will');
        appendLog('system', 'Iron Will Vessel grants +14 Shield.');
      }

      // Passive Turn Regeneration (Calm Breath)
      const regen = getPlayerTurnRegen(nextPlayer);
      if (regen > 0 && nextPlayer.hp < nextPlayer.maxHp) {
        const healed = Math.min(nextPlayer.maxHp - nextPlayer.hp, regen);
        nextPlayer.hp += healed;
        spawnPopup('player', `+${healed}`, 'heal', 'Calm Breath');
        appendLog('player', `Calm Breath restores +${healed} HP.`);
      }

      // Status DoTs
      if (nextPlayer.statuses.length > 0) {
        const stRes = processStatusesAtTurnStart(nextPlayer.statuses);
        const dotDmg = stRes.burnDamage + stRes.bleedDamage + stRes.poisonDamage;
        nextPlayer.hp = Math.max(0, nextPlayer.hp - dotDmg);
        nextPlayer.statuses = stRes.nextStatuses;

        stRes.events.forEach((ev, idx) => {
          scheduleCombatTimeout(() => {
            soundEngine.playStatusProc(ev.id);
            engineRef.current?.spawnStatusBurst('player', STATUS_EFFECT_META[ev.id].colorHex);
            spawnPopup('player', ev.label, ev.id);
          }, idx * 160);
        });
        if (dotDmg > 0) {
          appendLog('status', `Status effects inflict ${dotDmg} damage to Lin Feng.`);
        }
      }

      // Relic hook: on_turn_start (Crimson Lotus Seed, Heaven Mirror, Phantom Ink Gourd, Bone-Eater Jade)
      const startRelic = runRelicTriggerBus(nextPlayer, { type: 'on_turn_start' });
      nextPlayer = startRelic.player;
      startRelic.banners.forEach((b) => appendLog('relic', b));
      if (startRelic.hpDelta < 0) {
        spawnPopup('player', `${startRelic.hpDelta} HP`, 'enemy', 'Curse');
      } else if (startRelic.banners.length > 0) {
        spawnPopup('player', startRelic.banners[0], 'relic');
      }

      playerRef.current = nextPlayer;
      setPlayer(nextPlayer);
      syncVisuals(nextPlayer, foes);

      if (nextPlayer.hp <= 0) {
        advanceTurnOrderRef.current(nextPlayer, foes);
        return;
      }

      setCombatPhase('player_select');
      setCombatBanner(null);
      soundEngine.playTurnChime(false);
    },
    [appendLog, scheduleCombatTimeout, spawnPopup, syncVisuals]
  );

  const announceForm = useCallback((foe: EnemyRuntime) => {
    if (foe.tier === 'boss') pendingPhase2Ref.current = true;
    else soundEngine.playBell();
    const note = 'Weak to ' + foe.weaknesses.join(' / ');
    appendLog('enemy', ENEMY_TEMPLATES[foe.archetypeId].name + ' becomes ' + foe.name + '. ' + note + '.');
    spawnPopup(foe.uid, foe.name, 'resonance', note);
    engineRef.current?.spawnStatusBurst(foe.uid, foe.accentColor);
  }, [appendLog, spawnPopup]);

  const startEnemyTurn = useCallback(
    (enemyUid: string, p: PlayerState, foes: EnemyRuntime[]) => {
      const attacker = foes.find((e) => e.uid === enemyUid);
      if (!attacker || !attacker.alive) {
        advanceTurnOrderRef.current(p, foes);
        return;
      }

      // Process Status Effects on Enemy
      let nextEnemy = { ...attacker };
      let dotTotal = 0;
      const stEvents: { id: StatusEffectId; label: string }[] = [];

      if (nextEnemy.statuses.length > 0) {
        const stRes = processStatusesAtTurnStart(nextEnemy.statuses);
        dotTotal = stRes.burnDamage + stRes.bleedDamage + stRes.poisonDamage;
        nextEnemy.hp = afterWound(nextEnemy, dotTotal);
        nextEnemy.statuses = stRes.nextStatuses;
        stEvents.push(...stRes.events);
      }

      stEvents.forEach((ev, idx) => {
        scheduleCombatTimeout(() => {
          soundEngine.playStatusProc(ev.id);
          engineRef.current?.spawnStatusBurst(nextEnemy.uid, STATUS_EFFECT_META[ev.id].colorHex);
          spawnPopup(nextEnemy.uid, ev.label, ev.id);
        }, idx * 160);
      });

      const asc = getAscensionDef(runAscensionRef.current);

      if (nextEnemy.hp <= 0) {
        nextEnemy.alive = false;
        statsRef.current = { ...statsRef.current, enemiesDefeated: statsRef.current.enemiesDefeated + 1 };
        setRunStats(statsRef.current);
        appendLog('status', `${nextEnemy.name} succumbs to lingering affliction.`);

        // Blood Jade relic on DoT kill
        const relicOut = runRelicTriggerBus(p, { type: 'on_kill', enemyUid: nextEnemy.uid });
        const nextP = relicOut.player;
        if (relicOut.hpDelta > 0) {
          spawnPopup('player', `+${relicOut.hpDelta}`, 'relic', 'Blood Jade');
          appendLog('relic', `Blood Jade heals +${relicOut.hpDelta} HP.`);
        }
        playerRef.current = nextP;
        setPlayer(nextP);

        const nextFoes = foes.map((e) => (e.uid === nextEnemy.uid ? nextEnemy : e));
        enemiesRef.current = nextFoes;
        setEnemies(nextFoes);
        syncVisuals(nextP, nextFoes);

        scheduleCombatTimeout(() => advanceTurnOrderRef.current(nextP, nextFoes), 650);
        return;
      }

      // Afflictions can trigger the same transformation as a direct strike.
      if (unfold(nextEnemy, asc.bossPhase2Ratio)) {
        announceForm(nextEnemy);
      } else if (
        nextEnemy.tier === 'boss' &&
        nextEnemy.archetypeId !== 'cheonma' &&
        nextEnemy.phase === 1 &&
        nextEnemy.hp <= nextEnemy.maxHp * asc.bossPhase2Ratio
      ) {
        nextEnemy.phase = 2;
        pendingPhase2Ref.current = true;
      }

      // Check Staggered skip
      if (nextEnemy.staggeredTurns > 0) {
        nextEnemy.staggeredTurns = Math.max(0, nextEnemy.staggeredTurns - 1);
        if (nextEnemy.staggeredTurns === 0) nextEnemy.posture = 0;
        const nextFoes = foes.map((e) => (e.uid === nextEnemy.uid ? nextEnemy : e));
        enemiesRef.current = nextFoes;
        setEnemies(nextFoes);
        syncVisuals(p, nextFoes);
        setCombatBanner(`${nextEnemy.name} recovers from Stagger!`);
        spawnPopup(nextEnemy.uid, 'STAGGERED', 'stagger', 'Turn Skipped');
        appendLog('system', `${nextEnemy.name} is staggered and skips its turn.`);
        scheduleCombatTimeout(() => advanceTurnOrderRef.current(p, nextFoes), 900);
        return;
      }

      const nextFoes = foes.map((e) => (e.uid === nextEnemy.uid ? nextEnemy : e));
      enemiesRef.current = nextFoes;
      setEnemies(nextFoes);
      syncVisuals(p, nextFoes);

      if (pendingPhase2Ref.current) {
        scheduleCombatTimeout(() => advanceTurnOrderRef.current(p, nextFoes), 500);
        return;
      }

      // Clone cleanly before updating turn state to avoid mutating stored React state
      const activeEnemy: EnemyRuntime = {
        ...nextEnemy,
        counterStance: false,
        turnsActed: nextEnemy.turnsActed + 1,
      };

      // Pick Enemy Attack Pattern matching previewed intent
      const pattern = getEnemyPatternById(activeEnemy, activeEnemy.nextPatternId);

      // Handle Charge turn (Demonic Cultivator)
      if (pattern.chargeTurn) {
        activeEnemy.chargeTurns = 1;
        activeEnemy.nextPatternId = pickNextEnemyPattern(activeEnemy).id;
        const chargedFoes = foes.map((e) => (e.uid === activeEnemy.uid ? activeEnemy : e));
        enemiesRef.current = chargedFoes;
        setEnemies(chargedFoes);
        syncVisuals(p, chargedFoes);
        setCombatBanner(`${activeEnemy.name} condenses corrupted Qi — UNPARRYABLE attack next turn!`);
        engineRef.current?.triggerEnemyAction(activeEnemy.uid, 'charge', { accentHex: '#9d4edd' });
        soundEngine.playTelegraphPing();
        spawnPopup(activeEnemy.uid, 'CHARGING QI', 'stun', 'Unparryable Next');
        appendLog('enemy', `${activeEnemy.name} condenses corrupted Qi!`);
        scheduleCombatTimeout(() => advanceTurnOrderRef.current(p, chargedFoes), 1050);
        return;
      }

      // Handle Counter Stance turn (Fallen Martial Master)
      if (pattern.grantsCounterStance) {
        activeEnemy.counterStance = true;
        const nextAfter = pickNextEnemyPattern(activeEnemy);
        activeEnemy.nextPatternId = nextAfter.id;
        const stanceFoes = foes.map((e) => (e.uid === activeEnemy.uid ? activeEnemy : e));
        enemiesRef.current = stanceFoes;
        setEnemies(stanceFoes);
        syncVisuals(p, stanceFoes);
        setCombatBanner(`${activeEnemy.name} prepares ${pattern.name}!`);
        engineRef.current?.triggerEnemyAction(activeEnemy.uid, 'counter', { accentHex: '#cbb06a' });
        soundEngine.playParrySuccess(false);
        spawnPopup(activeEnemy.uid, 'COUNTER STANCE', 'parry', 'Avoid Melee');
        appendLog('enemy', `${activeEnemy.name} assumes Counter Stance.`);
        scheduleCombatTimeout(() => advanceTurnOrderRef.current(p, stanceFoes), 980);
        return;
      }

      // Consume charge if unleashing burst & queue next intent
      if (activeEnemy.chargeTurns > 0) {
        activeEnemy.chargeTurns = 0;
      }
      const previewNext = pickNextEnemyPattern(activeEnemy);
      activeEnemy.nextPatternId = previewNext.id;

      const updatedFoes = foes.map((e) => (e.uid === activeEnemy.uid ? activeEnemy : e));
      enemiesRef.current = updatedFoes;
      setEnemies(updatedFoes);
      syncVisuals(p, updatedFoes);
      nextEnemy = activeEnemy;

      const timing = defenseTiming(
        pattern,
        animSpeedRef.current,
        (p.flowingWaterActive ? 0.08 : 0) + getPlayerParryWindowBonus(p, runAscensionRef.current),
      );
      const parryStart = 1 - timing.parrySeconds / timing.duration;
      const dodgeStart = 1 - timing.dodgeSeconds / timing.duration;
      const parryEnd = 1,
        dodgeEnd = 1;
      setCombatBanner(
        `${nextEnemy.name} readies ${pattern.name}${pattern.isUnparryable ? ' (UNPARRYABLE!)' : '!'}`,
      );
      appendLog(
        'enemy',
        `${nextEnemy.name} prepares ${pattern.name}${pattern.hits > 1 ? ` (${pattern.hits} hits)` : ''}.`,
      );

      if (activeEnemy.archetypeId === 'abbot_shen' || activeEnemy.archetypeId === 'bell_keeper')
        soundEngine.playBell();
      else soundEngine.playTelegraphPing();

      setReactionState({
        active: true,
        attackerUid: nextEnemy.uid,
        attackerName: nextEnemy.name,
        attackName: pattern.name,
        telegraph: pattern.telegraphText,
        intent: pattern.intent,
        isUnparryable: Boolean(pattern.isUnparryable),
        isDelayed: Boolean(pattern.isDelayed),
        hitIndex: 1,
        totalHits: pattern.hits,
        progress: 0,
        windowStart: dodgeStart,
        windowEnd: dodgeEnd,
        parryWindowStart: parryStart,
        parryWindowEnd: parryEnd,
        feedback: null,
        feedbackTone: null,
      });

      const enragedMult =
        activeEnemy.enragedAtLowHp && activeEnemy.hp <= activeEnemy.maxHp * 0.45 ? 1.28 : 1.0;
      const dmgPerHit = Math.max(
        8,
        Math.round(
          activeEnemy.atk * pattern.damageMultiplier * (activeEnemy.phase >= 2 ? 1.15 : 1.0) * enragedMult,
        ),
      );
      reactionSessionRef.current = {
        active: true,
        attackerUid: activeEnemy.uid,
        attackerName: activeEnemy.name,
        attackName: pattern.name,
        telegraph: pattern.telegraphText,
        intent: pattern.intent,
        isUnparryable: Boolean(pattern.isUnparryable),
        isDelayed: Boolean(pattern.isDelayed),
        interruptible: pattern.interruptible,
        isUltimate: Boolean(pattern.isUltimate),
        animationClip: pattern.animationClip,
        hitIndex: 1,
        totalHits: pattern.hits,
        damagePerHit: dmgPerHit,
        isRanged: Boolean(pattern.isRanged),
        chromaColor: pattern.chromaColor,
        inflictStatus: pattern.inflictStatus,
        progress: 0,
        ...timing,
        parryWindowStart: parryStart,
        parryWindowEnd: parryEnd,
        dodgeWindowStart: dodgeStart,
        dodgeWindowEnd: dodgeEnd,
        responded: null,
        parriedCount: 0,
        perfectParriesInPattern: 0,
      };
      setCombatPhase('enemy_reaction');
    },
    [announceForm, appendLog, scheduleCombatTimeout, spawnPopup, syncVisuals]
  );

  const advanceTurnOrder = useCallback(
    (nextP: PlayerState, nextFoes: EnemyRuntime[]) => {
      // Check Victory
      if (nextFoes.every((e) => !e.alive)) {
        pendingPhase2Ref.current = false;
        clearCombatTimers();
        engineRef.current?.triggerPlayerAction('victory');
        soundEngine.playHeal();

        const node = activeNodeRef.current;
        const goldFromFoes = nextFoes.reduce(
          (sum, f) => sum + ENEMY_TEMPLATES[f.archetypeId].goldReward,
          0
        );
        const xpFromFoes = nextFoes.reduce(
          (sum, f) => sum + ENEMY_TEMPLATES[f.archetypeId].xpReward,
          0
        );
        const totalGold =
          node?.type === 'boss'
            ? 38
            : node?.type === 'elite'
              ? 30
              : Math.max(8, Math.round(goldFromFoes * 0.42));

        const baseAfter: PlayerState = {
          ...nextP,
          ...clearPathCharges,
          gold: nextP.gold + totalGold,
          shield: 0,
          qi: 0,
          momentum: 0,
          parryChain: 0,
          statuses: [],
          flowingWaterActive: false,
          empoweredNextAttack: false,
          ironWillShieldPending: false,
          guardCounterBonus: 0,
        };
        const { nextPlayer: progressedPlayer, rankedUpTo } = applyCultivationXp(
          baseAfter,
          campaignXp(mapRef.current, node, xpFromFoes),
        );
        if (rankedUpTo) {
          spawnPopup('player', 'BREAKTHROUGH!', 'cultivation', `${rankedUpTo.name} (+1 MP)`);
        }

        const updatedStats: RunStats = {
          ...statsRef.current,
          encountersCleared: statsRef.current.encountersCleared + 1,
          goldEarned: statsRef.current.goldEarned + totalGold,
        };
        playerRef.current = progressedPlayer;
        statsRef.current = updatedStats;
        setPlayer(progressedPlayer);
        setRunStats(updatedStats);

        scheduleCombatTimeout(() => {
          if (!node || (node.type === 'boss' && !mapRef.current.chapter)) {
            finishChronicle(progressedPlayer, updatedStats);
            return;
          }
          if ((mapRef.current.chapter ?? 0) >= 3 && node.type === 'boss') {
            markNodeCompleted(node.id, progressedPlayer, updatedStats);
            engineRef.current?.clearEncounterEnemies();
            setScreen('map');
            return;
          }
          const loot = chapterLoot(mapRef.current, node, progressedPlayer, totalGold);
          markNodeCompleted(node.id, progressedPlayer, updatedStats, loot);
          setScreen('rewards');
        }, 720);
        return;
      }

      // Check Permadeath Defeat
      if (nextP.hp <= 0) {
        pendingPhase2Ref.current = false;
        clearCombatTimers();
        engineRef.current?.triggerPlayerAction('death');
        const hist = recordRunHistory(metaRef.current, {
          seed: runSeedRef.current,
          ascension: runAscensionRef.current,
          outcome: 'defeat',
          ferry: mapRef.current.ferry,
          bell: mapRef.current.bell, register: mapRef.current.register, thread: mapRef.current.thread,
          encountersCleared: statsRef.current.encountersCleared,
          enemiesDefeated: statsRef.current.enemiesDefeated,
          bestParryChain: statsRef.current.bestParryChain,
          cultivationRank: nextP.cultivationRank,
          basicEvolution: nextP.basicEvolution,
          weaponId: nextP.equippedGear?.weapon ?? null,
          relicCount: nextP.relics.length,
          martialArtCount: nextP.acquiredMartialArts.length,
        });
        metaRef.current = hist.nextMeta;
        setMetaProgress(hist.nextMeta);
        setUnlockedNewAscension(null);
        clearRunSave();
        setSavedRun(null);
        setRunOutcome('defeat');
        scheduleCombatTimeout(() => setScreen('summary'), 950);
        return;
      }

      // Trigger Boss Phase 2 Banner & refresh previewed Phase 2 intent
      if (pendingPhase2Ref.current) {
        pendingPhase2Ref.current = false;
        const p2Foes = nextFoes.map((e) =>
          e.alive && e.tier === 'boss' && e.phase === 2 && e.archetypeId !== 'cheonma'
            ? { ...e, nextPatternId: e.archetypeId === 'tutor_wen' ? 'choir_roll' : e.archetypeId === 'magistrate_yan' ? 'yan_seal' : pickNextEnemyPattern(e).id }
            : e
        );
        enemiesRef.current = p2Foes;
        setEnemies(p2Foes);
        setCombatPhase('boss_phase2');
        soundEngine.playBossPhase2Roar();
        return;
      }

      // Ensure selectedTargetUid points to a living enemy
      if (!nextFoes.some((e) => e.uid === selectedTargetRef.current && e.alive)) {
        const firstAlive = nextFoes.find((e) => e.alive);
        if (firstAlive) {
          setSelectedTargetUid(firstAlive.uid);
          engineRef.current?.setSelectedTarget(firstAlive.uid);
        }
      }

      const timeline = simulateTurnTimeline(nextP, nextFoes, turnGaugesRef.current, 8);
      turnGaugesRef.current = timeline.afterFirstTurnGauges;
      setTurnQueue(timeline.queue);

      const nextTurn = timeline.queue[0];
      if (!nextTurn) return;

      if (nextTurn.kind === 'player') {
        startPlayerTurn(nextP, nextFoes);
      } else {
        soundEngine.playTurnChime(true);
        startEnemyTurn(nextTurn.uid, nextP, nextFoes);
      }
    },
    [clearCombatTimers, finishChronicle, markNodeCompleted, scheduleCombatTimeout, spawnPopup, startEnemyTurn, startPlayerTurn]
  );

  advanceTurnOrderRef.current = advanceTurnOrder;

  const beginCombatEncounter = useCallback(
    (node: RunMapNode, currentPlayer: PlayerState) => {
      const archetypes = node.encounterEnemyIds?.length
        ? node.encounterEnemyIds
        : (['bandit_swordsman'] as const);
      const foes = archetypes.map((id, idx) =>
        buildEnemyRuntime(
          id,
          idx,
          `enemy_${idx}_${id}`,
          node.layer + (mapRef.current.chapter === 5 ? 11 : mapRef.current.chapter === 4 ? 9 : mapRef.current.chapter === 3 ? 7 : mapRef.current.chapter === 2 ? 5 : 0),
          runAscensionRef.current,
        ),
      );

      const aid = openingAid(mapRef.current, node);
      if ((mapRef.current.chapter ?? 0) >= 4 && node.type === 'boss') {
        foes.forEach(foe => {
          foe.cutThread = mapRef.current.thread === 'cut';
          foe.opening = mapRef.current.thread === 'carried';
        });
      }
      if (aid.exposedSeal) foes.forEach(foe => { foe.exposedSeal = true; });
      if (mapRef.current.bell === 'broken')
        foes.forEach((foe) => {
          foe.silencedBell = true;
        });
      archetypes.forEach((id) => recordMetaDiscovery({ enemy: id }));

      const startAp = Math.min(
        currentPlayer.maxAp,
        2 +
          getPlayerStartApBonus(currentPlayer) +
          (hasMeridian(currentPlayer, 'leg_swallow_feint') ? 1 : 0)
      );
      const startQi = Math.min(
        currentPlayer.maxQi,
        (hasMeridian(currentPlayer, 'dantian_qi_cycle') ? 2 : 0) +
          aid.qi,
      );
      const startShield =
        aid.shield + (currentPlayer.equippedGear?.armor === 'iron_scale_brigandine' ? 10 : 0);

      const combatPlayer: PlayerState = {
        ...currentPlayer,
        ...clearPathCharges,
        ap: startAp,
        qi: startQi,
        momentum: 0,
        swordIntent: Math.min(currentPlayer.maxSwordIntent, currentPlayer.startSwordIntent ?? 0),
        parryChain: 0,
        shield: startShield,
        statuses: [],
        flowingWaterActive: false,
        empoweredNextAttack: false,
        ironWillShieldPending: false,
        guardCounterBonus: 0,
      };

      const timeline = simulateTurnTimeline(combatPlayer, foes, {}, 8);
      turnGaugesRef.current = timeline.afterFirstTurnGauges;

      clearCombatTimers();
      pendingPhase2Ref.current = false;
      turnNumberRef.current = 1;
      parriedSinceLastTurnRef.current = false;
      firstAttackUsedInBattleRef.current = false;
      setCombatLog([
        {
          id: logIdRef.current++,
          turn: 1,
          tone: 'system',
          text: `Encounter begins: ${foes.map((f) => f.name).join(', ')}.`,
        },
      ]);
      setQteState(INITIAL_QTE);
      setReactionState(INITIAL_REACTION);
      setPaused(false);
      setCombatBanner(null);

      engineRef.current?.setEncounterEnemies(
        foes.map((f) => ({ uid: f.uid, archetypeId: f.archetypeId }))
      );
      const firstTarget = foes[0]?.uid ?? '';
      setSelectedTargetUid(firstTarget);
      engineRef.current?.setSelectedTarget(firstTarget);
      syncVisuals(combatPlayer, foes);

      playerRef.current = combatPlayer;
      enemiesRef.current = foes;
      setPlayer(combatPlayer);
      setEnemies(foes);
      setTurnQueue(timeline.queue);
      setScreen('combat');

      const first = timeline.queue[0];
      if (first?.kind === 'player') {
        setCombatPhase('player_select');
        soundEngine.playTurnChime(false);
      } else if (first) {
        setCombatPhase('enemy_telegraph');
        soundEngine.playTurnChime(true);
        scheduleCombatTimeout(() => startEnemyTurn(first.uid, combatPlayer, foes), 780);
      }
    },
    [clearCombatTimers, recordMetaDiscovery, scheduleCombatTimeout, startEnemyTurn, syncVisuals]
  );

  const applyDamageToEnemy = useCallback(
    (
      p: PlayerState,
      targetUid: string,
      rawDamage: number,
      postureGain: number,
      isCrit: boolean,
      accentHex: string,
      statusApps: { id: StatusEffectId; stacks: number; turns: number }[] = [],
      labelOverride?: string,
      damageType: DamageType = 'slash',
      opts: { opening?: boolean; isPostureSkill?: boolean; lifestealPct?: number; isExecute?: boolean; isFirstAttack?: boolean; item?: boolean; hits?: number } = {}
    ): { nextPlayer: PlayerState; nextEnemies: EnemyRuntime[] } => {
      const curFoes = enemiesRef.current;
      const target = curFoes.find((e) => e.uid === targetUid && e.alive);
      if (!target) return { nextPlayer: p, nextEnemies: curFoes };

      let nextPlayer = { ...p };
      const weakInfo = computeWeaknessMultiplier(damageType, target);
      const statusMult = getStatusDamageTakenMultiplier(target.statuses);
      const staggerBonus = target.staggeredTurns > 0 ? 1.4 : 1.0;
      const asc = getAscensionDef(runAscensionRef.current);

      // Relic hook: on_hit
      const hitRelic = runRelicTriggerBus(nextPlayer, {
        type: 'on_hit',
        targetUid: target.uid,
        targetStatuses: target.statuses,
        isPostureSkill: Boolean(opts.isPostureSkill),
      });
      nextPlayer = hitRelic.player;

      let nextStatuses = target.statuses;
      const allApplied = [...statusApps, ...hitRelic.applyStatusToTarget];
      allApplied.forEach((st) => {
        nextStatuses = applyStatusToList(nextStatuses, st.id, st.stacks, st.turns, p.name);
        recordMetaDiscovery({ status: st.id });
      });

      // Data-driven Resonance evaluation (with Wind-Chime Pendant & Clear Mirror Heart)
      const resBonusPct =
        getPlayerResonanceBonusPct(nextPlayer) +
        (hasMeridian(nextPlayer, 'heart_clear_mirror') ? 0.3 : 0);
      const resEval = evaluateResonances({
        kind: 'attack',
        damageType,
        targetStatuses: nextStatuses,
        swordIntent: nextPlayer.swordIntent,
        resonanceBonusPct: resBonusPct,
      });
      nextStatuses = resEval.nextStatuses;

      if (resEval.triggered.length > 0) {
        resEval.triggered.forEach((r) => recordMetaDiscovery({ resonance: r.id }));
        if (hasMeridian(nextPlayer, 'heart_clear_mirror')) {
          nextPlayer.qi = Math.min(nextPlayer.maxQi, nextPlayer.qi + 1);
        }
      }

      // Equipment & Meridian situational damage modifiers
      const ignore = Math.max(getWeaponClassDef(nextPlayer).defenseIgnorePct,
        nextPlayer.equippedGear?.weapon === 'dragon_spine_qiang' ? .4 : 0);
      const effectiveDef = target.def * (1 - ignore);
      const cleaverMult =
        nextPlayer.equippedGear?.weapon === 'crimson_cleaver_dao' && target.staggeredTurns > 0
          ? 1.2
          : 1.0;
      const firstStrikeMult =
        opts.isFirstAttack && nextPlayer.equippedGear?.weapon === 'gale_piercer_qiang' ? 1.2 : 1.0;
      const execMult = opts.isExecute
        ? 1.0 +
          (hasMeridian(nextPlayer, 'arm_severing_edge') ? 0.3 : 0) +
          (nextPlayer.equippedGear?.weapon === 'mountain_breaker_dao' ? 0.25 : 0)
        : 1.0;

      const guardBonus = nextPlayer.guardCounterBonus ?? 0;
      if (guardBonus > 0 && !opts.item) {
        nextPlayer.guardCounterBonus = 0;
      }

      const flatBonus = hitRelic.bonusFlatDamage + guardBonus;
      const baseDmg = opts.item ? rawDamage + resEval.totalBonusDamage + hitRelic.bonusFlatDamage : Math.max(
        6,
        Math.round(
          (rawDamage - effectiveDef * 0.45 * (opts.hits ?? 1)) *
            statusMult *
            staggerBonus *
            weakInfo.mult *
            cleaverMult *
            firstStrikeMult *
            execMult
        ) +
          resEval.totalBonusDamage +
          flatBonus
      );
      let finalDamage = baseDmg;
      const tentativeHp = afterWound(target, finalDamage);
      const tentativeAlive = tentativeHp > 0;

      if (resEval.healHp > 0) {
        nextPlayer.hp = Math.min(nextPlayer.maxHp, nextPlayer.hp + resEval.healHp);
        spawnPopup('player', `+${resEval.healHp} HP`, 'heal', 'Resonance');
      }

      const postureTakenMult = getStatusPostureTakenMultiplier(target.statuses);
      const effPostureGain = Math.round(
        (postureGain + hitRelic.bonusPostureDamage + resEval.totalPostureDamage) *
          (opts.item ? 1 : getPlayerPostureMultiplier(nextPlayer)) *
          postureTakenMult
      );
      let nextPosture = target.posture + effPostureGain;
      let nextStagger = target.staggeredTurns;
      let triggeredBreak = false;

      if (tentativeAlive && nextPosture >= target.maxPosture && nextStagger === 0) {
        nextPosture = target.maxPosture;
        nextStagger = 1;
        triggeredBreak = true;
        if (!nextStatuses.some((s) => s.id === 'stun')) {
          nextStatuses = applyStatusToList(nextStatuses, 'stun', 1, 1, p.name);
        }
        const breakRelic = runRelicTriggerBus(nextPlayer, { type: 'on_break', targetUid: target.uid });
        nextPlayer = breakRelic.player;
        if (breakRelic.bonusFlatDamage > 0) {
          finalDamage += breakRelic.bonusFlatDamage;
        }
        breakRelic.applyStatusToTarget.forEach((st) => {
          nextStatuses = applyStatusToList(nextStatuses, st.id, st.stacks, st.turns, p.name);
          recordMetaDiscovery({ status: st.id });
        });
        if (breakRelic.banners.length > 0) {
          spawnPopup('player', breakRelic.banners[0], 'relic');
          appendLog('relic', breakRelic.banners[0]);
        }
      }

      const newHp = afterWound(target, finalDamage);
      if ((target.archetypeId === 'tutor_wen' && target.phase === 1) || (target.archetypeId === 'cheonma' && target.phase < 3)) finalDamage = target.hp - newHp;
      const stillAlive = newHp > 0;

      if (opts.lifestealPct && opts.lifestealPct > 0) {
        const drain = Math.max(2, Math.round(finalDamage * opts.lifestealPct));
        nextPlayer.hp = Math.min(nextPlayer.maxHp, nextPlayer.hp + drain);
        spawnPopup('player', `+${drain} HP`, 'heal', 'Blood Drain');
      }

      let nextPhase: EnemyRuntime['phase'] = target.phase;
      if (
        stillAlive && target.archetypeId !== 'cheonma' && !hasForm(target.archetypeId) &&
        target.tier === 'boss' &&
        target.phase === 1 &&
        newHp <= target.maxHp * asc.bossPhase2Ratio
      ) {
        nextPhase = 2;
        pendingPhase2Ref.current = true;
      }

      const updatedTarget: EnemyRuntime = {
        ...target,
        hp: newHp,
        opening: stillAlive && (opts.opening ?? target.opening),
        alive: stillAlive,
        posture: nextPosture,
        staggeredTurns: nextStagger,
        phase: nextPhase,
        statuses: nextStatuses,
      };
      if (unfold(updatedTarget, asc.bossPhase2Ratio)) announceForm(updatedTarget);

      statsRef.current = {
        ...statsRef.current,
        totalDamageDealt: statsRef.current.totalDamageDealt + finalDamage,
        enemiesDefeated: statsRef.current.enemiesDefeated + (!stillAlive ? 1 : 0),
        breaksTriggered: statsRef.current.breaksTriggered + (triggeredBreak ? 1 : 0),
        resonancesTriggered: statsRef.current.resonancesTriggered + resEval.triggered.length,
      };
      setRunStats(statsRef.current);

      appendLog(
        opts.isExecute ? 'execute' : 'player',
        `${labelOverride ?? (isCrit ? 'Critical hit' : 'Strike')} hits ${target.name} for ${finalDamage}${effPostureGain > 0 ? ` (+${effPostureGain} posture)` : ''}${!stillAlive ? ' — defeated!' : ''}`
      );

      if (!stillAlive) {
        const defeatRelic = runRelicTriggerBus(nextPlayer, {
          type: 'on_kill',
          enemyUid: target.uid,
        });
        nextPlayer = defeatRelic.player;
        if (defeatRelic.hpDelta > 0) {
          spawnPopup('player', `+${defeatRelic.hpDelta} HP`, 'relic', 'Blood Jade');
          appendLog('relic', `Blood Jade heals +${defeatRelic.hpDelta} HP.`);
        }
      }

      const nextEnemies = curFoes.map((e) => (e.uid === target.uid ? updatedTarget : e));
      playerRef.current = nextPlayer;
      enemiesRef.current = nextEnemies;
      setPlayer(nextPlayer);
      setEnemies(nextEnemies);
      syncVisuals(nextPlayer, nextEnemies);

      const weakLabel =
        weakInfo.tag === 'weak' ? 'WEAKNESS!' : weakInfo.tag === 'resist' ? 'Resisted' : undefined;

      if (triggeredBreak) {
        engineRef.current?.triggerEnemyAction(target.uid, 'break', { accentHex, isCrit: true });
        soundEngine.playBreakShatter();
        spawnPopup(target.uid, `${finalDamage}`, 'stagger', 'POSTURE BROKEN!');
        appendLog('system', `${target.name}'s posture shatters — STAGGERED!`);
      } else {
        engineRef.current?.triggerEnemyAction(target.uid, 'hit', { accentHex, isCrit });
        if (!opts.item) soundEngine.playWeaponAttack(getWeaponClassDef(nextPlayer).id, isCrit);
        spawnPopup(
          target.uid,
          `${finalDamage}`,
          isCrit ? 'crit' : 'normal',
          labelOverride ?? weakLabel ?? (isCrit ? 'CRITICAL!' : undefined)
        );
      }

      resEval.triggered.forEach((res, idx) => {
        appendLog('resonance', `${res.name} detonates (+${res.bonusDamage} bonus dmg).`);
        scheduleCombatTimeout(() => {
          soundEngine.playThunderStrike();
          engineRef.current?.spawnStatusBurst(target.uid, res.accentHex);
          spawnPopup(target.uid, res.name, 'resonance', `+${res.bonusDamage} Resonance`);
        }, 120 + idx * 140);
      });

      statusApps.forEach((st, idx) => {
        const meta = STATUS_EFFECT_META[st.id];
        scheduleCombatTimeout(() => {
          soundEngine.playStatusProc(st.id);
          engineRef.current?.spawnStatusBurst(target.uid, meta.colorHex);
          spawnPopup(target.uid, `+${meta.name}`, st.id);
        }, 160 + idx * 140);
      });

      return { nextPlayer, nextEnemies };
    },
    [announceForm, appendLog, recordMetaDiscovery, scheduleCombatTimeout, spawnPopup, syncVisuals]
  );

  const resolveQteSession = useCallback(
    (sess: NonNullable<typeof qteSessionRef.current>) => {
      qteSessionRef.current = null;
      setQteState(INITIAL_QTE);
      setCombatPhase('resolving');

      const curP = playerRef.current;
      const sk = sess.skill;
      const upgraded = curP.upgradedMartialArts.includes(sk.id);
      const upgradeMult = upgraded ? 1.25 : 1.0;

      const perfRatio = sess.totalHits ? sess.perfectHits / sess.totalHits : 0;
      const goodRatio = sess.totalHits ? sess.goodHits / sess.totalHits : 0;
      const isPerfect = perfRatio >= 1;
      const isCrit = isPerfect || Math.random() * 100 < curP.critChance;
      const isFirstAttack = !firstAttackUsedInBattleRef.current;
      firstAttackUsedInBattleRef.current = true;

      let nextPlayer: PlayerState = {
        ...curP,
        ap: Math.max(0, curP.ap - sk.apCost),
        qi: Math.min(curP.maxQi, Math.max(0, curP.qi - (sk.qiCost ?? 0) + (sk.qiGain ?? 0))),
      };

      // Check full Martial Momentum surge before consuming
      const momentumSurge = (nextPlayer.momentum ?? 0) >= 100;
      if (momentumSurge) {
        nextPlayer = { ...nextPlayer, momentum: 0 };
        appendLog('system', 'Full Martial Momentum unleashed (+35% damage, +20 posture)!');
      } else if (isPerfect) {
        nextPlayer = grantMomentum(nextPlayer, 25);
      } else if (goodRatio > 0) {
        nextPlayer = grantMomentum(nextPlayer, 10);
      }

      const path = pathBonus(curP, sk, enemiesRef.current.find(e => e.uid === sess.targetUid), isPerfect);
      nextPlayer = resolvePaths(nextPlayer, sk, path);
      if (path.momentum) nextPlayer = grantMomentum(nextPlayer, path.momentum);
      if (path.labels) appendLog('system', path.labels);
      const weapon = getWeaponClassDef(curP);
      if (weapon.momentumPerHitBonus) nextPlayer = grantMomentum(nextPlayer, weapon.momentumPerHitBonus);
      const extraStatuses: { id: StatusEffectId; stacks: number; turns: number }[] = [];
      if (sk.id === 'basic_slash') {
        nextPlayer.ap = Math.min(nextPlayer.maxAp, nextPlayer.ap + 1);
      }

      // Relic hook: on_attack
      const atkRelic = runRelicTriggerBus(nextPlayer, {
        type: 'on_attack',
        isBasic: sk.id === 'basic_slash',
        damageType: sk.damageType,
        targetUid: sess.targetUid,
      });
      nextPlayer = atkRelic.player;
      extraStatuses.push(...atkRelic.applyStatusToTarget);
      atkRelic.banners.forEach((b) => appendLog('relic', b));
      if (atkRelic.hpDelta < 0) {
        spawnPopup('player', `${atkRelic.hpDelta} HP`, 'enemy', 'Curse');
      }

      if (sk.inflictStatus) {
        extraStatuses.push(sk.inflictStatus);
      }

      const dmgRelic = runRelicTriggerBus(nextPlayer, {
        type: 'on_compute_damage',
        isCounter: false,
        damageType: sk.damageType,
      });
      nextPlayer = dmgRelic.player;

      const keenWristDmg = isPerfect && hasMeridian(nextPlayer, 'arm_keen_wrist') ? 1.18 : 1.0;
      const keenWristPosture = isPerfect && hasMeridian(nextPlayer, 'arm_keen_wrist') ? 8 : 0;
      const momentumMult = momentumSurge ? 1.35 : 1.0;
      const momentumPosture = momentumSurge ? 20 : 0;

      const qteMult = 1 + perfRatio * 0.45 + goodRatio * 0.18;
      const critMult = isCrit ? 1.32 : 1.0;
      const rawDmg =
        nextPlayer.atk *
        sk.powerMultiplier * sk.hits * (1 + path.power / 100) *
        (sk.damageType === 'slash' || sk.id === 'basic_slash' ? weapon.slashDamageMult : 1) *
        upgradeMult *
        qteMult *
        critMult *
        keenWristDmg *
        momentumMult *
        atkRelic.damageMultiplier *
        dmgRelic.damageMultiplier;
      const postureDmg =
        Math.round(sk.postureDamage * upgradeMult * (1 + perfRatio * 0.3)) +
        path.posture + keenWristPosture +
        momentumPosture;

      playerRef.current = nextPlayer;
      setPlayer(nextPlayer);

      const speedMult = getAnimSpeedScale(animSpeedRef.current);
      engineRef.current?.setCameraMode('combat_attack', sess.targetUid);
      const motion = engineRef.current?.performArt(sk, sess.targetUid, sk.accentHex, isPerfect);
      if (sess.totalHits)
        spawnPopup(
          'player',
          isPerfect ? 'PERFECT' : goodRatio + perfRatio > 0 ? 'GOOD' : 'MISS',
          isPerfect ? 'parry' : 'dodge',
        );
      const impactDelay = motion?.impactMs ?? 590 * speedMult;
      scheduleCombatTimeout(() => {
        if (path.finish) spawnPopup('player', 'THREEFOLD', 'parry', '+25% power · +15 posture');
        else if (path.refund) spawnPopup('player', '+1 AP', 'dodge', 'Threefold · 2/3');
        engineRef.current?.skillImpact(sk, sess.targetUid);
        soundEngine.playElement(sk.damageType);
        const { nextPlayer: pAfter, nextEnemies } = applyDamageToEnemy(
          playerRef.current,
          sess.targetUid,
          rawDmg,
          postureDmg,
          isCrit,
          sk.accentHex,
          extraStatuses,
          momentumSurge
            ? `${sk.name} · Surge!`
            : isPerfect
              ? `${sk.name} · Perfect!`
              : undefined,
          sk.damageType,
          {
            opening: path.opening.next,
            hits: sk.hits,
            isPostureSkill: sk.category === 'posture' || sk.category === 'ultimate',
            lifestealPct: sk.lifestealPct,
            isFirstAttack,
          }
        );

        let finalPlayer = pAfter;
        const postHitEnemy = nextEnemies.find((e) => e.uid === sess.targetUid);
        if (path.opening.create && postHitEnemy?.alive)
          spawnPopup(sess.targetUid, 'OPENING', 'dodge', 'Next art · +12 posture');
        if (path.opening.shield) spawnPopup('player', '+14 SHIELD', 'dodge', sk.name);
        // Fallen Martial Master Counter Stance retaliation only if still alive & not broken
        if (
          postHitEnemy?.alive &&
          postHitEnemy.staggeredTurns === 0 &&
          postHitEnemy.counterStance &&
          !sk.isRanged &&
          finalPlayer.hp > 0
        ) {
          const retalDmg = 10;
          finalPlayer = { ...finalPlayer, hp: Math.max(1, finalPlayer.hp - retalDmg) };
          playerRef.current = finalPlayer;
          setPlayer(finalPlayer);
          spawnPopup('player', `-${retalDmg}`, 'enemy', 'Counter Stance!');
          appendLog('enemy', `${postHitEnemy.name}'s Counter Stance deals ${retalDmg} damage!`);
        }

        // Meridian: Deep Sea Well — +3 Shield per unspent Qi at turn end
        if (hasMeridian(finalPlayer, 'dantian_deep_well') && finalPlayer.qi > 0) {
          const qiShield = finalPlayer.qi * 3;
          finalPlayer = { ...finalPlayer, shield: finalPlayer.shield + qiShield };
          spawnPopup('player', `+${qiShield} Shield`, 'dodge', 'Deep Sea Well');
        }

        const endRelic = runRelicTriggerBus(finalPlayer, {
          type: 'on_turn_end',
          parriedSinceLastTurn: parriedSinceLastTurnRef.current,
        });
        parriedSinceLastTurnRef.current = false;
        finalPlayer = endRelic.player;
        endRelic.banners.forEach((b) => appendLog('relic', b));
        if (endRelic.hpDelta < 0) {
          spawnPopup('player', `${endRelic.hpDelta} HP`, 'enemy', 'Curse');
        }
        playerRef.current = finalPlayer;
        setPlayer(finalPlayer);

        scheduleCombatTimeout(
          () => advanceTurnOrder(finalPlayer, nextEnemies),
          Math.round(940 * speedMult)
        );
      }, impactDelay);
    },
    [advanceTurnOrder, appendLog, applyDamageToEnemy, grantMomentum, scheduleCombatTimeout, spawnPopup]
  );

  const handleSelectSkill = useCallback(
    (artId: MartialArtId) => {
      if (phaseRef.current !== 'player_select') return;
      const curP = playerRef.current;
      const sk = artId === 'basic_slash' ? computeEffectiveBasicAttack(curP) : ALL_MARTIAL_ARTS[artId];
      if (curP.ap < sk.apCost || curP.qi < (sk.qiCost ?? 0)) return;

      soundEngine.unlockAndStartAmbient();
      soundEngine.playUiClick();

      // Defensive stance skill (Flowing Water) resolves immediately
      if (sk.isDefensive) {
        phaseRef.current = 'resolving';
        const path = pathBonus(curP, sk);
        const shieldGain = stanceShield(curP, sk);
        let nextPlayer = resolvePaths({
          ...curP,
          ap: curP.ap - sk.apCost,
          qi: Math.min(curP.maxQi, curP.qi + (sk.qiGain ?? 0)),
          shield: curP.shield + shieldGain,
          flowingWaterActive: true,
        }, sk, path);
        if (path.momentum) nextPlayer = grantMomentum(nextPlayer, path.momentum);
        if (path.labels) appendLog('system', path.labels);
        playerRef.current = nextPlayer;
        setPlayer(nextPlayer);
        syncVisuals(nextPlayer, enemiesRef.current);
        engineRef.current?.performArt(sk, selectedTargetRef.current ?? '');
        engineRef.current?.skillImpact(sk, 'player');
        soundEngine.playHeal();
        spawnPopup('player', `+${shieldGain + path.shield} Shield`, 'dodge',
          path.finish ? 'Threefold' : path.refund ? 'Flowing Water · +1 AP' : 'Flowing Water');
        setCombatPhase('resolving');
        scheduleCombatTimeout(() => advanceTurnOrder(nextPlayer, enemiesRef.current), 620);
        return;
      }

      const targetUid =
        enemiesRef.current.find((e) => e.uid === selectedTargetRef.current && e.alive)?.uid ??
        enemiesRef.current.find((e) => e.alive)?.uid;
      if (!targetUid) return;

      phaseRef.current = sk.qteCount ? 'player_qte' : 'resolving';
      const session = {
        active: sk.qteCount > 0,
        skill: sk,
        targetUid,
        progress: 0,
        hitsDone: 0,
        totalHits: sk.qteCount,
        perfectHits: 0,
        goodHits: 0,
        respondedThisBeat: false,
      };
      if (!sk.qteCount) return resolveQteSession(session);
      qteSessionRef.current = session;
      setQteState({
        ...INITIAL_QTE,
        active: true,
        label: sk.name,
        totalHits: sk.qteCount,
      });
      setCombatPhase('player_qte');
    },
    [advanceTurnOrder, appendLog, grantMomentum, resolveQteSession, scheduleCombatTimeout, spawnPopup, syncVisuals]
  );

  const handleExecuteEnemy = useCallback(() => {
    if (phaseRef.current !== 'player_select') return;
    const curP = playerRef.current;
    const target = enemiesRef.current.find((e) => e.uid === selectedTargetRef.current && e.alive);
    if (!target || !canExecuteEnemy(curP, target)) return;

    soundEngine.unlockAndStartAmbient();
    soundEngine.playCounterattack();
    setCombatPhase('resolving');
    setCombatBanner('EXECUTION!');

    const speedMult = getAnimSpeedScale(animSpeedRef.current);
    engineRef.current?.setCameraMode('combat_counter', target.uid);
    engineRef.current?.triggerPlayerAction('counter', {
      targetUid: target.uid,
      accentHex: '#c94954',
      isCrit: true,
    });

    const rawExec = Math.round(curP.atk * 3.1 + target.maxHp * 0.25);
    scheduleCombatTimeout(() => {
      const { nextPlayer: pAfter, nextEnemies } = applyDamageToEnemy(
        playerRef.current,
        target.uid,
        rawExec,
        0,
        true,
        '#c94954',
        [],
        'EXECUTED!',
        'slash',
        { isExecute: true }
      );
      const endRelic = runRelicTriggerBus(pAfter, {
        type: 'on_turn_end',
        parriedSinceLastTurn: parriedSinceLastTurnRef.current,
      });
      parriedSinceLastTurnRef.current = false;
      const finalP = endRelic.player;
      playerRef.current = finalP;
      setPlayer(finalP);

      scheduleCombatTimeout(
        () => advanceTurnOrder(finalP, nextEnemies),
        Math.round(880 * speedMult)
      );
    }, Math.round(380 * speedMult));
  }, [advanceTurnOrder, applyDamageToEnemy, scheduleCombatTimeout]);

  const handleGuardTurn = useCallback(() => {
    if (phaseRef.current !== 'player_select') return;
    soundEngine.playHeal();
    const curP = playerRef.current;
    const shieldGain = getGuardShieldAmount(curP);
    let base: PlayerState = {
      ...curP,
      shield: curP.shield + shieldGain,
      qi: Math.min(curP.maxQi, curP.qi + 1),
      swordIntent: Math.min(curP.maxSwordIntent, curP.swordIntent + 1),
      guardCounterBonus: hasMeridian(curP, 'arm_iron_palm') ? 8 : curP.guardCounterBonus ?? 0,
    };
    base = grantMomentum(base, 10);
    if (hasMeridian(base, 'dantian_deep_well') && base.qi > 0) {
      base.shield += base.qi * 3;
    }
    const endRelic = runRelicTriggerBus(base, {
      type: 'on_turn_end',
      parriedSinceLastTurn: parriedSinceLastTurnRef.current,
    });
    parriedSinceLastTurnRef.current = false;
    const nextP = endRelic.player;
    playerRef.current = nextP;
    setPlayer(nextP);
    syncVisuals(nextP, enemiesRef.current);
    engineRef.current?.triggerPlayerAction('parry', { accentHex: '#cbb06a' });
    spawnPopup('player', `+${shieldGain} Shield`, 'parry', '+1 Qi · +1 Intent · +10 Mom');
    appendLog('player', `Lin Feng guards (+${shieldGain} Shield, +1 Qi, +1 Intent, +10 Momentum).`);
    setCombatPhase('resolving');
    const speedMult = getAnimSpeedScale(animSpeedRef.current);
    scheduleCombatTimeout(() => advanceTurnOrder(nextP, enemiesRef.current), Math.round(520 * speedMult));
  }, [advanceTurnOrder, appendLog, grantMomentum, scheduleCombatTimeout, spawnPopup, syncVisuals]);

  const handleUseConsumable = useCallback(
    (cid: ConsumableId) => {
      if (phaseRef.current !== 'player_select') return;
      const curP = playerRef.current;
      if ((curP.consumables[cid] ?? 0) <= 0) return;

      const def = CONSUMABLES[cid];
      const target = enemiesRef.current.find(e => e.alive && e.uid === selectedTargetRef.current)
        ?? enemiesRef.current.find(e => e.alive);
      if (def.isOffensive && !target) return;
      let nextPlayer: PlayerState = {
        ...curP,
        hp: def.healHp ? Math.min(curP.maxHp, curP.hp + def.healHp) : curP.hp,
        ap: def.restoreAp ? Math.min(curP.maxAp, curP.ap + def.restoreAp) : curP.ap,
        qi: def.restoreQi ? Math.min(curP.maxQi, curP.qi + def.restoreQi) : curP.qi,
        shield: def.grantShield ? curP.shield + def.grantShield : curP.shield,
        statuses: def.cleanseStatuses ? [] : curP.statuses,
        consumables: {
          ...curP.consumables,
          [cid]: curP.consumables[cid] - 1,
        },
      };
      if (!def.isOffensive && !def.momentumGain && nextPlayer.hp===curP.hp && nextPlayer.ap===curP.ap &&
        nextPlayer.qi===curP.qi && nextPlayer.shield===curP.shield && nextPlayer.statuses.length===curP.statuses.length) {
        spawnPopup('player','No effect','heal','Item kept');
        return;
      }
      soundEngine.playConsumableUse(cid);
      if (def.momentumGain) nextPlayer = grantMomentum(nextPlayer, def.momentumGain);
      if (def.isOffensive && target) {
        if (cid === 'thunder_bead') engineRef.current?.triggerEnemyAction(target.uid, 'thunder');
        engineRef.current?.spawnStatusBurst(target.uid,def.accentHex);
        const result = applyDamageToEnemy(nextPlayer,target.uid,def.damageEnemy ?? 0,
          def.postureDamageEnemy ?? 0,false,def.accentHex,def.inflictEnemyStatuses,def.name,def.damageType,{item:true});
        const living = result.nextEnemies.filter(e=>e.alive);
        if (!living.length || pendingPhase2Ref.current) {
          phaseRef.current = 'resolving';
          setCombatPhase('resolving');
          scheduleCombatTimeout(() => advanceTurnOrder(result.nextPlayer,result.nextEnemies),420);
        } else if (!living.some(e => e.uid===target.uid)) {
          selectedTargetRef.current = living[0].uid;
          setSelectedTargetUid(living[0].uid);
          engineRef.current?.setSelectedTarget(living[0].uid);
        }
        return;
      }
      engineRef.current?.spawnStatusBurst('player',def.accentHex);
      playerRef.current = nextPlayer;
      setPlayer(nextPlayer);
      syncVisuals(nextPlayer, enemiesRef.current);

      const gains = [
        [nextPlayer.hp-curP.hp,'HP'],[nextPlayer.ap-curP.ap,'AP'],[nextPlayer.qi-curP.qi,'Qi'],
        [nextPlayer.shield-curP.shield,'Shield'],[nextPlayer.momentum-curP.momentum,'Momentum'],
      ].filter(([n]) => n).map(([n,label]) => `+${n} ${label}`);
      if (def.cleanseStatuses) gains.push('Cleansed');
      spawnPopup('player', gains.join(' · ') || 'Used', 'heal', def.name);
    },
    [advanceTurnOrder, applyDamageToEnemy, grantMomentum, scheduleCombatTimeout, spawnPopup, syncVisuals]
  );

  const handleTriggerQte = useCallback(() => {
    const sess = qteSessionRef.current;
    if (!sess || !sess.active || sess.respondedThisBeat) return;
    sess.respondedThisBeat = true;

    const p = sess.progress;
    const res = judgeBeat(p);
    if (res === 'perfect') {
      sess.perfectHits += 1;
      soundEngine.playParrySuccess(true);
    } else if (res === 'good') {
      sess.goodHits += 1;
      soundEngine.playUiClick();
    }

    sess.hitsDone += 1;
    if (sess.hitsDone >= sess.totalHits) {
      sess.active = false;
      resolveQteSession(sess);
    } else {
      sess.progress = 0;
      sess.respondedThisBeat = false;
      setQteState((prev) => ({
        ...prev,
        progress: 0,
        hitsDone: sess.hitsDone,
        lastResult: res,
      }));
    }
  }, [resolveQteSession]);

  const handleReactionInput = useCallback(
    (kind: 'parry' | 'dodge') => {
      const sess = reactionSessionRef.current;
      if (!sess || !sess.active || sess.responded) return;

      const p = sess.progress;
      if (kind === 'parry' && sess.isUnparryable) {
        setReactionState((prev) =>
          prev.active ? { ...prev, feedback: 'UNPARRYABLE — DODGE (Space)!', feedbackTone: 'hit' } : prev
        );
        soundEngine.playUiClick();
        return;
      }

      const inParry =
        kind === 'parry' && p >= sess.parryWindowStart && p <= sess.parryWindowEnd;
      const inDodge =
        kind === 'dodge' && p >= sess.dodgeWindowStart && p <= sess.dodgeWindowEnd;

      // Mark only the attacker. Parries and dodges against unblockable blows
      // share one charge, even during a flurry or a relic counterattack.
      if (earnsOpening(inParry, inDodge, sess.isUnparryable)) {
        const foe = enemiesRef.current.find(e => e.uid === sess.attackerUid && e.alive);
        if (foe && !foe.opening) {
          const marked = enemiesRef.current.map(e => e.uid === foe.uid ? { ...e, opening: true } : e);
          enemiesRef.current = marked;
          setEnemies(marked);
          spawnPopup(foe.uid, 'OPENING', 'dodge', 'Next art · +12 posture');
          appendLog('system', foe.name + ' is open. Strike with an offensive art for bonus posture.');
        }
      }

      if (inParry) {
        sess.responded = 'parry';
        sess.parriedCount += 1;
        if (
          sess.interruptible ||
          (playerRef.current.flowingWaterActive && playerRef.current.waterStyle === 'current')
        ) {
          sess.totalHits = sess.hitIndex;
          setReactionState((prev) => ({ ...prev, totalHits: sess.hitIndex }));
        }
        parriedSinceLastTurnRef.current = true;

        const center = (sess.parryWindowStart + sess.parryWindowEnd) * 0.5;
        const isPerfect = Math.abs(p - center)*sess.duration <= .033;
        if (isPerfect) {
          sess.perfectParriesInPattern += 1;
          statsRef.current = { ...statsRef.current, perfectParries: statsRef.current.perfectParries + 1 };
          setRunStats(statsRef.current);
        }

        engineRef.current?.triggerPlayerAction('parry', { isCrit: isPerfect });
        soundEngine.playParrySuccess(isPerfect);

        // Relic Trigger Bus: on_parry
        const parryRelic = runRelicTriggerBus(playerRef.current, {
          type: 'on_parry',
          isPerfect,
          attackerUid: sess.attackerUid,
        });

        const nextChain = parryRelic.player.parryChain + 1;
        const nextBest = Math.max(parryRelic.player.bestParryChain, nextChain);
        const extraJianIntent =
          isPerfect && parryRelic.player.equippedGear?.weapon === 'heaven_splitting_jian' ? 1 : 0;
        const stillPulseHeal =
          isPerfect && hasMeridian(parryRelic.player, 'heart_still_pulse') ? 6 : 0;
        const stillPulseMom =
          isPerfect && hasMeridian(parryRelic.player, 'heart_still_pulse') ? 10 : 0;

        let nextP: PlayerState = {
          ...parryRelic.player,
          mirrorReady: parryRelic.player.paths.includes('bt_still_mirror'),
          hp: Math.min(parryRelic.player.maxHp, parryRelic.player.hp + stillPulseHeal),
          ap: Math.min(parryRelic.player.maxAp, parryRelic.player.ap + 1),
          qi: Math.min(parryRelic.player.maxQi, parryRelic.player.qi + (isPerfect ? 1 : 0)),
          swordIntent: Math.min(
            parryRelic.player.maxSwordIntent,
            parryRelic.player.swordIntent + 1 + extraJianIntent
          ),
          parryChain: nextChain,
          bestParryChain: nextBest,
        };
        nextP = grantMomentum(nextP, (isPerfect ? 30 : 20) + stillPulseMom);

        if (nextBest > statsRef.current.bestParryChain) {
          statsRef.current = { ...statsRef.current, bestParryChain: nextBest };
          setRunStats(statsRef.current);
        }

        appendLog(
          'parry',
          `${isPerfect ? 'PERFECT PARRY' : 'Parry'} vs ${sess.attackerName}'s ${sess.attackName} (×${nextChain}${stillPulseHeal ? `, +${stillPulseHeal} HP` : ''}).`
        );

        // Data-driven Heavenly Counter resonance (Parry + 2+ Sword Intent)
        const parryRes = isPerfect
          ? evaluateResonances({
              kind: 'parry',
              targetStatuses: [],
              swordIntent: nextP.swordIntent,
              resonanceBonusPct:
                getPlayerResonanceBonusPct(nextP) +
                (hasMeridian(nextP, 'heart_clear_mirror') ? 0.3 : 0),
            })
          : null;
        if (parryRes && parryRes.triggered.length > 0) {
          parryRes.triggered.forEach((r) => recordMetaDiscovery({ resonance: r.id }));
          nextP.ap = Math.min(nextP.maxAp, nextP.ap + parryRes.apRestore);
          nextP.qi = Math.min(
            nextP.maxQi,
            nextP.qi + parryRes.qiRestore + (hasMeridian(nextP, 'heart_clear_mirror') ? 1 : 0)
          );
          statsRef.current = {
            ...statsRef.current,
            resonancesTriggered: statsRef.current.resonancesTriggered + parryRes.triggered.length,
          };
          setRunStats(statsRef.current);
          spawnPopup('player', parryRes.triggered[0].name, 'resonance', `+${parryRes.totalBonusDamage} Dmg`);
          const resHit = applyDamageToEnemy(
            nextP,
            sess.attackerUid,
            parryRes.totalBonusDamage,
            parryRes.totalPostureDamage,
            true,
            '#e5ca87',
            [],
            'Heavenly Counter!',
            'qi'
          );
          nextP = resHit.nextPlayer;
        }

        playerRef.current = nextP;
        setPlayer(nextP);
        syncVisuals(nextP, enemiesRef.current);

        spawnPopup(
          'player',
          isPerfect ? `PERFECT PARRY ×${nextChain}` : `PARRY ×${nextChain}`,
          'parry',
          parryRelic.banners[0] ?? '+1 AP · +1 Intent'
        );
        setReactionState((prev) =>
          prev.active ? { ...prev, feedback: isPerfect ? 'PERFECT PARRY!' : 'PARRIED!', feedbackTone: 'parry' } : prev
        );

        // Posture damage to attacker from parry (only if still alive after Heavenly Counter)
        const attacker = enemiesRef.current.find((e) => e.uid === sess.attackerUid && e.alive);
        if (attacker) {
          const postureGain = Math.round((isPerfect ? 18 : 12) * getPlayerPostureMultiplier(nextP));
          let nextPosture = attacker.posture + postureGain;
          let nextStagger = attacker.staggeredTurns;
          let nextStatuses = attacker.statuses;
          if (nextPosture >= attacker.maxPosture && nextStagger === 0) {
            nextPosture = attacker.maxPosture;
            nextStagger = 1;
            nextStatuses = applyStatusToList(nextStatuses, 'stun', 1, 1, nextP.name);
            engineRef.current?.triggerEnemyAction(attacker.uid, 'break', { isCrit: true });
            soundEngine.playBreakShatter();
            spawnPopup(attacker.uid, 'POSTURE BROKEN!', 'stagger');
            appendLog('system', `${attacker.name} is staggered by the parry!`);
          }
          const updatedFoes = enemiesRef.current.map((e) =>
            e.uid === attacker.uid
              ? { ...e, posture: nextPosture, staggeredTurns: nextStagger, statuses: nextStatuses }
              : e
          );
          enemiesRef.current = updatedFoes;
          setEnemies(updatedFoes);
        }

        // Thunder Seal Lightning Bolt! (preserve returned state)
        if (parryRelic.lightningStrike) {
          const ls = parryRelic.lightningStrike;
          const targetAliveForBolt = enemiesRef.current.some((e) => e.uid === ls.targetUid && e.alive);
          if (targetAliveForBolt) {
            soundEngine.playThunderStrike();
            engineRef.current?.triggerEnemyAction(ls.targetUid, 'thunder');
            const boltRes = applyDamageToEnemy(
              nextP,
              ls.targetUid,
              ls.damage,
              ls.postureDamage,
              true,
              '#e5ca87',
              [],
              'Thunder Seal!',
              'thunder'
            );
            nextP = boltRes.nextPlayer;
            playerRef.current = nextP;
            setPlayer(nextP);
          }
        }
      } else if (inDodge) {
        sess.responded = 'dodge';
        statsRef.current = { ...statsRef.current, perfectDodges: statsRef.current.perfectDodges + 1 };
        setRunStats(statsRef.current);

        engineRef.current?.triggerPlayerAction('dodge');
        soundEngine.playDodgeSuccess();

        const dodgeRelic = runRelicTriggerBus(playerRef.current, {
          type: 'on_dodge',
          isPerfect: true,
        });
        let nextP = dodgeRelic.player;
        const windStepAp = hasMeridian(nextP, 'leg_wind_step') ? 1 : 0;
        const windStepMom = hasMeridian(nextP, 'leg_wind_step') ? 10 : 0;
        const silkVestMom = nextP.equippedGear?.armor === 'phantom_silk_vest' ? 12 : 0;
        if (windStepAp > 0) {
          nextP = { ...nextP, ap: Math.min(nextP.maxAp, nextP.ap + windStepAp) };
        }
        nextP = grantMomentum(nextP, 15 + windStepMom + silkVestMom);

        playerRef.current = nextP;
        setPlayer(nextP);

        const dodgeNote =
          dodgeRelic.banners[0] ??
          (windStepAp > 0 ? '+1 AP · +Momentum' : silkVestMom > 0 ? '+27 Momentum' : undefined);
        spawnPopup('player', 'DODGED', 'dodge', dodgeNote);
        appendLog('dodge', `Dodged ${sess.attackerName}'s ${sess.attackName}.`);
        setReactionState((prev) =>
          prev.active ? { ...prev, feedback: 'DODGED!', feedbackTone: 'dodge' } : prev
        );
      } else {
        sess.responded = 'early_miss';
        soundEngine.playUiClick();
        setReactionState((prev) =>
          prev.active ? { ...prev, feedback: 'MISSED TIMING!', feedbackTone: 'hit' } : prev
        );
        appendLog('enemy', `Missed timing against ${sess.attackerName}'s ${sess.attackName}.`);
      }
    },
    [appendLog, applyDamageToEnemy, grantMomentum, recordMetaDiscovery, spawnPopup, syncVisuals]
  );

  const playTrainingArt = useCallback((art: MartialArtDef, isPerfect = false) => {
    const weapon = EQUIPMENT[trainingWeaponRef.current].weaponClass ?? 'jian';
    const accent = art.id === 'basic_slash' ? WEAPON_CLASSES[weapon].accentHex : art.accentHex;
    const motion = engineRef.current?.performArt(art, 'training_dummy', accent, isPerfect);
    scheduleCombatTimeout(() => {
      setTrainingStats(prev => {
        const result = openingBonus(art, prev);
        return { ...prev, opening: result.next, openingResult: result.spend ? result.label : undefined };
      });
      engineRef.current?.skillImpact(art, art.isDefensive ? 'player' : 'training_dummy');
      if (!art.isDefensive) {
        engineRef.current?.triggerEnemyAction('training_dummy', 'hit', {
          accentHex: accent,
          isCrit: isPerfect,
        });
        soundEngine.playWeaponAttack(weapon, isPerfect);
      }
      soundEngine.playElement(art.damageType);
    }, motion?.impactMs ?? 590);
    scheduleCombatTimeout(() => setTrainingBusy(false), motion?.finishMs ?? 1100);
  }, [scheduleCombatTimeout]);

  // QTE & Enemy Reaction Loop
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      if (!pausedRef.current && screenRef.current === 'combat') {
        const qte = qteSessionRef.current;
        if (qte && qte.active) {
          qte.progress += dt / beatSeconds(animSpeedRef.current);
          engineRef.current?.windArt(qte.skill, qte.progress, qte.hitsDone);
          if (qte.progress >= 1.0) {
            qte.hitsDone += 1;
            if (qte.hitsDone >= qte.totalHits) {
              qte.active = false;
              resolveQteSession(qte);
            } else {
              qte.progress = 0;
              qte.respondedThisBeat = false;
              setQteState((prev) => ({
                ...prev,
                progress: 0,
                hitsDone: qte.hitsDone,
                lastResult: 'miss',
              }));
            }
          } else {
            setQteState((prev) => (prev.active ? { ...prev, progress: qte.progress } : prev));
          }
        }

        const react = reactionSessionRef.current;
        if (react && react.active) {
          const prevProg = react.progress;
          react.progress += dt / react.duration;

          engineRef.current?.trackStrike(react.attackerUid, react, prevProg);
          if (react.progress >= 1) {
            const defended = react.responded === 'parry' || react.responded === 'dodge';

            if (!defended) {
              soundEngine.playEnemyHit();
              const curP = playerRef.current;
              const statusMult = getStatusDamageTakenMultiplier(curP.statuses);
              const gourdMult = getEnemyDamageTakenMultiplier(curP);
              const mitigated = Math.max(
                4,
                Math.round((react.damagePerHit - curP.def * 0.42) * statusMult * gourdMult)
              );
              const absorbed = Math.min(curP.shield, mitigated);
              const hpLoss = mitigated - absorbed;
              const newHp = Math.max(0, curP.hp - hpLoss);

              let nextStatuses = curP.statuses;
              if (newHp > 0 && react.inflictStatus && react.hitIndex === react.totalHits) {
                nextStatuses = applyStatusToList(
                  nextStatuses,
                  react.inflictStatus.id,
                  react.inflictStatus.stacks,
                  react.inflictStatus.turns,
                  react.attackerName
                );
                recordMetaDiscovery({ status: react.inflictStatus.id });
                const meta = STATUS_EFFECT_META[react.inflictStatus.id];
                spawnPopup('player', `+${meta.name}`, react.inflictStatus.id);
              }

              const triggerIronWill =
                hpLoss > 0 && hasMeridian(curP, 'heart_iron_will');

              const nextPlayer: PlayerState = {
                ...curP,
                hp: newHp,
                shield: curP.shield - absorbed,
                parryChain: 0,
                statuses: nextStatuses,
                ironWillShieldPending: triggerIronWill ? true : curP.ironWillShieldPending,
              };
              playerRef.current = nextPlayer;
              setPlayer(nextPlayer);
              syncVisuals(nextPlayer, enemiesRef.current);

              engineRef.current?.triggerPlayerAction('hit', { accentHex: react.chromaColor });
              spawnPopup(
                'player',
                `-${hpLoss}`,
                'enemy',
                absorbed > 0 ? `${absorbed} Blocked` : undefined
              );
              appendLog(
                'enemy',
                `${react.attackerName}'s ${react.attackName} deals ${hpLoss} HP${absorbed > 0 ? ` (${absorbed} shielded)` : ''}.`
              );
            }

            const attackerState = enemiesRef.current.find((e) => e.uid === react.attackerUid);
            const attackerStillAlive = Boolean(attackerState?.alive);
            const attackerCanContinue = Boolean(attackerState?.alive && attackerState.staggeredTurns === 0);

            if (
              react.hitIndex < react.totalHits &&
              playerRef.current.hp > 0 &&
              attackerCanContinue &&
              !pendingPhase2Ref.current
            ) {
              react.hitIndex += 1;
              react.duration = react.intervals[react.hitIndex - 2];
              react.parryWindowStart = 1 - react.parrySeconds / react.duration;
              react.dodgeWindowStart = 1 - react.dodgeSeconds / react.duration;
              react.progress = 0;
              react.responded = null;
              soundEngine.playTelegraphPing();
              setReactionState((prev) => ({
                ...prev,
                hitIndex: react.hitIndex,
                parryWindowStart: react.parryWindowStart,
                windowStart: react.dodgeWindowStart,
                progress: 0,
                feedback: null,
                feedbackTone: null,
              }));
            } else {
              react.active = false;
              reactionSessionRef.current = null;
              setReactionState(INITIAL_REACTION);

              const speedMult = getAnimSpeedScale(animSpeedRef.current);

              if (
                react.parriedCount === react.totalHits &&
                playerRef.current.hp > 0 &&
                attackerStillAlive &&
                !pendingPhase2Ref.current
              ) {
                setCombatPhase('resolving');
                setCombatBanner('COUNTERATTACK!');
                statsRef.current = {
                  ...statsRef.current,
                  counterattacks: statsRef.current.counterattacks + 1,
                };
                setRunStats(statsRef.current);

                const counterHook = runRelicTriggerBus(playerRef.current, {
                  type: 'on_counterattack',
                  targetUid: react.attackerUid,
                });
                const counterRelic = runRelicTriggerBus(counterHook.player, {
                  type: 'on_compute_damage',
                  isCounter: true,
                  damageType: 'slash',
                });
                const curP = counterRelic.player;
                const fwCounterMult = curP.flowingWaterActive
                  ? curP.waterStyle === 'current'
                    ? 2
                    : 1.45
                  : 1.0;
                const jianCounterMult =
                  curP.equippedGear?.weapon === 'heaven_splitting_jian' ? 1.1 : 1.0;
                const counterDmg =
                  curP.atk * 1.8 * counterRelic.damageMultiplier * fwCounterMult * jianCounterMult +
                  counterRelic.bonusFlatDamage;
                const counterPosture = 26 + counterRelic.bonusCounterPosture;

                playerRef.current = curP;
                setPlayer(curP);

                engineRef.current?.setCameraMode('combat_counter', react.attackerUid);
                engineRef.current?.triggerPlayerAction('counter', {
                  targetUid: react.attackerUid,
                  accentHex: '#cbb06a',
                  isCrit: true,
                });
                soundEngine.playCounterattack();

                scheduleCombatTimeout(() => {
                  const { nextPlayer: pAfter, nextEnemies } = applyDamageToEnemy(
                    playerRef.current,
                    react.attackerUid,
                    counterDmg,
                    counterPosture,
                    true,
                    '#cbb06a',
                    counterHook.applyStatusToTarget,
                    'COUNTERATTACK!',
                    'slash'
                  );
                  scheduleCombatTimeout(
                    () => advanceTurnOrder(pAfter, nextEnemies),
                    Math.round(920 * speedMult)
                  );
                }, Math.round(420 * speedMult));
              } else {
                setCombatPhase('resolving');
                scheduleCombatTimeout(
                  () => advanceTurnOrder(playerRef.current, enemiesRef.current),
                  Math.round(780 * speedMult)
                );
              }
            }

          }
        }
      }

      // Isolated Training Arena RAF Loop (never mutates run or meta state)
      if (screenRef.current === 'training') {
        const tQte = trainingQteRef.current;
        if (tQte && tQte.active) {
          tQte.progress += dt / beatSeconds(animSpeedRef.current);
          engineRef.current?.windArt(
            ALL_MARTIAL_ARTS[trainingArtIdRef.current],
            tQte.progress,
            tQte.hitsDone,
          );
          if (tQte.progress >= 1.0) {
            tQte.hitsDone += 1;
            if (tQte.hitsDone >= tQte.totalHits) {
              tQte.active = false;
              trainingQteRef.current = null;
              setTrainingQte(null);
              playTrainingArt(ALL_MARTIAL_ARTS[trainingArtIdRef.current]);
              setTrainingStats((prev) => ({
                ...prev,
                attempts: prev.attempts + 1,
                misses: prev.misses + 1,
                streak: 0,
                lastFeedback: `${tQte.artName} Complete (${tQte.perfectHits}/${tQte.totalHits} Perfect)`,
                lastOffsetMs: null,
                lastTone: tQte.perfectHits === tQte.totalHits ? 'perfect' : 'miss',
              }));
            } else {
              tQte.progress = 0;
              tQte.respondedThisBeat = false;
              setTrainingQte((prev) =>
                prev ? { ...prev, progress: 0, hitsDone: tQte.hitsDone, lastResult: 'miss' } : null
              );
            }
          } else {
            setTrainingQte((prev) => (prev ? { ...prev, progress: tQte.progress } : null));
          }
        }

        const tReact = trainingReactionRef.current;
        if (tReact && tReact.active) {
          const prevProg = tReact.progress;
          tReact.progress += dt / tReact.duration;
          engineRef.current?.trackStrike('training_dummy', tReact, prevProg);
          if (tReact.progress >= 1) {

            if (!tReact.success) engineRef.current?.triggerPlayerAction('hit');
            if (!tReact.responded) {
              soundEngine.playEnemyHit();
              setTrainingStats((prev) => ({
                ...prev,
                attempts: prev.attempts + 1,
                misses: prev.misses + 1,
                streak: 0,
                lastFeedback: `Missed Hit ${tReact.hitIndex}/${tReact.totalHits} — ${tReact.attackName}`,
                lastOffsetMs: null,
                lastTone: 'miss',
              }));
            }

            if (tReact.hitIndex < tReact.totalHits) {
              // Advance to the next hit in the enemy's real combo!
              tReact.hitIndex += 1;
              tReact.duration = tReact.intervals[tReact.hitIndex - 2];
              tReact.parryStart = 1 - tReact.parrySeconds / tReact.duration;
              tReact.dodgeStart = 1 - tReact.dodgeSeconds / tReact.duration;
              tReact.progress = 0;
              tReact.responded = false;
              tReact.success=false;
              soundEngine.playTelegraphPing();
              setTrainingReaction((prev) =>
                prev
                  ? {
                      ...prev,
                      hitIndex: tReact.hitIndex,
                      parryWindowStart:tReact.parryStart,
                      windowStart:tReact.dodgeStart,
                      progress: 0,
                      feedback: null,
                      feedbackTone: null,
                    }
                  : null
              );
            } else {
              const clearedAll = tReact.defendedHits === tReact.totalHits;
              tReact.active = false;
              trainingReactionRef.current = null;
              setTrainingReaction(null);
              const counter = clearedAll && tReact.parries === tReact.totalHits;
              // Let the counter finish before a new drill can reset the pose.
              scheduleCombatTimeout(
                () => setTrainingBusy(false),
                (counter ? 1240 : 580) * getAnimSpeedScale(animSpeedRef.current),
              );
              if (counter) {
                soundEngine.playCounterattack();
                engineRef.current?.triggerPlayerAction('counter', {
                  targetUid: 'training_dummy',
                  accentHex: '#cbb06a',
                  isCrit: true,
                });
                setTrainingStats((prev) => ({
                  ...prev,
                  combosCleared: prev.combosCleared + 1,
                  lastFeedback: tReact.totalHits===1 ? prev.lastFeedback : `All ${tReact.totalHits} parried · Counter!`,
                  lastTone: 'perfect',
                }));
              } else if (clearedAll) {
                setTrainingStats((prev) => ({
                  ...prev,
                  combosCleared: prev.combosCleared + 1,
                }));
              }
            }

          }
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [advanceTurnOrder, appendLog, applyDamageToEnemy, recordMetaDiscovery, resolveQteSession, playTrainingArt, scheduleCombatTimeout, spawnPopup, syncVisuals]);

  // Isolated Training Arena Actions
  const handleOpenTraining = useCallback(() => {
    clearCombatTimers();
    soundEngine.unlockAndStartAmbient();
    soundEngine.playUiClick();
    setTrainingStats(INITIAL_TRAINING_STATS);
    setTrainingQte(null);
    setTrainingReaction(null);
    setTrainingBusy(false);
    const id = trainingEnemyIdRef.current;
    engineRef.current?.setEncounterEnemies([{ uid: 'training_dummy', archetypeId: id }]);
    engineRef.current?.setSelectedTarget('training_dummy');
    setScreen('training');
  }, [clearCombatTimers]);

  const handleExitTraining = useCallback(() => {
    clearCombatTimers();
    soundEngine.playUiClick();
    setTrainingQte(null);
    setTrainingReaction(null);
    setTrainingBusy(false);
    engineRef.current?.clearEncounterEnemies();
    if (arenaPreview) {
      const url = new URL(location.href);
      url.searchParams.delete('arena');
      history.replaceState(null, '', url);
    }
    setScreen('title');
  }, [clearCombatTimers]);

  const handleTrainingEnemyChange = useCallback((id: EnemyArchetypeId) => {
    clearCombatTimers();
    trainingQteRef.current = null;
    trainingReactionRef.current = null;
    setTrainingQte(null);
    setTrainingReaction(null);
    setTrainingBusy(false);
    setTrainingStats(prev => ({ ...prev, opening: false, openingResult: undefined }));
    setTrainingEnemyId(id);
    setTrainingPatternIdx(0);
    engineRef.current?.setEncounterEnemies([{ uid: 'training_dummy', archetypeId: id }]);
    engineRef.current?.setSelectedTarget('training_dummy');
  }, [clearCombatTimers]);

  const handleTrainingTriggerQte = useCallback(() => {
    const tQte = trainingQteRef.current;
    if (!tQte || !tQte.active || tQte.respondedThisBeat) return;
    tQte.respondedThisBeat = true;

    const p = tQte.progress;
    const center = (INITIAL_QTE.sweetStart + INITIAL_QTE.sweetEnd) * 0.5;
    const offsetMs = Math.round((p - center) * beatSeconds(animSpeedRef.current) * 1000);
    const result = judgeBeat(p);
    const isPerfect = result === 'perfect';
    const isGood = result === 'good';
    if (isPerfect) tQte.perfectHits += 1;
    else if (isGood) tQte.goodHits += 1;

    const isFinished = tQte.hitsDone + 1 >= tQte.totalHits;
    if (isFinished)
      playTrainingArt(ALL_MARTIAL_ARTS[trainingArtIdRef.current], tQte.perfectHits === tQte.totalHits);
    if (isPerfect) soundEngine.playParrySuccess(true);
    else if (isGood) soundEngine.playUiClick();
    else soundEngine.playEnemyHit();

    tQte.hitsDone += 1;

    setTrainingStats((prev) => {
      const nextStreak = isPerfect || isGood ? prev.streak + 1 : 0;
      const doneSummary =
        isFinished && tQte.totalHits > 1 ? ` — ${tQte.perfectHits}/${tQte.totalHits} Perfect!` : '';
      return {
        ...prev,
        attempts: prev.attempts + 1,
        perfects: prev.perfects + (isPerfect ? 1 : 0),
        goods: prev.goods + (isGood ? 1 : 0),
        misses: prev.misses + (!isPerfect && !isGood ? 1 : 0),
        streak: nextStreak,
        bestStreak: Math.max(prev.bestStreak, nextStreak),
        combosCleared: prev.combosCleared + (isFinished && tQte.perfectHits === tQte.totalHits ? 1 : 0),
        lastFeedback:
          (isPerfect
            ? 'PERFECT ATTACK TIMING'
            : isGood
              ? 'Good Attack Timing'
              : offsetMs < 0
                ? 'Too Early'
                : 'Too Late') + doneSummary,
        lastOffsetMs: offsetMs,
        lastTone: isPerfect ? 'perfect' : isGood ? 'good' : 'miss',
        totalAbsOffsetMs: prev.totalAbsOffsetMs + Math.abs(offsetMs),
        offsetSamples: prev.offsetSamples + 1,
      };
    });

    if (isFinished) {
      tQte.active = false;
      trainingQteRef.current = null;
      setTrainingQte(null);
    } else {
      tQte.progress = 0;
      tQte.respondedThisBeat = false;
      setTrainingQte((prev) =>
        prev
          ? {
              ...prev,
              progress: 0,
              hitsDone: tQte.hitsDone,
              lastResult: isPerfect ? 'perfect' : isGood ? 'good' : 'miss',
            }
          : null,
      );
    }
  }, [playTrainingArt]);

  const handleTrainingReactionInput = useCallback((kind: 'parry' | 'dodge') => {
    const tReact = trainingReactionRef.current;
    if (!tReact || !tReact.active || tReact.responded) return;

    const p = tReact.progress;
    const isParryAttempt = kind === 'parry';
    if (isParryAttempt && tReact.isUnparryable) {
      soundEngine.playUiClick();
      return;
    }

    tReact.responded = true;

    const start = isParryAttempt ? tReact.parryStart : tReact.dodgeStart;
    const end = isParryAttempt ? tReact.parryEnd : tReact.dodgeEnd;
    const center = (start + end) * 0.5;
    const offsetMs = Math.round((p - center) * tReact.duration * 1000);
    const inWindow = p >= start && p <= end;
    const isPerfect = inWindow && Math.abs(offsetMs) <= 33;

    if (inWindow) {
      tReact.success = true;
      if (isParryAttempt) {
        tReact.parries++;
        if (tReact.interruptible) tReact.totalHits = tReact.hitIndex;
      }
      tReact.defendedHits += 1;
      engineRef.current?.triggerPlayerAction(isParryAttempt ? 'parry' : 'dodge', { isCrit: isPerfect });
      if (isParryAttempt) soundEngine.playParrySuccess(isPerfect);
      else soundEngine.playDodgeSuccess();
      setTrainingReaction((prev) =>
        prev
          ? {
              ...prev,
              totalHits: tReact.totalHits,
              feedback: isPerfect ? `PERFECT ${kind.toUpperCase()}!` : `${kind.toUpperCase()}!`,
              feedbackTone: isParryAttempt ? 'parry' : 'dodge',
            }
          : null,
      );
    } else {
      soundEngine.playEnemyHit();
      setTrainingReaction((prev) =>
        prev ? { ...prev, feedback: offsetMs < 0 ? 'TOO EARLY!' : 'TOO LATE!', feedbackTone: 'hit' } : null,
      );
    }

    setTrainingStats((prev) => {
      const nextStreak = inWindow ? prev.streak + 1 : 0;
      return {
        ...prev,
        attempts: prev.attempts + 1,
        opening: prev.opening || (inWindow && earnsOpening(isParryAttempt, !isParryAttempt, tReact.isUnparryable)),
        openingResult: undefined,
        perfects: prev.perfects + (isPerfect ? 1 : 0),
        goods: prev.goods + (inWindow && !isPerfect ? 1 : 0),
        misses: prev.misses + (!inWindow ? 1 : 0),
        streak: nextStreak,
        bestStreak: Math.max(prev.bestStreak, nextStreak),
        lastFeedback: isPerfect
          ? `PERFECT ${kind.toUpperCase()}! (${tReact.hitIndex}/${tReact.totalHits})`
          : inWindow
            ? `Good ${kind.toUpperCase()} (${tReact.hitIndex}/${tReact.totalHits})`
            : offsetMs < 0
              ? `Too Early (${kind.toUpperCase()})`
              : `Too Late (${kind.toUpperCase()})`,
        lastOffsetMs: offsetMs,
        lastTone: isPerfect ? 'perfect' : inWindow ? 'good' : 'miss',
        totalAbsOffsetMs: prev.totalAbsOffsetMs + Math.abs(offsetMs),
        offsetSamples: prev.offsetSamples + 1,
      };
    });
  }, []);

  const handleTrainingPracticeAttack = useCallback((id:MartialArtId) => {
    if (trainingQteRef.current?.active || trainingReactionRef.current?.active) return;
    trainingArtIdRef.current=id;
    soundEngine.unlockAndStartAmbient();
    soundEngine.playUiClick();
    const art = ALL_MARTIAL_ARTS[trainingArtIdRef.current] ?? ALL_MARTIAL_ARTS.basic_slash;
    setTrainingBusy(true);
    const totalBeats = art.qteCount;
    if (!totalBeats) {
      setTrainingStats((prev) => ({ ...prev, lastFeedback: null, lastOffsetMs: null, lastTone: null }));
      playTrainingArt(art);
      return;
    }
    trainingQteRef.current = {
      active: true,
      artName: art.name,
      progress: 0,
      hitsDone: 0,
      totalHits: totalBeats,
      perfectHits: 0,
      goodHits: 0,
      respondedThisBeat: false,
    };
    setTrainingQte({ ...INITIAL_QTE, active: true, label: art.name, totalHits: totalBeats, hitsDone: 0 });
  }, [playTrainingArt]);

  const handleTrainingPracticeDefense = useCallback((index?:number) => {
    if (trainingQteRef.current?.active || trainingReactionRef.current?.active) return;
    soundEngine.unlockAndStartAmbient();
    soundEngine.playTelegraphPing();
    const tpl = ENEMY_TEMPLATES[trainingEnemyIdRef.current];
    const patterns = practicePatterns(tpl);
    const pat = patterns[(index ?? trainingPatternIdxRef.current) % Math.max(1, patterns.length)] ?? tpl.patterns[0];
    const weapon = EQUIPMENT[trainingWeaponRef.current];
    const expand =
      (trainingParryBonusRef.current ? 0.06 : 0) +
      (weapon.parryWindowBonus ?? 0) +
      WEAPON_CLASSES[weapon.weaponClass ?? 'jian'].parryWindowBonus;
    const timing = defenseTiming(pat, animSpeedRef.current, expand);
    const parryStart = 1 - timing.parrySeconds / timing.duration;
    const dodgeStart = 1 - timing.dodgeSeconds / timing.duration;
    const parryEnd = 1,
      dodgeEnd = 1;
    setTrainingBusy(true);

    setTrainingReaction({
      ...INITIAL_REACTION,
      active: true,
      attackerUid: 'training_dummy',
      attackerName: tpl.name,
      attackName: pat.name,
      telegraph: pat.telegraphText,
      intent: pat.intent,
      isUnparryable: Boolean(pat.isUnparryable),
      isDelayed: Boolean(pat.isDelayed),
      hitIndex: 1,
      totalHits: pat.hits,
      windowStart: dodgeStart,
      windowEnd: dodgeEnd,
      parryWindowStart: parryStart,
      parryWindowEnd: parryEnd,
      feedback: null,
      feedbackTone: null,
    });

    trainingReactionRef.current = {
      active: true,

      interruptible: pat.interruptible,
      isDelayed: Boolean(pat.isDelayed),
      isUltimate: Boolean(pat.isUltimate),
      attackName: pat.name,
      isUnparryable: Boolean(pat.isUnparryable),
      hitIndex: 1,
      totalHits: pat.hits,
      defendedHits: 0,
      success: false,
      parries: 0,
      progress: 0,
      ...timing,
      parryStart,
      parryEnd,
      dodgeStart,
      dodgeEnd,
      responded: false,
      chromaColor: pat.chromaColor,
      isRanged: Boolean(pat.isRanged),
      animationClip: pat.animationClip,
    };
  }, []);

  // Keyboard Controls
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat || e.defaultPrevented) return;

      if (screen === 'training') {
        if (e.code === 'Escape') {
          handleExitTraining();
        } else if (trainingQteRef.current?.active && e.code === 'Space') {
          e.preventDefault();
          handleTrainingTriggerQte();
        } else if (trainingReactionRef.current?.active) {
          if (e.code === 'KeyE' || e.code === 'KeyF') {
            e.preventDefault();
            handleTrainingReactionInput('parry');
          } else if (e.code === 'Space') {
            e.preventDefault();
            handleTrainingReactionInput('dodge');
          }
        }
        return;
      }

      if (screen !== 'combat') return;

      if (e.code === 'Escape') {
        if (showMartialArtsModal) {
          setShowMartialArtsModal(false);
        } else if (phaseRef.current === 'player_select' && radialSubmenuOpenRef.current) {
          setSubmenuCloseKey((k) => k + 1);
        } else {
          setPaused((p) => !p);
        }
        return;
      }
      if (pausedRef.current) return;

      if (e.code === 'Tab' && phaseRef.current === 'player_select') {
        const alive = enemiesRef.current.filter((en) => en.alive);
        if (alive.length > 1) {
          e.preventDefault();
          const curIdx = alive.findIndex((en) => en.uid === selectedTargetRef.current);
          const next = alive[(curIdx + 1) % alive.length];
          setSelectedTargetUid(next.uid);
          engineRef.current?.setSelectedTarget(next.uid);
        }
        return;
      }

      if (e.code === 'KeyX' && phaseRef.current === 'player_select') {
        handleExecuteEnemy();
        return;
      }

      if (phaseRef.current === 'player_qte' && e.code === 'Space') {
        e.preventDefault();
        handleTriggerQte();
      } else if (phaseRef.current === 'boss_phase2' && (e.code === 'Space' || e.code === 'Enter')) {
        e.preventDefault();
        setCombatPhase('resolving');
        advanceTurnOrder(playerRef.current, enemiesRef.current);
      } else if (phaseRef.current === 'enemy_reaction') {
        if (e.code === 'KeyE' || e.code === 'KeyF') {
          e.preventDefault();
          handleReactionInput('parry');
        } else if (e.code === 'Space') {
          e.preventDefault();
          handleReactionInput('dodge');
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    advanceTurnOrder,
    handleExecuteEnemy,
    handleExitTraining,
    handleReactionInput,
    handleTrainingReactionInput,
    handleTrainingTriggerQte,
    handleTriggerQte,
    screen,
    showMartialArtsModal,
  ]);

  const handleSubmenuOpenChange = useCallback((isOpen: boolean) => {
    radialSubmenuOpenRef.current = isOpen;
  }, []);

  // Run & Map Handlers
  const handleStartNewRun = (customSeed?: number, ascensionLevel = 0) => {
    clearCombatTimers();
    soundEngine.unlockAndStartAmbient();
    soundEngine.playUiClick();
    const fresh = createNewRunSave(customSeed, ascensionLevel);
    runSeedRef.current = fresh.seed;
    runAscensionRef.current = fresh.ascensionLevel;
    setRunSeed(fresh.seed);
    setRunAscension(fresh.ascensionLevel);
    setUnlockedNewAscension(null);
    playerRef.current = fresh.player;
    mapRef.current = fresh.map;
    statsRef.current = fresh.stats;
    setPlayer(fresh.player);
    setMapState(fresh.map);
    setRunStats(fresh.stats);
    setActiveNode(null);
    saveActiveRun(fresh);
    setSavedRun(fresh);
    engineRef.current?.clearEncounterEnemies();
    setScreen('map');
  };

  const handleContinueRun = () => {
    if (!savedRun) return;
    clearCombatTimers();
    soundEngine.unlockAndStartAmbient();
    soundEngine.playUiClick();
    runSeedRef.current = savedRun.seed ?? 100001;
    runAscensionRef.current = savedRun.ascensionLevel ?? 0;
    setRunSeed(runSeedRef.current);
    setRunAscension(runAscensionRef.current);
    playerRef.current = savedRun.player;
    mapRef.current = savedRun.map;
    statsRef.current = savedRun.stats;
    setPlayer(savedRun.player);
    setMapState(savedRun.map);
    setRunStats(savedRun.stats);
    setActiveNode(null);
    engineRef.current?.clearEncounterEnemies();
    setScreen(savedRun.map.spoils ? 'rewards' : 'map');
  };

  const handleSaveAndExitToTitle = () => {
    clearCombatTimers();
    soundEngine.playUiClick();
    setPaused(false);
    persistProgress(playerRef.current, mapRef.current, statsRef.current);
    engineRef.current?.clearEncounterEnemies();
    setScreen('title');
  };

  const handleSelectMapNode = (node: RunMapNode) => {
    soundEngine.unlockAndStartAmbient();
    soundEngine.playUiClick();
    setActiveNode(node);
    activeNodeRef.current = node;

    if (node.type === 'combat' || node.type === 'elite' || node.type === 'boss') {
      beginCombatEncounter(node, playerRef.current);
    } else if (node.type === 'merchant') {
      setMerchantRerolls(0);
      setMerchantListings(
        generateMerchantInventory(playerRef.current, Math.random, runAscensionRef.current)
      );
      setScreen('merchant');
    } else if (node.type === 'meditation') {
      setScreen('meditation');
    } else if (node.type === 'event') {
      const picked = MYSTERY_EVENTS[Math.floor(Math.random() * MYSTERY_EVENTS.length)];
      setActiveEvent(picked);
      setEventResolution(null);
      setScreen('event');
    } else if (node.type === 'treasure') {
      let curP = { ...playerRef.current };
      const unownedRelic = RELIC_IDS.find((id) => !curP.relics.includes(id));
      let detail = '';
      if (unownedRelic) {
        curP.relics = [...curP.relics, unownedRelic];
        curP = recomputePlayerStats(curP);
        curP.gold += 35;
        recordMetaDiscovery({ relic: unownedRelic });
        detail = `Inside a weathered lacquer chest you uncover ${RELICS[unownedRelic].name} and +35 Gold.`;
      } else {
        const cons = CONSUMABLE_IDS[Math.floor(Math.random() * CONSUMABLE_IDS.length)];
        const before = getConsumableTotalCount(curP);
        curP = addConsumableCapped(curP, cons, 1);
        const after = getConsumableTotalCount(curP);
        curP.gold += 55;
        detail =
          after > before
            ? `You claim +55 Gold and ${CONSUMABLES[cons].name}.`
            : `Your pouch is full (${MAX_CONSUMABLE_SLOTS}/${MAX_CONSUMABLE_SLOTS}), so you claim +55 Gold.`;
      }
      playerRef.current = curP;
      setPlayer(curP);
      markNodeCompleted(node.id, curP, statsRef.current);
      setTreasureInfo({ title: 'Sect Cache Discovered', detail });
    }
  };

  const merchantRerollCost = merchantRerolls ? Infinity : 32;

  return (
    <div className="relative w-screen h-dvh overflow-hidden bg-[#06080b] text-[#ede7da] select-none">
      {/* Persistent 3D Three.js Canvas */}
      <div ref={canvasMountRef} className="absolute inset-0 w-full h-full" />

      {sceneError && <div className="absolute inset-0 z-[100] grid place-content-center bg-[#10161b] text-center">
        <p>The arena could not be drawn.</p>
        <a href="?canvas=1" className="mt-3 text-[#ffde99] underline">Open in Canvas mode</a>
        <button className="border p-3 mt-3" onClick={()=>window.location.reload()}>Retry</button>
      </div>}
      {settings.showDebug && screen !== 'title' && (
        <PerfDebugOverlay
          metrics={perfMetrics}
          quality={settings.graphicsQuality}
          fastMode={settings.animationSpeed > 1}
        />
      )}

      {screen === 'title' && (
        <TitleScreen
          savedRun={savedRun}
          settings={settings}
          meta={metaProgress}
          onStartNewRun={handleStartNewRun}
          onContinueRun={handleContinueRun}
          onOpenTraining={handleOpenTraining}
          onOpenCodex={() => setShowCodexModal(true)}
          onUpdateSettings={updateSettings}
        />
      )}

      {screen === 'training' && (
        <TrainingArena
          onInspect={inspect}
          selectedEnemyId={trainingEnemyId}
          selectedPatternIdx={trainingPatternIdx}
          selectedArtId={trainingArtId}
          selectedWeaponId={trainingWeaponId}
          sandboxParryBonus={trainingParryBonus}
          sandboxBiome={trainingBiome}
          stats={trainingStats}
          qte={trainingQte}
          reaction={trainingReaction}
          animationSpeed={settings.animationSpeed}
          busy={trainingBusy}
          onChangeEnemy={handleTrainingEnemyChange}
          onChangePatternIdx={(idx) => setTrainingPatternIdx(idx)}
          onChangeArtId={(id) => setTrainingArtId(id)}
          onChangeWeaponId={(id) => setTrainingWeaponId(id)}
          onToggleSandboxParryBonus={() => setTrainingParryBonus((v) => !v)}
          onChangeBiome={(biome) => setTrainingBiome(biome)}
          onPracticeAttack={handleTrainingPracticeAttack}
          onPracticeDefense={handleTrainingPracticeDefense}
          onTriggerQte={handleTrainingTriggerQte}
          onReactionInput={handleTrainingReactionInput}
          onSetAnimationSpeed={(speed) => updateSettings({ animationSpeed: speed })}
          onResetStats={() => setTrainingStats(INITIAL_TRAINING_STATS)}
          onExit={handleExitTraining}
        />
      )}

      {screen==='map' && mapState.story && <ChapterPage key={mapState.story} map={mapState} onTurn={advanceChapter}/>}
      {screen === 'map' && !mapState.story && (
        <InkMapScreen
          player={player}
          map={mapState}
          ascensionLevel={runAscension}
          settings={settings}
          onSelectNode={handleSelectMapNode}
          onOpenMartialArts={() => {
            setMartialArtsInitialTab('arts');
            setShowMartialArtsModal(true);
          }}
          onSaveAndExit={handleSaveAndExitToTitle}
          onUpdateSettings={updateSettings}
        />
      )}

      {screen === 'combat' && (
        <CombatHUD
          player={player}
          enemies={enemies}
          selectedTargetUid={selectedTargetUid}
          turnQueue={turnQueue}
          combatPhase={combatPhase}
          qteState={qteState}
          reactionState={reactionState}
          popups={popups}
          combatBanner={combatBanner}
          combatLog={combatLog}
          settings={settings}
          isFirstAttackInBattle={!firstAttackUsedInBattleRef.current}
          onSelectTarget={(uid) => {
            setSelectedTargetUid(uid);
            engineRef.current?.setSelectedTarget(uid);
          }}
          onSelectSkill={handleSelectSkill}
          onExecuteEnemy={handleExecuteEnemy}
          onGuardTurn={handleGuardTurn}
          onUseConsumable={handleUseConsumable}
          onTriggerQte={handleTriggerQte}
          onReactionInput={handleReactionInput}
          onContinuePhase2={() => {
            setCombatPhase('resolving');
            advanceTurnOrder(playerRef.current, enemiesRef.current);
          }}
          onOpenMartialArts={() => {
            setMartialArtsInitialTab('arts');
            setShowMartialArtsModal(true);
          }}
          onUpdateSettings={updateSettings}
          onTogglePause={() => setPaused((p) => !p)}
          onSubmenuOpenChange={handleSubmenuOpenChange}
          submenuCloseKey={submenuCloseKey}
          hotkeysDisabled={paused || showMartialArtsModal || showCodexModal}
        />
      )}

      {screen === 'rewards' && mapState.spoils && (
        <RewardModal
          chapter={mapState.chapter}
          goldEarned={mapState.spoils.gold}
          player={player}
          draft={mapState.spoils.draft}
          rewards={mapState.spoils.rewards}
          onDraft={(id, replace) => {
            soundEngine.playUiClick();
            if (id && mapState.spoils?.draft.includes(id)) {
              recordMetaDiscovery({ martialArt: id });
              claimSpoils(learnScroll(playerRef.current, id, replace));
            } else if (!id) {
              statsRef.current = { ...statsRef.current, goldEarned: statsRef.current.goldEarned + 10 };
              setRunStats(statsRef.current);
              claimSpoils({ ...playerRef.current, gold: playerRef.current.gold + 10 });
            }
          }}
          onPickReward={(rew, replace) => {
            soundEngine.playUiClick();
            if (rew.martialArtId) recordMetaDiscovery({ martialArt: rew.martialArtId });
            if (rew.relicId) recordMetaDiscovery({ relic: rew.relicId });
            if (rew.equipmentId) recordMetaDiscovery({ equipment: rew.equipmentId });
            claimSpoils(applyRewardChoice(playerRef.current, rew, replace));
          }}
          onSkip={() => claimSpoils(playerRef.current)}
        />
      )}

      {screen === 'merchant' && (
        <MerchantScreen
          player={player}
          gold={player.gold}
          listings={merchantListings}
          rerollCost={merchantRerollCost}
          ascensionLevel={runAscension}
          onBuy={(uid) => {
            const item = merchantListings.find((l) => l.uid === uid && !l.sold);
            if (!item || playerRef.current.gold < item.price) return;
            if (
              item.consumableId &&
              getConsumableTotalCount(playerRef.current) >= MAX_CONSUMABLE_SLOTS
            ) {
              return;
            }
            soundEngine.playUiClick();
            let nextP = { ...playerRef.current, gold: playerRef.current.gold - item.price };
            if (item.martialArtId && item.martialArtId !== 'basic_slash') {
              nextP = acquireMartialArt(nextP, item.martialArtId);
              recordMetaDiscovery({ martialArt: item.martialArtId });
            } else if (item.relicId && !nextP.relics.includes(item.relicId)) {
              nextP = recomputePlayerStats({ ...nextP, relics: [...nextP.relics, item.relicId] });
              recordMetaDiscovery({ relic: item.relicId });
            } else if (item.equipmentId) {
              nextP = acquireEquipment(nextP, item.equipmentId);
              recordMetaDiscovery({ equipment: item.equipmentId });
            } else if (item.passiveId && !nextP.passives.includes(item.passiveId)) {
              nextP = recomputePlayerStats({
                ...nextP,
                passives: [...nextP.passives, item.passiveId],
              });
            } else if (item.consumableId) {
              nextP = addConsumableCapped(nextP, item.consumableId, 1);
            }
            playerRef.current = nextP;
            setPlayer(nextP);
            setMerchantListings((prev) =>
              prev.map((l) => (l.uid === uid ? { ...l, sold: true } : l))
            );
          }}
          onSellEquipment={(eqId) => {
            const res = sellEquipment(playerRef.current, eqId);
            if (res.goldEarned <= 0) return;
            soundEngine.playUiClick();
            playerRef.current = res.nextPlayer;
            setPlayer(res.nextPlayer);
          }}
          onSellRelic={(relicId) => {
            const res = sellRelic(playerRef.current, relicId);
            if (res.goldEarned <= 0) return;
            soundEngine.playUiClick();
            playerRef.current = res.nextPlayer;
            setPlayer(res.nextPlayer);
          }}
          onSellConsumable={(cid) => {
            const res = sellConsumable(playerRef.current, cid);
            if (res.goldEarned <= 0) return;
            soundEngine.playUiClick();
            playerRef.current = res.nextPlayer;
            setPlayer(res.nextPlayer);
          }}
          onReroll={() => {
            if (playerRef.current.gold < merchantRerollCost) return;
            soundEngine.playUiClick();
            const nextP = { ...playerRef.current, gold: playerRef.current.gold - merchantRerollCost };
            playerRef.current = nextP;
            setPlayer(nextP);
            setMerchantRerolls((r) => r + 1);
            setMerchantListings(
              generateMerchantInventory(nextP, Math.random, runAscensionRef.current)
            );
          }}
          onDepart={() => {
            soundEngine.playUiClick();
            if (activeNode) markNodeCompleted(activeNode.id, playerRef.current, statsRef.current);
            setScreen('map');
          }}
        />
      )}

      {screen === 'meditation' && (
        <MeditationScreen
          player={player}
          onRest={() => {
            soundEngine.playHeal();
            const cur = playerRef.current;
            const heal = Math.round(cur.maxHp * 0.45);
            const nextP = { ...cur, hp: Math.min(cur.maxHp, cur.hp + heal) };
            playerRef.current = nextP;
            setPlayer(nextP);
            if (activeNode) markNodeCompleted(activeNode.id, nextP, statsRef.current);
            setScreen('map');
          }}
          onEvolveBasic={(evoId) => {
            soundEngine.playParrySuccess(true);
            const nextP = evolveBasicSlash(playerRef.current, evoId);
            playerRef.current = nextP;
            setPlayer(nextP);
            if (activeNode) markNodeCompleted(activeNode.id, nextP, statsRef.current);
            setScreen('map');
          }}
          onUpgradeSkill={(artId,form) => {
            soundEngine.playParrySuccess(true);
            const cur = playerRef.current;
            const nextP = cur.upgradedMartialArts.includes(artId)
              ? cur
              : { ...cur, waterStyle:form??cur.waterStyle,upgradedMartialArts: [...cur.upgradedMartialArts, artId] };
            playerRef.current = nextP;
            setPlayer(nextP);
            if (activeNode) markNodeCompleted(activeNode.id, nextP, statsRef.current);
            setScreen('map');
          }}
          onTemperVitality={() => {
            soundEngine.playHeal();
            const cur = playerRef.current;
            const nextAttrs = { ...cur.attributes, maxHp: cur.attributes.maxHp + 14 };
            const recomputed = recomputePlayerStats({ ...cur, attributes: nextAttrs });
            const nextP = { ...recomputed, hp: Math.min(recomputed.maxHp, cur.hp + 14) };
            playerRef.current = nextP;
            setPlayer(nextP);
            if (activeNode) markNodeCompleted(activeNode.id, nextP, statsRef.current);
            setScreen('map');
          }}
          onUnlockMeridianPoint={() => {
            soundEngine.playParrySuccess(true);
            const cur = playerRef.current;
            const nextP = { ...cur, meridianPoints: (cur.meridianPoints ?? 0) + 1 };
            playerRef.current = nextP;
            setPlayer(nextP);
            if (activeNode) markNodeCompleted(activeNode.id, nextP, statsRef.current);
            setScreen('map');
          }}
          onRemoveCurse={(relicId) => {
            soundEngine.playHeal();
            const cur = playerRef.current;
            const filtered = cur.relics.filter((r) => r !== relicId);
            const recomputed = recomputePlayerStats({ ...cur, relics: filtered });
            const nextP = { ...recomputed, hp: Math.min(recomputed.maxHp, recomputed.hp + 15) };
            playerRef.current = nextP;
            setPlayer(nextP);
            if (activeNode) markNodeCompleted(activeNode.id, nextP, statsRef.current);
            setScreen('map');
          }}
        />
      )}

      {screen === 'event' && activeEvent && (
        <MysteryEventScreen
          eventDef={activeEvent}
          resolution={eventResolution}
          onChoose={(choiceId) => {
            soundEngine.playUiClick();
            const { nextPlayer, resolution } = resolveMysteryEventChoice(
              activeEvent.id,
              choiceId,
              playerRef.current
            );
            if (resolution.gainedRelicId) recordMetaDiscovery({ relic: resolution.gainedRelicId });
            if (resolution.gainedEquipmentId) recordMetaDiscovery({ equipment: resolution.gainedEquipmentId });
            if (resolution.gainedMartialArtId) recordMetaDiscovery({ martialArt: resolution.gainedMartialArtId });
            nextPlayer.relics.forEach((r) => recordMetaDiscovery({ relic: r }));
            playerRef.current = nextPlayer;
            setPlayer(nextPlayer);
            setEventResolution(resolution);
          }}
          onContinue={() => {
            soundEngine.playUiClick();
            if(activeNode && eventResolution?.chooseScroll){
              const loot=chapterLoot(mapRef.current,activeNode,playerRef.current,0);
              markNodeCompleted(activeNode.id,playerRef.current,statsRef.current,loot);
              setScreen('rewards');
              return;
            }
            if (activeNode) markNodeCompleted(activeNode.id, playerRef.current, statsRef.current);
            setScreen('map');
          }}
        />
      )}

      {screen === 'summary' && (
        <RunSummaryScreen
          outcome={runOutcome}
          ending={runOutcome === 'victory' && mapState.chapter === 5 ? endingFor(mapState) : undefined}
          thread={mapState.thread}
          register={mapState.register}
          player={player}
          stats={runStats}
          seed={runSeed}
          ascensionLevel={runAscension}
          unlockedNewAscension={unlockedNewAscension}
          onNewRun={() => handleStartNewRun(undefined, runAscension)}
          onReturnTitle={() => {
            engineRef.current?.clearEncounterEnemies();
            setScreen('title');
          }}
        />
      )}

      {treasureInfo && (
        <div className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center p-4 bg-[#06080b]/88">
          <div className="relative w-full max-w-md border border-[#cbb06a] bg-[#0b0e13] p-6 ink-cut-modal">
            <CornerOrnaments tone="brass" size={12} />
            <p className="text-xs tracking-[0.18em] text-[#cbb06a]">Treasure Cache</p>
            <h3 className="font-display text-2xl font-bold text-[#f2ece1] mt-1">
              {treasureInfo.title}
            </h3>
            <HairlineDivider tone="brass" className="my-4" />
            <p className="text-sm text-[#cfc7b9] leading-relaxed">{treasureInfo.detail}</p>
            <button
              type="button"
              onClick={() => {
                soundEngine.playUiClick();
                setTreasureInfo(null);
              }}
              className="mt-5 w-full border border-[#cbb06a] bg-[#cbb06a] py-2 text-sm font-semibold text-[#090c10] hover:bg-[#e5ca87] cursor-pointer"
            >
              Continue Trail
            </button>
          </div>
        </div>
      )}

      {showMartialArtsModal && (
        <MartialArtsModal
          player={player}
          canEditLoadout={screen !== 'combat'}
          initialTab={martialArtsInitialTab}
          onToggleEquip={(artId, replace) => {
            soundEngine.playUiClick();
            const nextP = toggleEquipMartialArt(playerRef.current, artId, replace);
            playerRef.current = nextP;
            setPlayer(nextP);
            persistProgress(nextP, mapRef.current, statsRef.current);
          }}
          onUnlockMeridian={(nodeId) => {
            soundEngine.playParrySuccess(false);
            const nextP = unlockMeridian(playerRef.current, nodeId);
            playerRef.current = nextP;
            setPlayer(nextP);
            persistProgress(nextP, mapRef.current, statsRef.current);
          }}
          onEquipGear={(eqId) => {
            soundEngine.playUiClick();
            const nextP = equipGear(playerRef.current, eqId);
            playerRef.current = nextP;
            setPlayer(nextP);
            persistProgress(nextP, mapRef.current, statsRef.current);
          }}
          onClose={() => setShowMartialArtsModal(false)}
        />
      )}

      {showCodexModal && (
        <CodexHistoryModal
          meta={metaProgress}
          onClose={() => setShowCodexModal(false)}
        />
      )}

      {screen === 'map' && !mapState.story && player.pendingBreakthroughs > 0 && (
        <BreakthroughModal
          key={player.pendingBreakthroughs}
          player={player}
          onChoose={(choice) => {
            soundEngine.playParrySuccess(true);
            const nextP = applyBreakthroughChoice(playerRef.current, choice);
            playerRef.current = nextP;
            setPlayer(nextP);
            persistProgress(nextP, mapRef.current, statsRef.current);
          }}
        />
      )}

      {paused && screen === 'combat' && (
        <div className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center p-4 bg-[#06080b]/88">
          <div className="relative w-full max-w-sm border border-[#cbb06a]/60 bg-[#0b0e13] p-6">
            <CornerOrnaments tone="brass" size={12} />
            <h3 className="font-display text-2xl font-bold text-[#f2ece1]">Combat Paused</h3>
            <HairlineDivider tone="brass" className="my-4" />

            <div className="space-y-3 text-xs">
              <div>
                <div className="text-[#9e9689] mb-1.5">Graphics Quality</div>
                <div className="flex border border-[#cbb06a]/30">
                  {(['low', 'medium', 'high'] as const).map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => updateSettings({ graphicsQuality: q })}
                      className={`flex-1 py-1.5 capitalize cursor-pointer ${
                        settings.graphicsQuality === q
                          ? 'bg-[#cbb06a] text-[#0a0d12] font-semibold'
                          : 'text-[#b5aea2]'
                      }`}
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="text-[#9e9689] mb-1.5">Animation Speed</div>
                <div className="flex border border-[#cbb06a]/30">
                  {([1, 1.5, 2] as const).map((spd) => (
                    <button
                      key={spd}
                      type="button"
                      onClick={() => updateSettings({ animationSpeed: spd })}
                      className={`flex-1 py-1.5 cursor-pointer ${
                        settings.animationSpeed === spd
                          ? 'bg-[#cbb06a] text-[#0a0d12] font-semibold'
                          : 'text-[#b5aea2]'
                      }`}
                    >
                      {spd}x
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={() => setPaused(false)}
                className="w-full border border-[#cbb06a] bg-[#cbb06a] py-2.5 text-sm font-semibold text-[#0a0d12] hover:bg-[#e5ca87] cursor-pointer"
              >
                Resume Battle
              </button>

              <button
                type="button"
                onClick={handleSaveAndExitToTitle}
                className="w-full border border-[#cbb06a]/45 bg-[#12161d] py-2 text-xs font-semibold text-[#e6dfc8] hover:border-[#cbb06a] cursor-pointer"
              >
                Save &amp; Exit to Title
              </button>

              <button
                type="button"
                onClick={() => {
                  clearCombatTimers();
                  setPaused(false);
                  const hist = recordRunHistory(metaRef.current, {
                    seed: runSeedRef.current,
                    ascension: runAscensionRef.current,
                    outcome: 'defeat', ferry:mapRef.current.ferry,bell:mapRef.current.bell, register: mapRef.current.register, thread: mapRef.current.thread,
                    encountersCleared: statsRef.current.encountersCleared,
                    enemiesDefeated: statsRef.current.enemiesDefeated,
                    bestParryChain: statsRef.current.bestParryChain,
                    cultivationRank: playerRef.current.cultivationRank,
                    basicEvolution: playerRef.current.basicEvolution,
                    weaponId: playerRef.current.equippedGear?.weapon ?? null,
                    relicCount: playerRef.current.relics.length,
                    martialArtCount: playerRef.current.acquiredMartialArts.length,
                  });
                  metaRef.current = hist.nextMeta;
                  setMetaProgress(hist.nextMeta);
                  setUnlockedNewAscension(null);
                  clearRunSave();
                  setSavedRun(null);
                  setRunOutcome('defeat');
                  engineRef.current?.clearEncounterEnemies();
                  setScreen('summary');
                }}
                className="w-full border border-[#c94954]/60 bg-transparent py-2 text-xs font-semibold text-[#e07079] hover:bg-[#c94954]/15 cursor-pointer"
              >
                Abandon Expedition
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
