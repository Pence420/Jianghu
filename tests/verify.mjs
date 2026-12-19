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
  computeDamagePreview,
  recomputePlayerStats,
  getWeaponClassDef,
} from '../src/game/rogueliteEngine.ts';
import { SkillEffects } from '../src/game/skillEffects.ts';

import { cast, samplePose, strikeBeats, timings } from '../src/game/spriteMotion.ts';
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
