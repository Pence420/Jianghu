import { shedHeaven, finalVoice } from './lastHeaven';
import { move } from './tidefall';
import type { DamageType, EnemyAttackPattern, EnemyRuntime, EnemyTemplate } from './types';

const jade = '#74ffe2',
  rose = '#ff7284',
  pearl = '#ffd999',
  violet = '#cf9fff';
const echo = { isRanged: true, damageType: 'qi', animationClip: 'martial_arts_casting' } as const;
const undertow = { isDelayed: true, isUnparryable: true, animationClip: 'heavy_sword_attack' } as const;

export const drownedEnemies = {
  tide_acolyte: {
    id: 'tide_acolyte',
    name: 'Tide Acolyte',
    title: 'Custodian of the Flood Stairs',
    tier: 'normal',
    maxHp: 157,
    maxPosture: 91,
    atk: 19,
    def: 7,
    spd: 17,
    goldReward: 43,
    xpReward: 39,
    accentColor: jade,
    modelScale: 1.07,
    weaknesses: ['pierce', 'poison'],
    resistances: ['frost', 'fire'],
    description:
      'The shell mask feeds on his breath. Below 60% HP the jaw splits. Change to fire or thunder.',
    patterns: [
      move(
        'tide_oar',
        'Sound the Steps',
        'multi_hit',
        'Stop the second thrust with a parry.',
        2,
        0.72,
        1.05,
        0.82,
        jade,
        { interruptible: true, damageType: 'pierce' },
      ),
      move(
        'tide_kneel',
        'Knee Deep',
        'delayed',
        'The spear sweeps below the waterline.',
        1,
        1.23,
        1.42,
        0.7,
        pearl,
        { isDelayed: true, damageType: 'slash' },
      ),
    ],
    phase2Patterns: [
      move(
        'reef_bite',
        'Swallow the Bank',
        'heavy',
        'The second jaw lunges late. Dodge.',
        1,
        1.31,
        1.55,
        0.7,
        rose,
        { ...undertow, damageType: 'bleed' },
      ),
      move(
        'reef_gills',
        'Raking Gills',
        'multi_hit',
        'Three snaps. The last is late.',
        3,
        0.5,
        0.95,
        0.62,
        jade,
        { damageType: 'bleed' },
      ),
    ],
  },
  veil_sister: {
    id: 'veil_sister',
    name: 'Veil Sister',
    title: 'Embroiderer of Funeral Robes',
    tier: 'normal',
    maxHp: 143,
    maxPosture: 78,
    atk: 18,
    def: 6,
    spd: 21,
    goldReward: 44,
    xpReward: 38,
    accentColor: violet,
    modelScale: 1.02,
    weaknesses: ['slash', 'fire'],
    resistances: ['thunder', 'poison'],
    description: 'The silk unfolds into wings. Her eyes open one at a time. Strike with pierce or frost.',
    patterns: [
      move(
        'veil_thread',
        'Wax Thread',
        'attack',
        'A single stitch through the sleeve.',
        1,
        1.05,
        0.91,
        0.7,
        violet,
        { damageType: 'pierce' },
      ),
      move(
        'veil_cocoon',
        'White Cocoon',
        'delayed',
        'Step out as the cocoon closes.',
        1,
        1.14,
        1.39,
        0.7,
        pearl,
        { ...undertow, isRanged: true },
      ),
    ],
    phase2Patterns: [
      move(
        'veil_echo',
        'Chorus of Wings',
        'multi_hit',
        'Listen for the returning echo.',
        3,
        0.54,
        1.21,
        0.73,
        violet,
        echo,
      ),
      move('veil_dust', 'Dream Pollen', 'debuff', 'Dodge the poison cloud.', 1, 0.93, 1.07, 0.7, jade, {
        isRanged: true,
        isUnparryable: true,
        damageType: 'poison',
        inflictStatus: { id: 'poison', stacks: 2, turns: 2 },
      }),
    ],
  },
  oath_diver: {
    id: 'oath_diver',
    name: 'Oath Diver',
    title: 'Guardian of the Sunken School',
    tier: 'elite',
    maxHp: 302,
    maxPosture: 148,
    atk: 22,
    def: 9,
    spd: 18,
    goldReward: 86,
    xpReward: 75,
    accentColor: rose,
    modelScale: 1.16,
    weaknesses: ['thunder', 'qi'],
    resistances: ['pierce', 'slash'],
    description: 'The ropes in his back are alive. Parry the first claw or wait through all four.',
    patterns: [
      move(
        'diver_anchor',
        'Anchor Drop',
        'heavy',
        'Watch the heavy blade. Dodge on the drop.',
        1,
        1.48,
        1.63,
        0.7,
        pearl,
        { ...undertow, damageType: 'slash' },
      ),
      move(
        'diver_chain',
        'Two Fathoms',
        'multi_hit',
        'The chain returns slowly.',
        2,
        0.83,
        0.97,
        1.12,
        rose,
        { damageType: 'slash' },
      ),
    ],
    phase2Patterns: [
      move(
        'diver_claws',
        'Four Knuckles',
        'multi_hit',
        'Parry a claw to cut the chain.',
        4,
        0.48,
        1.17,
        0.65,
        rose,
        { interruptible: true, damageType: 'pierce' },
      ),
      move(
        'diver_pull',
        'The Deep Pulls',
        'delayed',
        'A pause before the bleeding cut.',
        1,
        1.3,
        1.58,
        0.7,
        jade,
        { isDelayed: true, damageType: 'bleed', inflictStatus: { id: 'bleed', stacks: 2, turns: 2 } },
      ),
    ],
  },
  tutor_wen: {
    id: 'tutor_wen',
    name: 'Tutor Wen',
    title: 'First Teacher of the Drowned School',
    tier: 'boss',
    maxHp: 830,
    maxPosture: 205,
    atk: 26,
    def: 11,
    spd: 21,
    goldReward: 117,
    xpReward: 130,
    accentColor: pearl,
    modelScale: 1.19,
    weaknesses: ['pierce', 'bleed'],
    resistances: ['qi', 'fire'],
    description:
      'Wen sheds his body as his health falls. One blow cannot destroy both forms. The choir fears fire and Qi.',
    patterns: [
      move(
        'wen_lesson',
        'First Lesson',
        'multi_hit',
        'Two strokes close together. Wait for the correction.',
        3,
        0.59,
        1.15,
        0.72,
        pearl,
        { damageType: 'slash' },
      ),
      move(
        'wen_echo',
        'Recitation',
        'multi_hit',
        'The bell repeats the final word.',
        3,
        0.6,
        1.02,
        0.88,
        jade,
        echo,
      ),
      move(
        'wen_ink',
        'Rinse the Slate',
        'delayed',
        'Wait through the false bow, then dodge.',
        1,
        1.36,
        1.56,
        0.7,
        rose,
        { ...undertow, damageType: 'qi' },
      ),
    ],
    phase2Patterns: [
      move(
        'choir_roll',
        'Roll of the Drowned',
        'ultimate',
        'Dodge each voice. The last comes late.',
        4,
        0.52,
        1.49,
        0.76,
        rose,
        { ...echo, isUltimate: true, isUnparryable: true },
      ),
      move(
        'choir_echo',
        'A Thousand Throats',
        'multi_hit',
        'Do not follow the first voice. Hear the second.',
        3,
        0.62,
        1.19,
        0.66,
        violet,
        echo,
      ),
      move('choir_rift', 'Split the Sky', 'heavy', 'Dodge the eye as it opens.', 1, 1.49, 1.63, 0.7, rose, {
        ...undertow,
        damageType: 'qi',
      }),
      move(
        'choir_tongues',
        'Tongues of Salt',
        'multi_hit',
        'Interrupt the first lash before the others reach you.',
        4,
        0.51,
        1.02,
        0.68,
        jade,
        { interruptible: true, damageType: 'slash' },
      ),
    ],
  },
} satisfies Record<string, EnemyTemplate>;

export const forms = {
  tide_acolyte: ['Reef Maw', ['fire', 'thunder'], ['pierce', 'frost']],
  veil_sister: ['Moth Choir', ['pierce', 'frost'], ['slash', 'poison']],
  oath_diver: ['Knotted Saint', ['fire', 'slash'], ['qi', 'thunder']],
  tutor_wen: ['The Choir Below', ['fire', 'qi'], ['pierce', 'bleed']],
} satisfies Record<keyof typeof drownedEnemies, [string, DamageType[], DamageType[]]>;

export function hasForm(id: string): id is keyof typeof forms {
  return Object.hasOwn(forms, id);
}

// Regular foes can be finished before they shed. Wen retains one third of
// his life on a huge hit, so a burst build still earns a shorter second act.
export function protectedForm(foe: EnemyRuntime) {
  return foe.tier === 'boss' && (foe.phase === 1 || (foe.archetypeId === 'cheonma' && foe.phase === 2));
}

export function afterWound(foe: EnemyRuntime, damage: number) {
  if (foe.archetypeId==='cheonma') {
    // Let burst damage carry past each threshold, never past a whole form.
    const reserve = Math.ceil(foe.maxHp * (foe.phase===1 ? .50 : foe.phase===2 ? .2 : 0));
    return Math.max(Math.min(reserve,foe.hp),foe.hp-damage);
  }
  // Keep the next moveset playable without discarding all overflow damage.
  const floor = protectedForm(foe) ? Math.ceil(foe.maxHp / (foe.archetypeId === 'tutor_wen' ? 3 : 4)) : 0;
  return Math.max(Math.min(floor, foe.hp), foe.hp - damage);
}

export function unfold(foe: EnemyRuntime, bossRatio: number) {
  if(foe.archetypeId==='cheonma')return shedHeaven(foe);
  const id = foe.archetypeId;
  if (
    !hasForm(id) ||
    foe.phase !== 1 ||
    foe.hp <= 0 ||
    foe.hp > foe.maxHp * (foe.tier === 'boss' ? bossRatio : 0.6)
  )
    return false;
  const [name, weak, resist] = forms[id];
  foe.name = name;
  foe.phase = 2;
  foe.weaknesses = [...weak];
  foe.resistances = [...resist];
  foe.nextPatternId = drownedEnemies[id].phase2Patterns[0].id;
  return true;
}

export function echoPattern(foe: EnemyRuntime, pat: EnemyAttackPattern): EnemyAttackPattern {
  if (foe.archetypeId==='cheonma') return finalVoice(foe,pat);
  if (pat.id === 'choir_roll') {
    const hits = foe.cutThread ? 2 : 4;
    return {
      ...pat,
      hits,
      isUnparryable: !foe.exposedSeal,
      interruptible: !!foe.exposedSeal,
      telegraphText: foe.exposedSeal
        ? 'The witnesses answer. Parry to silence the choir.'
        : 'Dodge all ' + hits + ' voices.',
    };
  }
  if (foe.silencedBell && ['veil_echo', 'wen_echo', 'choir_echo'].includes(pat.id)) {
    return { ...pat, hits: 2, telegraphText: 'The broken bell silences the last echo. Two hits.' };
  }
  return pat;
}
