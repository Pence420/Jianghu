import * as THREE from 'three';
import type { ArenaBiomeId } from './rogueliteEngine';

// Stable positions are shared with the HUD, including when a middle opponent falls.
export function lane(index: number, count: number) {
  return count === 1 ? 0.81 : count === 2 ? 0.71 + 0.17 * index : 0.625 + 0.14 * index;
}
export const heroLane = 0.19;
const span = 10.2;
export const laneZ = (fraction: number) => 3.65 - (fraction - heroLane) * span;
const colors = {
  bamboo_mist: ['#092734', '#568a81', '#ffdda2', '#163e44', '#122f31', '#cf4332'],
  amber_shrine: ['#532e48', '#df8961', '#ffe9aa', '#773e48', '#3f2537', '#ffad39'],
  crimson_pavilion: ['#250f28', '#aa4054', '#ffab74', '#511d33', '#2e152a', '#db2848'],
  eclipse: ['#0f0816', '#dc4a31', '#ffedb1', '#562035', '#250f20', '#f62626'],
  drowned: ['#080e21', '#317c83', '#9effe7', '#162b42', '#0d1d33', '#c54b75'],
  vermilion: ['#130f25', '#c34a50', '#ffcd7c', '#56223c', '#361527', '#ab1f32'],
  hollow_bell: ['#221728', '#c67d6c', '#ffe2b1', '#643449', '#301e31', '#c52222'],
  tidefall: ['#10162f', '#5589a5', '#ffd799', '#303361', '#142840', '#e27455'],
  silver_moon: ['#101b3c', '#5975a3', '#e2fbff', '#243760', '#172645', '#dfa2bd'],
};

function paint(
  canvas: HTMLCanvasElement,
  layer: number,
  biome: ArenaBiomeId,
  brokenBell: boolean,
  skyPhase = 1,
) {
  const c = canvas.getContext('2d')!;
  const [night, haze, light, peak, base, red] = colors[biome];
  let seed = 551 + layer;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const r = (a: number, b: number) => a + (b - a) * random();
  type Paint = string | CanvasGradient;
  const rect = (x: number, y: number, w: number, h: number, col: Paint) => {
    c.fillStyle = col;
    c.fillRect(x, y, w, h);
  };
  const grad = (top: number, bottom: number, ...cols: string[]) => {
    const g = c.createLinearGradient(0, top, 0, bottom);
    cols.forEach((s, i) => g.addColorStop(i / (cols.length - 1), s));
    return g;
  };
  function shape(d: string, col: Paint, w = 0) {
    const p = new Path2D(d);
    if (w) {
      c.lineWidth = w;
      c.strokeStyle = col;
      c.stroke(p);
    } else {
      c.fillStyle = col;
      c.fill(p);
    }
  }
  function oval(x: number, y: number, a: number, b: number, col: Paint, tilt = 0) {
    c.beginPath();
    c.ellipse(x, y, a, b, tilt, 0, Math.PI * 2);
    c.fillStyle = col;
    c.fill();
  }
  function glow(x: number, y: number, size: number, col: string) {
    const g = c.createRadialGradient(x, y, 0, x, y, size);
    g.addColorStop(0, col);
    g.addColorStop(1, col.slice(0, 7) + '00');
    rect(x - size, y - size, size * 2, size * 2, g);
  }
  function pagoda(x: number, y: number, k: number, ink: string) {
    c.save();
    c.translate(x, y);
    c.scale(k, k);
    for (let i = 0; i < 5; i++) {
      const w = 70 - i * 8;
      rect(-w * 0.61, -50, w * 1.22, 53, ink);
      for (let j = -3; j <= 3; j++) rect(w * j * 0.15 - 2, -29, 4, 14, random() > 0.28 ? light : '#160f1c');
      for (const s of [-1, 1]) {
        c.save();
        c.scale(s, 1);
        shape('M-1 -32L' + w + ' -32l19 -13Q' + w + ' -33 -1 -69Z', ink);
        shape('M0 -32L' + w + ' -32l18 -12', light + '77', 1.6);
        rect(w * 0.5, -38, 4, 37, '#081820');
        c.restore();
      }
      c.translate(0, -45);
    }
    shape('M-6 -12L0 -74L6 -12Z', ink);
    oval(0, -48, 4, 4, ink);
    c.restore();
  }
  // Weathered mountain edges, recursively split like a dry brush dragged along paper.
  function ridge(x: number, y: number, w: number, h: number, ink: Paint) {
    const pts: number[][] = [];
    function step(x1: number, y1: number, x2: number, y2: number, d: number) {
      if (!d) {
        pts.push([x1, y1]);
        return;
      }
      const gap = Math.hypot(x1 - x2, y1 - y2) * 0.135;
      const mx = (x1 + x2) / 2 + r(-gap, gap),
        my = (y1 + y2) / 2 + r(-gap, gap);
      step(x1, y1, mx, my, d - 1);
      step(mx, my, x2, y2, d - 1);
    }
    step(x - w, y, x - w * 0.26, y - h * 0.91, 6);
    step(x - w * 0.26, y - h * 0.91, x + w * 0.1, y - h, 5);
    step(x + w * 0.1, y - h, x + w, y, 7);
    shape('M' + pts.map((p) => p.join(' ')).join('L') + 'Z', ink);
    for (let i = 0; i < 100; i++) {
      const [u, v] = pts[Math.floor(r(0, 110))];
      shape('M' + u + ' ' + v + 'l' + r(-9, 10) + ' ' + r(6, h * 0.42) + 'l7 -33Z', '#c7ded30b');
    }
  }
  function lamp(x: number, y: number, k: number) {
    c.save();
    c.translate(x, y);
    c.scale(k, k);
    rect(-1, -450, 2, 440, '#261819');
    glow(0, 0, 93, '#ff742e70');
    oval(0, 0, 17, 26, '#be3020');
    oval(0, 0, 13, 25, '#ff9139');
    oval(0, 0, 9, 22, '#ffdc85');
    for (let i = -16; i < 19; i += 5) rect(-13, i, 26, 1, '#ae311e87');
    for (const j of [-1, 1]) rect(-10, j * 23 - 3, 20, 6, '#301720');
    rect(-1, 26, 2, 21, '#d67a41');
    oval(0, 41, 3, 3, light);
    shape('M0 42L4 71L-4 71Z', red);
    c.restore();
  }
  c.clearRect(0, 0, canvas.width, canvas.height);
  c.save();
  c.scale(canvas.width / 2048, canvas.height / 1080);
  if (biome === 'eclipse' && layer < 3) {
    if (layer === 0) {
      rect(
        0,
        0,
        2048,
        1080,
        grad(0, 720, night, '#4c142f', skyPhase === 3 ? '#ff211b' : '#b63633', '#ffb353', peak),
      );
      glow(1024, 326, 545, '#ff4717db');
      for (let i = 0; i < 910; i++) oval(r(0, 2048), r(0, 650), r(0.25, 2), r(0.3, 1.8), light + 'b5');
      c.save();
      c.translate(1024, 320);
      for (let i = 0; i < 460; i++) {
        c.rotate(2.39996);
        oval(0, -182, r(0.31, 2.7), r(28, 246), light + '27');
      }
      for (let i = 0; i < 10; i++) {
        c.rotate(0.125);
        c.strokeStyle = light + '6b';
        c.lineWidth = i === 0 ? 3 : 1;
        c.beginPath();
        c.ellipse(0, 0, 220 + i * 9, 166 + i * 5, 0.48, 0, Math.PI * 2);
        c.stroke();
      }
      glow(0, 0, 289, '#ffeb97ff');
      for (let i = 0; i < 40; i++) {
        const x = r(-142, 142),
          y = Math.sqrt(142 ** 2 - x ** 2);
        rect(x, y, r(1, 4), r(39, 301), '#730e23aa');
      }
      oval(0, 0, 153, 153, '#ff9336');
      oval(0, 0, 148, 148, light);
      oval(0, -3, 144, 144, '#090615');
      if (skyPhase === 3) {
        for (let j = 0; j < 3; j++) {
          for (let i = 0; i < 42; i++) {
            c.rotate(Math.PI / 21);
            shape('M-12 -144L11 -143Q-7 -131 2 -96Z', j === 0 ? light : haze);
          }
          c.scale(0.69, 0.69);
          c.rotate(0.27);
        }
        glow(0, 0, 234, '#ff1919ce');
        oval(0, 0, 65, 112, red);
        oval(0, 0, 16, 92, night);
      }
      c.restore();
      for (let j = 0; j < 2; j++)
        for (let i = 0; i < 16; i++) {
          let h = r(110, 370) * (0.27 + Math.abs(8 - i) * 0.15);
          ridge(i * 139, 667, r(180, 427), h, grad(270, 664, j ? base : peak, j ? '#872330' : '#cc4538'));
          pagoda(i * 139, 632 - h * 0.45, r(0.22, 0.57), peak);
        }
      for (let i = 0; i < 106; i++)
        oval(r(0, 2048), r(410, 657), r(62, 370), r(1, 8), light + '16', -0.034);
      rect(0, 581, 2048, 101, grad(581, 681, '#ff340300', '#ff773f', base));
    } else if (layer === 1) {
      for (const side of [-1, 1]) {
        c.save();
        if (side < 0) {
          c.translate(2048, 0);
          c.scale(-1, 1);
        }
        ridge(120, 700, 663, 480, night);
        pagoda(313, 604, 1.19, base);
        pagoda(153, 467, 1.33, night);
        if (skyPhase >= 2)
          for (let j = 0; j < 5; j++) {
            c.save();
            c.translate(j * 117, 0);
            c.scale(1 - j * 0.1, 1);
            shape('M-231 704Q-76 194 606 91Q-30 277 7 704Z', night);
            shape('M-183 668Q-8 195 606 91Q4 247 -183 668Z', j % 2 ? light : haze);
            shape('M11 704Q-9 324 365 189Q8 371 35 704Z', base);
            c.restore();
          }
        if (skyPhase === 3) {
          for (let j = 0; j < 15; j++) {
            c.save();
            c.translate(22 + j * 69, 16 + 114 * Math.sin(j * 0.22));
            c.rotate(-0.24);
            c.scale(1, r(0.48, 1.6));
            shape('M-47 -58L47 -91Q18 65 49 154Q-12 133 -47 -58Z', '#ffae65');
            shape('M-47 -58L19 -90Q-3 75 49 154Q-12 133 -47 -58Z', peak);
            c.restore();
          }
          shape('M0 0H1025V135Q639 219 0 110Z', night);
        }
        c.restore();
      }
    } else {
      rect(0, 655, 2048, 425, grad(655, 960, '#721429', '#2f1324', '#0d0917'));
      for (let i = 0; i < 920; i++) {
        const y = r(657, 994),
          x = r(0, 2048);
        oval(x, y, r(2, 124), r(0.4, 3.1), Math.abs(x - 1024) < r(18, 314) ? light + '75' : night + '6b');
      }
      for (let i = 0; i < 13; i++) rect(0, 654 + 2 ** (i * 0.76), 2048, 1.7, night);
      for (let i = -9; i <= 9; i++) shape('M' + (1024 + i * 154) + ' 656l' + i * 191 + ' 424', night, 2);
    }
    c.restore();
    return;
  }
  if (biome === 'drowned' && layer < 3) {
    if (layer === 0) {
      rect(0, 0, 2048, 1080, grad(0, 720, '#040616', '#131339', '#205064', '#49b7ad', '#121930'));
      glow(1024, 339, 636, '#68ffe668');
      for (let i = 0; i < 680; i++) oval(r(0, 2048), r(10, 570), r(0.5, 2), r(0.5, 2), light + '8c');
      for (let i = 0; i < 72; i++) oval(r(0, 2048), r(38, 231), r(40, 325), r(1, 6), '#70d8dd15', -0.033);
      for (let i = 0; i < 14; i++)
        ridge(i * 160, 641, r(240, 371), r(110, 240), grad(418, 620, '#15214590', '#367886'));
      for (let i = 0; i < 17; i++) pagoda(i * 134, 602 + r(-9, 49), r(0.19, 0.46), '#143044');
      // A second city is reflected above the viewer, with no shore between.
      c.save();
      c.scale(1, -1);
      for (let j = 0; j < 16; j++) pagoda(j * 138, -82, r(0.32, 1.07), night);
      c.restore();
      rect(0, 0, 2048, 104, grad(0, 104, night, '#040616ed', '#04061600'));
      c.save();
      c.translate(1024, 345);
      for (let i = 0; i < 13; i++) {
        c.rotate((Math.PI * 2) / 13);
        shape('M-75 -71Q-143 -195 -18 -251L-48 -203Q-69 -131 51 -102Z', '#0b1830bf');
        shape('M-77 -122Q-103 -175 -43 -228', '#65eed44f', 2);
      }
      for (const radius of [166, 183, 198]) {
        c.beginPath();
        c.arc(0, 0, radius, 0, Math.PI * 2);
        c.strokeStyle = light + '98';
        c.lineWidth = radius === 183 ? 3 : 1;
        c.stroke();
      }
      oval(0, 0, 155, 155, night);
      for (let i = 0; i < 65; i++) {
        c.rotate((Math.PI * 2) / 65);
        shape('M-4 -153L0 -137L3 -153Z', '#5fcaba83');
      }
      glow(0, 0, 152, '#d9358091');
      shape('M-140 -4Q-10 -139 140 -4Q0 114 -140 -4Z', grad(-80, 57, '#e73d6c', '#ffe49e', '#ff6884'));
      oval(0, -8, 52, 58, '#842546');
      oval(0, -8, 44, 56, night);
      oval(0, -8, 10, 48, light);
      oval(-19, -26, 8, 8, '#fff8e1');
      shape('M-140 -4 Q0 -164 140 -4', '#ff9790', 3);
      if (brokenBell) {
        // The crack in the bronze carries into the reflected sky.
        for (const fracture of [
          'M-109 -179L-71 -87 -87 -56 -48 -26 -27 24',
          'M-86 -58L-133 -43 -162 -74',
          'M49 37L78 60 66 94 130 164',
          'M69 89L128 116 141 101',
        ]) {
          shape(fracture, night, 8);
          shape(fracture, light, 1.7);
        }
      }
      c.restore();
      rect(0, 595, 2048, 134, grad(595, 707, '#61dbc0b2', '#132e40', night));
      for (let i = 0; i < 280; i++) oval(r(0, 2048), r(597, 659), r(5, 114), r(0.3, 2.8), light + '5a');
    } else if (layer === 1) {
      for (const side of [1, -1]) {
        c.save();
        if (side < 0) {
          c.translate(2048, 0);
          c.scale(-1, 1);
        }
        for (let i = 0; i < 3; i++) {
          const x = 73 + i * 158;
          shape('M' + x + ' 680q-149 -280 18 -432t-49 -262l68 9q184 114 11 303t81 382Z', night);
          shape('M' + (x + 100) + ' 597q-164 -212 -7 -354t-52 -264', '#276377', 5);
        }
        shape('M0 148Q468 140 771 330Q529 238 261 302L0 469Z', night);
        for (let j = 0; j < 28; j++) {
          const x = 200 + j * 17;
          const y = 270 + Math.sin(j * 1.3) * 47 + j;
          shape('M' + x + ' ' + y + 'q-47 96 14 ' + (110 + 30 * Math.sin(j)), night, r(2, 7));
        }
        for (const [x, y] of [
          [321, 296],
          [582, 322],
          [677, 367],
          [169, 395],
        ]) {
          oval(x, y, 19, 10, light);
          oval(x, y, 6, 10, night);
          glow(x, y, 33, '#36fece72');
        }
        c.restore();
      }
    } else {
      rect(0, 655, 2048, 425, grad(655, 1040, '#152f48', '#0f1534', '#040719'));
      for (let i = 0; i < 700; i++) {
        const y = r(657, 980);
        const x = r(0, 2048);
        oval(x, y, r(8, 79), r(0.4, 2.4), Math.abs(x - 1024) < 110 ? '#ff799538' : '#63e7eb22');
      }
      for (const x of [445, 1603]) glow(x, 532, 259, '#65fbd841');
      for (let j = -1; j <= 1; j += 2) {
        c.save();
        c.translate(1024, 692);
        c.scale(j, 1);
        shape('M264 0H1134V25H279Z M323 -63H1096V-55H323Z', night);
        for (let i = 0; i < 9; i++) rect(342 + i * 92, -65, 12, 68, night);
        c.restore();
      }
    }
    c.restore();
    return;
  }
  if (biome === 'vermilion' && layer <= 1) {
    if (layer === 0) {
      rect(0, 0, 2048, 1080, grad(0, 710, '#100f28', '#46244c', '#df5250', '#ffbc76'));
      glow(1024, 332, 456, '#f34135bb');
      oval(1024, 332, 184, 184, '#ffb96b');
      oval(1024, 321, 169, 169, '#33192c');
      for (let i = 0; i < 29; i++)
        oval(r(300, 1800), r(230, 535), r(160, 420), r(0.7, 5), '#ffb48035', -0.028);
      for (let i = 0; i < 10; i++)
        ridge(220 * i, 680, r(130, 372), r(160, 354), grad(330, 700, '#441b3fab', '#aa3948'));
      for (let i = 0; i < 15; i++) {
        const x = i * 154;
        pagoda(x, 542 + r(-22, 135), r(0.28, 0.65), peak);
      }
      rect(0, 529, 2048, 208, grad(529, 665, '#ff876800', '#e45242', '#733143'));
    } else {
      // The high court is open to the sky. Clerks appear as tiny silhouettes on the galleries.
      for (const side of [1, -1]) {
        c.save();
        if (side < 0) {
          c.translate(2048, 0);
          c.scale(-1, 1);
        }
        for (let i = 0; i < 3; i++) {
          const x = 424 + 121 * i,
            y = 478 + i * 49;
          rect(0, y, x + 50, 76, night);
          shape(`M0 ${y}h${x}l86 -46 -17 43 -76 39 H0Z`, base);
          shape(`M0 ${y}h${x}l86 -46`, light, 3);
          for (let j = 0; j < 12; j++) rect(x - 16 - j * 35, y + 14, 5, 26, '#ff8755');
        }
        rect(0, 0, 752, 106, night);
        shape('M0 105H685L892 0H0Z', base);
        for (const x of [207, 689]) {
          rect(x - 49, 8, 98, 662, grad(8, 665, night, '#7b192a', base));
          rect(x - 33, 100, 7, 509, '#e14c39');
          for (const y of [114, 143, 518, 546, 595]) rect(x - 52, y, 104, 6, '#d78d47');
          shape(`M${x - 148} 85l148 127 149 -127 -31 0 -118 72 -119 -72Z`, night);
          lamp(x + 81, 221, 0.75);
        }
        for (const [x, length] of [
          [284, 201],
          [536, 311],
          [615, 248],
          [799, 154],
        ]) {
          shape(`M${x} 0h58v${length}l-26 -19 -32 29Z`, '#ad2235');
          rect(x + 5, 0, 3, length - 11, '#ee9259');
          rect(x + 50, 0, 2, length - 12, '#ee9259');
          for (let i = 0; i < 3; i++)
            shape(`M${x + 16} ${length - 45 - 36 * i}l13 -16 13 16 -13 16Z`, '#ffc06d', 2);
        }
        for (let i = 0; i < 4; i++) {
          const x = 782 + i * 48;
          oval(x, 563, 9, 11, night);
          shape(`M${x - 17} 557l18 -13 17 13Z M${x - 22} 627q0 -62 22 -56q22 -6 22 56Z`, night);
        }
        c.restore();
      }
      // The sect seal appears to be watching the duel.
      c.save();
      c.translate(1024, 333);
      for (const size of [86, 98]) {
        shape(`M0 ${-size} L${size} 0 0 ${size} ${-size} 0Z`, '#ff825d', 2);
      }
      shape('M-74 0Q0 -63 74 0Q0 63 -74 0Z', '#ffb061');
      oval(0, 0, 19, 28, night);
      oval(0, 0, 4, 19, light);
      c.restore();
    }
    c.restore();
    return;
  }
  if (biome === 'tidefall' && layer !== 3) {
    if (layer === 0) {
      rect(0, 0, 2048, 1080, grad(0, 530, '#101432', '#4c5080', '#de8888', '#ffd39d'));
      glow(1095, 362, 400, '#ffa562a1');
      oval(1095, 362, 186, 186, '#ffe9be');
      for (let i = 0; i < 84; i++)
        oval(r(0, 2048), r(177, 455), r(30, 330), r(0.5, 7), i % 2 ? '#ffd3a72b' : '#48407124', -0.035);
      for (let i = 0; i < 11; i++)
        ridge(210 * i, 559, r(120, 343), r(40, 142), grad(406, 552, '#6246759f', '#493e6587'));
      for (let i = 0; i < 8; i++) {
        const x = r(790, 1171),
          y = r(217, 332);
        shape('M' + x + ' ' + y + ' q-12 -14 -27 -9 q17 -9 27 4 q11 -14 20 -10 q-11 4 -20 15', peak);
      }
      rect(0, 520, 2048, 560, grad(520, 682, '#a27a8b', '#2e546b', '#13293d'));
      for (let i = 0; i < 970; i++) oval(r(0, 2048), r(521, 690), r(3, 89), r(0.4, 2.1), light + '39');
      for (let i = 0; i < 170; i++) oval(r(983, 1204), r(520, 660), r(20, 123), r(0.5, 2), light + 'ad');
    }
    if (layer === 1) {
      // Junk sails, bamboo battens, rigging and lantern reflections.
      function junk(x: number, y: number, k: number) {
        c.save();
        c.translate(x, y);
        c.scale(k, k);
        shape('M-186 -46 Q-61 -16 125 -51 L168 -85 153 -9 111 0 -152 0Z', '#161c37');
        shape('M-175 -39 Q-20 -15 144 -50', red, 4);
        for (const [u, v] of [
          [-100, 0.58],
          [-20, 1],
          [75, 0.77],
        ]) {
          c.save();
          c.translate(u, -35);
          c.scale(v, v);
          rect(-4, -279, 7, 280, night);
          shape('M-4 -270 L-58 -283 -93 -273 -56 -267 -4 -254Z', '#8c2640');
          shape('M-135 -6 L0 -259 114 -10', night, 2.2);
          shape(
            'M-16 -241 Q80 -195 59 -29 L-67 -24 Q-87 -118 -16 -241Z',
            grad(-243, -28, '#b95553', '#702a49', '#28213c'),
          );
          for (let j = 0; j < 8; j++) {
            const v = j / 8;
            shape(
              'M' +
                (-18 - 56 * Math.sin(v * 1.8)) +
                ' ' +
                (-237 + j * 29) +
                ' l' +
                (13 + 125 * Math.sin(v * 1.94)) +
                ' -7',
              night,
              3,
            );
          }
          rect(-3, -239, 4, 225, night);
          c.restore();
        }
        for (let i = -5; i <= 5; i++) {
          glow(24 * i, -22, 11, '#ff853896');
          oval(24 * i, -22, 3, 4, light);
        }
        for (let j = 0; j < 19; j++) oval(r(-77, 77), r(4, 41), r(20, 131), 1.3, night + '80');
        c.restore();
      }
      junk(1470, 558, 1.26);
      junk(774, 539, 0.6);
      junk(1854, 592, 0.72);
      junk(310, 573, 1.6);
      for (let j = 0; j < 9; j++) {
        const x = 117 + j * 234;
        rect(x, 552, 12, 106, base);
        shape('M' + x + ' 567 q117 110 234 0', base, 6);
        rect(x - 5, 551, 23, 10, night);
      }
    }
    if (layer === 2) {
      rect(0, 651, 2048, 430, grad(651, 925, '#45354a', '#132436', night));
      for (let i = 0; i < 11; i++) {
        const y = 651 + i * 20 + i * i * 3;
        rect(0, y, 2048, 4, night);
        rect(0, y + 4, 2048, 2, '#f4bf8f77');
        for (let j = 0; j < 50; j++) oval(r(0, 2048), y + r(2, 19), r(15, 110), 1.15, '#f1a78324');
        for (let j = 0; j < 5; j++) rect(j * 535 + 100 * (i % 3), y, 5, 21 + i * 6, night);
      }
      for (let j = 0; j < 2; j++) {
        c.save();
        if (j) {
          c.translate(2048, 0);
          c.scale(-1, 1);
        }
        shape('M0 0 H196 L249 712 H72Z', night);
        shape('M-32 76 L617 38 581 91 100 147Z', base);
        shape('M549 58 L178 223 160 182Z', night);
        shape('M144 84 Q312 289 654 72 M120 52 L514 0 M210 312 L440 0', night, 5);
        for (let i = 0; i < 13; i++)
          shape('M62 ' + (370 + 9 * i) + ' l156 -32', i % 2 ? '#996450' : '#382843', 9);
        lamp(543, 219, 1.35);
        lamp(393, 262, 0.86);
        lamp(288, 176, 0.7);
        c.restore();
      }
    }
    c.restore();
    return;
  }
  if (layer === 0) {
    rect(0, 0, 2048, 1080, grad(0, 700, night, haze, light));
    for (let i = 0; i < 400; i++) oval(r(0, 2048), r(0, 335), r(0.3, 1.7), 1, light + '88');
    glow(942, 287, 372, light + 'b0');
    oval(942, 287, 100, 100, light);
    for (let i = 0; i < 110; i++) oval(r(0, 2048), r(210, 510), r(24, 300), r(1, 9), light + '17', -0.035);
    for (let i = 0; i < 13; i++)
      ridge(
        i * 180,
        644,
        r(155, 370),
        r(205, 366) + (i === 2 ? 72 : 0),
        grad(220, 640, peak + '9c', haze + '08'),
      );
    for (let i = 0; i < 8; i++)
      ridge(i * 295, 650, r(210, 370), r(160, 276), grad(340, 620, peak, haze + '3d'));
    // A flock arcs away from the moon.
    for (let i = 0; i < 10; i++) {
      c.save();
      c.translate(807 + i * 23, 259 + Math.sin(0.62 * i) * 27 + r(-14, 14));
      c.rotate(r(-0.5, 0.3));
      const k = r(0.29, 0.83);
      c.scale(k, k);
      shape('M-19 -6Q-6 -7 0 1Q7 -9 19 -5Q7 -5 0 6Q-4 -2 -19 -6', base);
      c.restore();
    }
  }
  if (layer === 1) {
    for (const [x, y, k] of [
      [573, 443, 0.44],
      [1146, 427, 0.82],
      [1215, 454, 0.37],
      [1476, 419, 0.51],
    ]) {
      pagoda(x, y, k, peak);
      ridge(x, 657, 224, 676 - y, grad(y - 24, 655, peak, haze));
    }
    for (let i = 0; i < 83; i++) {
      const x = r(0, 2048),
        y = 512 + Math.cos(x * 0.009) * 43;
      const h = r(12, 62);
      shape('M' + x + ' ' + y + 'l-1 ' + -h + 'l13 ' + h + 'Z', peak + 'ab');
    }
    rect(0, 490, 2048, 300, grad(490, 687, haze + '00', haze, base));
    for (let i = 0; i < 280; i++) oval(r(0, 2048), r(498, 670), r(3, 119), r(0.4, 2.1), light + '33');
    for (const s of [-1, 1]) {
      c.save();
      if (s < 0) {
        c.translate(2048, 0);
        c.scale(-1, 1);
      }
      ridge(140, 678, 547, 400, grad(286, 667, night, peak + '55'));
      for (let i = 0; i < 38; i++) {
        const x = r(0, 622),
          h = r(140, 515) * (1 - x / 817);
        c.save();
        c.translate(x, 653);
        c.rotate(r(-0.17, 0.2));
        rect(-4, -h, 8, h, base + 'aa');
        for (let j = 0; j < 38; j++)
          oval(r(-46, 46), r(-h, -h * 0.48), r(12, 45), r(1, 4), base + '99', r(-1.5, 1.5));
        c.restore();
      }
      c.restore();
    }
    if (biome === 'hollow_bell') {
      // Bronze bells hung from a timber gallery. Echoes in the mist have too many fingers.
      rect(0, 0, 2048, 103, night);
      rect(0, 100, 2048, 8, '#ad6b50');
      for (const x of [184, 640, 1408, 1864]) {
        rect(x - 24, 80, 48, 610, grad(80, 634, night, '#632b32', base));
        for (const y of [133, 151, 533, 581]) rect(x - 29, y, 58, 6, '#b88159');
        shape('M' + (x - 139) + ' 105 l139 91 139 -91 -52 0 -87 48 -87 -48Z', base);
        lamp(x + 77, 215, 0.7);
        lamp(x - 77, 245, 0.5);
      }
      for (const [x, y, k] of [
        [1024, 357, 1.16],
        [444, 245, 0.5],
        [1604, 245, 0.5],
        [820, 225, 0.39],
        [1228, 225, 0.39],
      ]) {
        c.save();
        c.translate(x, y);
        c.scale(k, k);
        glow(0, 32, 213, '#ffba6677');
        rect(-6, -500, 12, 398, night);
        oval(0, -100, 28, 32, base);
        shape(
          'M-119 57 Q-97 36 -90 -43 Q-82 -110 0 -106 Q82 -110 90 -43 Q97 36 119 57Z',
          grad(-103, 60, night, '#703532', '#402731', night),
        );
        for (const y of [-62, -55, 24, 31, 48]) {
          const w = 101 + y * 0.28;
          shape(`M${-w} ${y}q${w} 23 ${2 * w} 0 q${-w} 30 ${-2 * w} 0`, '#da9662');
        }
        for (let i = -3; i <= 3; i++) oval(24 * i, -18 - i * i * 0.8, 4, 4, '#d88e60');
        oval(0, 58, 119, 13, night);
        oval(0, 67, 17, 18, base);
        shape('M0 -45L17 -9 0 17 -17 -9Z', '#df935e');
        shape('M0 -37L10 -10 0 10 -10 -10Z', base);
        if (brokenBell && x === 1024) {
          // Fractured lip, detached clapper and remnants on the gallery floor.
          shape(
            'M-38 -98 L4 -62 -21 -45 27 -9 -6 6 43 74 0 83 -40 59 -19 27 -53 9 -8 -11 -44 -39 -11 -60Z',
            night,
          );
          shape('M-38 -98 L4 -62 -21 -45 27 -9 -6 6 43 71', light, 2.6);
          shape(
            'M-94 210L-55 128 -30 159 -4 143 22 203Z M29 198L53 176 111 206Z',
            grad(146, 212, '#e6a45e', base),
          );
          for (let i = 0; i < 19; i++) oval(r(-89, 93), r(73, 182), 2, 5, red, 0.41);
        } else
          for (let i = -2; i <= 2; i++) {
            shape(`M${i * 4} 71 q${i * 15} 120 ${i * 66} 165 q${-i * 58} -22 ${-i * 66} -165`, base + 'bb');
          }
        c.restore();
      }
    }
  }
  if (layer === 2) {
    // Broken balustrade and flagstones. Converging seams put the duelling line at 68%.
    rect(0, 653, 2048, 427, grad(655, 1040, base, night, '#071116'));
    for (let i = 0; i < 6; i++) {
      const y = 656 + 34 * i + 6 * i * i,
        h = 34 + 12 * i;
      for (let j = -7; j < 7; j++) {
        const x = 1024 + (j + (i % 2) * 0.5) * (195 + i * 25),
          dx = (x - 1024) * 0.13,
          w = 192 + i * 25;
        c.save();
        c.translate(x, y);
        shape(
          'M0 0h' + w + 'l' + (dx + 22) + ' ' + (h - 3) + 'h-' + (w + 23) + 'Z',
          grad(0, h, random() > 0.5 ? '#a7c6ac30' : '#acc8b821', '#1429340a'),
        );
        rect(0, 1, w * r(0.32, 1), r(1, 3), light + '43');
        for (let j = 0; j < 24; j++)
          oval(r(0, w), r(0, h), r(2, 64), r(0.4, 2), random() > 0.55 ? '#030b1133' : light + '10');
        c.restore();
      }
    }
    // Mist backlights the fighters against the dark bamboo.
    for (const x of [450, 1598]) glow(x, 550, 236, haze + '9d');
    for (let i = 0; i < 20; i++) {
      const x = i * 112;
      rect(x, 606, 114, 9, base);
      rect(x, 605, 114, 2, haze);
      for (let j = 0; j < 4; j++) rect(x + 28 * j, 615, 5, 38, base);
      rect(x - 10, 584, 20, 74, night);
      rect(x - 15, 588, 30, 6, peak);
      rect(x - 15, 586, 30, 2, light + 'aa');
      oval(x, 575, 8, 12, base);
      oval(x + 3, 570, 3, 5, light + 'aa');
    }
    for (const s of [-1, 1]) {
      c.save();
      if (s < 0) {
        c.translate(2048, 0);
        c.scale(-1, 1);
      }
      // Gnarled maple, hanging paper lanterns and cinnabar canopy.
      c.translate(s > 0 ? 0 : -62, s > 0 ? 0 : -20);
      shape(
        'M0 781Q240 622 126 420Q48 232 198 -30L343 -40Q211 128 189 320Q365 91 712 108Q312 141 226 406Q289 622 390 712L270 690L337 746L172 701Z',
        '#08161b',
      );
      for (let i = 0; i < 33; i++) {
        c.save();
        c.translate(r(125, 300), r(46, 231));
        c.rotate(r(-0.72, 0.26));
        const l = r(150, 570);
        shape('M0 0Q' + l * 0.6 + ' -35 ' + l + ' 0Q' + l * 0.55 + ' -24 0 24Z', '#0c181b');
        for (let j = 0; j < 21; j++) {
          const x = r(36, l),
            y = r(-57, 28);
          oval(x, y, r(18, 61), r(12, 32), random() > 0.61 ? red + 'ab' : '#101d20');
          for (let n = 0; n < 11; n++)
            oval(
              x + r(-50, 50),
              y + r(-25, 43),
              r(3, 17),
              r(1, 6),
              random() > 0.51 ? red : '#70282a',
              r(-1, 1),
            );
        }
        c.restore();
      }
      lamp(313, 340, 1.28);
      lamp(375, 290, 0.84);
      lamp(636, 210, 0.64);
      for (let j = 0; j < 12; j++)
        shape(
          'M' + r(125, 222) + ' 671Q' + r(240, 310) + ' 535 ' + r(130, 192) + ' 337',
          '#b88d5e1f',
          r(1, 5),
        );
      c.restore();
    }
  }
  if (layer === 3) {
    rect(0, 769, 2048, 312, grad(769, 1070, '#050c1300', '#040b10ed'));
    for (const s of [0, 1]) {
      c.save();
      if (s) {
        c.translate(2048, 0);
        c.scale(-1, 1);
      }
      for (let i = 0; i < 750; i++) {
        const x = r(0, 850),
          y = 793 + x * 0.34 + r(-33, 147);
        c.save();
        c.translate(x, y);
        c.rotate(r(-0.58, 1.05));
        shape('M0 0Q5 -60 34 -103Q18 -63 12 1Z', random() > 0.25 ? '#051013' : base);
        if (i % 3 === 0) oval(26, -94, 4, 18, red + 'cf', 0.43);
        c.restore();
      }
      c.restore();
    }
  }
  c.restore();
}

// Painted depth planes surround the animated sprites. Moving the camera
// only a little at impact keeps both the wind-up and the reaction readable.
export class InkStage extends THREE.Group {
  readonly camera = new THREE.OrthographicCamera(-span / 2, span / 2, 3, -3, 0.1, 60);
  private sheets = Array.from({ length: 4 }, (_, i) => {
    const canvas = document.createElement('canvas');
    canvas.width = i === 3 ? 1536 : 2048;
    canvas.height = (canvas.width * 1080) / 2048;
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(),
      new THREE.MeshBasicMaterial({
        map,
        transparent: i !== 0,
        depthWrite: false,
        fog: false,
        toneMapped: false,
      }),
    );
    mesh.renderOrder = i === 3 ? 50 : i - 100;
    this.camera.add(mesh);
    return mesh;
  });
  // Reuse the same cached paintings if WebGL is lost or unavailable.
  drawPlanes(ctx: CanvasRenderingContext2D, front: boolean) {
    const { width, height } = ctx.canvas;
    this.sheets.forEach(({ material, position }, i) => {
      if ((i === 3) !== front) return;
      const offset = (position.x * width) / span;
      ctx.drawImage(
        material.map!.image as HTMLCanvasElement,
        offset - width * 0.045,
        0,
        width * 1.09,
        height,
      );
    });
  }
  private biome?: ArenaBiomeId;
  private brokenBell = false;
  private skyPhase = 1;
  private readonly motes = new THREE.InstancedMesh(
    new THREE.OctahedronGeometry(1),
    new THREE.MeshBasicMaterial({ color: 0xffcf76, toneMapped: false, fog: false }),
    110,
  );
  private marker = new THREE.Object3D();
  private readonly flare = new THREE.PlaneGeometry(1, 1);
  private readonly glint = (() => {
    const surface = document.createElement('canvas');
    surface.width = surface.height = 512;
    const ctx = surface.getContext('2d')!;
    ctx.translate(256, 256);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 189);
    g.addColorStop(0, '#fff');
    g.addColorStop(0.3, '#ffffff4f');
    g.addColorStop(1, '#ffffff00');
    ctx.fillStyle = g;
    ctx.fillRect(-256, -256, 512, 512);
    ctx.fillStyle = '#fff';
    for (let i = 0; i < 32; i++) {
      ctx.rotate(2.39996);
      const length = i % 5 === 0 ? 240 : 80 + 63 * Math.sin(i * 74);
      const start = i % 2 ? 7 : 51;
      ctx.beginPath();
      ctx.moveTo(start, -4);
      ctx.lineTo(length, 0);
      ctx.lineTo(start, 4);
      ctx.fill();
    }
    return new THREE.CanvasTexture(surface);
  })();
  private flashes = Array.from({ length: 5 }, () => {
    const mesh = new THREE.Mesh(
      this.flare,
      new THREE.MeshBasicMaterial({
        map: this.glint,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
        toneMapped: false,
      }),
    );
    mesh.visible = false;
    mesh.renderOrder = 5;
    this.add(mesh);
    return { mesh, life: 0, size: 1 };
  });
  impact(z: number, color: string, size = 1) {
    const flash = this.flashes.find((f) => f.life <= 0) ?? this.flashes[0];
    flash.life = 0.34;
    flash.size = size;
    const mesh = flash.mesh;
    mesh.position.set(0.85, 1.1, z);
    mesh.rotation.set(0, Math.PI / 2, Math.random() * Math.PI, 'YXZ');
    mesh.material.color.set(color).lerp(new THREE.Color(0xffefd3), 0.23);
    mesh.material.opacity = 1;
    mesh.scale.setScalar(0.95 * size);
    mesh.visible = true;
  }
  private pulse = 0;
  private drift = 0;
  constructor() {
    super();
    this.add(this.camera, this.motes);
    this.motes.frustumCulled = false;
    for (let i = 0; i < 110; i++)
      this.motes.setColorAt(i, new THREE.Color(i % 4 === 0 ? 0xff5538 : 0xfff0c5));
    this.visible = false;
  }
  update(
    aspect: number,
    biome: ArenaBiomeId,
    t: number,
    dt: number,
    shake: number,
    focus: number,
    enraged: boolean,
    inspectZ?: number,
    follow = 0,
    brokenBell = false,
    skyPhase = 1,
  ) {
    if (this.biome !== biome || brokenBell !== this.brokenBell || this.skyPhase !== skyPhase) {
      this.skyPhase = skyPhase;
      this.brokenBell = brokenBell;
      this.biome = biome;
      this.sheets.forEach(({ material }, i) => {
        paint(material.map!.image as HTMLCanvasElement, i, biome, brokenBell, skyPhase);
        material.map!.needsUpdate = true;
      });
    }
    for (const f of this.flashes) {
      if (f.life <= 0) continue;
      f.life = Math.max(0, f.life - dt);
      const k = f.life / 0.34;
      f.mesh.visible = f.life > 0;
      f.mesh.material.opacity = k;
      f.mesh.scale.setScalar((1 + 1.4 * (1 - k * k)) * f.size);
    }
    const cam = this.camera;
    const h = span / aspect,
      center = laneZ(0.5);

    this.pulse = THREE.MathUtils.damp(this.pulse, Math.min(1, shake * 7), 13, dt);
    this.drift = THREE.MathUtils.damp(this.drift, focus, 5, dt);
    cam.zoom = inspectZ === undefined ? 1 + this.pulse * 0.052 + follow * 0.11 : Math.min(2.55, h / 3.2);
    cam.top = h / 2;
    cam.bottom = -h / 2;
    cam.updateProjectionMatrix();
    const z = inspectZ ?? center + this.drift + Math.sin(t * 107) * shake * 0.27;
    const height = inspectZ === undefined ? h * 0.18 : 1;
    cam.position.set(14, height + 1.16 + Math.cos(t * 91) * shake * 0.18, z);
    cam.lookAt(0, height, z);
    cam.updateMatrixWorld();
    this.sheets.forEach((mesh, i) => {
      mesh.scale.set(span * 1.09, h, 1);
      if (inspectZ !== undefined) mesh.scale.divideScalar(cam.zoom);
      mesh.position.set(
        (0.024 * i + 0.018) * Math.sin(t * 0.26) + this.drift * i * 0.29,
        -this.pulse * 0.038,
        i === 3 ? -3 : -31 + i,
      );
      mesh.material.color.setHex(enraged ? 0xff8890 : 0xffffff);
    });
    for (let i = 0; i < 110; i++) {
      const u = t * (0.26 + (i % 9) * 0.026),
        leaf = i % 4 === 0,
        d = this.marker;
      d.position.set(
        1.9 * Math.sin(i * 31.72),
        leaf ? 5 - ((i * 1.77 + u) % 5) : 0.22 + ((i * 3.87 + u * 0.38) % 3.56),
        center + 5.6 - ((i * 7.51 + u * 0.64) % 11.2) + 0.16 * Math.cos(u * 3 + i),
      );
      d.rotation.set(i + t * 1.8, i * 13, t + i);
      d.scale.setScalar(0.004 + 0.01 * (0.5 + 0.5 * Math.sin(u * 5 + i)));
      if (leaf) d.scale.set(0.016, 0.022, 0.065);
      d.updateMatrix();
      this.motes.setMatrixAt(i, d.matrix);
    }
    this.motes.instanceMatrix.needsUpdate = true;
  }
  dispose() {
    for (const mesh of this.sheets) {
      mesh.material.map!.dispose();
      mesh.material.dispose();
      mesh.geometry.dispose();
    }
    this.flare.dispose();
    this.glint.dispose();
    this.flashes.forEach((f) => f.mesh.material.dispose());
    this.motes.geometry.dispose();
    this.motes.material.dispose();
    this.motes.dispose();
  }
}
