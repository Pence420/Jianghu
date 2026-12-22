import { ALL_MARTIAL_ARTS, RELICS, RELIC_IDS, CONSUMABLES, MAX_CONSUMABLE_SLOTS } from './data';
import {
  drawScrolls,
  getEquippedWeaponClass,
  getConsumableTotalCount,
  type ScrollId,
} from './rogueliteEngine';
import type { RunMapState, RunMapNode, PlayerState, EnemyArchetypeId, RewardOption } from './types';

type Stop = [string, RunMapNode['type'], ...EnemyArchetypeId[]];

export function hollowBell(old: RunMapState): RunMapState {
  const rescued = old.ferry === 'freed';
  const layers: Stop[][] = [
    [
      old.seed & 16 ? ['Paper Gate', 'combat', 'ash_exorcist'] : ['Reed Gate', 'combat', 'reed_lancer'],
      old.seed & 8 ? ['Loom', 'combat', 'snow_weaver'] : ['Night Watch', 'combat', 'bell_keeper'],
    ],
    [rescued ? ['Infirmary', 'meditation'] : ['Archives', 'treasure'], ['Pilgrims', 'merchant']],
    [
      old.seed & 16
        ? ['Roll Call', 'combat', 'bell_keeper', 'shadow_archer']
        : ['Ash Hall', 'combat', 'ash_exorcist', 'shadow_archer'],
      old.seed & 8
        ? ['Twin Spears', 'combat', 'reed_lancer', 'spear_disciple']
        : ['Silk Ford', 'combat', 'reed_lancer', 'snow_weaver'],
    ],
    [
      ['Silent Hall', 'elite', 'bell_keeper', 'reed_lancer'],
      ['Cloister', 'event'],
    ],
    [rescued ? ['Escort', 'combat', 'reed_lancer', 'iron_monk'] : ['Confession', 'combat', 'bell_keeper']],
    [
      ['Moxa House', 'meditation'],
      ['Night Fair', 'merchant'],
    ],
    [['Abbot Shen', 'boss', 'abbot_shen']],
  ];
  return buildChapter(old, 2, layers);
}

export function vermilionCourt(old: RunMapState): RunMapState {
  const safePassage = old.ferry === 'freed';
  return buildChapter(old, 3, [
    [
      ['Red Gate', 'combat', 'court_bailiff'],
      old.seed & 32 ? ['Ink Stair', 'combat', 'ink_oracle'] : ['Silk Stair', 'combat', 'silk_witness'],
    ],
    [safePassage ? ['Safehouse', 'meditation'] : ['Evidence', 'treasure'], ['Ink Market', 'merchant']],
    [
      old.seed & 64
        ? ['Scaffold', 'elite', 'red_headsman']
        : ['The Bench', 'elite', 'court_bailiff', 'silk_witness'],
      old.seed & 32
        ? ['The Docket', 'combat', 'silk_witness', 'shadow_archer']
        : ['Ink Vault', 'combat', 'ink_oracle', 'shadow_archer'],
    ],
    [
      ['Ink Well', 'event'],
      ['Tea House', 'meditation'],
    ],
    [
      old.seed & 64
        ? ['Black Seal', 'elite', 'court_bailiff', 'reed_lancer']
        : ['Scaffold', 'elite', 'red_headsman'],
      ['Blindfold', 'combat', 'silk_witness', 'bell_keeper'],
    ],
    [
      ['Last Light', 'meditation'],
      ['Night Stall', 'merchant'],
    ],
    [['Lord Yan', 'boss', 'magistrate_yan']],
  ]);
}

export function drownedRegister(old: RunMapState): RunMapState {
  const free = old.ferry === 'freed';
  return buildChapter(old, 4, [
    [
      ['Flood Stair', 'combat', 'tide_acolyte'],
      ['Silk Crypt', 'combat', 'veil_sister'],
    ],
    [free ? ['Qiu’s Pier', 'meditation'] : ['Seal Vault', 'treasure'], ['Pearl Stall', 'merchant']],
    [
      ['The Chain', 'elite', 'oath_diver'],
      free
        ? ['Pilot’s Cut', 'combat', 'veil_sister']
        : ['Toll Gate', 'combat', 'tide_acolyte', 'reed_lancer'],
    ],
    [
      ['Dry Well', 'meditation'],
      ['Wreck', 'treasure'],
    ],
    [
      ['The Choir', 'combat', 'veil_sister', 'tide_acolyte'],
      ['Black Rope', 'elite', 'oath_diver', 'tide_acolyte'],
    ],
    [
      ['Last Wick', 'meditation'],
      ['Low Water', 'merchant'],
    ],
    [['Tutor Wen', 'boss', 'tutor_wen']],
  ]);
}

export function lastHeaven(old: RunMapState): RunMapState {
  const rescued = old.ferry === 'freed';
  return buildChapter(old, 5, [
    [
      ['White Road', 'combat', 'bone_pilgrim'],
      ['Silk Nest', 'combat', 'veil_sister', 'salt_cutthroat'],
    ],
    [rescued ? ['Ferry Camp', 'meditation'] : ['Imperial Cache', 'treasure'], ['Ash Market', 'merchant']],
    [
      ['Glass Gate', 'elite', 'mirror_abbess'],
      ['Pilgrim Line', 'combat', 'bone_pilgrim', 'tide_acolyte'],
    ],
    [
      ['Shrine', 'meditation'],
      ['Old Bones', 'treasure'],
    ],
    [
      old.register === 'public'
        ? ['Witnesses', 'combat', 'bone_pilgrim', 'silk_witness']
        : ['No Names', 'combat', 'bone_pilgrim', 'ink_oracle'],
      ['Black Mirror', 'elite', 'mirror_abbess', 'veil_sister'],
    ],
    [
      ['Last Fire', 'meditation'],
      ['Last Coin', 'merchant'],
    ],
    [['Cheonma', 'boss', 'cheonma']],
  ]);
}

function buildChapter(old: RunMapState, chapter: 2 | 3 | 4 | 5, layers: Stop[][]): RunMapState {
  // Swap lanes, never the contents of the route promised by the ferry decision.
  layers.forEach((row, i) => {
    if ((old.seed >> i) & 1) row.reverse();
  });
  const id = (layer: number, index: number) =>
    (chapter === 2 ? 'bell_' : chapter === 3 ? 'court_' : chapter === 4 ? 'deep_' : 'sky_') +
    layer +
    '_' +
    index;
  const nodes = layers.flatMap((row, layer) =>
    row.map(([label, type, ...encounterEnemyIds], index) => ({
      id: id(layer, index),
      layer,
      label,
      type,
      encounterEnemyIds,
      visited: false,
      lane: row.length === 1 ? 1 : index * 2,
      xPct: 10 + layer * 13.3,
      yPct: row.length === 1 ? 50 : index ? 72 : 28,
      nextIds: layers[layer + 1]?.map((_, i) => id(layer + 1, i)) ?? [],
    })),
  );
  return {
    seed: old.seed,
    chapter,
    story: chapter === 2 ? 'ward' : chapter === 3 ? 'arraignment' : chapter === 4 ? 'descent' : 'summit',
    ...(chapter >= 4 ? { register: old.register } : {}),
    ...(chapter === 5 ? { thread: old.thread } : {}),
    ...(old.bell ? { bell: old.bell } : {}),
    ferry: old.ferry,
    dryOffers: old.dryOffers ?? 0,
    currentNodeId: null,
    completedNodeIds: [],
    nodes,
    totalLayers: layers.length,
  };
}

export function storyAfter(map: RunMapState, layer: number) {
  if (map.chapter === 5) return ({ 2: 'memory', 4: 'fourteenth', 6: 'epilogue' } as const)[layer];
  if (map.chapter === 4) return ({ 2: 'lesson', 4: 'thread', 6: 'ebb' } as const)[layer];
  if (map.chapter === 3) return ({ 2: 'testimony', 4: 'sentence', 6: 'verdict' } as const)[layer];
  if (map.chapter === 1) return ({ 5: 'ferry', 8: 'orders', 9: 'manifest' } as const)[layer];
  if (map.chapter === 2) return ({ 2: 'echo', 4: 'bell', 6: 'aftermath' } as const)[layer];
}

export function turnPage(map: RunMapState, alternative = false): RunMapState {
  const next = { ...map, story: undefined };
  switch (map.story) {
    case 'ebb':
      return lastHeaven(map);
    case 'verdict':
      return drownedRegister(map);
    case 'thread':
      return { ...next, thread: alternative ? 'carried' : 'cut' };
    case 'ferry':
      return { ...next, ferry: alternative ? 'seized' : 'freed' };
    case 'manifest':
      return hollowBell(map);
    case 'aftermath':
      return vermilionCourt(map);
    case 'testimony':
      return { ...next, register: alternative ? 'erased' : 'public' };
    case 'bell':
      return { ...next, bell: alternative ? 'entrusted' : 'broken' };
    default:
      return next;
  }
}

export const waterForms = [
  {
    uid: 'pool',
    waterStyle: 'pool',
    title: 'Still Pool',
    description: 'Flowing Water grants 32 shield instead of 20.',
  },
  {
    uid: 'current',
    waterStyle: 'current',
    title: 'Returning Current',
    description:
      'While in Flowing Water, a parry interrupts the combo. A clean counter deals double damage.',
  },
] as const;

export const offersScroll = (map: RunMapState, node: RunMapNode) =>
  node.type === 'elite' ||
  (node.type === 'combat' &&
    (node.layer === 0 || node.layer === (map.chapter === 1 || !map.chapter ? 6 : 2)));

export function campaignXp(map: RunMapState, node: RunMapNode | null, xp: number) {
  if (!map.chapter) return xp;
  // Keep the opening lesson at full pace. Groups and the two harbor bosses
  // previously paid enough for most of a five-chapter build in Tidefall.
  if (node?.type === 'boss') return map.chapter === 5 ? 0 : 12;
  const rate = map.chapter === 1 ? (node?.layer === 0 ? 0.48 : 0.36) : 0.3;
  return Math.round(xp * rate);
}

export function chapterLoot(
  map: RunMapState,
  node: RunMapNode,
  p: PlayerState,
  gold: number,
  rng = Math.random,
) {
  const draft: ScrollId[] = [];
  const rewards: RewardOption[] = [];
  let dryOffers = map.dryOffers ?? 0;
  const signature: ScrollId =
    node.encounterEnemyIds?.[0] === 'tide_sovereign'
      ? 'azure_dragon_slash'
      : node.encounterEnemyIds?.[0] === 'crimson_empress'
        ? 'blood_moon_flurry'
        : node.encounterEnemyIds?.[0] === 'abbot_shen'
          ? 'solstice_thunder_arc'
          : 'heavenly_gale_thrust';
  if (node.type === 'boss') {
    const art = ALL_MARTIAL_ARTS[signature];
    if (!p.acquiredMartialArts.includes(signature))
      rewards.push({
        uid: signature,
        category: 'martial_art',
        martialArtId: signature,
        title: art.name,
        description: art.description,
        subtitle: 'Secret art · ' + art.apCost + ' AP',
        accentHex: art.accentHex,
      });
    const relic = RELIC_IDS.filter((id) => !p.relics.includes(id) && RELICS[id].rarity !== 'cursed');
    const r = RELICS[relic[Math.floor(rng() * relic.length)]];
    if (r)
      rewards.push({
        uid: r.id,
        category: 'relic',
        relicId: r.id,
        title: r.name,
        subtitle: 'Sect relic',
        description: r.description,
        accentHex: r.accentHex,
      });
    const upgrade = [...p.equippedMartialArts, ...p.acquiredMartialArts].filter(
      (id) => !p.upgradedMartialArts.includes(id),
    );
    const id = upgrade.includes('flowing_water') ? 'flowing_water' : upgrade[0];
    if (id) {
      const base = {
        category: 'martial_art',
        upgrade: id,
        subtitle: 'Mastery · ' + ALL_MARTIAL_ARTS[id].name,
        accentHex: '#83cddc',
      } as const;
      if (id === 'flowing_water') rewards.push(...waterForms.map((form) => ({ ...base, ...form })));
      else
        rewards.push({
          ...base,
          uid: 'master',
          title: 'Temper the blade',
          description: 'Increase damage of this technique by 25%.',
        });
    }
  } else if (offersScroll(map, node) || node.type === 'event') {
    const favored: Record<string, ScrollId[]> = {
      jian: ['flowing_water', 'crescent_sword_qi', 'thunder_palm'],
      dao: ['shadow_blade', 'crimson_lotus', 'blood_moon_flurry'],
      qiang: ['heavenly_gale_thrust', 'jade_frost_needle', 'venom_mist_palm'],
    };
    const good = (id: ScrollId) =>
      favored[getEquippedWeaponClass(p)].includes(id) ||
      (p.paths.includes('bt_still_mirror') && id === 'flowing_water') ||
      (p.paths.includes('bt_sharpen_intent') && ALL_MARTIAL_ARTS[id].hits > 1) ||
      (p.paths.includes('bt_crimson_temper') && !!ALL_MARTIAL_ARTS[id].inflictStatus) ||
      p.equippedMartialArts.some(
        (other) => ALL_MARTIAL_ARTS[other].damageType === ALL_MARTIAL_ARTS[id].damageType,
      ) ||
      (ALL_MARTIAL_ARTS[id].inflictStatus?.id !== undefined &&
        ALL_MARTIAL_ARTS[id].inflictStatus?.id ===
          ({ blood_blade: 'bleed', flame_blade: 'burn', frost_blade: 'freeze' } as Record<string, string>)[
            p.basicEvolution
          ]);
    const available = drawScrolls(p, rng, Infinity);
    const common = available.filter(
      (id) => !['azure_dragon_slash', 'solstice_thunder_arc', 'blood_moon_flurry'].includes(id),
    );
    const pool = node.type === 'elite' || common.length < 2 ? available : common;
    const school: ScrollId[] =
      map.chapter === 5
        ? ['flowing_water', 'blood_moon_flurry', 'hollow_gong', 'jade_frost_needle', 'thunder_palm']
        : map.chapter === 4
          ? ['hollow_gong', 'cinder_fan', 'moon_pin', 'reed_hook']
          : map.chapter === 3
            ? ['shadow_blade', 'blood_moon_flurry', 'venom_mist_palm', 'hollow_gong']
            : map.chapter === 2
              ? ['heavenly_gale_thrust', 'solstice_thunder_arc', 'thunder_palm', 'moon_pin', 'cinder_fan']
              : node.layer === 6
                ? ['flowing_water', 'jade_frost_needle']
                : [
                    'crescent_sword_qi',
                    'crimson_lotus',
                    'iron_mountain_shoulder',
                    'shadow_blade',
                    'reed_hook',
                  ];
    const first = pool.find((id) => school.includes(id)) ?? pool[0];
    if (first) draft.push(first);
    const second =
      (dryOffers >= 2 && !draft.some(good) ? available.find(good) : undefined) ??
      pool.find((id) => id !== first);
    if (second) draft.push(second);
    dryOffers = draft.some(good) ? 0 : dryOffers + 1;
  } else if (rng() < 0.32 && getConsumableTotalCount(p) < MAX_CONSUMABLE_SLOTS) {
    const item = CONSUMABLES[rng() < 0.6 ? 'healing_dew' : 'qi_elixir'];
    rewards.push({
      category: 'consumable',
      uid: item.id,
      consumableId: item.id,
      title: item.name,
      subtitle: 'Recovered · 1 vial',
      description: item.description,
      accentHex: item.accentHex,
    });
  }
  return { dryOffers, spoils: { draft, rewards, gold } };
}

// Only the active chapter may apply its opening bonuses.
export function openingAid(map: RunMapState, node: RunMapNode) {
  if (map.chapter === 5) {
    const boss = node.type === 'boss';
    return {
      qi: (map.bell === 'entrusted' ? 2 : 0) + (boss && map.thread === 'carried' ? 2 : 0),
      shield: (map.ferry === 'freed' ? 10 : 0) + (boss && map.register === 'erased' ? 30 : 0),
      exposedSeal: boss && map.register === 'public',
    };
  }
  if (map.chapter === 4) {
    const boss = node.type === 'boss';
    return {
      qi: (map.bell === 'entrusted' ? 2 : 0) + (boss && map.thread === 'carried' ? 2 : 0),
      shield: boss && map.register === 'erased' ? 28 : 0,
      exposedSeal: boss && map.register === 'public',
    };
  }
  const court = map.chapter === 3,
    boss = node.type === 'boss';
  return {
    qi: map.bell === 'entrusted' ? (court ? 1 : boss ? 2 : 0) : 0,
    shield: court ? (map.bell === 'broken' ? 8 : 0) + (boss && map.register === 'erased' ? 24 : 0) : 0,
    exposedSeal: court && boss && map.register === 'public',
  };
}
