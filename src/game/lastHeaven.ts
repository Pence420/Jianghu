import { move } from './tidefall';
import type { EnemyTemplate, EnemyRuntime, EnemyAttackPattern, DamageType, RunMapState } from './types';

const vermilion = '#ff484c',
  ivory = '#ffebbb',
  violet = '#d798ff';
const delayed = { isDelayed: true, animationClip: 'heavy_sword_attack' } as const;
const chant = { isRanged: true, damageType: 'qi', animationClip: 'martial_arts_casting' } as const;
export const summitEnemies = {
  bone_pilgrim: {
    id: 'bone_pilgrim',
    name: 'Bone Pilgrim',
    title: 'The Walking Reliquary',
    tier: 'normal',
    maxHp: 158,
    maxPosture: 98,
    atk: 20,
    def: 8,
    spd: 18,
    goldReward: 49,
    xpReward: 39,
    accentColor: ivory,
    modelScale: 1.1,
    weaknesses: ['fire', 'qi'],
    resistances: ['bleed', 'pierce'],
    description: 'A shrine walks on two borrowed legs. Parry its staff before the relics answer.',
    patterns: [
      move(
        'pilgrim_steps',
        'Nine Stone Steps',
        'multi_hit',
        'A tap, a pause, then two quick knocks. Parry to interrupt.',
        3,
        0.56,
        1.14,
        0.72,
        ivory,
        { interruptible: true, damageType: 'pierce' },
      ),
      move(
        'pilgrim_spine',
        'Bow to Heaven',
        'delayed',
        'Dodge as the spine straightens.',
        1,
        1.29,
        1.64,
        0.76,
        vermilion,
        { ...delayed, isUnparryable: true },
      ),
      move(
        'pilgrim_incense',
        'Last Incense',
        'debuff',
        'The burning censer swings once.',
        1,
        0.94,
        0.99,
        0.72,
        ivory,
        { ...chant, damageType: 'fire', inflictStatus: { id: 'burn', stacks: 2, turns: 2 } },
      ),
    ],
  },
  mirror_abbess: {
    id: 'mirror_abbess',
    name: 'Mirror Abbess',
    title: 'Keeper of Unborn Faces',
    tier: 'elite',
    maxHp: 308,
    maxPosture: 151,
    atk: 23,
    def: 10,
    spd: 19,
    goldReward: 89,
    xpReward: 78,
    accentColor: violet,
    modelScale: 1.14,
    weaknesses: ['thunder', 'pierce'],
    resistances: ['frost', 'qi'],
    description:
      'She remembers the faces of those you left behind. The mirror strikes after her hand has stopped.',
    patterns: [
      move(
        'mirror_birth',
        'Unborn Twins',
        'multi_hit',
        'The reflection follows a full breath later.',
        2,
        0.94,
        0.99,
        1.23,
        violet,
        { ...chant },
      ),
      move(
        'mirror_split',
        'Shatter the Glass',
        'multi_hit',
        'A false start. Dodge both shards.',
        2,
        0.82,
        1.57,
        0.69,
        ivory,
        { ...delayed, isUnparryable: true, damageType: 'pierce' },
      ),
      move(
        'mirror_palm',
        'A Face for Every Palm',
        'multi_hit',
        'Two pairs. Parry to break the mirror.',
        4,
        0.49,
        1.23,
        0.63,
        vermilion,
        { interruptible: true, damageType: 'slash' },
      ),
    ],
  },
  cheonma: {
    id: 'cheonma',
    name: 'Cheonma',
    title: 'The Fourteenth Pupil',
    tier: 'boss',
    maxHp: 1110,
    maxPosture: 210,
    atk: 26,
    def: 11,
    spd: 21,
    goldReward: 190,
    xpReward: 155,
    accentColor: vermilion,
    modelScale: 1.16,
    weaknesses: ['slash', 'thunder'],
    resistances: ['qi', 'poison'],
    description:
      'Your pupil wears the mountain as a body. His human mask splits at 70% HP. At 35%, the sky opens. Each form has its own weaknesses.',
    patterns: [
      move(
        'ma_bow',
        'The Pupil Bows',
        'delayed',
        'Watch the tip of your own sword. One delayed cut.',
        1,
        1.24,
        1.5,
        0.74,
        ivory,
        { ...delayed, damageType: 'slash' },
      ),
      move(
        'ma_shadow',
        'Steps Behind You',
        'multi_hit',
        'Two quick steps, then a slow draw.',
        3,
        0.59,
        1.08,
        0.7,
        vermilion,
        { damageType: 'pierce' },
      ),
      move(
        'ma_debt',
        'The Debt of Blood',
        'heavy',
        'Dodge when the red blade drops.',
        1,
        1.4,
        1.24,
        0.7,
        vermilion,
        { isUnparryable: true, animationClip: 'heavy_sword_attack', damageType: 'bleed' },
      ),
    ],
    phase2Patterns: [
      move(
        'ma_bell',
        'Bronze Lungs',
        'ultimate',
        'Three pulses, then an echo. Listen for the long pause.',
        4,
        0.5,
        1.34,
        0.74,
        violet,
        { ...chant, isUltimate: true },
      ),
      move(
        'ma_ribs',
        'Rib Cage',
        'multi_hit',
        'Dodge the ribs closing twice.',
        2,
        0.83,
        1.52,
        0.94,
        vermilion,
        { ...delayed, isUnparryable: true },
      ),
      move(
        'ma_suture',
        'Stitch the Sun',
        'multi_hit',
        'Parry a claw to tear the seam.',
        3,
        0.65,
        0.96,
        0.66,
        ivory,
        { interruptible: true, damageType: 'pierce' },
      ),
    ],
    phase3Patterns: [
      move(
        'ma_silence',
        'The Last Roll Call',
        'ultimate',
        'Five voices. Dodge the long final note.',
        5,
        0.46,
        1.55,
        0.75,
        vermilion,
        { ...chant, isUnparryable: true, isUltimate: true },
      ),
      move(
        'ma_eat',
        'Swallow the Horizon',
        'delayed',
        'One false horizon. Dodge as the jaws close.',
        1,
        1.62,
        1.76,
        0.73,
        ivory,
        { ...delayed, isUnparryable: true, damageType: 'qi' },
      ),
      move(
        'ma_rain',
        'Rain of Fingers',
        'multi_hit',
        'Parry to stop the falling hands.',
        4,
        0.54,
        1.04,
        0.74,
        vermilion,
        { interruptible: true, damageType: 'slash' },
      ),
      move(
        'ma_tears',
        'Weeping Stars',
        'multi_hit',
        'Three tears fall at uneven intervals.',
        3,
        0.62,
        1.29,
        0.73,
        violet,
        { ...chant, damageType: 'frost' },
      ),
    ],
  },
} satisfies Record<string, EnemyTemplate>;

export const maForms: Record<2 | 3, [string, DamageType[], DamageType[]]> = {
  2: ['The Rib Cathedral', ['fire', 'pierce'], ['slash', 'bleed']],
  3: ['The Starving Sky', ['qi', 'frost'], ['thunder', 'fire']],
};

export function shedHeaven(foe: EnemyRuntime) {
  if (
    foe.archetypeId !== 'cheonma' ||
    foe.phase === 3 ||
    foe.hp <= 0 ||
    foe.hp > foe.maxHp * (foe.phase === 1 ? 0.7 : 0.35)
  )
    return false;
  foe.phase = foe.phase === 1 ? 2 : 3;
  const [name, weak, resist] = maForms[foe.phase];
  foe.name = name;
  foe.weaknesses = [...weak];
  foe.resistances = [...resist];
  foe.nextPatternId = foe.phase === 2 ? 'ma_bell' : 'ma_silence';
  return true;
}
export function finalVoice(foe: EnemyRuntime, pat: EnemyAttackPattern): EnemyAttackPattern {
  if (pat.id === 'ma_bell' && foe.silencedBell)
    return { ...pat, hits: 3, telegraphText: 'The bell is broken. Three pulses only.' };
  if (pat.id !== 'ma_silence') return pat;
  const hits = foe.cutThread ? 3 : 5;
  return {
    ...pat,
    hits,
    interruptible: !!foe.exposedSeal,
    isUnparryable: !foe.exposedSeal,
    telegraphText: foe.exposedSeal
      ? 'The valley answers. Parry to interrupt.'
      : 'Dodge all ' + hits + ' voices.',
  };
}

export function practicePatterns(tpl: EnemyTemplate) {
  return [...tpl.patterns, ...(tpl.phase2Patterns ?? []), ...(tpl.phase3Patterns ?? [])].filter(
    (p) => !p.chargeTurn && !p.grantsCounterStance,
  );
}
export function practicePhase(tpl: EnemyTemplate, attack?: string): 1 | 2 | 3 {
  if (tpl.phase3Patterns?.some((p) => p.name === attack)) return 3;
  if (tpl.phase2Patterns?.some((p) => p.name === attack)) return 2;
  return 1;
}

export const endings = {
  spring: {
    number: 'I',
    title: 'The Thirteenth Seat',
    seal: '春',
    line: 'For the first time in ninety years, the mountain casts a single shadow.',
    text: 'Qiu holds the bell over the water. The families I saved call each pupil by name. Min answers last, in his own voice. At school the next morning he raises his hand. “Teacher, could we learn to swim instead?”',
  },
  host: {
    number: 'II',
    title: 'A Mouth for Heaven',
    seal: '喉',
    line: 'Every shrine in the valley has begun to speak with the voice of one boy.',
    text: 'The bell keeps Min breathing. Nobody notices the second breath between his words until winter. When I ask him to open his mouth, I see a little school inside. I am still there, teaching the first form.',
  },
  twins: {
    number: 'III',
    title: 'Two Shadows',
    seal: '影',
    line: 'The road east remembers two travellers. Only one set of footprints survives the rain.',
    text: 'I take Min away from the shards. At noon we stop for water. My reflection has his face, and his has mine. He calls me Teacher. I have to wait for his lips to move before I can reply.',
  },
  teacher: {
    number: 'IV',
    title: 'The Nameless Teacher',
    seal: '忘',
    line: 'The children kept their names. Their teacher paid for them with his own.',
    text: 'The witnesses recite the class list. I strike through the fourteenth line and the mountain falls still. Years later I meet a swordswoman tying Min’s knot. She learned it from a man whose face she cannot remember.',
  },
  ferry: {
    number: 'V',
    title: 'The Last Ferryman',
    seal: '渡',
    line: 'One light crosses Tidefall each night, long after the last house goes dark.',
    text: 'Without names the dead cannot find the shore. The families leave their boat for me. Every night I row twelve children across. Every morning a small wet hand has untied the rope again.',
  },
  court: {
    number: 'VI',
    title: 'The Court of Bone',
    seal: '骨',
    line: 'By imperial decree, the first lesson is compulsory throughout the valley.',
    text: 'The envoy stamps the blank register with my thumb. The gates shut. In the silence a thousand practice swords rise together. From beneath my new throne comes a small, familiar voice. “Again, Teacher.”',
  },
} as const;
export type EndingId = keyof typeof endings;

export function endingFor(map: RunMapState): EndingId {
  if (map.thread === 'carried') {
    if (map.bell === 'broken') return 'twins';
    if (map.ferry === 'freed' && map.register === 'public') return 'spring';
    return 'host';
  }
  if (map.register === 'public') return 'teacher';
  return map.ferry === 'freed' ? 'ferry' : 'court';
}

export function aftermath(map: RunMapState) {
  const saved = map.ferry === 'freed',
    whole = map.bell === 'entrusted';
  return (
    (saved
      ? 'At Tidefall the families catch my sword in their old ferry net. '
      : 'The iron gate at Tidefall never opens again. ') +
    (whole ? 'Qiu takes the bell down from the pass. ' : 'Qiu buries the last piece of bronze. ') +
    (map.register === 'public'
      ? 'Thirteen names survive on the courthouse wall. '
      : 'Rain runs clean across the empty courthouse wall. ') +
    (map.thread === 'cut' ? 'Min’s knot comes apart in my hand.' : 'Min tightens the knot around my wrist.')
  );
}
