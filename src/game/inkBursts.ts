import type { MartialArtId } from './types';

type Mark =
  | MartialArtId
  | 'devour'
  | 'abyss'
  | 'breaker'
  | 'lantern'
  | 'trident'
  | 'toll'
  | 'embers'
  | 'deflect'
  | 'warrant'
  | 'silk'
  | 'hook';
const palette: Record<Mark, string> = {
  basic_slash: '#ffde96',
  crescent_sword_qi: '#62facc',
  thunder_palm: '#ffbf38',
  crimson_lotus: '#ff623c',
  shadow_blade: '#a57aff',
  flowing_water: '#62ceff',
  azure_dragon_slash: '#38e9ff',
  jade_frost_needle: '#adfffa',
  venom_mist_palm: '#acfa4f',
  iron_mountain_shoulder: '#ffb057',
  blood_moon_flurry: '#ff375b',
  heavenly_gale_thrust: '#8ef6ed',
  reed_hook: '#73ffd4',
  moon_pin: '#a3faff',
  hollow_gong: '#e1aeff',
  cinder_fan: '#ff9841',
  solstice_thunder_arc: '#ffd061',
  devour: '#ff4747',
  abyss: '#7bffe0',
  breaker: '#49f4e2',
  lantern: '#fa78e1',
  trident: '#88e6ff',
  toll: '#ffbb75',
  embers: '#f35937',
  warrant: '#ff6045',
  silk: '#dda1ff',
  hook: '#ffaf55',
  deflect: '#ffd478',
};
const tau = Math.PI * 2;
type Point = [number, number];

// Ink is painted at 100 units per world metre, on the same clock as hit stop.
// Each cut has its own origin so the follow-through survives a change of target.
export class InkBursts {
  private cuts: { from?: number; mark: Mark; z: number; start: number; duration: number; angle: number }[] =
    [];
  travel(from: number, z: number, start: number, duration: number, mark: MartialArtId) {
    this.cuts.push({ mark, from, z, start, duration, angle: 0 });
  }
  embers(from: number, z: number, start: number, duration: number) {
    this.cuts.push({ mark: 'embers', from, z, start, duration, angle: 0 });
  }
  get active() {
    return this.cuts.length > 0;
  }
  clear() {
    this.cuts.length = 0;
  }
  strike(mark: Mark, z: number, time: number, speed: number, angle = 0) {
    const duration =
      mark === 'azure_dragon_slash' || mark === 'solstice_thunder_arc'
        ? 0.84
        : mark === 'basic_slash'
          ? 0.25
          : 0.57;
    this.cuts.push({ mark, z, start: time, duration: duration / speed, angle });
  }
  draw(c: CanvasRenderingContext2D, time: number, unit: number, origin: (z: number) => Point) {
    for (let i = this.cuts.length - 1; i >= 0; i--) {
      const hit = this.cuts[i],
        t = (time - hit.start) / hit.duration;
      if (t >= 1) {
        this.cuts.splice(i, 1);
        continue;
      }
      if (t < 0) continue;
      const travel = hit.from !== undefined && hit.mark !== 'embers';
      const [x, y] = origin(travel ? hit.from! + (hit.z - hit.from!) * t : hit.z);
      c.save();
      c.translate(x, y);
      c.scale(unit, unit);
      c.rotate(hit.angle * 0.26);
      if (travel && hit.mark !== 'azure_dragon_slash') {
        paintFlight(c, hit.mark, t);
        c.restore();
        continue;
      }
      if (travel) {
        c.globalAlpha = Math.min(1, t * 5);
        c.translate(0, -36 * Math.sin(t * Math.PI));
        c.scale(0.32 + t * 0.68, 0.32 + t * 0.68);
      }
      paint(c, hit.mark, travel ? 0 : t, hit.mark === 'embers' ? (hit.from! - hit.z) * 100 : hit.angle);
      c.restore();
    }
  }
}
function paint(c: CanvasRenderingContext2D, id: Mark, t: number, angle: number) {
  const color = palette[id],
    white = '#fffbe7';
  const r = 1 - (1 - t) ** 3;
  c.globalAlpha *= Math.min(1, (1 - t) * 1.65);
  c.lineCap = 'round';
  c.lineJoin = 'round';
  function path(d: string, fill: string, stroke = '', w = 1) {
    const p = new Path2D(d);
    if (fill) {
      c.fillStyle = fill;
      c.fill(p);
    }
    if (stroke) {
      c.lineWidth = w;
      c.strokeStyle = stroke;
      c.stroke(p);
    }
  }
  function ring(x: number, y: number, radius: number, ratio = 1, width = 2) {
    c.beginPath();
    c.ellipse(x, y, radius, radius * ratio, 0, 0, tau);
    c.strokeStyle = color;
    c.lineWidth = width;
    c.stroke();
  }
  function ray(x: number, y: number, a: number, length: number, width: number) {
    c.save();
    c.translate(x, y);
    c.rotate(a);
    c.scale(length / 100, width);
    path('M0 0 L24 -1 100 0 21 1Z', color);
    path('M0 0 L24 -.45 84 0 23 .45Z', white);
    c.restore();
  }
  function electric(x: number, y: number, a: number, length: number) {
    c.save();
    c.translate(x, y);
    c.rotate(a);
    c.scale(length / 120, length / 120);
    const offset = Math.sin(44 * t + a) * 8;
    const d = `M0 0 L38 ${offset - 9} 32 6 70 ${offset + 3} 63 -14 120 0`;
    path(d, '', color + '99', 8);
    path(d, '', white, 2.5);
    path('M70 0 L83 -15 87 -11 101 -34', '', color, 1.4);
    c.restore();
  }
  const bloom = c.createRadialGradient(0, 0, 0, 0, 0, 86);
  bloom.addColorStop(0, white);
  bloom.addColorStop(0.17, color + 'a8');
  bloom.addColorStop(1, color + '00');
  c.fillStyle = bloom;
  c.fillRect(-86, -86, 172, 172);
  const size = 0.22 + 0.78 * r;
  c.save();
  c.scale(size, size);
  switch (id) {
    case 'warrant':
      c.rotate(0.18 - 0.44 * t);
      for (const s of [58, 67]) path(`M-${s} -${s} h${2 * s}v${2 * s}h-${2 * s}Z`, '', color, 3);
      path('M-42 -32 H44 M-36 -15 H39 M-23 -49 V12 L-45 40 M21 -49 V13 L44 40 M-3 -40 V44', '', white, 5);
      break;
    case 'silk':
      for (let j = -2; j <= 2; j++) {
        c.rotate(0.19);
        path('M-84 42 Q-31 -48 22 4T148 -37', '', color, 2);
        ray(121, -21, 2.87, 245, 1.3);
      }
      break;
    case 'hook':
      c.rotate(t - 0.5);
      path('M-108 44Q-121 -66 108 -39Q-47 -26 -81 35L-38 62Z', color + '94', white, 3);
      break;
    case 'deflect':
      c.rotate(0.75 * t);
      ring(0, 0, 55 + 34 * t, 1, 2);
      for (let j = 0; j < 8; j++) {
        c.rotate(tau / 8);
        path('M0 -24 L-5 -55 0 -91 5 -55Z', color + '6a', white, 1.4);
        ray(0, -23, -Math.PI * 0.5, j % 2 ? 85 : 125, 2);
      }
      break;
    case 'toll':
      for (let i = 0; i < 4; i++) ring(0, 4, 45 + i * 21 + 50 * t, 1 - i * 0.14, 3 - i * 0.6);
      break;
    case 'embers':
      c.translate(0, 97);
      for (let i = 0; i < 76; i++) {
        const u = i / 75;
        const x = -angle * (1 - u),
          y = 7 * Math.cos(i * 24) - Math.abs(Math.sin(i * 29)) * 65 * t;
        ray(x, y, -1.06, 6 + 21 * Math.sin(7 * u + t * 3) ** 2, 1.9);
      }
      ray(-angle, 0, 0, angle, 3);
      break;
    case 'crimson_lotus':
      c.translate(0, 42);
      for (let i = -4; i <= 4; i++) {
        c.save();
        c.rotate(i * (0.23 + 0.15 * t) + 0.74 * t - 0.18);
        c.scale(1, 1.2 - 0.09 * Math.abs(i));
        path('M0 0 Q-48 -43 0 -126 Q40 -55 0 0', '#cf173976', color, 2);
        path('M0 0 Q-24 -53 0 -103 Q-5 -44 0 0', '#ffda58', white);
        c.restore();
      }
      ring(0, 6, 117, 0.12, 3);
      break;
    case 'shadow_blade':
      c.rotate(angle ? -0.8 : 0.8);
      path('M-169 -6 Q-53 7 145 -19 L91 -6 183 -9 Q27 23 -169 -6', '#211038da', color, 2);
      ray(-182, 0, 0, 368, 4);
      ray(132, -12, Math.PI, 218, 1.6);
      break;
    case 'blood_moon_flurry':
      c.rotate(angle + 2 * t);
      path('M-92 -26 A100 100 0 1 0 94 -24 Q-7 137 -92 -26', '#f51c52ab', color, 3);
      ray(-149, -78, 0.46, 346, 4);
      ray(114, 94, -2.6, 218, 2);
      break;
    case 'flowing_water':
      for (let i = 0; i < 3; i++) {
        const y = 76 - (i + 1) * 52 * t;
        ring(0, y, 76 + 12 * i, 0.19, 3);
        ray(88 * Math.sin(7 * t + i * 2), y + 16 * Math.cos(7 * t + i * 2), -1.7, 30, 4);
      }
      ring(0, -5, 104, 1.08, 1.6);
      break;
    case 'azure_dragon_slash':
      // A serpentine crest curls up out of the blade's wake.
      c.translate(-22, 70 - 86 * t);
      c.rotate(-0.34 * t);
      path(
        'M-222 56 C-80 146 112 44 -48 0 C-202 -30 -44 -154 32 -104 C-45 -116 -80 -57 -14 -38 C155 17 -9 185 -222 56',
        '#0986aa91',
        color,
        3,
      );
      path('M-197 68 C-32 143 87 19 -40 -17 Q-159 -68 -21 -113', '', white, 3);
      path(
        'M-3 -99 L-71 -153 -4 -132 -24 -170 30 -125 68 -106 112 -105 86 -80 54 -82 80 -58 33 -69 0 -56 12 -82 -27 -71Z',
        '#115473',
        color,
        3,
      );
      path('M11 -113 L54 -96 34 -95Z M83 -90 L73 -72 68 -91Z', '#ffe794', white, 2);
      path('M70 -89 Q162 -112 124 -145 M72 -91 Q173 -81 145 -44', '', white, 1.5);
      break;
    case 'devour':
      c.rotate(-t*.45);
      for (let i=0;i<24;i++){
        c.rotate(tau/24);
        c.save();c.translate(0,-154+104*Math.sin(t*Math.PI));
        path('M-18 -11 L2 63 16 -10Z','#fae0bcdd',color,2);
        c.restore();
      }
      ring(0,0,155-t*88,.93,4);
      break;
    case 'abyss':
      c.rotate(-t * 0.87);
      for (let i = 0; i < 7; i++) {
        c.rotate(tau / 7);
        path('M-10 -10 Q-74 -84 12 -128 Q-42 -74 21 -12Z', '#542266ac', color, 1.7);
        ray(0, -36, -1.2, 46, 3);
      }
      path('M-63 0Q0 -51 63 0Q0 51 -63 0Z', color, white, 2);
      path('M0 -27Q25 0 0 27Q-25 0 0 -27', '#300c31');
      break;
    case 'reed_hook':
      c.rotate(-1.1 * t);
      path('M-137 70 Q131 153 76 -102 L51 -46 70 -56 Q92 102 -137 70', color, white, 2);
      path('M-145 49 Q69 149 55 -22', '', white, 2);
      break;
    case 'moon_pin':
      c.rotate(0.6 * t);
      for (let i = 0; i < 6; i++) {
        c.rotate(tau / 6);
        path('M0 0L-5 -61 0 -126 5 -61Z', color, white, 1);
        path('M0 -80 Q54 -80 70 -40', '', white, 1.5);
      }
      break;
    case 'hollow_gong':
      for (let i = 0; i < 4; i++) ring(i * 23 - 36 + 45 * t, 0, 26 + i * 17 + 42 * t, 1.65, 5 - i);
      break;
    case 'cinder_fan':
      c.rotate(t * 1.5);
      for (let i = 0; i < 9; i++) {
        c.rotate(tau / 9);
        path('M0 -6 Q-31 -39 13 -104 Q9 -57 24 -68 Q21 -19 0 -6', '#ed432583', color, 2);
        ray(0, -44, -1.3, 32, 3);
      }
      break;
    case 'solstice_thunder_arc':
      c.rotate(0.9 * t);
      ring(0, 0, 107, 1, 3);
      ring(0, 0, 117);
      for (let i = 0; i < 12; i++) {
        c.rotate(tau / 12);
        path('M-6 -104 L0 -151 6 -104 0 -88Z', color + 'cc', white, 1);
        if (i % 3 === 0) electric(0, 0, 0, 110);
      }
      break;
    case 'thunder_palm':
      electric(0, 0, -1.86, 278);
      electric(0, 0, -0.98, 190);
      for (let i = 0; i < 6; i++) electric(0, 0, (i * tau) / 6 + t * 0.6, 60 + i * 10);
      break;
    case 'jade_frost_needle':
      c.rotate(0.3 * t);
      for (let i = 0; i < 6; i++) {
        c.rotate(tau / 6);
        path('M0 0 L-8 -21 0 -125 8 -21Z', '#91ebffb9', white, 1.5);
        path('M-24 -82 L0 -59 24 -82 M-16 -53 L0 -38 16 -53', '', color, 3);
      }
      break;
    case 'venom_mist_palm':
    case 'lantern':
      for (let i = 0; i < 17; i++) {
        const x = 90 * Math.sin(i * 5 + t),
          y = 50 * Math.cos(i * 8) - 80 * t + 30;
        ring(x, y, 4 + (i % 4) * 3, 1, 1.7);
        c.fillStyle = color + '2f';
        c.beginPath();
        c.arc(x, y, 20 + 9 * Math.sin(i), 0, tau);
        c.fill();
      }
      break;
    case 'iron_mountain_shoulder':
      c.translate(0, 78);
      ring(0, 0, 145, 0.15, 4);
      for (let i = -4; i <= 4; i++) {
        const h = 62 + 45 * Math.sin(i * 9);
        c.save();
        c.translate(i * 26, -45 * t);
        c.rotate(i * 0.18);
        path(`M-14 0 L-17 -37 3 -${h} 14 -30 10 0Z`, '#623e31', color, 2);
        path(`M-14 0 L3 -${h} 0 -13Z`, color);
        c.restore();
      }
      break;
    case 'breaker':
      c.translate(0, 62 - 46 * t);
      path(
        'M154 56 Q54 5 51 -74 C39 -194 -113 -157 -119 -74 C-81 -122 -39 -61 -92 -24 Q-146 2 -166 55 Q-99 29 -54 46 Q8 74 54 23Z',
        '#0f9ab784',
        color,
        4,
      );
      path(
        'M-112 -77 Q-61 -156 1 -94 L-23 -99 Q21 -61 -14 -19 Q1 -77 -50 -74 L-38 -63 Q-84 -90 -112 -77',
        '#eefffa',
      );
      break;
    case 'heavenly_gale_thrust':
    case 'trident':
      for (let i = -1; i <= 1; i++)
        ray(
          id === 'trident' ? 161 : -242,
          i * 21,
          id === 'trident' ? Math.PI : 0,
          314 - 22 * Math.abs(i),
          4,
        );
      for (let i = 0; i < 3; i++) ring(-95 + i * 65, 0, 17, 0.8 + i * 1.2);
      break;
    case 'crescent_sword_qi':
      c.rotate(-0.45 + 0.67 * t);
      path('M-49 -142 Q161 0 -49 142 Q72 0 -49 -142', color + 'a1', white, 3);
      break;
    case 'basic_slash':
      ray(-107, 55, -0.49, 231, 2);
      break;
  }
  c.restore();
  for (let i = 0; i < (id === 'basic_slash' ? 7 : 23); i++) {
    const a = i * 2.4 + 0.15 * t,
      d = (52 + ((i * 47) % 100)) * r;
    ray(Math.cos(a) * d, Math.sin(a) * d + 32 * t * t, a, (8 + (i % 6) * 5) * (1 - t), 1 + (i % 3) * 0.55);
  }
}
// Travel is timed to the last contact of the cast. Trails contract as the
// needles converge, while the gale leaves expanding pressure rings behind.
function paintFlight(c: CanvasRenderingContext2D, mark: Mark, t: number) {
  const tint = palette[mark];
  const white = '#f3fff8';
  c.save();
  c.translate(0, -34 + 12 * t);
  c.lineJoin = 'round';
  c.shadowColor = tint;
  c.shadowBlur = 9;
  const blade = (d: string, fill = tint) => {
    c.fillStyle = fill;
    c.fill(new Path2D(d));
  };
  if (mark === 'moon_pin') {
    blade('M-190 0Q-127 -45 -75 -9T25 0Q-42 27 -76 -6T-190 0');
    blade('M-96 0 L-17 -4 40 0 -17 4Z', white);
  } else if (mark === 'cinder_fan') {
    for (let j = -1; j <= 1; j++) {
      c.save();
      c.translate(-Math.abs(j) * 18, j * 52 * Math.sin(Math.PI * t));
      c.rotate(j * 0.38 * Math.cos(Math.PI * t));
      blade('M-97 -9Q-66 -5 -51 -21Q10 -24 20 0Q-8 29 -97 -9');
      blade('M-65 0Q-11 -18 17 0Q-11 16 -65 0', white);
      c.restore();
    }
  } else if (mark === 'jade_frost_needle') {
    for (const i of [-2, 2, -1, 1, 0]) {
      c.save();
      c.translate(-Math.abs(i) * 19, i * (22 - 19 * t));
      c.rotate(-i * 0.066);
      blade('M-130 0L-25 -4L24 0L-25 4Z', tint + '72');
      blade('M-53 0L-18 -5L26 0L-19 5Z');
      blade('M-53 0L-18 -4L26 0Z', white);
      c.restore();
    }
  } else if (mark === 'crescent_sword_qi') {
    c.rotate(0.44 - 0.8 * t);
    c.scale(0.62 + 0.45 * t, 0.62 + 0.45 * t);
    blade('M-99 -104 Q121 -16 -91 111 Q66 -12 -99 -104Z', tint + '65');
    blade('M-73 -95 Q114 -6 -74 101 Q87 -9 -73 -95Z', white);
    blade('M-108 -85 Q70 0 -91 101 Q47 5 -108 -85Z');
    blade('M-134 -35 Q-18 -25 0 0 Q-26 -17 -134 -35Z');
  } else {
    for (let i = 0; i < 3; i++) {
      const phase = (t * 1.8 + i / 3) % 1;
      c.beginPath();
      c.ellipse(-140 * phase, 0, 5 + phase * 12, 12 + phase * 37, -0.18, 0, tau);
      c.strokeStyle = tint;
      c.globalAlpha = 1 - phase;
      c.lineWidth = 4 * (1 - phase);
      c.stroke();
    }
    c.globalAlpha = 1;
    blade('M-192 0L-28 -7L-58 -23L44 0L-58 23L-28 7Z');
    blade('M-195 0L-12 -4L37 0L-12 4Z', white);
  }
  c.restore();
}
