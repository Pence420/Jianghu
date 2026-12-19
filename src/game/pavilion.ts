import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Batch fixed architectural details by pigment, including the distant temple lights.
export function dressPavilion(world: THREE.Group) {
  const layers = new Map<number, THREE.BufferGeometry[]>();
  function add(g: THREE.BufferGeometry, tint: number, x: number, y: number, z: number) {
    if (!layers.has(tint)) layers.set(tint, []);
    layers.get(tint)!.push(g.translate(x, y, z));
  }
  const gold = 0xc59854,
    ink = 0x132033,
    red = 0x982735,
    light = 0xffb660;
  const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);
  for (const s of [-1, 1]) {
    const x = s * 4.2;
    // Gallery around the outer terrace, with a central opening at the gate.
    for (let i = 1; i <= 19; i++) {
      const angle = (s * i * Math.PI) / 19;
      const px = Math.sin(angle) * 11.96,
        pz = -Math.cos(angle) * 11.96;
      if (i === 19 && s < 0) continue;
      add(box(0.21, 0.85, 0.21), ink, px, 0.425, pz);
      add(box(0.28, 0.064, 0.28), red, px, 0.84, pz);
      add(new THREE.CylinderGeometry(0.04, 0.135, 0.16, 8), gold, px, 0.95, pz);
      if (i === 1) continue;
      const mid = angle - (s * Math.PI) / 38;
      for (const y of [0.23, 0.64, 0.74]) {
        add(
          box(2, 0.073, 0.095).rotateY(-mid),
          y === 0.74 ? gold : red,
          11.92 * Math.sin(mid),
          y,
          -11.92 * Math.cos(mid),
        );
      }
    }
    for (const y of [0.6, 0.77, 4.82, 5.05, 5.77, 6.1]) {
      add(new THREE.CylinderGeometry(0.36, 0.37, 0.085, 24), gold, x, y, -9.6);
    }
    for (const y of [4.12, 4.68])
      add(new THREE.CylinderGeometry(0.19, 0.19, 0.075, 16), ink, 2.9 * s, y, -9.6);
    add(new THREE.CylinderGeometry(0.03, 0.061, 0.47, 8), red, 2.9 * s, 3.87, -9.6);
    add(box(1.6, 0.12, 0.25).rotateZ(s * 0.65), red, x - s * 0.64, 4.85, -9.72);
    add(box(1.9, 0.12, 0.32), gold, x, 5.76, -9.6);
    // Brocade standards, double key borders and a pierced diamond crest.
    const bx = x + s * 0.97;
    add(box(1.52, 0.065, 0.12), gold, bx, 5.34, -9.55);
    add(box(1.08, 3.84, 0.05), red, bx, 3.34, -9.55);
    for (const j of [-1, 1]) {
      for (const dx of [0.41, 0.46]) add(box(0.016, 3.8, 0.018), gold, bx + j * dx, 3.34, -9.51);
      for (const y of [1.56, 1.64, 4.98]) add(box(0.97, 0.023, 0.018), gold, bx, y, -9.51);
      for (let i = 0; i < 3; i++)
        add(box(0.028, 0.52, 0.019).rotateZ(j * 0.76), gold, bx + 0.175 * j, 3.34 + 0.41 * i, -9.5);
    }
    for (const r of [0.51, 0.37, 0.22])
      add(box(r, r, 0.022).rotateZ(Math.PI / 4), r === 0.37 ? red : gold, bx, 3, -9.48 + r * -0.08);
    // Curved tiled eaves and rows of lit paper windows.
    for (const [px, pz, size] of [
      [10, -36, 0.68],
      [23, -52, 1.04],
      [25, 23, 1.1],
    ]) {
      add(new THREE.CylinderGeometry(3.1 * size, 11 * size, 16, 9), 0x374f5a, px * s, -8, pz);
      for (let i = 0; i < 5; i++) {
        const w = (3.45 - i * 0.39) * size,
          y = (i * 2.26 - 1) * size;
        add(box(w * 1.5, 2.5 * size, w * 1.5), ink, px * s, y, pz);
        for (let k = -3; k <= 3; k++) {
          add(
            box(w * 0.093, 0.44 * size, 0.04),
            light,
            px * s + k * w * 0.18,
            y + 0.49 * size,
            pz + Math.sign(-pz) * (w * 0.75 + 0.04),
          );
        }
        const eaves = [
          [0.98, 0.23],
          [1.27, 0.6],
          [1.09, 0.62],
          [0.76, 0.96],
          [0.4, 1.62],
          [0.2, 2.28],
        ];
        const roof = new THREE.LatheGeometry(
          eaves.map(([r, h]) => new THREE.Vector2(r * w, h * size)),
          8,
        );
        add(roof.rotateY(Math.PI / 8), ink, px * s, y + 0.54 * size, pz);
      }
      add(new THREE.ConeGeometry(0.24 * size, 2.5 * size, 8), gold, px * s, 11.8 * size, pz);
    }
  }
  for (const [color, geos] of layers) {
    const geo = mergeGeometries(geos);
    const mat = new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide });
    // Mist softens buildings at a distance without washing out the foreground gate.
    mat.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <fog_fragment>',
        `
        #ifdef USE_FOG
        gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(.57,.7,.74), smoothstep(17.,68.,vFogDepth)*.86);
        #endif
      `,
      );
    };
    world.add(new THREE.Mesh(geo, mat));
    geos.forEach((g) => g.dispose());
  }
}
