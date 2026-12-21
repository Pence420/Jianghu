import { memo, useLayoutEffect, useRef } from 'react';
import { ALL_MARTIAL_ARTS } from '../game/data';
import { drawFighter } from '../game/spriteArt';
import { samplePose } from '../game/spriteMotion';
import type { MartialArtId } from '../game/types';

// Each print shows the actual fighter at a signature frame of the technique.
// Paint once per mounted card, independent of the combat animation clock.
const plates: Record<MartialArtId, [string, string, number, number, number]> = {
  basic_slash: ['#496171', '#fbd491', 0.45, 98, 181],
  crescent_sword_qi: ['#12545b', '#84f7d7', 0.52, 85, 184],
  thunder_palm: ['#46345d', '#ffc353', 0.49, 94, 187],
  crimson_lotus: ['#791837', '#ff7247', 0.31, 108, 182],
  shadow_blade: ['#332265', '#cf8dfa', 0.32, 115, 162],
  flowing_water: ['#154677', '#74e6ff', 0.52, 144, 207],
  azure_dragon_slash: ['#133960', '#27dfde', 0.49, 91, 213],
  jade_frost_needle: ['#135962', '#c3fffa', 0.53, 82, 204],
  venom_mist_palm: ['#194231', '#a3ec43', 0.52, 91, 174],
  iron_mountain_shoulder: ['#613630', '#ffc269', 0.53, 102, 175],
  blood_moon_flurry: ['#71162d', '#ff5543', 0.51, 83, 175],
  heavenly_gale_thrust: ['#1b4562', '#c5fdea', 0.53, 73, 186],
  reed_hook: ['#16493c', '#85ffd9', 0.46, 119, 196],
  cinder_fan: ['#702a24', '#ffa451', 0.49, 85, 191],
  moon_pin: ['#26446c', '#baffff', 0.46, 102, 202],
  hollow_gong: ['#49315f', '#dbabff', 0.46, 100, 195],
  solstice_thunder_arc: ['#5d2f48', '#ffe071', 0.25, 90, 203],
};
export const pigment = (id: MartialArtId) => plates[id][1];
export const ScrollArt = memo(function ScrollArt({ id }: { id: MartialArtId }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const c = ref.current!.getContext('2d')!;
    const [night, light, t, x, y] = plates[id];
    const art = ALL_MARTIAL_ARTS[id];
    const seed = Object.keys(plates).indexOf(id) + 1;
    let state = seed * 3311;
    const rand = () => (state = (state * 16807) % 2147483647) / 2147483647;
    const path = (d: string, fill: string, stroke = '', width = 1) => {
      const shape = new Path2D(d);
      if (fill) {
        c.fillStyle = fill;
        c.fill(shape);
      }
      if (stroke) {
        c.lineWidth = width;
        c.strokeStyle = stroke;
        c.stroke(shape);
      }
    };
    const circle = (x: number, y: number, r: number, color: string) => {
      c.beginPath();
      c.arc(x, y, r, 0, Math.PI * 2);
      c.fillStyle = color;
      c.fill();
    };
    c.save();
    c.scale(2, 2);
    const sky = c.createLinearGradient(0, 0, 0, 186);
    sky.addColorStop(0, '#0a1022');
    sky.addColorStop(0.45, night);
    sky.addColorStop(1, light);
    c.fillStyle = sky;
    c.fillRect(0, 0, 320, 200);
    const mx = id === 'blood_moon_flurry' ? 210 : seed % 2 ? 205 : 108;
    circle(mx, 76, 63, light + '28');
    circle(mx, 76, 55, light);
    circle(mx, 76, 51, id === 'blood_moon_flurry' ? '#ce1f20' : '#fff0c6');
    for (let i = 0; i < 23; i++) {
      const a = rand() * 300,
        b = rand() * 125;
      path(`M${a} ${b} q35 -6 78 -3 l-39 2 14 1Z`, i % 3 ? night + '37' : '#ffecd644');
    }
    for (let j = 0; j < 3; j++) {
      c.globalAlpha = 0.48 + 0.22 * j;
      for (let i = -1; i < 9; i++) {
        const a = i * 51 + rand() * 37,
          b = 40 + rand() * 66 + j * 32;
        path(
          `M${a - 58} 200 L${a - 19} ${b + 24} l13 -9 6 -15 7 6 6 26 9 6 26 98Z`,
          j === 0 ? night : '#0d1826',
        );
      }
    }
    c.globalAlpha = 1;
    for (const edge of [0, 320]) {
      c.save();
      c.translate(edge, 0);
      c.scale(edge ? -1 : 1, 1);
      const wood = '#0a111c';
      path('M0 201 L0 0 64 0 27 17 13 65 21 121 12 177 50 201Z', wood);
      for (let k = 0; k < 20; k++) {
        const a = rand() * 62,
          b = rand() * 27;
        path(`M${a} ${b} q18 -8 27 19 q-23 -8 -27 -19`, k % 4 ? wood : night);
      }
      c.restore();
    }
    const pose = samplePose('player', 'jian', art.animationClip, t, 1.6);
    const fig = (dx: number, dy: number, opacity: number) => {
      c.save();
      c.globalAlpha = opacity;
      c.translate(x + dx, y + dy);
      c.scale(0.94, 0.94);
      drawFighter(c, 'player', 'jian', pose, 1.6, false);
      c.restore();
    };
    if (id === 'shadow_blade') {
      fig(-66, -14, 0.27);
      fig(-35, -8, 0.52);
    }
    fig(0, 0, 1);
    c.save();
    c.globalCompositeOperation = 'lighter';
    c.shadowBlur = 13;
    c.shadowColor = light;
    const arc = (a: number, b: number, deg: number, size: number) => {
      c.save();
      c.translate(a, b);
      c.rotate(deg);
      c.scale(size, size);
      path('M-140 12 Q-21 -57 141 6 Q-9 -37 -140 12', light + 'c4');
      path('M-132 13 Q-18 -44 119 1 M-111 -5 Q-17 -44 85 -14', '', '#fff5d6', 1.2);
      c.restore();
    };
    switch (id) {
      case 'reed_hook':
        path('M92 155 Q312 181 253 36 Q333 176 92 155', light);
        arc(196, 110, -0.51, 0.81);
        break;
      case 'moon_pin':
        path('M145 71L315 38 180 74 298 101Z', light);
        path('M300 42 Q235 151 99 68', '', light, 1.6);
        break;
      case 'cinder_fan':
        for (let j = -3; j <= 3; j++) arc(222, 92 + j * 18, j * 0.19, 0.48);
        break;
      case 'hollow_gong':
        for (let j = 0; j < 4; j++) {
          c.beginPath();
          c.ellipse(191 + j * 24, 96, 16 + j * 4, 33 + 16 * j, -0.21, 0, 2 * Math.PI);
          c.strokeStyle = light;
          c.lineWidth = 4 - j;
          c.stroke();
        }
        break;
      case 'crimson_lotus':
        for (let i = -3; i <= 3; i++) {
          c.save();
          c.translate(220, 148);
          c.rotate(i * 0.4);
          path('M0 0 Q-28 -55 0 -100 Q27 -33 0 0', light + '50', light, 1.5);
          c.restore();
        }
        break;
      case 'jade_frost_needle':
        for (let i = 0; i < 5; i++) path(`M176 86 l${88 + rand() * 40} ${i * 16 - 38} L191 90Z`, light);
        break;
      case 'solstice_thunder_arc':
      case 'thunder_palm':
        for (let j = 0; j < 4; j++) {
          let d = 'M178 78';
          for (let k = 1; k < 9; k++)
            d += ' L' + (178 + 11 * k + rand() * 15) + ' ' + (78 + k * (j - 1.5) * 8 + rand() * 16);
          path(d, '', light, j === 1 ? 4 : 1.4);
        }
        break;
      case 'flowing_water':
      case 'venom_mist_palm':
        for (let i = 0; i < 8; i++)
          arc(180 + rand() * 54, 161 + rand() * 46, -0.3 + rand() * 0.55, 0.4 + 0.6 * rand());
        if (id === 'venom_mist_palm')
          for (let i = 0; i < 30; i++)
            circle(184 + rand() * 131, 72 + rand() * 80, rand() * 19, light + '20');
        break;
      case 'iron_mountain_shoulder':
        for (let i = 0; i < 16; i++) {
          const h = rand() * 136;
          path(`M180 119 L${222 + rand() * 85} ${h} l-16 13Z`, light + '94');
        }
        break;
      case 'blood_moon_flurry':
        arc(179, 92, 0.75, 1);
        arc(173, 117, -0.72, 1);
        arc(176, 130, 0.12, 0.95);
        break;
      case 'heavenly_gale_thrust':
        for (let i = 0; i < 4; i++) {
          const row = 114 + i * 8;
          path(`M${65 + i * 32} ${row} L307 121 L200 ${row + 4}Z`, light + 'a6');
        }
        arc(222, 143, -0.2, 0.67);
        break;
      case 'crescent_sword_qi':
        arc(235, 90, 1.42, 0.95);
        arc(245, 84, 1.41, 0.8);
        break;
      case 'azure_dragon_slash':
        arc(178, 78, 0.28, 1.1);
        arc(228, 118, 1.03, 0.8);
        break;
      default:
        arc(167, 128, id === 'shadow_blade' ? -0.19 : 0.42, 1.2);
    }
    c.shadowBlur = 0;
    for (let i = 0; i < 76; i++) circle(rand() * 320, rand() * 200, rand() * 1.5, light + 'ac');
    c.restore();
    const edge = c.createLinearGradient(0, 135, 0, 200);
    edge.addColorStop(0, '#090e1600');
    edge.addColorStop(1, '#090e16');
    c.fillStyle = edge;
    c.fillRect(0, 135, 320, 65);
    for (let i = 0; i < 1650; i++) {
      c.fillStyle = i % 2 ? '#ffefd61c' : '#060a141f';
      c.fillRect(rand() * 320, rand() * 200, rand() * 2, 0.8);
    }
    c.restore();
  }, [id]);
  return <canvas aria-hidden="true" ref={ref} width="640" height="400" className="scroll-print" />;
});
