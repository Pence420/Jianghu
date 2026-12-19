import * as THREE from 'three';

export interface ProceduralTextureSet {
  marbleAlbedo: THREE.CanvasTexture;
  marbleRoughness: THREE.CanvasTexture;
  marbleBump: THREE.CanvasTexture;
  stoneAlbedo: THREE.CanvasTexture;
  robeInkTexture: THREE.CanvasTexture;
  robeBumpTexture: THREE.CanvasTexture;
  bambooRobeTexture: THREE.CanvasTexture;
  embossedBracerTexture: THREE.CanvasTexture;
  armorScaleTexture: THREE.CanvasTexture;
  armorBumpTexture: THREE.CanvasTexture;
  fanSilkTexture: THREE.CanvasTexture;
  douliWeaveTexture: THREE.CanvasTexture;
  inkSlashAlpha: THREE.CanvasTexture;
  inkSplashBurst: THREE.CanvasTexture;
  sumiSmokeFire: THREE.CanvasTexture;
  heroFaceLucian: THREE.CanvasTexture;
  heroFaceIsolde: THREE.CanvasTexture;
  heroFaceVesper: THREE.CanvasTexture;
  bossFaceElder: THREE.CanvasTexture;
  bossFaceEmpress: THREE.CanvasTexture;
  bossFaceDemon: THREE.CanvasTexture;
  monolithSigil: THREE.CanvasTexture;
  goldCircleSigil: THREE.CanvasTexture;
  softShadow: THREE.CanvasTexture;
  dispose: () => void;
}

function createPaintedFaceTexture(opts: {
  skinHex: string;
  shadowHex: string;
  eyeColor: string;
  eyeDarkColor?: string;
  browSlope: number;
  lipHex: string;
  feminine?: boolean;
  foreheadMarkHex?: string;
  scar?: boolean;
  maxAnisotropy: number;
}): THREE.CanvasTexture {
  const S = 512;
  const c = document.createElement('canvas');
  c.width = S;
  c.height = S;
  const ctx = c.getContext('2d')!;

  // Smooth warm/porcelain base skin
  ctx.fillStyle = opts.skinHex;
  ctx.fillRect(0, 0, S, S);

  // Subtle sculpted cheekbone & jaw cel-contour
  const faceGrad = ctx.createRadialGradient(256, 240, 56, 256, 260, 236);
  faceGrad.addColorStop(0, 'rgba(255,252,248,0.14)');
  faceGrad.addColorStop(0.58, 'rgba(0,0,0,0)');
  faceGrad.addColorStop(1, opts.shadowHex);
  ctx.fillStyle = faceGrad;
  ctx.fillRect(0, 0, S, S);

  // Soft anime cheek blush / hollow contour
  ctx.fillStyle = opts.feminine ? 'rgba(205, 102, 108, 0.22)' : 'rgba(130, 84, 72, 0.14)';
  ctx.beginPath();
  ctx.ellipse(174, 296, 36, 16, 0.15, 0, Math.PI * 2);
  ctx.ellipse(338, 296, 36, 16, -0.15, 0, Math.PI * 2);
  ctx.fill();

  // Subtle anime blush hatch strokes for Sumi-e polish
  if (opts.feminine) {
    ctx.strokeStyle = 'rgba(204, 96, 108, 0.28)';
    ctx.lineWidth = 2.2;
    [-1, 1].forEach((side) => {
      const cx = side < 0 ? 174 : 338;
      for (let h = -1; h <= 1; h++) {
        ctx.beginPath();
        ctx.moveTo(cx + h * 11 - 4, 302);
        ctx.lineTo(cx + h * 11 + 5, 290);
        ctx.stroke();
      }
    });
  }

  // Sumi-e Forehead Sect / Lotus Mark
  if (opts.foreheadMarkHex) {
    ctx.fillStyle = opts.foreheadMarkHex;
    ctx.beginPath();
    ctx.moveTo(256, 152);
    ctx.quadraticCurveTo(268, 174, 256, 196);
    ctx.quadraticCurveTo(244, 174, 256, 152);
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(242, 176);
    ctx.quadraticCurveTo(250, 186, 256, 196);
    ctx.quadraticCurveTo(246, 192, 238, 184);
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(270, 176);
    ctx.quadraticCurveTo(262, 186, 256, 196);
    ctx.quadraticCurveTo(266, 192, 274, 184);
    ctx.fill();
  }

  // Crisp Calligraphy Ink Eyebrows
  ctx.strokeStyle = '#14151a';
  ctx.lineWidth = opts.feminine ? 5.5 : 8.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(154, 214 - opts.browSlope * 11);
  ctx.quadraticCurveTo(188, 198, 224, 214 + opts.browSlope * 11);
  ctx.moveTo(358, 214 - opts.browSlope * 11);
  ctx.quadraticCurveTo(324, 198, 288, 214 + opts.browSlope * 11);
  ctx.stroke();

  // Detailed Anime / Sumi-e Eyes
  [188, 324].forEach((ex, idx) => {
    const dir = idx === 0 ? -1 : 1;
    const eyeW = opts.feminine ? 34 : 32;
    const eyeH = opts.feminine ? 22 : 17;

    // Eye socket top shadow
    ctx.fillStyle = opts.shadowHex;
    ctx.beginPath();
    ctx.ellipse(ex, 246, eyeW + 4, eyeH + 5, dir * -0.06, Math.PI, Math.PI * 2);
    ctx.fill();

    // Clean bright sclera
    ctx.fillStyle = '#f5f1ea';
    ctx.beginPath();
    ctx.moveTo(ex - eyeW, 254);
    ctx.quadraticCurveTo(ex, 232 - eyeH * 0.4, ex + eyeW, 254);
    ctx.quadraticCurveTo(ex, 268 + eyeH * 0.35, ex - eyeW, 254);
    ctx.closePath();
    ctx.fill();

    // Upper sclera shadow strip
    ctx.save();
    ctx.clip();
    ctx.fillStyle = 'rgba(42, 48, 64, 0.16)';
    ctx.fillRect(ex - eyeW, 224, eyeW * 2, 24);

    // Rich vertical gradient iris
    const irisR = opts.feminine ? 17.5 : 15.5;
    const irisGrad = ctx.createLinearGradient(ex, 236, ex, 270);
    irisGrad.addColorStop(0, opts.eyeDarkColor ?? '#0d1016');
    irisGrad.addColorStop(0.55, opts.eyeColor);
    irisGrad.addColorStop(1, '#d8eee8');
    ctx.fillStyle = irisGrad;
    ctx.beginPath();
    ctx.arc(ex, 254, irisR, 0, Math.PI * 2);
    ctx.fill();

    // Crisp pupil
    ctx.fillStyle = '#090b10';
    ctx.beginPath();
    ctx.arc(ex, 253, irisR * 0.46, 0, Math.PI * 2);
    ctx.fill();

    // Dual anime specular catchlights
    ctx.fillStyle = '#fffdf8';
    ctx.beginPath();
    ctx.ellipse(ex - 6, 245, 5.2, 4.0, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(ex + 6, 261, 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Sharp calligraphic upper eyeliner + winged outer tail
    ctx.strokeStyle = '#0b0c10';
    ctx.lineWidth = opts.feminine ? 6.5 : 6.0;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(ex - eyeW - (dir < 0 ? 7 : 1), 255);
    ctx.quadraticCurveTo(ex, 228 - eyeH * 0.42, ex + eyeW + (dir > 0 ? 7 : 1), 253);
    ctx.stroke();

    // Subtle lower eyelid accent
    ctx.strokeStyle = 'rgba(30, 24, 24, 0.42)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(ex - eyeW * 0.55, 267);
    ctx.quadraticCurveTo(ex, 272, ex + eyeW * 0.55, 267);
    ctx.stroke();
  });

  // Crisp Cel-Shaded Nose Accent (subtle vertical bridge shadow + tiny nostril dot)
  ctx.fillStyle = opts.shadowHex;
  ctx.beginPath();
  ctx.moveTo(256, 274);
  ctx.lineTo(247, 324);
  ctx.lineTo(258, 328);
  ctx.closePath();
  ctx.fill();

  // Sculpted Anime Lips & Mouth Line
  ctx.fillStyle = opts.lipHex;
  ctx.beginPath();
  ctx.moveTo(234, 368);
  ctx.quadraticCurveTo(256, 360, 278, 368);
  ctx.quadraticCurveTo(256, 382, 234, 368);
  ctx.fill();

  ctx.strokeStyle = 'rgba(28, 16, 16, 0.72)';
  ctx.lineWidth = 3.0;
  ctx.beginPath();
  ctx.moveTo(230, 368);
  ctx.quadraticCurveTo(256, 372, 282, 368);
  ctx.stroke();

  // Subtle lower-lip highlight shadow
  ctx.strokeStyle = opts.shadowHex;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(246, 383);
  ctx.quadraticCurveTo(256, 387, 266, 383);
  ctx.stroke();

  // Diagonal Battle Scar (Mo Chen)
  if (opts.scar) {
    ctx.strokeStyle = 'rgba(148, 44, 52, 0.85)';
    ctx.lineWidth = 4.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(304, 202);
    ctx.lineTo(342, 304);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 224, 212, 0.45)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(307, 202);
    ctx.lineTo(345, 304);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = opts.maxAnisotropy;
  return tex;
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextureSet {
  // 1. Dark Carved Obsidian-Slate Wuxia Courtyard with Antique-Bronze Bagua & Rain-Slick Seam Detail
  const marbleCanvas = document.createElement('canvas');
  marbleCanvas.width = 2048;
  marbleCanvas.height = 2048;
  const mctx = marbleCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = 2048;
  roughCanvas.height = 2048;
  const rctx = roughCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = 2048;
  bumpCanvas.height = 2048;
  const bctx = bumpCanvas.getContext('2d')!;

  for (const ctx of [mctx, rctx, bctx]) ctx.scale(2, 2);
  // Deep charcoal-slate stone base (no more milky white wash)
  const baseGrad = mctx.createRadialGradient(512, 512, 60, 512, 512, 512);
  baseGrad.addColorStop(0, '#232830');
  baseGrad.addColorStop(0.55, '#1b1f26');
  baseGrad.addColorStop(1, '#111419');
  mctx.fillStyle = baseGrad;
  mctx.fillRect(0, 0, 1024, 1024);

  rctx.fillStyle = '#cfcfcf'; // rough matte stone baseline (~0.81)
  rctx.fillRect(0, 0, 1024, 1024);

  bctx.fillStyle = '#888888';
  bctx.fillRect(0, 0, 1024, 1024);

  // Subtle carved radial masonry slab blocks (ring sectors with slight per-slab tonal & height variation)
  const slabRings = [148, 224, 304, 386, 466, 512];
  for (let ringIdx = 0; ringIdx < slabRings.length - 1; ringIdx++) {
    const rIn = slabRings[ringIdx];
    const rOut = slabRings[ringIdx + 1];
    const segCount = 12 + ringIdx * 8;
    const phase = (ringIdx % 2) * (Math.PI / segCount);

    for (let s = 0; s < segCount; s++) {
      const a0 = (s / segCount) * Math.PI * 2 + phase;
      const a1 = ((s + 1) / segCount) * Math.PI * 2 + phase;
      const v = ((s * 37 + ringIdx * 53) % 19) - 9;

      mctx.beginPath();
      mctx.arc(512, 512, rOut - 2, a0 + 0.004, a1 - 0.004);
      mctx.arc(512, 512, rIn + 2, a1 - 0.004, a0 + 0.004, true);
      mctx.closePath();
      mctx.fillStyle = `rgb(${27 + v}, ${31 + v}, ${38 + v})`;
      mctx.fill();

      const rShade = Math.max(150, Math.min(235, 196 + v * 3));
      rctx.beginPath();
      rctx.arc(512, 512, rOut - 2, a0 + 0.004, a1 - 0.004);
      rctx.arc(512, 512, rIn + 2, a1 - 0.004, a0 + 0.004, true);
      rctx.closePath();
      rctx.fillStyle = `rgb(${rShade},${rShade},${rShade})`;
      rctx.fill();

      const bShade = Math.max(118, Math.min(168, 142 + v * 2));
      bctx.beginPath();
      bctx.arc(512, 512, rOut - 2, a0 + 0.004, a1 - 0.004);
      bctx.arc(512, 512, rIn + 2, a1 - 0.004, a0 + 0.004, true);
      bctx.closePath();
      bctx.fillStyle = `rgb(${bShade},${bShade},${bShade})`;
      bctx.fill();
    }
  }

  // Organic weathered stone patina, mossy crevices & damp reflective puddles
  for (let i = 0; i < 480; i++) {
    const x = Math.random() * 1024;
    const y = Math.random() * 1024;
    const r = 14 + Math.random() * 68;
    const g = mctx.createRadialGradient(x, y, 2, x, y, r);
    const tone =
      i % 4 === 0
        ? 'rgba(54, 62, 74, 0.16)'
        : i % 4 === 1
        ? 'rgba(28, 42, 40, 0.14)'
        : 'rgba(8, 10, 14, 0.24)';
    g.addColorStop(0, tone);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    mctx.fillStyle = g;
    mctx.fillRect(x - r, y - r, r * 2, r * 2);

    // Damp mirror-like patches on roughness map so moonlight catches subtly on the stone
    if (i % 7 === 0) {
      const rg = rctx.createRadialGradient(x, y, 2, x, y, r * 0.85);
      rg.addColorStop(0, 'rgba(48, 48, 48, 0.55)');
      rg.addColorStop(1, 'rgba(48, 48, 48, 0)');
      rctx.fillStyle = rg;
      rctx.fillRect(x - r, y - r, r * 2, r * 2);
    }

    // Fine mineral bump grain
    bctx.fillStyle = i % 2 === 0 ? 'rgba(200,200,200,0.08)' : 'rgba(45,45,45,0.09)';
    bctx.beginPath();
    bctx.arc(x, y, r * 0.35, 0, Math.PI * 2);
    bctx.fill();
  }

  // Deep recessed mortar joints between stone rings & radial seams
  mctx.strokeStyle = 'rgba(7, 8, 11, 0.9)';
  mctx.lineWidth = 4.2;
  bctx.strokeStyle = 'rgba(24, 24, 24, 0.92)';
  bctx.lineWidth = 4.8;
  rctx.strokeStyle = 'rgba(240, 240, 240, 0.8)';
  rctx.lineWidth = 4.5;

  slabRings.forEach((radius) => {
    [mctx, bctx, rctx].forEach((ctx) => {
      ctx.beginPath();
      ctx.arc(512, 512, radius, 0, Math.PI * 2);
      ctx.stroke();
    });
  });

  // Radial masonry seam lines
  for (let ringIdx = 0; ringIdx < slabRings.length - 1; ringIdx++) {
    const rIn = slabRings[ringIdx];
    const rOut = slabRings[ringIdx + 1];
    const segCount = 12 + ringIdx * 8;
    const phase = (ringIdx % 2) * (Math.PI / segCount);
    for (let s = 0; s < segCount; s++) {
      const a = (s / segCount) * Math.PI * 2 + phase;
      const x1 = 512 + Math.cos(a) * rIn;
      const y1 = 512 + Math.sin(a) * rIn;
      const x2 = 512 + Math.cos(a) * rOut;
      const y2 = 512 + Math.sin(a) * rOut;
      [mctx, bctx].forEach((ctx) => {
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      });
    }
  }

  // Carved Antique-Bronze Bagua Octagon & Meridian Rings (polished metallic inlay!)
  mctx.strokeStyle = 'rgba(186, 150, 86, 0.56)';
  mctx.lineWidth = 3.4;
  rctx.strokeStyle = 'rgba(65, 65, 65, 0.85)'; // smooth metallic bronze reflection
  rctx.lineWidth = 3.6;
  bctx.strokeStyle = 'rgba(215, 215, 215, 0.72)'; // raised inlay rim
  bctx.lineWidth = 3.4;
  [148, 294, 424].forEach((radius) => {
    [mctx, rctx, bctx].forEach((ctx) => {
      ctx.beginPath();
      ctx.arc(512, 512, radius, 0, Math.PI * 2);
      ctx.stroke();
    });
  });

  // Octagonal Bagua frame
  mctx.strokeStyle = 'rgba(168, 134, 74, 0.45)';
  mctx.lineWidth = 2.6;
  [mctx, rctx, bctx].forEach((ctx) => {
    ctx.beginPath();
    for (let k = 0; k <= 8; k++) {
      const ang = (k / 8) * Math.PI * 2 + Math.PI / 8;
      const px = 512 + Math.cos(ang) * 372;
      const py = 512 + Math.sin(ang) * 372;
      if (k === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  });

  // Central Yin-Yang Taiji Stone Medallion (dark basalt vs pale slate stone + gold S-curve)
  mctx.save();
  mctx.beginPath();
  mctx.arc(512, 512, 132, 0, Math.PI * 2);
  mctx.clip();
  mctx.fillStyle = '#12151b';
  mctx.fillRect(380, 380, 264, 264);
  mctx.fillStyle = '#2d333d';
  mctx.beginPath();
  mctx.arc(512, 512, 132, -Math.PI / 2, Math.PI / 2);
  mctx.arc(512, 578, 66, Math.PI / 2, -Math.PI / 2, true);
  mctx.arc(512, 446, 66, Math.PI / 2, -Math.PI / 2, false);
  mctx.closePath();
  mctx.fill();
  mctx.restore();

  mctx.strokeStyle = 'rgba(203, 176, 106, 0.68)';
  mctx.lineWidth = 3.2;
  mctx.beginPath();
  mctx.arc(512, 512, 132, 0, Math.PI * 2);
  mctx.stroke();
  mctx.beginPath();
  mctx.arc(512, 446, 66, -Math.PI / 2, Math.PI / 2);
  mctx.arc(512, 578, 66, -Math.PI / 2, Math.PI / 2, true);
  mctx.stroke();

  // Bagua Trigrams carved & gilded into outer stone ring
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2;
    [mctx, rctx, bctx].forEach((ctx, ctxIdx) => {
      ctx.save();
      ctx.translate(512 + Math.cos(ang) * 336, 512 + Math.sin(ang) * 336);
      ctx.rotate(ang + Math.PI / 2);
      ctx.strokeStyle =
        ctxIdx === 0
          ? 'rgba(196, 162, 94, 0.64)'
          : ctxIdx === 1
          ? 'rgba(55, 55, 55, 0.85)'
          : 'rgba(220, 220, 220, 0.78)';
      ctx.lineWidth = 4;
      for (let bar = -1; bar <= 1; bar++) {
        const yOff = bar * 10;
        const broken = ((i >> (bar + 1)) & 1) === 1;
        ctx.beginPath();
        if (broken) {
          ctx.moveTo(-22, yOff);
          ctx.lineTo(-5, yOff);
          ctx.moveTo(5, yOff);
          ctx.lineTo(22, yOff);
        } else {
          ctx.moveTo(-22, yOff);
          ctx.lineTo(22, yOff);
        }
        ctx.stroke();
      }
      ctx.restore();
    });
  }

  // Hairline battle cracks etched into stone
  for (let c = 0; c < 24; c++) {
    let cx = 120 + Math.random() * 784;
    let cy = 120 + Math.random() * 784;
    mctx.strokeStyle = 'rgba(6, 7, 10, 0.65)';
    mctx.lineWidth = 1.6;
    bctx.strokeStyle = 'rgba(18, 18, 18, 0.85)';
    bctx.lineWidth = 2.0;
    [mctx, bctx].forEach((ctx) => {
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      let tx = cx;
      let ty = cy;
      for (let s = 0; s < 6; s++) {
        tx += (Math.random() - 0.5) * 76;
        ty += (Math.random() - 0.5) * 76;
        ctx.lineTo(tx, ty);
      }
      ctx.stroke();
    });
  }

  const marbleAlbedo = new THREE.CanvasTexture(marbleCanvas);
  marbleAlbedo.colorSpace = THREE.SRGBColorSpace;
  marbleAlbedo.anisotropy = maxAnisotropy;

  // 2. Courtyard Roughness & Bump Maps (linear NoColorSpace)
  const marbleRoughness = new THREE.CanvasTexture(roughCanvas);
  marbleRoughness.anisotropy = maxAnisotropy;

  const marbleBump = new THREE.CanvasTexture(bumpCanvas);
  marbleBump.anisotropy = maxAnisotropy;

  // 3. Dark Weathered Basalt & Sumi-e Karst Stone Texture
  const stoneCanvas = document.createElement('canvas');
  stoneCanvas.width = 512;
  stoneCanvas.height = 512;
  const sctx = stoneCanvas.getContext('2d')!;
  sctx.fillStyle = '#252930';
  sctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 420; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    sctx.fillStyle =
      i % 3 === 0
        ? 'rgba(84, 90, 100, 0.24)'
        : i % 3 === 1
        ? 'rgba(40, 52, 54, 0.22)'
        : 'rgba(10, 12, 16, 0.45)';
    sctx.fillRect(x, y, 8 + Math.random() * 48, 3 + Math.random() * 14);
  }
  const stoneAlbedo = new THREE.CanvasTexture(stoneCanvas);
  stoneAlbedo.colorSpace = THREE.SRGBColorSpace;
  stoneAlbedo.wrapS = THREE.RepeatWrapping;
  stoneAlbedo.wrapT = THREE.RepeatWrapping;
  stoneAlbedo.anisotropy = maxAnisotropy;

  // 4. Painterly Silk & Ink-Wash Mountain-Cloud Hanfu Fabric Texture + Matching Silk Fold Bump Map (512x512)
  const robeCanvas = document.createElement('canvas');
  robeCanvas.width = 512;
  robeCanvas.height = 512;
  const rbctx = robeCanvas.getContext('2d')!;
  rbctx.fillStyle = '#f2eee6';
  rbctx.fillRect(0, 0, 512, 512);

  const robeBumpCanvas = document.createElement('canvas');
  robeBumpCanvas.width = 512;
  robeBumpCanvas.height = 512;
  const rbbctx = robeBumpCanvas.getContext('2d')!;
  rbbctx.fillStyle = '#808080';
  rbbctx.fillRect(0, 0, 512, 512);

  // Subtle ink-wash gradient toward lower hem
  const hemGrad = rbctx.createLinearGradient(0, 0, 0, 512);
  hemGrad.addColorStop(0, 'rgba(255,255,255,0)');
  hemGrad.addColorStop(0.55, 'rgba(20,24,30,0.08)');
  hemGrad.addColorStop(0.86, 'rgba(12,15,22,0.34)');
  hemGrad.addColorStop(1, 'rgba(8,10,14,0.58)');
  rbctx.fillStyle = hemGrad;
  rbctx.fillRect(0, 0, 512, 512);

  // Painted Sumi-e Cloud & Wave Embroidery near lower robe border
  rbctx.strokeStyle = 'rgba(225, 200, 140, 0.34)';
  rbctx.lineWidth = 3;
  for (let w = 0; w < 6; w++) {
    const cx = w * 96 + 32;
    const cy = 446 + (w % 2) * 14;
    rbctx.beginPath();
    rbctx.arc(cx, cy, 24, Math.PI, Math.PI * 2);
    rbctx.arc(cx + 28, cy + 6, 16, Math.PI * 0.9, Math.PI * 1.9);
    rbctx.stroke();
  }

  // Fine woven silk threads & painterly vertical drape folds
  for (let i = 0; i < 260; i++) {
    rbctx.strokeStyle = i % 2 === 0 ? 'rgba(18,20,26,0.07)' : 'rgba(255,252,245,0.11)';
    rbctx.lineWidth = 1.5 + Math.random() * 2.5;
    const y = Math.random() * 512;
    rbctx.beginPath();
    rbctx.moveTo(0, y);
    rbctx.lineTo(512, y + (Math.random() - 0.5) * 22);
    rbctx.stroke();
  }
  for (let f = 0; f < 16; f++) {
    const fx = (f / 16) * 512 + 12;
    const fg = rbbctx.createLinearGradient(fx - 16, 0, fx + 16, 0);
    fg.addColorStop(0, 'rgba(128,128,128,0)');
    fg.addColorStop(0.5, f % 2 === 0 ? 'rgba(210,210,210,0.45)' : 'rgba(55,55,55,0.45)');
    fg.addColorStop(1, 'rgba(128,128,128,0)');
    rbbctx.fillStyle = fg;
    rbbctx.fillRect(fx - 16, 0, 32, 512);
  }

  const robeInkTexture = new THREE.CanvasTexture(robeCanvas);
  robeInkTexture.colorSpace = THREE.SRGBColorSpace;
  robeInkTexture.anisotropy = maxAnisotropy;

  const robeBumpTexture = new THREE.CanvasTexture(robeBumpCanvas);
  robeBumpTexture.anisotropy = maxAnisotropy;

  // 4b. Xuan Linen Hanfu Texture with Sumi-e Ink Bamboo & Chrysanthemum Motif (512x512)
  const bambooCanvas = document.createElement('canvas');
  bambooCanvas.width = 512;
  bambooCanvas.height = 512;
  const bmc = bambooCanvas.getContext('2d')!;
  bmc.fillStyle = '#f4f0e8';
  bmc.fillRect(0, 0, 512, 512);

  // Subtle weathered linen cross-weave & charcoal hem wash
  const bmHem = bmc.createLinearGradient(0, 0, 0, 512);
  bmHem.addColorStop(0, 'rgba(255,255,255,0)');
  bmHem.addColorStop(0.65, 'rgba(42,46,52,0.06)');
  bmHem.addColorStop(0.92, 'rgba(26,28,34,0.22)');
  bmHem.addColorStop(1, 'rgba(18,20,24,0.42)');
  bmc.fillStyle = bmHem;
  bmc.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 380; i++) {
    bmc.strokeStyle = i % 2 === 0 ? 'rgba(30,32,38,0.055)' : 'rgba(255,253,246,0.14)';
    bmc.lineWidth = 1.2 + Math.random() * 1.4;
    if (i % 3 === 0) {
      const x = Math.random() * 512;
      bmc.beginPath();
      bmc.moveTo(x, 0);
      bmc.lineTo(x + (Math.random() - 0.5) * 10, 512);
      bmc.stroke();
    } else {
      const y = Math.random() * 512;
      bmc.beginPath();
      bmc.moveTo(0, y);
      bmc.lineTo(512, y + (Math.random() - 0.5) * 8);
      bmc.stroke();
    }
  }

  // Paint delicate Sumi-e ink bamboo clusters & chrysanthemum motifs across mid-lower robe
  const drawBambooCluster = (ox: number, oy: number, scale: number, tilt: number) => {
    bmc.save();
    bmc.translate(ox, oy);
    bmc.rotate(tilt);
    bmc.scale(scale, scale);

    // Segmented bamboo culms
    bmc.strokeStyle = 'rgba(32, 36, 42, 0.72)';
    bmc.lineWidth = 3.2;
    bmc.lineCap = 'round';
    [
      [0, 120, -14, -40],
      [24, 130, 32, -20],
    ].forEach(([x0, y0, x1, y1]) => {
      bmc.beginPath();
      bmc.moveTo(x0, y0);
      bmc.lineTo(x1, y1);
      bmc.stroke();
      // Bamboo joint knots
      bmc.lineWidth = 4.6;
      for (let k = 0.25; k <= 0.75; k += 0.35) {
        const kx = x0 + (x1 - x0) * k;
        const ky = y0 + (y1 - y0) * k;
        bmc.beginPath();
        bmc.moveTo(kx - 4, ky);
        bmc.lineTo(kx + 4, ky);
        bmc.stroke();
      }
      bmc.lineWidth = 3.0;
    });

    // Tapered Sumi-e bamboo leaves
    const leafClusters = [
      [-12, -20, -0.8],
      [-8, -32, -0.35],
      [-10, -28, 0.45],
      [28, -8, 0.75],
      [30, -18, 0.2],
      [18, 22, -0.65],
      [12, 38, 0.5],
      [-14, 15, -0.95],
    ];
    leafClusters.forEach(([lx, ly, ang]) => {
      bmc.save();
      bmc.translate(lx, ly);
      bmc.rotate(ang);
      bmc.fillStyle = 'rgba(26, 30, 36, 0.78)';
      bmc.beginPath();
      bmc.moveTo(0, 0);
      bmc.quadraticCurveTo(18, -7, 42, -1);
      bmc.quadraticCurveTo(18, 6, 0, 0);
      bmc.fill();
      bmc.restore();
    });

    // Soft ink-wash chrysanthemum/peony blossom at base
    bmc.save();
    bmc.translate(6, 76);
    for (let p = 0; p < 12; p++) {
      const pa = (p / 12) * Math.PI * 2;
      bmc.fillStyle = p % 2 === 0 ? 'rgba(42, 46, 54, 0.48)' : 'rgba(66, 72, 80, 0.34)';
      bmc.beginPath();
      bmc.ellipse(Math.cos(pa) * 14, Math.sin(pa) * 14, 13, 5, pa, 0, Math.PI * 2);
      bmc.fill();
    }
    bmc.fillStyle = 'rgba(22, 24, 28, 0.72)';
    bmc.beginPath();
    bmc.arc(0, 0, 6, 0, Math.PI * 2);
    bmc.fill();
    bmc.restore();

    bmc.restore();
  };

  drawBambooCluster(112, 340, 1.15, -0.14);
  drawBambooCluster(275, 360, 1.25, 0.12);
  drawBambooCluster(420, 330, 1.08, -0.08);
  drawBambooCluster(195, 200, 0.82, 0.22);
  drawBambooCluster(370, 175, 0.78, -0.2);

  const bambooRobeTexture = new THREE.CanvasTexture(bambooCanvas);
  bambooRobeTexture.colorSpace = THREE.SRGBColorSpace;
  bambooRobeTexture.anisotropy = maxAnisotropy;

  // 4c. Dark Espresso Embossed & Strapped Leather Texture (Bracers, Belt & Boots)
  const leatherCanvas = document.createElement('canvas');
  leatherCanvas.width = 512;
  leatherCanvas.height = 512;
  const lctx = leatherCanvas.getContext('2d')!;
  lctx.fillStyle = '#3b2b22';
  lctx.fillRect(0, 0, 512, 512);

  // Scuffed hide grain
  for (let i = 0; i < 360; i++) {
    lctx.fillStyle = i % 2 === 0 ? 'rgba(18, 12, 9, 0.22)' : 'rgba(102, 76, 58, 0.14)';
    lctx.beginPath();
    lctx.arc(Math.random() * 512, Math.random() * 512, 3 + Math.random() * 14, 0, Math.PI * 2);
    lctx.fill();
  }

  // Embossed swirling Wuxia cloud-scroll tooling
  lctx.strokeStyle = 'rgba(20, 14, 10, 0.78)';
  lctx.lineWidth = 4.5;
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 4; col++) {
      const cx = col * 128 + 64;
      const cy = row * 128 + 64;
      lctx.beginPath();
      lctx.arc(cx, cy, 24, 0, Math.PI * 1.65);
      lctx.stroke();
      lctx.strokeStyle = 'rgba(132, 98, 72, 0.45)';
      lctx.lineWidth = 2;
      lctx.beginPath();
      lctx.arc(cx - 2, cy - 2, 21, 0.2, Math.PI * 1.55);
      lctx.stroke();
      lctx.strokeStyle = 'rgba(20, 14, 10, 0.78)';
      lctx.lineWidth = 4.5;
    }
  }

  // Horizontal buckled leather strap bands & brass/steel rivets
  [102, 256, 410].forEach((sy) => {
    lctx.fillStyle = '#251a14';
    lctx.fillRect(0, sy - 16, 512, 32);
    lctx.strokeStyle = 'rgba(148, 114, 84, 0.45)';
    lctx.lineWidth = 2;
    lctx.strokeRect(0, sy - 14, 512, 28);
    for (let rx = 28; rx < 512; rx += 64) {
      lctx.fillStyle = '#9a8460';
      lctx.beginPath();
      lctx.arc(rx, sy, 4.5, 0, Math.PI * 2);
      lctx.fill();
    }
  });

  const embossedBracerTexture = new THREE.CanvasTexture(leatherCanvas);
  embossedBracerTexture.colorSpace = THREE.SRGBColorSpace;
  embossedBracerTexture.anisotropy = maxAnisotropy;

  // 5. High-Detail Shanwen / Lamellar Armor Scale Texture + Normal-Feel Bump Map (512x512)
  const armorCanvas = document.createElement('canvas');
  armorCanvas.width = 512;
  armorCanvas.height = 512;
  const actx = armorCanvas.getContext('2d')!;

  const armorBumpCanvas = document.createElement('canvas');
  armorBumpCanvas.width = 512;
  armorBumpCanvas.height = 512;
  const abctx = armorBumpCanvas.getContext('2d')!;

  actx.fillStyle = '#d6d1c8';
  actx.fillRect(0, 0, 512, 512);
  abctx.fillStyle = '#686868';
  abctx.fillRect(0, 0, 512, 512);

  for (let row = 0; row < 16; row++) {
    const y = row * 32;
    const xOff = (row % 2) * 20;
    for (let col = -1; col < 14; col++) {
      const x = col * 40 + xOff;
      // Albedo plate
      actx.fillStyle = '#ded9cf';
      actx.fillRect(x + 2, y + 2, 36, 27);
      actx.strokeStyle = 'rgba(14, 16, 20, 0.72)';
      actx.lineWidth = 3;
      actx.strokeRect(x + 1, y + 1, 38, 29);
      actx.fillStyle = 'rgba(255, 250, 238, 0.25)';
      actx.fillRect(x + 5, y + 4, 30, 7);

      // Matching bump plate
      abctx.fillStyle = '#c8c8c8';
      abctx.fillRect(x + 3, y + 3, 34, 25);
      abctx.fillStyle = '#efefef';
      abctx.fillRect(x + 6, y + 5, 28, 7);
      abctx.strokeStyle = '#242424';
      abctx.lineWidth = 3.5;
      abctx.strokeRect(x + 1, y + 1, 38, 29);
    }
  }
  const armorScaleTexture = new THREE.CanvasTexture(armorCanvas);
  armorScaleTexture.colorSpace = THREE.SRGBColorSpace;
  armorScaleTexture.anisotropy = maxAnisotropy;

  const armorBumpTexture = new THREE.CanvasTexture(armorBumpCanvas);
  armorBumpTexture.anisotropy = maxAnisotropy;

  // 5b. Painted Silk War-Fan Texture (Xuan paper with Sumi-e plum branch, ink wash peaks & vermilion seal)
  const fanCanvas = document.createElement('canvas');
  fanCanvas.width = 512;
  fanCanvas.height = 512;
  const fnctx = fanCanvas.getContext('2d')!;
  fnctx.fillStyle = '#ebe4d4';
  fnctx.fillRect(0, 0, 512, 512);
  const fanWash = fnctx.createRadialGradient(256, 256, 40, 256, 256, 256);
  fanWash.addColorStop(0, 'rgba(255, 252, 244, 0.22)');
  fanWash.addColorStop(0.75, 'rgba(130, 150, 155, 0.16)');
  fanWash.addColorStop(1, 'rgba(26, 32, 38, 0.42)');
  fnctx.fillStyle = fanWash;
  fnctx.fillRect(0, 0, 512, 512);

  // Sumi-e ink plum branch across fan face
  fnctx.strokeStyle = '#191b20';
  fnctx.lineWidth = 7;
  fnctx.lineCap = 'round';
  fnctx.beginPath();
  fnctx.moveTo(68, 340);
  fnctx.quadraticCurveTo(210, 240, 412, 168);
  fnctx.moveTo(235, 248);
  fnctx.quadraticCurveTo(300, 175, 368, 122);
  fnctx.stroke();

  // Delicate ink-crimson plum blossoms
  const blossoms = [
    [220, 232],
    [295, 198],
    [352, 152],
    [408, 168],
    [325, 134],
    [164, 274],
  ];
  blossoms.forEach(([bx, by]) => {
    fnctx.fillStyle = '#b83c4c';
    for (let p = 0; p < 5; p++) {
      const a = (p / 5) * Math.PI * 2;
      fnctx.beginPath();
      fnctx.arc(bx + Math.cos(a) * 8, by + Math.sin(a) * 8, 6.5, 0, Math.PI * 2);
      fnctx.fill();
    }
    fnctx.fillStyle = '#e8c474';
    fnctx.beginPath();
    fnctx.arc(bx, by, 4, 0, Math.PI * 2);
    fnctx.fill();
  });

  // Red Hanko / Seal stamp
  fnctx.fillStyle = '#a82834';
  fnctx.fillRect(116, 176, 30, 30);
  fnctx.strokeStyle = '#f2ece0';
  fnctx.lineWidth = 2;
  fnctx.strokeRect(120, 180, 22, 22);

  const fanSilkTexture = new THREE.CanvasTexture(fanCanvas);
  fanSilkTexture.colorSpace = THREE.SRGBColorSpace;
  fanSilkTexture.anisotropy = maxAnisotropy;

  // 5c. Weathered Woven Bamboo Douli Hat Texture (radial ribs + cross-plaited bamboo)
  const douliCanvas = document.createElement('canvas');
  douliCanvas.width = 512;
  douliCanvas.height = 512;
  const dctx = douliCanvas.getContext('2d')!;
  dctx.fillStyle = '#8b7350';
  dctx.fillRect(0, 0, 512, 512);

  // Dark weathered ink-wash crown fading slightly toward rim
  const dGrad = dctx.createLinearGradient(0, 0, 0, 512);
  dGrad.addColorStop(0, 'rgba(32, 24, 16, 0.45)');
  dGrad.addColorStop(0.5, 'rgba(60, 46, 30, 0.14)');
  dGrad.addColorStop(1, 'rgba(28, 22, 16, 0.36)');
  dctx.fillStyle = dGrad;
  dctx.fillRect(0, 0, 512, 512);

  for (let y = 0; y < 512; y += 7) {
    dctx.strokeStyle = y % 14 === 0 ? 'rgba(32, 24, 16, 0.56)' : 'rgba(218, 192, 142, 0.34)';
    dctx.lineWidth = y % 28 === 0 ? 4.2 : 2.6;
    dctx.beginPath();
    dctx.moveTo(0, y);
    dctx.lineTo(512, y);
    dctx.stroke();
  }
  for (let x = 0; x < 512; x += 12) {
    dctx.strokeStyle = x % 24 === 0 ? 'rgba(22, 16, 12, 0.48)' : 'rgba(182, 152, 108, 0.25)';
    dctx.lineWidth = x % 24 === 0 ? 3.2 : 1.8;
    dctx.beginPath();
    dctx.moveTo(x, 0);
    dctx.lineTo(x, 512);
    dctx.stroke();
  }
  const douliWeaveTexture = new THREE.CanvasTexture(douliCanvas);
  douliWeaveTexture.colorSpace = THREE.SRGBColorSpace;
  douliWeaveTexture.wrapS = THREE.RepeatWrapping;
  douliWeaveTexture.wrapT = THREE.RepeatWrapping;
  douliWeaveTexture.repeat.set(5, 2.5);
  douliWeaveTexture.anisotropy = maxAnisotropy;

  // 6. Sumi-e Ink Brush Slash Alpha Texture (18-bristle high-detail calligraphy sweep)
  const slashCanvas = document.createElement('canvas');
  slashCanvas.width = 512;
  slashCanvas.height = 128;
  const slctx = slashCanvas.getContext('2d')!;
  slctx.clearRect(0, 0, 512, 128);
  for (let b = 0; b < 18; b++) {
    const yCenter = 64 + (b - 8.5) * 3.4;
    const thickness = Math.max(1.2, 9.5 - Math.abs(b - 8.5) * 0.95);
    const grad = slctx.createLinearGradient(0, 0, 512, 0);
    grad.addColorStop(0, 'rgba(255,255,255,0)');
    grad.addColorStop(0.14, 'rgba(255,255,255,0.96)');
    grad.addColorStop(0.84, 'rgba(255,255,255,0.92)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    slctx.strokeStyle = grad;
    slctx.lineWidth = thickness;
    slctx.beginPath();
    slctx.moveTo(8 + Math.random() * 24, yCenter);
    slctx.quadraticCurveTo(256, yCenter + (Math.random() - 0.5) * 12, 502 - Math.random() * 26, yCenter);
    slctx.stroke();
  }
  // Tiny dry-brush splatter specks along trailing edge
  for (let d = 0; d < 28; d++) {
    slctx.fillStyle = 'rgba(255,255,255,0.75)';
    slctx.beginPath();
    slctx.arc(40 + Math.random() * 430, 12 + Math.random() * 104, 1 + Math.random() * 3, 0, Math.PI * 2);
    slctx.fill();
  }
  const inkSlashAlpha = new THREE.CanvasTexture(slashCanvas);
  inkSlashAlpha.anisotropy = maxAnisotropy;

  // 7. Radial Sumi-e Ink Splash Burst Alpha Texture (for Critical & Perfect QTE impact decals!)
  const splashCanvas = document.createElement('canvas');
  splashCanvas.width = 512;
  splashCanvas.height = 512;
  const spctx = splashCanvas.getContext('2d')!;
  spctx.clearRect(0, 0, 512, 512);
  // Central broken brush ring + 26 radiating Sumi-e splatter spikes
  spctx.strokeStyle = 'rgba(255,255,255,0.95)';
  for (let s = 0; s < 28; s++) {
    const a = (s / 28) * Math.PI * 2 + (Math.random() - 0.5) * 0.16;
    const innerR = 45 + Math.random() * 30;
    const outerR = 135 + Math.random() * 105;
    spctx.lineWidth = 3 + Math.random() * 10;
    spctx.lineCap = 'round';
    spctx.beginPath();
    spctx.moveTo(256 + Math.cos(a) * innerR, 256 + Math.sin(a) * innerR);
    spctx.lineTo(256 + Math.cos(a + 0.04) * outerR, 256 + Math.sin(a + 0.04) * outerR);
    spctx.stroke();

    // Ink drop off tip
    spctx.fillStyle = 'rgba(255,255,255,0.92)';
    spctx.beginPath();
    spctx.arc(
      256 + Math.cos(a + 0.04) * (outerR + 12 + Math.random() * 14),
      256 + Math.sin(a + 0.04) * (outerR + 12 + Math.random() * 14),
      3 + Math.random() * 6,
      0,
      Math.PI * 2
    );
    spctx.fill();
  }
  spctx.lineWidth = 14;
  spctx.beginPath();
  spctx.arc(256, 256, 98, 0.2, Math.PI * 1.75);
  spctx.stroke();
  const inkSplashBurst = new THREE.CanvasTexture(splashCanvas);
  inkSplashBurst.anisotropy = maxAnisotropy;

  // 7b. Sumi-e Smoky Fire Brush Wisp Texture (RGB = painterly soot/ink core -> bright edge, A = organic flame-smoke silhouette)
  const fireCanvas = document.createElement('canvas');
  fireCanvas.width = 256;
  fireCanvas.height = 256;
  const fctx = fireCanvas.getContext('2d')!;
  fctx.clearRect(0, 0, 256, 256);

  // Overlapping soft ink-wash smoke lobes
  const lobes = [
    { x: 128, y: 150, r: 74, a: 0.55 },
    { x: 102, y: 126, r: 58, a: 0.45 },
    { x: 154, y: 124, r: 56, a: 0.45 },
    { x: 128, y: 90, r: 52, a: 0.5 },
    { x: 124, y: 54, r: 34, a: 0.35 },
  ];
  for (const lobe of lobes) {
    const g = fctx.createRadialGradient(lobe.x, lobe.y, 4, lobe.x, lobe.y, lobe.r);
    g.addColorStop(0, `rgba(255, 255, 255, ${lobe.a})`);
    g.addColorStop(0.55, `rgba(230, 230, 230, ${lobe.a * 0.55})`);
    g.addColorStop(1, 'rgba(255, 255, 255, 0)');
    fctx.fillStyle = g;
    fctx.beginPath();
    fctx.arc(lobe.x, lobe.y, lobe.r, 0, Math.PI * 2);
    fctx.fill();
  }

  // Upward calligraphic flame-brush licks
  for (let i = 0; i < 14; i++) {
    const startX = 96 + (Math.random() - 0.5) * 68;
    const startY = 178 + (Math.random() - 0.5) * 28;
    const tipX = 128 + (Math.random() - 0.5) * 76;
    const tipY = 24 + Math.random() * 64;
    const cpX = (startX + tipX) * 0.5 + (Math.random() - 0.5) * 44;
    const cpY = (startY + tipY) * 0.5;
    const grad = fctx.createLinearGradient(startX, startY, tipX, tipY);
    grad.addColorStop(0, 'rgba(255,255,255,0.75)');
    grad.addColorStop(0.6, 'rgba(255,255,255,0.45)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    fctx.strokeStyle = grad;
    fctx.lineWidth = 7 + Math.random() * 14;
    fctx.lineCap = 'round';
    fctx.beginPath();
    fctx.moveTo(startX, startY);
    fctx.quadraticCurveTo(cpX, cpY, tipX, tipY);
    fctx.stroke();
  }

  // Subtle dark soot grain speckles (gives Sumi-e charcoal texture inside the fire/smoke!)
  fctx.globalCompositeOperation = 'source-atop';
  for (let s = 0; s < 36; s++) {
    const sx = 64 + Math.random() * 128;
    const sy = 40 + Math.random() * 165;
    const sr = 6 + Math.random() * 20;
    const sg = fctx.createRadialGradient(sx, sy, 1, sx, sy, sr);
    sg.addColorStop(0, 'rgba(65, 65, 68, 0.42)');
    sg.addColorStop(1, 'rgba(255, 255, 255, 0)');
    fctx.fillStyle = sg;
    fctx.beginPath();
    fctx.arc(sx, sy, sr, 0, Math.PI * 2);
    fctx.fill();
  }
  fctx.globalCompositeOperation = 'source-over';

  const sumiSmokeFire = new THREE.CanvasTexture(fireCanvas);
  sumiSmokeFire.colorSpace = THREE.SRGBColorSpace;
  sumiSmokeFire.anisotropy = maxAnisotropy;

  // 8. Painted Expressive Faces for Heroes & Murim Bosses (512x512 Planar UV Aligned)
  const heroFaceLucian = createPaintedFaceTexture({
    skinHex: '#e7ccb9',
    shadowHex: 'rgba(128, 86, 70, 0.44)',
    eyeColor: '#3a4b52',
    eyeDarkColor: '#12161a',
    browSlope: 0.58,
    lipHex: '#b3786d',
    maxAnisotropy,
  });
  const heroFaceIsolde = createPaintedFaceTexture({
    skinHex: '#f2dbd0',
    shadowHex: 'rgba(155, 108, 96, 0.34)',
    eyeColor: '#429bb0',
    eyeDarkColor: '#163847',
    browSlope: -0.18,
    lipHex: '#c45e66',
    feminine: true,
    foreheadMarkHex: '#b03442',
    maxAnisotropy,
  });
  const heroFaceVesper = createPaintedFaceTexture({
    skinHex: '#d8b7a2',
    shadowHex: 'rgba(105, 70, 58, 0.48)',
    eyeColor: '#9e3c46',
    eyeDarkColor: '#281014',
    browSlope: 0.72,
    lipHex: '#9e685d',
    scar: true,
    maxAnisotropy,
  });

function createSkeletalTalismanFaceTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const S = 512;
  const c = document.createElement('canvas');
  c.width = S;
  c.height = S;
  const ctx = c.getContext('2d')!;

  // Weathered bone skull base
  ctx.fillStyle = '#cfc3ad';
  ctx.fillRect(0, 0, S, S);

  const grad = ctx.createRadialGradient(256, 244, 42, 256, 256, 236);
  grad.addColorStop(0, 'rgba(255,248,235,0.14)');
  grad.addColorStop(0.66, 'rgba(72,62,52,0.28)');
  grad.addColorStop(1, 'rgba(18,16,16,0.88)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, S, S);

  // Deep recessed skull eye sockets with cyan spirit fire
  [188, 324].forEach((ex) => {
    ctx.fillStyle = '#0d1014';
    ctx.beginPath();
    ctx.ellipse(ex, 252, 34, 28, 0, 0, Math.PI * 2);
    ctx.fill();

    const glow = ctx.createRadialGradient(ex, 252, 2, ex, 252, 24);
    glow.addColorStop(0, '#e8ffff');
    glow.addColorStop(0.45, '#4be3d8');
    glow.addColorStop(1, 'rgba(75,227,216,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(ex, 252, 24, 0, Math.PI * 2);
    ctx.fill();
  });

  // Nasal bone cavity
  ctx.fillStyle = '#151212';
  ctx.beginPath();
  ctx.moveTo(256, 286);
  ctx.lineTo(272, 324);
  ctx.lineTo(240, 324);
  ctx.closePath();
  ctx.fill();

  // Sculpted cheekbones & skull grin teeth
  ctx.strokeStyle = 'rgba(38, 30, 24, 0.78)';
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.moveTo(148, 302);
  ctx.quadraticCurveTo(182, 328, 198, 366);
  ctx.moveTo(364, 302);
  ctx.quadraticCurveTo(330, 328, 314, 366);
  ctx.stroke();

  ctx.fillStyle = '#161212';
  ctx.fillRect(198, 354, 116, 40);
  ctx.fillStyle = '#e6dcc8';
  for (let t = 0; t < 7; t++) {
    ctx.fillRect(203 + t * 15.5, 356, 12, 16);
    ctx.fillRect(203 + t * 15.5, 376, 12, 16);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createDemonOverlordFaceTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const S = 512;
  const c = document.createElement('canvas');
  c.width = S;
  c.height = S;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#565966';
  ctx.fillRect(0, 0, S, S);

  const grad = ctx.createRadialGradient(256, 244, 44, 256, 256, 236);
  grad.addColorStop(0, 'rgba(138, 142, 156, 0.25)');
  grad.addColorStop(0.68, 'rgba(42, 42, 52, 0.35)');
  grad.addColorStop(1, 'rgba(12, 12, 18, 0.92)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, S, S);

  // Heavy furrowed warlord brows
  ctx.strokeStyle = '#14151c';
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(150, 204);
  ctx.lineTo(226, 228);
  ctx.moveTo(362, 204);
  ctx.lineTo(286, 228);
  ctx.stroke();

  // Glowing crimson demon eyes
  [188, 324].forEach((ex, idx) => {
    const dir = idx === 0 ? -1 : 1;
    ctx.fillStyle = '#16090b';
    ctx.beginPath();
    ctx.ellipse(ex, 252, 32, 15, dir * 0.16, 0, Math.PI * 2);
    ctx.fill();

    const glow = ctx.createRadialGradient(ex, 252, 2, ex, 252, 22);
    glow.addColorStop(0, '#ffe0d6');
    glow.addColorStop(0.45, '#f03442');
    glow.addColorStop(1, 'rgba(240,52,66,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(ex, 252, 22, 0, Math.PI * 2);
    ctx.fill();
  });

  // Crimson forehead rune crack
  ctx.strokeStyle = '#e83846';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(256, 140);
  ctx.lineTo(266, 174);
  ctx.lineTo(246, 198);
  ctx.lineTo(256, 222);
  ctx.stroke();

  // Stern scowl mouth
  ctx.strokeStyle = '#14141a';
  ctx.lineWidth = 5.5;
  ctx.beginPath();
  ctx.moveTo(216, 368);
  ctx.quadraticCurveTo(256, 352, 296, 368);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

  const bossFaceElder = createSkeletalTalismanFaceTexture(maxAnisotropy);
  const bossFaceEmpress = createPaintedFaceTexture({
    skinHex: '#f4eef0',
    shadowHex: 'rgba(128, 165, 192, 0.36)',
    eyeColor: '#5cb8d4',
    eyeDarkColor: '#1a4258',
    browSlope: -0.24,
    lipHex: '#b85c6e',
    feminine: true,
    foreheadMarkHex: '#66d4ec',
    maxAnisotropy,
  });
  const bossFaceDemon = createDemonOverlordFaceTexture(maxAnisotropy);

  // 9. Ancient Eternal Sword Stele (Monochrome Sumi-e Ink & Stark Ivory Calligraphy)
  const monoCanvas = document.createElement('canvas');
  monoCanvas.width = 512;
  monoCanvas.height = 1024;
  const mnctx = monoCanvas.getContext('2d')!;
  mnctx.fillStyle = '#121316';
  mnctx.fillRect(0, 0, 512, 1024);

  const glow = mnctx.createRadialGradient(256, 360, 12, 256, 360, 225);
  glow.addColorStop(0, 'rgba(244, 242, 236, 0.36)');
  glow.addColorStop(0.6, 'rgba(165, 168, 172, 0.14)');
  glow.addColorStop(1, 'rgba(18, 19, 22, 0)');
  mnctx.fillStyle = glow;
  mnctx.fillRect(0, 0, 512, 1024);

  mnctx.strokeStyle = 'rgba(232, 230, 224, 0.56)';
  mnctx.lineWidth = 3.5;
  mnctx.beginPath();
  mnctx.arc(256, 360, 168, 0, Math.PI * 2);
  mnctx.stroke();

  mnctx.fillStyle = '#f2efe8';
  mnctx.font = '700 175px Georgia, serif';
  mnctx.textAlign = 'center';
  mnctx.textBaseline = 'middle';
  mnctx.fillText('道', 256, 362);

  mnctx.fillStyle = 'rgba(220, 222, 224, 0.85)';
  mnctx.font = '600 42px Georgia, serif';
  mnctx.fillText('劍 · 墨 · 碑', 256, 520);

  const monolithSigil = new THREE.CanvasTexture(monoCanvas);
  monolithSigil.colorSpace = THREE.SRGBColorSpace;
  monolithSigil.anisotropy = maxAnisotropy;

  // 10. Subtle Floor Seal Ring
  const ringCanvas = document.createElement('canvas');
  ringCanvas.width = 512;
  ringCanvas.height = 512;
  const gctx = ringCanvas.getContext('2d')!;
  gctx.clearRect(0, 0, 512, 512);
  gctx.strokeStyle = 'rgba(204, 176, 108, 0.85)';
  gctx.lineWidth = 4;
  gctx.beginPath();
  gctx.arc(256, 256, 210, 0, Math.PI * 2);
  gctx.stroke();
  gctx.strokeStyle = 'rgba(130, 184, 170, 0.75)';
  gctx.setLineDash([14, 10]);
  gctx.lineWidth = 2.5;
  gctx.beginPath();
  gctx.arc(256, 256, 184, 0, Math.PI * 2);
  gctx.stroke();
  const goldCircleSigil = new THREE.CanvasTexture(ringCanvas);
  goldCircleSigil.colorSpace = THREE.SRGBColorSpace;
  goldCircleSigil.anisotropy = maxAnisotropy;

  // 11. Soft Contact Shadow Blob
  const shCanvas = document.createElement('canvas');
  shCanvas.width = 256;
  shCanvas.height = 256;
  const shctx = shCanvas.getContext('2d')!;
  const sg = shctx.createRadialGradient(128, 128, 10, 128, 128, 124);
  sg.addColorStop(0, 'rgba(6, 7, 9, 0.82)');
  sg.addColorStop(0.6, 'rgba(6, 7, 9, 0.28)');
  sg.addColorStop(1, 'rgba(6, 7, 9, 0)');
  shctx.fillStyle = sg;
  shctx.fillRect(0, 0, 256, 256);
  const softShadow = new THREE.CanvasTexture(shCanvas);

  return {
    marbleAlbedo,
    marbleRoughness,
    marbleBump,
    stoneAlbedo,
    robeInkTexture,
    robeBumpTexture,
    bambooRobeTexture,
    embossedBracerTexture,
    armorScaleTexture,
    armorBumpTexture,
    fanSilkTexture,
    douliWeaveTexture,
    inkSlashAlpha,
    inkSplashBurst,
    sumiSmokeFire,
    heroFaceLucian,
    heroFaceIsolde,
    heroFaceVesper,
    bossFaceElder,
    bossFaceEmpress,
    bossFaceDemon,
    monolithSigil,
    goldCircleSigil,
    softShadow,
    dispose: () => {
      marbleAlbedo.dispose();
      marbleRoughness.dispose();
      marbleBump.dispose();
      stoneAlbedo.dispose();
      robeInkTexture.dispose();
      robeBumpTexture.dispose();
      bambooRobeTexture.dispose();
      embossedBracerTexture.dispose();
      armorScaleTexture.dispose();
      armorBumpTexture.dispose();
      fanSilkTexture.dispose();
      douliWeaveTexture.dispose();
      inkSlashAlpha.dispose();
      inkSplashBurst.dispose();
      sumiSmokeFire.dispose();
      heroFaceLucian.dispose();
      heroFaceIsolde.dispose();
      heroFaceVesper.dispose();
      bossFaceElder.dispose();
      bossFaceEmpress.dispose();
      bossFaceDemon.dispose();
      monolithSigil.dispose();
      goldCircleSigil.dispose();
      softShadow.dispose();
    },
  };
}
