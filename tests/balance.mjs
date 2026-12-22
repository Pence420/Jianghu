import assert from 'node:assert/strict';
import { ALL_MARTIAL_ARTS as arts, ENEMY_TEMPLATES, CULTIVATION_RANKS } from '../src/game/data.ts';
import { afterWound, protectedForm } from '../src/game/drowned.ts';
import { campaignXp, turnPage } from '../src/game/chapters.ts';
import { pathBonus, resolvePaths } from '../src/game/paths.ts';
import {
  artPower,
  buildEnemyRuntime,
  canExecuteEnemy,
  computeDamagePreview,
  createNewRunSave,
  evaluateResonances,
  getStatusDamageTakenMultiplier,
  pickNextEnemyPattern,
  settleWound,
  strikeDamage,
} from '../src/game/rogueliteEngine.ts';

const player = createNewRunSave(1).player;
const enemy = buildEnemyRuntime('bandit_swordsman', 0, 'bandit');
const { crimson_lotus: lotus, blood_moon_flurry: flurry, basic_slash: basic } = arts;
const use = (p, art) => resolvePaths(p, art, pathBonus(p, art, enemy));
const once = use(player, lotus);
const preview = (p) => computeDamagePreview(p, lotus, enemy);
assert(preview(once).maxDamage < preview(player).maxDamage);
assert.equal(preview(use(once, basic)).maxDamage, preview(player).maxDamage);
assert.equal(preview(use(once, arts.shadow_blade)).maxDamage, preview(player).maxDamage);

// A two-AP status primer must not match an ultimate's direct damage.
// Timing remains valuable even when a critical roll fails.
const basePower = (a) => a.hits * a.powerMultiplier;
for (const a of Object.values(arts)) {
  if (a.apCost <= 2) assert(basePower(a) <= 2, a.name);
  assert(basePower(a) <= 3.25, a.name);
}
assert(basePower(arts.azure_dragon_slash) > basePower(flurry));
const hit = { perfect: 1, good: 0, critical: false };
const perfect = artPower(player, lotus, 0, 1, hit);
assert(perfect > artPower(player, lotus, 0, 1, { ...hit, perfect: 0, good: 1 }));
assert(perfect < artPower(player, lotus, 0, 1, { ...hit, critical: true }));
assert(preview(player).maxDamage < enemy.hp);
const stacked = { ...player, upgradedMartialArts: [flurry.id], momentum: 100 };
const burst = artPower(stacked, flurry, 80, 1.4, { ...hit, critical: true });
assert(burst < player.atk * basePower(flurry) * 4);
assert.equal(getStatusDamageTakenMultiplier([{ id: 'stun' }], true), 1.4);
assert.equal(getStatusDamageTakenMultiplier([], true), 1.4);
assert.equal(getStatusDamageTakenMultiplier([], false), 1);

// Armor applies once per hit. Stun and staggeredTurns describe one break.
const staggered = { ...enemy, staggeredTurns: 1, statuses: [{ id: 'stun', stacks: 1, turnsRemaining: 1 }] };
const throughArmor = 60 - enemy.def * 0.45 * 2;
assert.equal(strikeDamage(player, staggered, 60, 1, 2), Math.round(throughArmor * 1.4));
assert.equal(strikeDamage(player, staggered, 60, 1, 2, false, 8), Math.round(throughArmor * 1.4) + 8);
const fullCrit = artPower(player, lotus, 0, 1, { ...hit, critical: true });
assert.equal(preview(player).maxDamage, strikeDamage(player, enemy, fullCrit, 1, lotus.hits));
assert.equal(computeDamagePreview(player, lotus, { ...enemy, hp: 2 }).maxDamage, 2);
assert(!canExecuteEnemy(player, { ...enemy, hp: 1 }));
const dao = { ...player, equippedGear: { ...player.equippedGear, weapon: 'mountain_breaker_dao' } };
const half = { ...staggered, hp: enemy.maxHp / 2 };
assert(!canExecuteEnemy(player, half));
assert(canExecuteEnemy(dao, half));
assert.equal(settleWound(dao, half, 1, 0, true).dealt, half.hp);

let intent = 0;
const procs = [];
for (let n = 1; n <= 6; n++) {
  const result = evaluateResonances({ kind: 'parry', targetStatuses: [], swordIntent: ++intent });
  intent -= result.intentSpent;
  if (result.triggered.length) procs.push(n);
}
assert.deepEqual(procs, [2, 4, 6]);

const wounded = { ...player, hp: 50 };
assert.deepEqual(settleWound(wounded, { ...enemy, hp: 10 }, 900, 0.1), { hp: 0, dealt: 10, healed: 1 });
assert.equal(settleWound(player, enemy, 500, 0.1).healed, 0);
for (const template of Object.values(ENEMY_TEMPLATES)) {
  const foe = buildEnemyRuntime(template.id, 0, 't');
  if (template.tier !== 'boss') continue;
  assert(protectedForm(foe));
  assert(afterWound(foe, 9999) > 0);
  foe.staggeredTurns = 1;
  foe.hp = Math.floor(foe.maxHp * 0.25);
  assert(!canExecuteEnemy(player, foe));
  foe.phase = template.phase3Patterns ? 3 : 2;
  assert(canExecuteEnemy(player, foe));
  assert.equal(settleWound(player, foe, 1, 0, true).hp, 0);
}
const spear = buildEnemyRuntime('spear_disciple', 0, 'test');
assert.notEqual(pickNextEnemyPattern(spear, () => 0).id, spear.nextPatternId);
assert(
  buildEnemyRuntime('mirror_abbess', 0, 'elite', 15).maxPosture > ENEMY_TEMPLATES.mirror_abbess.maxPosture,
);

// Propagate the minimum and maximum XP along real edges. Combining the
// cheapest nodes in disconnected lanes would underestimate the minimum.
function xpBounds(map) {
  const earned = new Map();
  for (const node of map.nodes) {
    const parents = map.nodes
      .filter((n) => n.nextIds.includes(node.id))
      .map((n) => earned.get(n.id))
      .filter(Boolean);
    if (node.layer && !parents.length) continue;
    const xp = (node.encounterEnemyIds ?? []).reduce((sum, id) => sum + ENEMY_TEMPLATES[id].xpReward, 0);
    const gain = campaignXp(map, node, xp);
    earned.set(node.id, [
      gain + (node.layer ? Math.min(...parents.map((pair) => pair[0])) : 0),
      gain + (node.layer ? Math.max(...parents.map((pair) => pair[1])) : 0),
    ]);
  }
  const exits = map.nodes.filter((n) => n.layer === map.totalLayers - 1).map((n) => earned.get(n.id));
  return [Math.min(...exits.map((pair) => pair[0])), Math.max(...exits.map((pair) => pair[1]))];
}

for (let seed = 0; seed < 128; seed++) {
  for (const ferry of ['freed', 'seized']) {
    let { map } = createNewRunSave(seed);
    let min = 0,
      max = 0;
    for (const story of ['manifest', 'aftermath', 'verdict', 'ebb', null]) {
      const [low, high] = xpBounds(map);
      min += low;
      max += high;
      if (map.chapter === 1) assert(min >= CULTIVATION_RANKS[1].xpRequired);
      if (map.chapter === 2) assert(max < CULTIVATION_RANKS.at(-1).xpRequired);
      if (!story) break;
      map = turnPage({
        ...map,
        story,
        ferry,
        register: seed & 2 ? 'public' : 'erased',
        bell: 'broken',
        thread: 'cut',
      });
    }
    assert(
      min >= CULTIVATION_RANKS.at(-1).xpRequired,
      'Every route can reach the last rank before Cheonma',
    );
  }
}
console.log('Verified combat multipliers, Intent costs, drain, Execute, phase floors and campaign XP.');
