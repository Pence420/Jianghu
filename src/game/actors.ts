import * as THREE from 'three';
import { CharacterAnimationController } from './assetPipeline';
import { createStatusAuraGroup } from './models';
import { cast, samplePose, timings, type Fighter } from './spriteMotion';
import { drawFighter } from './spriteArt';
import type { ProceduralTextureSet } from './textures';
import type { WeaponClass } from './types';

interface Appearance {
  glint?: number;
  unblockable?: boolean;
  reverse?: boolean;
  strikeIndex?: number;
  phase: string;
  hitFlash: number;
  counterStance: boolean;
  chargeTurns: number;
  flowingWater: boolean;
  phase2: boolean;
  phase3?: boolean;
}

// A dynamic transparent sheet per fighter. Keep the existing action clock for
// hit stop, speed changes, paused windups and multi-hit event synchronization.
export function createSpriteRig(
  archetype: Fighter,
  uid: string,
  textures: ProceduralTextureSet,
  spacing = 1,
) {
  const root = new THREE.Group();
  const hero = archetype === 'player';
  const costume = cast[archetype];
  const scale = costume.scale * spacing;
  const canvas = document.createElement('canvas');
  canvas.width = 864;
  canvas.height = 576;
  const ctx = canvas.getContext('2d')!;
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.generateMipmaps = false;
  map.minFilter = THREE.LinearFilter;
  const sheet = new THREE.Sprite(
    new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, toneMapped: false, fog: false }),
  );
  sheet.center.set(0.5, 0.125);
  sheet.scale.set(5.76, 3.84, 1);
  const weaponBaseMarker = new THREE.Object3D();
  const weaponTipMarker = new THREE.Object3D();
  const statusAuras = createStatusAuraGroup(costume.scale);
  function decal(size: number, tex: THREE.Texture, color: number, opacity: number) {
    const plane = new THREE.Mesh(
      new THREE.PlaneGeometry(size, size),
      new THREE.MeshBasicMaterial({ map: tex, color, transparent: true, depthWrite: false, opacity }),
    );
    plane.rotation.x = -Math.PI / 2;
    return plane;
  }
  const contactShadow = decal(1.7, textures.softShadow, 0xffffff, 0.72);
  contactShadow.position.y = 0.02;
  const targetRing = decal(costume.scale * 2, textures.goldCircleSigil, hero ? 0xffffff : 0xf94949, 0);
  targetRing.position.y = 0.032;
  const shieldOrb = hero
    ? new THREE.Mesh(
        new THREE.SphereGeometry(0.94, 16, 12),
        new THREE.MeshBasicMaterial({
          color: 0x76ab9d,
          transparent: true,
          opacity: 0,
          wireframe: true,
          depthWrite: false,
        }),
      )
    : undefined;
  if (shieldOrb) {
    shieldOrb.position.y = 1.02;
    root.add(shieldOrb);
  }
  root.add(
    sheet,
    weaponBaseMarker,
    weaponTipMarker,
    contactShadow,
    targetRing,
    ...Object.values(statusAuras),
  );
  const anim = new CharacterAnimationController(
    root,
    Object.entries(timings).map(([name, duration]) => new THREE.AnimationClip(name, duration, [])),
  );
  const offset = Array.from(uid).reduce((v, ch) => (v * 31 + ch.charCodeAt(0)) % 997, 0) / 127;
  let growth = 0, sky = 0;
  let last = -1,
    previous = '',
    lastWeapon = '';
  let from: ReturnType<typeof samplePose> | undefined,
    changed = -1;
  let pose: ReturnType<typeof samplePose> | undefined;
  function paint(time: number, selected: WeaponClass, m: Appearance) {
    const clip = anim.currentClip;
    const strike = m.phase === 'windup' || m.phase === 'strike' ? (m.strikeIndex ?? 1) : 1;
    const sequence = clip + strike;
    const action = anim.actions.get(clip)!;
    const weapon = hero ? selected : costume.weapon;
    const idle = clip === 'combat_idle';
    if (
      previous === sequence &&
      lastWeapon === weapon &&
      time - last < (idle && m.hitFlash <= 0 ? 1 / 40 : 1 / 90) - 0.001
    )
      return;
    const t = action.time / action.getClip().duration;
    const frame = samplePose(archetype, weapon, clip, t, time + offset, m.phase === 'return', strike);
    // Ease into a new stance without filtering the actual strike/contact frames.
    if (previous !== sequence) {
      from = time - last < 0.1 ? pose : undefined;
      changed = last;
    }
    const progress = (time - changed) / (clip === 'hit_reaction' || clip === 'parry' ? 0.035 : 0.095);
    if (from && progress < 1) {
      for (const key of Object.keys(frame) as (keyof typeof frame)[]) {
        const delta = frame[key] - from[key];
        const rotation = delta - 360 * Math.round(delta / 360);
        frame[key] = from[key] + (key === 'blade' ? rotation : delta) * (1 - (1 - progress) ** 2);
      }
    }
    // Let ribbons and loose silk settle after the torso stops. Use elapsed
    // seconds so the response stays consistent across frame rates.
    if (pose && time - last < 0.16) {
      frame.wind = THREE.MathUtils.damp(pose.wind, frame.wind, 13, time - last);
      frame.head = THREE.MathUtils.damp(pose.head, frame.head, 24, time - last);
    }
    pose = frame;
    previous = sequence;
    lastWeapon = weapon;
    const step = last < 0 ? 1 : Math.min(1, Math.max(0,time-last)*1.8);
    growth = m.phase2 ? Math.min(1, growth+step) : Math.max(0,growth-step);
    sky = m.phase3 ? Math.min(1, sky+step) : Math.max(0,sky-step);
    last = time;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.save();
    ctx.translate(canvas.width / 2, canvas.height * 0.875);
    const s = 1.5 * scale;
    ctx.scale(hero && !m.reverse ? s : -s, s);
    const { base, tip } = drawFighter(ctx, archetype, weapon, frame, time + offset, m.phase2, growth,sky);
    if (m.phase === 'windup' && m.glint) {
      ctx.save();
      ctx.translate(tip[0], tip[1]);
      ctx.globalAlpha = m.glint;
      ctx.rotate(time * 2);
      ctx.scale(0.45 + 0.65 * m.glint, 0.45 + 0.65 * m.glint);
      ctx.shadowColor = ctx.fillStyle = m.unblockable ? '#ff4124' : '#ffda72';
      ctx.shadowBlur = 14;
      const star = new Path2D('M-29 0L-4 -3 0 -20 3 -3 29 0 4 3 0 20 -3 4Z');
      ctx.fill(star);
      ctx.scale(0.62, 0.62);
      ctx.fillStyle = '#fffde4';
      ctx.fill(star);
      ctx.restore();
    }
    ctx.restore();
    weaponBaseMarker.position.set(0, -base[1], base[0]).multiplyScalar(scale / 100);
    weaponTipMarker.position.set(0, -tip[1], tip[0]).multiplyScalar(scale / 100);
    if (m.hitFlash > 0.02 || m.chargeTurns || m.counterStance || m.flowingWater) {
      ctx.save();
      ctx.globalCompositeOperation = 'source-atop';
      ctx.globalAlpha =
        m.hitFlash > 0.02 ? Math.min(0.86, m.hitFlash * 0.85) : 0.21 + 0.09 * Math.sin(time * 6);
      ctx.fillStyle =
        m.hitFlash > 0.02
          ? '#ffcfbd'
          : m.flowingWater
            ? '#82bec9'
            : m.counterStance
              ? '#ffbf43'
              : '#b968ff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.restore();
    }
    sheet.material.opacity = frame.fade;
    map.needsUpdate = true;
  }
  function dispose() {
    anim.dispose();
    map.dispose();
    sheet.material.dispose();
    root.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        obj.material.dispose();
      }
    });
  }
  return {
    uid,
    archetype,
    root,
    anim,
    paint,
    sheet,
    weaponBaseMarker,
    weaponTipMarker,
    statusAuras,
    contactShadow,
    targetRing,
    shieldOrb,
    dispose,
  };
}
export type SpriteRig = ReturnType<typeof createSpriteRig>;
