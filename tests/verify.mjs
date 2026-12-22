import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Vector3, Object3D, AnimationClip } from 'three';
import {
  CharacterAnimationController,
  REQUIRED_EXTERNAL_GLB_ASSETS as roster,
  REQUIRED_ANIMATION_CLIPS as clips,
} from '../src/game/assetPipeline.ts';
import { ALL_MARTIAL_ARTS, BASIC_ATTACK, ENEMY_TEMPLATES, createInitialPlayerState } from '../src/game/data.ts';
import {
  buildEnemyRuntime,
  drawScrolls, learnScroll, generateCombatRewards, computeEffectiveBasicAttack,
  computeDamagePreview,
  recomputePlayerStats,
  getWeaponClassDef,
} from '../src/game/rogueliteEngine.ts';
import { SkillEffects } from '../src/game/skillEffects.ts';

import { summitEnemies, maForms, endings, endingFor, aftermath, practicePatterns, practicePhase } from '../src/game/lastHeaven.ts';
import { drownedEnemies, afterWound, unfold, forms } from '../src/game/drowned.ts';
import { riverEnemies, riverArts } from '../src/game/riverSects.ts';
import { cast, samplePose, strikeBeats, timings } from '../src/game/spriteMotion.ts';
import { beatSeconds, judgeBeat, timing } from '../src/game/skillTiming.ts';
import { heroLane, lane, laneZ } from '../src/game/inkStage.ts';

// The sheet renderer must cover every encounter and keep the original damage beat.
assert.deepEqual(Object.keys(cast).sort(), ['player', ...Object.keys(ENEMY_TEMPLATES)].sort());
assert.deepEqual(Object.keys(cast).filter(id=>!roster[id]).sort(),['abbot_shen','bell_keeper','court_bailiff','lantern_wraith','magistrate_yan','reed_lancer','reef_sentinel','silk_witness','tide_sovereign', ...Object.keys(riverEnemies), ...Object.keys(drownedEnemies), ...Object.keys(summitEnemies)].sort());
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
    for (const name of roster[id]?.requiredClips ?? clips) {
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
    // The archived 3D rig predates River Sects. Check the original clips here
    // and exercise each sprite-only technique on the live 2D rig below.
    const legacy = moves.filter(name => !Object.hasOwn(riverArts, name));
    for (const name of [...legacy, 'dao_cleave', 'qiang_drive']) required.add(name);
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

// Four realms can be spent on one discipline or blended across all four.
{
  const { BREAKTHROUGH_CHOICES: choices } = await import('../src/game/data.ts');
  const { applyCultivationXp, applyBreakthroughChoice, createNewRunSave, loadSavedRun } =
    await import('../src/game/rogueliteEngine.ts');
  const { pathBonus, resolvePaths, clearPathCharges } = await import('../src/game/paths.ts');
  const save = createNewRunSave(4401);
  const ascended = applyCultivationXp(save.player, 280).nextPlayer;
  assert.equal(ascended.pendingBreakthroughs,4);
  assert.equal(ascended.meridianPoints,4);
  const mixed = choices.reduce(applyBreakthroughChoice, ascended);
  assert.equal(mixed.pendingBreakthroughs,0);
  assert.equal(applyBreakthroughChoice(mixed,choices[0]),mixed);
  assert.deepEqual(mixed.paths,choices.map(c=>c.id));
  const specialist = Array(4).fill(choices[0]).reduce(applyBreakthroughChoice,ascended);
  assert.equal(specialist.maxQi,10);
  assert.equal(specialist.maxAp,8);
  const {flowing_water: water, blood_moon_flurry: flurry, crimson_lotus: lotus} = ALL_MARTIAL_ARTS;
  const foe = buildEnemyRuntime('bandit_swordsman',0,'foe');
  const hurt = {...mixed,hp:70};
  const cast = (p,art)=> resolvePaths(p,art,pathBonus(p,art,foe));
  assert.equal(pathBonus(cast(specialist,BASIC_ATTACK),lotus,foe).power,72);
  const charged = cast(cast(hurt,BASIC_ATTACK),water);
  assert(charged.jadeReady && charged.mirrorReady);
  assert.equal(pathBonus(charged,water,foe).momentum,0);
  assert.equal(pathBonus(charged,BASIC_ATTACK,foe).power,0);
  assert.equal(pathBonus(charged,flurry,foe).power,18);
  foe.statuses=[{id:'burn',turnsRemaining:2,stacks:1}];
  const bonus = pathBonus(charged,flurry,foe,true);
  assert.equal(bonus.power,38);
  assert.equal(bonus.posture,22);
  assert.equal(bonus.momentum,22);
  const preview = computeDamagePreview(charged,flurry,foe);
  const plain = computeDamagePreview({...charged,paths:[]},flurry,foe);
  assert(preview.minDamage > plain.minDamage && preview.postureDamage > plain.postureDamage);
  const spent = cast(charged,flurry);
  assert.equal(spent.hp,74);
  assert.equal(spent.shield,8);
  assert(!spent.jadeReady && !spent.mirrorReady);
  assert.equal(pathBonus(spent,flurry,foe).momentum,0);
  assert.equal(pathBonus(spent,lotus,foe).momentum,12);
  assert.equal(pathBonus(cast(spent,BASIC_ATTACK),lotus,foe).momentum,0);
  assert.equal(pathBonus({...spent,...clearPathCharges},lotus,foe).momentum,0);
  // Recharging with a basic ends a Momentum link, but preserves Threefold.
  const starter = {...createInitialPlayerState(),ap:1};
  const first = cast(starter,lotus);
  const same = cast(first,lotus);
  assert.deepEqual(same.artChain,[lotus.id]);
  assert.equal(same.ap,1);
  const recharge = cast(same,BASIC_ATTACK);
  assert.equal(pathBonus(recharge,water,foe).momentum,0);
  const second = cast(recharge,water);
  assert.equal(second.ap,2);
  assert.deepEqual(second.artChain,[lotus.id,water.id]);
  const ready = cast(second,BASIC_ATTACK);
  assert.equal(ready.ap,2);
  assert.deepEqual(cast(ready,lotus).artChain,[lotus.id]);
  const finish = pathBonus(ready,flurry,foe);
  assert.equal(finish.power,25);
  assert.equal(finish.posture,15);
  assert.equal(finish.refund,0);
  assert(computeDamagePreview(ready,flurry,foe).minDamage>computeDamagePreview(starter,flurry,foe).minDamage);
  assert.deepEqual(cast(ready,flurry).artChain,[]);
  const pair = cast(first,flurry);
  assert.equal(cast(pair,water).shield,starter.shield+18);
  assert.equal(pathBonus(pair,water,foe).power,0);
  assert.deepEqual(cast(pair,water).artChain,[]);
  assert.equal(cast({...first,ap:first.maxAp},flurry).ap,first.maxAp);
  globalThis.window = {localStorage:{getItem:()=>JSON.stringify(save)}};
  try {
    delete save.player.paths;
    assert.deepEqual(loadSavedRun().player.paths,[]);
    save.player = {...charged, paths:['unknown',...mixed.paths]};
    const resumed = loadSavedRun().player;
    assert.deepEqual(resumed.paths,mixed.paths);
    assert.deepEqual(resumed.artChain,[]);
    assert(!resumed.jadeReady && !resumed.mirrorReady && !resumed.lastArt);
  } finally {
    delete globalThis.window;
  }
  console.log('Verified path stacking, charge consumption, Threefold combos, previews and run saves.');
}

{
  const {generateAct1Map, getArenaBiomeForLayer, pickNextEnemyPattern, createNewRunSave, loadSavedRun} =
    await import('../src/game/rogueliteEngine.ts');
  const finals = new Set();
  for(let seed=0;seed<120;seed++){
    const map = generateAct1Map(seed);
    assert.deepEqual(map,generateAct1Map(seed));
    assert.equal(map.totalLayers,10);
    let reachable=map.nodes.filter(n=>n.layer===0);
    for(let depth=0;depth<map.totalLayers;depth++){
      const layer=map.nodes.filter(n=>n.layer===depth);
      assert.deepEqual(reachable,layer);
      for (const n of layer){
        if(depth===6){
          assert.equal(getArenaBiomeForLayer(depth).id,'tidefall');
          assert(n.encounterEnemyIds.includes('lantern_wraith'));
        }
        if(depth===7 || depth===8)assert.equal(n.nextIds.length,1);
        if(depth>=8){
          assert.equal(n.encounterEnemyIds[0]==='tide_sovereign',depth===8);
          assert.equal(n.type,'boss');
          const id=n.encounterEnemyIds[0];
          finals.add(id);
          assert.equal(getArenaBiomeForLayer(depth,true,id).id,id==='tide_sovereign'?'tidefall':'silver_moon');
        }
        if(depth<8)assert(n.nextIds.length);
        for (const enemy of n.encounterEnemyIds??[])assert(ENEMY_TEMPLATES[enemy]);
      }
      reachable=map.nodes.filter(n=>layer.some(prev=>prev.nextIds.includes(n.id)));
    }
  }
  assert.equal(finals.size,3);
  assert.equal(getArenaBiomeForLayer(6,false,undefined,8).id,'crimson_pavilion');
  const boss=buildEnemyRuntime('tide_sovereign',0,'boss',8);
  assert.equal(pickNextEnemyPattern({...boss,phase:2,turnsActed:4}).id,'tide_fleet');
  const save=createNewRunSave(7);
  globalThis.window={localStorage:{getItem:()=>JSON.stringify(save)}};
  try {
    delete save.map.completedNodeIds;
    assert.equal(loadSavedRun(),null,'Incomplete maps must not crash the title');
  } finally { delete globalThis.window }
  console.log('Verified Tidefall over 120 seeds, three boss routes, phase changes and incomplete-save recovery.');
}

{
  const { chapterLoot, storyAfter, turnPage, offersScroll, campaignXp } = await import(
    '../src/game/chapters.ts'
  );
  const {
    getReachableNodeIds,
    createNewRunSave,
    applyRewardChoice,
    getEnemyPatternById,
    stanceShield,
    getArenaBiomeForLayer,
    generateMerchantInventory,
    resolveMysteryEventChoice,
    loadSavedRun,
  } = await import('../src/game/rogueliteEngine.ts');
  for (const freed of [true, false]) {
    const { map, player } = createNewRunSave(73);
    assert.equal(map.story, 'arrival');
    assert.equal(storyAfter(map, 5), 'ferry');
    assert.equal(storyAfter(map, 8), 'orders');
    const ferry = turnPage({ ...map, story: 'ferry' }, !freed);
    const chapter = turnPage({ ...ferry, story: storyAfter(ferry, 9) });
    assert.equal(chapter.chapter, 2);
    assert.equal(chapter.ferry, freed ? 'freed' : 'seized');
    assert.equal(chapter.story, 'ward');
    assert.equal(
      chapter.nodes.find((n) => n.layer === 1 && n.type !== 'merchant').type,
      freed ? 'meditation' : 'treasure',
    );
    assert.equal(chapter.nodes.find((n) => n.layer === 4).encounterEnemyIds.length, freed ? 2 : 1);
    let roots = getReachableNodeIds(chapter);
    for (let i = 0; i < chapter.totalLayers; i++) {
      const layer = chapter.nodes.filter((n) => n.layer === i);
      assert.deepEqual(
        roots,
        layer.map((n) => n.id),
      );
      for (const n of layer) {
        for (const enemy of n.encounterEnemyIds) assert(ENEMY_TEMPLATES[enemy]);
        if (i === 6) assert.deepEqual(n.encounterEnemyIds, ['abbot_shen']);
        else assert(n.nextIds.length > 0);
      }
      roots = layer[0].nextIds;
    }
    assert.equal(storyAfter(chapter, 2), 'echo');
    for (const broken of [true, false]) {
      const chosen = turnPage({ ...chapter, story: storyAfter(chapter, 4) }, !broken);
      assert.equal(chosen.bell, broken ? 'broken' : 'entrusted');
      assert.equal(storyAfter(chosen, 6), 'aftermath');
      for (const phase of [1, 2]) {
        const shen = { ...buildEnemyRuntime('abbot_shen', 0, 'b'), silencedBell: broken, phase };
        assert.equal(getEnemyPatternById(shen, 'shen_echo').hits, broken ? 1 : 2);
      }
    }
    for (const n of map.nodes.filter((n) => n.type === 'combat' || n.type === 'elite')) {
      const { draft, rewards } = chapterLoot(map, n, player, 9, () => 0.8).spoils;
      assert.equal(draft.length, offersScroll(map, n) ? 2 : 0);
      assert.equal(rewards.length, 0);
    }
    const { spoils } = chapterLoot({ ...map, dryOffers: 2 }, map.nodes[0], player, 9, () => 0.11);
    assert(spoils.draft.some((id) => ['crescent_sword_qi', 'flowing_water', 'thunder_palm'].includes(id)));
    const water = learnScroll(player, 'flowing_water');
    const victory = chapterLoot(
      map,
      map.nodes.find((n) => n.layer === 8),
      water,
      38,
    ).spoils;
    assert.equal(victory.draft.length, 0);
    assert(victory.rewards.some((r) => r.martialArtId === 'azure_dragon_slash'));
    const secret = victory.rewards.find(r => r.martialArtId === 'azure_dragon_slash');
    const full = ['thunder_palm', 'shadow_blade', 'crimson_lotus'].reduce((p,id)=>learnScroll(p,id),water);
    const slots = full.equippedMartialArts;
    assert.equal(slots.length,4);
    for (const old of slots) {
      const swapped = applyRewardChoice(full,secret,old);
      assert.deepEqual(swapped.equippedMartialArts,slots.map(id=>id===old?secret.martialArtId:id));
      assert(swapped.acquiredMartialArts.includes(old));
      assert.equal(swapped.acquiredMartialArts.length,5);
    }
    const stored = applyRewardChoice(full,secret);
    assert.deepEqual(stored.equippedMartialArts,slots);
    assert(stored.acquiredMartialArts.includes(secret.martialArtId));
    const { rewardSwapId, toggleEquipMartialArt } = await import('../src/game/rogueliteEngine.ts');
    assert.equal(rewardSwapId(full,secret),secret.martialArtId);
    assert.equal(rewardSwapId(water,secret),undefined);
    assert.equal(rewardSwapId(stored,secret),undefined);
    for (const other of victory.rewards.filter(r=>r!==secret)) assert.equal(rewardSwapId(full,other),undefined);
    assert.equal(toggleEquipMartialArt(stored,secret.martialArtId,slots[1]).equippedMartialArts[1],secret.martialArtId);
    assert.equal(toggleEquipMartialArt(stored,secret.martialArtId,'basic_slash'),stored);
    const pool = applyRewardChoice(
      water,
      victory.rewards.find((r) => r.uid === 'pool'),
    );
    assert.equal(pool.waterStyle, 'pool');
    assert.equal(stanceShield(pool, ALL_MARTIAL_ARTS.flowing_water), 32);
    assert.equal(getArenaBiomeForLayer(6, true, 'abbot_shen', 7, chapter.chapter).id, 'hollow_bell');
    assert.equal(
      applyRewardChoice(
        pool,
        victory.rewards.find((r) => r.uid === 'current'),
      ).waterStyle,
      'pool',
    );
    assert.equal(generateMerchantInventory(player).filter((l) => l.martialArtId).length, 1);
    assert.equal(campaignXp(map, map.nodes[0], 50), 24);
    for (const [event, option] of [
      ['cracked_stele', 'study_stance'],
      ['bamboo_duelist', 'cross_blades'],
    ]) {
      const { nextPlayer, resolution } = resolveMysteryEventChoice(event, option, player);
      assert(resolution.chooseScroll);
      assert.equal(nextPlayer.acquiredMartialArts.length, 0);
    }
    const save = createNewRunSave(73);
    save.map = { ...chapter, spoils, story: 'bell' };
    globalThis.window = { localStorage: { getItem: () => JSON.stringify(save) } };
    try {
      assert.deepEqual(loadSavedRun().map, save.map);
      save.map.spoils = {};
      assert.equal(loadSavedRun(), null);
      save.map = map;
      delete save.map.chapter;
      delete save.map.story;
      assert(loadSavedRun(), 'Unversioned chapter metadata remains optional');
    } finally {
      delete globalThis.window;
    }
  }
  console.log(
    'Verified secret art replacements, both ferry routes, four ending combinations, echo counts, limited loot and pending save data.',
  );
}

{
  const { defenseTiming, drawBout, windupPose } = await import('../src/game/defense.ts');
  const { storyAfter, turnPage, openingAid } = await import('../src/game/chapters.ts');
  const {
    getReachableNodeIds,
    getEnemyPatternById,
    getArenaBiomeForLayer,
    pickNextEnemyPattern,
    createNewRunSave,
    loadSavedRun,
  } = await import('../src/game/rogueliteEngine.ts');

  for (const actor of Object.values(ENEMY_TEMPLATES)) {
    const pool = [...actor.patterns, ...(actor.phase2Patterns ?? []), ...(actor.phase3Patterns ?? [])].filter(
      (p) => !p.chargeTurn && !p.grantsCounterStance,
    );
    const bout = drawBout(pool, () => 0);
    assert.equal(bout.length, 3);
    if (new Set(pool.map((p) => p.id)).size > 1) {
      assert.notEqual(pool[bout[0]].id, pool[bout[1]].id);
      assert.notEqual(pool[bout[1]].id, pool[bout[2]].id);
    }
    for (const pattern of pool) {
      for (const speed of [1, 1.5, 2]) {
        const timing = defenseTiming(pattern, speed, 0);
        assert.equal(timing.intervals.length, pattern.hits - 1);
        assert(timing.parrySeconds > 0 && timing.parrySeconds < timing.dodgeSeconds);
        assert([timing.duration, ...timing.intervals].every((d) => d > timing.dodgeSeconds));
      }
    }
  }
  assert.deepEqual(drawBout([]), []);
  assert(windupPose(0.36, true) > windupPose(0.61, true));
  assert.equal(windupPose(1, true), 1);
  const stroke = ENEMY_TEMPLATES.magistrate_yan.phase2Patterns.find((p) => p.id === 'yan_sentence');
  const beats = defenseTiming(stroke, 2, 0).intervals;
  assert(beats[1] > beats[0] && beats[1] > beats[2]);

  for (const ferry of ['freed', 'seized']) {
    for (const bell of ['broken', 'entrusted']) {
      const save = createNewRunSave(ferry === 'freed' ? 15 : 32);
      const court = turnPage({ ...save.map, chapter: 2, ferry, bell, story: 'aftermath' });
      assert.equal(court.chapter, 3);
      assert.equal(court.story, 'arraignment');
      assert.equal(court.totalLayers, 7);
      assert.equal(court.ferry, ferry);
      assert.equal(court.bell, bell);
      assert.equal(getArenaBiomeForLayer(6, true, 'magistrate_yan', 7, court.chapter).id, 'vermilion');
      assert(court.nodes.some((n) => n.label === (ferry === 'freed' ? 'Safehouse' : 'Evidence')));
      let map = turnPage(court);
      for (let layer = 0; layer < 7; layer++) {
        const ids = getReachableNodeIds(map);
        const row = map.nodes.filter((n) => n.layer === layer);
        assert.deepEqual(new Set(ids), new Set(row.map((n) => n.id)));
        assert.equal(row.length, layer === 6 ? 1 : 2);
        for (const n of row) {
          for (const id of n.encounterEnemyIds) assert(ENEMY_TEMPLATES[id]);
          if (layer < 6)
            assert.deepEqual(
              n.nextIds,
              map.nodes.filter((other) => other.layer === layer + 1).map((other) => other.id),
            );
        }
        map = { ...map, currentNodeId: row[0].id, completedNodeIds: [...map.completedNodeIds, row[0].id] };
      }
      assert.equal(storyAfter(court, 2), 'testimony');
      assert.equal(storyAfter(court, 4), 'sentence');
      assert.equal(storyAfter(court, 6), 'verdict');
      const boss = court.nodes.find((n) => n.type === 'boss');
      assert.deepEqual(boss.encounterEnemyIds, ['magistrate_yan']);
      for (const erased of [false, true]) {
        const selected = turnPage({ ...map, story: 'testimony' }, erased);
        assert.equal(selected.register, erased ? 'erased' : 'public');
        const aid = openingAid(selected, boss);
        const shield = bell === 'broken' ? 8 : 0;
        assert.equal(aid.qi, bell === 'entrusted' ? 1 : 0);
        assert.equal(aid.shield, shield + (erased ? 24 : 0));
        assert.equal(openingAid(selected, court.nodes[0]).shield, shield);
        const yan = {
          ...buildEnemyRuntime('magistrate_yan', 0, 'yan'),
          phase: 2,
          turnsActed: 1,
          exposedSeal: aid.exposedSeal,
          nextPatternId: 'yan_seal',
        };
        const seal = getEnemyPatternById(yan, 'yan_seal');
        assert.equal(Boolean(seal.interruptible), !erased);
        assert.equal(seal.isUnparryable, erased);
        assert.equal(seal.hits, 2);
        assert.notEqual(pickNextEnemyPattern(yan).id, 'yan_seal');
        assert.equal(pickNextEnemyPattern({ ...yan, nextPatternId: 'yan_sentence' }).id, 'yan_seal');
        save.map = { ...selected, story: 'verdict' };
        globalThis.window = { localStorage: { getItem: () => JSON.stringify(save) } };
        try {
          assert.deepEqual(loadSavedRun().map, save.map);
        } finally {
          delete globalThis.window;
        }
      }
    }
  }
  console.log(
    'Verified all eight Court routes, saved verdicts, seal tactics, blind drills and strike timing at three speeds.',
  );
}

{
  const { earnsOpening, openingBonus, pathBonus, resolvePaths } = await import('../src/game/paths.ts');
  const { generateAct1Map, pickNextEnemyPattern } = await import('../src/game/rogueliteEngine.ts');
  const { hollowBell, vermilionCourt } = await import('../src/game/chapters.ts');
  const seen = [new Set(), new Set(), new Set()];
  for (let seed = 0; seed < 120; seed++) {
    const first = generateAct1Map(seed);
    const second = hollowBell(first);
    const third = vermilionCourt(second);
    for (const [map, ids] of [[second, ['snow_weaver', 'ash_exorcist']], [third, ['ink_oracle', 'red_headsman']]]) {
      for (const id of ids) assert.equal(map.nodes.filter(n => n.encounterEnemyIds.includes(id)).length, 1);
    }
    [first, second, third].forEach((map, chapter) => {
      for (const node of map.nodes)
        for (const id of node.encounterEnemyIds ?? []) seen[chapter].add(id);
    });
  }
  for (const [chapter, foes] of [
    ['hook_ferryman', 'salt_cutthroat'],
    ['snow_weaver', 'ash_exorcist'],
    ['ink_oracle', 'red_headsman'],
  ].entries()) {
    for (const id of foes) {
      assert(seen[chapter].has(id), id);
      const foe = buildEnemyRuntime(id, 0, id);
      const patterns = ENEMY_TEMPLATES[id].patterns;
      assert.equal(new Set(patterns.map(p => p.id)).size, 3);
      for (const pat of patterns) {
        foe.nextPatternId = pat.id;
        assert.notEqual(pickNextEnemyPattern(foe, () => 0).id, pat.id);
        if (id === 'red_headsman' && pat.id !== 'red_sentence') {
          assert.equal(pickNextEnemyPattern({...foe, hp: 1}, () => .98).id, 'red_sentence');
        }
      }
    }
  }
  assert(earnsOpening(true, false, false));
  assert(earnsOpening(false, true, true));
  assert(!earnsOpening(false, true, false));
  assert(!earnsOpening(false, false, true));
  const p = createInitialPlayerState();
  const {reed_hook: hook, moon_pin: stitch, hollow_gong: gong, cinder_fan: fan} = riverArts;
  const foe = buildEnemyRuntime('red_headsman', 0, 'front');
  const marked = {...foe, opening: openingBonus(hook, foe).next};
  assert(marked.opening && !foe.opening);
  for (const art of [BASIC_ATTACK, ALL_MARTIAL_ARTS.flowing_water]) {
    const result = openingBonus(art, marked);
    assert(result.next && !result.spend && !result.posture);
  }
  for (const art of Object.values(ALL_MARTIAL_ARTS).filter(a => !a.isDefensive && a !== BASIC_ATTACK)) {
    const result = openingBonus(art, marked);
    assert(result.spend && !result.next);
    assert.equal(result.posture, art === gong ? 36 : 12);
    assert(!openingBonus(art, foe).spend);
  }
  const ward = pathBonus(p, stitch, marked);
  assert.equal(resolvePaths(p, stitch, ward).shield, p.shield + 14);
  const combo = pathBonus({...p, artChain:[hook.id, stitch.id]}, fan, marked);
  assert.equal(combo.power, 50);
  assert.equal(combo.posture, 27);
  assert(computeDamagePreview(p, fan, marked).minDamage > computeDamagePreview(p, fan, foe).minDamage);
  for (const { animationClip: clip } of Object.values(riverArts)) {
    assert(timings[clip] > 0);
    for (const weapon of ['jian','dao','qiang']) {
      for (let frame = 0; frame <= 60; frame++) {
        const t = frame/60;
        const pose = samplePose('player', weapon, clip, t, t*timings[clip]);
        assert(Object.values(pose).every(Number.isFinite), weapon + ' ' + clip);
      }
    }
  }
  console.log('Verified River Sects encounters, sprite arts, Opening triggers, single spend and Threefold stacking.');
}

{
  const { turnPage, storyAfter, openingAid, chapterLoot } = await import('../src/game/chapters.ts');
  const {
    createNewRunSave,
    getArenaBiomeForLayer,
    getEnemyPatternById,
    getReachableNodeIds,
    loadSavedRun,
    pickNextEnemyPattern,
  } = await import('../src/game/rogueliteEngine.ts');
  const discovered = new Set(), stories = new Set();
  for (let bits = 0; bits < 16; bits++) {
    const save = createNewRunSave(1 + bits * 37);
    const ferry = bits & 1 ? 'freed' : 'seized';
    const bell = bits & 2 ? 'broken' : 'entrusted';
    const register = bits & 4 ? 'public' : 'erased';
    const carried = Boolean(bits & 8);
    let map = turnPage({ ...save.map, chapter: 3, story: 'verdict', ferry, bell, register });
    assert.equal(map.chapter, 4);
    assert.equal(map.story, 'descent');
    assert.equal(getArenaBiomeForLayer(0, false, undefined, 7, map.chapter).id, 'drowned');
    assert.equal(
      map.nodes.find((n) => n.layer === 1 && n.type !== 'merchant').type,
      ferry === 'freed' ? 'meditation' : 'treasure',
    );
    assert.equal(
      map.nodes.find((n) => n.layer === 2 && n.type === 'combat').encounterEnemyIds.length,
      ferry === 'freed' ? 1 : 2,
    );
    map = turnPage(map);
    for (let layer = 0; layer < 7; layer++) {
      const stops = map.nodes.filter((n) => n.layer === layer);
      assert.equal(stops.length, layer === 6 ? 1 : 2);
      assert.deepEqual(new Set(getReachableNodeIds(map)), new Set(stops.map((n) => n.id)));
      const node = stops[0];
      if (layer === 0) assert.equal(chapterLoot(map, node, save.player, 10).spoils.draft.length, 2);
      if (layer === 6) {
        assert.deepEqual(node.encounterEnemyIds, ['tutor_wen']);
        assert.equal(map.thread, carried ? 'carried' : 'cut');
        const aid = openingAid(map, node);
        assert.equal(aid.qi, (bell === 'entrusted' ? 2 : 0) + (carried ? 2 : 0));
        assert.equal(aid.shield, register === 'public' ? 0 : 28);
        const wen = {
          ...buildEnemyRuntime('tutor_wen', 0, 'wen'),
          cutThread: map.thread === 'cut',
          exposedSeal: aid.exposedSeal,
          silencedBell: map.bell === 'broken',
        };
        assert.equal(getEnemyPatternById(wen, 'wen_echo').hits, bell === 'broken' ? 2 : 3);
        wen.hp = afterWound(wen, 10000);
        assert.equal(wen.hp, Math.ceil(wen.maxHp / 3));
        assert(unfold(wen, 0.5));
        const roll = getEnemyPatternById(wen, wen.nextPatternId);
        assert.equal(roll.id, 'choir_roll');
        assert.equal(roll.hits, carried ? 4 : 2);
        assert.equal(roll.isUnparryable, register === 'erased');
        assert.equal(roll.interruptible, register === 'public');
        assert.equal(afterWound(wen, 10000), 0);
        assert.equal(getEnemyPatternById(wen, 'choir_echo').hits, bell === 'broken' ? 2 : 3);
      }
      map = {
        ...map,
        currentNodeId: node.id,
        completedNodeIds: [...map.completedNodeIds, node.id],
        story: storyAfter(map, layer),
      };
      assert.equal(map.story, { 2: 'lesson', 4: 'thread', 6: 'ebb' }[layer]);
      globalThis.window = { localStorage: { getItem: () => JSON.stringify({ ...save, map }) } };
      try {
        assert.deepEqual(loadSavedRun().map, JSON.parse(JSON.stringify(map)));
      } finally {
        delete globalThis.window;
      }
      if (map.story && layer !== 6) map = turnPage(map, carried);
    }
    assert.equal(map.story, 'ebb');

    map = turnPage(map);
    assert.equal(map.chapter, 5);
    assert.equal(map.story, 'summit');
    assert.deepEqual([map.ferry, map.bell, map.register, map.thread], [ferry, bell, register, carried ? 'carried' : 'cut']);
    assert.equal(getArenaBiomeForLayer(0,false,undefined,7,map.chapter).id, 'eclipse');
    assert(map.nodes.some(n => n.label === (ferry === 'freed' ? 'Ferry Camp' : 'Imperial Cache')));
    assert(map.nodes.some(n => n.label === (register === 'public' ? 'Witnesses' : 'No Names')));
    for (let layer = 0; layer < 7; layer++) {
      if (map.story) map = turnPage(map);
      const stops = map.nodes.filter(n => n.layer === layer);
      assert.equal(stops.length, layer === 6 ? 1 : 2);
      assert.deepEqual(new Set(getReachableNodeIds(map)), new Set(stops.map(n => n.id)));
      for (const stop of stops) for (const enemy of stop.encounterEnemyIds) assert(ENEMY_TEMPLATES[enemy]);
      const node = stops[bits % stops.length];
      map = {...map, currentNodeId: node.id, completedNodeIds: [...map.completedNodeIds, node.id], story: storyAfter(map, layer)};
      assert.equal(map.story, {2: 'memory', 4: 'fourteenth', 6: 'epilogue'}[layer]);
      globalThis.window = { localStorage: { getItem: () => JSON.stringify({ ...save, map }) } };
      try {
        assert.deepEqual(loadSavedRun().map, JSON.parse(JSON.stringify(map)));
      } finally { delete globalThis.window; }
      if (layer !== 6) continue;
      assert.deepEqual(node.encounterEnemyIds, ['cheonma']);
      const aid = openingAid(map,node);
      assert.equal(aid.qi, (carried ? 2 : 0) + (bell === 'broken' ? 0 : 2));
      assert.equal(aid.shield, (ferry === 'freed' ? 10 : 0) + (register === 'erased' ? 30 : 0));
      const ma = {...buildEnemyRuntime('cheonma', 0, 'ma',17), exposedSeal: aid.exposedSeal,
        cutThread: !carried, silencedBell: bell === 'broken'};
      for (const phase of [2,3]) {
        const limit = Math.floor(ma.maxHp * (phase === 2 ? .7 : .35));
        const check = {...ma, hp: limit+1};
        assert(!unfold(check,.5));
        check.hp--;
        assert(unfold(check,.5));
        ma.hp = afterWound(ma, 100000);
        assert.equal(ma.hp, Math.ceil(ma.maxHp * (phase === 2 ? .5 : .2)));
        assert(unfold(ma, .5));
        assert.equal(ma.phase, phase);
        assert.deepEqual([ma.name, ma.weaknesses, ma.resistances], maForms[phase]);
        assert(!unfold(ma,.5));
        const first = getEnemyPatternById(ma, ma.nextPatternId);
        const pool = summitEnemies.cheonma['phase'+phase+'Patterns'];
        assert.equal(first.id, pool[0].id);
        assert(pool.some(p => p.id === pickNextEnemyPattern(ma, () => 0).id));
        if (phase === 2) assert.equal(first.hits, bell === 'broken' ? 3 : 4);
        else {
          assert.equal(first.hits, carried ? 5 : 3);
          assert.equal(first.interruptible, register === 'public');
          assert.equal(first.isUnparryable, register === 'erased');
        }
      }
      assert.equal(afterWound(ma,100000),0);
    }
    discovered.add(endingFor(map));
    stories.add(aftermath(map));
    assert.equal(endingFor(map), ['court','ferry','court','ferry','teacher','teacher','teacher','teacher','host','host','twins','twins','host','spring','twins','twins'][bits]);
  }
  assert.deepEqual(discovered, new Set(Object.keys(endings)));
  assert.equal(stories.size,16);
  assert.deepEqual(practicePatterns(summitEnemies.cheonma).map(p=>practicePhase(summitEnemies.cheonma,p.name)),
    [1,1,1,2,2,2,3,3,3,3]);
  console.log('Verified Chapter V, all 16 epilogues, six endings and three Cheonma forms.');
  for (const id of Object.keys(drownedEnemies)) {
    const foe = buildEnemyRuntime(id, 0, 'body');
    foe.opening = true;
    foe.posture = 28;
    foe.statuses = [{ id: 'bleed', turns: 2, stacks: 1 }];
    assert(!unfold(foe, 0.5));
    foe.hp = Math.floor(foe.maxHp * (id === 'tutor_wen' ? 0.5 : 0.6));
    assert(unfold(foe, 0.5));
    assert.deepEqual([foe.name, foe.weaknesses, foe.resistances], forms[id]);
    assert(foe.opening && foe.posture === 28 && foe.statuses.length === 1);
    assert(!unfold(foe, 0.5));
    const pool = drownedEnemies[id].phase2Patterns;
    assert.equal(foe.nextPatternId, pool[0].id);
    assert(pool.some((p) => p.id === pickNextEnemyPattern(foe, () => 0).id));
    assert.notEqual(pickNextEnemyPattern(foe, () => 0).id, foe.nextPatternId);
  }
  console.log(
    'Verified Chapter IV across 16 decision paths, saved story pages, 4 mutations and the boss phase boundary.',
  );
}

{
  const { createInitialMetaProgress, recordRunHistory, loadMetaProgress, addCodexDiscovery } =
    await import('../src/game/rogueliteEngine.ts');
  let stored;
  globalThis.window = { localStorage: { setItem: (_, value) => { stored = value; }, getItem: () => stored } };
  try {
    let meta = createInitialMetaProgress();
    for (const ending of [...Object.keys(endings), 'spring']) {
      meta = recordRunHistory(meta, { outcome: 'victory', ascension: 0, ending }).nextMeta;
    }
    for (let i = 0; i < 31; i++) {
      meta = recordRunHistory(meta, { outcome: 'defeat', ascension: 0 }).nextMeta;
    }
    addCodexDiscovery(meta, { enemy: 'bone_pilgrim' });
    assert.equal(loadMetaProgress().history.length, 30);
    assert.deepEqual(loadMetaProgress().codex.endings, Object.keys(endings));
    stored = JSON.stringify({ history: [{ outcome: 'victory', ending: 'court' }] });
    assert.deepEqual(loadMetaProgress().codex.endings, ['court']);
    console.log('Verified ending collection across reload, duplicate victories and history rollover.');
  } finally { delete globalThis.window; }
}

await import('./balance.mjs');
