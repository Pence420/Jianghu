export type GameScreen =
  | 'title'
  | 'map'
  | 'combat'
  | 'rewards'
  | 'martial_arts'
  | 'merchant'
  | 'meditation'
  | 'event'
  | 'summary'
  | 'training';

export type AnimationSpeed = 1 | 1.5 | 2;
export type WeaponClass = 'jian' | 'dao' | 'qiang';
export type EquipmentSlot = 'weapon' | 'armor' | 'accessory';
export type EquipmentRarity = 'common' | 'rare' | 'legendary' | 'cursed';
export type MeridianBranch = 'arm' | 'leg' | 'heart' | 'dantian';

export type GraphicsQuality = 'low' | 'medium' | 'high';

export type AnimationClipName =
  | Exclude<MartialArtId, 'basic_slash'>
  | 'dao_cleave'
  | 'qiang_drive'
  | 'combat_idle'
  | 'forward_dash'
  | 'basic_sword_attack'
  | 'heavy_sword_attack'
  | 'martial_arts_casting'
  | 'dodge'
  | 'parry'
  | 'counterattack'
  | 'hit_reaction'
  | 'stagger'
  | 'death'
  | 'victory';

export type StatusEffectId = 'burn' | 'bleed' | 'poison' | 'freeze' | 'stun';

export type DamageType =
  | 'slash'
  | 'pierce'
  | 'qi'
  | 'fire'
  | 'frost'
  | 'thunder'
  | 'poison'
  | 'bleed';

export type BasicEvolutionId = 'none' | 'flame_blade' | 'frost_blade' | 'blood_blade';

export type EnemyIntentType =
  | 'attack'
  | 'heavy'
  | 'multi_hit'
  | 'delayed'
  | 'charge'
  | 'counter'
  | 'debuff'
  | 'ultimate';

export type CultivationRankId =
  | 'third_rate'
  | 'second_rate'
  | 'first_rate'
  | 'peak_master'
  | 'transcendent_master';

export type ResonanceId =
  | 'blood_ignition'
  | 'jade_fracture'
  | 'heavenly_counter'
  | 'corrupted_meridian';

export interface ResonanceDef {
  id: ResonanceId;
  name: string;
  chineseTitle: string;
  triggerKind: 'status_pair' | 'parry_intent';
  requiredStatuses?: [StatusEffectId, StatusEffectId];
  requiredDamageTypeWithStatus?: { status: StatusEffectId; damageType: DamageType };
  minSwordIntent?: number;
  bonusDamage: number;
  postureDamage: number;
  healHp?: number;
  apRestore?: number;
  qiRestore?: number;
  consumeStatuses?: StatusEffectId[];
  accentHex: string;
  description: string;
}

export interface BasicEvolutionDef {
  id: BasicEvolutionId;
  name: string;
  chineseTitle: string;
  damageType: DamageType;
  powerBonus: number;
  postureBonus: number;
  lifestealPct: number;
  inflictStatus?: {
    id: StatusEffectId;
    stacks: number;
    turns: number;
  };
  accentHex: string;
  description: string;
}

export interface CultivationRankDef {
  id: CultivationRankId;
  name: string;
  chineseTitle: string;
  xpRequired: number;
  accentHex: string;
  summary: string;
}

export interface BreakthroughChoice {
  id: 'bt_expand_dantian' | 'bt_sharpen_intent' | 'bt_still_mirror' | 'bt_crimson_temper';
  name: string;
  subtitle: string;
  description: string;
  accentHex: string;
  maxApBonus?: number;
  maxQiBonus?: number;
  atkBonus?: number;
  defBonus?: number;
  maxHpBonus?: number;
  spdBonus?: number;
  critBonus?: number;
  parryWindowBonus?: number;
  resonanceBonusPct?: number;
  startSwordIntent?: number;
}

export interface ActiveStatusEffect {
  id: StatusEffectId;
  stacks: number;
  turnsRemaining: number;
  sourceName?: string;
}

export interface StatusEffectMeta {
  id: StatusEffectId;
  name: string;
  wuxiaName: string;
  shortDesc: string;
  colorHex: string;
  borderHex: string;
}

export type MartialArtId =
  | 'basic_slash'
  | 'crescent_sword_qi'
  | 'thunder_palm'
  | 'crimson_lotus'
  | 'shadow_blade'
  | 'flowing_water'
  | 'azure_dragon_slash'
  | 'jade_frost_needle'
  | 'venom_mist_palm'
  | 'iron_mountain_shoulder'
  | 'blood_moon_flurry'
  | 'heavenly_gale_thrust'
  | 'reed_hook'
  | 'moon_pin'
  | 'cinder_fan'
  | 'hollow_gong'
  | 'solstice_thunder_arc';

export type MartialArtCategory = 'basic' | 'ranged' | 'posture' | 'elemental' | 'defensive' | 'ultimate';

export interface MartialArtDef {
  id: MartialArtId;
  name: string;
  chineseTitle: string;
  category: MartialArtCategory;
  damageType: DamageType;
  apCost: number;
  qiCost?: number;
  qiGain?: number;
  powerMultiplier: number;
  postureDamage: number;
  hits: number;
  qteCount: number;
  lifestealPct?: number;
  isRanged?: boolean;
  isDefensive?: boolean;
  grantShield?: number;
  defensiveBuffTurns?: number;
  inflictStatus?: {
    id: StatusEffectId;
    stacks: number;
    turns: number;
  };
  animationClip: AnimationClipName;
  approachTarget: boolean;
  accentHex: string;
  description: string;
  strategicRole: string;
}

export type RelicId =
  | 'jade_meridian'
  | 'broken_sword'
  | 'thunder_seal'
  | 'poison_scripture'
  | 'blood_jade'
  | 'flowing_water_pendant'
  | 'iron_buddha_beads'
  | 'demonic_scripture'
  | 'crimson_lotus_seed'
  | 'venom_fang'
  | 'cloud_step_sandals'
  | 'stone_bell_chime'
  | 'ember_talisman'
  | 'frost_hairpin'
  | 'shattered_gauntlet'
  | 'qi_gathering_ring'
  | 'blood_drinking_scabbard'
  | 'heaven_mirror'
  | 'shattered_vow_seal'
  | 'phantom_ink_gourd'
  | 'bone_eater_jade';

export type RelicHook =
  | 'on_attack'
  | 'on_hit'
  | 'on_parry'
  | 'on_dodge'
  | 'on_counterattack'
  | 'on_break'
  | 'on_kill'
  | 'on_turn_start'
  | 'on_turn_end'
  | 'on_compute_damage';

export interface RelicDef {
  id: RelicId;
  name: string;
  chineseTitle: string;
  rarity: 'common' | 'rare' | 'cursed';
  archetype: 'parry' | 'bleed' | 'poison' | 'elemental' | 'qi' | 'posture';
  triggerTag: string;
  hooks: RelicHook[];
  description: string;
  drawbackText?: string;
  accentHex: string;
}

export type MeridianNodeId =
  | 'arm_keen_wrist'
  | 'arm_iron_palm'
  | 'arm_severing_edge'
  | 'leg_wind_step'
  | 'leg_swallow_feint'
  | 'leg_flowing_pivot'
  | 'heart_still_pulse'
  | 'heart_iron_will'
  | 'heart_clear_mirror'
  | 'dantian_qi_cycle'
  | 'dantian_deep_well'
  | 'dantian_surge';

export interface MeridianNodeDef {
  id: MeridianNodeId;
  branch: MeridianBranch;
  tier: 1 | 2 | 3;
  name: string;
  chineseTitle: string;
  cost: number;
  requires?: MeridianNodeId;
  effectText: string;
  accentHex: string;
}

export type EquipmentId =
  | 'iron_jian'
  | 'frost_silk_jian'
  | 'heaven_splitting_jian'
  | 'bandit_dao'
  | 'crimson_cleaver_dao'
  | 'mountain_breaker_dao'
  | 'ashwood_qiang'
  | 'gale_piercer_qiang'
  | 'dragon_spine_qiang'
  | 'cloth_traveller_robe'
  | 'jade_weave_coat'
  | 'iron_scale_brigandine'
  | 'phantom_silk_vest'
  | 'copper_talisman_band'
  | 'wind_chime_pendant'
  | 'blood_moon_ring';

export interface EquipmentDef {
  id: EquipmentId;
  name: string;
  chineseTitle: string;
  slot: EquipmentSlot;
  weaponClass?: WeaponClass;
  rarity: EquipmentRarity;
  atkBonus?: number;
  defBonus?: number;
  maxHpBonus?: number;
  spdBonus?: number;
  critBonus?: number;
  postureBonusPct?: number;
  parryWindowBonus?: number;
  passiveName?: string;
  passiveText: string;
  sellValue: number;
  accentHex: string;
}

export interface AscensionModifierDef {
  level: number;
  name: string;
  summary: string;
  enemyHpMult: number;
  enemyAtkMult: number;
  enemyPostureMult: number;
  enemySpdBonus: number;
  shopPriceMult: number;
  parryWindowPenalty: number;
  bossPhase2Ratio: number;
  cursedChanceBonus: number;
  startingDewPenalty: number;
}

export type PassiveId =
  | 'iron_root_stance'
  | 'swift_meridian'
  | 'focused_edge'
  | 'deep_dantian'
  | 'posture_breaker'
  | 'calm_breath';

export interface PassiveDef {
  id: PassiveId;
  name: string;
  description: string;
  bonusMaxHp?: number;
  bonusAtk?: number;
  bonusDef?: number;
  bonusSpd?: number;
  bonusCrit?: number;
  bonusPostureMult?: number;
  startApBonus?: number;
  healPerTurn?: number;
}

export type ConsumableId =
  | 'healing_dew'
  | 'qi_elixir'
  | 'iron_talisman'
  | 'smoke_talisman'
  | 'thunder_bead'
  | 'venom_vial'
  | 'stagger_bell'
  | 'blood_lotus_elixir';

export interface WeaponClassDef {
  id: WeaponClass;
  name: string;
  chineseTitle: string;
  passiveName: string;
  passiveDesc: string;
  critBonusPct: number;
  parryWindowBonus: number;
  slashDamageMult: number;
  postureDamageMult: number;
  defenseIgnorePct: number;
  momentumPerHitBonus: number;
  accentHex: string;
}

export interface ConsumableDef {
  id: ConsumableId;
  name: string;
  description: string;
  healHp?: number;
  restoreAp?: number;
  restoreQi?: number;
  grantShield?: number;
  cleanseStatuses?: boolean;
  momentumGain?: number;
  isOffensive?: boolean;
  damageEnemy?: number;
  damageType?: DamageType;
  postureDamageEnemy?: number;
  inflictEnemyStatuses?: Array<{ id: StatusEffectId; stacks: number; turns: number }>;
  accentHex: string;
}

export type AttributeKey = 'maxHp' | 'atk' | 'def' | 'spd' | 'crit';

export interface PlayerAttributes {
  maxHp: number;
  atk: number;
  def: number;
  spd: number;
  crit: number;
}

export interface PlayerState {
  waterStyle?: 'pool' | 'current';
  name: string;
  title: string;
  hp: number;
  maxHp: number;
  ap: number;
  maxAp: number;
  qi: number;
  maxQi: number;
  swordIntent: number;
  maxSwordIntent: number;
  momentum: number; // 0..100 Martial Momentum
  parryChain: number;
  bestParryChain: number;
  shield: number;
  atk: number;
  def: number;
  spd: number;
  critChance: number;
  gold: number;
  basicEvolution: BasicEvolutionId;
  cultivationRank: CultivationRankId;
  cultivationXp: number;
  cultivationXpNext: number;
  pendingBreakthroughs: number;
  paths: BreakthroughChoice['id'][];
  lastArt: MartialArtId | null;
  artChain: readonly MartialArtId[];
  jadeReady: boolean;
  mirrorReady: boolean;
  meridianPoints: number;
  unlockedMeridians: MeridianNodeId[];
  parryWindowBonus: number;
  resonanceBonusPct: number;
  startSwordIntent: number;
  attributes: PlayerAttributes;
  acquiredMartialArts: MartialArtId[];
  equippedMartialArts: MartialArtId[]; // max 4; basic_slash is always available
  upgradedMartialArts: MartialArtId[];
  passives: PassiveId[];
  relics: RelicId[];
  ownedEquipment: EquipmentId[];
  equippedGear: {
    weapon: EquipmentId | null;
    armor: EquipmentId | null;
    accessory: EquipmentId | null;
  };
  consumables: Record<ConsumableId, number>;
  statuses: ActiveStatusEffect[];
  flowingWaterActive: boolean;
  empoweredNextAttack: boolean;
  ironWillShieldPending: boolean;
  thunderSealCharges: number;
  stoneBellCharges: number;
  guardCounterBonus: number;
}

export type EnemyArchetypeId =
  | 'bandit_swordsman'
  | 'spear_disciple'
  | 'poison_assassin'
  | 'demonic_cultivator'
  | 'iron_monk'
  | 'shadow_archer'
  | 'fallen_martial_master'
  | 'blood_blade_general'
  | 'jade_puppet_master'
  | 'nameless_sword_saint'
  | 'reef_sentinel'
  | 'lantern_wraith'
  | 'tide_sovereign'
  | 'reed_lancer'
  | 'bell_keeper'
  | 'abbot_shen'
  | 'hook_ferryman'
  | 'salt_cutthroat'
  | 'snow_weaver'
  | 'ash_exorcist'
  | 'red_headsman'
  | 'ink_oracle'
  | 'court_bailiff'
  | 'silk_witness'
  | 'tide_acolyte'
  | 'veil_sister'
  | 'oath_diver'
  | 'bone_pilgrim'
  | 'mirror_abbess'
  | 'cheonma'
  | 'tutor_wen'
  | 'magistrate_yan'
  | 'crimson_empress';

export interface EnemyAttackPattern {
  interruptible?: boolean;
  id: string;
  name: string;
  intent: EnemyIntentType;
  telegraphText: string;
  hits: number;
  damageMultiplier: number;
  damageType?: DamageType;
  windupDuration: number;
  hitInterval: number;
  parryWindowStart: number;
  parryWindowEnd: number;
  dodgeWindowStart: number;
  dodgeWindowEnd: number;
  isRanged?: boolean;
  isUnparryable?: boolean;
  isDelayed?: boolean;
  chargeTurn?: boolean;
  grantsCounterStance?: boolean;
  isUltimate?: boolean;
  animationClip?: AnimationClipName;
  chromaColor: string;
  inflictStatus?: {
    id: StatusEffectId;
    stacks: number;
    turns: number;
  };
}

export interface EnemyTemplate {
  id: EnemyArchetypeId;
  name: string;
  title: string;
  tier: 'normal' | 'elite' | 'boss';
  maxHp: number;
  maxPosture: number;
  atk: number;
  def: number;
  spd: number;
  goldReward: number;
  xpReward: number;
  accentColor: string;
  modelScale: number;
  weaknesses: DamageType[];
  resistances: DamageType[];
  enragedAtLowHp?: boolean;
  description: string;
  patterns: EnemyAttackPattern[];
  phase2Patterns?: EnemyAttackPattern[];
  phase3Patterns?: EnemyAttackPattern[];
}

export interface EnemyRuntime {
  opening?: boolean;
  cutThread?: boolean;
  silencedBell?: boolean;
  exposedSeal?: boolean;
  uid: string;
  archetypeId: EnemyArchetypeId;
  slotIndex: number; // 0, 1, 2
  name: string;
  title: string;
  tier: 'normal' | 'elite' | 'boss';
  hp: number;
  maxHp: number;
  posture: number;
  maxPosture: number;
  staggeredTurns: number;
  atk: number;
  def: number;
  spd: number;
  phase: 1 | 2 | 3;
  alive: boolean;
  statuses: ActiveStatusEffect[];
  accentColor: string;
  weaknesses: DamageType[];
  resistances: DamageType[];
  chargeTurns: number;
  counterStance: boolean;
  nextPatternId?: string;
  enragedAtLowHp?: boolean;
  turnsActed: number;
}

export type MapNodeType =
  | 'combat'
  | 'elite'
  | 'event'
  | 'merchant'
  | 'meditation'
  | 'treasure'
  | 'boss';

export interface RunMapNode {
  id: string;
  layer: number;
  lane: number; // 0..2 horizontal lane
  xPct: number; // 0..100 for ink map layout
  yPct: number;
  type: MapNodeType;
  label: string;
  nextIds: string[];
  visited: boolean;
  encounterEnemyIds?: EnemyArchetypeId[];
}

export type StoryPage =
  | 'arrival'
  | 'ferry'
  | 'orders'
  | 'manifest'
  | 'ward'
  | 'echo'
  | 'bell'
  | 'aftermath'
  | 'arraignment'
  | 'testimony'
  | 'sentence'
  | 'verdict'
  | 'descent'
  | 'lesson'
  | 'thread'
  | 'ebb'
  | 'summit'
  | 'memory'
  | 'fourteenth'
  | 'epilogue';
export interface RunMapState {
  chapter?: 1 | 2 | 3 | 4 | 5;
  thread?: 'cut' | 'carried';
  register?: 'public' | 'erased';
  story?: StoryPage;
  ferry?: 'freed' | 'seized';
  bell?: 'broken' | 'entrusted';
  dryOffers?: number;
  spoils?: { draft: Exclude<MartialArtId, 'basic_slash'>[]; rewards: RewardOption[]; gold: number };
  seed: number;
  nodes: RunMapNode[];
  currentNodeId: string | null;
  completedNodeIds: string[];
  totalLayers: number;
}

export type RewardCategory =
  | 'martial_art'
  | 'passive'
  | 'relic'
  | 'equipment'
  | 'attribute'
  | 'consumable';

export interface RewardOption {
  upgrade?: MartialArtId;
  waterStyle?: 'pool' | 'current';
  uid: string;
  category: RewardCategory;
  title: string;
  subtitle: string;
  description: string;
  accentHex: string;
  martialArtId?: MartialArtId;
  passiveId?: PassiveId;
  relicId?: RelicId;
  equipmentId?: EquipmentId;
  attributeKey?: AttributeKey;
  attributeAmount?: number;
  consumableId?: ConsumableId;
  consumableQty?: number;
}

export interface MerchantListing {
  uid: string;
  category: 'martial_art' | 'relic' | 'passive' | 'consumable' | 'equipment';
  title: string;
  subtitle: string;
  description: string;
  drawbackText?: string;
  price: number;
  sold: boolean;
  accentHex: string;
  martialArtId?: MartialArtId;
  relicId?: RelicId;
  passiveId?: PassiveId;
  consumableId?: ConsumableId;
  equipmentId?: EquipmentId;
}

export interface CombatLogEntry {
  id: number;
  turn: number;
  tone: 'player' | 'enemy' | 'parry' | 'dodge' | 'resonance' | 'status' | 'relic' | 'execute' | 'system';
  text: string;
}

export interface DamagePreviewInfo {
  label: string;
  minDamage: number;
  maxDamage: number;
  postureDamage: number;
  tag: 'weak' | 'resist' | 'neutral';
  canExecute?: boolean;
  note?: string;
}

export interface MysteryEventChoice {
  id: string;
  label: string;
  outcomeHint: string;
}

export interface MysteryEventDef {
  id: string;
  title: string;
  chineseTitle: string;
  narrative: string;
  choices: MysteryEventChoice[];
}

export interface MysteryEventResolution {
  chooseScroll?: boolean;
  title: string;
  logText: string;
  hpDelta?: number;
  maxHpDelta?: number;
  goldDelta?: number;
  meridianPointDelta?: number;
  gainedRelicId?: RelicId;
  gainedEquipmentId?: EquipmentId;
  gainedMartialArtId?: MartialArtId;
  gainedConsumableId?: ConsumableId;
  removedCurseId?: RelicId;
  upgradedRandomSkill?: boolean;
}

export interface CombatantTurn {
  uid: string;
  kind: 'player' | 'enemy';
  name: string;
  spd: number;
}

export interface ActiveQTEState {
  active: boolean;
  label: string;
  progress: number;
  sweetStart: number;
  sweetEnd: number;
  hitsDone: number;
  totalHits: number;
  lastResult: 'perfect' | 'good' | 'miss' | null;
}

export interface ReactionPromptState {
  active: boolean;
  attackerUid: string;
  attackerName: string;
  attackName: string;
  telegraph: string;
  intent: EnemyIntentType;
  isUnparryable?: boolean;
  isDelayed?: boolean;
  hitIndex: number;
  totalHits: number;
  progress: number;
  windowStart: number;
  windowEnd: number;
  parryWindowStart: number;
  parryWindowEnd: number;
  feedback: string | null;
  feedbackTone: 'parry' | 'dodge' | 'hit' | null;
}

export interface DamagePopup {
  id: number;
  text: string;
  subtext?: string;
  tone:
    | 'normal'
    | 'crit'
    | 'parry'
    | 'dodge'
    | 'heal'
    | 'enemy'
    | 'burn'
    | 'bleed'
    | 'poison'
    | 'freeze'
    | 'stun'
    | 'stagger'
    | 'relic'
    | 'resonance'
    | 'cultivation';
  x: number;
  y: number;
}

export interface RunStats {
  encountersCleared: number;
  enemiesDefeated: number;
  totalDamageDealt: number;
  perfectParries: number;
  perfectDodges: number;
  counterattacks: number;
  resonancesTriggered: number;
  breaksTriggered: number;
  bestParryChain: number;
  turnsTaken: number;
  goldEarned: number;
}

export interface RunHistoryEntry {
  ferry?: RunMapState['ferry'];
  bell?: RunMapState['bell'];
  ending?: import('./lastHeaven').EndingId;
  thread?: RunMapState['thread'];
  register?: RunMapState['register'];
  id: string;
  timestamp: string;
  seed: number;
  ascension: number;
  outcome: 'victory' | 'defeat';
  encountersCleared: number;
  enemiesDefeated: number;
  bestParryChain: number;
  cultivationRank: CultivationRankId;
  basicEvolution: BasicEvolutionId;
  weaponId: EquipmentId | null;
  relicCount: number;
  martialArtCount: number;
}

export interface CodexState {
  endings: import('./lastHeaven').EndingId[];
  martialArts: MartialArtId[];
  relics: RelicId[];
  equipment: EquipmentId[];
  enemies: EnemyArchetypeId[];
  resonances: ResonanceId[];
  statuses: StatusEffectId[];
}

export interface MetaProgressState {
  ascensionUnlocked: number; // 0..3
  victories: number;
  totalRuns: number;
  history: RunHistoryEntry[];
  codex: CodexState;
}

export interface RunSaveState {
  version: number;
  active: boolean;
  outcome: 'ongoing' | 'victory' | 'defeat';
  seed: number;
  ascensionLevel: number;
  player: PlayerState;
  map: RunMapState;
  stats: RunStats;
  currentNodeId: string | null;
}

export interface AppSettings {
  fastMode: boolean; // kept synced with animationSpeed > 1 for backwards compat
  animationSpeed: AnimationSpeed;
  graphicsQuality: GraphicsQuality;
  showDebug: boolean;
  muted: boolean;
}

export interface PerfMetrics {
  fps: number;
  triangles: number;
  drawCalls: number;
  activeClips: string;
}

export type CombatPhase =
  | 'player_select'
  | 'player_qte'
  | 'enemy_telegraph'
  | 'enemy_reaction'
  | 'boss_phase2'
  | 'resolving';
