import type { AnimationClipName, EnemyArchetypeId, WeaponClass } from './types';

export type Fighter = 'player' | EnemyArchetypeId;
export type Armament = WeaponClass | 'bow' | 'knives' | 'greatsword' | 'staff' | 'fan' | 'strings';
function costume(
  weapon: Armament,
  scale: number,
  stance: number,
  breath: number,
  cloth: string,
  shade: string,
  sash: string,
  trim: string,
  hair: string,
  light: string,
) {
  return { weapon, scale, stance, breath, cloth, shade, sash, trim, hair, light };
}
export const cast = {
  player: costume('jian', 1.06, 0, 3.52, '#fffaea', '#85909e', '#234564', '#e3b972', '#151b2b', '#84ffff'),
  bandit_swordsman: costume(
    'dao',
    1.05,
    9,
    2.82,
    '#835346',
    '#402937',
    '#c22f25',
    '#ffbb69',
    '#271823',
    '#ff9046',
  ),
  spear_disciple: costume(
    'qiang',
    1.05,
    1,
    3.22,
    '#fffbe5',
    '#85b6a3',
    '#166656',
    '#ffe6a1',
    '#152733',
    '#66ffcf',
  ),
  poison_assassin: costume(
    'knives',
    1,
    17,
    2.47,
    '#70478d',
    '#462a6c',
    '#bb5994',
    '#e8c2ff',
    '#20172f',
    '#b8ff43',
  ),
  demonic_cultivator: costume(
    'dao',
    1.13,
    -5,
    4.02,
    '#44263c',
    '#211426',
    '#e01e3f',
    '#fb9168',
    '#1a1328',
    '#ff2548',
  ),
  iron_monk: costume(
    'staff',
    1.13,
    10,
    3.72,
    '#ffbd47',
    '#b34823',
    '#9f2925',
    '#ffe88a',
    '#4b2630',
    '#ffd859',
  ),
  shadow_archer: costume(
    'bow',
    1.02,
    4,
    2.47,
    '#386483',
    '#26324e',
    '#49a5af',
    '#bccfe9',
    '#151932',
    '#6efffc',
  ),
  fallen_martial_master: costume(
    'greatsword',
    1.14,
    5,
    3.72,
    '#b8a69a',
    '#5a5362',
    '#45566d',
    '#ffcd84',
    '#bac2ce',
    '#fee7bd',
  ),
  blood_blade_general: costume(
    'greatsword',
    1.16,
    4,
    2.82,
    '#b3343b',
    '#582239',
    '#e55137',
    '#ffbc54',
    '#2e1420',
    '#ff5627',
  ),
  jade_puppet_master: costume(
    'strings',
    1.09,
    -4,
    3.22,
    '#36af91',
    '#12505a',
    '#184159',
    '#ffdc81',
    '#283a51',
    '#63ffbd',
  ),
  nameless_sword_saint: costume(
    'jian',
    1.2,
    -6,
    4.52,
    '#3f4154',
    '#171829',
    '#191825',
    '#ffcc64',
    '#fffae8',
    '#fff176',
  ),
  bone_pilgrim: costume(
    'staff',
    1.08,
    13,
    2.45,
    '#ac7446',
    '#482532',
    '#952033',
    '#f5d7a2',
    '#251627',
    '#ffd991',
  ),
  mirror_abbess: costume(
    'fan',
    1.09,
    0,
    2.79,
    '#997cba',
    '#3a244a',
    '#631847',
    '#ffdfab',
    '#e1cdc8',
    '#eeaaff',
  ),
  cheonma: costume('jian', 1.16, 1, 2.04, '#4b2131', '#140d1c', '#d21423', '#ffbb59', '#fff1df', '#ff3235'),
  tide_acolyte: costume(
    'qiang',
    1.07,
    9,
    2.8,
    '#467f84',
    '#182a48',
    '#bb7253',
    '#c2faeb',
    '#233854',
    '#74ffe2',
  ),
  veil_sister: costume(
    'strings',
    1.02,
    -4,
    3.7,
    '#d7b6df',
    '#4f3469',
    '#8d4d81',
    '#f7dbbd',
    '#353458',
    '#cf9fff',
  ),
  oath_diver: costume(
    'greatsword',
    1.16,
    16,
    3.11,
    '#52364c',
    '#161a35',
    '#943443',
    '#d39c60',
    '#222239',
    '#ff7284',
  ),
  tutor_wen: costume(
    'jian',
    1.19,
    -5,
    3.72,
    '#e2d6b6',
    '#3d4b62',
    '#235965',
    '#ffbe6d',
    '#e6e4d0',
    '#74ffe2',
  ),
  hook_ferryman: costume(
    'staff',
    1.08,
    12,
    3.08,
    '#377e79',
    '#182438',
    '#db7042',
    '#ffda88',
    '#142236',
    '#79e3cb',
  ),
  salt_cutthroat: costume(
    'knives',
    0.98,
    18,
    4.15,
    '#af5836',
    '#392232',
    '#f4c185',
    '#ffcd65',
    '#261725',
    '#ffad57',
  ),
  snow_weaver: costume(
    'strings',
    1.03,
    -4,
    2.58,
    '#d2f4ff',
    '#46588a',
    '#6d5091',
    '#ebffff',
    '#2d335b',
    '#a5e6ff',
  ),
  ash_exorcist: costume(
    'fan',
    1.09,
    4,
    3.19,
    '#d39a42',
    '#4b253a',
    '#9b2324',
    '#fff3b4',
    '#462a32',
    '#ffc768',
  ),
  ink_oracle: costume(
    'staff',
    1.06,
    -5,
    2.35,
    '#634880',
    '#1b1637',
    '#d4c1ef',
    '#b178d2',
    '#ded6ee',
    '#e2aaff',
  ),
  red_headsman: costume(
    'greatsword',
    1.23,
    16,
    2.45,
    '#902134',
    '#24192d',
    '#291722',
    '#eda34b',
    '#171425',
    '#ff6549',
  ),
  court_bailiff: costume(
    'qiang',
    1.13,
    13,
    4.36,
    '#315470',
    '#121e30',
    '#984b21',
    '#fabe75',
    '#11202a',
    '#ffaa4a',
  ),
  silk_witness: costume(
    'fan',
    1.04,
    -5,
    3.15,
    '#f2e4e6',
    '#694986',
    '#53355b',
    '#ceb2fc',
    '#392346',
    '#dcb6ff',
  ),
  magistrate_yan: costume(
    'jian',
    1.23,
    -7,
    4.62,
    '#b42328',
    '#3d101f',
    '#1a1726',
    '#ffbf60',
    '#111423',
    '#ff532d',
  ),
  reed_lancer: costume(
    'qiang',
    1.06,
    9,
    3.8,
    '#57b4ac',
    '#16374a',
    '#173b36',
    '#ffdb97',
    '#172735',
    '#97ffff',
  ),
  bell_keeper: costume(
    'dao',
    1.08,
    6,
    3.1,
    '#a74935',
    '#302239',
    '#402433',
    '#ffcd81',
    '#251923',
    '#ffb657',
  ),
  abbot_shen: costume(
    'staff',
    1.24,
    -7,
    2.4,
    '#ebc9a2',
    '#57313b',
    '#942f33',
    '#ffe783',
    '#ffecdf',
    '#ff8f54',
  ),
  tide_sovereign: costume(
    'greatsword',
    1.22,
    -6,
    4.6,
    '#154361',
    '#11203d',
    '#087782',
    '#ffe19b',
    '#a1ebf4',
    '#38fbe1',
  ),
  lantern_wraith: costume(
    'strings',
    1.01,
    1,
    2.92,
    '#bc477d',
    '#421f57',
    '#67296f',
    '#ffb882',
    '#261735',
    '#ff90de',
  ),
  reef_sentinel: costume(
    'qiang',
    1.08,
    7,
    3.2,
    '#1c9ca3',
    '#133856',
    '#ad4a34',
    '#fae08f',
    '#182442',
    '#81fce2',
  ),
  crimson_empress: costume(
    'fan',
    1.16,
    -5,
    2.47,
    '#e62c57',
    '#7a123f',
    '#36122f',
    '#ffdc77',
    '#37102b',
    '#ff6780',
  ),
} satisfies Record<Fighter, ReturnType<typeof costume>>;

// Seconds on the existing combat clock. Enemy windups scrub this clock directly.
export const timings: Record<AnimationClipName, number> = {
  combat_idle: 3.517,
  forward_dash: 0.433,
  basic_sword_attack: 1.417,
  heavy_sword_attack: 0.85,
  parry: 0.45,
  dodge: 0.5,
  counterattack: 0.567,
  hit_reaction: 0.333,
  death: 1.117,
  stagger: 1.133,
  victory: 2.117,
  martial_arts_casting: 0.733,
  azure_dragon_slash: 1.083,
  blood_moon_flurry: 1.183,
  crescent_sword_qi: 0.817,
  crimson_lotus: 1.05,
  dao_cleave: 0.883,
  flowing_water: 0.883,
  heavenly_gale_thrust: 0.85,
  iron_mountain_shoulder: 0.75,
  jade_frost_needle: 0.683,
  qiang_drive: 0.717,
  shadow_blade: 0.817,
  reed_hook: 0.85,
  moon_pin: 0.96,
  hollow_gong: 1.06,
  cinder_fan: 1.23,
  solstice_thunder_arc: 1.15,
  thunder_palm: 0.75,
  venom_mist_palm: 0.917,
};
// Keep the original final contact beat (which resolves aggregate damage).
// Earlier hits cue only the sprite and impact particles.
export function strikeBeats(clip: AnimationClipName) {
  switch (clip) {
    case 'cinder_fan':
    case 'blood_moon_flurry':
      return [0.21, 0.5, 0.79];
    case 'shadow_blade':
    case 'crimson_lotus':
      return [0.29, 0.71];
    case 'solstice_thunder_arc':
    case 'venom_mist_palm':
      return [0.21, 0.48];
    default:
      return [0.48];
  }
}
export const rad = Math.PI / 180;
const smooth = (a: number, b: number, t: number) => {
  const k = Math.max(0, Math.min(1, (t - a) / (b - a)));
  return k * k * (3 - 2 * k);
};
// Local coordinates in hundredths of a world unit. Hand targets are relative to
// the pelvis, feet are in stage space. Positive blade angles point down.
export function samplePose(
  id: Fighter,
  weapon: Armament,
  clip: AnimationClipName,
  t: number,
  time: number,
  returning = false,
  strike = 1,
) {
  const { stance, breath } = cast[id];
  const wave = (time * 2 * Math.PI) / breath;
  const b = Math.sin(wave),
    swing = Math.cos(wave + 0.45);
  const tall = stance < 0,
    low = stance > 7;
  const pole = weapon === 'qiang' || weapon === 'staff';
  const bow = weapon === 'bow';
  const p = {
    x: 2 * b,
    y: -88 + stance + 2.6 * b,
    lean: 8 + stance * 1.1 + swing * 2,
    back: -46 - stance,
    foot: 33 + stance * 0.6,
    lift: 0,
    rearLift: 0,
    handX: low ? -15 : 16 + swing * 3,
    handY: -12 + b * 4,
    blade: 25 + swing * 4,
    palmX: 54 + swing * 4,
    palmY: -38 + b * 4,
    wind: b * 4,
    twist: swing * 1.5,
    glow: 0,
    head: 0,
    fade: 1,
  };
  if (pole) Object.assign(p, { handX: -9, handY: -13 + b * 3, blade: -23 + swing * 3 });
  if (weapon === 'greatsword') Object.assign(p, { handX: 25, handY: -23 + b * 3, blade: 32 + swing * 3 });
  if (weapon === 'dao') Object.assign(p, { handX: 3, blade: 24 + swing * 5 });
  if (id === 'bandit_swordsman')
    Object.assign(p, {
      handX: 12,
      handY: -7 + swing * 4,
      blade: 15 + b * 6,
      palmX: 62,
      palmY: -20 + b * 4,
      lean: 24 + 4 * b,
    });
  if (tall) Object.assign(p, { palmX: 36, palmY: -23 + 5 * swing });
  if (id === 'demonic_cultivator')
    Object.assign(p, {
      handX: 24,
      handY: -19 + swing * 4,
      blade: 39 + b * 5,
      palmX: 48,
      palmY: -54 + 5 * b,
    });
  if (id === 'blood_blade_general')
    Object.assign(p, { handX: 34, handY: -23 + b * 4, blade: -38 + 4 * swing });
  if (id === 'nameless_sword_saint')
    Object.assign(p, {
      foot: 20,
      back: -27,
      lean: -4 + swing * 2,
      handY: -7 + b * 3,
      handX: 29,
      blade: 37 + swing * 4,
    });
  if (id === 'iron_monk')
    Object.assign(p, { handX: 1, handY: -14 + b * 3, blade: -47 + swing * 4, lean: 13 + b * 3 });
  if (weapon === 'knives')
    Object.assign(p, {
      handX: -38,
      handY: -28 + b * 3,
      blade: 146 + 5 * swing,
      palmX: 69,
      palmY: -28 + 4 * b,
    });
  if (bow)
    Object.assign(p, { handX: 47, handY: -24 + b * 3, blade: 11 + swing * 4, palmX: 12, palmY: -30 });
  if (weapon === 'fan' || weapon === 'strings')
    Object.assign(p, {
      handX: 24,
      handY: -45 + b * 4,
      blade: (weapon === 'fan' ? 13 : -34) + swing * 7,
      palmY: -54 + b * 5,
      palmX: 52,
    });
  if (id === 'bone_pilgrim')
    Object.assign(p, {
      lean: 23 + 4 * b,
      handX: 47,
      handY: -42 + 6 * b,
      blade: -69 + 4 * swing,
      palmY: -16,
    });
  if (id === 'mirror_abbess')
    Object.assign(p, {
      y: -91 + 5 * b,
      handX: 38 + 5 * swing,
      handY: -65 + 4 * b,
      blade: -27 + 6 * b,
      palmY: -46,
      palmX: 54,
    });
  if (id === 'cheonma')
    Object.assign(p, {
      y: -97 + 4 * b,
      lean: -4 + 3 * swing,
      handX: 31 + 4 * swing,
      handY: -18 + 5 * b,
      blade: 35 + 6 * swing,
      palmY: -64 + 6 * b,
      palmX: 43,
      wind: 32 + 12 * b,
    });
  if (id === 'tide_acolyte')
    Object.assign(p, { handX: 0, handY: -18 + 4 * b, blade: -14 + swing * 4, lean: 17 });
  if (id === 'veil_sister')
    Object.assign(p, {
      y: -94 + 6 * b,
      handY: -59 + 5 * b,
      blade: 17 * swing,
      palmX: 48,
      palmY: -42,
      wind: 20 + 8 * b,
    });
  if (id === 'oath_diver')
    Object.assign(p, { handX: 32, handY: -29 + 4 * b, blade: 41 + 3 * swing, lean: 21, foot: 55 });
  if (id === 'tutor_wen')
    Object.assign(p, {
      handX: -33,
      handY: -6 + 3 * b,
      blade: 163 + 5 * swing,
      lean: -2,
      palmX: 46,
      palmY: -39 - 7 * b,
      wind: 19 + 6 * b,
    });
  if (id === 'hook_ferryman')
    Object.assign(p, {
      handX: 9,
      handY: -40 + 3 * b,
      blade: -58 + 3 * swing,
      palmX: 43,
      palmY: -28,
      foot: 48,
    });
  if (id === 'salt_cutthroat')
    Object.assign(p, {
      y: p.y + 13,
      handX: -21,
      handY: -13 - 4 * b,
      blade: 23 + swing * 8,
      palmX: 55,
      palmY: -32 + 5 * b,
      foot: 58,
    });
  if (id === 'snow_weaver')
    Object.assign(p, {
      handX: 29,
      handY: -61 + 6 * b,
      blade: 11 * swing,
      palmX: 51,
      palmY: -12 - 5 * b,
      wind: 20 + 5 * b,
    });
  if (id === 'ash_exorcist')
    Object.assign(p, { handX: 28, handY: -57 + 4 * b, blade: -23 + 9 * swing, palmX: -8, palmY: -10 });
  if (id === 'ink_oracle')
    Object.assign(p, {
      handX: 23,
      handY: -18 + 3 * b,
      blade: -82 + 4 * swing,
      palmX: 51,
      palmY: -48 + 7 * b,
      wind: 19 + 6 * swing,
    });
  if (id === 'red_headsman')
    Object.assign(p, {
      handX: 28,
      handY: -48 + 3 * b,
      blade: -158 + 2 * swing,
      foot: 56,
      palmX: 52,
      palmY: -32,
    });
  if (id === 'court_bailiff')
    Object.assign(p, {
      handX: -14,
      handY: -18 + 3 * b,
      lean: 15,
      blade: -35 + 3 * swing,
      foot: 55,
      palmY: -44,
    });
  if (id === 'silk_witness')
    Object.assign(p, {
      handX: 24,
      handY: -65 + 5 * swing,
      blade: -29 + 6 * b,
      lean: -6,
      palmX: 41,
      palmY: -16,
      wind: 22 + 9 * b,
    });
  if (id === 'magistrate_yan')
    Object.assign(p, {
      handX: 39,
      handY: -20 + b * 2,
      blade: 24 + swing * 5,
      lean: -3,
      palmX: 12,
      palmY: -60,
      foot: 37,
      wind: 19 + 5 * swing,
    });
  if (id === 'abbot_shen')
    Object.assign(p, {
      handX: 36,
      handY: -28 + b * 3,
      blade: -82 + 3 * swing,
      palmY: -62 + b * 4,
      lean: -5,
      wind: 14 + swing * 5,
    });
  if (id === 'bell_keeper')
    Object.assign(p, {
      handX: 27,
      handY: -36 + b * 3,
      blade: 42 + swing * 8,
      palmX: -12,
      lean: 10 + 3 * b,
    });
  if (id === 'reed_lancer')
    Object.assign(p, { handX: -24, handY: -22 + b * 3, blade: -14 + 6 * swing, foot: 51 });
  if (id === 'reef_sentinel')
    Object.assign(p, { handX: -26, handY: -21, blade: -38 + 3 * swing, palmY: -51 });
  if (id === 'lantern_wraith')
    Object.assign(p, {
      y: -97 + 5 * b,
      handX: 46,
      handY: -57 + 5 * swing,
      palmX: -20,
      wind: 18 + 8 * swing,
      lean: -3,
    });
  if (id === 'tide_sovereign')
    Object.assign(p, {
      handX: 28,
      handY: -18 + 3 * b,
      blade: 38 + 3 * swing,
      lean: -2,
      back: -59,
      foot: 47,
    });
  type Pose = typeof p;
  const blend = (amount: number, values: Partial<Pose>) => {
    for (const key of Object.keys(values) as (keyof Pose)[]) p[key] += (values[key]! - p[key]) * amount;
  };
  const peak = Math.sin(Math.PI * t);
  const contact =
    clip === 'heavy_sword_attack' ? 0.56 : clip === 'counterattack' ? 0.38 : id === 'player' ? 0.48 : 0.5;
  const castSpell =
    clip === 'martial_arts_casting' || clip.includes('palm') || clip === 'jade_frost_needle';
  switch (clip) {
    case 'combat_idle':
      if (weapon === 'fan') Object.assign(p, { handX: 33, handY: -28 + b * 4 });
      p.head = 1.8 * Math.sin(wave - 0.65);
      p.palmX += 2 * Math.sin(wave + 0.9);
      p.lean += 0.75 * Math.sin(2 * wave - 0.3);
      p.x += 1.8 * Math.sin(wave - 0.7);
      break;
    case 'death':
      blend(smooth(0, 0.72, t), {
        y: -23,
        x: -13,
        lean: 83,
        handX: 32,
        handY: 13,
        blade: 3,
        palmX: 67,
        palmY: 14,
        head: 30,
        fade: 0,
      });
      break;
    case 'stagger':
      blend(1, {
        y: -53 + b * 4,
        lean: 45 + b * 6,
        handX: 21,
        handY: 22,
        blade: 16,
        head: 26,
        palmX: 57,
        palmY: 17,
      });
      break;
    case 'hit_reaction':
      blend(Math.sin(Math.PI * Math.sqrt(t)), {
        x: -18,
        lean: -27,
        head: -16,
        blade: 53,
        handX: -22,
        handY: -11,
        palmY: -21,
        wind: 19,
      });
      break;
    case 'forward_dash':
      blend(1, {
        lean: returning ? -10 - 12 * peak : 25 + 21 * peak,
        x: returning ? -11 : 15,
        y: -67 - 12 * peak,
        handX: returning ? 32 : -19,
        handY: -21,
        blade: returning ? -24 + 23 * peak : -203 + 13 * peak,
        back: -42 - 20 * peak,
        foot: 32 + 23 * peak,
        rearLift: 25 * peak,
        lift: 14 * peak,
        wind: returning ? -21 : 42,
      });
      break;
    case 'victory':
      blend(0.92 + 0.08 * b, {
        lean: -6,
        blade: -84,
        handX: 36,
        handY: -62,
        palmX: -8,
        palmY: -7,
        head: -14,
      });
      break;
    case 'dodge':
      blend(peak, {
        lean: -42,
        x: -19,
        y: -55,
        lift: 27,
        back: -54,
        handY: -26,
        blade: -14,
        palmY: -60,
        wind: -23,
      });
      break;
    case 'parry':
      blend(Math.min(1, peak * 2.6), {
        x: -6,
        y: -72,
        lean: 19,
        blade: -67,
        handX: 42,
        handY: -30,
        palmX: 49,
        palmY: -49,
        glow: 1,
      });
      break;
    case 'flowing_water':
      blend(peak, {
        x: -6 + 8 * Math.sin(t * 2 * Math.PI),
        y: -73 - 12 * t,
        lean: -8,
        handX: 38,
        handY: -61 + 22 * Math.sin(t * 6.28),
        blade: -120 + 180 * t,
        palmX: 43 + 10 * Math.cos(t * 2 * Math.PI),
        palmY: -30 - 25 * Math.sin(t * 2 * Math.PI),
        glow: 1,
        wind: 30,
      });
      break;
    default: {
      const strikes = id === 'player' ? strikeBeats(clip) : [contact];
      const triple = strikes.length === 3;
      const double = strikes.length === 2;
      const thrust =
        clip === 'heavenly_gale_thrust' ||
        clip === 'qiang_drive' ||
        (pole && clip === 'basic_sword_attack');
      const leap = clip === 'azure_dragon_slash' || clip === 'solstice_thunder_arc';
      const shoulder = clip === 'iron_mountain_shoulder';
      const heavy = clip === 'dao_cleave' || clip === 'heavy_sword_attack' || weapon === 'greatsword';
      const end = strikes[strikes.length - 1];
      const recover = 1 - smooth(end + 0.1, 1, t);
      const aim = smooth(0, strikes[0] * 0.58, t) * recover;
      const draw: Partial<Pose> = {
        lean: -18,
        x: -14,
        y: -79,
        handX: -16,
        handY: -67,
        blade: heavy ? -148 : -118,
        palmX: 41,
        palmY: -37,
        wind: 12,
      };
      if (thrust || shoulder || castSpell)
        Object.assign(draw, {
          lean: 23,
          handX: -32,
          handY: -17,
          blade: thrust ? -9 : 157,
          palmX: 24,
          palmY: -32,
          y: -65,
        });
      if (bow) Object.assign(draw, { handX: 43, handY: -53, blade: 0, palmX: -20, palmY: -54, lean: -8 });
      blend(aim, draw);
      const release = bow || castSpell ? 0.49 : strikes[0];
      const push = smooth(release - 0.16, release + 0.03, t) * recover;
      blend(push, {
        x: shoulder ? 47 : thrust ? 38 : 25,
        lean: shoulder ? 61 : thrust ? 37 : 26,
        foot: 64,
        y: clip === 'shadow_blade' ? -52 : -70,
        wind: 41,
        palmX: -29,
        palmY: -28,
        handX: thrust ? 63 : 55,
        handY: thrust ? -38 : -33,
        blade: 0,
      });
      if (shoulder) blend(push, { handX: 21, handY: -53, blade: 169, palmX: 25, palmY: -51 });
      else if (bow) blend(push, { handX: 64, handY: -54, palmX: 21, palmY: -54, blade: 0, lean: 10, x: 7 });
      else if (castSpell) {
        const high = clip === 'jade_frost_needle',
          mist = clip === 'venom_mist_palm';
        blend(push, {
          palmX: 74,
          palmY: high ? -61 : mist ? -21 : -42,
          handX: mist ? 43 : -23,
          handY: mist ? -46 : -16,
          blade: 152,
          glow: 1,
          lean: high ? 8 : 34,
        });
        p.glow = Math.max(p.glow, aim * 0.65);
        if (mist) {
          const first = smooth(0.07, 0.21, t) * (1 - smooth(0.21, 0.36, t));
          blend(first, { x: 19, lean: 32, palmX: 73, palmY: -48, glow: 1, blade: 164, wind: 25 });
        }
      } else if (!thrust) {
        strikes.forEach((beat, i) => {
          const dir =
            (i % 2 ? -1 : 1) * (clip === 'crescent_sword_qi' || clip === 'crimson_lotus' ? -1 : 1);
          const span = triple || clip === 'solstice_thunder_arc' ? 0.118 : double ? 0.16 : 0.2;
          const f = smooth(beat - span, beat + span, t);
          const arc = Math.sin((f - 0.5) * Math.PI);
          blend(smooth(beat - span, beat - 0.025, t) * recover, {
            handX: 62 - 38 * arc * arc,
            handY: -39 + dir * arc * 39,
            blade: dir * arc * (heavy ? 88 : 72),
            y: -73 + dir * arc * 10,
            lean: 25 + dir * arc * 16,
            wind: 36 - arc * 8,
          });
        });
      }
      // Different silhouettes telegraph the same combat beat without moving the
      // parry window. Keep the open hand on the casting side for projectiles.
      if (weapon === 'fan') {
        blend(aim * (1 - push), { lean: -8, handX: -8, handY: -77, blade: -95, wind: 26 });
        blend(push, { handX: 65, handY: -46, blade: 24, lean: 15, glow: 1, palmX: 17, palmY: -15 });
      }
      if (weapon === 'strings') {
        blend(aim * (1 - push), { lean: -7, handX: 25, handY: -88, blade: 0, glow: 0.7 });
        blend(push, { handX: 63, handY: -57, blade: 7, lean: 29, palmX: 39, palmY: -40, glow: 1 });
      }
      if (id === 'nameless_sword_saint') {
        blend(aim * (1 - push), {
          lean: -8,
          handX: 15,
          handY: -43,
          blade: -94,
          palmX: 22,
          palmY: -73,
          glow: 0.7,
        });
        if (!castSpell) blend(push, { lean: 15, wind: 48, glow: 0.83 });
      }
      if (id === 'demonic_cultivator' && castSpell) {
        blend(aim * (1 - push), { palmY: -74, palmX: 42, handX: 18, blade: 45, lean: -9, glow: 1 });
        blend(push, { handX: 5, handY: -11, blade: 37, lean: 26, wind: 46 });
      }
      // Weight transfer precedes the weapon. The finishing foot lands on
      // contact, while the rear heel releases during follow-through.
      const load = aim * (1 - push);
      const lunge = smooth(release - 0.18, release, t) * (1 - smooth(end + 0.07, 1, t));
      const trailing = smooth(release - 0.055, release + 0.1, t) * recover;
      p.lift += 12 * Math.sin(Math.PI * smooth(release - 0.21, release, t));
      p.rearLift += 6 * trailing;
      p.twist += -10 * load + 9 * lunge;
      p.head -= p.lean * 0.14 * aim;
      if (id === 'bandit_swordsman') {
        // A low draw across the hips and a rising cut.
        blend(load, { x: -21, handX: -23, handY: 3, blade: 40, lean: 18, y: -64, palmX: 50 });
        blend(lunge, {
          handX: 62,
          handY: -33 - 28 * trailing,
          blade: 37 - 92 * trailing,
          lean: 36,
          y: -69,
          palmX: -32,
          palmY: -19,
        });
      } else if (id === 'spear_disciple') {
        blend(load, { handX: -32, handY: -16, blade: -13, lean: -4, y: -75 });
        blend(lunge, {
          x: 39,
          foot: 78,
          handX: 44,
          handY: -37,
          blade: heavy ? -8 + 12 * trailing : 0,
          lean: 36,
          y: -61,
          wind: 46,
        });
      } else if (id === 'poison_assassin') {
        blend(load, { x: -11, lean: 41, handX: -35, handY: -4, blade: 162, y: -52 });
        blend(lunge, {
          x: 43,
          y: -49,
          foot: 79,
          handX: 67,
          handY: -43,
          blade: -12,
          lean: 47,
          palmX: 58 - 70 * trailing,
          palmY: -51,
          wind: 51,
        });
      } else if (id === 'iron_monk') {
        blend(load, {
          x: -12,
          lean: -8,
          blade: -110,
          handX: 15,
          handY: -68,
          foot: 41,
          lift: 33,
          palmY: -18,
        });
        blend(lunge, {
          x: 15,
          y: -63,
          lean: 29,
          handX: 25,
          handY: -49,
          blade: -43 + 74 * trailing,
          foot: 64,
          wind: 35,
        });
      } else if (id === 'fallen_martial_master') {
        blend(load, { handX: -16, handY: -86, blade: -137, lean: -23, x: -11 });
        blend(lunge, {
          x: 22,
          handX: 53,
          handY: -57 + 36 * trailing,
          blade: -30 + 53 * trailing,
          lean: 22 + 24 * trailing,
          y: -67,
          wind: 42,
        });
      } else if (id === 'blood_blade_general') {
        blend(load, { handX: -42, handY: -22, blade: -172, lean: 4, palmX: 34, palmY: -60 });
        blend(lunge, {
          handX: 67,
          handY: -26,
          lean: 38,
          blade: -21 + 42 * trailing,
          palmX: -30,
          palmY: -6,
          x: 26,
          y: -58,
        });
      } else if (id === 'shadow_archer') {
        p.y -= 13 * load;
        p.x -= 8 * trailing;
        p.lean -= 14 * trailing;
        p.blade -= 6 * trailing;
      } else if (id === 'bone_pilgrim') {
        blend(load, { x: -14, lean: -27, blade: -127, handY: -83 });
        blend(lunge, { x: 24, lean: 43, blade: 21 - 27 * trailing, handX: 64, handY: -40, foot: 66 });
      } else if (id === 'mirror_abbess') {
        blend(load, { lean: -22, handY: -80, palmY: -33, blade: -82 });
        blend(lunge, {
          lean: 24,
          handX: 63,
          handY: -49,
          blade: 34 - 60 * trailing,
          palmY: -91,
          wind: 52,
          lift: 20,
        });
      } else if (id === 'cheonma') {
        blend(load, { lean: -28, y: -111, blade: -115, handX: -19, handY: -84, palmY: -100, wind: 55 });
        blend(lunge, {
          lean: 34,
          x: 20,
          y: -74,
          handX: 66,
          handY: -41,
          blade: -21 + 55 * trailing,
          palmY: -16,
          wind: 80,
          glow: 1,
          foot: 69,
        });
      } else if (id === 'tide_acolyte') {
        blend(load, { x: -18, y: -56, handX: -33, handY: -14, blade: 21, lean: 15 });
        blend(lunge, { x: 26, lean: 47, handX: 62, handY: -28, blade: -12 + 24 * trailing, foot: 79 });
      } else if (id === 'veil_sister') {
        blend(load, { lean: -24, handY: -91, blade: -56, palmY: -79 });
        blend(lunge, { handX: 58, handY: -53, palmX: -25, lean: 16, lift: 32, wind: 56, glow: 1 });
      } else if (id === 'oath_diver') {
        blend(load, { handY: -91, handX: 11, blade: -121, lean: -13, lift: 22 });
        blend(lunge, {
          x: 22,
          y: -56,
          handX: 61,
          handY: -49 + 49 * trailing,
          blade: -36 + 71 * trailing,
          foot: 69,
          lean: 40,
        });
      } else if (id === 'tutor_wen') {
        blend(load, {
          x: -18,
          lean: -14,
          handX: -28,
          handY: -67,
          blade: -163,
          palmX: 17,
          palmY: -66,
          lift: 26,
        });
        blend(lunge, {
          x: 19,
          lean: 26,
          handX: 63,
          handY: -49 + 17 * trailing,
          blade: -34 + 56 * trailing,
          foot: 58,
          wind: 60,
          palmX: 41,
          glow: 1,
        });
      } else if (id === 'hook_ferryman') {
        blend(load, { x: -18, handX: -23, handY: -11, blade: 28, lean: 18, y: -54 });
        blend(lunge, {
          x: 22,
          handX: 59 - 34 * trailing,
          handY: -16,
          blade: -33 * trailing,
          lean: 39 - 25 * trailing,
          foot: 68,
        });
      } else if (id === 'salt_cutthroat') {
        blend(load, { y: -47, lean: 7, blade: 135, palmY: -68, handX: -24 });
        blend(lunge, {
          x: 32,
          lean: 48,
          y: -51,
          handX: 66,
          handY: -31,
          blade: -9,
          palmX: -33,
          foot: 72,
          wind: 40,
        });
      } else if (id === 'snow_weaver') {
        blend(load, { handX: 17, handY: -81, palmY: -73, lean: -19 });
        blend(lunge, { handX: 60, palmX: -22, palmY: -6, twist: 22, wind: 53, lift: 23, glow: 1 });
      } else if (id === 'ash_exorcist') {
        blend(load, { handX: -25, handY: -67, blade: -135, palmX: 41, palmY: -64, lean: 3 });
        blend(lunge, {
          handX: 61,
          handY: -41,
          blade: -34 + 75 * trailing,
          lean: 34,
          rearLift: 19,
          glow: 1,
        });
      } else if (id === 'ink_oracle') {
        blend(load, { lean: -23, handX: 11, handY: -76, blade: -118, palmY: -71 });
        blend(lunge, {
          lean: 14,
          handX: 52,
          handY: -70 + 44 * trailing,
          blade: -25 + 47 * trailing,
          wind: 46,
          glow: 1,
        });
      } else if (id === 'red_headsman') {
        blend(load, { handX: -10, handY: -98, palmX: 3, palmY: -83, blade: -129, lean: -18, lift: 34 });
        blend(lunge, {
          x: 20,
          y: -58,
          lean: 39,
          handX: 56,
          handY: -59 + 50 * trailing,
          blade: -28 + 57 * trailing,
          foot: 76,
          wind: 50,
        });
      } else if (id === 'court_bailiff') {
        blend(load, {
          x: -26,
          handX: -35,
          handY: heavy ? 2 : -41,
          blade: heavy ? 19 : -15,
          y: -55,
          lean: 12,
          foot: 54,
        });
        blend(lunge, {
          x: 36,
          handX: 46,
          handY: heavy ? 6 : -32,
          blade: heavy ? -40 * trailing : -2,
          foot: 75,
          lean: 43,
          wind: 52,
        });
      } else if (id === 'silk_witness') {
        p.lift += 21 * aim;
        blend(load, { handX: -22, handY: -74, blade: -105, palmY: -42, lean: -18, wind: 24 });
        blend(lunge, {
          x: castSpell ? 0 : 24,
          handX: 67,
          handY: -54 + 19 * trailing,
          blade: -8 + 54 * trailing,
          palmX: -39,
          lean: 26,
          glow: 1,
          wind: 52,
        });
      } else if (id === 'magistrate_yan') {
        blend(load, {
          x: -14,
          y: -67,
          handX: heavy ? -29 : 6,
          handY: heavy ? -88 : -58,
          blade: heavy ? -146 : -98,
          palmX: 45,
          palmY: -37,
          lean: -13,
          wind: 25,
        });
        blend(lunge, {
          x: castSpell ? 4 : 35,
          foot: 62,
          handX: 61,
          handY: -53 + 23 * trailing,
          blade: castSpell ? -13 : heavy ? -44 + 76 * trailing : -12 + 29 * trailing,
          palmX: -15,
          lean: 32,
          glow: 1,
          wind: 54,
        });
      } else if (id === 'reed_lancer') {
        blend(load, {
          x: -22,
          handX: -38,
          blade: heavy ? -69 : 8,
          lean: heavy ? -4 : 20,
          y: heavy ? -60 : -81,
          rearLift: heavy ? 0 : 19,
          foot: 58,
        });
        blend(lunge, {
          x: 48,
          handX: 57,
          handY: -28,
          blade: heavy ? -40 + 75 * trailing : -5,
          foot: 76,
          lean: 42,
          wind: 49,
        });
      } else if (id === 'bell_keeper') {
        blend(load, { handX: -13, handY: -79, blade: heavy ? -112 : -73, lean: -13, y: -91 });
        blend(lunge, {
          handX: 59,
          handY: -32,
          blade: -49 + 98 * trailing,
          twist: 15,
          lean: 32,
          x: 23,
          wind: 44,
          glow: 1,
        });
      } else if (id === 'abbot_shen') {
        blend(load, { handX: -25, handY: -55, blade: -112, palmX: 31, palmY: -74, lean: -17, wind: 24 });
        blend(lunge, {
          handX: castSpell ? 3 : 52,
          handY: -37,
          palmX: 69,
          palmY: -42,
          blade: castSpell ? -90 : -51 + 69 * trailing,
          lean: 23,
          wind: 55,
          glow: 1,
          x: 25,
        });
        p.y -= 12 * aim;
      } else if (id === 'reef_sentinel') {
        blend(load, { x: -13, lean: 10, blade: heavy ? -102 : 14, handX: -33, handY: -24, y: -65 });
        blend(lunge, {
          x: 37,
          foot: 69,
          handX: 49,
          handY: -31,
          blade: heavy ? -32 + 55 * trailing : -6,
          lean: 39,
          wind: 44,
        });
      } else if (id === 'lantern_wraith') {
        p.lift += 32 * aim;
        p.rearLift += 19 * aim;
        p.y -= 25 * aim;
        blend(load, { handY: -84, handX: -18, blade: -71, lean: -16 });
        blend(lunge, { handX: 60, handY: -56, palmX: 49, palmY: -22, blade: 12, wind: 47, glow: 1 });
      } else if (id === 'tide_sovereign') {
        blend(load, { x: -22, lean: -18, handX: -18, handY: -86, blade: -126, foot: 50, wind: 21 });
        blend(lunge, {
          x: 32,
          handX: 60,
          handY: castSpell ? -74 : -44,
          blade: castSpell ? -50 : -25 + 60 * trailing,
          lean: castSpell ? 10 : 42,
          wind: 52,
          glow: 1,
          foot: 79,
        });
        p.y += 18 * trailing;
      } else if (id === 'jade_puppet_master') {
        p.handY -= 30 * load;
        p.palmY -= 41 * trailing;
        p.twist -= 14 * trailing;
        p.glow = aim;
      } else if (id === 'crimson_empress') {
        p.blade += 36 * trailing - 36 * load;
        p.handY -= 18 * trailing;
        p.lift += 26 * load;
        p.y -= 15 * aim;
      } else if (id === 'nameless_sword_saint') {
        p.y -= 21 * aim;
        p.rearLift += 24 * aim;
        p.lift += 33 * aim;
        p.wind += 15 * aim;
      } else if (id === 'demonic_cultivator') {
        p.y -= 24 * load;
        p.lift += 32 * load;
        p.rearLift += 24 * load;
        p.blade += 22 * trailing;
      } else if (clip === 'dao_cleave') {
        p.y += 14 * trailing;
        p.lean += 9 * trailing;
        p.foot += 9 * trailing;
      } else if (clip === 'azure_dragon_slash') {
        // Coil both arms back, then open into the descending cut.
        blend(load, { handX: -21, handY: -86, palmX: 14, palmY: -76, blade: -146, lean: -27 });
        p.twist += 16 * peak;
        p.foot += 18 * trailing;
        p.x += 14 * trailing;
        p.wind += 20 * peak;
      } else if (clip === 'reed_hook') {
        blend(load, { x: -8, y: -51, blade: 36, handY: -5, palmY: -66 });
        blend(lunge, {
          foot: 64,
          y: -59,
          lean: 32,
          handX: 66 - 45 * trailing,
          handY: -25,
          blade: -45 * trailing,
          twist: 12,
        });
      } else if (clip === 'cinder_fan') {
        p.palmX += 17 * aim;
        p.palmY -= (21 + 24 * Math.cos(t * Math.PI * 6)) * aim;
        p.twist += 17 * Math.sin(t * Math.PI * 6) * aim;
        p.glow = Math.max(p.glow, aim);
      } else if (clip === 'moon_pin') {
        blend(load, { palmX: 6, palmY: -85, handX: 47, handY: -48, blade: -43, lean: -12 });
        blend(lunge, { palmX: 70, palmY: -53, handX: -30, blade: 146, lift: 26, lean: 13, glow: 1 });
      } else if (clip === 'hollow_gong') {
        blend(load, { handX: -15, blade: 148, palmX: 7, palmY: -49, y: -52, lean: -15 });
        blend(lunge, {
          palmX: 72,
          palmY: -39,
          handX: -15,
          blade: 165,
          foot: 72,
          y: -65,
          lean: 37,
          wind: 55,
          glow: 1,
        });
      } else if (clip === 'solstice_thunder_arc') {
        p.palmY -= 35 * load;
        p.blade -= 31 * load;
        p.x += 13 * Math.sin(4 * Math.PI * t) * aim;
        p.twist -= 16 * Math.cos(4 * Math.PI * t) * aim;
        p.glow = Math.max(p.glow, aim);
      } else if (clip === 'jade_frost_needle') {
        blend(load, { handX: -29, handY: -39, palmX: 14, palmY: -69, blade: 164, lean: -8 });
        p.lift += 32 * load;
        p.rearLift += 8 * push;
        p.head -= 4 * aim;
      } else if (clip === 'thunder_palm') {
        blend(load, { handX: -10, handY: -21, blade: 159, palmX: 17, palmY: -36, lean: -4, y: -68 });
        p.x += 14 * lunge;
        p.lean += 9 * trailing;
        p.rearLift += 15 * lunge;
        p.foot += 14 * lunge;
      } else if (clip === 'crescent_sword_qi') {
        p.palmY -= 40 * load;
        p.y += 15 * load;
        p.y -= 13 * trailing;
        p.rearLift += 20 * trailing;
        p.blade -= 32 * trailing;
        p.glow = aim;
      } else if (clip === 'shadow_blade') {
        p.y += 13 * load;
        p.twist += 16 * Math.sin(t * 4 * Math.PI);
        p.fade = 1 - 0.52 * Math.sin(Math.PI * t) ** 2;
        p.x += 15 * push;
      } else if (clip === 'venom_mist_palm') {
        p.twist += 13 * Math.sin(4 * Math.PI * t) * aim;
        p.y += 12 * trailing;
        p.x += 9 * push;
      } else if (clip === 'heavenly_gale_thrust') {
        p.lean -= 17 * load;
        p.x -= 8 * load;
        p.foot += 14 * push;
        p.back -= 9 * push;
      } else if (clip === 'iron_mountain_shoulder') {
        p.lean += 14 * load;
        p.y += 8 * aim;
        p.foot += 15 * lunge;
        p.twist += 16 * push;
      } else if (clip === 'crimson_lotus') {
        p.lift += 30 * Math.sin(Math.PI * t) ** 4;
        p.rearLift += 18 * lunge;
        p.y -= 16 * lunge;
        p.glow = aim;
        p.twist += 11 * Math.sin(4 * Math.PI * t);
      } else if (clip === 'blood_moon_flurry') {
        p.foot += 12 * trailing;
        p.twist += 12 * Math.sin(t * 6 * Math.PI) * aim;
        p.x += 10 * Math.sin(t * 6 * Math.PI - 0.6) * aim;
        p.y += 8 * Math.cos(t * 6 * Math.PI) * aim;
      }
      // Repeated beats keep the same parry clock. Alternate the cut, then
      // add a deeper step on the third beat instead of replaying the opener.
      if (id !== 'player') {
        const reverse = strike % 2 === 0;
        if (clip === 'heavy_sword_attack') {
          p.y += 12 * load;
          p.lean -= 10 * load;
          p.handY -= 14 * load;
          p.wind += 14 * trailing;
        }
        if (reverse && !castSpell) {
          if (weapon === 'knives') {
            blend(lunge, { palmX: 74, palmY: -36, handX: -16, handY: -14, blade: 154, lean: 40 });
          } else {
            p.handY -= 14 * lunge;
            p.blade += (pole ? 17 : 67) * load - (pole ? 5 : 32) * trailing;
            p.twist -= 16 * aim;
          }
        } else if (reverse) {
          p.handY -= 15 * aim;
          p.palmY += 15 * aim;
          p.y += 11 * aim;
        }
        if (strike >= 3) {
          p.foot += 12 * lunge;
          p.x += 9 * lunge;
          p.glow = Math.max(aim * 0.8, p.glow);
        }
      }
      if (leap) {
        const air = Math.sin(Math.PI * Math.min(1, t / 0.74)) ** 2;
        p.y -= 43 * air;
        p.lift += 69 * air;
        p.rearLift += 46 * air;
        p.lean -= 16 * air;
        p.glow = Math.max(p.glow, air);
      }
      if (clip === 'shadow_blade') {
        p.y += 14 * push;
        p.wind += 17 * push;
      }
      if (clip === 'heavenly_gale_thrust') {
        p.lift = 22 * peak;
        p.glow = peak;
      }
      break;
    }
  }
  // Lift the wrist as the blade passes the floor. Clamping its angle on
  // either side of vertical would flip the tip during a reverse cut.
  const length =
    weapon === 'qiang'
      ? 142
      : weapon === 'greatsword'
        ? 110
        : weapon === 'knives'
          ? 47
          : weapon === 'bow'
            ? 35
            : 98;
  const reach = Math.sin(p.blade * rad) * length;
  p.handY = Math.min(p.handY, -p.y - reach - 3);
  if (weapon === 'greatsword') {
    p.palmX = p.handX - 16 * Math.cos(p.blade * rad);
    p.palmY = p.handY - 16 * Math.sin(p.blade * rad);
  }
  // A pole slides through the guide hand as the leading arm extends.
  if (pole && !castSpell) {
    const guide = Math.min(45, Math.max(11, 75 - p.handX));
    p.palmX = p.handX + Math.cos(p.blade * rad) * guide;
    p.palmY = p.handY + Math.sin(p.blade * rad) * guide;
  }
  return p;
}
