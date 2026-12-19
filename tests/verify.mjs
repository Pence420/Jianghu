import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Vector3, Object3D, AnimationClip } from 'three';
import {
  CharacterAnimationController,
  REQUIRED_EXTERNAL_GLB_ASSETS as roster,
  REQUIRED_ANIMATION_CLIPS as clips,
} from '../src/game/assetPipeline.ts';
import { ALL_MARTIAL_ARTS, BASIC_ATTACK, createInitialPlayerState } from '../src/game/data.ts';
import {
  buildEnemyRuntime,
  drawScrolls, learnScroll, generateCombatRewards, computeEffectiveBasicAttack,
  computeDamagePreview,
  recomputePlayerStats,
  getWeaponClassDef,
} from '../src/game/rogueliteEngine.ts';
import { SkillEffects } from '../src/game/skillEffects.ts';

import { cast, samplePose, strikeBeats, timings } from '../src/game/spriteMotion.ts';
import { beatSeconds, judgeBeat, timing } from '../src/game/skillTiming.ts';
import { heroLane, lane, laneZ } from '../src/game/inkStage.ts';

// The sheet renderer must cover every encounter and keep the original damage beat.
assert.deepEqual(Object.keys(cast).sort(), Object.keys(roster).sort());
for (const art of Object.values(ALL_MARTIAL_ARTS)) {
  const beats = strikeBeats(art.animationClip);
  assert.equal(beats.length, art.hits, art.name);
  assert.equal(beats.at(-1), art.hits === 3 ? .79 :
    ['shadow_blade', 'crimson_lotus'].includes(art.id) ? .71 : .48, art.name);
}
for (const [id, look] of Object.entries(cast)) {
  const rest = samplePose(id, look.weapon, 'combat_idle', 0, 0);
  const breath = samplePose(id, look.weapon, 'combat_idle', .25, look.breath / 4);
  assert.notEqual(rest.y, breath.y, id);
  assert.equal(rest.foot, breath.foot);
  assert.equal(rest.back, breath.back);
  for (const weapon of id === 'player' ? ['jian','dao','qiang'] : [look.weapon]) {
    for (const name of roster[id].requiredClips) {
      assert(timings[name] > 0, name);
      for (let i = 0; i <= 30; i++) {
        const pose = samplePose(id, weapon, name, i / 30, timings[name] * i / 30);
        assert(Object.values(pose).every(Number.isFinite), id + ' ' + weapon + ' ' + name);
      }
    }
  }
}
console.log('Verified sprite coverage, motion and contact beats for all fighters and arts.');

// Check the stage has ordered, separate target lanes for every encounter size.
for (const count of [1, 2, 3]) {
  let previous = heroLane;
  for (let i=0;i<count;i++) {
    const fraction=lane(i,count);
    assert(fraction>previous && fraction<.96);
    assert(laneZ(fraction)<laneZ(previous)-1.2);
    previous=fraction;
  }
}
let verifiedClips = 0;
for (const { expectedPath } of Object.values(roster)) {
  const file = readFileSync('public' + expectedPath);
  assert.equal(file.toString('ascii', 0, 4), 'glTF');
  assert.equal(file.readUInt32LE(8), file.length);
  const glb = JSON.parse(file.toString('utf8', 20, 20 + file.readUInt32LE(12)));
  assert(glb.skins.length && glb.nodes.some((n) => n.name === 'WeaponMount_R'), expectedPath);
  assert(glb.images.every((i) => i.bufferView != null));
  assert(!glb.nodes.some(n => n.name === 'Portrait'));
  for (const joint of ['ThighL','ThighR','ShinL','ShinR','Mask']) {
    assert(glb.nodes.some(n => n.name === joint), expectedPath + ' missing ' + joint);
  }
  const required = new Set(clips);
  if (expectedPath.endsWith('lin_feng_swordsman.glb')) {
    const atlas = glb.images.find(image => image.name === 'moon-silk');
    assert.equal(atlas?.mimeType, 'image/jpeg');
    const view = glb.bufferViews[atlas.bufferView];
    const offset = 28 + file.readUInt32LE(12) + (view.byteOffset ?? 0);
    const jpeg = file.subarray(offset, offset + view.byteLength);
    const frame = jpeg.indexOf(Buffer.from([0xff, 0xc0]));
    assert(frame > 0, 'Missing baseline JPEG frame');
    assert.equal(jpeg.readUInt16BE(frame + 5), 4096, 'Atlas height');
    assert.equal(jpeg.readUInt16BE(frame + 7), 4096, 'Atlas width');
    const moves = Object.values(ALL_MARTIAL_ARTS).map(art => art.animationClip);
    assert.equal(new Set(moves).size, moves.length, 'Each art needs its own animation');
    for (const name of [...moves, 'dao_cleave', 'qiang_drive']) required.add(name);
  }
  verifiedClips += required.size;
  for (const name of required) {
    const anim = glb.animations.find((a) => a.name === name);
    assert(
      anim?.channels.length && anim.samplers.some((s) => glb.accessors[s.input].count > 1),
      expectedPath + name,
    );
  }
}
const actor = new CharacterAnimationController(
  new Object3D(),
  clips.map((name) => new AnimationClip(name, 1, [])),
);
actor.play('parry', 0.1, 2, true);
actor.update(0.4);
assert.equal(actor.currentClip, 'parry');
actor.update(0.11);
assert.equal(actor.currentClip, 'combat_idle');
actor.dispose();
const effects = new SkillEffects();
for (const art of Object.values(ALL_MARTIAL_ARTS)) effects.burst(art, new Vector3(), 1);
effects.tick(0.25);
assert.equal(effects.children.length, Object.keys(ALL_MARTIAL_ARTS).length);
for (const mesh of effects.children) assert(mesh.instanceMatrix.array.every(Number.isFinite));
effects.tick(1);
assert.equal(effects.children.length, 0);
effects.dispose();
const enemy = buildEnemyRuntime('bandit_swordsman', 0, 'test');
for (const [weapon, cls] of [
  ['iron_jian', 'jian'],
  ['bandit_dao', 'dao'],
  ['ashwood_qiang', 'qiang'],
]) {
  const player = createInitialPlayerState();
  player.equippedGear.weapon = weapon;
  const equipped = recomputePlayerStats(player);
  assert.equal(getWeaponClassDef(equipped).id, cls);
  const preview = computeDamagePreview(equipped, BASIC_ATTACK, enemy);
  assert(preview.maxDamage > preview.minDamage && preview.postureDamage > 0);
}
console.log(
  'Verified',
  Object.keys(roster).length,
  'rigs,',
  verifiedClips,
  'clips, animation timing,',
  Object.keys(ALL_MARTIAL_ARTS).length,
  'effects and 3 weapon classes.',
);

// A scroll is separate from loot. Filling the fourth slot must not discard
// earlier discoveries, including when the player learns the last available art.
let run = createInitialPlayerState();
const techniques = Object.keys(ALL_MARTIAL_ARTS).filter(id => id !== 'basic_slash');
for (let i = 0; i < techniques.length; ++i) {
  const hand = drawScrolls(run, () => .32);
  assert.equal(new Set(hand).size, Math.min(3, techniques.length - i));
  assert(hand.every(id => techniques.includes(id) && !run.acquiredMartialArts.includes(id)));
  const old = run.equippedMartialArts;
  const replace = i === 4 ? old[2] : undefined;
  run = learnScroll(run, hand[0], replace);
  assert.equal(run.acquiredMartialArts.length, i + 1);
  assert.equal(run.equippedMartialArts.length, Math.min(4, i + 1));
  if (i < 4) assert.equal(run.equippedMartialArts[i], hand[0]);
  if (replace) {
    assert.equal(run.equippedMartialArts[2], hand[0]);
    assert(run.acquiredMartialArts.includes(replace));
  } else if (i >= 4) assert.deepEqual(run.equippedMartialArts, old);
  assert.equal(learnScroll(run, hand[0]), run);
}
assert.equal(drawScrolls(run).length, 0);
for (const elite of [true, false]) {
  const loot = generateCombatRewards(createInitialPlayerState(), elite, () => .45);
  assert.equal(loot.length, 3);
  assert(!loot.some(r => r.martialArtId));
  if (elite) assert(loot.some(r => r.relicId));
}
for (const basicEvolution of ['none', 'flame_blade', 'blood_blade', 'frost_blade']) {
  assert.equal(computeEffectiveBasicAttack({...run, basicEvolution}).qteCount, 0);
}
assert.equal(ALL_MARTIAL_ARTS.flowing_water.qteCount, 0);
assert.deepEqual([1,1.5,2].map(beatSeconds), [.9,.76,.64]);
assert.deepEqual([.12,.55,timing.sweetStart,timing.sweetEnd,.83,.96].map(judgeBeat),
  ['miss','good','perfect','perfect','good','miss']);
console.log('Verified scroll draft, full-slot swaps, separate loot and skill timing.');

for (const [id, {weapon}] of Object.entries(cast)) {
  if (id === 'player') continue;
  const attack = weapon === 'bow' ? 'martial_arts_casting' : 'basic_sword_attack';
  const first = samplePose(id, weapon, attack, .5, 0, false, 1);
  const second = samplePose(id, weapon, attack, .5, 0, false, 2);
  assert.notDeepEqual(first, second, id + ' repeated the same pose');
}
