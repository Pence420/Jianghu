import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import type { AnimationClipName, EnemyArchetypeId } from './types';

export type CharacterAnimVariant =
  | 'hero'
  | 'bandit'
  | 'spear'
  | 'assassin'
  | 'cultist'
  | 'elite'
  | 'boss';

/**
 * Documented external rigged GLB requirements for production drop-in replacement.
 * When high-quality .glb assets are placed under /public/assets/models/,
 * loadCharacterAsset(key) loads, caches, attaches weapons to bones, and drives
 * their skeletal AnimationClips via AnimationMixer.
 * No nonexistent files are fetched automatically when absent.
 */
export interface ExternalGlbAssetSpec {
  id: 'player' | EnemyArchetypeId;
  expectedPath: string;
  scale: number;
  weaponLabel: string;
  weaponBoneNames: string[];
  secondaryWeaponBoneNames?: string[];
  textureMaps: string[];
  requiredClips: AnimationClipName[];
}

export const REQUIRED_ANIMATION_CLIPS: AnimationClipName[] = [
  'combat_idle',
  'forward_dash',
  'basic_sword_attack',
  'heavy_sword_attack',
  'martial_arts_casting',
  'dodge',
  'parry',
  'counterattack',
  'hit_reaction',
  'stagger',
  'death',
  'victory',
];

export const REQUIRED_EXTERNAL_GLB_ASSETS: Record<'player' | EnemyArchetypeId, ExternalGlbAssetSpec> = {
  player: {
    id: 'player',
    expectedPath: '/assets/models/lin_feng_swordsman.glb',
    scale: 1.0,
    weaponLabel: 'Wandering Jian (Single-hand Dao/Jian)',
    weaponBoneNames: ['mixamorigRightHand', 'RightHand', 'Hand_R', 'WeaponMount_R'],
    textureMaps: ['baseColor (1024-2048)', 'normal', 'roughnessMetallic'],
    requiredClips: REQUIRED_ANIMATION_CLIPS,
  },
  bandit_swordsman: {
    id: 'bandit_swordsman',
    expectedPath: '/assets/models/bandit_swordsman.glb',
    scale: 1.0,
    weaponLabel: 'Iron Saber (Single Dao)',
    weaponBoneNames: ['mixamorigRightHand', 'RightHand', 'Hand_R', 'WeaponMount_R'],
    textureMaps: ['baseColor', 'normal', 'roughnessMetallic'],
    requiredClips: REQUIRED_ANIMATION_CLIPS,
  },
  spear_disciple: {
    id: 'spear_disciple',
    expectedPath: '/assets/models/spear_disciple.glb',
    scale: 1.04,
    weaponLabel: 'Ash-Wood Sect Spear',
    weaponBoneNames: ['mixamorigRightHand', 'RightHand', 'Hand_R', 'WeaponMount_R'],
    textureMaps: ['baseColor', 'normal', 'roughnessMetallic'],
    requiredClips: REQUIRED_ANIMATION_CLIPS,
  },
  poison_assassin: {
    id: 'poison_assassin',
    expectedPath: '/assets/models/poison_assassin.glb',
    scale: 0.96,
    weaponLabel: 'Twin Jade-Venom Curved Daggers',
    weaponBoneNames: ['mixamorigRightHand', 'RightHand', 'Hand_R', 'WeaponMount_R'],
    secondaryWeaponBoneNames: ['mixamorigLeftHand', 'LeftHand', 'Hand_L', 'WeaponMount_L'],
    textureMaps: ['baseColor', 'normal', 'roughnessMetallic', 'emissive (venom tip)'],
    requiredClips: REQUIRED_ANIMATION_CLIPS,
  },
  demonic_cultivator: {
    id: 'demonic_cultivator',
    expectedPath: '/assets/models/demonic_cultivator.glb',
    scale: 1.06,
    weaponLabel: 'Corrupted Qi Orb / Ceremonial Staff',
    weaponBoneNames: ['mixamorigRightHand', 'RightHand', 'Hand_R', 'WeaponMount_R'],
    textureMaps: ['baseColor', 'normal', 'roughnessMetallic', 'emissive (qi seals)'],
    requiredClips: REQUIRED_ANIMATION_CLIPS,
  },
  fallen_martial_master: {
    id: 'fallen_martial_master',
    expectedPath: '/assets/models/fallen_martial_master.glb',
    scale: 1.12,
    weaponLabel: 'Heavy Sect Iron Greatsword',
    weaponBoneNames: ['mixamorigRightHand', 'RightHand', 'Hand_R', 'WeaponMount_R'],
    textureMaps: ['baseColor', 'normal', 'roughnessMetallic', 'emissive (talisman)'],
    requiredClips: REQUIRED_ANIMATION_CLIPS,
  },
  nameless_sword_saint: {
    id: 'nameless_sword_saint',
    expectedPath: '/assets/models/nameless_sword_saint.glb',
    scale: 1.16,
    weaponLabel: 'Ancestral Silver-Gold Jian',
    weaponBoneNames: ['mixamorigRightHand', 'RightHand', 'Hand_R', 'WeaponMount_R'],
    textureMaps: ['baseColor', 'normal', 'roughnessMetallic', 'emissive (sword intent)'],
    requiredClips: REQUIRED_ANIMATION_CLIPS,
  },
  iron_monk: {
    id: 'iron_monk',
    expectedPath: '/assets/models/iron_monk.glb',
    scale: 1.08,
    weaponLabel: 'Heavy Ringed Iron Monk Staff',
    weaponBoneNames: ['mixamorigRightHand', 'RightHand', 'Hand_R', 'WeaponMount_R'],
    textureMaps: ['baseColor', 'normal', 'roughnessMetallic'],
    requiredClips: REQUIRED_ANIMATION_CLIPS,
  },
  shadow_archer: {
    id: 'shadow_archer',
    expectedPath: '/assets/models/shadow_archer.glb',
    scale: 0.96,
    weaponLabel: 'Repeating Ink-Venom Crossbow',
    weaponBoneNames: ['mixamorigRightHand', 'RightHand', 'Hand_R', 'WeaponMount_R'],
    textureMaps: ['baseColor', 'normal', 'roughnessMetallic', 'emissive (venom bolt)'],
    requiredClips: REQUIRED_ANIMATION_CLIPS,
  },
  blood_blade_general: {
    id: 'blood_blade_general',
    expectedPath: '/assets/models/blood_blade_general.glb',
    scale: 1.18,
    weaponLabel: 'Crimson Notched War Dao',
    weaponBoneNames: ['mixamorigRightHand', 'RightHand', 'Hand_R', 'WeaponMount_R'],
    textureMaps: ['baseColor', 'normal', 'roughnessMetallic', 'emissive (crimson edge)'],
    requiredClips: REQUIRED_ANIMATION_CLIPS,
  },
  jade_puppet_master: {
    id: 'jade_puppet_master',
    expectedPath: '/assets/models/jade_puppet_master.glb',
    scale: 1.16,
    weaponLabel: 'Carved Jade Spirit Core & Monolith Rod',
    weaponBoneNames: ['mixamorigRightHand', 'RightHand', 'Hand_R', 'WeaponMount_R'],
    textureMaps: ['baseColor', 'normal', 'roughnessMetallic', 'emissive (jade core)'],
    requiredClips: REQUIRED_ANIMATION_CLIPS,
  },
  crimson_empress: {
    id: 'crimson_empress',
    expectedPath: '/assets/models/crimson_empress.glb',
    scale: 1.22,
    weaponLabel: 'Twin Crimson Lotus Fan-Blades',
    weaponBoneNames: ['mixamorigRightHand', 'RightHand', 'Hand_R', 'WeaponMount_R'],
    secondaryWeaponBoneNames: ['mixamorigLeftHand', 'LeftHand', 'Hand_L', 'WeaponMount_L'],
    textureMaps: ['baseColor', 'normal', 'roughnessMetallic', 'emissive (lotus embers)'],
    requiredClips: REQUIRED_ANIMATION_CLIPS,
  },
};

interface CachedGlbEntry {
  scene: THREE.Group;
  animations: THREE.AnimationClip[];
}

/**
 * Reusable GLTFLoader + Cache + Disposal manager for rigged characters & weapons.
 */
export class CharacterAssetCache {
  private loader = new GLTFLoader();
  private cache = new Map<string, CachedGlbEntry>();
  private inFlight = new Map<string, Promise<CachedGlbEntry | null>>();

  public async loadGlbTemplate(url: string): Promise<CachedGlbEntry | null> {
    const cached = this.cache.get(url);
    if (cached) return cached;

    const pending = this.inFlight.get(url);
    if (pending) return pending;

    const promise = new Promise<CachedGlbEntry | null>((resolve) => {
      this.loader.load(
        url,
        (gltf: GLTF) => {
          const entry: CachedGlbEntry = {
            scene: gltf.scene,
            animations: gltf.animations ?? [],
          };
          this.cache.set(url, entry);
          this.inFlight.delete(url);
          resolve(entry);
        },
        undefined,
        () => {
          this.inFlight.delete(url);
          resolve(null);
        }
      );
    });

    this.inFlight.set(url, promise);
    return promise;
  }

  public instantiateCached(url: string): { root: THREE.Object3D; clips: THREE.AnimationClip[] } | null {
    const entry = this.cache.get(url);
    if (!entry) return null;
    const cloned = SkeletonUtils.clone(entry.scene);
    return { root: cloned, clips: entry.animations };
  }

  public attachWeaponToBone(
    characterRoot: THREE.Object3D,
    weaponObject: THREE.Object3D,
    preferredBoneNames: string[] = ['WeaponMount_R', 'RightHand', 'mixamorigRightHand', 'Hand_R']
  ): THREE.Object3D | null {
    let targetBone: THREE.Object3D | null = null;
    for (const name of preferredBoneNames) {
      const found = characterRoot.getObjectByName(name);
      if (found) {
        targetBone = found;
        break;
      }
    }
    if (!targetBone) {
      characterRoot.traverse((obj) => {
        if (targetBone) return;
        if ((obj as THREE.Bone).isBone && /right.*hand|hand_r|weapon/i.test(obj.name)) {
          targetBone = obj;
        }
      });
    }
    if (targetBone) {
      targetBone.add(weaponObject);
    }
    return targetBone;
  }

  public disposeObject3D(root: THREE.Object3D) {
    root.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (mesh.geometry) {
        mesh.geometry.dispose();
      }
      if (mesh.material) {
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        mats.forEach((m) => m.dispose());
      }
    });
  }

  public disposeAll() {
    this.cache.forEach((entry) => this.disposeObject3D(entry.scene));
    this.cache.clear();
    this.inFlight.clear();
  }
}

export const characterAssetCache = new CharacterAssetCache();

// ============================================================================
// SKELETAL ANIMATION CONTROLLER (AnimationMixer + Crossfading + 12 Named Clips)
// ============================================================================

export class CharacterAnimationController {
  public readonly mixer: THREE.AnimationMixer;
  public readonly actions = new Map<AnimationClipName, THREE.AnimationAction>();
  public currentClip: AnimationClipName = 'combat_idle';
  private returnTimeout: number | null = null;

  constructor(root: THREE.Object3D, clips: THREE.AnimationClip[]) {
    this.mixer = new THREE.AnimationMixer(root);

    clips.forEach((clip) => {
      const name = clip.name as AnimationClipName;
      const action = this.mixer.clipAction(clip);
      const isOneShot =
        name !== 'combat_idle' &&
        name !== 'stagger' &&
        name !== 'forward_dash' &&
        name !== 'victory';

      if (isOneShot) {
        action.setLoop(THREE.LoopOnce, 1);
        action.clampWhenFinished = name === 'death';
      } else {
        action.setLoop(THREE.LoopRepeat, Infinity);
      }
      this.actions.set(name, action);
    });

    const idle = this.actions.get('combat_idle');
    if (idle) {
      idle.reset().play();
    }
  }

  public play(name: AnimationClipName, fadeDuration = 0.16, timeScale = 1.0, returnToIdle = false) {
    const nextAction = this.actions.get(name) ?? this.actions.get('combat_idle');
    if (!nextAction) return;

    if (this.returnTimeout !== null) {
      window.clearTimeout(this.returnTimeout);
      this.returnTimeout = null;
    }

    const prevAction = this.actions.get(this.currentClip);
    nextAction.enabled = true;
    nextAction.setEffectiveTimeScale(timeScale);
    nextAction.setEffectiveWeight(1);
    nextAction.reset();

    if (prevAction && prevAction !== nextAction) {
      nextAction.play();
      prevAction.crossFadeTo(nextAction, fadeDuration, true);
    } else {
      nextAction.play();
    }

    this.currentClip = name;

    if (returnToIdle && name !== 'combat_idle' && name !== 'death') {
      const durationMs = Math.max(180, (nextAction.getClip().duration / Math.max(0.25, timeScale)) * 1000);
      this.returnTimeout = window.setTimeout(() => {
        if (this.currentClip === name) {
          this.play('combat_idle', 0.2, 1.0, false);
        }
      }, durationMs);
    }
  }

  public update(dt: number) {
    this.mixer.update(dt);
  }

  public dispose() {
    if (this.returnTimeout !== null) {
      window.clearTimeout(this.returnTimeout);
      this.returnTimeout = null;
    }
    this.mixer.stopAllAction();
  }
}

// ============================================================================
// CHARACTER-DISTINCT KEYFRAME ANIMATION CLIP BUILDER
// ============================================================================

function qTrack(
  nodeName: string,
  times: number[],
  eulerFrames: [number, number, number][]
): THREE.QuaternionKeyframeTrack {
  const values: number[] = [];
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  eulerFrames.forEach(([x, y, z]) => {
    e.set(x, y, z, 'XYZ');
    q.setFromEuler(e);
    values.push(q.x, q.y, q.z, q.w);
  });
  return new THREE.QuaternionKeyframeTrack(`${nodeName}.quaternion`, times, values);
}

function pTrack(
  nodeName: string,
  times: number[],
  posFrames: [number, number, number][]
): THREE.VectorKeyframeTrack {
  const values: number[] = [];
  posFrames.forEach(([x, y, z]) => values.push(x, y, z));
  return new THREE.VectorKeyframeTrack(`${nodeName}.position`, times, values);
}

export function buildWuxiaAnimationClips(
  variant: CharacterAnimVariant = 'hero'
): THREE.AnimationClip[] {
  const stancePitch =
    variant === 'boss'
      ? 0.05
      : variant === 'assassin'
      ? 0.26
      : variant === 'elite'
      ? 0.14
      : variant === 'cultist'
      ? 0.04
      : 0.1;

  const hipBaseY = variant === 'assassin' ? 0.84 : variant === 'elite' ? 0.96 : 0.94;
  const idleSwordX =
    variant === 'hero'
      ? -0.45
      : variant === 'spear'
      ? -0.82
      : variant === 'assassin'
      ? -0.62
      : variant === 'cultist'
      ? -0.95
      : -0.35;

  const combatIdle = new THREE.AnimationClip('combat_idle', variant === 'assassin' ? 1.65 : 2.2, [
    pTrack('BoneHips', [0, variant === 'assassin' ? 0.82 : 1.1, variant === 'assassin' ? 1.65 : 2.2], [
      [0, hipBaseY, 0],
      [0, hipBaseY + (variant === 'cultist' ? 0.05 : 0.025), 0],
      [0, hipBaseY, 0],
    ]),
    qTrack('BoneSpine', [0, 1.1, 2.2], [
      [stancePitch, variant === 'spear' ? -0.28 : 0.14, 0],
      [stancePitch + 0.04, variant === 'spear' ? -0.24 : 0.18, 0],
      [stancePitch, variant === 'spear' ? -0.28 : 0.14, 0],
    ]),
    qTrack('BoneArmR', [0, 1.1, 2.2], [
      [idleSwordX, variant === 'spear' ? -0.2 : 0.12, -0.22],
      [idleSwordX - 0.06, variant === 'spear' ? -0.15 : 0.15, -0.28],
      [idleSwordX, variant === 'spear' ? -0.2 : 0.12, -0.22],
    ]),
    qTrack('BoneForearmR', [0, 1.1, 2.2], [
      [variant === 'assassin' ? -0.95 : -0.58, 0, 0],
      [variant === 'assassin' ? -1.08 : -0.66, 0, 0],
      [variant === 'assassin' ? -0.95 : -0.58, 0, 0],
    ]),
    qTrack('BoneArmL', [0, 1.1, 2.2], [
      [variant === 'assassin' ? -0.78 : -0.36, -0.1, 0.28],
      [variant === 'assassin' ? -0.88 : -0.42, -0.12, 0.34],
      [variant === 'assassin' ? -0.78 : -0.36, -0.1, 0.28],
    ]),
    qTrack('BoneForearmL', [0, 1.1, 2.2], [
      [variant === 'assassin' ? -1.02 : -0.65, 0, 0],
      [variant === 'assassin' ? -1.12 : -0.72, 0, 0],
      [variant === 'assassin' ? -1.02 : -0.65, 0, 0],
    ]),
    qTrack('BoneThighL', [0, 2.2], [
      [variant === 'assassin' ? -0.34 : -0.14, 0, 0.06],
      [variant === 'assassin' ? -0.34 : -0.14, 0, 0.06],
    ]),
    qTrack('BoneShinL', [0, 2.2], [
      [variant === 'assassin' ? 0.56 : 0.24, 0, 0],
      [variant === 'assassin' ? 0.56 : 0.24, 0, 0],
    ]),
    qTrack('BoneThighR', [0, 2.2], [
      [0.14, 0, -0.06],
      [0.14, 0, -0.06],
    ]),
    qTrack('BoneShinR', [0, 2.2], [
      [0.16, 0, 0],
      [0.16, 0, 0],
    ]),
  ]);

  const forwardDash = new THREE.AnimationClip('forward_dash', 0.45, [
    pTrack('BoneHips', [0, 0.22, 0.45], [
      [0, hipBaseY - 0.04, 0],
      [0, hipBaseY - 0.14, 0],
      [0, hipBaseY - 0.02, 0],
    ]),
    qTrack('BoneSpine', [0, 0.22, 0.45], [
      [0.36, -0.15, 0],
      [0.52, -0.22, 0],
      [0.28, 0, 0],
    ]),
    qTrack('BoneArmR', [0, 0.22, 0.45], [
      [0.45, 0, -0.35],
      [0.62, 0, -0.45],
      [0.2, 0, -0.3],
    ]),
    qTrack('BoneForearmR', [0, 0.45], [
      [-0.25, 0, 0],
      [-0.35, 0, 0],
    ]),
    qTrack('BoneArmL', [0, 0.22, 0.45], [
      [-0.55, 0, 0.4],
      [-0.7, 0, 0.48],
      [-0.45, 0, 0.3],
    ]),
    qTrack('BoneThighL', [0, 0.22, 0.45], [
      [-0.55, 0, 0],
      [0.35, 0, 0],
      [-0.42, 0, 0],
    ]),
    qTrack('BoneShinL', [0, 0.22, 0.45], [
      [0.85, 0, 0],
      [0.4, 0, 0],
      [0.75, 0, 0],
    ]),
    qTrack('BoneThighR', [0, 0.22, 0.45], [
      [0.45, 0, 0],
      [-0.5, 0, 0],
      [0.32, 0, 0],
    ]),
    qTrack('BoneShinR', [0, 0.22, 0.45], [
      [0.35, 0, 0],
      [0.82, 0, 0],
      [0.28, 0, 0],
    ]),
  ]);

  // Distinct primary attack silhouette per character archetype
  const basicDuration = variant === 'assassin' ? 0.48 : variant === 'elite' ? 0.78 : 0.65;
  const basicSwordAttack =
    variant === 'assassin'
      ? new THREE.AnimationClip('basic_sword_attack', basicDuration, [
          pTrack('BoneHips', [0, 0.14, 0.28, basicDuration], [
            [0, 0.84, 0],
            [0, 0.74, 0.12],
            [0, 0.78, 0.16],
            [0, 0.84, 0],
          ]),
          qTrack('BoneSpine', [0, 0.14, 0.28, basicDuration], [
            [0.35, -0.78, -0.18],
            [0.42, 0.88, 0.16],
            [0.36, -0.82, -0.12],
            [stancePitch, 0.14, 0],
          ]),
          qTrack('BoneArmR', [0, 0.14, 0.28, basicDuration], [
            [-1.35, -0.85, -0.7],
            [0.55, 1.05, -0.25],
            [-1.25, 0.65, -0.45],
            [idleSwordX, 0.12, -0.22],
          ]),
          qTrack('BoneArmL', [0, 0.14, 0.28, basicDuration], [
            [0.45, -0.85, 0.3],
            [-1.45, 0.85, 0.45],
            [0.52, -0.65, 0.35],
            [-0.78, -0.1, 0.28],
          ]),
        ])
      : new THREE.AnimationClip('basic_sword_attack', basicDuration, [
          pTrack('BoneHips', [0, basicDuration * 0.28, basicDuration * 0.56, basicDuration], [
            [0, hipBaseY, 0],
            [0, hipBaseY - 0.08, 0],
            [0, hipBaseY - 0.1, 0],
            [0, hipBaseY, 0],
          ]),
          qTrack('BoneSpine', [0, basicDuration * 0.28, basicDuration * 0.56, basicDuration], [
            [0.08, -0.58, -0.06],
            [0.22, -0.75, -0.08],
            [0.32, variant === 'spear' ? 0.42 : 0.78, 0.08],
            [stancePitch, 0.14, 0],
          ]),
          qTrack('BoneArmR', [0, basicDuration * 0.28, basicDuration * 0.56, basicDuration], [
            [-0.75, -0.6, -0.7],
            [variant === 'spear' ? -1.15 : -1.55, -0.5, -0.85],
            [variant === 'spear' ? -1.42 : 0.52, 0.85, -0.35],
            [idleSwordX, 0.12, -0.22],
          ]),
          qTrack('BoneForearmR', [0, basicDuration * 0.28, basicDuration * 0.56, basicDuration], [
            [-0.55, 0, 0],
            [-0.35, 0, 0],
            [-0.12, 0, 0],
            [-0.58, 0, 0],
          ]),
          qTrack('BoneArmL', [0, basicDuration * 0.28, basicDuration * 0.56, basicDuration], [
            [-0.4, 0, 0.3],
            [-0.9, 0.25, 0.55],
            [0.25, -0.2, 0.65],
            [-0.36, -0.1, 0.28],
          ]),
          qTrack('BoneThighL', [0, basicDuration * 0.56, basicDuration], [
            [-0.2, 0, 0.08],
            [-0.55, 0, 0.1],
            [-0.14, 0, 0.06],
          ]),
          qTrack('BoneShinL', [0, basicDuration * 0.56, basicDuration], [
            [0.35, 0, 0],
            [0.85, 0, 0],
            [0.24, 0, 0],
          ]),
        ]);

  const heavyDuration = variant === 'spear' ? 0.92 : variant === 'boss' ? 0.98 : 0.85;
  const heavySwordAttack =
    variant === 'spear'
      ? new THREE.AnimationClip('heavy_sword_attack', heavyDuration, [
          pTrack('BoneHips', [0, 0.42, 0.62, heavyDuration], [
            [0, 0.94, 0],
            [0, 0.8, -0.22],
            [0, 0.86, 0.35],
            [0, 0.94, 0],
          ]),
          qTrack('BoneSpine', [0, 0.42, 0.62, heavyDuration], [
            [0.12, -0.68, 0],
            [0.18, -0.92, 0],
            [0.44, 0.38, 0],
            [stancePitch, -0.28, 0],
          ]),
          qTrack('BoneArmR', [0, 0.42, 0.62, heavyDuration], [
            [-0.55, -0.25, -0.3],
            [0.45, -0.18, -0.22],
            [-1.58, 0.05, -0.18],
            [idleSwordX, -0.2, -0.22],
          ]),
          qTrack('BoneForearmR', [0, 0.42, 0.62, heavyDuration], [
            [-0.65, 0, 0],
            [-0.95, 0, 0],
            [-0.08, 0, 0],
            [-0.58, 0, 0],
          ]),
        ])
      : new THREE.AnimationClip('heavy_sword_attack', heavyDuration, [
          pTrack('BoneHips', [0, heavyDuration * 0.38, heavyDuration * 0.62, heavyDuration], [
            [0, hipBaseY + 0.02, 0],
            [0, hipBaseY + (variant === 'boss' ? 0.62 : 0.44), 0],
            [0, hipBaseY - 0.14, 0],
            [0, hipBaseY, 0],
          ]),
          qTrack('BoneSpine', [0, heavyDuration * 0.38, heavyDuration * 0.62, heavyDuration], [
            [-0.18, -0.3, 0],
            [-0.32, -0.2, 0],
            [0.56, 0.45, 0],
            [stancePitch, 0.14, 0],
          ]),
          qTrack('BoneArmR', [0, heavyDuration * 0.38, heavyDuration * 0.62, heavyDuration], [
            [-1.8, 0, -0.18],
            [-2.68, 0, -0.12],
            [0.92, 0.18, -0.2],
            [idleSwordX, 0.12, -0.22],
          ]),
          qTrack('BoneForearmR', [0, heavyDuration * 0.38, heavyDuration * 0.62, heavyDuration], [
            [-0.35, 0, 0],
            [-0.18, 0, 0],
            [-0.08, 0, 0],
            [-0.58, 0, 0],
          ]),
          qTrack('BoneArmL', [0, heavyDuration * 0.38, heavyDuration * 0.62, heavyDuration], [
            [-1.35, 0.25, 0.25],
            [-2.15, 0.3, 0.2],
            [0.55, -0.2, 0.35],
            [-0.36, -0.1, 0.28],
          ]),
          qTrack('BoneThighL', [0, heavyDuration * 0.38, heavyDuration * 0.62, heavyDuration], [
            [-0.25, 0, 0.08],
            [-0.65, 0, 0.08],
            [-0.62, 0, 0.1],
            [-0.14, 0, 0.06],
          ]),
          qTrack('BoneShinL', [0, heavyDuration * 0.38, heavyDuration * 0.62, heavyDuration], [
            [0.45, 0, 0],
            [1.05, 0, 0],
            [0.95, 0, 0],
            [0.24, 0, 0],
          ]),
        ]);

  const martialArtsCasting = new THREE.AnimationClip('martial_arts_casting', 0.78, [
    pTrack('BoneHips', [0, 0.28, 0.5, 0.78], [
      [0, hipBaseY, 0],
      [0, hipBaseY + (variant === 'cultist' ? 0.18 : -0.08), 0],
      [0, hipBaseY + (variant === 'cultist' ? 0.12 : -0.02), 0],
      [0, hipBaseY, 0],
    ]),
    qTrack('BoneSpine', [0, 0.28, 0.5, 0.78], [
      [0.12, -0.5, 0],
      [variant === 'cultist' ? -0.22 : 0.18, -0.78, 0],
      [0.26, 0.68, 0],
      [stancePitch, 0.14, 0],
    ]),
    qTrack('BoneArmR', [0, 0.28, 0.5, 0.78], [
      [-0.65, -0.35, -0.4],
      [variant === 'cultist' ? -2.1 : -1.15, -0.65, -0.85],
      [-1.4, 0.55, -0.25],
      [idleSwordX, 0.12, -0.22],
    ]),
    qTrack('BoneArmL', [0, 0.28, 0.5, 0.78], [
      [-0.85, 0.2, 0.35],
      [variant === 'cultist' ? -2.15 : -1.35, 0.3, 0.22],
      [-1.1, -0.2, 0.45],
      [-0.36, -0.1, 0.28],
    ]),
  ]);

  const dodgeClip = new THREE.AnimationClip('dodge', 0.48, [
    pTrack('BoneHips', [0, 0.22, 0.48], [
      [0, hipBaseY, 0],
      [-0.95, hipBaseY - 0.1, 0.12],
      [0, hipBaseY, 0],
    ]),
    qTrack('BoneSpine', [0, 0.22, 0.48], [
      [0.14, 0.15, 0],
      [0.28, 0.45, 0.42],
      [stancePitch, 0.14, 0],
    ]),
    qTrack('BoneArmR', [0, 0.22, 0.48], [
      [idleSwordX, 0, -0.25],
      [0.35, 0, -0.55],
      [idleSwordX, 0.12, -0.22],
    ]),
    qTrack('BoneThighL', [0, 0.22, 0.48], [
      [-0.14, 0, 0.06],
      [-0.48, 0, 0.24],
      [-0.14, 0, 0.06],
    ]),
    qTrack('BoneShinL', [0, 0.22, 0.48], [
      [0.24, 0, 0],
      [0.72, 0, 0],
      [0.24, 0, 0],
    ]),
  ]);

  const parryClip = new THREE.AnimationClip('parry', 0.48, [
    pTrack('BoneHips', [0, 0.16, 0.48], [
      [0, hipBaseY, 0],
      [0, hipBaseY - 0.09, -0.1],
      [0, hipBaseY, 0],
    ]),
    qTrack('BoneSpine', [0, 0.16, 0.48], [
      [0.08, 0.2, 0],
      [-0.08, -0.45, -0.06],
      [stancePitch, 0.14, 0],
    ]),
    qTrack('BoneArmR', [0, 0.16, 0.48], [
      [-0.95, 0.15, -0.18],
      [-1.38, 0.35, 0.28],
      [idleSwordX, 0.12, -0.22],
    ]),
    qTrack('BoneForearmR', [0, 0.16, 0.48], [
      [-0.85, 0, 0],
      [-1.18, 0, 0],
      [-0.58, 0, 0],
    ]),
    qTrack('BoneArmL', [0, 0.16, 0.48], [
      [-0.95, -0.2, 0.2],
      [-1.32, -0.35, -0.18],
      [-0.36, -0.1, 0.28],
    ]),
    qTrack('BoneForearmL', [0, 0.16, 0.48], [
      [-0.8, 0, 0],
      [-1.1, 0, 0],
      [-0.65, 0, 0],
    ]),
  ]);

  const counterattackClip = new THREE.AnimationClip('counterattack', 0.72, [
    pTrack('BoneHips', [0, 0.2, 0.44, 0.72], [
      [0, hipBaseY - 0.02, 0],
      [0, hipBaseY - 0.08, 0.15],
      [0, hipBaseY - 0.02, 0.18],
      [0, hipBaseY, 0],
    ]),
    qTrack('BoneSpine', [0, 0.2, 0.44, 0.72], [
      [0.12, -0.78, 0],
      [0.34, 0.95, 0.1],
      [0.24, 0.7, 0],
      [stancePitch, 0.14, 0],
    ]),
    qTrack('BoneArmR', [0, 0.2, 0.44, 0.72], [
      [-1.55, -0.4, -0.9],
      [0.68, 0.95, -0.32],
      [0.3, 0.45, -0.2],
      [idleSwordX, 0.12, -0.22],
    ]),
    qTrack('BoneForearmR', [0, 0.2, 0.44, 0.72], [
      [-0.25, 0, 0],
      [-0.08, 0, 0],
      [-0.25, 0, 0],
      [-0.58, 0, 0],
    ]),
  ]);

  const hitReaction = new THREE.AnimationClip('hit_reaction', 0.44, [
    pTrack('BoneHips', [0, 0.14, 0.44], [
      [0, hipBaseY, 0],
      [0, hipBaseY - 0.06, -0.14],
      [0, hipBaseY, 0],
    ]),
    qTrack('BoneSpine', [0, 0.14, 0.44], [
      [stancePitch, 0, 0],
      [-0.44, 0.24, -0.12],
      [stancePitch, 0.14, 0],
    ]),
    qTrack('BoneHead', [0, 0.14, 0.44], [
      [0, 0, 0],
      [-0.36, 0.2, 0],
      [0, 0, 0],
    ]),
    qTrack('BoneArmR', [0, 0.14, 0.44], [
      [idleSwordX, 0, -0.22],
      [0.42, 0, -0.58],
      [idleSwordX, 0.12, -0.22],
    ]),
  ]);

  const staggerClip = new THREE.AnimationClip('stagger', 1.4, [
    pTrack('BoneHips', [0, 0.7, 1.4], [
      [0, hipBaseY - 0.16, 0],
      [0, hipBaseY - 0.19, 0],
      [0, hipBaseY - 0.16, 0],
    ]),
    qTrack('BoneSpine', [0, 0.7, 1.4], [
      [0.38, 0.08, -0.06],
      [0.42, -0.08, 0.06],
      [0.38, 0.08, -0.06],
    ]),
    qTrack('BoneHead', [0, 0.7, 1.4], [
      [0.25, -0.14, 0],
      [0.28, 0.14, 0],
      [0.25, -0.14, 0],
    ]),
    qTrack('BoneArmR', [0, 1.4], [
      [0.28, 0, -0.35],
      [0.28, 0, -0.35],
    ]),
    qTrack('BoneThighL', [0, 1.4], [
      [-0.45, 0, 0.08],
      [-0.45, 0, 0.08],
    ]),
    qTrack('BoneShinL', [0, 1.4], [
      [0.75, 0, 0],
      [0.75, 0, 0],
    ]),
  ]);

  const deathClip = new THREE.AnimationClip('death', 0.9, [
    pTrack('BoneHips', [0, 0.45, 0.9], [
      [0, hipBaseY - 0.02, 0],
      [0, 0.48, -0.18],
      [0, 0.2, -0.36],
    ]),
    qTrack('BoneSpine', [0, 0.45, 0.9], [
      [0.12, 0, 0],
      [-0.65, 0.2, 0.12],
      [-1.38, 0.25, 0.18],
    ]),
    qTrack('BoneArmR', [0, 0.9], [
      [idleSwordX, 0, -0.22],
      [0.35, 0, -0.85],
    ]),
    qTrack('BoneArmL', [0, 0.9], [
      [-0.36, 0, 0.28],
      [0.28, 0, 0.85],
    ]),
  ]);

  const victoryClip = new THREE.AnimationClip('victory', 1.8, [
    pTrack('BoneHips', [0, 0.9, 1.8], [
      [0, hipBaseY + 0.02, 0],
      [0, hipBaseY + 0.04, 0],
      [0, hipBaseY + 0.02, 0],
    ]),
    qTrack('BoneSpine', [0, 0.9, 1.8], [
      [-0.04, 0.08, 0],
      [-0.06, 0.1, 0],
      [-0.04, 0.08, 0],
    ]),
    qTrack('BoneArmR', [0, 0.45, 1.8], [
      [idleSwordX, 0, -0.22],
      [-1.25, -0.1, -0.12],
      [-1.2, -0.1, -0.14],
    ]),
    qTrack('BoneForearmR', [0, 0.45, 1.8], [
      [-0.58, 0, 0],
      [-0.22, 0, 0],
      [-0.24, 0, 0],
    ]),
  ]);

  return [
    combatIdle,
    forwardDash,
    basicSwordAttack,
    heavySwordAttack,
    martialArtsCasting,
    dodgeClip,
    parryClip,
    counterattackClip,
    hitReaction,
    staggerClip,
    deathClip,
    victoryClip,
  ];
}
