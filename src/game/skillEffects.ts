import * as THREE from 'three';
import type { MartialArtDef } from './types';

// Blade-width tapers into a fine point at both ends of each brushstroke.
function brushArc() {
  const points: number[] = [],
    indices: number[] = [];
  for (let i = 0; i <= 64; i++) {
    const u = i / 64,
      angle = u * Math.PI * 1.4;
    const width = 0.13 * Math.pow(Math.sin(Math.PI * u), 1.25) * (1 - 0.55 * u);
    for (const radius of [1 - width, 1]) {
      points.push(radius * Math.cos(angle), radius * Math.sin(angle), 0);
    }
    const k = i * 2;
    if (i) indices.push(k - 2, k - 1, k, k, k - 1, k + 1);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  geo.setIndex(indices);
  return geo;
}

// One instanced draw per burst, with independent lifetimes for overlapping hits.
export class SkillEffects extends THREE.Group {
  private readonly shard = new THREE.OctahedronGeometry(1);
  private readonly arc = brushArc();
  private readonly dummy = new THREE.Object3D();
  private active: Array<{
    mesh: THREE.InstancedMesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
    art: MartialArtDef;
    age: number;
  }> = [];

  burst(art: MartialArtDef, point: THREE.Vector3, speed: number, angle = 0) {
    const arcs =
      art.isDefensive ||
      art.id === 'azure_dragon_slash' ||
      art.id === 'solstice_thunder_arc' ||
      ['slash', 'bleed', 'qi'].includes(art.damageType);
    const mat = new THREE.MeshBasicMaterial({
      color: art.accentHex,
      transparent: true,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    });
    const mesh = new THREE.InstancedMesh(arcs ? this.arc : this.shard, mat, arcs ? 2 + art.hits : 18);
    mesh.frustumCulled = false;
    mesh.position.copy(point);
    // Local XY is the visible plane of the side-on duel.
    mesh.rotation.set(0, Math.PI / 2, angle, 'YXZ');
    mesh.position.y += 1.03;
    mesh.userData.speed = speed;
    this.active.push({ mesh, art, age: 0 });
    this.add(mesh);
    this.tick(0);
  }

  tick(dt: number) {
    for (let j = this.active.length - 1; j >= 0; j--) {
      const effect = this.active[j],
        { mesh, art } = effect;
      const t = (effect.age += (dt * mesh.userData.speed) / (art.category === 'ultimate' ? 0.85 : 0.55));
      if (t >= 1) {
        this.remove(mesh);
        mesh.dispose();
        mesh.material.dispose();
        this.active.splice(j, 1);
        continue;
      }
      mesh.material.opacity = 0.9 * (1 - t * t);
      const radius = (1 - (1 - t) ** 3) * (art.category === 'ultimate' ? 1.6 : 1);
      for (let i = 0; i < mesh.count; i++) {
        const d = this.dummy,
          a = i * 2.4 + t * 1.7;
        d.position.set(0, 0, 0);
        if (mesh.geometry === this.arc) {
          d.rotation.set(art.isDefensive ? 1.5 : i * 0.65, art.isDefensive ? 0.2 : 0.5, a + t * 4);
          d.position.y = art.isDefensive ? t * 1.5 - 0.9 + i * 0.25 : (i - 1) * 0.14;
          d.scale.setScalar(0.2 + radius * (0.8 + i * 0.16));
          switch (art.id) {
            case 'iron_mountain_shoulder':
              d.rotation.set(Math.PI / 2, 0, a);
              d.position.y = -0.96 + i * 0.07;
              break;
            case 'crescent_sword_qi':
              d.rotation.set(0.32, 0, t * 3 + i * 0.26);
              d.scale.y *= 0.56;
              break;
            case 'heavenly_gale_thrust':
              d.rotation.set(0, 0, a);
              d.position.z = (i - 1) * 0.6 - t;
              d.scale.multiplyScalar(0.55);
              break;
            case 'shadow_blade':
              d.rotation.set(0, 0, (i % 2 ? -1 : 1) * 0.75 + t);
              d.scale.y *= 0.24;
              break;
            case 'blood_moon_flurry':
              d.position.y = Math.cos(a) * 0.62;
              d.rotation.set(0.4, a, 6 * t);
              break;
            case 'azure_dragon_slash':
              d.rotation.set(1.25, 0.35, a);
              d.position.y = t * 2 - 1 + i * 0.24;
              break;
            case 'solstice_thunder_arc':
              d.rotation.set((i * Math.PI) / 4, t * 4, a);
              d.scale.multiplyScalar(1.1);
              break;
          }
        } else {
          const rising = art.damageType === 'fire' || art.damageType === 'poison';
          const r = radius * (0.42 + (0.52 * (i % 4)) / 3);
          d.position.set(
            r * Math.cos(a),
            rising ? t * 1.8 - 0.68 : Math.sin(i * 7) * radius,
            r * Math.sin(a),
          );
          d.rotation.set(rising ? 0 : a, a, i);
          d.scale.set(
            0.036,
            art.damageType === 'frost' || art.damageType === 'pierce' ? 0.39 : 0.13,
            0.044,
          );
        }
        if (art.id === 'crimson_lotus') {
          const petal = (i / mesh.count) * Math.PI * 2;
          d.position.set(
            radius * Math.cos(petal),
            -0.7 + radius * (0.5 + 0.22 * (i % 3)),
            radius * Math.sin(petal),
          );
          d.rotation.set(0, -petal, 1.18 - radius);
          d.scale.set(0.075, 0.42 * (1 - t), 0.135);
        }
        if (art.id === 'venom_mist_palm') {
          d.scale.setScalar(0.05 + 0.11 * t);
          d.position.y *= 0.55;
        }
        d.updateMatrix();
        mesh.setMatrixAt(i, d.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    }
  }
  dispose() {
    this.tick(10);
    this.arc.dispose();
    this.shard.dispose();
  }
}
