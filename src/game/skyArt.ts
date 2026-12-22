import type { Fighter } from './spriteMotion';

// Both the portrait and the stage use the same bone anchors, in head-local coordinates.
export function drawSummit(
  c: CanvasRenderingContext2D,
  id: Fighter,
  head: readonly number[],
  t: number,
  ribs: number,
  sky: number,
  reach: number,
  front: boolean,
) {
  if (id !== 'bone_pilgrim' && id !== 'mirror_abbess' && id !== 'cheonma') return;
  const black = '#100917',
    dark = '#310d24',
    bone = '#ffe2ab',
    red = '#fa2933',
    gold = '#dc853b';
  const breath = Math.sin(t * 2.6),
    jaw = 5 * breath - 13 * reach;
  function path(d: string, fill: string, line = '', width = 1) {
    const p = new Path2D(d);
    if (fill) {
      c.fillStyle = fill;
      c.fill(p);
    }
    if (line) {
      c.strokeStyle = line;
      c.lineWidth = width;
      c.stroke(p);
    }
  }
  function spot(x: number, y: number, a: number, b: number, color: string) {
    c.beginPath();
    c.ellipse(x, y, a, b, 0, 0, Math.PI * 2);
    c.fillStyle = color;
    c.fill();
  }
  function halo(x: number, y: number, r: number, col: string) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, col + 'e6');
    g.addColorStop(1, col + '00');
    c.fillStyle = g;
    c.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  function eye(x: number, y: number, r: number) {
    c.save();
    c.translate(x, y);
    c.scale(r, r);
    halo(0, 0, 2, red);
    spot(0, 0, 1, 0.59, black);
    spot(0, 0, 0.86, 0.42, bone);
    spot(0.09, 0, 0.5, 0.48, red);
    spot(0.15, 0, 0.14, 0.51, black);
    spot(-0.16, -0.19, 0.12, 0.1, 'white');
    c.restore();
  }
  function mask(scale: number) {
    c.save();
    c.scale(scale, scale);
    path('M-15 -12L-4 -24L14 -16L19 -3L14 11L7 21L-7 15L-14 1Z', bone, black, 2);
    path('M-15 -12L-4 -24L-9 -8L2 5L7 21L-9 12Z', '#b37e66');
    path('M-14 -6L5 -1L17 -8L11 2L7 3L8 15L1 10L2 3Z', black);
    path('M5 -22L9 -12L6 -2L3 -12Z', red);
    spot(7, -10, 1, 4, black);
    spot(-1, 0, 3, 1, red);
    spot(11, -2, 2, 1, red);
    c.restore();
  }
  c.save();
  c.translate(head[0], head[1]);
  if (id === 'bone_pilgrim') {
    if (!front) {
      c.rotate(-0.26 + 0.05 * breath);
      path('M-64 82V-34L-39 -54L-16 -34V65Z', dark, bone, 2);
      for (let i = 0; i < 4; i++) {
        c.save();
        c.translate(-40, 17 * i - 32);
        path('M-34 -7Q0 2 32 -7L18 -13L0 -24L-18 -13Z', black, gold, 2);
        mask(0.54);
        c.restore();
      }
    } else {
      mask(1);
      path('M-25 -15L0 -36L24 -14L0 -10Z', black, gold, 2);
    }
  } else if (id === 'mirror_abbess') {
    if (!front)
      for (let i = 0; i < 5; i++) {
        const angle = i * 0.82 - 2.52 + 0.15 * Math.sin(1.4 * t);
        c.save();
        c.translate(64 * Math.sin(angle), 21 - 68 * Math.cos(angle));
        c.rotate(angle * 0.45);
        spot(0, 0, 13, 19, gold);
        spot(0, 0, 12, 18, '#271333');
        spot(0, -2, 10, 14, '#945ba0');
        eye(0, 0, 9);
        c.restore();
      }
    else {
      spot(5, 0, 15, 20, '#ffeddd');
      spot(6, 0, 13, 17, '#280e2c');
      eye(6, 0, 11);
    }
  } else if (!front) {
    halo(0, 12, 107 + 45 * ribs, red);
    c.save();
    c.rotate(t * 0.14);
    for (let i = 0; i < 32; i++) {
      c.rotate(Math.PI / 16);
      path(i % 4 ? 'M-1 -44L0 -64L1 -44' : 'M-3 -43L0 -81L3 -43', i % 4 ? gold : bone);
    }
    spot(0, 0, 47, 47, bone);
    spot(0, 0, 45, 45, black);
    spot(0, 0, 39, 39, red);
    spot(0, 0, 37, 37, dark);
    c.restore();
    for (const side of [-1, 1]) {
      c.save();
      c.scale(side, 1);
      for (let i = 0; i < 5; i++) {
        c.save();
        c.translate(-8, 32 + i * 13);
        c.rotate(0.23 * Math.sin(t * 2 + i * 0.8) + i * 0.13 - 0.21);
        c.scale(0.59 + ribs * 0.36 + sky * 0.2, 0.84);
        path('M0 0C48 4 75 -86 131 -47C78 -74 78 8 0 29Z', black, red, 1.4);
        path('M25 3Q70 -49 94 -48Q54 -13 25 3', '#a31a33');
        c.restore();
      }
      if (ribs > 0) {
        // The hinged arms open into fingers, each with its own lag.
        for (let i = 0; i < 3; i++) {
          c.save();
          c.translate(0, 26 + i * 21);
          c.scale(ribs, ribs);
          c.rotate(-0.53 + 0.61 * i + 0.12 * Math.sin(t * 2.4 + i + side) - reach * 0.28);
          path('M-6 27L42 -7L79 -43L95 -37L68 -25L44 13Z', black, red, 2);
          path('M12 15L87 -42L52 0L59 -15Z', bone);
          c.translate(84, -37);
          c.rotate(0.6 + 0.32 * Math.sin(t * 3 + i + side) - 0.6 * reach);
          path('M-7 -5L31 -12L52 -6L51 6L26 8L-6 5Z', dark, gold, 1.5);
          eye(35, -2, 9);
          for (let j = 0; j < 5; j++) {
            c.save();
            c.translate(46, j * 3 - 9);
            c.rotate(j * 0.26 - 0.62 + 0.19 * Math.sin(t * 3 + j * 0.7) + reach * 0.45);
            path('M0 -3L18 -6L29 1L31 13L25 4L17 0L0 3Z', bone, black, 1.4);
            c.restore();
          }
          c.restore();
        }
      }
      c.restore();
    }
  } else {
    if (sky < 1) {
      mask(1);
      for (const side of [-1, 1]) {
        c.save();
        c.scale(side, 1);
        path('M0 -18L28 -36L17 -12L6 -6L24 -29L2 -14L-1 -40Z', gold, black);
        if (ribs > 0) {
          c.scale(ribs, ribs);
          c.translate(0, 18);
          for (let i = 0; i < 7; i++) {
            c.save();
            c.translate(0, i * 11);
            c.rotate(-0.16 + 0.035 * i + 0.11 * breath);
            c.scale(1 - 0.065 * i, 1);
            path('M7 3Q24 -12 46 -10L65 -33Q59 6 40 1L13 11Z', bone, black, 2);
            path('M17 5L47 -7L42 -2Z', gold);
            c.restore();
          }
        }
        c.restore();
      }
      if (ribs > 0) {
        eye(2, 46, ribs * (17 + 2 * breath));
        eye(1, 0, ribs * 16);
      }
    }
    if (sky > 0) {
      // Coils follow the head but stay rooted to the ground during the lunge.
      const floor = -head[1] - 5;
      for (const side of [-1, 1]) {
        c.save();
        c.scale(side * sky, sky);
        for (let i = 0; i < 4; i++) {
          const x = 14 + i * 13 - side * head[0];
          const sway = Math.sin(2.8 * t + i * 1.4 + side);
          const tip = 54 + 13 * i + 11 * sway - side * head[0];
          const y = floor - 6 * i;
          const coil =
            'M' +
            (5 + i * 11) +
            ' 67 Q' +
            (x + 27 * sway) +
            ' 112 ' +
            x +
            ' ' +
            (y - 20) +
            ' T' +
            tip +
            ' ' +
            (y - 8);
          path(coil, '', red, 18);
          path(coil, '', black, 15);
          path(coil, '', i % 2 ? dark : '#752032', 5);
          c.save();
          c.translate(tip, y - 8);
          c.rotate(sway * 0.5);
          path('M-7 7Q28 11 18 -24Q17 -2 -4 -7Z', black, red, 1.4);
          spot(1, -2, 4, 2, bone);
          c.restore();
        }
        c.restore();
      }
      c.save();
      c.translate(4 + 12 * reach, 21);
      c.scale(sky, sky);
      // Upper and lower jaws pivot independently around the black sun.
      path('M-66 -28L-34 -65L19 -77L63 -40L78 13L52 98L0 117L-44 104L-77 26Z', black, red, 3);
      halo(0, 17, 74, red);
      for (let j = 0; j < 3; j++) {
        c.save();
        c.translate(0, 17);
        c.rotate(t * (j % 2 ? -0.6 : 0.45));
        c.scale(1 - 0.18 * j, 1 - 0.18 * j);
        spot(0, 0, 39, 40, j % 2 ? red : bone);
        spot(0, 0, 37, 38, black);
        for (let k = 0; k < 24; k++) {
          c.rotate(Math.PI / 12);
          path('M-4 -38L0 -29L3 -38', j % 2 ? gold : red);
        }
        c.restore();
      }
      eye(0, 17, 16 + 2 * breath);
      for (const s of [-1, 1]) {
        c.save();
        c.scale(s, 1);
        c.save();
        c.translate(0, -jaw * 0.55);
        path(
          'M-2 -70Q34 -54 61 -76L51 -51Q82 -51 84 -90Q101 -38 56 -15L70 7L35 -10L0 -22Z',
          '#ad5d50',
          black,
          3,
        );
        path('M0 -66L24 -44L52 -64L34 -27Q69 -41 83 -72Q76 -32 47 -21L61 -3L0 -25Z', bone);
        path(
          'M36 -31L54 -56M44 -27L72 -55M54 -18L61 -28L59 -24L74 -41M15 -36L27 -22L20 -34L36 -22',
          '',
          dark,
          1,
        );
        path('M3 -38L48 -54L21 -32Z', black);
        eye(24, -40, 13);
        eye(45, -26, 7);
        for (let i = 0; i < 8; i++) {
          c.save();
          c.translate(i * 7, -24 + i * 1.9);
          c.rotate(-0.18 + i * 0.052);
          c.scale(1, i === 6 ? 2.6 : i % 2 ? 1.27 : 0.9);
          path('M-5 -4L5 -4Q5 7 0 15L-3 6Z', bone, dark, 1.2);
          c.restore();
        }
        c.restore();
        c.translate(0, jaw);
        path('M-2 108L-2 69L41 55L74 11L58 69L27 89L13 114Z', '#992c36', black, 2);
        path('M0 96L0 74L45 53L69 28L41 72L25 63Z', bone);
        for (let i = 0; i < 9; i++) {
          c.save();
          c.translate(6 * i, 71 - 0.38 * i * i);
          c.rotate(-0.27);
          c.scale(1, i === 7 ? 1.8 : i % 2 ? 1 : 0.73);
          path('M-5 4L-2 -15L4 -23L5 3Z', bone, dark, 1.2);
          c.restore();
        }
        eye(16, 81, 7);
        c.restore();
      }
      eye(0, -57, 12);
      c.restore();
    }
  }
  c.restore();
}
