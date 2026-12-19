import type { BreakthroughChoice, EnemyRuntime, MartialArtDef, PlayerState } from './types';

type PathId = BreakthroughChoice['id'];
export const paths = {
  bt_expand_dantian: {
    name: 'Jade Current',
    seal: '流',
    color: '#7de3b8',
    effect: (n: number) => `Basic attacks charge your next offensive art for +${18 * n}% power.`,
  },
  bt_sharpen_intent: {
    name: 'Blade Storm',
    seal: '刃',
    color: '#ffce77',
    effect: (n: number) =>
      `Each hit after the first deals +${6 * n} posture. Perfect arts grant +${10 * n} Momentum.`,
  },
  bt_still_mirror: {
    name: 'Mirror Lake',
    seal: '鏡',
    color: '#8cd9ff',
    effect: (n: number) =>
      `Parry or use Flowing Water. Your next offensive art grants ${8 * n} shield and deals +${10 * n} posture.`,
  },
  bt_crimson_temper: {
    name: 'Ash Lotus',
    seal: '焰',
    color: '#ff9078',
    effect: (n: number) =>
      `Against a foe with a status effect, offensive arts gain +${20 * n}% power and heal ${4 * n} HP.`,
  },
};
export const linkRule = 'Switch arts to gain 12 Momentum. A basic attack breaks the link.';
export const pathRank = (p: PlayerState, id: PathId) => p.paths.filter((x) => x === id).length;
export function pathBonus(
  p: PlayerState,
  art: MartialArtDef,
  enemy?: EnemyRuntime | null,
  perfect = false,
) {
  const basic = art.id === 'basic_slash';
  const attack = !basic && !art.isDefensive;
  const link = !basic && !!p.lastArt && p.lastArt !== art.id;
  const jade = attack && p.jadeReady ? pathRank(p, 'bt_expand_dantian') : 0;
  const storm = attack ? pathRank(p, 'bt_sharpen_intent') : 0;
  const lake = attack && p.mirrorReady ? pathRank(p, 'bt_still_mirror') : 0;
  const ash = attack && enemy?.statuses.length ? pathRank(p, 'bt_crimson_temper') : 0;
  const power = 18 * jade + 20 * ash;
  const posture = 6 * storm * (art.hits - 1) + 10 * lake;
  const shield = 8 * lake,
    heal = 4 * ash;
  const momentum = (link ? 12 : 0) + (perfect ? 10 * storm : 0);
  const labels = [
    link && 'Link +12 Momentum',
    jade && `Jade +${18 * jade}%`,
    storm && art.hits > 1 && `Storm +${6 * storm * (art.hits - 1)} posture`,
    perfect && storm && `Perfect +${10 * storm} Momentum`,
    lake && `Mirror +${shield} shield / +${10 * lake} posture`,
    ash && `Ash +${20 * ash}% / +${heal} HP`,
  ]
    .filter(Boolean)
    .join(' · ');
  return { power, posture, shield, heal, momentum, labels, link };
}

// Stances can carry both charges. Repeated primers refresh, never multiply them.
export function resolvePaths(
  p: PlayerState,
  art: MartialArtDef,
  bonus: ReturnType<typeof pathBonus>,
): PlayerState {
  const basic = art.id === 'basic_slash';
  return {
    ...p,
    lastArt: basic ? null : art.id,
    jadeReady: basic ? p.paths.includes('bt_expand_dantian') : !!art.isDefensive && p.jadeReady,
    mirrorReady: basic ? p.mirrorReady : !!art.isDefensive && p.paths.includes('bt_still_mirror'),
    hp: Math.min(p.maxHp, p.hp + bonus.heal),
    shield: p.shield + bonus.shield,
  };
}
export const clearPathCharges = { lastArt: null, jadeReady: false, mirrorReady: false };
