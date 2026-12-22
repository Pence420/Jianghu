import { endings } from './lastHeaven';
import { afterWound, echoPattern, hasForm, protectedForm } from './drowned';
import { riverEnemies } from './riverSects';
import { pathBonus, clearPathCharges } from './paths';
import {
  BREAKTHROUGH_CHOICES,
  ALL_MARTIAL_ARTS,
  ASCENSION_MODIFIERS,
  BASIC_ATTACK,
  BASIC_EVOLUTIONS,
  CONSUMABLE_IDS,
  CONSUMABLES,
  CULTIVATION_RANKS,
  ENEMY_TEMPLATES,
  EQUIPMENT,
  EQUIPMENT_IDS,
  MAX_CONSUMABLE_SLOTS,
  MERIDIAN_NODES,
  OBTAINABLE_MARTIAL_ART_IDS,
  OBTAINABLE_MARTIAL_ARTS,
  PASSIVE_IDS,
  PASSIVES,
  RELIC_IDS,
  RELICS,
  RESONANCE_DEFINITIONS,
  STATUS_EFFECT_META,
  WEAPON_CLASSES,
  createInitialPlayerState,
} from './data';
import type {
  ActiveStatusEffect,
  AnimationSpeed,
  AppSettings,
  AscensionModifierDef,
  AttributeKey,
  BasicEvolutionId,
  BreakthroughChoice,
  CodexState,
  CombatantTurn,
  ConsumableId,
  CultivationRankDef,
  DamagePreviewInfo,
  DamageType,
  EnemyArchetypeId,
  EnemyAttackPattern,
  EnemyRuntime,
  EquipmentDef,
  EquipmentId,
  MapNodeType,
  MartialArtDef,
  MartialArtId,
  MeridianNodeId,
  MerchantListing,
  MetaProgressState,
  MysteryEventResolution,
  PlayerState,
  RelicId,
  ResonanceDef,
  ResonanceId,
  RewardOption,
  RunHistoryEntry,
  RunMapNode,
  RunMapState,
  RunSaveState,
  RunStats,
  StatusEffectId,
  WeaponClass,
  WeaponClassDef,
} from './types';

const RUN_STORAGE_KEY = 'jianghu_obscura_roguelite_run_v1';
const SETTINGS_STORAGE_KEY = 'jianghu_obscura_settings_v1';
const META_STORAGE_KEY = 'jianghu_obscura_meta_v1';

export function getAscensionDef(level = 0): AscensionModifierDef {
  const clamped = Math.max(0, Math.min(ASCENSION_MODIFIERS.length - 1, Math.floor(level)));
  return ASCENSION_MODIFIERS[clamped];
}

// ============================================================================
// DETERMINISTIC RNG HELPER (SEEDED OR CRYPTO-RANDOM)
// ============================================================================

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pickRandom<T>(arr: readonly T[], rng: () => number = Math.random): T {
  return arr[Math.floor(rng() * arr.length)];
}

function shuffleWithRng<T>(arr: readonly T[], rng: () => number = Math.random): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// ============================================================================
// PROCEDURAL BRANCHING ACT 1 MAP GENERATOR (9 LAYERS WITH A CHOICE OF FINAL BOSS)
// ============================================================================

const NODE_LABELS: Record<MapNodeType, string> = {
  combat: 'Skirmish',
  elite: 'Elite Duel',
  event: 'Mystery',
  merchant: 'Merchant',
  meditation: 'Meditation',
  treasure: 'Treasure',
  boss: 'Sword Saint',
};

export type ArenaBiomeId = 'bamboo_mist' | 'amber_shrine' | 'crimson_pavilion' | 'silver_moon' | 'tidefall' | 'hollow_bell' | 'vermilion' | 'drowned' | 'eclipse';

export interface ArenaBiomeMeta {
  id: ArenaBiomeId;
  name: string;
  chineseTitle: string;
  accentHex: string;
}

export function getArenaBiomeForLayer(
  layer: number,
  isBoss = false,
  opponent?: EnemyArchetypeId,
  totalLayers = 9,
  chapter?: RunMapState['chapter'],
): ArenaBiomeMeta {
  if (chapter === 5) return {id:'eclipse',name:'Heaven Has Teeth', chineseTitle:'天噬',accentHex:'#ff7764'};
  if (chapter === 4)
    return { id: 'drowned', name: 'The Drowned Register', chineseTitle: '沉名錄', accentHex: '#78eed8' };
  if (chapter === 3)
    return { id: 'vermilion', name: 'The Vermilion Court', chineseTitle: '朱砂庭', accentHex: '#ff9877' };
  if (chapter === 2)
    return { id: 'hollow_bell', name: 'The Hollow Bell', chineseTitle: '空鐘寺', accentHex: '#dfb494' };
  if (
    opponent === 'tide_sovereign' ||
    (!isBoss && totalLayers >= 9 && layer >= 6 && layer <= totalLayers - 2)
  ) {
    return { id: 'tidefall', name: 'Tidefall Harbor', chineseTitle: '落潮港', accentHex: '#7fe2e4' };
  }
  if (isBoss || layer >= totalLayers - 1) {
    return {
      id: 'silver_moon',
      name: 'Silver Moon Sanctum',
      chineseTitle: '銀月劍塚',
      accentHex: '#b9d4ea',
    };
  }
  if (layer >= 5) {
    return {
      id: 'crimson_pavilion',
      name: 'Crimson Pavilion',
      chineseTitle: '緋月殘閣',
      accentHex: '#c94954',
    };
  }
  if (layer >= 3) {
    return {
      id: 'amber_shrine',
      name: 'Amber Cliffside Shrine',
      chineseTitle: '暮崖古祠',
      accentHex: '#d99142',
    };
  }
  return {
    id: 'bamboo_mist',
    name: 'Bamboo Mist Courtyard',
    chineseTitle: '翠霧竹庭',
    accentHex: '#76ab9d',
  };
}

function buildEncounterEnemies(type: MapNodeType, layer: number, rng: () => number): EnemyArchetypeId[] {
  if (type === 'boss') {
    return rng() < 0.5 ? ['nameless_sword_saint'] : ['crimson_empress'];
  }
  if (type === 'elite') {
    const elites: EnemyArchetypeId[] = [
      'fallen_martial_master',
      'blood_blade_general',
      'jade_puppet_master',
    ];
    const lead = pickRandom(elites, rng);
    if (layer >= 5 && rng() < 0.55) {
      const adds: EnemyArchetypeId[] = ['poison_assassin', 'demonic_cultivator', 'shadow_archer'];
      return [lead, pickRandom(adds, rng)];
    }
    return [lead];
  }
  if (type !== 'combat') return [];

  if (layer === 0) {
    const openers: EnemyArchetypeId[] = ['bandit_swordsman', 'spear_disciple', 'shadow_archer'];
    return [pickRandom(openers, rng)];
  }
  if (layer === 1) {
    const starters: EnemyArchetypeId[] = [
      'bandit_swordsman',
      'spear_disciple',
      'poison_assassin',
      'iron_monk',
      'hook_ferryman',
      'salt_cutthroat',
      'shadow_archer',
    ];
    return [pickRandom(starters, rng)];
  }
  if (layer === 2) {
    const midPairs: EnemyArchetypeId[][] = [
      ['bandit_swordsman', 'spear_disciple'],
      ['poison_assassin', 'shadow_archer'],
      ['iron_monk', 'shadow_archer'],
      ['hook_ferryman', 'salt_cutthroat'],
      ['demonic_cultivator'],
    ];
    return pickRandom(midPairs, rng);
  }
  if (layer <= 4) {
    const midLate: EnemyArchetypeId[][] = [
      ['spear_disciple', 'poison_assassin'],
      ['iron_monk', 'shadow_archer'],
      ['hook_ferryman', 'shadow_archer'],
      ['salt_cutthroat', 'iron_monk'],
      ['demonic_cultivator', 'bandit_swordsman'],
      ['demonic_cultivator', 'iron_monk'],
      ['poison_assassin', 'shadow_archer'],
    ];
    return pickRandom(midLate, rng);
  }
  const latePairs: EnemyArchetypeId[][] = [
    ['hook_ferryman', 'poison_assassin'],
    ['salt_cutthroat', 'spear_disciple'],
    ['demonic_cultivator', 'poison_assassin'],
    ['iron_monk', 'demonic_cultivator'],
    ['shadow_archer', 'iron_monk'],
    ['spear_disciple', 'demonic_cultivator'],
    ['bandit_swordsman', 'shadow_archer'],
  ];
  return pickRandom(latePairs, rng);
}

export function generateAct1Map(seed = Math.floor(Math.random() * 1_000_000)): RunMapState {
  const rng = mulberry32(seed);
  const totalLayers = 10;
  const nodes: RunMapNode[] = [];
  const layerIds: string[][] = [];

  for (let layer = 0; layer < totalLayers; layer++) {
    const idsInLayer: string[] = [];

    if (layer === 0) {
      const lanes = [0, 2];
      lanes.forEach((lane, idx) => {
        const id = `n_0_${idx}`;
        idsInLayer.push(id);
        nodes.push({
          id,
          layer,
          lane,
          xPct: 10,
          yPct: lane === 0 ? 30 : 70,
          type: 'combat',
          label: NODE_LABELS.combat,
          nextIds: [],
          visited: false,
          encounterEnemyIds: buildEncounterEnemies('combat', layer, rng),
        });
      });
    } else if (layer >= totalLayers - 2) {
      const bossId = layer === 8 ? 'tide_sovereign' : buildEncounterEnemies('boss', layer, rng)[0];
      const id = `n_${layer}_0`;
      idsInLayer.push(id);
      nodes.push({
        id,
        layer,
        lane: 1,
        xPct: 10 + layer * 9,
        yPct: layer === 8 ? 42 : 58,
        type: 'boss',
        label:
          bossId === 'tide_sovereign' ? 'Sovereign' : bossId === 'crimson_empress' ? 'Empress' : 'Saint',
        nextIds: [],
        visited: false,
        encounterEnemyIds: [bossId],
      });
    } else {
      const laneCount = layer >= 6 ? 2 : rng() < 0.65 ? 3 : 2;
      const lanes = laneCount === 3 ? [0, 1, 2] : [0, 2];

      lanes.forEach((lane, idx) => {
        const id = `n_${layer}_${idx}`;
        idsInLayer.push(id);

        let type: MapNodeType = 'combat';
        if (layer === 1) {
          // Always give a choice between a Skirmish and a Mystery Event early on
          type = idx === 1 ? 'event' : rng() < 0.6 ? 'combat' : 'event';
        } else if (layer === 2) {
          // Guarantee Merchant / Treasure access in the opening biome
          type = idx === 0 ? 'combat' : idx === 1 ? 'treasure' : 'merchant';
        } else if (layer === 3) {
          // Enter Amber Cliffside Shrine: Elite branch, Event, or Skirmish
          type = idx === 1 ? 'elite' : idx === 2 ? 'event' : 'combat';
        } else if (layer === 4) {
          // Mid-run recovery & build shaping: Meditation + Event/Combat + Merchant
          if (laneCount === 3) {
            type = idx === 0 ? 'meditation' : idx === 1 ? 'event' : rng() < 0.5 ? 'merchant' : 'combat';
          } else {
            type = idx === 0 ? 'meditation' : 'combat';
          }
        } else if (layer === 5) {
          // Crimson Pavilion escalation: Elite + Combat + Event/Treasure
          type = idx === 0 ? 'elite' : idx === 1 ? 'combat' : rng() < 0.5 ? 'treasure' : 'event';
        } else if (layer === 7) {
          type = idx === 0 ? 'meditation' : 'merchant';
        }

        const xPct = 10 + (layer / (totalLayers - 1)) * 81 + (rng() - 0.5) * 2.2;
        const yPct =
          laneCount === 3 ? [22, 50, 78][lane] + (rng() - 0.5) * 6 : [30, 70][idx] + (rng() - 0.5) * 6;

        nodes.push({
          id,
          layer,
          lane,
          xPct,
          yPct,
          type,
          label: layer === 6 ? (idx ? 'Lanterns' : 'Reef') : NODE_LABELS[type],
          nextIds: [],
          visited: false,
          encounterEnemyIds:
            layer === 6
              ? idx
                ? ['lantern_wraith', 'shadow_archer']
                : ['reef_sentinel', 'lantern_wraith']
              : buildEncounterEnemies(type, layer, rng),
        });
      });
    }

    layerIds.push(idsInLayer);
  }

  const nodeById = new Map(nodes.map((n) => [n.id, n]));

  for (let l = 0; l < totalLayers - 1; l++) {
    const curLayer = layerIds[l].map((id) => nodeById.get(id)!);
    const nextLayer = layerIds[l + 1].map((id) => nodeById.get(id)!);
    const incomingCount = new Map<string, number>(nextLayer.map((n) => [n.id, 0]));

    curLayer.forEach((node) => {
      const sorted = [...nextLayer].sort(
        (a, b) => Math.abs(a.lane - node.lane) - Math.abs(b.lane - node.lane)
      );
      const primary = sorted[0];
      node.nextIds.push(primary.id);
      incomingCount.set(primary.id, (incomingCount.get(primary.id) ?? 0) + 1);

      if (sorted.length > 1 && Math.abs(sorted[1].lane - node.lane) <= 2 && (l === totalLayers - 2 || rng() < 0.58)) {
        node.nextIds.push(sorted[1].id);
        incomingCount.set(sorted[1].id, (incomingCount.get(sorted[1].id) ?? 0) + 1);
      }
    });

    nextLayer.forEach((target) => {
      if ((incomingCount.get(target.id) ?? 0) === 0) {
        const closestPrev = [...curLayer].sort(
          (a, b) => Math.abs(a.lane - target.lane) - Math.abs(b.lane - target.lane)
        )[0];
        if (!closestPrev.nextIds.includes(target.id)) {
          closestPrev.nextIds.push(target.id);
        }
      }
    });
  }

  return {
    seed, chapter: 1, story: 'arrival',
    nodes,
    currentNodeId: null,
    completedNodeIds: [],
    totalLayers,
  };
}

export function getReachableNodeIds(map: RunMapState): string[] {
  if (!map.currentNodeId) {
    return map.nodes.filter((n) => n.layer === 0).map((n) => n.id);
  }
  const current = map.nodes.find((n) => n.id === map.currentNodeId);
  return current ? current.nextIds : [];
}

// ============================================================================
// MERIDIAN, EQUIPMENT & STAT COMPUTATION
// ============================================================================

export function hasMeridian(player: PlayerState, id: MeridianNodeId): boolean {
  return (player.unlockedMeridians ?? []).includes(id);
}

export function canUnlockMeridian(player: PlayerState, id: MeridianNodeId): boolean {
  const node = MERIDIAN_NODES[id];
  if (!node) return false;
  if (hasMeridian(player, id)) return false;
  if ((player.meridianPoints ?? 0) < node.cost) return false;
  if (node.requires && !hasMeridian(player, node.requires)) return false;
  return true;
}

export function unlockMeridian(player: PlayerState, id: MeridianNodeId): PlayerState {
  if (!canUnlockMeridian(player, id)) return player;
  const node = MERIDIAN_NODES[id];
  const next: PlayerState = {
    ...player,
    meridianPoints: Math.max(0, (player.meridianPoints ?? 0) - node.cost),
    unlockedMeridians: [...(player.unlockedMeridians ?? []), id],
  };
  if (id === 'dantian_deep_well') {
    next.maxQi = Math.min(12, next.maxQi + 2);
  }
  return recomputePlayerStats(next);
}

export function getEquippedWeapon(player: PlayerState): EquipmentDef | null {
  const id = player.equippedGear?.weapon;
  return id ? EQUIPMENT[id] ?? null : null;
}

export function acquireEquipment(player: PlayerState, eqId: EquipmentId): PlayerState {
  const eq = EQUIPMENT[eqId];
  if (!eq) return player;
  const owned = player.ownedEquipment ?? [];
  const nextOwned = owned.includes(eqId) ? owned : [...owned, eqId];
  const nextGear = { ...(player.equippedGear ?? { weapon: null, armor: null, accessory: null }) };
  // Auto-equip if slot is empty
  if (!nextGear[eq.slot]) {
    nextGear[eq.slot] = eqId;
  }
  return recomputePlayerStats({
    ...player,
    ownedEquipment: nextOwned,
    equippedGear: nextGear,
  });
}

export function equipGear(player: PlayerState, eqId: EquipmentId): PlayerState {
  const eq = EQUIPMENT[eqId];
  if (!eq) return player;
  const owned = player.ownedEquipment ?? [];
  if (!owned.includes(eqId)) return player;
  const prevGear = player.equippedGear ?? { weapon: null, armor: null, accessory: null };
  const next = recomputePlayerStats({
    ...player,
    equippedGear: {
      ...prevGear,
      [eq.slot]: eqId,
    },
  });
  return next;
}

export function unequipGearSlot(player: PlayerState, slot: 'weapon' | 'armor' | 'accessory'): PlayerState {
  const prevGear = player.equippedGear ?? { weapon: null, armor: null, accessory: null };
  return recomputePlayerStats({
    ...player,
    equippedGear: {
      ...prevGear,
      [slot]: null,
    },
  });
}

export function getConsumableTotalCount(player: PlayerState): number {
  return CONSUMABLE_IDS.reduce((sum, cid) => sum + (player.consumables?.[cid] ?? 0), 0);
}

export function addConsumableCapped(player: PlayerState, cid: ConsumableId, qty = 1): PlayerState {
  const currentTotal = getConsumableTotalCount(player);
  const space = Math.max(0, MAX_CONSUMABLE_SLOTS - currentTotal);
  const actual = Math.min(space, qty);
  if (actual <= 0) return player;
  return {
    ...player,
    consumables: {
      ...player.consumables,
      [cid]: (player.consumables[cid] ?? 0) + actual,
    },
  };
}

export function sellEquipment(player: PlayerState, eqId: EquipmentId): { nextPlayer: PlayerState; goldEarned: number } {
  const eq = EQUIPMENT[eqId];
  if (!eq) return { nextPlayer: player, goldEarned: 0 };
  const owned = player.ownedEquipment ?? [];
  if (!owned.includes(eqId)) return { nextPlayer: player, goldEarned: 0 };
  const isEquipped =
    player.equippedGear?.weapon === eqId ||
    player.equippedGear?.armor === eqId ||
    player.equippedGear?.accessory === eqId;
  // Don't allow selling the only owned weapon
  if (eq.slot === 'weapon' && owned.filter((id) => EQUIPMENT[id]?.slot === 'weapon').length <= 1) {
    return { nextPlayer: player, goldEarned: 0 };
  }
  const nextGear = { ...(player.equippedGear ?? { weapon: null, armor: null, accessory: null }) };
  if (isEquipped) {
    nextGear[eq.slot] = null;
  }
  const nextOwned = owned.filter((id) => id !== eqId);
  const goldEarned = eq.sellValue;
  const nextPlayer = recomputePlayerStats({
    ...player,
    ownedEquipment: nextOwned,
    equippedGear: nextGear,
    gold: player.gold + goldEarned,
  });
  return { nextPlayer, goldEarned };
}

export function getRelicSellValue(rid: RelicId): number {
  const { rarity } = RELICS[rid];
  return rarity === 'cursed' ? 24 : rarity === 'rare' ? 38 : 26;
}

export function sellRelic(player: PlayerState, rid: RelicId): { nextPlayer: PlayerState; goldEarned: number } {
  if (!RELICS[rid] || !player.relics.includes(rid)) return { nextPlayer: player, goldEarned: 0 };
  const goldEarned = getRelicSellValue(rid);
  const nextPlayer = recomputePlayerStats({
    ...player,
    relics: player.relics.filter((id) => id !== rid),
    gold: player.gold + goldEarned,
  });
  return { nextPlayer, goldEarned };
}

export function getEquippedWeaponClass(player: PlayerState): WeaponClass {
  const wId = player.equippedGear?.weapon;
  return (wId && EQUIPMENT[wId]?.weaponClass) || 'jian';
}

export function getWeaponClassDef(player: PlayerState): WeaponClassDef {
  return WEAPON_CLASSES[getEquippedWeaponClass(player)];
}

export function getConsumableSellValue(cid: ConsumableId): number {
  switch (cid) {
    case 'blood_lotus_elixir':
      return 20;
    case 'stagger_bell':
    case 'thunder_bead':
      return 18;
    case 'qi_elixir':
    case 'venom_vial':
      return 16;
    case 'iron_talisman':
    case 'smoke_talisman':
      return 14;
    default:
      return 12;
  }
}

export function sellConsumable(player: PlayerState, cid: ConsumableId): { nextPlayer: PlayerState; goldEarned: number } {
  const qty = player.consumables[cid] ?? 0;
  if (qty <= 0) return { nextPlayer: player, goldEarned: 0 };
  const goldEarned = getConsumableSellValue(cid);
  return {
    nextPlayer: {
      ...player,
      gold: player.gold + goldEarned,
      consumables: {
        ...player.consumables,
        [cid]: qty - 1,
      },
    },
    goldEarned,
  };
}

export function getEnemyDamageTakenMultiplier(player: PlayerState): number {
  return player.relics.includes('phantom_ink_gourd') ? 1.2 : 1.0;
}

export function getGuardShieldAmount(player: PlayerState): number {
  let shield = 10;
  if (hasMeridian(player, 'arm_iron_palm')) shield += 6;
  if (player.equippedGear?.armor === 'jade_weave_coat') shield += 4;
  if (player.relics.includes('phantom_ink_gourd')) {
    shield = Math.max(4, Math.floor(shield * 0.5));
  }
  return shield;
}

export function getPlayerParryWindowBonus(player: PlayerState, ascensionLevel = 0): number {
  let bonus = player.parryWindowBonus ?? 0;
  const gear = player.equippedGear;
  if (gear?.weapon) bonus += EQUIPMENT[gear.weapon]?.parryWindowBonus ?? 0;
  if (gear?.armor) bonus += EQUIPMENT[gear.armor]?.parryWindowBonus ?? 0;
  if (gear?.accessory) bonus += EQUIPMENT[gear.accessory]?.parryWindowBonus ?? 0;
  bonus += getWeaponClassDef(player).parryWindowBonus;
  if (hasMeridian(player, 'leg_flowing_pivot')) bonus += 0.06;
  const asc = getAscensionDef(ascensionLevel);
  bonus -= asc.parryWindowPenalty;
  return Math.max(-0.08, Math.min(0.2, bonus));
}

export function getPlayerResonanceBonusPct(player: PlayerState): number {
  let bonus = player.resonanceBonusPct ?? 0;
  if (player.equippedGear?.accessory === 'wind_chime_pendant') bonus += 0.15;
  return bonus;
}

export function getExecutionThreshold(player: PlayerState, enemy: EnemyRuntime): number {
  let threshold = enemy.tier === 'boss' ? 0.3 : 0.45;
  if (hasMeridian(player, 'arm_severing_edge')) threshold += 0.15;
  if (player.equippedGear?.weapon === 'mountain_breaker_dao') threshold += 0.05;
  return Math.min(0.7, threshold);
}

export function canExecuteEnemy(player: PlayerState, enemy: EnemyRuntime | null | undefined): boolean {
  if (!enemy || !enemy.alive || enemy.staggeredTurns <= 0) return false;
  if (protectedForm(enemy)) return false;
  return enemy.hp / enemy.maxHp <= getExecutionThreshold(player, enemy);
}

export function settleWound(player: PlayerState, enemy: EnemyRuntime, damage: number, drain = 0, execute = false) {
  const hp = execute && canExecuteEnemy(player, enemy) ? 0 : afterWound(enemy, damage);
  const dealt = enemy.hp - hp;
  const healed = Math.min(player.maxHp - player.hp, Math.round(dealt * drain));
  return { hp, dealt, healed };
}

export function stanceShield(player: PlayerState, skill: MartialArtDef): number {
  const upgrade =
    player.waterStyle === 'pool'
      ? 1.6
      : player.waterStyle === 'current'
        ? 1
        : player.upgradedMartialArts.includes(skill.id)
          ? 1.25
          : 1;
  return Math.round((skill.grantShield ?? 0) * upgrade);
}

// Keep build bonuses additive so stacking paths, Momentum, relics and perfect
// timing never multiplies every other investment. Matchups remain separate.
export function artPower(
  player: PlayerState,
  art: MartialArtDef,
  pathPower: number,
  relicMultiplier: number,
  timing: { perfect: number; good: number; critical: boolean },
) {
  const blade = art.damageType === 'slash' || art.id === 'basic_slash';
  const weapon = blade ? getWeaponClassDef(player).slashDamageMult : 1;
  const multiplier =
    relicMultiplier +
    pathPower / 100 +
    (player.upgradedMartialArts.includes(art.id) ? 0.25 : 0) +
    (player.momentum >= 100 ? 0.35 : 0) +
    timing.perfect * 0.45 + timing.good * 0.18 +
    (timing.critical ? 0.32 : 0) +
    (timing.perfect === 1 && hasMeridian(player, 'arm_keen_wrist') ? 0.18 : 0);
  return player.atk * art.powerMultiplier * art.hits * weapon * multiplier;
}

// Damage before the HP floor, shared by the hand preview and real strikes.
// Flat damage is added once per art, after armor and matchup modifiers.
export function strikeDamage(
  player: PlayerState, enemy: EnemyRuntime, power: number, affinity: number,
  hits = 1, firstAttack = false, flatBonus = 0,
) {
  const weapon = player.equippedGear?.weapon;
  const ignore = Math.max(getWeaponClassDef(player).defenseIgnorePct, weapon === 'dragon_spine_qiang' ? 0.4 : 0);
  const armor = enemy.def * (1 - ignore) * 0.45 * hits;
  const staggered = enemy.staggeredTurns > 0;
  const status = getStatusDamageTakenMultiplier(enemy.statuses, staggered);
  const cleaver = weapon === 'crimson_cleaver_dao' && staggered ? 1.2 : 1;
  const piercer = weapon === 'gale_piercer_qiang' && firstAttack ? 1.2 : 1;
  return Math.max(6, Math.round((power - armor) * status * affinity * cleaver * piercer) + flatBonus);
}

export function computeDamagePreview(
  player: PlayerState,
  skill: MartialArtDef,
  enemy: EnemyRuntime | null | undefined,
  options?: { isExecute?: boolean; isFirstAttack?: boolean }
): DamagePreviewInfo | null {
  if (!enemy || !enemy.alive) return null;
  if (options?.isExecute) {
    const canExec = canExecuteEnemy(player, enemy);
    const dmg = canExec ? enemy.hp : 0;
    return {
      label: 'EXECUTE',
      minDamage: dmg,
      maxDamage: dmg,
      postureDamage: enemy.maxPosture,
      tag: 'weak',
      canExecute: canExec,
      note: canExec ? 'Finishes staggered foe immediately' : 'Enemy must be staggered & low HP',
    };
  }
  const path = pathBonus(player, skill, enemy);
  if (skill.isDefensive) {
    return {
      label: skill.name,
      minDamage: 0,
      maxDamage: 0,
      postureDamage: 0,
      tag: 'neutral',
      note: [`+${stanceShield(player,skill)} Shield & Stance`,path.labels].filter(Boolean).join(' · '),
    };
  }
  const weak = computeWeaknessMultiplier(skill.damageType, enemy);
  const upgraded = player.upgradedMartialArts.includes(skill.id);
  const upgradeMult = upgraded ? 1.25 : 1.0;
  const { damageMultiplier } = runRelicTriggerBus(player, {
    type: 'on_compute_damage', isCounter: false, damageType: skill.damageType,
  });
  const estimate = (perfect: number, critical: boolean) => {
    const power = artPower(player, skill, path.power, damageMultiplier, { perfect, good: 0, critical });
    return strikeDamage(player, enemy, power, weak.mult, skill.hits, options?.isFirstAttack, player.guardCounterBonus);
  };
  const protectedPhase = protectedForm(enemy);
  const minDamage = estimate(0, false);
  const maxDamage = estimate(skill.qteCount ? 1 : 0, player.critChance > 0);
  const postureDamage = Math.round(
    (Math.round(skill.postureDamage * upgradeMult) + path.posture + (player.momentum >= 100 ? 20 : 0)) *
      getPlayerPostureMultiplier(player) * getStatusPostureTakenMultiplier(enemy.statuses)
  );
  const notes: string[] = [];
  if (protectedPhase) notes.push('Next phase protected');
  if (path.labels) notes.push(path.labels);
  if (weak.tag === 'weak') notes.push('Weakness +35%');
  if (weak.tag === 'resist') notes.push('Resisted -28%');
  if (enemy.staggeredTurns > 0) notes.push('Staggered +40%');
  if ((player.momentum ?? 0) >= 100) notes.push('Momentum Surge +35%');
  if (canExecuteEnemy(player, enemy)) notes.push('Executable!');

  return {
    label: skill.name,
    minDamage: enemy.hp - afterWound(enemy, minDamage),
    maxDamage: enemy.hp - afterWound(enemy, maxDamage),
    postureDamage,
    tag: weak.tag,
    canExecute: canExecuteEnemy(player, enemy),
    note: notes.join(' · ') || undefined,
  };
}

export function recomputePlayerStats(player: PlayerState): PlayerState {
  let maxHp = player.attributes.maxHp;
  let atk = player.attributes.atk;
  let def = player.attributes.def;
  let spd = player.attributes.spd;
  let crit = player.attributes.crit;

  player.passives.forEach((pid) => {
    const p = PASSIVES[pid];
    if (!p) return;
    maxHp += p.bonusMaxHp ?? 0;
    atk += p.bonusAtk ?? 0;
    def += p.bonusDef ?? 0;
    spd += p.bonusSpd ?? 0;
    crit += p.bonusCrit ?? 0;
  });

  // Equipment stat bonuses
  const gear = player.equippedGear;
  const gearIds: (EquipmentId | null | undefined)[] = [gear?.weapon, gear?.armor, gear?.accessory];
  gearIds.forEach((gid) => {
    if (!gid) return;
    const eq = EQUIPMENT[gid];
    if (!eq) return;
    maxHp += eq.maxHpBonus ?? 0;
    atk += eq.atkBonus ?? 0;
    def += eq.defBonus ?? 0;
    spd += eq.spdBonus ?? 0;
    crit += eq.critBonus ?? 0;
  });

  // Weapon class passive stat bonus (Jian +8% Crit)
  crit += getWeaponClassDef(player).critBonusPct;

  // Meridian passive stat nodes
  if (hasMeridian(player, 'leg_swallow_feint')) {
    spd += 4;
  }

  // Cursed relic penalties
  if (player.relics.includes('shattered_vow_seal')) {
    def = Math.max(0, def - 3);
  }

  const clampedMaxHp = Math.max(20, maxHp);

  return {
    ...player,
    maxHp: clampedMaxHp,
    hp: Math.min(player.hp, clampedMaxHp),
    atk: Math.max(1, atk),
    def: Math.max(0, def),
    spd: Math.max(6, spd),
    critChance: Math.min(90, Math.max(0, crit)),
  };
}

export function computeEffectiveBasicAttack(player: PlayerState): MartialArtDef {
  const evo = BASIC_EVOLUTIONS[player.basicEvolution] ?? BASIC_EVOLUTIONS.none;
  return {
    ...BASIC_ATTACK,
    name: evo.name,
    chineseTitle: evo.chineseTitle,
    damageType: evo.damageType,
    powerMultiplier: BASIC_ATTACK.powerMultiplier + evo.powerBonus,
    postureDamage: BASIC_ATTACK.postureDamage + evo.postureBonus,
    lifestealPct: evo.lifestealPct > 0 ? evo.lifestealPct : undefined,
    inflictStatus: evo.inflictStatus,
    accentHex: evo.accentHex,
    description: evo.description,
  };
}

export function evolveBasicSlash(player: PlayerState, evolution: BasicEvolutionId): PlayerState {
  return {
    ...player,
    basicEvolution: evolution,
  };
}

export function getCultivationRankDef(player: PlayerState): CultivationRankDef {
  return CULTIVATION_RANKS.find((r) => r.id === player.cultivationRank) ?? CULTIVATION_RANKS[0];
}

export function applyCultivationXp(player: PlayerState, xpGain: number): {
  nextPlayer: PlayerState;
  rankedUpTo: CultivationRankDef | null;
} {
  if (xpGain <= 0) return { nextPlayer: player, rankedUpTo: null };
  let nextXp = player.cultivationXp + xpGain;
  let currentIdx = CULTIVATION_RANKS.findIndex((r) => r.id === player.cultivationRank);
  if (currentIdx < 0) currentIdx = 0;

  let rankedUpTo: CultivationRankDef | null = null;
  let breakthroughs = player.pendingBreakthroughs ?? 0;
  let meridianPoints = player.meridianPoints ?? 0;

  while (
    currentIdx < CULTIVATION_RANKS.length - 1 &&
    nextXp >= CULTIVATION_RANKS[currentIdx + 1].xpRequired
  ) {
    currentIdx++;
    breakthroughs++;
    meridianPoints++;
    rankedUpTo = CULTIVATION_RANKS[currentIdx];
  }

  const nextThreshold =
    currentIdx < CULTIVATION_RANKS.length - 1
      ? CULTIVATION_RANKS[currentIdx + 1].xpRequired
      : CULTIVATION_RANKS[currentIdx].xpRequired;

  return {
    nextPlayer: {
      ...player,
      cultivationRank: CULTIVATION_RANKS[currentIdx].id,
      cultivationXp: nextXp,
      cultivationXpNext: nextThreshold,
      pendingBreakthroughs: breakthroughs,
      meridianPoints,
    },
    rankedUpTo,
  };
}

export function applyBreakthroughChoice(player: PlayerState, choice: BreakthroughChoice): PlayerState {
  if (!(player.pendingBreakthroughs > 0)) return player;
  const attrs = {
    ...player.attributes,
    maxHp: player.attributes.maxHp + (choice.maxHpBonus ?? 0),
    atk: player.attributes.atk + (choice.atkBonus ?? 0),
    def: player.attributes.def + (choice.defBonus ?? 0),
    spd: player.attributes.spd + (choice.spdBonus ?? 0),
    crit: player.attributes.crit + (choice.critBonus ?? 0),
  };

  let next = recomputePlayerStats({
    ...player,
    attributes: attrs,
    paths: [...player.paths, choice.id],
    maxAp: Math.min(8, player.maxAp + (choice.maxApBonus ?? 0)),
    maxQi: Math.min(10, player.maxQi + (choice.maxQiBonus ?? 0)),
    parryWindowBonus: Math.min(0.16, (player.parryWindowBonus ?? 0) + (choice.parryWindowBonus ?? 0)),
    resonanceBonusPct: (player.resonanceBonusPct ?? 0) + (choice.resonanceBonusPct ?? 0),
    startSwordIntent: (player.startSwordIntent ?? 0) + (choice.startSwordIntent ?? 0),
    pendingBreakthroughs: Math.max(0, (player.pendingBreakthroughs ?? 1) - 1),
  });

  if (choice.maxHpBonus) {
    next.hp = Math.min(next.maxHp, next.hp + choice.maxHpBonus);
  }
  if (choice.maxApBonus) {
    next.hp = Math.min(next.maxHp, next.hp + 18);
  }
  return next;
}

export function getPlayerPostureMultiplier(player: PlayerState): number {
  let mult = 1.0;
  player.passives.forEach((pid) => {
    mult += PASSIVES[pid]?.bonusPostureMult ?? 0;
  });
  const gear = player.equippedGear;
  if (gear?.weapon) mult += EQUIPMENT[gear.weapon]?.postureBonusPct ?? 0;
  if (gear?.armor) mult += EQUIPMENT[gear.armor]?.postureBonusPct ?? 0;
  if (gear?.accessory) mult += EQUIPMENT[gear.accessory]?.postureBonusPct ?? 0;
  if (player.relics.includes('bone_eater_jade')) {
    mult += 0.35;
  }
  mult *= getWeaponClassDef(player).postureDamageMult;
  return mult;
}

export function getPlayerStartApBonus(player: PlayerState): number {
  let bonus = 0;
  player.passives.forEach((pid) => {
    bonus += PASSIVES[pid]?.startApBonus ?? 0;
  });
  return bonus;
}

export function getPlayerTurnRegen(player: PlayerState): number {
  let heal = 0;
  player.passives.forEach((pid) => {
    heal += PASSIVES[pid]?.healPerTurn ?? 0;
  });
  return heal;
}

export function acquireMartialArt(player: PlayerState, artId: Exclude<MartialArtId, 'basic_slash'>): PlayerState {
  const acquired = player.acquiredMartialArts.includes(artId)
    ? player.acquiredMartialArts
    : [...player.acquiredMartialArts, artId];
  const equipped =
    player.equippedMartialArts.includes(artId) || player.equippedMartialArts.length >= 4
      ? player.equippedMartialArts
      : [...player.equippedMartialArts, artId];

  return {
    ...player,
    acquiredMartialArts: acquired,
    equippedMartialArts: equipped,
  };
}

export function toggleEquipMartialArt(player: PlayerState, artId: MartialArtId, replace?: MartialArtId): PlayerState {
  if (artId === 'basic_slash') return player;
  if (!player.acquiredMartialArts.includes(artId)) return player;
  if (replace) {
    const slots = player.equippedMartialArts;
    if (!slots.includes(replace) || slots.includes(artId)) return player;
    return { ...player, equippedMartialArts: slots.map(id => id === replace ? artId : id) };
  }
  if (player.equippedMartialArts.includes(artId)) {
    return {
      ...player,
      equippedMartialArts: player.equippedMartialArts.filter((id) => id !== artId),
    };
  }
  if (player.equippedMartialArts.length >= 4) return player;
  return {
    ...player,
    equippedMartialArts: [...player.equippedMartialArts, artId],
  };
}

// ============================================================================
// WEAKNESS / RESISTANCE & DATA-DRIVEN RESONANCE ENGINE
// ============================================================================

export function computeWeaknessMultiplier(
  damageType: DamageType,
  target: Pick<EnemyRuntime, 'weaknesses' | 'resistances'>
): { mult: number; tag: 'weak' | 'resist' | 'neutral' } {
  if (target.weaknesses.includes(damageType)) {
    return { mult: 1.35, tag: 'weak' };
  }
  if (target.resistances.includes(damageType)) {
    return { mult: 0.72, tag: 'resist' };
  }
  return { mult: 1.0, tag: 'neutral' };
}

export interface ResonanceTriggerResult {
  triggered: ResonanceDef[];
  totalBonusDamage: number;
  totalPostureDamage: number;
  healHp: number;
  apRestore: number;
  qiRestore: number;
  intentSpent: number;
  nextStatuses: ActiveStatusEffect[];
}

export function evaluateResonances(
  context: {
    kind: 'attack' | 'parry';
    damageType?: DamageType;
    targetStatuses: ActiveStatusEffect[];
    swordIntent: number;
    resonanceBonusPct?: number;
  }
): ResonanceTriggerResult {
  const triggered: ResonanceDef[] = [];
  let intentSpent = 0;
  let totalBonusDamage = 0;
  let totalPostureDamage = 0;
  let healHp = 0;
  let apRestore = 0;
  let qiRestore = 0;
  let nextStatuses = [...context.targetStatuses];
  const bonusMult = 1 + (context.resonanceBonusPct ?? 0);

  for (const def of RESONANCE_DEFINITIONS) {
    if (context.kind === 'parry') {
      if (
        def.triggerKind === 'parry_intent' &&
        context.swordIntent - intentSpent >= (def.minSwordIntent ?? 2)
      ) {
        intentSpent += def.minSwordIntent ?? 2;
        triggered.push(def);
        totalBonusDamage += Math.round(def.bonusDamage * bonusMult);
        totalPostureDamage += Math.round(def.postureDamage * bonusMult);
        healHp += def.healHp ?? 0;
        apRestore += def.apRestore ?? 0;
        qiRestore += def.qiRestore ?? 0;
      }
      continue;
    }

    if (def.triggerKind !== 'status_pair') continue;

    let match = false;
    if (def.requiredStatuses) {
      const [a, b] = def.requiredStatuses;
      match =
        nextStatuses.some((s) => s.id === a) && nextStatuses.some((s) => s.id === b);
    } else if (def.requiredDamageTypeWithStatus) {
      match =
        context.damageType === def.requiredDamageTypeWithStatus.damageType &&
        nextStatuses.some((s) => s.id === def.requiredDamageTypeWithStatus!.status);
    }

    if (match) {
      triggered.push(def);
      totalBonusDamage += Math.round(def.bonusDamage * bonusMult);
      totalPostureDamage += Math.round(def.postureDamage * bonusMult);
      healHp += def.healHp ?? 0;
      if (def.consumeStatuses?.length) {
        nextStatuses = nextStatuses.filter((s) => !def.consumeStatuses!.includes(s.id));
      }
    }
  }

  return {
    triggered,
    intentSpent,
    totalBonusDamage,
    totalPostureDamage,
    healHp,
    apRestore,
    qiRestore,
    nextStatuses,
  };
}

// ============================================================================
// RELIC TRIGGER BUS (18 RELICS, 9 HOOKS, LOOP-SAFE)
// ============================================================================

export type RelicTriggerEvent =
  | { type: 'on_attack'; isBasic: boolean; damageType: DamageType; targetUid: string }
  | { type: 'on_hit'; targetUid: string; targetStatuses: ActiveStatusEffect[]; isPostureSkill: boolean }
  | { type: 'on_parry'; isPerfect: boolean; attackerUid: string }
  | { type: 'on_dodge'; isPerfect: boolean }
  | { type: 'on_counterattack'; targetUid: string }
  | { type: 'on_break'; targetUid: string }
  | { type: 'on_kill'; enemyUid: string }
  | { type: 'on_turn_start' }
  | { type: 'on_turn_end'; parriedSinceLastTurn?: boolean }
  | { type: 'on_compute_damage'; isCounter: boolean; damageType?: DamageType };

export interface RelicTriggerResult {
  player: PlayerState;
  damageMultiplier: number;
  bonusCounterPosture: number;
  bonusPostureDamage: number;
  bonusFlatDamage: number;
  apDelta: number;
  qiDelta: number;
  hpDelta: number;
  shieldDelta: number;
  swordIntentDelta: number;
  applyStatusToTarget: { id: StatusEffectId; stacks: number; turns: number }[];
  lightningStrike?: { targetUid: string; damage: number; postureDamage: number };
  banners: string[];
}

const MAX_RELIC_TRIGGER_DEPTH = 4;

export function runRelicTriggerBus(
  player: PlayerState,
  event: RelicTriggerEvent,
  depth = 0,
  triggeredIds: Set<RelicId> = new Set()
): RelicTriggerResult {
  const result: RelicTriggerResult = {
    player,
    damageMultiplier: 1.0,
    bonusCounterPosture: 0,
    bonusPostureDamage: 0,
    bonusFlatDamage: 0,
    apDelta: 0,
    qiDelta: 0,
    hpDelta: 0,
    shieldDelta: 0,
    swordIntentDelta: 0,
    applyStatusToTarget: [],
    banners: [],
  };

  if (depth >= MAX_RELIC_TRIGGER_DEPTH) {
    return result;
  }

  let nextPlayer = { ...player };
  const has = (id: RelicId) => nextPlayer.relics.includes(id) && !triggeredIds.has(id);
  const fire = (id: RelicId) => triggeredIds.add(id);

  if (event.type === 'on_attack') {
    if (event.isBasic && has('poison_scripture')) {
      fire('poison_scripture');
      result.applyStatusToTarget.push({ id: 'poison', stacks: 1, turns: 3 });
      result.banners.push('Poison Scripture: +1 Poison');
    }
    if (has('shattered_vow_seal') && nextPlayer.hp > nextPlayer.maxHp * 0.45) {
      fire('shattered_vow_seal');
      result.hpDelta -= 5;
      result.banners.push('Shattered Vow: -5 HP backlash');
    }
  }

  if (event.type === 'on_hit') {
    if (has('venom_fang') && event.targetStatuses.some((s) => s.id === 'bleed')) {
      result.applyStatusToTarget.push({ id: 'poison', stacks: 1, turns: 3 });
      result.banners.push('Venom Fang: +1 Poison');
    }
    if (has('shattered_gauntlet') && event.isPostureSkill) {
      result.bonusPostureDamage += 10;
      result.banners.push('Shattered Gauntlet: +10 Posture');
    }
  }

  if (event.type === 'on_parry') {
    if (has('jade_meridian') && event.isPerfect) {
      result.apDelta += 1;
      result.qiDelta += 1;
      result.banners.push('Jade Meridian: +1 AP / +1 Qi');
    }
    if (has('iron_buddha_beads')) {
      result.shieldDelta += 12;
      result.banners.push('Iron Buddha Beads: +12 Shield');
    }
    if (has('thunder_seal')) {
      const nextCharges = nextPlayer.thunderSealCharges + 1;
      if (nextCharges >= 3) {
        nextPlayer.thunderSealCharges = 0;
        result.lightningStrike = {
          targetUid: event.attackerUid,
          damage: 34,
          postureDamage: 22,
        };
        result.banners.push('Thunder Seal Unleashed!');
      } else {
        nextPlayer.thunderSealCharges = nextCharges;
      }
    }
  }

  if (event.type === 'on_dodge' && event.isPerfect) {
    if (has('flowing_water_pendant')) {
      nextPlayer.empoweredNextAttack = true;
      result.banners.push('Flowing Water Pendant: Next +45%');
    }
    if (has('cloud_step_sandals')) {
      result.apDelta += 1;
      result.qiDelta += 1;
      result.banners.push('Cloud-Step Sandals: +1 AP / +1 Qi');
    }
  }

  if (event.type === 'on_counterattack') {
    if (has('blood_drinking_scabbard')) {
      result.applyStatusToTarget.push({ id: 'bleed', stacks: 2, turns: 3 });
      result.hpDelta += 8;
      result.banners.push('Blood-Drinking Scabbard: +Bleed & +8 HP');
    }
  }

  if (event.type === 'on_break') {
    if (has('stone_bell_chime')) {
      result.apDelta += 1;
      result.shieldDelta += 16;
      result.banners.push('Stone Bell Chime: +1 AP / +16 Shield');
    }
    if (has('frost_hairpin')) {
      result.applyStatusToTarget.push({ id: 'freeze', stacks: 1, turns: 2 });
      result.bonusFlatDamage += 18;
      result.banners.push('Glacial Hairpin: Freeze & +18 Dmg');
    }
  }

  if (event.type === 'on_kill') {
    if (has('blood_jade')) {
      result.hpDelta += 14;
      result.banners.push('Blood Jade: +14 HP');
    }
  }

  if (event.type === 'on_turn_start') {
    if (has('crimson_lotus_seed')) {
      fire('crimson_lotus_seed');
      result.qiDelta += 1;
      result.shieldDelta += 6;
      result.banners.push('Crimson Lotus Seed: +1 Qi / +6 Shield');
    }
    if (has('heaven_mirror') && nextPlayer.hp >= nextPlayer.maxHp * 0.65) {
      fire('heaven_mirror');
      result.swordIntentDelta += 1;
      result.banners.push('Heaven Mirror: +1 Sword Intent');
    }
    if (has('phantom_ink_gourd')) {
      fire('phantom_ink_gourd');
      result.apDelta += 1;
      result.qiDelta += 1;
      result.banners.push('Phantom Ink Gourd: +1 AP / +1 Qi');
    }
    if (has('bone_eater_jade') && nextPlayer.hp > 1) {
      fire('bone_eater_jade');
      result.hpDelta -= 5;
      result.banners.push('Bone-Eater Jade: -5 HP');
    }
    if (has('demonic_scripture') && nextPlayer.hp > nextPlayer.maxHp * 0.6) {
      fire('demonic_scripture');
      result.hpDelta -= 4;
      result.banners.push('Demonic Scripture: -4 HP');
    }
  }

  if (event.type === 'on_turn_end') {
    if (has('qi_gathering_ring') && nextPlayer.qi >= 2) {
      fire('qi_gathering_ring');
      result.hpDelta += 5;
      result.shieldDelta += 6;
      result.banners.push('Qi-Gathering Ring: +5 HP / +6 Shield');
    }
    if (has('blood_drinking_scabbard') && event.parriedSinceLastTurn === false && nextPlayer.hp > 1) {
      fire('blood_drinking_scabbard');
      result.hpDelta -= 3;
      result.banners.push('Blood-Drinking Scabbard: -3 HP');
    }
  }

  if (event.type === 'on_compute_damage') {
    if (event.isCounter && has('broken_sword')) {
      fire('broken_sword');
      result.damageMultiplier += 0.55;
      result.bonusCounterPosture += 12;
    }
    if (has('demonic_scripture') && nextPlayer.hp <= nextPlayer.maxHp * 0.45) {
      fire('demonic_scripture');
      result.damageMultiplier += 0.4;
    }
    if (has('shattered_vow_seal')) {
      fire('shattered_vow_seal');
      result.damageMultiplier += 0.28;
    }
    if (nextPlayer.empoweredNextAttack) {
      result.damageMultiplier += 0.45;
      nextPlayer.empoweredNextAttack = false;
    }
    if (
      has('ember_talisman') &&
      (event.damageType === 'fire' || event.damageType === 'thunder')
    ) {
      fire('ember_talisman');
      result.damageMultiplier += 0.18;
    }
  }

  if (result.apDelta !== 0) {
    nextPlayer.ap = Math.min(nextPlayer.maxAp, Math.max(0, nextPlayer.ap + result.apDelta));
  }
  if (result.qiDelta !== 0) {
    nextPlayer.qi = Math.min(nextPlayer.maxQi, Math.max(0, nextPlayer.qi + result.qiDelta));
  }
  if (result.swordIntentDelta !== 0) {
    nextPlayer.swordIntent = Math.min(
      nextPlayer.maxSwordIntent,
      Math.max(0, nextPlayer.swordIntent + result.swordIntentDelta)
    );
  }
  if (result.hpDelta !== 0) {
    nextPlayer.hp = Math.min(nextPlayer.maxHp, Math.max(1, nextPlayer.hp + result.hpDelta));
  }
  if (result.shieldDelta !== 0) {
    nextPlayer.shield += result.shieldDelta;
  }

  result.player = nextPlayer;
  return result;
}

// ============================================================================
// STATUS EFFECTS, ENEMY INTENT & COMBAT MATH
// ============================================================================

export function applyStatusToList(
  list: ActiveStatusEffect[],
  id: StatusEffectId,
  stacks: number,
  turns: number,
  sourceName?: string
): ActiveStatusEffect[] {
  const existing = list.find((s) => s.id === id);
  if (existing) {
    return list.map((s) =>
      s.id === id
        ? {
            ...s,
            stacks: Math.min(5, s.stacks + stacks),
            turnsRemaining: Math.max(s.turnsRemaining, turns),
          }
        : s
    );
  }
  return [...list, { id, stacks: Math.min(5, stacks), turnsRemaining: turns, sourceName }];
}

export function getStatusDamageTakenMultiplier(statuses: ActiveStatusEffect[], staggered = false): number {
  let mult = 1.0;
  if (statuses.some((s) => s.id === 'bleed')) mult += 0.15;
  if (staggered || statuses.some((s) => s.id === 'stun')) mult += 0.4;
  return mult;
}

export function getStatusPostureTakenMultiplier(statuses: ActiveStatusEffect[]): number {
  return statuses.some((s) => s.id === 'freeze') ? 1.25 : 1.0;
}

export function processStatusesAtTurnStart(statuses: ActiveStatusEffect[]): {
  burnDamage: number;
  bleedDamage: number;
  poisonDamage: number;
  stunned: boolean;
  nextStatuses: ActiveStatusEffect[];
  events: { id: StatusEffectId; label: string }[];
} {
  let burnDamage = 0;
  let bleedDamage = 0;
  let poisonDamage = 0;
  let stunned = false;
  const events: { id: StatusEffectId; label: string }[] = [];
  const nextStatuses: ActiveStatusEffect[] = [];

  statuses.forEach((st) => {
    if (st.id === 'burn') {
      const dmg = 8 * st.stacks;
      burnDamage += dmg;
      events.push({ id: 'burn', label: `-${dmg} Burn` });
    } else if (st.id === 'bleed') {
      const dmg = 9 * st.stacks;
      bleedDamage += dmg;
      events.push({ id: 'bleed', label: `-${dmg} Bleed` });
    } else if (st.id === 'poison') {
      const dmg = 6 * st.stacks;
      poisonDamage += dmg;
      events.push({ id: 'poison', label: `-${dmg} Poison` });
    } else if (st.id === 'freeze') {
      events.push({ id: 'freeze', label: 'Chilled' });
    } else if (st.id === 'stun') {
      stunned = true;
      events.push({ id: 'stun', label: 'Staggered' });
    }

    const rem = st.turnsRemaining - 1;
    if (rem > 0) {
      nextStatuses.push({ ...st, turnsRemaining: rem });
    }
  });

  return { burnDamage, bleedDamage, poisonDamage, stunned, nextStatuses, events };
}

export function getEnemyPatternById(enemy: EnemyRuntime, patternId?: string): EnemyAttackPattern {
  const tpl = ENEMY_TEMPLATES[enemy.archetypeId];
  const pool =
    enemy.phase === 3 && tpl.phase3Patterns?.length ? tpl.phase3Patterns :
    enemy.phase === 2 && tpl.phase2Patterns?.length ? tpl.phase2Patterns : tpl.patterns;
  if (patternId) {
    const found =
      pool.find((p) => p.id === patternId) ??
      tpl.patterns.find((p) => p.id === patternId) ??
      tpl.phase2Patterns?.find((p) => p.id === patternId) ?? tpl.phase3Patterns?.find(p=>p.id===patternId);
    if (found?.id === 'yan_seal' && enemy.exposedSeal) {
      return {
        ...found,
        isUnparryable: false,
        interruptible: true,
        telegraphText: 'His seal is exposed. Parry the opening stroke to interrupt.',
      };
    }
    if (found?.id === 'shen_echo' && enemy.silencedBell) {
      return {
        ...found,
        hits: 1,
        intent: 'attack',
        telegraphText: 'The broken bell cannot answer. One cut.',
      };
    }
    if (found) return echoPattern(enemy, found);
  }
  return echoPattern(enemy, pool[0]);
}

export function pickNextEnemyPattern(
  enemy: EnemyRuntime,
  rng: () => number = Math.random
): EnemyAttackPattern {
  const tpl = ENEMY_TEMPLATES[enemy.archetypeId];
  const pool =
    enemy.phase === 3 && tpl.phase3Patterns?.length ? tpl.phase3Patterns :
    enemy.phase === 2 && tpl.phase2Patterns?.length ? tpl.phase2Patterns : tpl.patterns;

  // Demonic Cultivator unleashes charged eruption immediately after charge turn
  if (enemy.archetypeId === 'demonic_cultivator' && enemy.chargeTurns > 0) {
    const burst = tpl.patterns.find((p) => p.id === 'cultist_abyss_burst');
    if (burst) return burst;
  }

  // Jade Automaton Warden follows charge with heavy monolith crush
  if (enemy.archetypeId === 'jade_puppet_master' && enemy.chargeTurns > 0) {
    const crush = tpl.patterns.find((p) => p.id === 'puppet_hammer_crush');
    if (crush) return crush;
  }

  // Final Bosses Phase 2 unleash signature ultimate every 3rd turn
  if (
    enemy.tier === 'boss' &&
    enemy.phase >= 2
  ) {
    const ult = pool.find((p) => p.isUltimate);
    if (ult && enemy.turnsActed % 3 === 1 &&
        (!(enemy.archetypeId === 'magistrate_yan' || enemy.archetypeId === 'tutor_wen' || enemy.archetypeId === 'cheonma') || enemy.nextPatternId !== ult.id)) return ult;
  }

  // Counter-stance elites/bosses activate counter periodically if not already active
  if (
    (enemy.archetypeId === 'fallen_martial_master' ||
      enemy.archetypeId === 'blood_blade_general' ||
      enemy.tier === 'boss') &&
    !enemy.counterStance &&
    enemy.turnsActed > 0 &&
    enemy.turnsActed % 3 === 2
  ) {
    const counter = pool.find((p) => p.grantsCounterStance);
    if (counter) return counter;
  }

  if (enemy.archetypeId === 'red_headsman' && enemy.hp <= enemy.maxHp / 2 &&
      enemy.nextPatternId !== 'red_sentence') return pool.find(p => p.id === 'red_sentence')!;

  // Avoid picking burst unless charged
  const candidates = pool.filter(
    (p) => p.id !== 'cultist_abyss_burst' && (!p.grantsCounterStance || !enemy.counterStance)
  );
  if (['cheonma','bone_pilgrim','mirror_abbess'].includes(enemy.archetypeId) || hasForm(enemy.archetypeId) || Object.hasOwn(riverEnemies, enemy.archetypeId) ||
      ['reed_lancer', 'abbot_shen', 'bell_keeper', 'court_bailiff', 'silk_witness', 'magistrate_yan'].includes(enemy.archetypeId)) {
    const alternatives = candidates.filter((p) => p.id !== enemy.nextPatternId && !p.isUltimate);
    if (alternatives.length) return pickRandom(alternatives, rng);
  }
  const fresh = candidates.filter(p => p.id !== enemy.nextPatternId);
  if (fresh.length) return pickRandom(fresh, rng);
  const safePool = candidates.length > 0 ? candidates : pool;
  return pickRandom(safePool, rng);
}

export function buildEnemyRuntime(
  archetypeId: EnemyArchetypeId,
  slotIndex: number,
  uid: string,
  layer = 0,
  ascensionLevel = 0
): EnemyRuntime {
  const tpl = ENEMY_TEMPLATES[archetypeId];
  const asc = getAscensionDef(ascensionLevel);
  const scale = tpl.tier === 'boss' ? 1.0 : 1 + Math.max(0, layer - 1) * 0.06;
  const maxHp = Math.round(tpl.maxHp * scale * asc.enemyHpMult);
  const atk = Math.round(tpl.atk * (1 + Math.max(0, layer - 1) * 0.04) * asc.enemyAtkMult);
  // At the summit, a single counter should not break an entire elite guard.
  const postureScale = tpl.tier === 'boss' ? 1 : 1 + Math.min(0.24, Math.max(0, layer - 1) * 0.018);
  const maxPosture = Math.round(tpl.maxPosture * postureScale * asc.enemyPostureMult);

  const runtime: EnemyRuntime = {
    uid,
    archetypeId,
    slotIndex,
    name: tpl.name,
    title: tpl.title,
    tier: tpl.tier,
    hp: maxHp,
    maxHp,
    posture: 0,
    maxPosture,
    staggeredTurns: 0,
    atk,
    def: tpl.def,
    spd: tpl.spd + asc.enemySpdBonus,
    phase: 1,
    alive: true,
    statuses: [],
    accentColor: tpl.accentColor,
    weaknesses: [...tpl.weaknesses],
    resistances: [...tpl.resistances],
    chargeTurns: 0,
    counterStance: false,
    enragedAtLowHp: tpl.enragedAtLowHp,
    turnsActed: 0,
  };
  runtime.nextPatternId =
    archetypeId === 'reed_lancer' || archetypeId === 'bell_keeper'
      ? pickNextEnemyPattern(runtime).id
      : tpl.patterns[0]?.id;
  return runtime;
}

export function simulateTurnTimeline(
  player: PlayerState,
  enemies: EnemyRuntime[],
  previousGauges: Record<string, number> = {},
  count = 8
): { queue: CombatantTurn[]; afterFirstTurnGauges: Record<string, number> } {
  const actors: { uid: string; kind: 'player' | 'enemy'; name: string; spd: number }[] = [
    { uid: 'player', kind: 'player', name: player.name, spd: player.spd },
    ...enemies
      .filter((e) => e.alive)
      .map((e) => ({
        uid: e.uid,
        kind: 'enemy' as const,
        name: e.name,
        spd: e.spd + (e.phase >= 2 ? 3 : 0),
      })),
  ];

  const gauges: Record<string, number> = {};
  actors.forEach((a) => {
    gauges[a.uid] = previousGauges[a.uid] ?? 0;
  });

  const queue: CombatantTurn[] = [];
  let afterFirstTurnGauges: Record<string, number> = {};

  for (let step = 0; step < count; step++) {
    let safety = 0;
    let picked: (typeof actors)[number] | null = null;
    while (!picked && safety < 200) {
      safety++;
      let topGauge = -1;
      for (const a of actors) {
        gauges[a.uid] += a.spd;
        if (gauges[a.uid] >= 100 && gauges[a.uid] > topGauge) {
          topGauge = gauges[a.uid];
          picked = a;
        }
      }
    }
    if (!picked) picked = actors[0];
    gauges[picked.uid] -= 100;
    queue.push({ uid: picked.uid, kind: picked.kind, name: picked.name, spd: picked.spd });
    if (step === 0) {
      afterFirstTurnGauges = { ...gauges };
    }
  }

  return { queue, afterFirstTurnGauges };
}

// ============================================================================
// REWARDS, MERCHANT, MEDITATION & MYSTERY EVENTS
// ============================================================================

export type ScrollId = Exclude<MartialArtId, 'basic_slash'>;

export function drawScrolls(player: PlayerState, rng: () => number = Math.random, count = 3): ScrollId[] {
  const pool = OBTAINABLE_MARTIAL_ART_IDS.filter((id) => !player.acquiredMartialArts.includes(id));
  return shuffleWithRng(pool, rng).slice(0, count);
}

// An art taken out of the active four stays in the run's collection.
export function learnScroll(player: PlayerState, id: ScrollId, replace?: MartialArtId): PlayerState {
  if (player.acquiredMartialArts.includes(id)) return player;
  const learned = acquireMartialArt(player, id);
  if (!replace || player.equippedMartialArts.length < 4) return learned;
  return toggleEquipMartialArt(learned, id, replace);
}

export function generateCombatRewards(
  player: PlayerState,
  isElite = false,
  rng: () => number = Math.random,
  ascensionLevel = 0
): RewardOption[] {
  const options: RewardOption[] = [];
  const usedKeys = new Set<string>();
  const asc = getAscensionDef(ascensionLevel);

  const allUnownedRelics = RELIC_IDS.filter((id) => !player.relics.includes(id));
  const cursedUnowned = shuffleWithRng(
    allUnownedRelics.filter((id) => RELICS[id].rarity === 'cursed'),
    rng
  );
  const normalUnowned = shuffleWithRng(
    allUnownedRelics.filter((id) => RELICS[id].rarity !== 'cursed'),
    rng
  );
  const unownedRelics =
    cursedUnowned.length > 0 && rng() < 0.22 + asc.cursedChanceBonus
      ? [...cursedUnowned.slice(0, 1), ...normalUnowned, ...cursedUnowned.slice(1)]
      : [...normalUnowned, ...cursedUnowned];

  const unownedGear = shuffleWithRng(
    EQUIPMENT_IDS.filter((id) => !(player.ownedEquipment ?? []).includes(id)),
    rng
  );
  const unownedPassives = shuffleWithRng(
    PASSIVE_IDS.filter((id) => !player.passives.includes(id)),
    rng
  );
  const hasConsumableSpace = getConsumableTotalCount(player) < MAX_CONSUMABLE_SLOTS;

  if (isElite && unownedRelics.length > 0 && options.length < 3) {
    const relicId = unownedRelics[0];
    const relic = RELICS[relicId];
    usedKeys.add(`relic_${relicId}`);
    options.push({
      uid: `rew_relic_${relicId}`,
      category: 'relic',
      title: relic.name,
      subtitle: `${relic.rarity === 'cursed' ? 'Cursed Relic' : 'Relic'} · ${relic.triggerTag}`,
      description: relic.drawbackText
        ? `${relic.description} (Drawback: ${relic.drawbackText})`
        : relic.description,
      accentHex: relic.accentHex,
      relicId,
    });
  } else if (!isElite && unownedGear.length > 0 && rng() < 0.45 && options.length < 3) {
    const eqId = unownedGear[0];
    const eq = EQUIPMENT[eqId];
    usedKeys.add(`eq_${eqId}`);
    options.push({
      uid: `rew_eq_${eqId}`,
      category: 'equipment',
      title: eq.name,
      subtitle: `${eq.rarity.toUpperCase()} · ${eq.weaponClass ? `${eq.weaponClass.toUpperCase()} Weapon` : eq.slot.toUpperCase()}`,
      description: eq.passiveText,
      accentHex: eq.accentHex,
      equipmentId: eqId,
    });
  }

  const candidateCategories = shuffleWithRng(
    (hasConsumableSpace
      ? ['relic', 'equipment', 'passive', 'attribute', 'consumable']
      : ['relic', 'equipment', 'passive', 'attribute']) as RewardOption['category'][],
    rng
  );

  let guard = 0;
  while (options.length < 3 && guard < 28) {
    guard++;
    const cat = candidateCategories[guard % candidateCategories.length];

    if (cat === 'relic') {
      const pick = unownedRelics.find((id) => !usedKeys.has(`relic_${id}`));
      if (!pick) continue;
      usedKeys.add(`relic_${pick}`);
      const relic = RELICS[pick];
      options.push({
        uid: `rew_relic_${pick}`,
        category: 'relic',
        title: relic.name,
        subtitle: `${relic.rarity === 'cursed' ? 'Cursed Relic' : 'Relic'} · ${relic.triggerTag}`,
        description: relic.drawbackText
          ? `${relic.description} (Drawback: ${relic.drawbackText})`
          : relic.description,
        accentHex: relic.accentHex,
        relicId: pick,
      });
    } else if (cat === 'equipment') {
      const pick = unownedGear.find((id) => !usedKeys.has(`eq_${id}`));
      if (!pick) continue;
      usedKeys.add(`eq_${pick}`);
      const eq = EQUIPMENT[pick];
      options.push({
        uid: `rew_eq_${pick}`,
        category: 'equipment',
        title: eq.name,
        subtitle: `${eq.rarity.toUpperCase()} · ${eq.weaponClass ? `${eq.weaponClass.toUpperCase()} Weapon` : eq.slot.toUpperCase()}`,
        description: eq.passiveText,
        accentHex: eq.accentHex,
        equipmentId: pick,
      });
    } else if (cat === 'passive') {
      const pick = unownedPassives.find((id) => !usedKeys.has(`pas_${id}`));
      if (!pick) continue;
      usedKeys.add(`pas_${pick}`);
      const passive = PASSIVES[pick];
      options.push({
        uid: `rew_pas_${pick}`,
        category: 'passive',
        title: passive.name,
        subtitle: 'Passive Scripture',
        description: passive.description,
        accentHex: '#76ab9d',
        passiveId: pick,
      });
    } else if (cat === 'attribute') {
      const attrChoices: { key: AttributeKey; label: string; amount: number; desc: string }[] = [
        { key: 'atk', label: '+4 Martial Attack', amount: 4, desc: 'Permanently increases Attack by +4 for this run.' },
        { key: 'maxHp', label: '+18 Vitality (Max HP)', amount: 18, desc: 'Increases Max HP by +18 and heals 18 HP.' },
        { key: 'def', label: '+3 Iron Guard (Defense)', amount: 3, desc: 'Permanently increases Defense by +3.' },
        { key: 'crit', label: '+8% Keen Edge (Crit)', amount: 8, desc: 'Permanently increases Critical Chance by +8%.' },
      ];
      const pick = pickRandom(attrChoices, rng);
      if (usedKeys.has(`attr_${pick.key}`)) continue;
      usedKeys.add(`attr_${pick.key}`);
      options.push({
        uid: `rew_attr_${pick.key}`,
        category: 'attribute',
        title: pick.label,
        subtitle: 'Attribute Refinement',
        description: pick.desc,
        accentHex: '#cbb06a',
        attributeKey: pick.key,
        attributeAmount: pick.amount,
      });
    } else {
      if (!hasConsumableSpace) continue;
      const cid = pickRandom(CONSUMABLE_IDS, rng);
      if (usedKeys.has(`cons_${cid}`)) continue;
      usedKeys.add(`cons_${cid}`);
      const c = CONSUMABLES[cid];
      options.push({
        uid: `rew_cons_${cid}`,
        category: 'consumable',
        title: c.name,
        subtitle: `Consumable (${getConsumableTotalCount(player)}/${MAX_CONSUMABLE_SLOTS})`,
        description: c.description,
        accentHex: c.accentHex,
        consumableId: cid,
        consumableQty: 1,
      });
    }
  }

  return options.slice(0, 3);
}

// Mastery and water forms also use the martial_art category but never occupy a new slot.
export function rewardSwapId(player: PlayerState, reward: RewardOption): ScrollId | undefined {
  const id = reward.martialArtId;
  if (reward.category !== 'martial_art' || reward.upgrade || !id || id === 'basic_slash') return;
  if (player.equippedMartialArts.length >= 4 && !player.acquiredMartialArts.includes(id)) return id;
}

export function applyRewardChoice(player: PlayerState, reward: RewardOption, replace?: MartialArtId): PlayerState {
  let next = { ...player };
  if (reward.upgrade) {
    if (
      !player.acquiredMartialArts.includes(reward.upgrade) ||
      player.upgradedMartialArts.includes(reward.upgrade)
    )
      return player;
    return {
      ...player,
      waterStyle: reward.waterStyle ?? player.waterStyle,
      upgradedMartialArts: [...player.upgradedMartialArts, reward.upgrade],
    };
  }
  if (reward.category === 'martial_art' && reward.martialArtId && reward.martialArtId !== 'basic_slash') {
    next = learnScroll(player, reward.martialArtId, replace);
  } else if (reward.category === 'relic' && reward.relicId) {
    if (!next.relics.includes(reward.relicId)) {
      next = recomputePlayerStats({ ...next, relics: [...next.relics, reward.relicId] });
    }
  } else if (reward.category === 'equipment' && reward.equipmentId) {
    next = acquireEquipment(next, reward.equipmentId);
  } else if (reward.category === 'passive' && reward.passiveId) {
    if (!next.passives.includes(reward.passiveId)) {
      next = recomputePlayerStats({
        ...next,
        passives: [...next.passives, reward.passiveId],
      });
      const bonusHp = PASSIVES[reward.passiveId].bonusMaxHp ?? 0;
      if (bonusHp > 0) {
        next.hp = Math.min(next.maxHp, next.hp + bonusHp);
      }
    }
  } else if (reward.category === 'attribute' && reward.attributeKey && reward.attributeAmount) {
    const k = reward.attributeKey;
    const amt = reward.attributeAmount;
    const attrs = { ...next.attributes, [k]: next.attributes[k] + amt };
    next = recomputePlayerStats({ ...next, attributes: attrs });
    if (k === 'maxHp') {
      next.hp = Math.min(next.maxHp, next.hp + amt);
    }
  } else if (reward.category === 'consumable' && reward.consumableId) {
    next = addConsumableCapped(next, reward.consumableId, reward.consumableQty ?? 1);
  }
  return next;
}

export function generateMerchantInventory(
  player: PlayerState,
  rng: () => number = Math.random,
  ascensionLevel = 0
): MerchantListing[] {
  const listings: MerchantListing[] = [];
  const asc = getAscensionDef(ascensionLevel);
  const scalePrice = (p: number) => Math.max(10, Math.round(p * asc.shopPriceMult));

  const unownedArts = shuffleWithRng(
    OBTAINABLE_MARTIAL_ART_IDS.filter((id) => !player.acquiredMartialArts.includes(id)),
    rng
  );
  unownedArts.slice(0, 1).forEach((artId) => {
    const art = OBTAINABLE_MARTIAL_ARTS[artId];
    listings.push({
      uid: `shop_art_${artId}_${Math.floor(rng() * 9999)}`,
      category: 'martial_art',
      title: art.name,
      subtitle: `Martial Art · ${art.apCost} AP`,
      description: art.description,
      price: scalePrice(art.apCost >= 4 ? 100 : 68),
      sold: false,
      accentHex: art.accentHex,
      martialArtId: artId,
    });
  });

  const unownedRelics = shuffleWithRng(
    RELIC_IDS.filter((id) => !player.relics.includes(id)),
    rng
  );
  unownedRelics.slice(0, 1).forEach((rid) => {
    const r = RELICS[rid];
    listings.push({
      uid: `shop_relic_${r.id}_${Math.floor(rng() * 9999)}`,
      category: 'relic',
      title: r.name,
      subtitle: `${r.rarity === 'cursed' ? 'Cursed Relic' : 'Relic'} · ${r.triggerTag}`,
      description: r.description,
      drawbackText: r.drawbackText,
      price: scalePrice(r.rarity === 'cursed' ? 68 : r.rarity === 'rare' ? 86 : 62),
      sold: false,
      accentHex: r.accentHex,
      relicId: r.id,
    });
  });

  // Equipment listing (weapon / armor / accessory)
  const unownedGear = shuffleWithRng(
    EQUIPMENT_IDS.filter((id) => !(player.ownedEquipment ?? []).includes(id)),
    rng
  );
  unownedGear.slice(0, 1).forEach((eqId) => {
    const eq = EQUIPMENT[eqId];
    const slotTag = eq.weaponClass ? `${eq.weaponClass.toUpperCase()} Weapon` : eq.slot.toUpperCase();
    const basePrice = eq.rarity === 'legendary' ? 112 : eq.rarity === 'cursed' ? 76 : eq.rarity === 'rare' ? 74 : 46;
    listings.push({
      uid: `shop_eq_${eq.id}_${Math.floor(rng() * 9999)}`,
      category: 'equipment',
      title: eq.name,
      subtitle: `${eq.rarity.toUpperCase()} · ${slotTag}`,
      description: eq.passiveText,
      drawbackText: eq.rarity === 'cursed' ? 'Cursed gear penalty applies while equipped.' : undefined,
      price: scalePrice(basePrice),
      sold: false,
      accentHex: eq.accentHex,
      equipmentId: eq.id,
    });
  });

  const unownedPassive = PASSIVE_IDS.find((id) => !player.passives.includes(id));
  if (unownedPassive) {
    const p = PASSIVES[unownedPassive];
    listings.push({
      uid: `shop_pas_${p.id}_${Math.floor(rng() * 9999)}`,
      category: 'passive',
      title: p.name,
      subtitle: 'Passive Scripture',
      description: p.description,
      price: scalePrice(54),
      sold: false,
      accentHex: '#76ab9d',
      passiveId: p.id,
    });
  }

  const shuffledCons = [...CONSUMABLE_IDS].sort(() => rng() - 0.5);
  shuffledCons.slice(0, 3).forEach((cid) => {
    const c = CONSUMABLES[cid];
    const basePrice = c.isOffensive ? 32 : cid === 'healing_dew' ? 28 : 34;
    listings.push({
      uid: `shop_cons_${cid}_${Math.floor(rng() * 9999)}`,
      category: 'consumable',
      title: c.name,
      subtitle: `${c.isOffensive ? 'Tactical Item' : 'Consumable'} (${getConsumableTotalCount(player)}/${MAX_CONSUMABLE_SLOTS} carried)`,
      description: c.description,
      price: scalePrice(basePrice),
      sold: false,
      accentHex: c.accentHex,
      consumableId: cid,
    });
  });

  return listings;
}

export function resolveMysteryEventChoice(
  eventId: string,
  choiceId: string,
  player: PlayerState
): { nextPlayer: PlayerState; resolution: MysteryEventResolution } {
  let next = { ...player };

  const grantRandomConsumable = (): ConsumableId | undefined => {
    const before = getConsumableTotalCount(next);
    if (before >= MAX_CONSUMABLE_SLOTS) return undefined;
    const cons = pickRandom(CONSUMABLE_IDS);
    next = addConsumableCapped(next, cons, 1);
    return cons;
  };

  const cleanseOneCurse = (): RelicId | undefined => {
    const cursed = next.relics.find((rid) => RELICS[rid]?.rarity === 'cursed');
    if (!cursed) return undefined;
    next = recomputePlayerStats({ ...next, relics: next.relics.filter((r) => r !== cursed) });
    return cursed;
  };

  if (eventId === 'cracked_stele') {
    if (choiceId === 'study_stance') {
      next.hp = Math.max(1, next.hp - 15);
      const unowned = OBTAINABLE_MARTIAL_ART_IDS.filter((id) => !next.acquiredMartialArts.includes(id));
      if (unowned.length > 0) {
        return {
          nextPlayer: next,
          resolution: {
            title: 'Enlightenment Beneath Stone',
            logText: 'Tracing the marks costs 15 HP. Choose a technique from the exposed inscriptions.',
            hpDelta: -15,
            chooseScroll: true,
          },
        };
      }
      const toUpgrade = next.acquiredMartialArts.find((id) => !next.upgradedMartialArts.includes(id));
      if (toUpgrade) {
        next = { ...next, upgradedMartialArts: [...next.upgradedMartialArts, toUpgrade] };
        return {
          nextPlayer: next,
          resolution: {
            title: 'Sword Scripture Refined',
            logText: `Qi strain costs 15 HP, but ${ALL_MARTIAL_ARTS[toUpgrade].name} is refined (+25% potency)!`,
            hpDelta: -15,
            upgradedRandomSkill: true,
          },
        };
      }
    }
    const healed = Math.min(next.maxHp - next.hp, 22);
    next.hp = Math.min(next.maxHp, next.hp + 22);
    next.gold += 25;
    return {
      nextPlayer: next,
      resolution: {
        title: 'Respects Paid',
        logText: `You clear the moss and collect fallen offerings (+${healed} HP, +25 Gold).`,
        hpDelta: healed,
        goldDelta: 25,
      },
    };
  }

  if (eventId === 'wandering_apothecary') {
    if (choiceId === 'accept_tonic') {
      const unownedRelic = RELIC_IDS.find((id) => !next.relics.includes(id));
      if (next.gold >= 30 && unownedRelic) {
        next.gold -= 30;
        next = recomputePlayerStats({ ...next, relics: [...next.relics, unownedRelic] });
        return {
          nextPlayer: next,
          resolution: {
            title: 'Hermit Exchange',
            logText: `You trade 30 Gold for ${RELICS[unownedRelic].name}.`,
            goldDelta: -30,
            gainedRelicId: unownedRelic,
          },
        };
      }
    }
    const healed = Math.min(next.maxHp - next.hp, 30);
    next.hp = Math.min(next.maxHp, next.hp + 30);
    const before = getConsumableTotalCount(next);
    next = addConsumableCapped(next, 'healing_dew', 1);
    const gained = getConsumableTotalCount(next) > before ? 'healing_dew' : undefined;
    return {
      nextPlayer: next,
      resolution: {
        title: 'Warm Bitter Brew',
        logText: gained
          ? `Restored +${healed} HP and received 1 Jade Healing Dew.`
          : `Restored +${healed} HP (pouch full at ${MAX_CONSUMABLE_SLOTS}/${MAX_CONSUMABLE_SLOTS}).`,
        hpDelta: healed,
        gainedConsumableId: gained,
      },
    };
  }

  if (eventId === 'demonic_altar') {
    if (choiceId === 'accept_seal') {
      next.hp = Math.max(1, next.hp - 12);
      next.gold += 40;
      const cursedPool = RELIC_IDS.filter(
        (id) => RELICS[id].rarity === 'cursed' && !next.relics.includes(id)
      );
      if (cursedPool.length > 0) {
        const picked = pickRandom(cursedPool);
        next = recomputePlayerStats({ ...next, relics: [...next.relics, picked] });
        return {
          nextPlayer: next,
          resolution: {
            title: 'Scarlet Covenant',
            logText: `Blood-ink burns your palm (-12 HP), granting ${RELICS[picked].name} and +40 Gold.`,
            hpDelta: -12,
            goldDelta: 40,
            gainedRelicId: picked,
          },
        };
      }
      const unownedEq = EQUIPMENT_IDS.filter((id) => !next.ownedEquipment.includes(id));
      if (unownedEq.length > 0) {
        const eq = pickRandom(unownedEq);
        next = acquireEquipment(next, eq);
        return {
          nextPlayer: next,
          resolution: {
            title: 'Altar Offering',
            logText: `You claim ${EQUIPMENT[eq].name} and +40 Gold (-12 HP).`,
            hpDelta: -12,
            goldDelta: 40,
            gainedEquipmentId: eq,
          },
        };
      }
      return {
        nextPlayer: next,
        resolution: {
          title: 'Echoes of Ink',
          logText: 'The altar grants +40 Gold (-12 HP).',
          hpDelta: -12,
          goldDelta: 40,
        },
      };
    }
    const purged = cleanseOneCurse();
    next.meridianPoints = (next.meridianPoints ?? 0) + 1;
    return {
      nextPlayer: next,
      resolution: {
        title: 'Basin Shattered',
        logText: purged
          ? `Light floods the stone. +1 Meridian Point awakened and ${RELICS[purged].name} cleansed!`
          : 'Your resolve shatters the vessel, awakening +1 Meridian Point!',
        meridianPointDelta: 1,
        removedCurseId: purged,
      },
    };
  }

  if (eventId === 'abandoned_forge') {
    if (choiceId === 'claim_blade') {
      const paid = next.gold >= 20 ? 20 : 0;
      next.gold -= paid;
      const unownedEq = EQUIPMENT_IDS.filter((id) => !next.ownedEquipment.includes(id));
      if (unownedEq.length > 0) {
        const eq = pickRandom(unownedEq);
        next = acquireEquipment(next, eq);
        return {
          nextPlayer: next,
          resolution: {
            title: 'Anvil Reborn',
            logText: `You reforge ${EQUIPMENT[eq].name}${paid ? ' (-20 Gold)' : ' from scrap'}.`,
            goldDelta: -paid,
            gainedEquipmentId: eq,
          },
        };
      }
    }
    next.gold += 10;
    const allOwned: MartialArtId[] = ['basic_slash', ...next.acquiredMartialArts];
    const upgradable: MartialArtId[] = allOwned.filter(
      (id) => !next.upgradedMartialArts.includes(id)
    );
    if (upgradable.length > 0) {
      const picked = pickRandom(upgradable);
      next = { ...next, upgradedMartialArts: [...next.upgradedMartialArts, picked] };
      return {
        nextPlayer: next,
        resolution: {
          title: 'Tempered Edge',
          logText: `${ALL_MARTIAL_ARTS[picked].name} is honed (+25% potency) and you gather +10 Gold.`,
          goldDelta: 10,
          upgradedRandomSkill: true,
        },
      };
    }
    return {
      nextPlayer: next,
      resolution: {
        title: 'Forgemaster Coin',
        logText: 'All techniques are already refined; you salvage +35 Gold.',
        goldDelta: 35,
      },
    };
  }

  if (eventId === 'bamboo_duelist') {
    if (choiceId === 'cross_blades') {
      next.hp = Math.max(1, next.hp - 16);
      next.meridianPoints = (next.meridianPoints ?? 0) + 1;
      const unowned = OBTAINABLE_MARTIAL_ART_IDS.filter((id) => !next.acquiredMartialArts.includes(id));
      if (unowned.length > 0) {
        return {
          nextPlayer: next,
          resolution: {
            title: 'Ten Silent Strokes',
            logText: 'The duel costs 16 HP. Gain a Meridian Point and choose a scroll from the wanderer.',
            hpDelta: -16,
            meridianPointDelta: 1,
            chooseScroll: true,
          },
        };
      }
      return {
        nextPlayer: next,
        resolution: {
          title: 'Equal in the Mist',
          logText: 'The spar drains 16 HP, but awakens +1 Meridian Point.',
          hpDelta: -16,
          meridianPointDelta: 1,
        },
      };
    }
    const healed = Math.min(next.maxHp - next.hp, 25);
    next.hp = Math.min(next.maxHp, next.hp + 25);
    next.gold += 30;
    return {
      nextPlayer: next,
      resolution: {
        title: 'Tea Amid Bamboo',
        logText: `The wanderer steps aside (+${healed} HP, +30 Gold).`,
        hpDelta: healed,
        goldDelta: 30,
      },
    };
  }

  if (eventId === 'river_ferryman') {
    if (choiceId === 'pay_fare') {
      const unownedRelic = RELIC_IDS.find((id) => !next.relics.includes(id));
      if (next.gold >= 25 && unownedRelic) {
        next.gold -= 25;
        next = recomputePlayerStats({ ...next, relics: [...next.relics, unownedRelic] });
        const healed = Math.min(next.maxHp - next.hp, 18);
        next.hp = Math.min(next.maxHp, next.hp + 18);
        return {
          nextPlayer: next,
          resolution: {
            title: 'Silent Passage',
            logText: `Paid 25 Gold for swift crossing: gained ${RELICS[unownedRelic].name} and +${healed} HP.`,
            goldDelta: -25,
            hpDelta: healed,
            gainedRelicId: unownedRelic,
          },
        };
      }
    }
    next.gold += 35;
    const cons = grantRandomConsumable();
    return {
      nextPlayer: next,
      resolution: {
        title: 'Steady Oar',
        logText: cons
          ? `The boatman rewards your labor with +35 Gold and ${CONSUMABLES[cons].name}.`
          : `Earned +35 Gold (consumable pouch already full at ${MAX_CONSUMABLE_SLOTS}/${MAX_CONSUMABLE_SLOTS}).`,
        goldDelta: 35,
        gainedConsumableId: cons,
      },
    };
  }

  if (eventId === 'poison_orchid_grove') {
    if (choiceId === 'harvest_orchid') {
      const nextAttrs = { ...next.attributes, maxHp: next.attributes.maxHp + 8 };
      next = recomputePlayerStats({ ...next, attributes: nextAttrs });
      next.hp = Math.min(next.maxHp, next.hp + 8);
      const cons = grantRandomConsumable();
      return {
        nextPlayer: next,
        resolution: {
          title: 'Orchid Infusion',
          logText: cons
            ? `Your vitality blooms (+8 Max HP) and you bottle ${CONSUMABLES[cons].name}.`
            : `Your vitality blooms (+8 Max HP). Pouch already full (${MAX_CONSUMABLE_SLOTS}/${MAX_CONSUMABLE_SLOTS}).`,
          maxHpDelta: 8,
          hpDelta: 8,
          gainedConsumableId: cons,
        },
      };
    }
    next.hp = Math.max(1, next.hp - 10);
    next.meridianPoints = (next.meridianPoints ?? 0) + 1;
    next.gold += 20;
    return {
      nextPlayer: next,
      resolution: {
        title: 'Venom-Ink Distillation',
        logText: 'Stinging petals cost 10 HP, awakening +1 Meridian Point and yielding +20 Gold.',
        hpDelta: -10,
        meridianPointDelta: 1,
        goldDelta: 20,
      },
    };
  }

  if (eventId === 'broken_bell_tower') {
    if (choiceId === 'strike_bell') {
      next.hp = Math.max(1, next.hp - 14);
      const nextAttrs = { ...next.attributes, maxHp: next.attributes.maxHp + 18 };
      next = recomputePlayerStats({ ...next, attributes: nextAttrs });
      return {
        nextPlayer: next,
        resolution: {
          title: 'Bronze Resonance',
          logText: 'The toll rattles your ribs (-14 HP) and hardens your body (+18 Max HP).',
          hpDelta: -14,
          maxHpDelta: 18,
        },
      };
    }
    const healed = Math.min(next.maxHp - next.hp, 35);
    next.hp = Math.min(next.maxHp, next.hp + 35);
    const purged = cleanseOneCurse();
    if (purged) {
      return {
        nextPlayer: next,
        resolution: {
          title: 'Purifying Incense',
          logText: `Restored +${healed} HP and burned away ${RELICS[purged].name}!`,
          hpDelta: healed,
          removedCurseId: purged,
        },
      };
    }
    next.gold += 25;
    return {
      nextPlayer: next,
      resolution: {
        title: 'Calm Ash',
        logText: `Restored +${healed} HP and uncovered +25 Gold beneath the bell.`,
        hpDelta: healed,
        goldDelta: 25,
      },
    };
  }

  // Default / 'forgotten_shrine'
  if (choiceId === 'pry_chest') {
    next.hp = Math.max(1, next.hp - 10);
    next.gold += 45;
    const cons = grantRandomConsumable();
    return {
      nextPlayer: next,
      resolution: {
        title: 'Broken Iron Seal',
        logText: cons
          ? `You pry the chest open (-10 HP), claiming 45 Gold and ${CONSUMABLES[cons].name}.`
          : `You pry the chest open (-10 HP), claiming 45 Gold (pouch full at ${MAX_CONSUMABLE_SLOTS}/${MAX_CONSUMABLE_SLOTS}).`,
        hpDelta: -10,
        goldDelta: 45,
        gainedConsumableId: cons,
      },
    };
  }

  const nextAttrs = { ...next.attributes, maxHp: next.attributes.maxHp + 12 };
  next = recomputePlayerStats({ ...next, attributes: nextAttrs });
  next.hp = Math.min(next.maxHp, next.hp + 12);
  return {
    nextPlayer: next,
    resolution: {
      title: 'Tempered Breathing',
      logText: 'Your Dantian deepens (+12 Max HP and +12 HP restored).',
      maxHpDelta: 12,
      hpDelta: 12,
    },
  };
}

// ============================================================================
// RUN PERSISTENCE & PERMADEATH RESET
// ============================================================================

export function createInitialRunStats(): RunStats {
  return {
    encountersCleared: 0,
    enemiesDefeated: 0,
    totalDamageDealt: 0,
    perfectParries: 0,
    perfectDodges: 0,
    counterattacks: 0,
    resonancesTriggered: 0,
    breaksTriggered: 0,
    bestParryChain: 0,
    turnsTaken: 0,
    goldEarned: 0,
  };
}

export function createNewRunSave(customSeed?: number, ascensionLevel = 0): RunSaveState {
  const seed = Number.isFinite(customSeed) && (customSeed ?? 0) > 0
    ? Math.floor(customSeed!) % 9_999_999
    : Math.floor(100_000 + Math.random() * 899_999);
  const clampedAsc = Math.max(0, Math.min(ASCENSION_MODIFIERS.length - 1, Math.floor(ascensionLevel)));
  const asc = getAscensionDef(clampedAsc);
  const player = recomputePlayerStats(createInitialPlayerState());
  if (asc.startingDewPenalty > 0) {
    player.consumables.healing_dew = Math.max(0, player.consumables.healing_dew - asc.startingDewPenalty);
  }
  const map = generateAct1Map(seed);
  return {
    version: 1,
    active: true,
    outcome: 'ongoing',
    seed,
    ascensionLevel: clampedAsc,
    player,
    map,
    stats: createInitialRunStats(),
    currentNodeId: null,
  };
}

export function loadSavedRun(): RunSaveState | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(RUN_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as RunSaveState;
    if (parsed && parsed.version === 1 && parsed.active && parsed.player && parsed.map) {
      // Older or interrupted saves must never crash the title during hydration.
      const { nodes, completedNodeIds, currentNodeId } = parsed.map;
      if (!Array.isArray(nodes) || !nodes.length || !Array.isArray(completedNodeIds) ||
          (currentNodeId && !nodes.some(n => n.id === currentNodeId)) ||
          nodes.some(n => !Object.hasOwn(NODE_LABELS,n.type) || !Array.isArray(n.nextIds) ||
            n.encounterEnemyIds?.some(id => !Object.hasOwn(ENEMY_TEMPLATES,id)))) return null;
      const { story, spoils, chapter } = parsed.map;
      if (chapter !== undefined && chapter !== 1 && chapter !== 2 && chapter !== 3 && chapter !== 4 && chapter !== 5) return null;
      if (
        story &&
        !['arrival', 'ferry', 'orders', 'manifest', 'ward', 'echo', 'bell', 'aftermath',
          'arraignment', 'testimony', 'sentence', 'verdict', 'descent', 'lesson', 'thread', 'ebb','summit','memory','fourteenth','epilogue'].includes(story)
      )
        return null;
      if (
        spoils &&
        (!Array.isArray(spoils.draft) ||
          !Array.isArray(spoils.rewards) ||
          spoils.draft.some((id) => !Object.hasOwn(OBTAINABLE_MARTIAL_ARTS, id)) ||
          spoils.rewards.some(
            (r) =>
              !['relic', 'martial_art', 'consumable', 'equipment', 'passive', 'attribute'].includes(
                r.category,
              ),
          ))
      )
        return null;
      const defaults = createInitialPlayerState();
      const merged: PlayerState = { ...defaults, ...parsed.player };
      if (!Object.hasOwn(BASIC_EVOLUTIONS,merged.basicEvolution)) merged.basicEvolution = 'none';
      merged.paths = (Array.isArray(merged.paths) ? merged.paths : [])
        .filter(id => BREAKTHROUGH_CHOICES.some(c => c.id === id)).slice(0, CULTIVATION_RANKS.length - 1);
      Object.assign(merged, clearPathCharges);
      merged.equippedMartialArts = (Array.isArray(merged.equippedMartialArts) ? merged.equippedMartialArts : []).filter(
        (id) => Boolean(ALL_MARTIAL_ARTS[id])
      );
      merged.acquiredMartialArts = (Array.isArray(merged.acquiredMartialArts) ? merged.acquiredMartialArts : []).filter(
        (id) => Boolean(ALL_MARTIAL_ARTS[id])
      );
      merged.upgradedMartialArts = (Array.isArray(merged.upgradedMartialArts) ? merged.upgradedMartialArts : []).filter(
        (id) => Boolean(ALL_MARTIAL_ARTS[id])
      );
      merged.relics = (Array.isArray(merged.relics) ? merged.relics : []).filter(
        (id) => Boolean(RELICS[id])
      );
      merged.passives = (Array.isArray(merged.passives) ? merged.passives : []).filter(
        (id) => Boolean(PASSIVES[id])
      );
      merged.unlockedMeridians = (Array.isArray(merged.unlockedMeridians) ? merged.unlockedMeridians : []).filter(
        (id) => Boolean(MERIDIAN_NODES[id])
      );
      merged.meridianPoints = Number.isFinite(merged.meridianPoints) ? Math.max(0, merged.meridianPoints) : 0;
      merged.momentum = Number.isFinite(merged.momentum) ? Math.max(0, Math.min(100, merged.momentum)) : 0;
      merged.ownedEquipment = (Array.isArray(merged.ownedEquipment) ? merged.ownedEquipment : defaults.ownedEquipment).filter(
        (id) => Boolean(EQUIPMENT[id])
      );
      if (merged.ownedEquipment.length === 0) {
        merged.ownedEquipment = [...defaults.ownedEquipment];
      }
      const gear = merged.equippedGear ?? defaults.equippedGear;
      merged.equippedGear = {
        weapon: gear.weapon && EQUIPMENT[gear.weapon] ? gear.weapon : 'iron_jian',
        armor: gear.armor && EQUIPMENT[gear.armor] ? gear.armor : null,
        accessory: gear.accessory && EQUIPMENT[gear.accessory] ? gear.accessory : null,
      };
      merged.ironWillShieldPending = Boolean(merged.ironWillShieldPending);
      merged.guardCounterBonus = Number.isFinite(merged.guardCounterBonus) ? merged.guardCounterBonus : 0;
      merged.consumables = { ...defaults.consumables, ...(merged.consumables ?? {}) };
      parsed.player = recomputePlayerStats(merged);
      parsed.stats = { ...createInitialRunStats(), ...parsed.stats };
      parsed.seed = Number.isFinite(parsed.seed) ? parsed.seed : parsed.map.seed ?? 100001;
      parsed.ascensionLevel = Number.isFinite(parsed.ascensionLevel) ? parsed.ascensionLevel : 0;
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export function saveActiveRun(run: RunSaveState | null) {
  if (typeof window === 'undefined') return;
  try {
    if (!run || !run.active) {
      window.localStorage.removeItem(RUN_STORAGE_KEY);
    } else {
      window.localStorage.setItem(RUN_STORAGE_KEY, JSON.stringify(run));
    }
  } catch {
    // Ignore storage quota issues
  }
}

export function clearRunSave() {
  saveActiveRun(null);
}

// ============================================================================
// META PROGRESS: RUN HISTORY, DISCOVERY CODEX & ASCENSION UNLOCKS
// ============================================================================

export function createInitialCodex(): CodexState {
  return {
    endings: [],
    martialArts: ['basic_slash'],
    relics: [],
    equipment: ['iron_jian', 'cloth_traveller_robe'],
    enemies: [],
    resonances: [],
    statuses: [],
  };
}

export function createInitialMetaProgress(): MetaProgressState {
  return {
    ascensionUnlocked: 0,
    victories: 0,
    totalRuns: 0,
    history: [],
    codex: createInitialCodex(),
  };
}

export function loadMetaProgress(): MetaProgressState {
  if (typeof window === 'undefined') return createInitialMetaProgress();
  try {
    const raw = window.localStorage.getItem(META_STORAGE_KEY);
    if (!raw) return createInitialMetaProgress();
    const parsed = JSON.parse(raw) as Partial<MetaProgressState>;
    const defaults = createInitialMetaProgress();
    const history = Array.isArray(parsed.history) ? parsed.history.slice(0, 30) : [];
    const unlocked = new Set(Array.isArray(parsed.codex?.endings) ? parsed.codex.endings : []);
    for (const run of history) if (run?.outcome === 'victory' && run.ending) unlocked.add(run.ending);
    return {
      ascensionUnlocked: Math.max(0, Math.min(3, parsed.ascensionUnlocked ?? 0)),
      victories: Math.max(0, parsed.victories ?? 0),
      totalRuns: Math.max(0, parsed.totalRuns ?? 0),
      history,
      codex: {
        endings: [...unlocked].filter(id => Object.hasOwn(endings, id)),
        martialArts: Array.isArray(parsed.codex?.martialArts) ? parsed.codex!.martialArts : defaults.codex.martialArts,
        relics: Array.isArray(parsed.codex?.relics) ? parsed.codex!.relics : [],
        equipment: Array.isArray(parsed.codex?.equipment) ? parsed.codex!.equipment : defaults.codex.equipment,
        enemies: Array.isArray(parsed.codex?.enemies) ? parsed.codex!.enemies : [],
        resonances: Array.isArray(parsed.codex?.resonances) ? parsed.codex!.resonances : [],
        statuses: Array.isArray(parsed.codex?.statuses) ? parsed.codex!.statuses : [],
      },
    };
  } catch {
    return createInitialMetaProgress();
  }
}

export function saveMetaProgress(meta: MetaProgressState) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(META_STORAGE_KEY, JSON.stringify(meta));
  } catch {
    // Ignore storage quota issues
  }
}

export function addCodexDiscovery(
  meta: MetaProgressState,
  patch: {
    martialArt?: MartialArtId;
    relic?: RelicId;
    equipment?: EquipmentId;
    enemy?: EnemyArchetypeId;
    resonance?: ResonanceId;
    status?: StatusEffectId;
  }
): MetaProgressState {
  const c = meta.codex;
  const nextCodex: CodexState = {
    endings: c.endings,
    martialArts: patch.martialArt && !c.martialArts.includes(patch.martialArt) ? [...c.martialArts, patch.martialArt] : c.martialArts,
    relics: patch.relic && !c.relics.includes(patch.relic) ? [...c.relics, patch.relic] : c.relics,
    equipment: patch.equipment && !c.equipment.includes(patch.equipment) ? [...c.equipment, patch.equipment] : c.equipment,
    enemies: patch.enemy && !c.enemies.includes(patch.enemy) ? [...c.enemies, patch.enemy] : c.enemies,
    resonances: patch.resonance && !c.resonances.includes(patch.resonance) ? [...c.resonances, patch.resonance] : c.resonances,
    statuses: patch.status && !c.statuses.includes(patch.status) ? [...c.statuses, patch.status] : c.statuses,
  };
  const changed =
    nextCodex.martialArts !== c.martialArts ||
    nextCodex.relics !== c.relics ||
    nextCodex.equipment !== c.equipment ||
    nextCodex.enemies !== c.enemies ||
    nextCodex.resonances !== c.resonances ||
    nextCodex.statuses !== c.statuses;
  if (!changed) return meta;
  const next = { ...meta, codex: nextCodex };
  saveMetaProgress(next);
  return next;
}

export function recordRunHistory(
  meta: MetaProgressState,
  entry: Omit<RunHistoryEntry, 'id' | 'timestamp'>
): { nextMeta: MetaProgressState; unlockedNewAscension: number | null } {
  const record: RunHistoryEntry = {
    ...entry,
    id: `run_${Date.now()}_${Math.floor(Math.random() * 999)}`,
    timestamp: new Date().toISOString(),
  };
  const isVictory = entry.outcome === 'victory';
  const prevUnlocked = meta.ascensionUnlocked;
  const nextUnlocked = isVictory
    ? Math.min(ASCENSION_MODIFIERS.length - 1, Math.max(prevUnlocked, entry.ascension + 1))
    : prevUnlocked;
  const nextMeta: MetaProgressState = {
    ...meta,
    ascensionUnlocked: nextUnlocked,
    victories: meta.victories + (isVictory ? 1 : 0),
    totalRuns: meta.totalRuns + 1,
    history: [record, ...meta.history].slice(0, 30),
    codex: isVictory && entry.ending && !meta.codex.endings.includes(entry.ending)
      ? { ...meta.codex, endings: [...meta.codex.endings, entry.ending] }
      : meta.codex,
  };
  saveMetaProgress(nextMeta);
  return {
    nextMeta,
    unlockedNewAscension: nextUnlocked > prevUnlocked ? nextUnlocked : null,
  };
}

export function loadAppSettings(): AppSettings {
  const defaults: AppSettings = {
    fastMode: false,
    animationSpeed: 1,
    graphicsQuality: 'medium',
    showDebug: false,
    muted: false,
  };
  if (typeof window === 'undefined') return defaults;
  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    const validSpeed: AnimationSpeed =
      parsed.animationSpeed === 1 || parsed.animationSpeed === 1.5 || parsed.animationSpeed === 2
        ? parsed.animationSpeed
        : parsed.fastMode
        ? 1.5
        : 1;
    return {
      ...defaults,
      ...parsed,
      animationSpeed: validSpeed,
      fastMode: validSpeed > 1,
    };
  } catch {
    return defaults;
  }
}

export function saveAppSettings(settings: AppSettings) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore
  }
}

export function getStatusLabel(id: StatusEffectId): string {
  return STATUS_EFFECT_META[id]?.name ?? id;
}

export { MAX_CONSUMABLE_SLOTS };
