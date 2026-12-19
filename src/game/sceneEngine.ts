import { SkillEffects } from './skillEffects';
import type { MartialArtDef } from './types';
import { ActorLibrary } from './actors';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import {
  buildAbandonedMountainSectWorld,
  buildAbandonedSectSkyDome,
  createEnemyActorRig,
  createPlayerRig,
  updateStatusAurasVisual,
  type CharacterActorRig,
} from './models';
import { createProceduralTextures, type ProceduralTextureSet } from './textures';
import type { ArenaBiomeId } from './rogueliteEngine';
import type {
  AnimationClipName,
  AnimationSpeed,
  EnemyArchetypeId,
  GraphicsQuality,
  PerfMetrics,
  StatusEffectId,
  WeaponClass,
} from './types';

interface BiomePalette {
  bg: number;
  fogDensity: number;
  hemiSky: number;
  hemiGround: number;
  hemiInt: number;
  keyColor: number;
  keyInt: number;
  rimColor: number;
  rimInt: number;
  lanternColor: number;
  lanternInt: number;
  enrage: number;
}

const BIOME_PALETTES: Record<ArenaBiomeId, BiomePalette> = {
  bamboo_mist: {
    bg: 0x0e1619,
    fogDensity: 0.011,
    hemiSky: 0x88aca8,
    hemiGround: 0x1b1a1e,
    hemiInt: 0.66,
    keyColor: 0xefe5d0,
    keyInt: 1.55,
    rimColor: 0x84b5ad,
    rimInt: 1.25,
    lanternColor: 0xd98638,
    lanternInt: 2.6,
    enrage: 0.0,
  },
  amber_shrine: {
    bg: 0x1b120c,
    fogDensity: 0.0125,
    hemiSky: 0xc98b5b,
    hemiGround: 0x221610,
    hemiInt: 0.72,
    keyColor: 0xffcfa0,
    keyInt: 1.75,
    rimColor: 0xd99142,
    rimInt: 1.32,
    lanternColor: 0xff9b3d,
    lanternInt: 3.1,
    enrage: 0.14,
  },
  crimson_pavilion: {
    bg: 0x160a0e,
    fogDensity: 0.0138,
    hemiSky: 0x9e4b58,
    hemiGround: 0x1b0b0e,
    hemiInt: 0.62,
    keyColor: 0xe6b4b8,
    keyInt: 1.48,
    rimColor: 0xc94954,
    rimInt: 1.55,
    lanternColor: 0xd93848,
    lanternInt: 3.3,
    enrage: 0.45,
  },
  silver_moon: {
    bg: 0x0a1019,
    fogDensity: 0.0096,
    hemiSky: 0x9bb8d4,
    hemiGround: 0x12151e,
    hemiInt: 0.74,
    keyColor: 0xdcebf8,
    keyInt: 1.82,
    rimColor: 0xb9d4ea,
    rimInt: 1.6,
    lanternColor: 0x7aaed6,
    lanternInt: 2.4,
    enrage: 0.06,
  },
};

export type CameraMode =
  | 'title'
  | 'map'
  | 'combat_player'
  | 'combat_attack'
  | 'combat_enemy'
  | 'combat_counter'
  | 'combat_boss_phase2';

interface WeaponRibbonTrail {
  mesh: THREE.Mesh;
  geo: THREE.BufferGeometry;
  mat: THREE.MeshBasicMaterial;
  posAttr: THREE.BufferAttribute;
  historyBase: THREE.Vector3[];
  historyTip: THREE.Vector3[];
  activeTimer: number;
  fadeTimer: number;
}

interface InkDroplet {
  active: boolean;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
  color: THREE.Color;
  scale: number;
}

interface InkSlashArc {
  active: boolean;
  group: THREE.Group;
  inkMat: THREE.MeshBasicMaterial;
  accentMat: THREE.MeshBasicMaterial;
  life: number;
  maxLife: number;
  spinSpeed: number;
  baseScale: number;
}

interface QiWaveProjectile {
  delay?: number;
  technique?: AnimationClipName;
  active: boolean;
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  start: THREE.Vector3;
  end: THREE.Vector3;
  progress: number;
  duration: number;
}

interface QiLightningBolt {
  active: boolean;
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  geo: THREE.BufferGeometry;
  start: THREE.Vector3;
  end: THREE.Vector3;
  life: number;
  maxLife: number;
}

interface ActorMotionState {
  homePos: THREE.Vector3;
  targetPos: THREE.Vector3;
  phase: 'idle' | 'dash' | 'strike' | 'return' | 'windup';
  approachFrom?: THREE.Vector3;
  timer: number;
  dashDur: number;
  strikeDur: number;
  returnDur: number;
  pendingClip: AnimationClipName;
  hitFlash: number;
  dodgeOffset: number;
  alive: boolean;
  staggered: boolean;
  phase2: boolean;
  shield: number;
  flowingWater: boolean;
  chargeTurns: number;
  counterStance: boolean;
  statuses: StatusEffectId[];
}

const SumiInkVignetteShader = {
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    uCombatIntensity: { value: 0.22 },
    uEnrage: { value: 0 },
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float uTime;
    uniform float uCombatIntensity;
    uniform float uEnrage;
    varying vec2 vUv;

    float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float noise(vec2 p) {
      vec2 i = floor(p); vec2 f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
      return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
                 mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
    }
    void main() {
      vec4 tex = texture2D(tDiffuse, vUv);
      vec2 centered = vUv - vec2(0.5);
      float dist = length(centered * vec2(1.16, 1.06));
      float angle = atan(centered.y, centered.x);
      float n = noise(vec2(angle * 4.5, dist * 5.0 - uTime * 0.05));
      float innerEdge = mix(0.68, 0.56, uCombatIntensity);
      float inkMask = smoothstep(innerEdge, 0.98, dist + (n - 0.5) * 0.14);
      vec3 inkCol = mix(vec3(0.02, 0.032, 0.038), vec3(0.08, 0.018, 0.024), uEnrage * 0.55);
      gl_FragColor = vec4(mix(tex.rgb, inkCol, inkMask * (0.28 + uCombatIntensity * 0.28)), tex.a);
    }
  `,
};

const _camGoal = new THREE.Vector3();
const _lookGoal = new THREE.Vector3();
const _lookCurrent = new THREE.Vector3(0, 1.4, -1.8);
const _projVec = new THREE.Vector3();
const _raycaster = new THREE.Raycaster();
const _ndc = new THREE.Vector2();
const _tmpBase = new THREE.Vector3();
const _tmpTip = new THREE.Vector3();
const _tmpColor = new THREE.Color();

export class SceneEngine {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private composer: EffectComposer | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private inkPass: ShaderPass | null = null;
  private envRenderTarget: THREE.WebGLRenderTarget | null = null;
  private isSoftwareGl: boolean;
  private contextLost = false;
  private disposed = false;

  private textures: ProceduralTextureSet;
  private skyMesh: THREE.Mesh;
  private skyUniforms: { time: { value: number }; uEnrage: { value: number } };
  private world: ReturnType<typeof buildAbandonedMountainSectWorld>;

  private hemiLight: THREE.HemisphereLight;
  private keyLight: THREE.DirectionalLight;
  private rimLight: THREE.DirectionalLight;
  private lanternLight: THREE.PointLight;
  private fog: THREE.FogExp2;

  private skills = new SkillEffects();
  private actors = new ActorLibrary();
  private inspection = 0;
  inspectPlayer(view: number) {
    this.inspection = view;
  }

  private playerRig: CharacterActorRig;
  private playerMotion: ActorMotionState;
  private playerTrail: WeaponRibbonTrail;

  private enemyRigs = new Map<string, CharacterActorRig>();
  private enemyMotions = new Map<string, ActorMotionState>();
  private enemyTrails = new Map<string, WeaponRibbonTrail>();
  private selectedEnemyUid: string | null = null;
  private focusEnemyUid: string | null = null;
  private onEnemyClickCb: ((uid: string) => void) | null = null;

  private cameraMode: CameraMode = 'title';
  private graphicsQuality: GraphicsQuality;
  private fastMode = false;
  private animationSpeed: AnimationSpeed = 1;
  private activeBiome: ArenaBiomeId = 'bamboo_mist';
  private biomePhase2Override = false;
  private tmpColor = new THREE.Color();

  private hitstopTimer = 0;
  private slowMoTimer = 0;
  private shakeIntensity = 0;

  private dropletPool: InkDroplet[] = [];
  private dropletMesh: THREE.InstancedMesh;
  private dropletDummy = new THREE.Object3D();
  private slashPool: InkSlashArc[] = [];
  private projectilePool: QiWaveProjectile[] = [];
  private lightningPool: QiLightningBolt[] = [];

  private clock = new THREE.Timer();
  private elapsed = 0;
  private frameId = 0;

  private onPerfMetricsCb: ((metrics: PerfMetrics) => void) | null = null;
  private fpsFrames = 0;
  private fpsAccum = 0;

  private handleContextLost = (ev: Event) => {
    ev.preventDefault();
    this.contextLost = true;
  };

  private handleContextRestored = () => {
    if (this.disposed) return;
    this.contextLost = false;
    const gl = this.renderer.getContext();
    if (!gl || gl.isContextLost()) return;
    this.applyGraphicsQuality(this.graphicsQuality);
    this.handleResize();
  };

  private handlePointerDown = (ev: PointerEvent) => {
    if (this.disposed || !this.onEnemyClickCb || this.enemyRigs.size === 0) return;
    const rect = this.renderer.domElement.getBoundingClientRect();
    _ndc.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
    _ndc.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
    _raycaster.setFromCamera(_ndc, this.camera);

    const candidates: { uid: string; root: THREE.Object3D }[] = [];
    this.enemyRigs.forEach((rig, uid) => {
      const m = this.enemyMotions.get(uid);
      if (m && m.alive) candidates.push({ uid, root: rig.root });
    });

    for (const c of candidates) {
      const hits = _raycaster.intersectObject(c.root, true).filter(({ object }) => {
        for (let node: THREE.Object3D | null = object; node; node = node.parent)
          if (!node.visible) return false;
        return true;
      });
      if (hits.length > 0) {
        this.onEnemyClickCb(c.uid);
        break;
      }
    }
  };

  constructor(container: HTMLElement, initialQuality: GraphicsQuality = 'medium') {
    this.container = container;
    this.graphicsQuality = initialQuality;

    const width = Math.max(container.clientWidth, 1);
    const height = Math.max(container.clientHeight, 1);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'default',
    });

    this.isSoftwareGl = (() => {
      try {
        const gl = this.renderer.getContext();
        if (!gl || gl.isContextLost()) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost, false);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.handleContextRestored, false);
    this.renderer.domElement.addEventListener('pointerdown', this.handlePointerDown, false);

    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.98;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.setSize(width, height);

    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    const fogColor = new THREE.Color().setRGB(0.055, 0.085, 0.095, THREE.LinearSRGBColorSpace);
    this.scene.background = fogColor;
    this.fog = new THREE.FogExp2(fogColor.getHex(), 0.011);
    this.scene.fog = this.fog;

    const aspect = width / height;
    const fov = aspect < 1 ? THREE.MathUtils.clamp(45 + (1 - aspect) * 24, 45, 58) : 43;
    this.camera = new THREE.PerspectiveCamera(fov, aspect, 0.1, 280);
    this.camera.position.set(2.8, 3.2, 10.2);

    const glCtx = this.renderer.getContext();
    if (glCtx && !glCtx.isContextLost()) {
      const roomEnv = new RoomEnvironment();
      const pmrem = new THREE.PMREMGenerator(this.renderer);
      this.envRenderTarget = pmrem.fromScene(roomEnv, 0.04);
      this.scene.environment = this.envRenderTarget.texture;
      this.scene.environmentIntensity = 0.56;
      roomEnv.dispose();
      pmrem.dispose();
    } else {
      this.contextLost = true;
    }

    this.hemiLight = new THREE.HemisphereLight(0x88aca8, 0x1b1a1e, 0.65);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xefe5d0, 1.55);
    this.keyLight.position.set(7.5, 13.0, 8.5);
    this.keyLight.shadow.mapSize.set(1024, 1024);
    this.keyLight.shadow.camera.near = 1;
    this.keyLight.shadow.camera.far = 42;
    this.keyLight.shadow.camera.left = -13;
    this.keyLight.shadow.camera.right = 13;
    this.keyLight.shadow.camera.top = 13;
    this.keyLight.shadow.camera.bottom = -13;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.02;
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.DirectionalLight(0x84b5ad, 1.25);
    this.rimLight.position.set(-7, 6.5, -10.5);
    this.scene.add(this.rimLight);

    this.lanternLight = new THREE.PointLight(0xd98638, 2.6, 22, 1.4);
    this.lanternLight.position.set(0, 4.4, -9.2);
    this.scene.add(this.lanternLight);

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.textures = createProceduralTextures(maxAniso);

    const sky = buildAbandonedSectSkyDome();
    this.skyMesh = sky.mesh;
    this.skyUniforms = sky.uniforms;
    this.scene.add(this.skyMesh);

    this.world = buildAbandonedMountainSectWorld(this.scene, this.textures, initialQuality);

    // Single Playable Martial Artist (Lin Feng)
    this.playerRig = createPlayerRig(this.textures);
    this.playerRig.root.position.set(0, 0, 3.65);
    this.playerRig.root.lookAt(0, 0, -3.4);
    this.scene.add(this.playerRig.root, this.skills);
    void this.actors.mount(this.playerRig);

    this.playerMotion = {
      homePos: new THREE.Vector3(0, 0, 3.65),
      targetPos: new THREE.Vector3(0, 0, -1.8),
      phase: 'idle',
      timer: 0,
      dashDur: 0.24,
      strikeDur: 0.56,
      returnDur: 0.26,
      pendingClip: 'basic_sword_attack',
      hitFlash: 0,
      dodgeOffset: 0,
      alive: true,
      staggered: false,
      phase2: false,
      shield: 0,
      flowingWater: false,
      chargeTurns: 0,
      counterStance: false,
      statuses: [],
    };
    this.playerTrail = this.createRibbonTrail(0xe5ca87);

    // VFX Pools
    const maxDroplets = 120;
    const dropletGeo = new THREE.SphereGeometry(0.06, 6, 5);
    const dropletMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this.dropletMesh = new THREE.InstancedMesh(dropletGeo, dropletMat, maxDroplets);
    this.dropletMesh.frustumCulled = false;
    for (let i = 0; i < maxDroplets; i++) {
      this.dropletPool.push({
        active: false,
        pos: new THREE.Vector3(0, -40, 0),
        vel: new THREE.Vector3(),
        life: 0,
        maxLife: 0.6,
        color: new THREE.Color(0x090a0d),
        scale: 0,
      });
      this.dropletDummy.position.set(0, -40, 0);
      this.dropletDummy.scale.setScalar(0.001);
      this.dropletDummy.updateMatrix();
      this.dropletMesh.setMatrixAt(i, this.dropletDummy.matrix);
      this.dropletMesh.setColorAt(i, _tmpColor.setHex(0x090a0d));
    }
    this.dropletMesh.instanceMatrix.needsUpdate = true;
    if (this.dropletMesh.instanceColor) this.dropletMesh.instanceColor.needsUpdate = true;
    this.scene.add(this.dropletMesh);

    const slashOuterGeo = new THREE.CylinderGeometry(1.42, 1.42, 0.58, 22, 1, true, 0, Math.PI * 0.96);
    const slashInnerGeo = new THREE.CylinderGeometry(1.44, 1.44, 0.18, 22, 1, true, 0.08, Math.PI * 0.8);
    for (let i = 0; i < 10; i++) {
      const group = new THREE.Group();
      group.visible = false;
      const inkMat = new THREE.MeshBasicMaterial({
        color: 0x090a0d,
        alphaMap: this.textures.inkSlashAlpha,
        transparent: true,
        opacity: 0.92,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const accentMat = new THREE.MeshBasicMaterial({
        color: 0xcbb06a,
        alphaMap: this.textures.inkSlashAlpha,
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      group.add(new THREE.Mesh(slashOuterGeo, inkMat), new THREE.Mesh(slashInnerGeo, accentMat));
      this.scene.add(group);
      this.slashPool.push({
        active: false,
        group,
        inkMat,
        accentMat,
        life: 0,
        maxLife: 0.4,
        spinSpeed: 5.5,
        baseScale: 1,
      });
    }

    const waveGeo = new THREE.TorusGeometry(0.95, 0.08, 8, 20, Math.PI * 0.85);
    for (let i = 0; i < 4; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0x76ab9d,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(waveGeo, mat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.projectilePool.push({
        active: false,
        mesh,
        mat,
        start: new THREE.Vector3(),
        end: new THREE.Vector3(),
        progress: 0,
        duration: 0.35,
      });
    }

    const boltSegs = 7;
    const boltIdx: number[] = [];
    for (let s = 0; s < boltSegs; s++) {
      const a = s * 2;
      boltIdx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
    for (let i = 0; i < 6; i++) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array((boltSegs + 1) * 6), 3));
      geo.setIndex(boltIdx);
      const mat = new THREE.MeshBasicMaterial({
        color: 0xf2c249,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.visible = false;
      mesh.frustumCulled = false;
      this.scene.add(mesh);
      this.lightningPool.push({
        active: false,
        mesh,
        mat,
        geo,
        start: new THREE.Vector3(),
        end: new THREE.Vector3(),
        life: 0,
        maxLife: 0.34,
      });
    }

    this.applyGraphicsQuality(initialQuality);

    window.addEventListener('resize', this.handleResize);
    this.startLoop();
  }

  private createRibbonTrail(hex: number): WeaponRibbonTrail {
    const segments = 16;
    const positions = new Float32Array((segments + 1) * 2 * 3);
    const uv = [];
    for (let i = 0; i <= segments; i++) uv.push(i / segments, 0, i / segments, 1);
    const indices: number[] = [];
    for (let i = 0; i < segments; i++) {
      const a = i * 2;
      indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
    const geo = new THREE.BufferGeometry();
    const posAttr = new THREE.BufferAttribute(positions, 3);
    geo.setAttribute('position', posAttr);
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(indices);
    const mat = new THREE.MeshBasicMaterial({
      color: hex,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    mat.onBeforeCompile = (shader) => {
      shader.vertexShader =
        'varying vec2 vStroke;\n' +
        shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vStroke=uv;');
      shader.fragmentShader =
        'varying vec2 vStroke;\n' +
        shader.fragmentShader.replace(
          '#include <opaque_fragment>',
          `
        float age = vStroke.x;
        float edge = 1. - vStroke.y;
        float fiber = .76 + .24*sin(173.*edge+6.*age);
        float taper = 1.-smoothstep(.08,.99,age);
        float core = exp(-45.*edge);
        float wash = .55*exp(-5.*edge/(taper+.05))*fiber;
        diffuseColor.a *= taper*(core+wash+.4*exp(-120.*abs(edge-.13)));
        outgoingLight += vec3(.85,.68,.46)*core;
        #include <opaque_fragment>
      `,
        );
    };
    const mesh = new THREE.Mesh(geo, mat);
    mesh.frustumCulled = false;
    mesh.visible = false;
    mesh.renderOrder = 7;
    this.scene.add(mesh);
    return {
      mesh,
      geo,
      mat,
      posAttr,
      historyBase: [],
      historyTip: [],
      activeTimer: 0,
      fadeTimer: 0,
    };
  }

  private updateTrail(trail: WeaponRibbonTrail, rig: CharacterActorRig, dt: number) {
    if (trail.activeTimer > 0) {
      trail.activeTimer = Math.max(0, trail.activeTimer - dt);
      trail.fadeTimer = 0.22;
      rig.weaponBaseMarker.getWorldPosition(_tmpBase);
      rig.weaponTipMarker.getWorldPosition(_tmpTip);
      trail.historyBase.unshift(_tmpBase.clone().lerp(_tmpTip, 0.18));
      trail.historyTip.unshift(_tmpTip.clone());
      if (trail.historyBase.length > 17) {
        trail.historyBase.pop();
        trail.historyTip.pop();
      }
    } else if (trail.fadeTimer > 0) {
      trail.fadeTimer = Math.max(0, trail.fadeTimer - dt);
    }

    if (trail.historyBase.length < 2 || (trail.activeTimer <= 0 && trail.fadeTimer <= 0)) {
      trail.mesh.visible = false;
      if (trail.fadeTimer <= 0) {
        trail.historyBase.length = 0;
        trail.historyTip.length = 0;
      }
      return;
    }

    trail.mesh.visible = true;
    trail.mat.opacity = trail.activeTimer > 0 ? 0.62 : (trail.fadeTimer / 0.22) * 0.62;
    const arr = trail.posAttr.array as Float32Array;
    const count = Math.min(17, trail.historyBase.length);
    for (let i = 0; i < 17; i++) {
      const idx = Math.min(i, count - 1);
      const b = trail.historyBase[idx];
      const t = trail.historyTip[idx];
      const v0 = i * 6;
      arr[v0] = b.x;
      arr[v0 + 1] = b.y;
      arr[v0 + 2] = b.z;
      arr[v0 + 3] = t.x;
      arr[v0 + 4] = t.y;
      arr[v0 + 5] = t.z;
    }
    trail.posAttr.needsUpdate = true;
  }

  private applyGraphicsQuality(quality: GraphicsQuality) {
    this.graphicsQuality = quality;
    const gl = this.renderer.getContext();
    const width = Math.max(this.container.clientWidth, 1);
    const height = Math.max(this.container.clientHeight, 1);

    const dprCap = quality === 'low' ? 1.0 : quality === 'medium' ? 1.5 : 2;
    this.renderer.setPixelRatio(
      this.isSoftwareGl || width < 768 ? 1 : Math.min(window.devicePixelRatio, dprCap),
    );

    const shadowsOn = !this.isSoftwareGl && quality !== 'low';
    this.renderer.shadowMap.enabled = shadowsOn;
    this.keyLight.castShadow = shadowsOn;

    this.world.setQuality(quality);

    if (this.composer) {
      this.composer.dispose();
      this.composer = null;
      this.bloomPass = null;
      this.inkPass = null;
    }

    if (
      !this.isSoftwareGl &&
      quality !== 'low' &&
      gl &&
      !gl.isContextLost() &&
      gl.getExtension('EXT_color_buffer_float') &&
      width >= 768
    ) {
      this.composer = new EffectComposer(this.renderer);
      this.composer.addPass(new RenderPass(this.scene, this.camera));

      this.bloomPass = new UnrealBloomPass(
        new THREE.Vector2(Math.floor(width / 2), Math.floor(height / 2)),
        quality === 'high' ? 0.2 : 0.14,
        0.3,
        0.85,
      );
      this.composer.addPass(this.bloomPass);

      this.inkPass = new ShaderPass(SumiInkVignetteShader);
      this.composer.addPass(this.inkPass);
      this.composer.addPass(new OutputPass());
      this.composer.setSize(width, height);
    }
  }

  public setGraphicsQuality(quality: GraphicsQuality) {
    if (this.graphicsQuality === quality) return;
    this.applyGraphicsQuality(quality);
  }

  public setFastMode(fast: boolean) {
    this.fastMode = fast;
    this.animationSpeed = fast ? 1.5 : 1;
  }

  public setAnimationSpeed(speed: AnimationSpeed) {
    this.animationSpeed = speed;
    this.fastMode = speed > 1;
  }

  private getSpeedMultiplier(): number {
    if (this.animationSpeed === 2) return 1.65;
    if (this.animationSpeed === 1.5) return 1.3;
    return this.fastMode ? 1.3 : 1.0;
  }

  public setPerfCallback(cb: ((metrics: PerfMetrics) => void) | null) {
    this.onPerfMetricsCb = cb;
  }

  public setEnemyClickCallback(cb: ((uid: string) => void) | null) {
    this.onEnemyClickCb = cb;
  }

  public setCameraMode(mode: CameraMode, focusEnemyUid: string | null = null) {
    this.cameraMode = mode;
    if (focusEnemyUid !== undefined) {
      this.focusEnemyUid = focusEnemyUid;
    }
  }

  public setArenaBiome(biome: ArenaBiomeId, phase2Enrage = false) {
    this.activeBiome = biome;
    this.biomePhase2Override = phase2Enrage;
  }

  public setPlayerWeaponClass(weaponClass: WeaponClass) {
    this.weaponClass = weaponClass;
    this.actors.setWeapon(weaponClass);
    if (!this.playerRig.hipsBone.visible) return;
    const variants = this.playerRig.weaponVariants;
    if (!variants) return;
    (['jian', 'dao', 'qiang'] as WeaponClass[]).forEach((cls) => {
      const grp = variants[cls];
      if (grp) grp.visible = cls === weaponClass;
    });
    if (weaponClass === 'qiang') {
      this.playerRig.weaponBaseMarker.position.set(0, 0.19, 1.05);
      this.playerRig.weaponTipMarker.position.set(0, 0.32, 1.66);
    } else if (weaponClass === 'dao') {
      this.playerRig.weaponBaseMarker.position.set(0, 0.06, 0.18);
      this.playerRig.weaponTipMarker.position.set(0, 0.34, 1.28);
    } else {
      this.playerRig.weaponBaseMarker.position.set(0, 0.06, 0.16);
      this.playerRig.weaponTipMarker.position.set(0, 0.34, 1.24);
    }
  }

  public setSelectedTarget(uid: string | null) {
    this.selectedEnemyUid = uid;
  }

  public setEncounterEnemies(specs: { uid: string; archetypeId: EnemyArchetypeId }[]) {
    this.comboImpacts.length = 0;
    this.performanceShot = undefined;
    this.playerMotion.phase = 'idle';
    this.playerMotion.timer = 0;
    this.playerMotion.dodgeOffset = 0;
    this.playerRig.root.position.copy(this.playerMotion.homePos);
    this.playerRig.anim.play('combat_idle', 0.12);
    this.enemyRigs.forEach((rig) => {
      this.scene.remove(rig.root);
      rig.dispose();
    });
    this.enemyTrails.forEach((trail) => {
      this.scene.remove(trail.mesh);
      trail.geo.dispose();
      trail.mat.dispose();
    });
    this.enemyRigs.clear();
    this.enemyMotions.clear();
    this.enemyTrails.clear();

    const positions: THREE.Vector3[] =
      specs.length === 1
        ? [new THREE.Vector3(0, 0, -3.45)]
        : specs.length === 2
          ? [new THREE.Vector3(-2.05, 0, -3.25), new THREE.Vector3(2.05, 0, -3.25)]
          : [
              new THREE.Vector3(-2.45, 0, -3.1),
              new THREE.Vector3(0, 0, -3.75),
              new THREE.Vector3(2.45, 0, -3.1),
            ];

    specs.forEach((spec, idx) => {
      const pos = positions[idx] ?? positions[0];
      const rig = createEnemyActorRig(spec.archetypeId, spec.uid, this.textures);
      rig.root.position.copy(pos);
      rig.root.lookAt(0, 0, 3.65);
      this.scene.add(rig.root);
      void this.actors.mount(rig);

      this.enemyRigs.set(spec.uid, rig);
      this.enemyMotions.set(spec.uid, {
        homePos: pos.clone(),
        targetPos: new THREE.Vector3(0, 0, 1.85),
        phase: 'idle',
        timer: 0,
        dashDur: 0.25,
        strikeDur: 0.56,
        returnDur: 0.26,
        pendingClip: 'basic_sword_attack',
        hitFlash: 0,
        dodgeOffset: 0,
        alive: true,
        staggered: false,
        phase2: false,
        shield: 0,
        flowingWater: false,
        chargeTurns: 0,
        counterStance: false,
        statuses: [],
      });
      this.enemyTrails.set(spec.uid, this.createRibbonTrail(0xc94954));
    });

    this.selectedEnemyUid = specs[0]?.uid ?? null;
    this.world.setEnrage(false);
    this.skyUniforms.uEnrage.value = 0;
  }

  public clearEncounterEnemies() {
    this.setEncounterEnemies([]);
  }

  public syncPlayerVisual(
    alive: boolean,
    shield: number,
    statuses: StatusEffectId[],
    flowingWater: boolean,
  ) {
    this.playerMotion.alive = alive;
    this.playerMotion.shield = shield;
    this.playerMotion.statuses = statuses;
    this.playerMotion.flowingWater = flowingWater;
  }

  public syncEnemyVisual(
    uid: string,
    state: {
      alive: boolean;
      staggered: boolean;
      phase2: boolean;
      chargeTurns?: number;
      counterStance?: boolean;
      statuses: StatusEffectId[];
    },
  ) {
    const m = this.enemyMotions.get(uid);
    const rig = this.enemyRigs.get(uid);
    if (!m || !rig) return;

    const justDied = m.alive && !state.alive;
    const justStaggered = !m.staggered && state.staggered;
    const justRecovered = m.staggered && !state.staggered && state.alive;

    m.alive = state.alive;
    m.staggered = state.staggered;
    m.phase2 = state.phase2;
    m.chargeTurns = state.chargeTurns ?? 0;
    m.counterStance = state.counterStance ?? false;
    m.statuses = state.statuses;

    if (rig.phase2Group) {
      rig.phase2Group.visible = state.phase2;
    }
    if (state.phase2) {
      this.world.setEnrage(true);
      this.skyUniforms.uEnrage.value = 1;
    }

    if (justDied) {
      m.phase = 'idle';
      rig.anim.play('death', 0.12, 1.0, false);
    } else if (justStaggered) {
      m.phase = 'idle';
      rig.anim.play('stagger', 0.14, 1.0, false);
    } else if (justRecovered && m.phase === 'idle') {
      rig.anim.play('combat_idle', 0.2, 1.0, false);
    }
  }

  private comboImpacts: { time: number; target: THREE.Vector3; art: MartialArtDef; angle: number }[] =
    [];
  private performanceShot?: {
    clip: AnimationClipName;
    until: number;
    target: THREE.Vector3;
    ranged: boolean;
  };
  private weaponClass: WeaponClass = 'jian';

  public performArt(art: MartialArtDef, targetUid: string, accent = art.accentHex) {
    const speed = this.getSpeedMultiplier();
    const m = this.playerMotion;
    const target = this.enemyMotions.get(targetUid)?.homePos ?? new THREE.Vector3(0, 0, -3.45);
    const rig = this.playerRig;
    const basic =
      this.weaponClass === 'dao'
        ? 'dao_cleave'
        : this.weaponClass === 'qiang'
          ? 'qiang_drive'
          : 'basic_sword_attack';
    const requested = art.id === 'basic_slash' ? basic : art.animationClip;
    const ranged = Boolean(art.isRanged || art.isDefensive);
    const clip = rig.anim.actions.has(requested)
      ? requested
      : ranged
        ? 'martial_arts_casting'
        : 'basic_sword_attack';
    const length = rig.anim.actions.get(clip)?.getClip().duration ?? 0.8;
    const duration = (clip === 'basic_sword_attack' ? 0.62 : length) / speed;
    const approach =
      (clip === 'shadow_blade' ? 0.16 : clip === 'iron_mountain_shoulder' ? 0.22 : 0.3) / speed;
    const flight = art.isRanged ? 0.26 / speed : 0;
    const beats =
      clip === 'blood_moon_flurry'
        ? [0.21, 0.5, 0.79]
        : clip === 'crimson_lotus' || clip === 'shadow_blade'
          ? [0.29, 0.71]
          : [0.48];
    // Earlier cuts are visual. Resolve aggregate damage once on the last cut.
    this.comboImpacts = beats.slice(0, -1).map((beat, index) => ({
      time: this.elapsed + approach + duration * beat,
      target,
      art,
      angle: index % 2 ? -0.65 : 0.65,
    }));
    const contact = (ranged ? 0 : approach) + duration * beats[beats.length - 1] + flight;
    const finish = ranged ? Math.max(duration, contact) : approach + duration + 0.28 / speed;
    this.performanceShot = { clip, until: this.elapsed + finish, target, ranged };
    rig.root.lookAt(target.x, 0, target.z);
    this.playerTrail.mat.color.set(accent);
    this.playerTrail.activeTimer =
      art.id.includes('palm') || clip === 'iron_mountain_shoulder' ? 0 : contact + 0.17 / speed;
    if (ranged) {
      rig.anim.play(clip, 0.09, length / duration, true);
      if (art.isRanged) {
        this.spawnProjectile(
          new THREE.Vector3(m.homePos.x, 1.42, m.homePos.z - 0.5),
          new THREE.Vector3(target.x, 1.26, target.z + 0.1),
          accent,
          flight,
          contact - flight,
          clip,
        );
      }
    } else {
      m.phase = 'dash';
      m.timer = 0;
      m.dashDur = approach;
      m.strikeDur = duration;
      m.returnDur = 0.28 / speed;
      m.pendingClip = clip;
      const close = clip === 'iron_mountain_shoulder' || clip.includes('palm');
      const distance = close ? 0.83 : this.weaponClass === 'qiang' ? 2.29 : 1.34;
      m.targetPos.set(target.x, 0, target.z + distance);
      rig.anim.play('forward_dash', 0.07, speed, false);
      this.spawnInkDroplets(m.homePos.x, 0.15, m.homePos.z, accent, 12, 0.7);
    }
    return { impactMs: contact * 1000, finishMs: finish * 1000 };
  }

  public triggerPlayerAction(
    kind: 'dodge' | 'parry' | 'counter' | 'hit' | 'victory' | 'death',
    opts: {
      targetUid?: string;
      accentHex?: string;
      isCrit?: boolean;
    } = {},
  ) {
    const accent = opts.accentHex ?? '#cbb06a';
    const speed = this.getSpeedMultiplier();
    const targetHome =
      (opts.targetUid ? this.enemyMotions.get(opts.targetUid)?.homePos : null) ??
      new THREE.Vector3(0, 0, -3.45);

    if (kind === 'dodge') {
      this.playerRig.anim.play('dodge', 0.08, speed, true);
      this.playerMotion.dodgeOffset = 1.0;
      this.spawnInkDroplets(0, 0.75, 3.6, '#c8c0b0', 12, 0.85);
    } else if (kind === 'parry') {
      this.playerRig.anim.play('parry', 0.06, speed, true);
      this.playerTrail.mat.color.set('#e5ca87');
      this.playerTrail.activeTimer = 0.26;
      this.spawnInkSlash(0, 1.25, 2.95, '#e5ca87', 0.88);
      this.spawnInkDroplets(0, 1.25, 2.95, '#e5ca87', 18, 1.15);
      this.slowMoTimer = 0.18;
      this.hitstopTimer = 0.045;
    } else if (kind === 'counter') {
      const m = this.playerMotion;
      m.phase = 'dash';
      m.timer = 0;
      m.dashDur = 0.24 / speed;
      m.strikeDur = 0.6 / speed;
      m.returnDur = 0.3 / speed;
      m.pendingClip = 'counterattack';
      m.targetPos.set(targetHome.x, 0, targetHome.z + 1.5);
      this.playerRig.root.lookAt(targetHome.x, 0, targetHome.z);
      this.playerRig.anim.play('forward_dash', 0.08, speed * 1.1, false);
      this.playerTrail.mat.color.set('#cbb06a');
      this.playerTrail.activeTimer = 0.65 / speed;
      this.slowMoTimer = 0.24;
    } else if (kind === 'hit') {
      this.playerMotion.hitFlash = 1.0;
      this.playerRig.anim.play('hit_reaction', 0.08, speed, true);
      this.spawnInkSlash(0, 1.25, 3.3, accent, 0.9);
      this.spawnInkDroplets(0, 1.25, 3.3, accent, 16, 1.0);
      this.shakeIntensity = 0.24;
    } else if (kind === 'victory') {
      this.playerRig.anim.play('victory', 0.2, 1.0, false);
    } else if (kind === 'death') {
      this.playerRig.anim.play('death', 0.12, 1.0, false);
    }
  }

  // Sample the anticipation and swing on the same clock as the input window.
  // The contact pose is the middle of the authored cut (later for a heavy swing).
  public trackStrike(
    uid: string,
    beat: {
      progress: number;
      duration: number;
      isRanged: boolean;
      isUltimate: boolean;
      animationClip?: AnimationClipName;
      chromaColor: string;
    },
    previous: number,
  ) {
    const rig = this.enemyRigs.get(uid);
    const motion = this.enemyMotions.get(uid);
    if (!rig || !motion || motion.staggered || !motion.alive) return;
    const clip = beat.isRanged ? 'martial_arts_casting' : (beat.animationClip ?? 'basic_sword_attack');
    const action = rig.anim.actions.get(clip);
    if (!action) return;
    const t = Math.min(1, beat.progress);
    if (previous === 0 || motion.phase !== 'windup') {
      motion.phase = 'windup';
      motion.approachFrom = rig.root.position.clone();
      motion.targetPos.set(0, 0, beat.isUltimate ? 1.85 : 2.08);
      if (beat.isRanged) motion.targetPos.copy(motion.homePos);
      rig.anim.play(clip, 0.12, 0);
      this.spawnInkDroplets(rig.root.position.x, 1.1, rig.root.position.z, beat.chromaColor, 7, 0.55);
    }
    action.setEffectiveTimeScale(0);
    const contact = clip === 'heavy_sword_attack' ? 0.56 : clip === 'counterattack' ? 0.38 : 0.5;
    const duration = action.getClip().duration;
    const pose = beat.isRanged ? Math.min(0.8, t * 0.8) : contact * (0.68 * t + 0.32 * t ** 4);
    action.time = duration * pose;
    rig.root.position.lerpVectors(
      motion.approachFrom!,
      motion.targetPos,
      THREE.MathUtils.smoothstep(t, 0.38, 0.92),
    );
    const release = beat.isRanged ? 0.61 : 0.74;
    if (previous < release && t >= release) {
      if (beat.isRanged) {
        this.spawnProjectile(
          new THREE.Vector3(motion.homePos.x, 1.4, motion.homePos.z + 0.6),
          new THREE.Vector3(0, 1.3, 3.4),
          beat.chromaColor,
          (1 - t) * beat.duration + 0.01,
        );
      } else {
        const trail = this.enemyTrails.get(uid);
        if (trail) {
          trail.mat.color.set(beat.chromaColor);
          trail.activeTimer = (1 - t) * beat.duration + 0.16;
        }
      }
    }
    if (t >= 1) {
      if (beat.isUltimate) {
        this.spawnLightningBolt(0, 2.2);
        this.spawnInkSlash(0, 1.65, 2.3, beat.chromaColor, 1.65);
        this.shakeIntensity = 0.3;
      }
      motion.phase = 'strike';
      motion.timer = 0;
      motion.strikeDur = 0.23 / this.getSpeedMultiplier();
      motion.returnDur = 0.32 / this.getSpeedMultiplier();
      action.setEffectiveTimeScale((duration * (1 - pose)) / motion.strikeDur);
    }
  }

  public triggerEnemyAction(
    uid: string,
    kind: 'hit' | 'break' | 'thunder' | 'charge' | 'counter',
    opts: { accentHex?: string; isCrit?: boolean; clip?: AnimationClipName } = {},
  ) {
    const rig = this.enemyRigs.get(uid);
    const m = this.enemyMotions.get(uid);
    if (!rig || !m) return;
    const accent = opts.accentHex ?? '#c94954';
    const speed = this.getSpeedMultiplier();
    if (kind === 'charge') {
      rig.anim.play('martial_arts_casting', 0.12, 0.65, true);
      this.spawnInkDroplets(m.homePos.x, 1.45, m.homePos.z, '#9d4edd', 22, 1.1);
      this.spawnInkSlash(m.homePos.x, 1.5, m.homePos.z, '#9d4edd', 1.15);
      this.shakeIntensity = Math.max(this.shakeIntensity, 0.14);
    } else if (kind === 'counter') {
      rig.anim.play('parry', 0.1, 0.8, true);
      this.spawnInkSlash(m.homePos.x, 1.35, m.homePos.z + 0.35, '#cbb06a', 1.05);
      this.spawnInkDroplets(m.homePos.x, 1.35, m.homePos.z, '#cbb06a', 14, 0.8);
    } else if (kind === 'hit') {
      m.hitFlash = 1.0;
      if (!m.staggered && m.alive) {
        rig.anim.play('hit_reaction', 0.08, speed, true);
      }
      this.spawnInkSlash(m.homePos.x, 1.55, m.homePos.z + 0.4, accent, opts.isCrit ? 1.32 : 1.05);
      this.spawnInkDroplets(
        m.homePos.x,
        1.55,
        m.homePos.z + 0.4,
        accent,
        opts.isCrit ? 28 : 16,
        opts.isCrit ? 1.35 : 0.95,
      );
      this.hitstopTimer = Math.max(this.hitstopTimer, opts.isCrit ? 0.068 : 0.036);
      this.shakeIntensity = Math.max(this.shakeIntensity, opts.isCrit ? 0.28 : 0.14);
    } else if (kind === 'break') {
      m.hitFlash = 1.2;
      rig.anim.play('stagger', 0.12, 1.0, false);
      this.spawnInkSlash(m.homePos.x, 1.6, m.homePos.z + 0.4, '#e5ca87', 1.42);
      this.spawnInkDroplets(m.homePos.x, 1.6, m.homePos.z + 0.4, '#82bec9', 30, 1.4);
      this.slowMoTimer = 0.2;
      this.hitstopTimer = 0.075;
      this.shakeIntensity = 0.32;
    } else if (kind === 'thunder') {
      m.hitFlash = 1.1;
      this.spawnLightningBolt(m.homePos.x, m.homePos.z);
      this.spawnInkDroplets(m.homePos.x, 1.6, m.homePos.z, '#e5ca87', 26, 1.3);
      this.shakeIntensity = Math.max(this.shakeIntensity, 0.25);
    }
  }

  public skillImpact(art: MartialArtDef, uid: string) {
    const point = art.isDefensive ? this.playerMotion.homePos : this.enemyMotions.get(uid)?.homePos;
    if (!point) return;
    this.skills.burst(art, point, this.getSpeedMultiplier());
    if (art.id === 'crimson_lotus') this.spawnInkDroplets(point.x, 0.36, point.z, '#ff7134', 42, 1.7);
    if (art.id === 'iron_mountain_shoulder') {
      this.shakeIntensity = 0.32;
      this.spawnInkDroplets(point.x, 0.09, point.z, '#c9a883', 32, 1.8);
    }
    if (art.damageType === 'thunder') this.spawnLightningBolt(point.x, point.z);
    if (art.category === 'ultimate') this.shakeIntensity = 0.26;
  }

  public spawnStatusBurst(target: 'player' | string, hexColor: string) {
    if (target === 'player') {
      this.spawnInkDroplets(0, 1.2, 3.65, hexColor, 14, 0.85);
    } else {
      const m = this.enemyMotions.get(target);
      if (m) this.spawnInkDroplets(m.homePos.x, 1.5, m.homePos.z, hexColor, 14, 0.85);
    }
  }

  public getActorScreenPosition(target: 'player' | string): { x: number; y: number } {
    if (target === 'player') {
      _projVec.set(this.playerMotion.homePos.x, 2.15, this.playerMotion.homePos.z);
    } else {
      const m = this.enemyMotions.get(target);
      const pos = m?.homePos ?? new THREE.Vector3(0, 0, -3.45);
      _projVec.set(pos.x, 2.45, pos.z);
    }
    _projVec.project(this.camera);
    if (!Number.isFinite(_projVec.x) || !Number.isFinite(_projVec.y) || _projVec.z > 1) {
      return { x: target === 'player' ? 36 : 55, y: target === 'player' ? 58 : 34 };
    }
    return {
      x: THREE.MathUtils.clamp((_projVec.x * 0.5 + 0.5) * 100, 12, 88),
      y: THREE.MathUtils.clamp((-_projVec.y * 0.5 + 0.5) * 100, 12, 82),
    };
  }

  /** Anchors the Clair Obscur radial ink-brush menu near Lin Feng's torso/shoulder */
  public getPlayerHubScreenPosition(): { x: number; y: number } {
    _projVec.set(this.playerMotion.homePos.x + 0.25, 1.24, this.playerMotion.homePos.z);
    _projVec.project(this.camera);
    if (!Number.isFinite(_projVec.x) || !Number.isFinite(_projVec.y) || _projVec.z > 1) {
      return { x: 40, y: 54 };
    }
    return {
      x: THREE.MathUtils.clamp((_projVec.x * 0.5 + 0.5) * 100, 35, 52),
      y: THREE.MathUtils.clamp((-_projVec.y * 0.5 + 0.5) * 100, 46, 59),
    };
  }

  private spawnInkSlash(x: number, y: number, z: number, hex: string, scale = 1.0) {
    const slot = this.slashPool.find((s) => !s.active) ?? this.slashPool[0];
    slot.active = true;
    slot.life = 0;
    slot.maxLife = 0.4;
    slot.baseScale = scale;
    slot.spinSpeed = (Math.random() > 0.5 ? 1 : -1) * (5 + Math.random() * 1.8);
    slot.group.visible = true;
    slot.group.position.set(x, y, z);
    slot.group.rotation.set(
      (Math.random() - 0.5) * 0.8,
      Math.random() * Math.PI * 2,
      (Math.random() - 0.5) * 0.9,
    );
    slot.group.scale.setScalar(scale * 0.72);
    slot.inkMat.opacity = 0.92;
    slot.accentMat.color.set(hex);
    slot.accentMat.opacity = 0.74;
  }

  private spawnInkDroplets(x: number, y: number, z: number, hex: string, count = 14, speedMult = 1.0) {
    let spawned = 0;
    for (let i = 0; i < this.dropletPool.length && spawned < count; i++) {
      const d = this.dropletPool[i];
      if (!d.active) {
        d.active = true;
        d.pos.set(x, y, z);
        const theta = Math.random() * Math.PI * 2;
        const spd = (2.0 + Math.random() * 4.5) * speedMult;
        d.vel.set(Math.cos(theta) * spd, (1.2 + Math.random() * 3.8) * speedMult, Math.sin(theta) * spd);
        d.life = 0;
        d.maxLife = 0.4 + Math.random() * 0.34;
        if (spawned % 4 < 2) d.color.setHex(0x090a0d);
        else d.color.set(hex);
        d.scale = 0.7 + Math.random() * 1.0;
        spawned++;
      }
    }
  }

  private spawnProjectile(
    start: THREE.Vector3,
    end: THREE.Vector3,
    hex: string,
    duration = 0.35,
    delay = 0,
    technique?: AnimationClipName,
  ) {
    const slot = this.projectilePool.find((p) => !p.active) ?? this.projectilePool[0];
    slot.active = true;
    slot.start.copy(start);
    slot.end.copy(end);
    slot.delay = delay;
    slot.technique = technique;
    slot.progress = 0;
    slot.duration = duration;
    slot.mat.color.set(hex);
    slot.mat.opacity = 0.92;
    slot.mesh.visible = delay === 0;
    slot.mesh.position.copy(start);
    slot.mesh.lookAt(end);
    slot.mesh.rotateX(Math.PI * 0.45);
  }

  private spawnLightningBolt(x: number, z: number) {
    const slot = this.lightningPool.find((b) => !b.active) ?? this.lightningPool[0];
    slot.active = true;
    slot.life = 0;
    slot.maxLife = 0.34;
    slot.start.set(x + (Math.random() - 0.5) * 0.7, 9.0, z);
    slot.end.set(x, 0.2, z);
    slot.mesh.visible = true;
    slot.mat.opacity = 1;

    const posAttr = slot.geo.attributes.position as THREE.BufferAttribute;
    const arr = posAttr.array as Float32Array;
    const segs = 7;
    for (let s = 0; s <= segs; s++) {
      const t = s / segs;
      const px =
        THREE.MathUtils.lerp(slot.start.x, slot.end.x, t) +
        (s === 0 || s === segs ? 0 : (Math.random() - 0.5) * 0.65);
      const py = THREE.MathUtils.lerp(slot.start.y, slot.end.y, t);
      const pz =
        THREE.MathUtils.lerp(slot.start.z, slot.end.z, t) +
        (s === 0 || s === segs ? 0 : (Math.random() - 0.5) * 0.45);
      const w = 0.08 * (1 - t * 0.35);
      const v0 = s * 6;
      arr[v0] = px - w;
      arr[v0 + 1] = py;
      arr[v0 + 2] = pz;
      arr[v0 + 3] = px + w;
      arr[v0 + 4] = py;
      arr[v0 + 5] = pz;
    }
    posAttr.needsUpdate = true;
  }

  private handleResize = () => {
    if (this.disposed) return;
    const w = Math.max(this.container.clientWidth, 1);
    const h = Math.max(this.container.clientHeight, 1);
    const aspect = w / h;
    this.camera.aspect = aspect;
    this.camera.fov = aspect < 1 ? THREE.MathUtils.clamp(45 + (1 - aspect) * 24, 45, 58) : 43;
    this.camera.updateProjectionMatrix();

    const gl = this.renderer.getContext();
    if (this.contextLost || !gl || gl.isContextLost()) return;
    this.renderer.setSize(w, h);
    if (this.composer) {
      this.composer.setSize(w, h);
      if (this.bloomPass) {
        this.bloomPass.resolution.set(Math.floor(w / 2), Math.floor(h / 2));
      }
    }
  };

  private updateActorMotion(rig: CharacterActorRig, m: ActorMotionState, dt: number, isPlayer: boolean) {
    m.hitFlash = Math.max(0, m.hitFlash - dt * 3.4);
    m.dodgeOffset = Math.max(0, m.dodgeOffset - dt * 2.8);

    const speed = this.getSpeedMultiplier();
    rig.anim.update(dt);

    if (m.phase === 'dash') {
      m.timer += dt;
      const t = Math.min(1, m.timer / m.dashDur);
      const ease = 1 - Math.pow(1 - t, 3);
      rig.root.position.lerpVectors(m.homePos, m.targetPos, ease);
      if (t >= 1) {
        m.phase = 'strike';
        m.timer = 0;
        const duration = rig.anim.actions.get(m.pendingClip)?.getClip().duration;
        rig.anim.play(m.pendingClip, 0.06, duration ? duration / m.strikeDur : speed, false);
      }
    } else if (m.phase === 'strike') {
      m.timer += dt;
      if (m.timer >= m.strikeDur) {
        m.phase = 'return';
        m.timer = 0;
        rig.anim.play(
          m.targetPos.equals(m.homePos) ? 'combat_idle' : 'forward_dash',
          0.12,
          speed,
          false,
        );
      }
    } else if (m.phase === 'return') {
      m.timer += dt;
      const t = Math.min(1, m.timer / m.returnDur);
      const ease = t * t * (3 - 2 * t);
      rig.root.position.lerpVectors(m.targetPos, m.homePos, ease);
      if (t >= 1) {
        m.phase = 'idle';
        m.timer = 0;
        rig.root.position.copy(m.homePos);
        if (m.alive && !m.staggered) {
          rig.anim.play('combat_idle', 0.18, 1.0, false);
        }
      }
    } else if (m.phase === 'idle') {
      rig.root.position.set(
        m.homePos.x + (isPlayer ? Math.sin(m.dodgeOffset * Math.PI) * -0.95 : 0),
        m.homePos.y,
        m.homePos.z,
      );
    }

    // Hit flash + charge/counter stance tinting
    rig.hitFlashMaterials.forEach((mat) => {
      if (m.hitFlash > 0.02) {
        mat.emissive.setHex(0xc94954);
        mat.emissiveIntensity = m.hitFlash * 0.7;
      } else if (m.chargeTurns > 0 && !isPlayer) {
        mat.emissive.setHex(0x9d4edd);
        mat.emissiveIntensity = 0.28 + Math.sin(this.elapsed * 6) * 0.14;
      } else if (m.counterStance && !isPlayer) {
        mat.emissive.setHex(0xcbb06a);
        mat.emissiveIntensity = 0.26 + Math.sin(this.elapsed * 4.5) * 0.1;
      } else if (m.flowingWater && isPlayer) {
        mat.emissive.setHex(0x82bec9);
        mat.emissiveIntensity = 0.25;
      } else {
        mat.emissiveIntensity = 0;
      }
    });

    if (rig.shieldOrb) {
      const mat = rig.shieldOrb.material as THREE.MeshBasicMaterial;
      mat.opacity = m.shield > 0 && m.alive ? 0.16 + Math.sin(this.elapsed * 3.5) * 0.05 : 0;
      rig.shieldOrb.rotation.y = this.elapsed * 0.8;
    }

    const ringMat = rig.targetRing.material as THREE.MeshBasicMaterial;
    if (isPlayer) {
      ringMat.opacity = this.cameraMode === 'combat_player' && m.alive ? 0.42 : 0;
    } else {
      const isSelected = rig.uid === this.selectedEnemyUid && m.alive;
      ringMat.opacity = isSelected ? 0.65 + Math.sin(this.elapsed * 4) * 0.15 : 0;
      rig.targetRing.rotation.z = this.elapsed * 0.4;
    }

    updateStatusAurasVisual(rig.statusAuras, m.alive ? m.statuses : [], this.elapsed);
  }

  private updateScene(dt: number) {
    this.skyUniforms.time.value = this.elapsed;
    this.world.update(this.elapsed, dt);
    this.skills.tick(dt);
    while (this.comboImpacts.length && this.comboImpacts[0].time <= this.elapsed) {
      const beat = this.comboImpacts.shift()!;
      this.skills.burst(beat.art, beat.target, this.getSpeedMultiplier(), beat.angle);
      this.spawnInkDroplets(beat.target.x, 1.26, beat.target.z, beat.art.accentHex, 13, 1.24);
    }

    // Smoothly blend active arena biome lighting, fog, and Boss Phase 2 enrage
    const pal = BIOME_PALETTES[this.activeBiome] ?? BIOME_PALETTES.bamboo_mist;
    const blend = Math.min(1, dt * 2.2);
    const targetBg = this.biomePhase2Override ? 0x1a090d : pal.bg;
    const targetEnrage = this.biomePhase2Override ? 1.0 : pal.enrage;
    const targetRim = this.biomePhase2Override ? 0xc94954 : pal.rimColor;
    const targetLantern = this.biomePhase2Override ? 0xe03e4b : pal.lanternColor;

    if (this.scene.background instanceof THREE.Color) {
      this.tmpColor.setHex(targetBg);
      this.scene.background.lerp(this.tmpColor, blend);
      this.fog.color.copy(this.scene.background);
    }
    this.fog.density = THREE.MathUtils.lerp(this.fog.density, pal.fogDensity, blend);
    this.skyUniforms.uEnrage.value = THREE.MathUtils.lerp(
      this.skyUniforms.uEnrage.value,
      targetEnrage,
      blend,
    );

    this.tmpColor.setHex(pal.hemiSky);
    this.hemiLight.color.lerp(this.tmpColor, blend);
    this.tmpColor.setHex(pal.hemiGround);
    this.hemiLight.groundColor.lerp(this.tmpColor, blend);
    this.hemiLight.intensity = THREE.MathUtils.lerp(this.hemiLight.intensity, pal.hemiInt, blend);

    this.tmpColor.setHex(pal.keyColor);
    this.keyLight.color.lerp(this.tmpColor, blend);
    this.keyLight.intensity = THREE.MathUtils.lerp(this.keyLight.intensity, pal.keyInt, blend);

    this.tmpColor.setHex(targetRim);
    this.rimLight.color.lerp(this.tmpColor, blend);
    this.rimLight.intensity = THREE.MathUtils.lerp(this.rimLight.intensity, pal.rimInt, blend);

    this.tmpColor.setHex(targetLantern);
    this.lanternLight.color.lerp(this.tmpColor, blend);
    this.lanternLight.intensity = THREE.MathUtils.lerp(
      this.lanternLight.intensity,
      this.biomePhase2Override ? 3.5 : pal.lanternInt,
      blend,
    );

    if (this.inkPass) {
      this.inkPass.uniforms.uTime.value = this.elapsed;
      this.inkPass.uniforms.uCombatIntensity.value =
        this.cameraMode === 'title' || this.cameraMode === 'map' ? 0.14 : 0.34;
      this.inkPass.uniforms.uEnrage.value = this.skyUniforms.uEnrage.value;
    }

    this.updateActorMotion(this.playerRig, this.playerMotion, dt, true);
    this.updateTrail(this.playerTrail, this.playerRig, dt);

    this.enemyRigs.forEach((rig, uid) => {
      const m = this.enemyMotions.get(uid);
      if (m) this.updateActorMotion(rig, m, dt, false);
      const trail = this.enemyTrails.get(uid);
      if (trail) this.updateTrail(trail, rig, dt);
    });

    // Update Droplets
    let dropletsDirty = false;
    for (let i = 0; i < this.dropletPool.length; i++) {
      const d = this.dropletPool[i];
      if (!d.active) continue;
      dropletsDirty = true;
      d.life += dt;
      if (d.life >= d.maxLife) {
        d.active = false;
        this.dropletDummy.position.set(0, -40, 0);
        this.dropletDummy.scale.setScalar(0.001);
        this.dropletDummy.updateMatrix();
        this.dropletMesh.setMatrixAt(i, this.dropletDummy.matrix);
        continue;
      }
      d.vel.y -= 11 * dt;
      d.pos.addScaledVector(d.vel, dt);
      const t = d.life / d.maxLife;
      this.dropletDummy.position.copy(d.pos);
      this.dropletDummy.scale.setScalar(d.scale * (1 - t * 0.85));
      this.dropletDummy.updateMatrix();
      this.dropletMesh.setMatrixAt(i, this.dropletDummy.matrix);
      this.dropletMesh.setColorAt(i, d.color);
    }
    if (dropletsDirty) {
      this.dropletMesh.instanceMatrix.needsUpdate = true;
      if (this.dropletMesh.instanceColor) this.dropletMesh.instanceColor.needsUpdate = true;
    }

    // Update Ink Slashes
    for (const s of this.slashPool) {
      if (!s.active) continue;
      s.life += dt;
      if (s.life >= s.maxLife) {
        s.active = false;
        s.group.visible = false;
        continue;
      }
      const p = s.life / s.maxLife;
      s.group.rotation.y += s.spinSpeed * dt;
      s.group.scale.setScalar(s.baseScale * (0.75 + p * 0.48));
      s.inkMat.opacity = (1 - p) * 0.92;
      s.accentMat.opacity = (1 - p) * 0.72;
    }

    // Update Qi Projectiles
    for (const p of this.projectilePool) {
      if (!p.active) continue;
      if (p.delay && p.delay > 0) {
        p.delay -= dt;
        if (p.delay > 0) continue;
        p.mesh.visible = true;
      }
      p.progress += dt / p.duration;
      if (p.progress >= 1) {
        p.active = false;
        p.mesh.visible = false;
        continue;
      }
      p.mesh.position.lerpVectors(p.start, p.end, p.progress);
      if (p.technique === 'jade_frost_needle') p.mesh.scale.set(0.045, 1.35, 0.045);
      else if (p.technique === 'heavenly_gale_thrust') p.mesh.scale.set(0.45, 0.45, 0.7);
      else p.mesh.scale.setScalar(0.9 + p.progress * 0.45);
      p.mat.opacity = 1 - p.progress * 0.4;
    }

    // Update Lightning
    for (const b of this.lightningPool) {
      if (!b.active) continue;
      b.life += dt;
      if (b.life >= b.maxLife) {
        b.active = false;
        b.mesh.visible = false;
        continue;
      }
      b.mat.opacity = 1 - b.life / b.maxLife;
    }

    // Dynamic Camera Choreography
    const focusMotion =
      (this.focusEnemyUid ? this.enemyMotions.get(this.focusEnemyUid) : null) ??
      (this.selectedEnemyUid ? this.enemyMotions.get(this.selectedEnemyUid) : null);
    const fx = focusMotion?.homePos.x ?? 0;
    const fz = focusMotion?.homePos.z ?? -3.45;

    if (this.cameraMode === 'title') {
      const ang = Math.sin(this.elapsed * 0.22) * 0.42;
      _camGoal.set(Math.sin(ang) * 4.4, 2.35, 7.6 + Math.cos(ang) * 0.6);
      _lookGoal.set(0, 1.35, 2.4);
    } else if (this.cameraMode === 'map') {
      _camGoal.set(Math.sin(this.elapsed * 0.14) * 2.2, 5.4, 11.2);
      _lookGoal.set(0, 2.4, -7.0);
    } else if (this.cameraMode === 'combat_attack') {
      _camGoal.set(fx * 0.4 + 3.4, 2.15, 2.6);
      _lookGoal.set(fx * 0.7, 1.35, fz + 0.6);
    } else if (this.cameraMode === 'combat_enemy') {
      _camGoal.set(-4.65, 2.12, 6.75);
      _lookGoal.set(fx * 0.55, 1.04, .55);
    } else if (this.cameraMode === 'combat_counter') {
      _camGoal.set(-3.1, 1.85, 2.1);
      _lookGoal.set(fx * 0.65, 1.35, fz * 0.35);
    } else if (this.cameraMode === 'combat_boss_phase2') {
      _camGoal.set(2.3, 1.7, 0.9);
      _lookGoal.set(fx, 1.85, fz);
    } else if (this.enemyRigs.size === 1 && this.camera.aspect >= 1.3) {
      // Frame the fighters on opposite sides of the command wheel.
      const spread = Math.atan(.263 * Math.min(this.camera.aspect, 2.2));
      const heading = spread + Math.asin(3.9 * Math.sin(2 * spread) / 7.1);
      _camGoal.set(3.9*Math.sin(heading+spread), 1.58, 3.65+3.9*Math.cos(heading+spread));
      _lookGoal.set(_camGoal.x-7*Math.sin(heading), .82, _camGoal.z-7*Math.cos(heading));
    } else {
      // Over-the-shoulder Clair Obscur combat framing (hero left-of-center, room for angled radial fan)
      _camGoal.set(2.67, 1.68, 6.46);
      _lookGoal.set(fx * 0.45 - .56, 1.16, -1.65);
    }

    const shot = this.performanceShot;
    if (shot && this.elapsed < shot.until && this.camera.aspect >= 1) {
      const { clip, target, ranged } = shot;
      const high = clip === 'solstice_thunder_arc' || clip === 'crimson_lotus';
      const low = clip === 'azure_dragon_slash' || clip === 'iron_mountain_shoulder';
      const reverse =
        clip === 'shadow_blade' ||
        clip === 'blood_moon_flurry' ||
        clip === 'jade_frost_needle' ||
        clip === 'thunder_palm';
      const side = reverse ? -1 : 1;
      if (ranged) {
        _camGoal.set(side * 2.05, 1.65, 5.15);
        _lookGoal.set(target.x * 0.22, 1.29, 2.25);
      } else {
        _camGoal.set(
          target.x + side * (high ? 3.65 : 3.12),
          high ? 3.42 : low ? 0.86 : 1.67,
          target.z + 2.32,
        );
        _lookGoal.set(target.x, high ? 1.22 : 1.05, target.z + 0.7);
      }
    }
    if (this.camera.aspect < 1 && this.cameraMode.startsWith('combat')) {
      _camGoal.x *= 0.44;
      _camGoal.z += 0.65;
      _lookGoal.x *= 0.52;
      _lookGoal.y -= 0.35;
    }
    if (this.inspection) {
      if (this.inspection === 3) {
        _camGoal.set(8.2, 1.5, .65);
        _lookGoal.set(0, 1, .1);
      } else {
        const player = this.inspection === 1;
        const angle = this.elapsed * .39;
        const center = player ? this.playerRig.root.position : focusMotion?.homePos;
        const z = center?.z ?? -3.45;
        const x = center?.x ?? 0;
        const radius = player ? 3.13 : 3.86;
        _camGoal.set(x + radius*Math.sin(angle), 1.18, z + radius*Math.cos(angle));
        _lookGoal.set(x, player ? .96 : 1.12, z);
      }
    }
    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, _camGoal.x, 4.8, dt);
    this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, _camGoal.y, 4.8, dt);
    this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, _camGoal.z, 4.8, dt);
    _lookCurrent.x = THREE.MathUtils.damp(_lookCurrent.x, _lookGoal.x, 5.4, dt);
    _lookCurrent.y = THREE.MathUtils.damp(_lookCurrent.y, _lookGoal.y, 5.4, dt);
    _lookCurrent.z = THREE.MathUtils.damp(_lookCurrent.z, _lookGoal.z, 5.4, dt);

    if (this.shakeIntensity > 0.004) {
      this.camera.position.x += (Math.random() - 0.5) * this.shakeIntensity;
      this.camera.position.y += (Math.random() - 0.5) * this.shakeIntensity * 0.7;
      this.shakeIntensity = Math.max(0, this.shakeIntensity - dt * 1.9);
    }

    this.camera.lookAt(_lookCurrent);
  }

  private startLoop() {
    const tick = () => {
      if (this.disposed) return;
      this.clock.update();
      const rawDt = this.clock.getDelta();
      const dt = Math.min(rawDt, this.isSoftwareGl ? 0.1 : 0.05);

      if (this.hitstopTimer > 0) {
        this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
      } else {
        let timeScale = 1.0;
        if (this.slowMoTimer > 0) {
          this.slowMoTimer = Math.max(0, this.slowMoTimer - dt);
          timeScale = 0.28;
        }
        const scaledDt = dt * timeScale;
        this.elapsed += scaledDt;
        this.updateScene(scaledDt);
      }

      const gl = this.renderer.getContext();
      if (!this.contextLost && gl && !gl.isContextLost()) {
        try {
          if (this.composer && !this.isSoftwareGl) {
            this.composer.render();
          } else {
            this.renderer.render(this.scene, this.camera);
          }
        } catch (error) {
          if (gl.isContextLost()) {
            this.contextLost = true;
          } else if (this.composer) {
            console.warn('Postprocessing failed, switching to direct rendering', error);
            this.renderer.setRenderTarget(null);
            this.applyGraphicsQuality('low');
          } else {
            console.error(error);
            this.container.dispatchEvent(new Event('arenaerror'));
            return;
          }
        }
      }

      // Perf metrics emission (~400ms)
      this.fpsFrames += 1;
      this.fpsAccum += rawDt;
      if (this.fpsAccum >= 0.42) {
        if (this.onPerfMetricsCb) {
          const enemyClips = Array.from(this.enemyRigs.values())
            .slice(0, 2)
            .map((r) => r.anim.currentClip)
            .join(', ');
          this.onPerfMetricsCb({
            fps: Math.round(this.fpsFrames / this.fpsAccum),
            triangles: this.renderer.info.render.triangles,
            drawCalls: this.renderer.info.render.calls,
            activeClips: `Hero: ${this.playerRig.anim.currentClip}${enemyClips ? ` | Foe: ${enemyClips}` : ''}`,
          });
        }
        this.fpsFrames = 0;
        this.fpsAccum = 0;
      }

      this.frameId = requestAnimationFrame(tick);
    };

    this.frameId = requestAnimationFrame(tick);
  }

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.removeEventListener('resize', this.handleResize);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.handleContextRestored);
    this.renderer.domElement.removeEventListener('pointerdown', this.handlePointerDown);

    this.world.dispose();
    this.playerRig.dispose();
    this.scene.remove(this.playerTrail.mesh);
    this.playerTrail.geo.dispose();
    this.playerTrail.mat.dispose();

    this.enemyRigs.forEach((rig) => rig.dispose());
    this.enemyTrails.forEach((t) => {
      t.geo.dispose();
      t.mat.dispose();
    });

    this.dropletMesh.geometry.dispose();
    (this.dropletMesh.material as THREE.Material).dispose();
    const sharedVfxGeos = new Set<THREE.BufferGeometry>();
    this.slashPool.forEach((s) => {
      s.group.traverse((child) => {
        const mesh = child as THREE.Mesh;
        if (mesh.geometry) sharedVfxGeos.add(mesh.geometry);
      });
      s.inkMat.dispose();
      s.accentMat.dispose();
    });
    this.projectilePool.forEach((p) => {
      sharedVfxGeos.add(p.mesh.geometry);
      p.mat.dispose();
    });
    sharedVfxGeos.forEach((g) => g.dispose());
    this.lightningPool.forEach((b) => {
      b.geo.dispose();
      b.mat.dispose();
    });

    this.skills.dispose();
    this.actors.dispose();
    this.textures.dispose();
    this.skyMesh.geometry.dispose();
    (this.skyMesh.material as THREE.Material).dispose();
    if (this.envRenderTarget) this.envRenderTarget.dispose();
    if (this.composer) this.composer.dispose();
    this.clock.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
