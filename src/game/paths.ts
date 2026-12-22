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
export const openingRule =
  'Parry, dodge an unparryable attack or use Reed Hook. Your next offensive art against that foe spends the Opening for at least +12 posture. Basics and stances preserve it. Cannot stack.';
export function earnsOpening(parried: boolean, dodged: boolean, unparryable: boolean) {
  return unparryable ? dodged : parried;
}
export function openingBonus(art: MartialArtDef, enemy?: Pick<EnemyRuntime, 'opening'> | null) {
  const attack = art.id !== 'basic_slash' && !art.isDefensive;
  const spend = attack && !!enemy?.opening;
  const create = !spend && art.id === 'reed_hook';
  const posture = spend ? (art.id === 'hollow_gong' ? 36 : 12) : 0;
  const power = spend && art.id === 'cinder_fan' ? 25 : 0;
  const shield = spend && art.id === 'moon_pin' ? 14 : 0;
  const label = spend
    ? 'Opening +' + posture + ' posture' + (power ? ' / +25% power' : shield ? ' / +14 shield' : '')
    : create
      ? 'Create Opening'
      : '';
  return { spend, create, posture, power, shield, label, next: create || (!spend && !!enemy?.opening) };
}
export const linkRule =
  'Switch arts to gain 12 Momentum. Repeating the same attack art costs 20% base power. A basic resets both.';
export const threefoldRule =
  'Use three different arts. The second refunds 1 AP. The third gains +25% power and +15 posture, or +18 shield for Flowing Water. Basics preserve the sequence. Repeating an art restarts it.';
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
  // A basic recharges resources without advancing Threefold or earning another refund.
  const repeated = attack && p.lastArt === art.id;
  const restart = !basic && p.artChain.includes(art.id);
  const refund = !basic && !restart && p.artChain.length === 1 ? 1 : 0;
  const finish = !basic && !restart && p.artChain.length === 2;
  const jade = attack && p.jadeReady ? pathRank(p, 'bt_expand_dantian') : 0;
  const storm = attack ? pathRank(p, 'bt_sharpen_intent') : 0;
  const lake = attack && p.mirrorReady ? pathRank(p, 'bt_still_mirror') : 0;
  const ash = attack && enemy?.statuses.length ? pathRank(p, 'bt_crimson_temper') : 0;
  const opening = openingBonus(art, enemy);
  const power = opening.power - (repeated ? 20 : 0) + 18 * jade + 20 * ash + (finish && attack ? 25 : 0);
  const posture = opening.posture + 6 * storm * (art.hits - 1) + 10 * lake + (finish && attack ? 15 : 0);
  const shield = opening.shield + 8 * lake + (finish && art.isDefensive ? 18 : 0),
    heal = 4 * ash;
  const momentum = (link ? 12 : 0) + (perfect ? 10 * storm : 0);
  const labels = [
    opening.label,
    repeated && 'Repeat −20% base power · Switch arts or use a basic',
    refund && 'Threefold · Refund 1 AP',
    finish && (attack ? 'Threefold · +25% power / +15 posture' : 'Threefold · +18 shield'),
    restart && p.equippedMartialArts.length >= 3 && 'Threefold restarts',
    link && 'Link +12 Momentum',
    jade && `Jade +${18 * jade}%`,
    storm && art.hits > 1 && `Storm +${6 * storm * (art.hits - 1)} posture`,
    perfect && storm && `Perfect +${10 * storm} Momentum`,
    lake && `Mirror +${8 * lake} shield / +${10 * lake} posture`,
    ash && `Ash +${20 * ash}% / +${heal} HP`,
  ]
    .filter(Boolean)
    .join(' · ');
  return {
    opening,
    repeated,
    power,
    posture,
    shield,
    heal,
    momentum,
    labels,
    link,
    refund,
    finish,
    restart,
  };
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
    artChain: basic ? p.artChain : bonus.finish ? [] : bonus.restart ? [art.id] : [...p.artChain, art.id],
    ap: Math.min(p.maxAp, p.ap + bonus.refund),
    lastArt: basic ? null : art.id,
    jadeReady: basic ? p.paths.includes('bt_expand_dantian') : !!art.isDefensive && p.jadeReady,
    mirrorReady: basic ? p.mirrorReady : !!art.isDefensive && p.paths.includes('bt_still_mirror'),
    hp: Math.min(p.maxHp, p.hp + bonus.heal),
    shield: p.shield + bonus.shield,
  };
}
export const clearPathCharges = {
  lastArt: null,
  artChain: [] as const,
  jadeReady: false,
  mirrorReady: false,
};
