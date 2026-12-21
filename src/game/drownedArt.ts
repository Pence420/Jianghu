import type { Fighter } from './spriteMotion';
import { hasForm } from './drowned';

type Point = [number, number];

// All appendages originate on the animated shoulder or jaw, in fighter space.
// The distal joints lag behind each movement of the root.
export function drawUnfolding(
  c: CanvasRenderingContext2D,
  id: Fighter,
  origin: Point,
  time: number,
  growth: number,
  reach: number,
  face: boolean,
) {
  if (!hasForm(id)) return;
  const wen = id === 'tutor_wen',
    moth = id === 'veil_sister',
    diver = id === 'oath_diver';
  const ink = '#090b20',
    bone = '#fff0ce',
    gold = '#f5bb67',
    coral = '#ef5369';
  const rim = wen ? '#71ffe0' : moth ? '#efbaff' : diver ? '#ff8468' : '#87ecfa';
  const shell = wen ? '#153b48' : moth ? '#5d307d' : diver ? '#62213f' : '#124d65';
  c.save();
  c.translate(...origin);
  function path(d: string, fill: string, line = ink, width = 1.6) {
    const shape = new Path2D(d);
    if (fill) {
      c.fillStyle = fill;
      c.fill(shape);
    }
    if (line) {
      c.lineWidth = width;
      c.strokeStyle = line;
      c.stroke(shape);
    }
  }
  function dot(x: number, y: number, r: number, fill: string) {
    c.fillStyle = fill;
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fill();
  }
  function eye(x: number, y: number, r: number, tilt = 0) {
    c.save();
    c.translate(x, y);
    c.rotate(tilt);
    const blink = 1 - 0.94 * Math.pow(Math.max(0, Math.cos(time * 2.1 + x * 0.047 + y * 0.03)), 54);
    c.scale(r / 20, (r / 20) * blink);
    path('M-24 0Q0 -28 24 0Q0 28 -24 0Z', bone, ink, 4);
    dot(0, 0, 12, wen ? coral : rim);
    dot(0, 0, 9, ink);
    path('M0 -8 Q6 0 0 8 Q-6 0 0 -8', rim, '');
    dot(-4, -5, 2.2, bone);
    c.restore();
  }
  function arm(side: number, n: number, len: number, angle: number) {
    c.save();
    c.scale(side, 1);
    c.rotate(angle);
    const phase = time * 2.2 + n * 1.74 + side;
    let x = 0,
      y = 0;
    const outer: Point[] = [],
      inner: Point[] = [];
    for (let i = 0; i <= 23; i++) {
      const u = i / 23;
      const a = 0.53 * Math.sin(phase - 5 * u) + 1.03 * Math.sin(6.3 * u + 0.9 * n) + u ** 4 * 2.6;
      const r = (wen ? 13 : 10) * (1 - u) ** 0.82 + 0.5;
      const dx = -Math.sin(a) * r,
        dy = Math.cos(a) * r;
      outer.push([x + dx, y + dy]);
      inner.push([x - dx, y - dy]);
      x += (Math.cos(a) * len) / 23;
      y += (Math.sin(a) * len) / 23;
    }
    const ribbon = new Path2D();
    ribbon.moveTo(0, 0);
    for (const p of outer) ribbon.lineTo(...p);
    for (let i = 23; i >= 0; i--) ribbon.lineTo(...inner[i]);
    ribbon.closePath();
    c.fillStyle = shell;
    c.fill(ribbon);
    c.strokeStyle = ink;
    c.lineWidth = 3;
    c.stroke(ribbon);
    c.beginPath();
    c.moveTo(...outer[0]);
    for (const p of outer) c.lineTo(...p);
    c.strokeStyle = rim;
    c.lineWidth = 1.5;
    c.stroke();
    for (let j = 2; j < 22; j += 2) {
      const [a, b] = inner[j],
        [d, e] = outer[j];
      const px = a * 0.76 + d * 0.24,
        py = b * 0.76 + e * 0.24;
      const r = 3.8 * (1 - j / 24);
      dot(px, py, r + 1, ink);
      dot(px, py, r, wen ? coral : gold);
      dot(px, py, r * 0.5, ink);
    }
    if (diver) {
      c.translate(...outer[21]);
      c.rotate(-1.4 + Math.sin(phase));
      path('M-6 0L-12 -27 1 -14 20 -21 11 -2Z', bone);
    }
    c.restore();
  }
  if (!face && growth > 0) {
    c.scale(growth, growth);
    for (const s of [-1, 1]) {
      if (moth) {
        c.save();
        c.scale(s * (0.88 + 0.12 * Math.cos(time * 4)), 1);
        c.rotate(0.12 * Math.sin(time * 3.2));
        path(
          'M4 2Q38 -81 124 -95L113 -54 119 -50 100 -33 106 -21 74 -3Q112 26 73 85L57 59 41 66 16 24Z',
          shell,
          rim,
          2,
        );
        for (let j = 0; j < 5; j++)
          path('M8 4 Q54 -12 ' + (117 - j * 8) + ' ' + (-88 + 20 * j), '', rim + '77', 1.4);
        eye(71, -43, 21, -0.69);
        eye(56, 25, 14, 0.9);
        c.restore();
      } else if (wen) {
        for (let j = 0; j < 4; j++)
          arm(
            s,
            j,
            154 + j * 10 + (s === 1 ? reach * 27 : 0),
            -1.46 + j * 0.77 + 0.12 * Math.sin(time + j),
          );
      } else {
        for (let j = 0; j < (diver ? 3 : 2); j++) arm(s, j, 115 + 22 * j + reach * 23, -1.28 + j * 0.98);
      }
    }
  }
  if (face) {
    if (wen) {
      path('M-21 13L-24 -25 -13 -17 -4 -42 7 -19 23 -29 18 13 0 28Z', bone, ink, 2.5);
      path('M-15 -5L-2 0 15 -6 7 4 -4 5Z M-4 14L8 10 1 17Z', ink);
      path('M-20 -13L-4 -6 17 -14', '', gold, 2);
    } else if (moth) {
      path('M-19 -9Q0 -31 17 -9L12 33 -17 20Z', '#efdafa', shell);
      path('M-15 -3L13 -5 6 2 -7 3Z', ink);
      path('M0 -9Q-34 -40 -29 -44 M1 -9Q23 -48 29 -35', '', rim, 2);
    } else if (diver) {
      dot(0, 0, 26, ink);
      dot(0, 0, 23, gold);
      dot(0, 0, 20, shell);
      for (let j = -1; j <= 1; j++) path('M' + (j * 9 - 3) + ' -12l5 23', '', gold, 3);
    } else {
      path('M-23 7Q-23 -28 5 -23L27 -6 15 3 10 22 -14 13Z', shell, rim);
      for (let i = 0; i < 4; i++) path('M' + (-13 + i * 7) + ' -8l5 17', '', bone, 2);
    }
    if (growth > 0) {
      c.scale(growth, growth);
      if (moth) {
        for (let j = -1; j < 2; j++) eye(j * 10, -3 + 12 * j, 10, 0.6 * j);
      } else if (diver) {
        // Two halves of a bronze diving helmet part along the central seam.
        path('M-21 -21 Q-43 21 5 65 Q46 14 23 -25 Z', '#430c26', ink, 3);
        for (const sign of [-1, 1]) {
          c.save();
          c.scale(sign, 1);
          path('M4 -31Q43 -29 35 13L21 43 15 9 9 -7Z', shell, gold, 2.6);
          for (let i = 0; i < 5; i++) {
            c.save();
            c.translate(10 + i * 1.6, -10 + i * 11);
            path('M-2 -5L' + (-9 + i + 2 * Math.sin(time * 4 + i)) + ' 5L4 2Z', bone);
            c.restore();
          }
          eye(22, -14, 9, 0.54);
          c.restore();
        }
      } else {
        if (wen) {
          // The robes split down to the sash. Pairs of ribs breathe independently.
          path('M-26 9Q-38 61 0 110Q46 58 23 10Z', '#611634', ink, 3);
          for (const s of [-1, 1]) {
            c.save();
            c.scale(s, 1);
            for (let j = 0; j < 5; j++) {
              c.save();
              c.translate(0, 32 + j * 13);
              c.rotate(Math.sin(time * 3 - j * 0.8) * 0.13);
              path('M32 -16Q39 2 2 13Q29 -3 21 -15Z', bone, shell, 1.6);
              c.restore();
            }
            c.restore();
          }
          eye(1, 69, 12, Math.PI / 2);
          for (let j = 0; j < 8; j++) {
            c.save();
            c.rotate((j * Math.PI) / 4 + time * 0.15);
            path('M-18 -24 Q-28 -53 0 -73 Q26 -44 16 -21Z', shell, rim, 1.65);
            eye(0, -45, 12);
            c.restore();
          }
        }
        c.translate(wen ? 0 : 8, wen ? -3 : 9);
        const radius = wen ? 41 : 26;
        dot(0, 0, radius + 3, ink);
        dot(0, 0, radius, rim);
        dot(0, 0, radius - 2, '#4a102f');
        dot(0, 0, radius * 0.7, ink);
        for (let i = 0; i < 19; i++) {
          c.save();
          c.rotate((i * Math.PI * 2) / 19 + 0.08 * Math.sin(time * 4));
          c.translate(0, -radius + 2);
          path('M-4 0L2 ' + (7 + 4 * Math.sin(time * 3 + i) + reach * 5) + ' 5 1Z', bone, ink, 1);
          c.restore();
        }
        eye(0, 0, radius * 0.49, Math.sin(time) * 0.19);
        if (!wen) {
          for (const s of [-1, 1]) {
            c.save();
            c.scale(s, 1);
            c.rotate(0.2 * Math.sin(time * 3));
            path('M16 9Q47 24 13 57L18 36 7 40 17 26Z', bone, shell, 2);
            c.restore();
          }
          eye(-14, -radius, 9, -0.5);
          eye(13, -radius, 8, 0.5);
        }
      }
    }
  }
  c.restore();
}
