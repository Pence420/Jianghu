import * as THREE from 'three';
import {
  CharacterAnimationController,
  buildWuxiaAnimationClips,
} from './assetPipeline';
import type { ProceduralTextureSet } from './textures';
import type { EnemyArchetypeId, GraphicsQuality, StatusEffectId, WeaponClass } from './types';

export interface StatusAuraGroup {
  burnRing: THREE.Mesh;
  bleedRing: THREE.Mesh;
  poisonRing: THREE.Mesh;
  freezeRing: THREE.Mesh;
  stunRing: THREE.Mesh;
}

export interface CharacterActorRig {
  uid: string;
  archetype: 'player' | EnemyArchetypeId;
  root: THREE.Group;
  hipsBone: THREE.Group;
  spineBone: THREE.Group;
  headBone: THREE.Group;
  weaponMount: THREE.Group;
  weaponTipMarker: THREE.Object3D;
  weaponBaseMarker: THREE.Object3D;
  capeMesh?: THREE.Mesh;
  shieldOrb?: THREE.Mesh;
  targetRing: THREE.Mesh;
  contactShadow: THREE.Mesh;
  statusAuras: StatusAuraGroup;
  anim: CharacterAnimationController;
  hitFlashMaterials: THREE.MeshStandardMaterial[] | THREE.MeshToonMaterial[];
  phase2Group?: THREE.Group;
  weaponVariants?: Partial<Record<WeaponClass, THREE.Group>>;
  dispose: () => void;
}

// ============================================================================
// SUMI-E ANIME CEL-SHADING & INK CONTOUR HELPERS
// ============================================================================

let _sumiGradientMap: THREE.DataTexture | null = null;
function getSumiGradientMap(): THREE.DataTexture {
  if (_sumiGradientMap) return _sumiGradientMap;
  const width = 64;
  const data = new Uint8Array(width);
  for (let i = 0; i < width; i++) {
    const t = i / (width - 1);
    let val = 255;
    if (t < 0.34) {
      val = 96;
    } else if (t < 0.39) {
      val = Math.round(96 + ((t - 0.34) / 0.05) * (174 - 96));
    } else if (t < 0.68) {
      val = 174;
    } else if (t < 0.73) {
      val = Math.round(174 + ((t - 0.68) / 0.05) * (255 - 174));
    }
    data[i] = val;
  }
  const tex = new THREE.DataTexture(data, width, 1, THREE.RedFormat);
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  _sumiGradientMap = tex;
  return tex;
}

interface SumiToonOptions {
  color: THREE.ColorRepresentation;
  map?: THREE.Texture | null;
  bumpMap?: THREE.Texture | null;
  bumpScale?: number;
  side?: THREE.Side;
  rimHex?: THREE.ColorRepresentation;
  rimStrength?: number;
  isHair?: boolean;
  isSkin?: boolean;
}

function createSumiToonMaterial(opts: SumiToonOptions): THREE.MeshToonMaterial {
  const mat = new THREE.MeshToonMaterial({
    color: opts.color,
    gradientMap: getSumiGradientMap(),
    map: opts.map ?? null,
    bumpMap: opts.bumpMap ?? null,
    bumpScale: opts.bumpScale ?? 0.02,
    side: opts.side ?? THREE.FrontSide,
  });

  const rimColor = new THREE.Color(opts.rimHex ?? 0xded8c8);
  const rimStrength = opts.rimStrength ?? 0.28;
  const isHair = Boolean(opts.isHair);
  const isSkin = Boolean(opts.isSkin);

  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uCelRimColor = { value: rimColor };
    shader.uniforms.uCelRimStrength = { value: rimStrength };
    shader.uniforms.uIsHair = { value: isHair ? 1.0 : 0.0 };
    shader.uniforms.uIsSkin = { value: isSkin ? 1.0 : 0.0 };

    shader.fragmentShader =
      `uniform vec3 uCelRimColor;\nuniform float uCelRimStrength;\nuniform float uIsHair;\nuniform float uIsSkin;\n` +
      shader.fragmentShader;

    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <dithering_fragment>',
      `
      #include <dithering_fragment>
      float nLen = length(vNormal);
      float vLen = length(vViewPosition);
      if (nLen > 0.0001 && vLen > 0.0001) {
        vec3 nSafe = vNormal / nLen;
        vec3 vSafe = vViewPosition / vLen;
        float ndv = max(0.0, dot(nSafe, vSafe));
        float rim = 1.0 - ndv;
        float upperMask = smoothstep(-0.25, 0.45, nSafe.y);
        float crispRim = smoothstep(0.58, 0.80, rim) * upperMask * uCelRimStrength;
        gl_FragColor.rgb = mix(gl_FragColor.rgb, uCelRimColor, crispRim);
        float underShadow = smoothstep(0.60, 0.92, rim) * (1.0 - upperMask);
        vec3 inkShade = mix(vec3(0.04, 0.045, 0.065), vec3(0.22, 0.13, 0.14), uIsSkin * 0.5);
        gl_FragColor.rgb = mix(gl_FragColor.rgb, inkShade, underShadow * 0.44);
        if (uIsHair > 0.5) {
          float hairAngle = nSafe.y * 0.85 + nSafe.z * 0.35;
          float hairHalo = smoothstep(0.18, 0.34, hairAngle) * (1.0 - smoothstep(0.38, 0.52, hairAngle));
          gl_FragColor.rgb += vec3(0.16, 0.18, 0.22) * hairHalo * (0.4 + 0.6 * ndv);
        }
      }
      `
    );
  };
  mat.customProgramCacheKey = () =>
    `sumi_toon_${rimStrength.toFixed(2)}_${isHair ? 1 : 0}_${isSkin ? 1 : 0}`;
  return mat;
}

function applySumiCelMetal(mat: THREE.MeshStandardMaterial, rimStrength = 0.26) {
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uInkRimStrength = { value: rimStrength };
    shader.fragmentShader = 'uniform float uInkRimStrength;\n' + shader.fragmentShader;
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <dithering_fragment>',
      `
      #include <dithering_fragment>
      float nLen = length(vNormal);
      float vLen = length(vViewPosition);
      if (nLen > 0.0001 && vLen > 0.0001) {
        vec3 nSafe = vNormal / nLen;
        vec3 vSafe = vViewPosition / vLen;
        float rim = 1.0 - max(0.0, dot(nSafe, vSafe));
        float upperMask = smoothstep(-0.18, 0.5, nSafe.y);
        float brightRim = smoothstep(0.54, 0.80, rim) * upperMask * (0.24 + uInkRimStrength * 0.4);
        float inkShadow = smoothstep(0.62, 0.94, rim) * (1.0 - upperMask) * (uInkRimStrength * 0.65);
        gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(0.92, 0.90, 0.84), brightRim);
        gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(0.03, 0.035, 0.045), inkShadow);
      }
      `
    );
  };
  mat.customProgramCacheKey = () => `sumi_cel_metal_${rimStrength.toFixed(2)}`;
}

const _inkOutlineCache = new Map<number, THREE.ShaderMaterial>();
function getInkOutlineMaterial(thickness: number): THREE.ShaderMaterial {
  const key = Math.round(thickness * 10000);
  const existing = _inkOutlineCache.get(key);
  if (existing) return existing;

  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uInkThickness: { value: thickness },
      uInkColor: { value: new THREE.Color(0x090a0e) },
    },
    side: THREE.BackSide,
    polygonOffset: true,
    polygonOffsetFactor: 2,
    polygonOffsetUnits: 2,
    vertexShader: `
      uniform float uInkThickness;
      void main() {
        float nLen = length(normal);
        vec3 safeN = nLen > 0.0001 ? normal / nLen : vec3(0.0);
        vec3 displaced = position + safeN * uInkThickness;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(displaced, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uInkColor;
      void main() {
        gl_FragColor = vec4(uInkColor, 1.0);
      }
    `,
  });
  mat.userData.shared = true;
  _inkOutlineCache.set(key, mat);
  return mat;
}

function addInkContour(mesh: THREE.Mesh, thickness = 0.0065) {
  const outline = new THREE.Mesh(mesh.geometry, getInkOutlineMaterial(thickness));
  outline.castShadow = false;
  outline.receiveShadow = false;
  mesh.add(outline);
}

// ============================================================================
// ANATOMICAL LOFT & SCULPTED GEOMETRY BUILDERS
// ============================================================================

function createSculptedAnimeHeadGeo(radius = 0.116, feminine = false): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(radius, 32, 24);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const uv = geo.attributes.uv as THREE.BufferAttribute;

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    const ny = y / radius;
    const nz = z / radius;

    if (ny < 0.05) {
      const jawT = Math.min(1, (0.05 - ny) / 1.05);
      x *= THREE.MathUtils.lerp(1.0, feminine ? 0.5 : 0.58, Math.pow(jawT, 1.2));
      if (nz > 0) {
        z *= THREE.MathUtils.lerp(1.0, 0.86, jawT * 0.7);
        y -= jawT * jawT * radius * 0.09;
      } else {
        z *= THREE.MathUtils.lerp(1.0, 0.72, jawT);
      }
    }

    if (nz > 0.15) {
      z *= 0.91;
      if (ny > -0.34 && ny < 0.04 && Math.abs(x) < radius * 0.22) {
        const noseX = 1.0 - Math.abs(x) / (radius * 0.22);
        const noseY = 1.0 - Math.abs(ny + 0.15) / 0.19;
        if (noseY > 0) {
          z += Math.pow(noseX, 1.6) * Math.pow(noseY, 0.85) * radius * 0.12;
        }
      }
    }

    y *= 1.09;
    x *= feminine ? 0.91 : 0.94;
    pos.setXYZ(i, x, y, z);

    if (z >= -radius * 0.18) {
      uv.setXY(
        i,
        THREE.MathUtils.clamp(0.5 + x / (radius * 2.02), 0.06, 0.94),
        THREE.MathUtils.clamp(0.49 + y / (radius * 2.28), 0.06, 0.94)
      );
    } else {
      uv.setXY(i, 0.03, 0.03);
    }
  }

  geo.computeVertexNormals();
  return geo;
}

interface LoftSection {
  y: number;
  rx: number;
  rz: number;
  chestSculpt?: number;
}

function createLoftedBodyGeo(sections: LoftSection[], radialSegs = 24): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const ringVerts = radialSegs + 1;
  const minY = sections[0].y;
  const maxY = sections[sections.length - 1].y;
  const spanY = Math.max(0.001, maxY - minY);

  for (let s = 0; s < sections.length; s++) {
    const sec = sections[s];
    const vCoord = (sec.y - minY) / spanY;
    for (let r = 0; r <= radialSegs; r++) {
      const uCoord = r / radialSegs;
      const ang = uCoord * Math.PI * 2;
      const sinA = Math.sin(ang);
      const cosA = Math.cos(ang);
      const px = sinA * sec.rx;
      let pz = cosA * sec.rz;
      if (sec.chestSculpt && cosA > 0.25) {
        pz += Math.sin(Math.abs(sinA) * Math.PI) * sec.chestSculpt * (cosA - 0.25);
      }
      positions.push(px, sec.y, pz);
      uvs.push(uCoord, vCoord);
    }
  }

  for (let s = 0; s < sections.length - 1; s++) {
    for (let r = 0; r < radialSegs; r++) {
      const a = s * ringVerts + r;
      const b = (s + 1) * ringVerts + r;
      const c = (s + 1) * ringVerts + (r + 1);
      const d = s * ringVerts + (r + 1);
      indices.push(a, b, d, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function createTaperedLimbGeo(
  topRx: number,
  topRz: number,
  midRx: number,
  midRz: number,
  botRx: number,
  botRz: number,
  length: number
): THREE.BufferGeometry {
  return createLoftedBodyGeo(
    [
      { y: -length, rx: botRx, rz: botRz },
      { y: -length * 0.65, rx: THREE.MathUtils.lerp(botRx, midRx, 0.7), rz: THREE.MathUtils.lerp(botRz, midRz, 0.7) },
      { y: -length * 0.35, rx: midRx, rz: midRz },
      { y: 0.015, rx: topRx, rz: topRz },
    ],
    16
  );
}

function createTaperedHairLockGeo(
  points: THREE.Vector3[],
  baseWidth = 0.036,
  baseThick = 0.016,
  segments = 12
): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(points);
  const frames = curve.computeFrenetFrames(segments, false);
  const vertsPerRing = 4;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let s = 0; s <= segments; s++) {
    const t = s / segments;
    const pt = curve.getPointAt(t);
    const normal = frames.normals[s];
    const binormal = frames.binormals[s];
    const taper =
      t < 0.15 ? 0.72 + (t / 0.15) * 0.28 : Math.max(0.03, 1.0 - Math.pow((t - 0.15) / 0.85, 1.35));
    const w = baseWidth * taper;
    const th = baseThick * taper;

    const ring = [
      pt.clone().addScaledVector(binormal, w),
      pt.clone().addScaledVector(normal, th),
      pt.clone().addScaledVector(binormal, -w),
      pt.clone().addScaledVector(normal, -th * 0.65),
    ];

    ring.forEach((v, k) => {
      positions.push(v.x, v.y, v.z);
      uvs.push(k / 3, 1 - t);
    });
  }

  for (let s = 0; s < segments; s++) {
    const r0 = s * vertsPerRing;
    const r1 = (s + 1) * vertsPerRing;
    for (let k = 0; k < vertsPerRing; k++) {
      const next = (k + 1) % vertsPerRing;
      indices.push(r0 + k, r1 + k, r1 + next, r0 + k, r1 + next, r0 + next);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function createBeveledPlateGeo(w: number, h: number, depth = 0.024): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-w * 0.5, -h * 0.5);
  shape.lineTo(w * 0.5, -h * 0.5);
  shape.lineTo(w * 0.42, h * 0.5);
  shape.lineTo(-w * 0.42, h * 0.5);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.007,
    bevelSize: 0.006,
    bevelSegments: 2,
  });
  geo.center();
  return geo;
}

function createSculptedPalmGeo(): THREE.BufferGeometry {
  const palmShape = new THREE.Shape();
  palmShape.moveTo(-0.02, 0.018);
  palmShape.lineTo(0.02, 0.018);
  palmShape.lineTo(0.024, -0.022);
  palmShape.quadraticCurveTo(0.012, -0.048, 0, -0.05);
  palmShape.quadraticCurveTo(-0.012, -0.048, -0.024, -0.022);
  palmShape.closePath();
  const geo = new THREE.ExtrudeGeometry(palmShape, {
    depth: 0.018,
    bevelEnabled: true,
    bevelThickness: 0.007,
    bevelSize: 0.005,
    bevelSegments: 2,
  });
  geo.center();
  return geo;
}

function createWuxiaBootGeo(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-0.072, -0.03);
  shape.lineTo(0.082, -0.03);
  shape.quadraticCurveTo(0.132, -0.02, 0.144, 0.03);
  shape.quadraticCurveTo(0.086, 0.038, 0.02, 0.032);
  shape.lineTo(-0.062, 0.034);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.08,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.009,
    bevelSegments: 2,
  });
  geo.rotateY(-Math.PI / 2);
  geo.center();
  return geo;
}

function createJianBladeGeo(length = 1.15, width = 0.056): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.lineTo(width * 0.5, 0.04);
  shape.lineTo(width * 0.36, length * 0.84);
  shape.lineTo(0, length);
  shape.lineTo(-width * 0.36, length * 0.84);
  shape.lineTo(-width * 0.5, 0.04);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.013,
    bevelEnabled: true,
    bevelThickness: 0.007,
    bevelSize: 0.006,
    bevelSegments: 2,
  });
  geo.translate(0, 0, -0.0065);
  return geo;
}

function createDaoBladeGeo(length = 1.02): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-0.024, 0);
  shape.lineTo(0.03, 0);
  shape.quadraticCurveTo(0.085, length * 0.55, 0.135, length * 0.86);
  shape.quadraticCurveTo(0.09, length * 0.98, 0.01, length);
  shape.quadraticCurveTo(-0.01, length * 0.65, -0.024, 0);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.014,
    bevelEnabled: true,
    bevelThickness: 0.006,
    bevelSize: 0.006,
    bevelSegments: 2,
  });
  geo.translate(0, 0, -0.007);
  return geo;
}

function createGuanDaoBladeGeo(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-0.042, 0);
  shape.lineTo(0.052, 0);
  shape.quadraticCurveTo(0.22, 0.38, 0.25, 0.78);
  shape.quadraticCurveTo(0.18, 0.96, -0.04, 1.02);
  shape.quadraticCurveTo(0.04, 0.62, -0.042, 0.24);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.02,
    bevelEnabled: true,
    bevelThickness: 0.009,
    bevelSize: 0.008,
    bevelSegments: 2,
  });
  geo.translate(0, 0, -0.01);
  return geo;
}

function createSculptedCapeGeo(length = 1.02): THREE.BufferGeometry {
  const geo = new THREE.CylinderGeometry(0.19, 0.42, length, 24, 8, true, Math.PI * 0.58, Math.PI * 0.84);
  geo.translate(0, -length * 0.5, 0.15);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const t = Math.min(1, Math.max(0, -y / length));
    pos.setZ(i, z - Math.sin(x * 16) * 0.028 * t - t * 0.075);
  }
  geo.computeVertexNormals();
  return geo;
}

function createStatusAuraGroup(scale = 1.0): StatusAuraGroup {
  const burnRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.7 * scale, 0.016 * scale, 8, 28),
    new THREE.MeshBasicMaterial({ color: 0xd9793b, transparent: true, opacity: 0.68 })
  );
  burnRing.rotation.x = Math.PI / 2;
  burnRing.position.y = 0.2 * scale;
  burnRing.visible = false;

  const bleedRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.64 * scale, 0.015 * scale, 8, 28),
    new THREE.MeshBasicMaterial({ color: 0xc94954, transparent: true, opacity: 0.7 })
  );
  bleedRing.rotation.x = Math.PI / 2;
  bleedRing.position.y = 0.56 * scale;
  bleedRing.visible = false;

  const poisonRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.76 * scale, 0.015 * scale, 8, 28),
    new THREE.MeshBasicMaterial({ color: 0x63b584, transparent: true, opacity: 0.65 })
  );
  poisonRing.rotation.x = Math.PI / 2;
  poisonRing.position.y = 0.36 * scale;
  poisonRing.visible = false;

  const freezeRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.72 * scale, 0.017 * scale, 6, 6),
    new THREE.MeshBasicMaterial({ color: 0x82bec9, transparent: true, opacity: 0.72 })
  );
  freezeRing.rotation.x = Math.PI / 2;
  freezeRing.position.y = 0.78 * scale;
  freezeRing.visible = false;

  const stunRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.84 * scale, 0.018 * scale, 8, 32),
    new THREE.MeshBasicMaterial({ color: 0xcbb06a, transparent: true, opacity: 0.75 })
  );
  stunRing.position.y = 1.25 * scale;
  stunRing.rotation.x = 0.35;
  stunRing.visible = false;

  return { burnRing, bleedRing, poisonRing, freezeRing, stunRing };
}

export function updateStatusAurasVisual(
  auras: StatusAuraGroup,
  activeIds: StatusEffectId[],
  elapsed: number
) {
  auras.burnRing.visible = activeIds.includes('burn');
  if (auras.burnRing.visible) auras.burnRing.rotation.z = elapsed * 2.1;

  auras.bleedRing.visible = activeIds.includes('bleed');
  if (auras.bleedRing.visible) auras.bleedRing.rotation.z = -elapsed * 1.9;

  auras.poisonRing.visible = activeIds.includes('poison');
  if (auras.poisonRing.visible) auras.poisonRing.rotation.z = elapsed * 1.5;

  auras.freezeRing.visible = activeIds.includes('freeze');
  if (auras.freezeRing.visible) auras.freezeRing.rotation.z = -elapsed * 0.75;

  auras.stunRing.visible = activeIds.includes('stun');
  if (auras.stunRing.visible) {
    auras.stunRing.rotation.z = elapsed * 2.8;
    auras.stunRing.rotation.y = elapsed * 1.2;
  }
}

// ============================================================================
// SKELETAL RIG ASSEMBLY HELPER (NAMED BONES FOR AnimationMixer)
// ============================================================================

interface SkeletonBoneAnchors {
  root: THREE.Group;
  hipsBone: THREE.Group;
  spineBone: THREE.Group;
  headBone: THREE.Group;
  armRBone: THREE.Group;
  forearmRBone: THREE.Group;
  weaponMount: THREE.Group;
  armLBone: THREE.Group;
  forearmLBone: THREE.Group;
  thighLBone: THREE.Group;
  shinLBone: THREE.Group;
  thighRBone: THREE.Group;
  shinRBone: THREE.Group;
}

function createSkeletalBoneHierarchy(shoulderHalfWidth = 0.23, hipHalfWidth = 0.1): SkeletonBoneAnchors {
  const root = new THREE.Group();
  root.name = 'CharacterRoot';

  const hipsBone = new THREE.Group();
  hipsBone.name = 'BoneHips';
  hipsBone.position.set(0, 0.94, 0);
  root.add(hipsBone);

  const spineBone = new THREE.Group();
  spineBone.name = 'BoneSpine';
  spineBone.position.set(0, 0, 0);
  hipsBone.add(spineBone);

  const headBone = new THREE.Group();
  headBone.name = 'BoneHead';
  headBone.position.set(0, 0.55, 0.01);
  spineBone.add(headBone);

  const armRBone = new THREE.Group();
  armRBone.name = 'BoneArmR';
  armRBone.position.set(-shoulderHalfWidth, 0.43, 0);
  spineBone.add(armRBone);

  const forearmRBone = new THREE.Group();
  forearmRBone.name = 'BoneForearmR';
  forearmRBone.position.set(0, -0.275, 0);
  armRBone.add(forearmRBone);

  const weaponMount = new THREE.Group();
  weaponMount.name = 'WeaponMount_R';
  weaponMount.position.set(0, -0.265, 0.02);
  forearmRBone.add(weaponMount);

  const armLBone = new THREE.Group();
  armLBone.name = 'BoneArmL';
  armLBone.position.set(shoulderHalfWidth, 0.43, 0);
  spineBone.add(armLBone);

  const forearmLBone = new THREE.Group();
  forearmLBone.name = 'BoneForearmL';
  forearmLBone.position.set(0, -0.275, 0);
  armLBone.add(forearmLBone);

  const thighLBone = new THREE.Group();
  thighLBone.name = 'BoneThighL';
  thighLBone.position.set(hipHalfWidth, -0.02, 0);
  hipsBone.add(thighLBone);

  const shinLBone = new THREE.Group();
  shinLBone.name = 'BoneShinL';
  shinLBone.position.set(0, -0.43, 0);
  thighLBone.add(shinLBone);

  const thighRBone = new THREE.Group();
  thighRBone.name = 'BoneThighR';
  thighRBone.position.set(-hipHalfWidth, -0.02, 0);
  hipsBone.add(thighRBone);

  const shinRBone = new THREE.Group();
  shinRBone.name = 'BoneShinR';
  shinRBone.position.set(0, -0.43, 0);
  thighRBone.add(shinRBone);

  return {
    root,
    hipsBone,
    spineBone,
    headBone,
    armRBone,
    forearmRBone,
    weaponMount,
    armLBone,
    forearmLBone,
    thighLBone,
    shinLBone,
    thighRBone,
    shinRBone,
  };
}

function disposeActorHierarchy(root: THREE.Object3D) {
  const seenGeos = new Set<THREE.BufferGeometry>();
  const seenMats = new Set<THREE.Material>();
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry && !seenGeos.has(mesh.geometry)) {
      seenGeos.add(mesh.geometry);
      mesh.geometry.dispose();
    }
    if (mesh.material) {
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      mats.forEach((m) => {
        if (!m.userData?.shared && !seenMats.has(m)) {
          seenMats.add(m);
          m.dispose();
        }
      });
    }
  });
}

// ============================================================================
// ABANDONED MOUNTAIN SECT ARENA & MIST SKY DOME
// ============================================================================

export function buildAbandonedSectSkyDome(): {
  mesh: THREE.Mesh;
  uniforms: { time: { value: number }; uEnrage: { value: number } };
} {
  const uniforms = {
    time: { value: 0 },
    uEnrage: { value: 0 },
  };
  const geo = new THREE.SphereGeometry(220, 36, 24);
  const mat = new THREE.ShaderMaterial({
    uniforms,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    vertexShader: `
      varying vec3 vWorldDir;
      void main() {
        vWorldDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float time;
      uniform float uEnrage;
      varying vec3 vWorldDir;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) {
        vec2 i = floor(p); vec2 f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
                   mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
      }
      float fbm(vec2 p) {
        float v = 0.0; float a = 0.5;
        for (int i = 0; i < 4; i++) { v += a * noise(p); p *= 2.03; a *= 0.5; }
        return v;
      }
      void main() {
        float h = clamp(vWorldDir.y, -0.35, 1.0);
        float angle = atan(vWorldDir.z, vWorldDir.x);

        // Muted dark Wuxia charcoal-jade mist sky (no oversaturated neon!)
        vec3 horizon = mix(vec3(0.065, 0.115, 0.125), vec3(0.16, 0.055, 0.065), uEnrage * 0.55);
        vec3 midSky = mix(vec3(0.032, 0.062, 0.082), vec3(0.08, 0.028, 0.042), uEnrage * 0.5);
        vec3 zenith = vec3(0.014, 0.022, 0.032);

        vec3 col = mix(horizon * 0.85, horizon, smoothstep(-0.2, 0.06, h));
        col = mix(col, midSky, smoothstep(0.06, 0.44, h));
        col = mix(col, zenith, smoothstep(0.42, 0.92, h));

        vec2 uv = vec2(angle * 2.0, h * 3.5);
        float cNoise = fbm(uv * 2.1 + vec2(time * 0.01, 0.0));
        float cloudBody = smoothstep(0.44, 0.84, cNoise);
        float cloudMask = smoothstep(0.02, 0.34, h) * (1.0 - smoothstep(0.55, 0.9, h));
        vec3 cloudLit = mix(vec3(0.12, 0.19, 0.20), vec3(0.24, 0.09, 0.11), uEnrage * 0.5);
        col = mix(col, cloudLit, cloudBody * 0.36 * cloudMask);

        // Pale ivory moon behind mountain mist
        float moonDot = max(0.0, dot(normalize(vWorldDir), normalize(vec3(0.12, 0.34, -0.93))));
        float moonDisc = smoothstep(0.9964, 0.9978, moonDot);
        float moonHalo = pow(moonDot, 20.0) * 0.24;
        vec3 moonTint = mix(vec3(0.92, 0.88, 0.78), vec3(0.95, 0.48, 0.42), uEnrage * 0.6);
        col += moonTint * (moonDisc * 0.95 + moonHalo);

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  return { mesh, uniforms };
}

export function buildAbandonedMountainSectWorld(
  scene: THREE.Scene,
  textures: ProceduralTextureSet,
  quality: GraphicsQuality
): {
  update: (elapsed: number, dt: number) => void;
  setEnrage: (active: boolean) => void;
  setQuality: (q: GraphicsQuality) => void;
  dispose: () => void;
} {
  const worldGroup = new THREE.Group();
  scene.add(worldGroup);

  // 1. Weathered Stone Sect Courtyard Floor (dark basalt & moss-stained flagstones)
  const courtyardGeo = new THREE.CylinderGeometry(12.2, 12.8, 0.85, 56);
  const courtyardMat = new THREE.MeshStandardMaterial({
    map: textures.marbleAlbedo,
    roughnessMap: textures.marbleRoughness,
    bumpMap: textures.marbleBump,
    bumpScale: 0.045,
    color: 0x8d9799,
    roughness: 0.92,
    metalness: 0.08,
  });
  const courtyardMesh = new THREE.Mesh(courtyardGeo, courtyardMat);
  courtyardMesh.position.y = -0.425;
  courtyardMesh.receiveShadow = true;
  worldGroup.add(courtyardMesh);

  // Outer stepped stone terrace edge
  const plinthMat = new THREE.MeshStandardMaterial({
    map: textures.stoneAlbedo,
    color: 0x3b4448,
    roughness: 0.9,
    metalness: 0.06,
  });
  const plinthMesh = new THREE.Mesh(new THREE.CylinderGeometry(12.9, 13.8, 0.5, 56), plinthMat);
  plinthMesh.position.y = -0.7;
  plinthMesh.receiveShadow = true;
  worldGroup.add(plinthMesh);

  // Carved stone border rim & muted bronze inlay
  const borderRim = new THREE.Mesh(
    new THREE.TorusGeometry(12.15, 0.16, 10, 64),
    new THREE.MeshStandardMaterial({ color: 0x262c30, roughness: 0.82, metalness: 0.16 })
  );
  borderRim.rotation.x = Math.PI / 2;
  borderRim.position.y = 0.02;
  worldGroup.add(borderRim);

  // 2. Surrounding Misty Mountain Valley Floor
  const valleyGeo = new THREE.RingGeometry(13.2, 195, 56, 4);
  const valleyMat = new THREE.MeshStandardMaterial({
    color: 0x10181c,
    roughness: 0.95,
    metalness: 0.05,
  });
  const valleyFloor = new THREE.Mesh(valleyGeo, valleyMat);
  valleyFloor.rotation.x = -Math.PI / 2;
  valleyFloor.position.y = -1.25;
  worldGroup.add(valleyFloor);

  // 3. Ruined Chinese Mountain Sect Main Gate & Temple Hall Silhouette behind Enemies
  const agedWoodMat = new THREE.MeshStandardMaterial({
    color: 0x211d1b,
    roughness: 0.82,
    metalness: 0.08,
  });
  const stoneMat = new THREE.MeshStandardMaterial({
    map: textures.stoneAlbedo,
    color: 0x4c585a,
    roughness: 0.88,
    metalness: 0.06,
  });
  const darkTileMat = new THREE.MeshStandardMaterial({
    color: 0x1c2529,
    roughness: 0.72,
    metalness: 0.12,
  });
  const agedBrassMat = new THREE.MeshStandardMaterial({
    color: 0x8f7a4b,
    roughness: 0.42,
    metalness: 0.65,
  });

  // Ruined Archway Gate at Z = -9.6
  const gateGroup = new THREE.Group();
  gateGroup.position.set(0, 0, -9.6);
  [-4.2, 4.2].forEach((gx, idx) => {
    const basePlinth = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.68, 0.55, 14), stoneMat);
    basePlinth.position.set(gx, 0.275, 0);
    basePlinth.receiveShadow = true;
    gateGroup.add(basePlinth);

    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.32, 6.1, 14), agedWoodMat);
    pillar.position.set(gx, 3.5, 0);
    pillar.rotation.z = idx === 0 ? 0.025 : -0.02;
    pillar.castShadow = true;
    addInkContour(pillar, 0.014);
    gateGroup.add(pillar);
  });

  const lintelBeam = new THREE.Mesh(new THREE.BoxGeometry(10.2, 0.38, 0.44), agedWoodMat);
  lintelBeam.position.set(0, 5.4, 0);
  lintelBeam.rotation.z = 0.015; // slight aged sag
  addInkContour(lintelBeam, 0.014);
  gateGroup.add(lintelBeam);

  const roofShape = new THREE.Shape();
  roofShape.moveTo(-6.4, 0);
  roofShape.quadraticCurveTo(0, -0.55, 6.4, 0);
  roofShape.lineTo(5.4, 0.52);
  roofShape.quadraticCurveTo(0, 0.14, -5.4, 0.52);
  roofShape.closePath();
  const roofGeo = new THREE.ExtrudeGeometry(roofShape, {
    depth: 1.35,
    bevelEnabled: true,
    bevelThickness: 0.07,
    bevelSize: 0.07,
    bevelSegments: 2,
  });
  roofGeo.center();
  const gateRoof = new THREE.Mesh(roofGeo, darkTileMat);
  gateRoof.position.set(0, 6.85, 0);
  gateRoof.castShadow = true;
  gateGroup.add(gateRoof);

  // Subtle amber stone lanterns hanging beneath eaves
  const lanternMat = new THREE.MeshStandardMaterial({
    color: 0xe6d4b5,
    emissive: 0xd98638,
    emissiveIntensity: 0.85,
    roughness: 0.5,
  });
  [-2.9, 2.9].forEach((lx) => {
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.65, 6), agedBrassMat);
    cord.position.set(lx, 4.9, 0);
    gateGroup.add(cord);

    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), lanternMat);
    lamp.scale.set(0.92, 1.2, 0.92);
    lamp.position.set(lx, 4.45, 0);
    gateGroup.add(lamp);
  });
  worldGroup.add(gateGroup);

  // Collapsed & weathered stone pillars framing courtyard perimeter
  const brokenPillars: { x: number; z: number; h: number; tilt: number }[] = [
    { x: -8.6, z: -5.2, h: 3.1, tilt: 0.06 },
    { x: 8.8, z: -4.8, h: 2.4, tilt: -0.09 },
    { x: -9.8, z: 2.2, h: 1.85, tilt: 0.12 },
    { x: 9.7, z: 1.8, h: 2.8, tilt: -0.04 },
  ];
  brokenPillars.forEach((bp) => {
    const pGroup = new THREE.Group();
    pGroup.position.set(bp.x, 0, bp.z);
    pGroup.rotation.z = bp.tilt;

    const base = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.45, 1.1), stoneMat);
    base.position.y = 0.225;
    base.receiveShadow = true;
    pGroup.add(base);

    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, bp.h, 10), stoneMat);
    shaft.position.y = 0.45 + bp.h * 0.5;
    shaft.castShadow = true;
    addInkContour(shaft, 0.012);
    pGroup.add(shaft);

    worldGroup.add(pGroup);
  });

  // Stone courtyard lanterns
  [0.65, 2.48, 3.85, 5.62].forEach((ang, idx) => {
    const r = 11.2;
    const lg = new THREE.Group();
    lg.position.set(Math.cos(ang) * r, 0, Math.sin(ang) * r);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.25, 2.1 + (idx % 2) * 0.4, 10), stoneMat);
    post.position.y = 1.05;
    post.castShadow = true;
    lg.add(post);

    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), lanternMat);
    lamp.position.y = 2.25 + (idx % 2) * 0.4;
    lg.add(lamp);

    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.28, 6), stoneMat);
    cap.position.y = 2.55 + (idx % 2) * 0.4;
    lg.add(cap);
    worldGroup.add(lg);
  });

  // Ruined Ancient Sect Main Pavilion Silhouette at Z = -48
  const templeGroup = new THREE.Group();
  templeGroup.position.set(0, -1.2, -48);
  const mountainCrag = new THREE.Mesh(new THREE.CylinderGeometry(7.5, 16, 11, 10, 3), stoneMat);
  mountainCrag.position.y = 5.5;
  templeGroup.add(mountainCrag);

  const hallBody = new THREE.Mesh(new THREE.BoxGeometry(11.5, 4.6, 7.0), agedWoodMat);
  hallBody.position.y = 13.3;
  templeGroup.add(hallBody);

  const hallRoof = new THREE.Mesh(new THREE.ConeGeometry(10.2, 3.6, 4), darkTileMat);
  hallRoof.rotation.y = Math.PI / 4;
  hallRoof.position.y = 17.3;
  templeGroup.add(hallRoof);
  worldGroup.add(templeGroup);

  // 4. Distant Shanshui Ink-Wash Mountain Peaks
  const peakCount = 26;
  const peakGeo = new THREE.CylinderGeometry(0.45, 3.2, 1, 8, 3);
  const peakMat = new THREE.MeshStandardMaterial({
    color: 0x1a2629,
    roughness: 0.94,
    metalness: 0.04,
  });
  const peaksMesh = new THREE.InstancedMesh(peakGeo, peakMat, peakCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < peakCount; i++) {
    const ang = (i / peakCount) * Math.PI * 2 + 0.1;
    const dist = 34 + (i % 4) * 14;
    const h = 14 + (i % 5) * 6.5;
    const w = 2.0 + (i % 3) * 1.1;
    dummy.position.set(Math.cos(ang) * dist, -2.0 + h * 0.5, Math.sin(ang) * dist);
    dummy.rotation.set(0, ang, (i % 2 === 0 ? 1 : -1) * 0.03);
    dummy.scale.set(w, h, w);
    dummy.updateMatrix();
    peaksMesh.setMatrixAt(i, dummy.matrix);
  }
  peaksMesh.instanceMatrix.needsUpdate = true;
  worldGroup.add(peaksMesh);

  // 5. Bamboo Vegetation Flanking the Courtyard
  const bambooCount = 54;
  const bambooGeo = new THREE.CylinderGeometry(0.05, 0.088, 7.2, 7, 4);
  bambooGeo.translate(0, 3.6, 0);
  const bambooMat = new THREE.MeshStandardMaterial({
    color: 0x24453d,
    roughness: 0.78,
    metalness: 0.04,
  });
  const bambooUniforms = { time: { value: 0 } };
  bambooMat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = bambooUniforms.time;
    shader.vertexShader = 'uniform float uTime;\n' + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace(
      '#include <begin_vertex>',
      `
      #include <begin_vertex>
      float sway = sin(uTime * 1.1 + position.y * 0.5) * 0.14 * (position.y / 7.2);
      transformed.x += sway;
      transformed.z += sway * 0.45;
      `
    );
  };
  bambooMat.customProgramCacheKey = () => 'sect_bamboo_sway_v1';

  const leafGeo = new THREE.ConeGeometry(0.6, 1.35, 5);
  leafGeo.scale(1.1, 0.55, 0.7);
  const leafMat = new THREE.MeshStandardMaterial({
    color: 0x2f5f52,
    roughness: 0.75,
  });

  const bambooMesh = new THREE.InstancedMesh(bambooGeo, bambooMat, bambooCount);
  const bambooLeafMesh = new THREE.InstancedMesh(leafGeo, leafMat, bambooCount * 2);

  for (let i = 0; i < bambooCount; i++) {
    const side = i % 2 === 0 ? 1 : -1;
    const ang = (side > 0 ? 0.18 : Math.PI - 0.18) + ((i % 14) - 6.5) * 0.12;
    const rad = 13.6 + (i % 4) * 1.5;
    const bx = Math.cos(ang) * rad;
    const bz = Math.sin(ang) * rad;
    const s = 0.8 + (i % 3) * 0.18;
    const sy = 0.82 + (i % 5) * 0.14;

    dummy.position.set(bx, -1.0, bz);
    dummy.rotation.set(((i % 3) - 1) * 0.04, ang, ((i % 2) - 0.5) * 0.05);
    dummy.scale.set(s, sy, s);
    dummy.updateMatrix();
    bambooMesh.setMatrixAt(i, dummy.matrix);

    for (let k = 0; k < 2; k++) {
      dummy.position.set(bx + (k === 0 ? 0.22 : -0.22), -1.0 + (4.9 + k * 1.3) * sy, bz);
      dummy.rotation.set(0.22, ang + k * 1.7, (k === 0 ? 1 : -1) * 0.32);
      dummy.scale.setScalar(0.85 + (i % 3) * 0.2);
      dummy.updateMatrix();
      bambooLeafMesh.setMatrixAt(i * 2 + k, dummy.matrix);
    }
  }
  bambooMesh.instanceMatrix.needsUpdate = true;
  bambooLeafMesh.instanceMatrix.needsUpdate = true;
  worldGroup.add(bambooMesh, bambooLeafMesh);

  // 6. Subtle Falling Bamboo / Autumn Leaves (quality-scaled)
  const maxLeaves = 120;
  const leafShape = new THREE.Shape();
  leafShape.moveTo(0, 0);
  leafShape.quadraticCurveTo(0.06, 0.09, 0, 0.22);
  leafShape.quadraticCurveTo(-0.06, 0.09, 0, 0);
  const fallingLeafGeo = new THREE.ShapeGeometry(leafShape);
  const fallingLeafMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.72,
  });
  const fallingLeaves = new THREE.InstancedMesh(fallingLeafGeo, fallingLeafMat, maxLeaves);
  fallingLeaves.frustumCulled = false;
  const cTmp = new THREE.Color();
  const leafData: { x: number; y: number; z: number; spd: number; phase: number; scale: number }[] = [];
  for (let i = 0; i < maxLeaves; i++) {
    const rad = 2 + Math.random() * 18;
    const ang = Math.random() * Math.PI * 2;
    leafData.push({
      x: Math.cos(ang) * rad,
      y: 0.3 + Math.random() * 9.5,
      z: Math.sin(ang) * rad,
      spd: 0.32 + Math.random() * 0.42,
      phase: Math.random() * Math.PI * 2,
      scale: 0.65 + Math.random() * 0.5,
    });
    cTmp.setHex(i % 3 === 0 ? 0xcbb06a : i % 3 === 1 ? 0x76ab9d : 0x9e8f77);
    fallingLeaves.setColorAt(i, cTmp);
  }
  if (fallingLeaves.instanceColor) fallingLeaves.instanceColor.needsUpdate = true;
  worldGroup.add(fallingLeaves);

  let activeLeafLimit = quality === 'low' ? 35 : quality === 'medium' ? 75 : maxLeaves;
  let enrageTarget = 0;
  let enrageMix = 0;

  const setQuality = (q: GraphicsQuality) => {
    activeLeafLimit = q === 'low' ? 35 : q === 'medium' ? 75 : maxLeaves;
    fallingLeaves.count = activeLeafLimit;
  };
  setQuality(quality);

  return {
    update: (elapsed: number, dt: number) => {
      enrageMix = THREE.MathUtils.damp(enrageMix, enrageTarget, 3.0, dt);
      bambooUniforms.time.value = elapsed * (1 + enrageMix * 0.4);
      lanternMat.emissiveIntensity = 0.85 + Math.sin(elapsed * 2.4) * 0.12 + enrageMix * 0.45;

      for (let i = 0; i < activeLeafLimit; i++) {
        const l = leafData[i];
        l.y -= l.spd * dt * (0.65 + enrageMix * 0.35);
        l.x += Math.sin(elapsed * 0.65 + l.phase) * dt * 0.38;
        l.z += Math.cos(elapsed * 0.48 + l.phase) * dt * 0.28;
        if (l.y < 0.12) l.y = 9.8;
        dummy.position.set(l.x, l.y, l.z);
        dummy.rotation.set(elapsed * l.spd + l.phase, elapsed * 0.7 + l.phase, Math.sin(elapsed + l.phase) * 0.6);
        dummy.scale.setScalar(l.scale);
        dummy.updateMatrix();
        fallingLeaves.setMatrixAt(i, dummy.matrix);
      }
      fallingLeaves.instanceMatrix.needsUpdate = true;
    },
    setEnrage: (active: boolean) => {
      enrageTarget = active ? 1 : 0;
    },
    setQuality,
    dispose: () => {
      scene.remove(worldGroup);
      disposeActorHierarchy(worldGroup);
    },
  };
}

// ============================================================================
// SINGLE PLAYABLE HERO RIG (LIN FENG — WANDERING SWORDSMAN)
// ============================================================================

export function createPlayerRig(textures: ProceduralTextureSet): CharacterActorRig {
  const bones = createSkeletalBoneHierarchy(0.23, 0.1);
  const hitFlashMaterials: THREE.MeshToonMaterial[] = [];

  const contactShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.7, 1.7),
    new THREE.MeshBasicMaterial({
      map: textures.softShadow,
      transparent: true,
      depthWrite: false,
      opacity: 0.68,
    })
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.02;
  bones.root.add(contactShadow);

  const targetRing = new THREE.Mesh(
    new THREE.PlaneGeometry(2.05, 2.05),
    new THREE.MeshBasicMaterial({
      map: textures.goldCircleSigil,
      transparent: true,
      depthWrite: false,
      opacity: 0,
    })
  );
  targetRing.rotation.x = -Math.PI / 2;
  targetRing.position.y = 0.032;
  bones.root.add(targetRing);

  const coatMat = createSumiToonMaterial({
    color: 0xdcd7cd,
    map: textures.bambooRobeTexture,
    bumpMap: textures.robeBumpTexture,
    bumpScale: 0.02,
    side: THREE.DoubleSide,
    rimHex: 0x3b4d68,
    rimStrength: 0.34,
  });
  const vestMat = createSumiToonMaterial({
    color: 0x2f4460,
    side: THREE.DoubleSide,
    rimHex: 0x8ea4c2,
    rimStrength: 0.28,
  });
  const leatherMat = createSumiToonMaterial({
    color: 0xeee4db,
    map: textures.embossedBracerTexture,
    bumpMap: textures.armorBumpTexture,
    bumpScale: 0.018,
    rimHex: 0x9c826e,
    rimStrength: 0.25,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xb08f4e,
    metalness: 0.82,
    roughness: 0.26,
  });
  applySumiCelMetal(brassMat, 0.3);

  const skinMat = createSumiToonMaterial({
    color: 0xe8cab6,
    isSkin: true,
    rimHex: 0xfff2e6,
    rimStrength: 0.2,
  });
  const hairMat = createSumiToonMaterial({
    color: 0x16171d,
    isHair: true,
    rimHex: 0x9eb2cc,
    rimStrength: 0.32,
  });
  hitFlashMaterials.push(coatMat, vestMat);

  // Sculpted Torso attached to SpineBone
  const torso = new THREE.Mesh(
    createLoftedBodyGeo([
      { y: -0.02, rx: 0.142, rz: 0.108 },
      { y: 0.15, rx: 0.126, rz: 0.098 },
      { y: 0.36, rx: 0.205, rz: 0.136, chestSculpt: 0.02 },
      { y: 0.49, rx: 0.214, rz: 0.128, chestSculpt: 0.01 },
      { y: 0.55, rx: 0.078, rz: 0.07 },
    ]),
    coatMat
  );
  torso.castShadow = true;
  addInkContour(torso, 0.0068);
  bones.spineBone.add(torso);

  // Crossed Hanfu lapels, sash, leather harness & back scabbard
  const lapelLeft = new THREE.Mesh(createBeveledPlateGeo(0.064, 0.35, 0.02), vestMat);
  lapelLeft.position.set(-0.048, 0.36, 0.132);
  lapelLeft.rotation.set(0, -0.22, -0.34);
  bones.spineBone.add(lapelLeft);

  const lapelRight = new THREE.Mesh(createBeveledPlateGeo(0.066, 0.36, 0.022), vestMat);
  lapelRight.position.set(0.048, 0.36, 0.138);
  lapelRight.rotation.set(0, 0.22, 0.34);
  bones.spineBone.add(lapelRight);

  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.164, 0.13, 20), leatherMat);
  belt.scale.set(1.06, 1, 0.82);
  belt.position.y = 0.048;
  bones.spineBone.add(belt);

  const skirtBack = new THREE.Mesh(
    new THREE.CylinderGeometry(0.165, 0.38, 0.68, 22, 1, true, Math.PI * 0.08, Math.PI * 1.84),
    coatMat
  );
  skirtBack.scale.set(1.06, 1, 0.86);
  skirtBack.position.y = -0.33;
  skirtBack.castShadow = true;
  addInkContour(skirtBack, 0.005);
  bones.spineBone.add(skirtBack);

  [-1, 1].forEach((side) => {
    const vestPanel = new THREE.Mesh(createBeveledPlateGeo(0.115, 0.62, 0.016), vestMat);
    vestPanel.position.set(side * 0.135, -0.3, 0.115);
    vestPanel.rotation.set(-0.08, side * -0.45, side * 0.16);
    addInkContour(vestPanel, 0.0045);
    bones.spineBone.add(vestPanel);
  });

  // Back-slung Jian Scabbard
  const scabbard = new THREE.Mesh(new THREE.CylinderGeometry(0.023, 0.017, 1.04, 10), leatherMat);
  scabbard.position.set(-0.02, 0.24, -0.18);
  scabbard.rotation.z = -0.62;
  addInkContour(scabbard, 0.004);
  bones.spineBone.add(scabbard);

  const capeMesh = new THREE.Mesh(createSculptedCapeGeo(1.02), vestMat);
  capeMesh.position.set(0, 0.46, -0.14);
  capeMesh.rotation.x = 0.1;
  capeMesh.castShadow = true;
  addInkContour(capeMesh, 0.005);
  bones.spineBone.add(capeMesh);

  // Head & Woven Douli Hat
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.056, 0.11, 14), skinMat);
  neck.position.y = 0.045;
  bones.headBone.add(neck);

  const faceMat = createSumiToonMaterial({
    color: 0xffffff,
    map: textures.heroFaceLucian,
    isSkin: true,
    rimHex: 0xfff3e8,
    rimStrength: 0.22,
  });
  const headMesh = new THREE.Mesh(createSculptedAnimeHeadGeo(0.118, false), faceMat);
  headMesh.position.y = 0.185;
  headMesh.castShadow = true;
  addInkContour(headMesh, 0.0065);
  bones.headBone.add(headMesh);

  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.125, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.58),
    hairMat
  );
  hairCap.scale.set(0.95, 1.06, 1.02);
  hairCap.position.set(0, 0.198, -0.015);
  hairCap.rotation.x = -0.26;
  bones.headBone.add(hairCap);

  [-0.06, -0.025, 0.025, 0.06].forEach((hx, idx) => {
    const lock = new THREE.Mesh(
      createTaperedHairLockGeo(
        [
          new THREE.Vector3(hx * 0.55, 0.25, -0.1),
          new THREE.Vector3(hx * 1.1 - 0.03, 0.08, -0.16),
          new THREE.Vector3(hx * 1.65 - 0.075, -0.25 - (idx % 2) * 0.05, -0.21),
        ],
        0.036,
        0.016,
        10
      ),
      hairMat
    );
    addInkContour(lock, 0.004);
    bones.headBone.add(lock);
  });

  // Woven Douli Bamboo Hat
  const hatGroup = new THREE.Group();
  hatGroup.position.set(0, 0.268, 0.004);
  const hatPts = [
    new THREE.Vector2(0.024, 0.165),
    new THREE.Vector2(0.15, 0.118),
    new THREE.Vector2(0.34, 0.052),
    new THREE.Vector2(0.51, 0.008),
    new THREE.Vector2(0.53, 0.0),
  ];
  const hatCrown = new THREE.Mesh(
    new THREE.LatheGeometry(hatPts, 28),
    createSumiToonMaterial({
      color: 0xa6895b,
      map: textures.douliWeaveTexture,
      side: THREE.DoubleSide,
      rimHex: 0xf5dfb4,
      rimStrength: 0.25,
    })
  );
  addInkContour(hatCrown, 0.0055);
  hatGroup.add(hatCrown);
  bones.headBone.add(hatGroup);

  // Arms attached to Skeleton Arm Bones
  const palmGeo = createSculptedPalmGeo();
  const buildArmMeshes = (armBone: THREE.Group, forearmBone: THREE.Group, side: -1 | 1) => {
    const sleeve = new THREE.Mesh(
      new THREE.LatheGeometry(
        [
          new THREE.Vector2(0.056, 0.015),
          new THREE.Vector2(0.078, -0.11),
          new THREE.Vector2(0.118, -0.23),
          new THREE.Vector2(0.132, -0.29),
          new THREE.Vector2(0.052, -0.28),
        ],
        16
      ),
      coatMat
    );
    sleeve.castShadow = true;
    addInkContour(sleeve, 0.005);
    armBone.add(sleeve);

    const bracer = new THREE.Mesh(
      createTaperedLimbGeo(0.054, 0.052, 0.049, 0.047, 0.036, 0.034, 0.245),
      leatherMat
    );
    bracer.castShadow = true;
    addInkContour(bracer, 0.0045);
    forearmBone.add(bracer);

    const hand = new THREE.Mesh(palmGeo, skinMat);
    hand.position.y = -0.255;
    hand.rotation.y = side * 0.25;
    forearmBone.add(hand);
  };
  buildArmMeshes(bones.armRBone, bones.forearmRBone, -1);
  buildArmMeshes(bones.armLBone, bones.forearmLBone, 1);

  // Swappable 3D Weapon Variants Mounted to Right-Hand Weapon Bone (`WeaponMount_R`)
  const bladeMat = new THREE.MeshStandardMaterial({
    color: 0xaab8b2,
    metalness: 0.72,
    roughness: 0.24,
  });
  applySumiCelMetal(bladeMat, 0.36);

  const jadeTasselMat = createSumiToonMaterial({ color: 0x5ca894, rimHex: 0x9de0ce, rimStrength: 0.3 });
  const crimsonTasselMat = createSumiToonMaterial({ color: 0xb8323e, rimHex: 0xff8a96, rimStrength: 0.3 });
  const ashWoodMat = createSumiToonMaterial({ color: 0x423026, rimHex: 0x8f7460, rimStrength: 0.22 });

  // 1) JIAN — Sleek double-edged straight sword with jade pommel tassel
  const jianGroup = new THREE.Group();
  const jianHilt = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.017, 0.22, 10), vestMat);
  jianHilt.rotation.x = Math.PI * 0.42;
  jianGroup.add(jianHilt);

  const jianGuard = new THREE.Mesh(createBeveledPlateGeo(0.13, 0.032, 0.036), brassMat);
  jianGuard.position.set(0, 0.032, 0.09);
  jianGuard.rotation.x = Math.PI * 0.42;
  addInkContour(jianGuard, 0.0035);
  jianGroup.add(jianGuard);

  const jianBlade = new THREE.Mesh(createJianBladeGeo(1.18, 0.056), bladeMat);
  jianBlade.position.set(0, 0.04, 0.11);
  jianBlade.rotation.x = Math.PI * 0.42;
  jianBlade.castShadow = true;
  addInkContour(jianBlade, 0.005);
  jianGroup.add(jianBlade);

  const jianTassel = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.18, 8), jadeTasselMat);
  jianTassel.position.set(0, -0.06, -0.14);
  jianTassel.rotation.x = -0.35;
  jianGroup.add(jianTassel);

  // 2) DAO — Curved broad single-edged saber with ringed brass guard
  const daoGroup = new THREE.Group();
  daoGroup.visible = false;
  const daoHilt = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.02, 0.26, 10), vestMat);
  daoHilt.rotation.x = Math.PI * 0.42;
  daoGroup.add(daoHilt);

  const daoRing = new THREE.Mesh(new THREE.TorusGeometry(0.038, 0.009, 8, 16), brassMat);
  daoRing.position.set(0, -0.045, -0.11);
  daoGroup.add(daoRing);

  const daoGuard = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.022, 12), brassMat);
  daoGuard.position.set(0, 0.034, 0.1);
  daoGuard.rotation.x = Math.PI * 0.42;
  addInkContour(daoGuard, 0.004);
  daoGroup.add(daoGuard);

  const daoBlade = new THREE.Mesh(createDaoBladeGeo(1.12), bladeMat);
  daoBlade.position.set(0, 0.04, 0.12);
  daoBlade.rotation.x = Math.PI * 0.42;
  daoBlade.scale.set(1.18, 1.0, 1.06);
  daoBlade.castShadow = true;
  addInkContour(daoBlade, 0.0055);
  daoGroup.add(daoBlade);

  // 3) QIANG — Long ashwood war spear with leaf-shaped steel tip & crimson silk tassel
  const qiangGroup = new THREE.Group();
  qiangGroup.visible = false;
  // Build along the mount's local Y axis so tip, grip and trail stay collinear.
  qiangGroup.rotation.x = Math.PI * 0.44;
  const qiangPole = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.02, 2.08, 16), ashWoodMat);
  qiangPole.position.y = 0.24;
  qiangPole.castShadow = true;
  addInkContour(qiangPole, 0.002);
  qiangGroup.add(qiangPole);

  for (const y of [-0.79, -0.21, -0.18, 0.16, 0.19, 0.69, 0.73, 1.14, 1.19, 1.235]) {
    const band = new THREE.Mesh(
      new THREE.CylinderGeometry(0.022, 0.022, y > 1.2 ? 0.08 : 0.018, 16),
      brassMat,
    );
    band.position.y = y;
    qiangGroup.add(band);
  }
  const qiangTip = new THREE.Mesh(createJianBladeGeo(0.43, 0.083), bladeMat);
  qiangTip.position.y = 1.26;
  qiangTip.castShadow = true;
  addInkContour(qiangTip, 0.0028);
  qiangGroup.add(qiangTip);

  for (let i = 0; i < 7; i++) {
    const tassel = new THREE.Mesh(
      new THREE.ConeGeometry(0.016, 0.24 + 0.04 * Math.sin(i), 7),
      crimsonTasselMat,
    );
    const a = (i * Math.PI * 2) / 7;
    tassel.position.set(0.027 * Math.cos(a), 1.07, 0.027 * Math.sin(a));
    tassel.rotation.set(-0.2 * Math.sin(a), 0, 0.2 * Math.cos(a));
    qiangGroup.add(tassel);
  }

  bones.weaponMount.add(jianGroup, daoGroup, qiangGroup);
  const weaponVariants: Partial<Record<WeaponClass, THREE.Group>> = {
    jian: jianGroup,
    dao: daoGroup,
    qiang: qiangGroup,
  };

  const weaponBaseMarker = new THREE.Object3D();
  weaponBaseMarker.position.set(0, 0.06, 0.16);
  bones.weaponMount.add(weaponBaseMarker);

  const weaponTipMarker = new THREE.Object3D();
  weaponTipMarker.position.set(0, 0.34, 1.24);
  bones.weaponMount.add(weaponTipMarker);

  // Legs attached to Thigh / Shin Bones
  const pantsMat = createSumiToonMaterial({ color: 0x22252b, rimHex: 0x708096, rimStrength: 0.22 });
  const bootMat = createSumiToonMaterial({ color: 0x3b2d26, rimHex: 0x8f7e6c, rimStrength: 0.2 });
  const bootGeo = createWuxiaBootGeo();

  const buildLegMeshes = (thighBone: THREE.Group, shinBone: THREE.Group) => {
    const thigh = new THREE.Mesh(
      createTaperedLimbGeo(0.09, 0.092, 0.08, 0.082, 0.058, 0.058, 0.43),
      pantsMat
    );
    thigh.castShadow = true;
    addInkContour(thigh, 0.0045);
    thighBone.add(thigh);

    const shin = new THREE.Mesh(
      createTaperedLimbGeo(0.062, 0.064, 0.056, 0.058, 0.044, 0.046, 0.41),
      bootMat
    );
    shin.castShadow = true;
    addInkContour(shin, 0.0045);
    shinBone.add(shin);

    const foot = new THREE.Mesh(bootGeo, bootMat);
    foot.position.set(0, -0.425, 0.042);
    foot.castShadow = true;
    shinBone.add(foot);
  };
  buildLegMeshes(bones.thighLBone, bones.shinLBone);
  buildLegMeshes(bones.thighRBone, bones.shinRBone);

  const shieldOrb = new THREE.Mesh(
    new THREE.SphereGeometry(0.94, 16, 12),
    new THREE.MeshBasicMaterial({
      color: 0x76ab9d,
      transparent: true,
      opacity: 0,
      wireframe: true,
      depthWrite: false,
    })
  );
  shieldOrb.position.y = 1.02;
  bones.root.add(shieldOrb);

  const statusAuras = createStatusAuraGroup(1.0);
  bones.root.add(
    statusAuras.burnRing,
    statusAuras.bleedRing,
    statusAuras.poisonRing,
    statusAuras.freezeRing,
    statusAuras.stunRing
  );

  const clips = buildWuxiaAnimationClips('hero');
  const anim = new CharacterAnimationController(bones.root, clips);

  return {
    uid: 'player',
    archetype: 'player',
    root: bones.root,
    hipsBone: bones.hipsBone,
    spineBone: bones.spineBone,
    headBone: bones.headBone,
    weaponMount: bones.weaponMount,
    weaponTipMarker,
    weaponBaseMarker,
    capeMesh,
    shieldOrb,
    targetRing,
    contactShadow,
    statusAuras,
    anim,
    hitFlashMaterials,
    weaponVariants,
    dispose: () => {
      anim.dispose();
      disposeActorHierarchy(bones.root);
    },
  };
}

// ============================================================================
// 5 SKELETAL ENEMY RIGS (NORMAL, ELITE & 2-PHASE FINAL BOSS)
// ============================================================================

export function createEnemyActorRig(
  archetypeId: EnemyArchetypeId,
  uid: string,
  textures: ProceduralTextureSet
): CharacterActorRig {
  const isEmpress = archetypeId === 'crimson_empress';
  const isSaint = archetypeId === 'nameless_sword_saint';
  const isBoss = isSaint || isEmpress;
  const isGeneral = archetypeId === 'blood_blade_general';
  const isPuppet = archetypeId === 'jade_puppet_master';
  const isFallen = archetypeId === 'fallen_martial_master';
  const isElite = isFallen || isGeneral || isPuppet;
  const isMonk = archetypeId === 'iron_monk';
  const isArcher = archetypeId === 'shadow_archer';
  const isCultist = archetypeId === 'demonic_cultivator';
  const isSpear = archetypeId === 'spear_disciple';
  const isAssassin = archetypeId === 'poison_assassin';

  const bodyScale = isBoss ? 1.22 : isElite ? 1.16 : isMonk ? 1.08 : isAssassin || isArcher ? 0.96 : 1.02;
  const bones = createSkeletalBoneHierarchy(
    isElite || isMonk ? 0.27 : isAssassin || isArcher ? 0.2 : 0.23,
    isElite || isMonk ? 0.12 : 0.1
  );
  bones.hipsBone.scale.setScalar(bodyScale);
  const hitFlashMaterials: THREE.MeshToonMaterial[] = [];

  const contactShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(isBoss || isElite ? 2.4 : 1.75, isBoss || isElite ? 2.4 : 1.75),
    new THREE.MeshBasicMaterial({
      map: textures.softShadow,
      transparent: true,
      depthWrite: false,
      opacity: 0.7,
    })
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.02;
  bones.root.add(contactShadow);

  const targetRing = new THREE.Mesh(
    new THREE.PlaneGeometry(isBoss || isElite ? 2.55 : 2.05, isBoss || isElite ? 2.55 : 2.05),
    new THREE.MeshBasicMaterial({
      map: textures.goldCircleSigil,
      color: isEmpress ? 0xd94d66 : isPuppet ? 0x5ca894 : 0xc94954,
      transparent: true,
      depthWrite: false,
      opacity: 0,
    })
  );
  targetRing.rotation.x = -Math.PI / 2;
  targetRing.position.y = 0.032;
  bones.root.add(targetRing);

  const primaryColor = isEmpress
    ? 0x4f1722
    : isSaint
    ? 0xd6d0c4
    : isGeneral
    ? 0x261518
    : isPuppet
    ? 0x3b6e60
    : isFallen
    ? 0x262932
    : isMonk
    ? 0x6b4f2d
    : isArcher
    ? 0x243140
    : isAssassin
    ? 0x1e2625
    : isCultist
    ? 0x271d2c
    : isSpear
    ? 0x324c48
    : 0x30292b;
  const trimColor = isEmpress
    ? 0xd94d66
    : isSaint
    ? 0x20242c
    : isGeneral
    ? 0xa82a38
    : isPuppet
    ? 0x8cc9b6
    : isFallen
    ? 0x622229
    : isMonk
    ? 0xc99f4d
    : isArcher
    ? 0x6c8eb5
    : isAssassin
    ? 0x4b8f68
    : isCultist
    ? 0x4f2b57
    : isSpear
    ? 0x76ab9d
    : 0x8c2e38;

  const armorMat = createSumiToonMaterial({
    color: primaryColor,
    map: isElite ? textures.armorScaleTexture : textures.robeInkTexture,
    bumpMap: textures.armorBumpTexture,
    bumpScale: 0.022,
    side: THREE.DoubleSide,
    rimHex: isEmpress ? 0xff7b94 : isSaint ? 0xe5ca87 : isPuppet ? 0x9be6cf : isCultist ? 0xa374d4 : 0xaab4b8,
    rimStrength: isPuppet ? 0.36 : 0.3,
  });
  const trimMat = createSumiToonMaterial({
    color: trimColor,
    side: THREE.DoubleSide,
    rimHex: 0xd9cbb0,
    rimStrength: 0.25,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: isBoss ? 0xcbb06a : 0x9b824d,
    metalness: 0.78,
    roughness: 0.28,
  });
  applySumiCelMetal(brassMat, 0.32);

  const steelMat = new THREE.MeshStandardMaterial({
    color: 0x9ca4ac,
    metalness: 0.84,
    roughness: 0.22,
  });
  applySumiCelMetal(steelMat, 0.38);

  const skinMat = createSumiToonMaterial({
    color: isCultist ? 0xb5aba8 : isElite ? 0xbba996 : 0xdcc5b2,
    isSkin: true,
    rimHex: 0xeae0d5,
    rimStrength: 0.2,
  });
  const hairMat = createSumiToonMaterial({
    color: isBoss ? 0xe8e4dc : 0x16171d,
    isHair: true,
    rimHex: isBoss ? 0xffffff : 0x8290a6,
    rimStrength: 0.32,
  });
  hitFlashMaterials.push(armorMat, trimMat);

  // Torso
  const torso = new THREE.Mesh(
    createLoftedBodyGeo([
      { y: -0.02, rx: isElite ? 0.17 : 0.14, rz: 0.11 },
      { y: 0.16, rx: isElite ? 0.155 : 0.125, rz: 0.102 },
      { y: 0.37, rx: isElite ? 0.245 : 0.195, rz: 0.14, chestSculpt: 0.02 },
      { y: 0.51, rx: isElite ? 0.255 : 0.205, rz: 0.132 },
      { y: 0.57, rx: 0.08, rz: 0.072 },
    ]),
    armorMat
  );
  torso.castShadow = true;
  addInkContour(torso, 0.0068);
  bones.spineBone.add(torso);

  // Skirt / Tassets
  const skirt = new THREE.Mesh(
    new THREE.CylinderGeometry(0.17, 0.36, 0.68, 20, 1, true, Math.PI * 0.12, Math.PI * 1.76),
    trimMat
  );
  skirt.scale.set(1.06, 1, 0.85);
  skirt.position.y = -0.33;
  skirt.castShadow = true;
  addInkContour(skirt, 0.005);
  bones.spineBone.add(skirt);

  // Archetype Armor & Silhouette Details
  if (isPuppet) {
    // Jade Automaton Warden: Carved shoulder monoliths + glowing jade chest core + back gear ring
    [-1, 1].forEach((side) => {
      const pad = new THREE.Mesh(createBeveledPlateGeo(0.18, 0.16, 0.05), brassMat);
      pad.position.set(side * 0.27, 0.49, 0);
      pad.rotation.z = side * -0.4;
      addInkContour(pad, 0.005);
      bones.spineBone.add(pad);
    });
    const core = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.085, 0),
      new THREE.MeshStandardMaterial({ color: 0x8ce8cd, emissive: 0x2f9c7f, emissiveIntensity: 1.15 })
    );
    core.position.set(0, 0.35, 0.15);
    bones.spineBone.add(core);
    const gear = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.026, 8, 24), brassMat);
    gear.position.set(0, 0.44, -0.22);
    bones.spineBone.add(gear);
  } else if (isMonk) {
    // Iron Staff Monk: Oversized brass prayer beads loop across chest
    for (let i = 0; i < 10; i++) {
      const ang = (i / 10) * Math.PI * 2;
      const bead = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), brassMat);
      bead.position.set(Math.cos(ang) * 0.19, 0.42 + Math.sin(ang) * 0.13, 0.14);
      bones.spineBone.add(bead);
    }
  } else if (isElite) {
    // Fallen Martial Master / Blood Blade General: Heavy Pauldrons (+ cape for General)
    [-1, 1].forEach((side) => {
      const pad = new THREE.Mesh(createBeveledPlateGeo(0.17, 0.15, 0.034), isGeneral ? trimMat : brassMat);
      pad.position.set(side * 0.27, 0.48, 0);
      pad.rotation.z = side * -0.52;
      addInkContour(pad, 0.005);
      bones.spineBone.add(pad);
    });
    if (isGeneral) {
      const cape = new THREE.Mesh(createSculptedCapeGeo(0.96), trimMat);
      cape.position.set(0, 0.47, -0.14);
      cape.rotation.x = 0.08;
      addInkContour(cape, 0.005);
      bones.spineBone.add(cape);
    }
  } else if (isBoss) {
    // Sword Saint or Crimson Lotus Empress: Flowing Cape + Celestial Ring
    const capeMesh = new THREE.Mesh(createSculptedCapeGeo(1.08), trimMat);
    capeMesh.position.set(0, 0.47, -0.14);
    capeMesh.rotation.x = 0.1;
    capeMesh.castShadow = true;
    addInkContour(capeMesh, 0.0055);
    bones.spineBone.add(capeMesh);

    const saintRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.88, 0.022, 8, 40),
      isEmpress ? new THREE.MeshStandardMaterial({ color: 0xff5f78, emissive: 0x8f1830, emissiveIntensity: 0.7 }) : brassMat
    );
    saintRing.position.set(0, 0.46, -0.26);
    bones.spineBone.add(saintRing);
  }

  let phase2Group: THREE.Group | undefined;
  if (isBoss) {
    phase2Group = new THREE.Group();
    phase2Group.position.set(0, 0.48, -0.24);
    phase2Group.visible = false;
    const fBladeMat = isEmpress
      ? new THREE.MeshStandardMaterial({ color: 0xff7088, emissive: 0xb8223d, emissiveIntensity: 1.0 })
      : steelMat;
    const count = isEmpress ? 6 : 4;
    for (let i = 0; i < count; i++) {
      const ang = ((i - (count - 1) / 2) / count) * Math.PI * 1.25;
      const sg = new THREE.Group();
      sg.position.set(Math.sin(ang) * 0.96, Math.cos(ang) * 0.56, -0.05);
      sg.rotation.z = -ang;
      const fBlade = new THREE.Mesh(
        isEmpress ? createDaoBladeGeo(0.76) : createJianBladeGeo(0.9, 0.05),
        fBladeMat
      );
      addInkContour(fBlade, 0.0048);
      sg.add(fBlade);
      phase2Group.add(sg);
    }
    bones.spineBone.add(phase2Group);
  }

  // Head & Face
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.06, 0.11, 12), skinMat);
  neck.position.y = 0.045;
  bones.headBone.add(neck);

  const faceTex = isBoss
    ? textures.bossFaceEmpress
    : isElite
    ? textures.bossFaceElder
    : isCultist
    ? textures.bossFaceDemon
    : textures.heroFaceVesper;
  const faceMat = createSumiToonMaterial({
    color: 0xffffff,
    map: faceTex,
    isSkin: true,
    rimHex: 0xffe4d0,
    rimStrength: 0.22,
  });
  const headMesh = new THREE.Mesh(createSculptedAnimeHeadGeo(0.118, false), faceMat);
  headMesh.position.y = 0.185;
  headMesh.castShadow = true;
  addInkContour(headMesh, 0.0065);
  bones.headBone.add(headMesh);

  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.124, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.58),
    hairMat
  );
  hairCap.position.set(0, 0.198, -0.015);
  hairCap.rotation.x = -0.25;
  bones.headBone.add(hairCap);

  if (isEmpress) {
    // Imperial crimson lotus hairpin crown
    const tiara = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.018, 8, 24), brassMat);
    tiara.rotation.x = Math.PI / 2;
    tiara.position.set(0, 0.27, 0);
    bones.headBone.add(tiara);
    [-1, 0, 1].forEach((side) => {
      const petal = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.14, 6), trimMat);
      petal.position.set(side * 0.068, 0.34, 0.04);
      petal.rotation.z = side * -0.45;
      bones.headBone.add(petal);
    });
  } else if (isSaint) {
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.046, 0.05, 12), brassMat);
    crown.position.set(0, 0.32, -0.02);
    bones.headBone.add(crown);
  } else if (isGeneral) {
    // Horned iron warlord helm crest
    [-1, 1].forEach((side) => {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.2, 8), brassMat);
      horn.position.set(side * 0.1, 0.31, 0.02);
      horn.rotation.z = side * -0.62;
      addInkContour(horn, 0.004);
      bones.headBone.add(horn);
    });
  } else if (isPuppet) {
    // Jade automaton visor plate
    const visor = new THREE.Mesh(createBeveledPlateGeo(0.19, 0.09, 0.05), brassMat);
    visor.position.set(0, 0.2, 0.105);
    addInkContour(visor, 0.004);
    bones.headBone.add(visor);
  } else if (isMonk) {
    // Brass brow band over shaven crown
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.116, 0.012, 8, 20), brassMat);
    band.rotation.x = Math.PI / 2;
    band.position.set(0, 0.24, 0);
    bones.headBone.add(band);
  } else if (isArcher) {
    // Conical bamboo sedge hat for silent ranged silhouette
    const hat = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.15, 18), armorMat);
    hat.position.set(0, 0.31, 0);
    addInkContour(hat, 0.0048);
    bones.headBone.add(hat);
  } else if (isCultist) {
    // Twin dark cultist horns
    [-1, 1].forEach((side) => {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.22, 7), trimMat);
      horn.position.set(side * 0.095, 0.31, 0);
      horn.rotation.z = side * -0.45;
      addInkContour(horn, 0.004);
      bones.headBone.add(horn);
    });
  } else if (isFallen) {
    // Taoist Fu talisman on brow
    const talisman = new THREE.Mesh(
      createBeveledPlateGeo(0.048, 0.14, 0.006),
      createSumiToonMaterial({ color: 0xe6bb4d })
    );
    talisman.position.set(0, 0.21, 0.13);
    bones.headBone.add(talisman);
  } else if (isSpear) {
    const headband = new THREE.Mesh(new THREE.TorusGeometry(0.118, 0.014, 8, 20), trimMat);
    headband.rotation.x = Math.PI / 2;
    headband.position.set(0, 0.24, 0);
    bones.headBone.add(headband);
  } else if (isAssassin) {
    // Poison Assassin: Face veil + jade-trimmed scarf & hood tail
    const veil = new THREE.Mesh(createBeveledPlateGeo(0.17, 0.095, 0.06), armorMat);
    veil.position.set(0, 0.145, 0.092);
    addInkContour(veil, 0.004);
    bones.headBone.add(veil);

    const headband = new THREE.Mesh(new THREE.TorusGeometry(0.116, 0.014, 8, 20), trimMat);
    headband.rotation.x = Math.PI / 2;
    headband.position.set(0, 0.245, 0);
    bones.headBone.add(headband);
  }

  // Arms
  const palmGeo = createSculptedPalmGeo();
  const buildArm = (armBone: THREE.Group, forearmBone: THREE.Group, side: -1 | 1) => {
    const uArm = new THREE.Mesh(createTaperedLimbGeo(0.062, 0.06, 0.055, 0.052, 0.044, 0.042, 0.28), armorMat);
    uArm.castShadow = true;
    addInkContour(uArm, 0.005);
    armBone.add(uArm);

    const fArm = new THREE.Mesh(createTaperedLimbGeo(0.05, 0.048, 0.046, 0.044, 0.036, 0.034, 0.245), trimMat);
    fArm.castShadow = true;
    addInkContour(fArm, 0.0045);
    forearmBone.add(fArm);

    const hand = new THREE.Mesh(palmGeo, skinMat);
    hand.position.y = -0.255;
    hand.rotation.y = side * 0.25;
    forearmBone.add(hand);
  };
  buildArm(bones.armRBone, bones.forearmRBone, -1);
  buildArm(bones.armLBone, bones.forearmLBone, 1);

  // Archetype Weapon Mounted to `WeaponMount_R`
  const weaponBaseMarker = new THREE.Object3D();
  const weaponTipMarker = new THREE.Object3D();
  bones.weaponMount.add(weaponBaseMarker, weaponTipMarker);

  if (isSpear) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.022, 2.05, 10), trimMat);
    pole.position.set(0, -0.02, 0.25);
    pole.rotation.x = Math.PI * 0.44;
    bones.weaponMount.add(pole);

    const spearTip = new THREE.Mesh(createJianBladeGeo(0.45, 0.062), steelMat);
    spearTip.position.set(0, -0.22, 1.24);
    spearTip.rotation.x = Math.PI * 0.44;
    addInkContour(spearTip, 0.0045);
    bones.weaponMount.add(spearTip);

    weaponBaseMarker.position.set(0, -0.2, 1.15);
    weaponTipMarker.position.set(0, -0.32, 1.65);
  } else if (isMonk) {
    // Heavy Iron Staff with dual brass rings
    const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 2.1, 10), steelMat);
    staff.position.set(0, -0.02, 0.18);
    staff.rotation.x = Math.PI * 0.42;
    addInkContour(staff, 0.005);
    bones.weaponMount.add(staff);

    const tipRing = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.016, 8, 16), brassMat);
    tipRing.position.set(0, -0.25, 1.2);
    bones.weaponMount.add(tipRing);

    weaponBaseMarker.position.set(0, -0.15, 0.8);
    weaponTipMarker.position.set(0, -0.28, 1.35);
  } else if (isArcher) {
    // Repeating Shadow Crossbow
    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.07, 0.56), trimMat);
    stock.position.set(0, 0.02, 0.24);
    bones.weaponMount.add(stock);
    const prod = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.03, 0.04), steelMat);
    prod.position.set(0, 0.03, 0.48);
    bones.weaponMount.add(prod);
    const boltTip = new THREE.Mesh(
      new THREE.ConeGeometry(0.025, 0.14, 6),
      new THREE.MeshStandardMaterial({ color: 0x63b584, emissive: 0x2c6e49, emissiveIntensity: 0.9 })
    );
    boltTip.rotation.x = Math.PI / 2;
    boltTip.position.set(0, 0.05, 0.6);
    bones.weaponMount.add(boltTip);

    weaponBaseMarker.position.set(0, 0.04, 0.35);
    weaponTipMarker.position.set(0, 0.06, 0.68);
  } else if (isGeneral) {
    // Blood Blade General: Massive crimson-edged notched war Dao
    const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.34, 10), brassMat);
    hilt.rotation.x = Math.PI * 0.42;
    bones.weaponMount.add(hilt);

    const crimsonBladeMat = new THREE.MeshStandardMaterial({
      color: 0xd94d66,
      emissive: 0x6b1420,
      emissiveIntensity: 0.55,
      metalness: 0.72,
      roughness: 0.22,
    });
    const warDao = new THREE.Mesh(createDaoBladeGeo(1.36), crimsonBladeMat);
    warDao.position.set(0, 0.04, 0.14);
    warDao.rotation.x = Math.PI * 0.42;
    warDao.scale.set(1.35, 1.05, 1.15);
    addInkContour(warDao, 0.006);
    bones.weaponMount.add(warDao);

    weaponBaseMarker.position.set(0, 0.06, 0.2);
    weaponTipMarker.position.set(0, 0.32, 1.48);
  } else if (isPuppet) {
    // Jade Automaton Warden: Monolith jade-capped rod
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.03, 1.65, 8), brassMat);
    shaft.position.set(0, -0.02, 0.18);
    shaft.rotation.x = Math.PI * 0.42;
    bones.weaponMount.add(shaft);

    const crystal = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.14, 0),
      new THREE.MeshStandardMaterial({ color: 0x8ce8cd, emissive: 0x2f9c7f, emissiveIntensity: 1.1 })
    );
    crystal.position.set(0, -0.22, 1.02);
    bones.weaponMount.add(crystal);

    weaponBaseMarker.position.set(0, -0.15, 0.6);
    weaponTipMarker.position.set(0, -0.28, 1.18);
  } else if (isFallen) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.028, 1.7, 10), brassMat);
    pole.position.set(0, -0.04, 0.16);
    pole.rotation.x = Math.PI * 0.42;
    bones.weaponMount.add(pole);

    const guanDao = new THREE.Mesh(createGuanDaoBladeGeo(), steelMat);
    guanDao.position.set(0, -0.28, 0.94);
    guanDao.rotation.x = Math.PI * 0.42;
    addInkContour(guanDao, 0.0055);
    bones.weaponMount.add(guanDao);

    weaponBaseMarker.position.set(0, -0.26, 0.95);
    weaponTipMarker.position.set(0, -0.5, 1.85);
  } else if (isCultist) {
    const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.024, 1.55, 10), trimMat);
    staff.position.set(0, -0.02, 0.18);
    staff.rotation.x = Math.PI * 0.42;
    bones.weaponMount.add(staff);

    const orb = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.095, 0),
      new THREE.MeshStandardMaterial({
        color: 0x63b584,
        emissive: 0x2c6e49,
        emissiveIntensity: 0.9,
      })
    );
    orb.position.set(0, -0.2, 0.92);
    bones.weaponMount.add(orb);

    weaponBaseMarker.position.set(0, -0.1, 0.4);
    weaponTipMarker.position.set(0, -0.22, 0.95);
  } else if (isEmpress) {
    // Crimson Lotus Empress: Twin glowing bladed war-fans
    const fanMat = new THREE.MeshStandardMaterial({
      color: 0xff6b83,
      emissive: 0x9c1e34,
      emissiveIntensity: 0.65,
      metalness: 0.6,
      roughness: 0.25,
      side: THREE.DoubleSide,
    });
    const buildFan = (parent: THREE.Object3D) => {
      const fan = new THREE.Mesh(new THREE.CircleGeometry(0.42, 12, 0, Math.PI * 0.85), fanMat);
      fan.position.set(0, 0.04, 0.24);
      fan.rotation.y = Math.PI * 0.5;
      addInkContour(fan, 0.004);
      parent.add(fan);
    };
    buildFan(bones.weaponMount);
    const leftFanMount = new THREE.Group();
    leftFanMount.position.set(0, -0.24, 0.04);
    buildFan(leftFanMount);
    bones.forearmLBone.add(leftFanMount);

    weaponBaseMarker.position.set(0, 0.04, 0.16);
    weaponTipMarker.position.set(0, 0.28, 0.82);
  } else if (isSaint) {
    const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.018, 0.24, 10), brassMat);
    hilt.rotation.x = Math.PI * 0.42;
    bones.weaponMount.add(hilt);

    const guard = new THREE.Mesh(createBeveledPlateGeo(0.14, 0.034, 0.034), brassMat);
    guard.position.set(0, 0.032, 0.09);
    guard.rotation.x = Math.PI * 0.42;
    bones.weaponMount.add(guard);

    const blade = new THREE.Mesh(createJianBladeGeo(1.32, 0.06), steelMat);
    blade.position.set(0, 0.04, 0.11);
    blade.rotation.x = Math.PI * 0.42;
    addInkContour(blade, 0.0055);
    bones.weaponMount.add(blade);

    weaponBaseMarker.position.set(0, 0.05, 0.15);
    weaponTipMarker.position.set(0, 0.36, 1.38);
  } else if (isAssassin) {
    // Poison Assassin: Dual jade-venom curved daggers on right & left hands
    const venomMat = new THREE.MeshStandardMaterial({
      color: 0x63b584,
      emissive: 0x1d5234,
      emissiveIntensity: 0.72,
      metalness: 0.5,
      roughness: 0.25,
    });
    const buildDagger = (parent: THREE.Object3D, sign: number) => {
      const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.015, 0.15, 8), brassMat);
      hilt.rotation.x = Math.PI * 0.44;
      parent.add(hilt);

      const blade = new THREE.Mesh(createDaoBladeGeo(0.56), venomMat);
      blade.scale.set(0.85, 1, 0.9);
      blade.position.set(0, 0.02, 0.08);
      blade.rotation.x = Math.PI * 0.44;
      blade.rotation.z = sign * 0.15;
      addInkContour(blade, 0.0042);
      parent.add(blade);
    };
    buildDagger(bones.weaponMount, 1);

    const leftMount = new THREE.Group();
    leftMount.position.set(0, -0.25, 0.04);
    buildDagger(leftMount, -1);
    bones.forearmLBone.add(leftMount);

    weaponBaseMarker.position.set(0, 0.04, 0.1);
    weaponTipMarker.position.set(0, 0.16, 0.68);
  } else {
    // Bandit Swordsman Dao Sabre
    const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.018, 0.22, 10), brassMat);
    hilt.rotation.x = Math.PI * 0.42;
    bones.weaponMount.add(hilt);

    const sabre = new THREE.Mesh(createDaoBladeGeo(1.02), steelMat);
    sabre.position.set(0, 0.04, 0.1);
    sabre.rotation.x = Math.PI * 0.42;
    addInkContour(sabre, 0.005);
    bones.weaponMount.add(sabre);

    weaponBaseMarker.position.set(0, 0.05, 0.15);
    weaponTipMarker.position.set(0, 0.26, 1.12);
  }

  // Legs
  const bootMat = createSumiToonMaterial({ color: 0x1e1a18, rimHex: 0x6e645b, rimStrength: 0.2 });
  const bootGeo = createWuxiaBootGeo();
  const buildLeg = (thighBone: THREE.Group, shinBone: THREE.Group) => {
    const thigh = new THREE.Mesh(
      createTaperedLimbGeo(0.088, 0.09, 0.076, 0.078, 0.056, 0.058, 0.43),
      armorMat
    );
    thigh.castShadow = true;
    addInkContour(thigh, 0.0045);
    thighBone.add(thigh);

    const shin = new THREE.Mesh(
      createTaperedLimbGeo(0.06, 0.062, 0.054, 0.056, 0.044, 0.046, 0.41),
      bootMat
    );
    shin.castShadow = true;
    addInkContour(shin, 0.0045);
    shinBone.add(shin);

    const foot = new THREE.Mesh(bootGeo, bootMat);
    foot.position.set(0, -0.425, 0.042);
    foot.castShadow = true;
    shinBone.add(foot);
  };
  buildLeg(bones.thighLBone, bones.shinLBone);
  buildLeg(bones.thighRBone, bones.shinRBone);

  const statusAuras = createStatusAuraGroup(isBoss ? 1.28 : isAssassin ? 0.96 : 1.04);
  bones.root.add(
    statusAuras.burnRing,
    statusAuras.bleedRing,
    statusAuras.poisonRing,
    statusAuras.freezeRing,
    statusAuras.stunRing
  );

  const animVariant = isBoss
    ? 'boss'
    : isElite || isMonk
    ? 'elite'
    : isCultist || isArcher
    ? 'cultist'
    : isAssassin
    ? 'assassin'
    : isSpear
    ? 'spear'
    : 'bandit';
  const clips = buildWuxiaAnimationClips(animVariant);
  const anim = new CharacterAnimationController(bones.root, clips);

  return {
    uid,
    archetype: archetypeId,
    root: bones.root,
    hipsBone: bones.hipsBone,
    spineBone: bones.spineBone,
    headBone: bones.headBone,
    weaponMount: bones.weaponMount,
    weaponTipMarker,
    weaponBaseMarker,
    targetRing,
    contactShadow,
    statusAuras,
    anim,
    hitFlashMaterials,
    phase2Group,
    dispose: () => {
      anim.dispose();
      disposeActorHierarchy(bones.root);
    },
  };
}
