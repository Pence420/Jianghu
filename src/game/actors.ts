import { finishCharacterMaterial } from './inkMaterial';
import * as THREE from 'three';
import {
  CharacterAnimationController,
  CharacterAssetCache,
  REQUIRED_EXTERNAL_GLB_ASSETS,
} from './assetPipeline';
import type { CharacterActorRig } from './models';
import type { WeaponClass } from './types';

// Keep the same scene root and combat indicators while a rig streams in.
export class ActorLibrary {
  private cache = new CharacterAssetCache();
  private currentWeapon: WeaponClass = 'jian';
  private equipped?: (weapon: WeaponClass) => void;

  setWeapon(weapon: WeaponClass) {
    this.currentWeapon = weapon;
    this.equipped?.(weapon);
  }

  async mount(rig: CharacterActorRig) {
    const spec = REQUIRED_EXTERNAL_GLB_ASSETS[rig.archetype];
    let disposed = false;
    const release = rig.dispose;
    rig.dispose = () => {
      disposed = true;
      release();
    };
    const entry = await this.cache.loadGlbTemplate(spec.expectedPath);
    if (disposed || !entry) return;
    if (spec.requiredClips.some((name) => !entry.animations.some((a) => a.name === name))) {
      console.warn('Incomplete combat clips', spec.expectedPath);
      return;
    }
    const instance = this.cache.instantiateCached(spec.expectedPath);
    if (!instance) return;
    const { root, clips } = instance;
    const mount = root.getObjectByName('WeaponMount_R');
    if (!mount) return;
    const materials = new Map<THREE.Material, THREE.MeshStandardMaterial>();
    const fabrics = new Map<THREE.Material, THREE.MeshStandardMaterial>();
    const skeletons = new Set<THREE.Skeleton>();
    root.traverse((node) => {
      if (!(node instanceof THREE.Mesh)) return;
      node.castShadow = true;
      // Animated bounds exceed the exported bind pose during lunges.
      node.frustumCulled = false;
      if (node instanceof THREE.SkinnedMesh) skeletons.add(node.skeleton);
      const local = (source: THREE.MeshStandardMaterial) => {
        const cloth = node.name.startsWith('Hanfu') && !!source.map;
        const cache = cloth ? fabrics : materials;
        if (!cache.has(source)) {
          const material = source.clone();
          finishCharacterMaterial(material, cloth);
          cache.set(source, material);
        }
        return cache.get(source)!;
      };
      node.material = Array.isArray(node.material) ? node.material.map(local) : local(node.material);
    });
    rig.hitFlashMaterials = [...materials.values(), ...fabrics.values()].filter(
      (m) => !m.emissive.getHex(),
    );
    root.scale.setScalar(spec.scale);
    const previous = rig.anim.currentClip;
    rig.anim.dispose();
    rig.anim = new CharacterAnimationController(root, clips);
    if (previous !== 'combat_idle')
      rig.anim.play(previous, 0, 1, !['death', 'victory', 'stagger', 'forward_dash'].includes(previous));
    rig.hipsBone.visible = false;
    rig.root.add(root);
    if (rig.phase2Group) root.getObjectByName('Chest')?.add(rig.phase2Group);
    mount.add(rig.weaponBaseMarker, rig.weaponTipMarker);
    rig.weaponBaseMarker.position.set(0, 0.08, 0);
    rig.weaponTipMarker.position.set(
      0,
      rig.archetype === 'spear_disciple' ? 1.23 : rig.archetype === 'poison_assassin' ? 0.36 : 0.94,
      0,
    );
    if (rig.archetype === 'player') {
      const sword = root.getObjectByName('Sword');
      const variants = rig.weaponVariants!;
      for (const weapon of [variants.dao, variants.qiang]) {
        if (!weapon) continue;
        weapon.rotation.x = weapon === variants.qiang ? 0 : -Math.PI * 0.42;
        mount.add(weapon);
      }
      this.equipped = (cls) => {
        if (sword) sword.visible = cls === 'jian';
        if (variants.dao) variants.dao.visible = cls === 'dao';
        if (variants.qiang) variants.qiang.visible = cls === 'qiang';
        rig.weaponTipMarker.position.set(0, cls === 'qiang' ? 1.69 : cls === 'dao' ? 1.24 : 0.95, 0);
      };
      this.equipped(this.currentWeapon);
    }
    rig.dispose = () => {
      rig.anim.dispose();
      rig.root.remove(root);
      if (rig.phase2Group) rig.spineBone.add(rig.phase2Group);
      if (rig.archetype === 'player') {
        this.equipped = undefined;
        for (const variant of Object.values(rig.weaponVariants ?? {})) rig.weaponMount.add(variant);
      }
      fabrics.forEach((m) => m.dispose());
      materials.forEach((m) => m.dispose());
      skeletons.forEach((s) => s.dispose());
      release();
    };
  }

  dispose() {
    this.cache.disposeAll();
  }
}
