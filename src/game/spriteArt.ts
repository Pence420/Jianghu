import { drawSummit } from './skyArt';
import { hasForm } from './drowned';
import { drawUnfolding } from './drownedArt';
import { cast, rad, type Fighter, type Armament, type samplePose } from './spriteMotion';

type Point = [number, number];
type Paint = string | CanvasGradient;
type Pose = ReturnType<typeof samplePose>;
const ink = '#0b101e',
  boot = '#242238',
  gold = '#ffcb68',
  high = '#fffae1',
  steel = '#a8d8e4';
const polar = ([x, y]: Point, length: number, deg: number): Point => [
  x + length * Math.cos(deg * rad),
  y + length * Math.sin(deg * rad),
];
// Two equal segments, with the knee and elbow bending in opposite directions.
function joint([x, y]: Point, [u, v]: Point, length: number, side: number): Point {
  const d = Math.max(0.01, Math.hypot(u - x, v - y));
  const bend = (side * Math.sqrt(Math.max(0, length * length - (d * d) / 4))) / d;
  return [(x + u) / 2 - (v - y) * bend, (y + v) / 2 + (u - x) * bend];
}
export function drawFighter(
  c: CanvasRenderingContext2D,
  id: Fighter,
  w: Armament,
  p: Pose,
  time: number,
  phase2: boolean,
  growth = phase2 ? 1 : 0,
  sky = 0,
) {
  const { cloth, shade, sash, trim, hair, light } = cast[id];
  const saint = id === 'nameless_sword_saint',
    demon = id === 'demonic_cultivator',
    hero = id === 'player',
    bandit = id === 'bandit_swordsman',
    master = id === 'fallen_martial_master',
    monk = id === 'iron_monk',
    general = id === 'blood_blade_general',
    assassin = id === 'poison_assassin' || id === 'salt_cutthroat',
    sovereign = id === 'tide_sovereign',
    reef = id === 'reef_sentinel',
    wraith = id === 'lantern_wraith',
    empress = id === 'crimson_empress',
    puppet = id === 'jade_puppet_master',
    archer = id === 'shadow_archer';
  const frameWidth =
    monk || general || sovereign || id === 'red_headsman'
      ? 1.22
      : wraith
        ? 0.83
        : bandit || master
          ? 1.08
          : assassin || empress || archer
            ? 0.86
            : 1;
  const armored =
      id === 'red_headsman' || id === 'court_bailiff' || sovereign || reef || general || demon || monk,
    ragged = bandit || master;
  const flutter = Math.sin(time * 3.4),
    flick = Math.cos(time * 4.3);
  function path(d: string, color: Paint = '', edge = '', width = 1.8) {
    const shape = new Path2D(d);
    if (color) {
      c.fillStyle = color;
      c.fill(shape);
    }
    if (edge) {
      c.strokeStyle = edge;
      c.lineWidth = width;
      c.stroke(shape);
    }
  }
  function disk(x: number, y: number, r: number, color: Paint, edge = '', width = 1.6) {
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fillStyle = color;
    c.fill();
    if (edge) {
      c.strokeStyle = edge;
      c.lineWidth = width;
      c.stroke();
    }
  }
  function local([x, y]: Point, a: number, draw: () => void, sx = 1, sy = 1) {
    c.save();
    c.translate(x, y);
    c.rotate(a * rad);
    c.scale(sx, sy);
    draw();
    c.restore();
  }
  function limb(a: Point, b: Point, length: number, draw: () => void) {
    local(
      a,
      Math.atan2(b[1] - a[1], b[0] - a[0]) / rad - 90,
      draw,
      1,
      Math.hypot(b[0] - a[0], b[1] - a[1]) / length,
    );
  }
  function grad(x: number, y: number, X: number, Y: number, ...colors: string[]) {
    const g = c.createLinearGradient(x, y, X, Y);
    colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
    return g;
  }
  function aura([x, y]: Point, r: number, color: string, strength: number) {
    c.save();
    c.globalAlpha *= strength;
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, high);
    g.addColorStop(0.23, color);
    g.addColorStop(1, color + '00');
    disk(x, y, r, g);
    c.restore();
  }
  function gem(x: number, y: number, size: number) {
    local(
      [x, y],
      0,
      () => {
        path('M0 -8 L6 0 0 8 -6 0Z', ink, trim, 1.2);
        path('M0 -5 L3 0 0 5 -3 0Z', light);
        disk(-0.7, -1.6, 1, high);
      },
      size,
      size,
    );
  }
  function ribbon(
    origin: Point,
    length: number,
    drop: number,
    width: number,
    color: string,
    offset: number,
  ) {
    const f = Math.sin(time * 3 + offset) * 11,
      end = drop + f - p.wind * 0.7;
    local(origin, 0, () => {
      path(
        `M1 0 Q-18 ${drop * 0.6} ${-length * 0.48} ${drop * 0.65 + f} T${-length} ${end} L${-length + 11} ${end + width * 0.6} l-8 ${width * 0.65} Q${-length * 0.68} ${drop + width + f} ${-length * 0.46} ${drop * 0.65 + width + f} T0 ${width}Z`,
        color,
        ink,
        1,
      );
      path(
        `M0 2 Q-18 ${drop * 0.6 + 2} ${-length * 0.48} ${drop * 0.65 + f + 1} T${-length + 3} ${end + 1}`,
        '',
        trim,
        0.9,
      );
    });
  }
  const hip: Point = [p.x, p.y],
    shoulder = polar(hip, 49, p.lean - 90),
    head = polar(hip, 70, p.lean - 90);
  const grip: Point = [p.handX + p.x, p.handY + p.y],
    palm: Point = [p.palmX + p.x, p.palmY + p.y];
  const front: Point = [p.foot, -8 - p.lift],
    rear: Point = [p.back, -8 - p.rearLift];
  const bladeLength = {
    jian: 94,
    dao: 92,
    qiang: 142,
    staff: 99,
    bow: 29,
    knives: 47,
    greatsword: 110,
    fan: 52,
    strings: 36,
  }[w];
  c.lineCap = c.lineJoin = 'round';
  if ((phase2 && id !== 'cheonma' && !hasForm(id)) || sovereign || demon || saint || empress) {
    aura(shoulder, 95, light, 0.32);
    local(shoulder, time * 13, () => {
      for (let i = 0; i < (phase2 ? 9 : 5); i++)
        local([0, 0], i * (phase2 ? 40 : 72), () => {
          path('M0 -83 L4 -67 0 -58 -4 -67Z', light + '72', light, 0.9);
          path('M6 -67 Q26 -65 38 -54', '', light, 1);
          if (phase2) path('M0 -128 L4 -92 12 -89 2 -87 0 -79 -2 -87 -12 -89 -4 -92Z', light, high, 0.8);
        });
    });
  }
  const reach = Math.max(0, Math.min(1,(p.handX - 36)/25));
  drawSummit(c,id,head,time,growth,sky,reach,false);
  drawUnfolding(c,id,shoulder,time,growth,reach,false);
  function leg(foot: Point, near: boolean) {
    const top: Point = [hip[0] + (near ? 10 : -9), hip[1]];
    const knee = joint(top, foot, 48, -1);
    limb(top, knee, 48, () => {
      path(
        'M-13 -4 Q1 -15 13 -5 L15 23 12 30 14 39 9 48 -8 51 -14 42 -12 35 -17 27Z',
        near ? boot : ink,
        ink,
        2.5,
      );
      path('M12 2 L10 29 -3 40 9 35 6 44 -8 46 6 30 -3 34Z', near ? shade : '#34304b');
      path('M9 4 L13 24 7 29', '', trim, 1.2);
    });
    limb(knee, foot, 46, () => {
      path(
        'M-11 -3 Q3 -10 11 -2 Q10 8 8 16 Q4 32 8 43 L-8 43 Q-5 34 -9 24 Q-13 12 -11 -3Z',
        near ? grad(-10, 0, 10, 0, ink, '#443847', boot) : ink,
        ink,
        2,
      );
      path('M-7 5 L9 1 7 19 -4 27 1 16Z', near ? shade : '#434059');
      path(
        'M-11 -1 Q-1 8 11 0 M-8 13 Q-3 18 7 18 M-6 23 Q0 25 6 22 M-6 34 L7 36',
        '',
        near ? trim : shade,
        1.1,
      );
      if (near) gem(1, 6, 0.72);
    });
    local(
      foot,
      0,
      () => {
        path('M-7 -8 Q0 -3 6 -8 Q8 -2 17 0 Q25 0 22 5 Q17 8 7 7 L-8 7 Q-10 -1 -7 -8Z', boot, ink, 2);
        path('M-8 5 Q13 7 22 3 M-6 -5 Q3 -1 7 -6', '', trim, 1.5);
      },
      near ? 1 : -0.84,
      1,
    );
  }
  function arm(to: Point, near: boolean) {
    const start: Point = [
      shoulder[0] + (near ? -9 * frameWidth + p.twist : 9 * frameWidth - p.twist),
      shoulder[1] + (near ? 2 : 0),
    ];
    const elbow = joint(start, to, 34, 1);
    limb(start, elbow, 34, () => {
      const loose =
        id === 'magistrate_yan' ||
        id === 'silk_witness' ||
        id === 'snow_weaver' ||
        id === 'ink_oracle' ||
        id === 'ash_exorcist' ||
        hero ||
        master ||
        empress ||
        saint ||
        w === 'qiang' ||
        demon;
      path(
        loose
          ? 'M-15 0 C-11 -19 13 -17 16 1 Q19 12 14 27 C14 38 -4 54 -25 55 Q-17 41 -23 30 Q-16 29 -15 0Z'
          : 'M-14 1 Q-6 -20 11 -7 L14 19 10 33 -13 39 -11 33 -17 34 -13 23Z',
        near ? grad(-16, 4, 13, 15, shade, cloth, cloth, shade) : shade,
        ink,
        2.5,
      );
      path(
        loose
          ? 'M-12 1 Q-10 16 -3 24 L7 13 Q3 26 -6 31 L11 27 Q0 39 -19 48 L-10 28 -18 35Z'
          : 'M-11 1 L-3 21 8 14 -4 29 9 24 -11 36Z',
        near ? shade : ink,
      );
      path(
        loose ? 'M-21 47 Q2 40 15 24 L14 29 Q4 48 -25 55Z' : 'M-13 29 L12 22 11 32 -13 38Z',
        sash,
        ink,
        1,
      );
      path(loose ? 'M-17 49 Q1 40 13 26' : 'M-12 32 L10 25', '', trim, 1.5);
      if (armored || ragged) {
        path(
          'M-19 15 L-21 -4 -28 -16 -8 -13 Q15 -13 16 7 L12 18 -3 12 -14 21 -12 12Z',
          grad(-14, 0, 12, 0, ink, shade, boot),
          ink,
          2.5,
        );
        path('M-23 -12 Q6 -12 13 1 M-16 9 L-4 3 12 12 M-16 4 L-4 -2 10 7', '', trim, 1.4);
        gem(-5, 3, 0.94);
      } else if (near) {
        // Ink bamboo embroidered into the outer sleeve.
        path('M-8 23 Q-4 17 4 0 M-4 17 L5 13 M-2 10 L-7 3', '', sash, 1);
        path('M0 10 Q5 3 10 5 L0 10 M-4 14 Q-11 9 -9 5 L-4 14 M2 14 Q7 12 8 18Z', sash);
        path('M-12 0 Q-9 -9 0 -9 M-11 19 L-15 33', '', high + '91', 1.2);
      }
    });
    limb(elbow, to, 34, () => {
      path(
        'M-9 -2 Q0 -6 10 -1 C11 12 5 21 6 31 L1 36 -6 32 Q-9 12 -9 -2Z',
        grad(-9, 0, 9, 0, ink, '#675244', boot),
        ink,
        2,
      );
      path('M-7 1 L1 6 8 3 3 24 -2 27Z', near ? shade : ink);
      path('M-9 1 Q1 8 9 2 M-7 8 Q-2 12 8 11 M-6 21 Q1 24 6 20 M-6 27 L6 27', '', trim, 1.5);
    });
  }
  function glove(at: Point, angle: number, open = false) {
    local(at, angle, () => {
      path(
        open
          ? 'M-7 5 L-7 -2 -4 -5 -5 -10 -2 -9 0 -5 6 -15 9 -14 11 -12 8 -2 4 5 -1 7Z'
          : 'M-7 -4 Q-3 -8 5 -6 L8 -2 Q7 8 0 7 L-7 4Z',
        boot,
        ink,
        2,
      );
      path('M-5 -4 L-1 -5 3 -4 M-2 3 L2 4', '', trim, 1.6);
      if (!open) path('M-3 0 L-3 5 M0 1 L0 6 M3 0 L3 5', '', shade, 1.3);
      if (open) path('M2 -3 L8 -13 M6 -4 L10 -11', '', shade, 1.4);
    });
  }
  function weapon(at: Point, angle: number) {
    local(at, angle, () => {
      const glow = sovereign || saint || demon || assassin || general;
      const shaft = w === 'qiang' || w === 'staff';
      const tail = shaft ? -81 : -24;
      path(`M${tail} -3 H${shaft ? 106 : 17} V3 H${tail}Z`, boot, ink, 2);
      path(`M${tail} -2 H${shaft ? 106 : 17}`, '', trim, 1.2);
      for (let i = tail; i < 10; i += 6) path(`M${i} -2 l3 4`, '', i < tail + 15 ? trim : shade, 1.2);
      disk(tail, 0, 4, trim, ink);
      if (id === 'bell_keeper' || id === 'abbot_shen') {
        local([id === 'bell_keeper' ? -23 : 85, 0], -angle + 12 * flutter, () => {
          path('M0 0 V18 M-2 5 L2 11 -2 14', '', trim, 2);
          disk(0, 35, 4, light, ink);
          path(
            'M-14 33 Q-9 29 -9 21 Q0 9 9 21 Q9 29 14 33Z',
            grad(-14, 24, 14, 24, shade, trim, sash),
            ink,
            2,
          );
          path('M-9 24H9 M-12 30H12', '', trim, 1.5);
        });
      }
      if (id === 'hook_ferryman') {
        path('M91 -5 L112 -6 Q141 -3 125 24 L110 29 119 14 Q130 1 93 6Z', steel, ink, 2);
        path('M100 -6 Q140 -6 118 21', '', high, 2);
        for (let j = 0; j < 3; j++) disk(83 + j * 6, 0, 4, trim, ink, 1);
      } else if (id === 'ink_oracle') {
        path('M88 -6 H106 V6 H88Z', trim, ink);
        path('M106 -6 Q126 -15 146 8 Q137 2 130 8 Q114 16 106 6Z', hair, ink, 2);
        path('M119 -6 Q132 -10 146 8 L121 10 128 5Z', shade);
        disk(146, 10 + 5 * flutter, 3, light);
      } else if (id === 'red_headsman') {
        path('M12 -21L28 -10 28 11 12 21 17 0Z', trim, ink, 2);
        path('M23 -10 L109 -16 133 -7 116 15 32 10Z', shade, ink, 3);
        path('M29 4 L116 6 133 -7 116 15 32 10Z', steel);
        path('M33 -5 L109 -10 121 -6 99 -5Z', light);
        for (let j = 0; j < 3; j++) disk(48 + j * 21, -9 - j, 6, ink, trim, 1.5);
      } else if (w === 'bow') {
        path(
          'M-16 -48 Q14 -42 5 -26 L11 0 5 26 Q14 42 -16 48 L-3 35 -5 27 0 0 -5 -27 -3 -35Z',
          shade,
          ink,
          3,
        );
        path('M-16 -48 Q14 -42 5 -26 L11 0 5 26 Q14 42 -16 48', '', trim, 2);
        path('M-42 -6 L18 -6 24 1 -23 4 -30 12 -38 10Z', shade, ink, 2);
        path('M-38 -4 H22', '', trim, 2);
        const draw = Math.min(-18, p.palmX - p.handX);
        path(`M-16 -48 L${draw} 0 -16 48 M${draw} 0 H29`, '', light, 1.4);
        path('M35 0 L19 -5 23 0 19 5Z', light);
      } else if (id === 'magistrate_yan') {
        path('M12 -17 L25 -10 32 0 25 10 12 17 16 1Z', shade, gold, 2);
        path('M26 -7 L106 -4 Q134 -2 141 -14 L121 4 27 7Z', grad(29, -4, 124, 5, trim, high, sash), ink, 2);
        path('M32 0L119 1 133 -7', '', cloth, 2);
        for (let n = 0; n < 6; n++) path(`M${36 + n * 8} -4l3 5 -4 3`, '', ink, 1);
        ribbon([-24, 0], 42, 6, 6, cloth, 0.7);
      } else if (w === 'fan') {
        path('M0 0 L12 -55 Q63 -37 56 17 L0 0Z', sash, ink, 2);
        for (let i = -74; i <= 17; i += 13)
          local([0, 0], i, () => path('M0 0 L45 -5 56 -2 61 0 55 3 46 5Z', cloth, trim, 1));
        path('M9 -43 Q50 -30 44 13', '', trim, 4);
      } else if (wraith) {
        path('M-12 -6 L20 -5 27 0 19 5 -12 6Z', sash, trim, 1.5);
        const reach = 46 + 7 * flutter;
        local([18, 0], -angle + 12 * flick + p.wind * 1.2, () => {
          for (let i = 0; i < 7; i++) disk(0, (i * reach) / 7, 3, ink, trim, 1);
          local([0, reach], 0, () => {
            aura([0, 0], 46, light, 0.8);
            path(
              'M-16 -8 L-10 -16 10 -16 16 -8 11 15 0 21 -11 15Z',
              grad(-12, 0, 14, 0, sash, '#fff0ba', light),
              ink,
              2.3,
            );
            path('M-20 -11 L0 -22 20 -11Z M-12 13 H12 L0 23Z', shade, trim, 1.4);
            path('M-14 -9 H14 M-7 -10 L-5 13 M7 -10 L5 13 M-3 22 L-5 39 M1 21 L3 38', '', sash, 2);
          });
        });
      } else if (w === 'strings') {
        path('M-17 0 H28 M2 -18 V18', '', gold, 4);
        for (let i = -1; i < 2; i++) {
          const h = 55 + 16 * Math.cos(time * 3 + i);
          local([i * 20, 0], -angle, () => {
            path(`M0 0 V${h}`, '', light, 1);
            gem(0, h, 1.4);
            aura([0, h], 13, light, 0.47);
          });
        }
      } else if (shaft) {
        if (id === 'court_bailiff') {
          path('M88 -5 L109 -8 Q122 -24 102 -31 Q148 -29 135 -4 L153 1 124 7 92 6Z', steel, ink, 2.4);
          path('M91 0 H134 M105 -7 L115 6', '', trim, 2);
          ribbon([87, 0], 38, 9, 8, sash, 1);
        } else if (reef) {
          path(
            'M90 -4 Q101 -8 95 -23 L128 -16 112 -12 105 -15 110 -5 119 -6 145 0 119 6 110 5 105 15 112 12 128 16 95 23 Q101 8 90 4Z',
            steel,
            ink,
            2.5,
          );
          path('M94 0 L110 -3 140 0 110 3Z M99 19 L105 13 111 16 M99 -19 L105 -13 111 -16', light);
          gem(104, 0, 1);
        } else if (w === 'qiang') {
          local([102, 0], -angle, () => ribbon([0, 0], 39, 36, 9, '#f63432', 2));
          path('M98 -3 L113 -7 142 0 113 7 98 3Z', steel, ink, 2);
          path('M103 0 L138 0 113 -6Z', high);
          path('M101 0 H126', '', sash, 2);
        } else {
          disk(95, 0, 13, ink, trim, 4);
          gem(95, 0, 1.2);
          for (const y of [-13, 13]) disk(90, y, 5, sash, trim);
        }
        for (const x of [76, 82, 94]) path(`M${x} -4 v8`, '', trim, 3);
      } else {
        const broad = w === 'greatsword',
          curve = w === 'dao';
        const edge = glow ? light : high;
        const blade = grad(8, 0, bladeLength, 0, shade, glow ? light : steel, edge);
        const d = curve
          ? 'M11 -5 Q73 -2 94 -17 Q89 13 11 8Z'
          : broad
            ? 'M12 -11 H91 L112 0 91 11 H12Z'
            : 'M11 -5 L' +
              (bladeLength - 14) +
              ' -3 ' +
              bladeLength +
              ' 0 ' +
              (bladeLength - 14) +
              ' 3 11 5Z';
        path(d, blade, ink, 2.7);
        path(
          curve
            ? 'M14 1 Q66 5 90 -12 Q72 8 14 6Z'
            : broad
              ? 'M14 -8 L91 -8 109 0 91 5 14 5Z'
              : `M13 0 L${bladeLength - 2} 0 13 4Z`,
          broad ? boot : edge,
        );
        path(curve ? 'M12 7 Q79 11 93 -15' : `M13 -4 L${bladeLength} 0`, '', edge, 1.6);
        if (sovereign) {
          path(
            'M64 -4 Q76 -11 65 -29 L55 -24 61 -42 Q86 -27 84 -10 L100 -8 114 0 100 8 84 10 Q86 27 61 42 L55 24 65 29 Q76 11 64 4Z',
            grad(61, -36, 88, 39, light, shade, sash),
            ink,
            3,
          );
          path('M62 -37 Q84 -19 78 0 Q84 19 62 37 M26 0 H111', '', trim, 2);
        }
        if (broad) for (let i = 26; i <= 90; i += 16) gem(i, -1, 0.66);
        path('M6 -14 L19 -9 13 0 19 9 6 14 9 0Z', trim, ink, 1.9);
        gem(12, 0, 0.89);
        if (glow) aura([bladeLength - 4, curve ? -11 : 0], 18, light, 0.6);
      }
    });
  }
  if (sky < 0.93) leg(rear, false);
  const skirt = Math.min(1, Math.max(0.16, (-p.y - 14) / 86));
  local(
    hip,
    0,
    () => {
      const tail = sovereign || wraith || saint || empress || demon ? 110 : 85;
      const wind = p.wind + flutter * 8;
      path(
        `M-14 -14 Q-46 42 ${-tail - wind} ${52 - wind * 0.63} L${-tail + 22 - wind} ${55 - wind * 0.63} l-9 10 Q-27 87 22 62 L15 -6Z`,
        grad(-80, 32, 20, 70, shade, sash, ink),
        ink,
        2.4,
      );
      path(
        `M-12 -3 Q-31 43 ${-tail + 10 - wind} ${53 - wind * 0.63} Q-50 58 -22 41 L-49 63 Q-12 47 0 12Z`,
        shade,
      );
      path(`M-12 3 Q-41 46 ${-tail + 10 - wind} ${51 - wind * 0.63}`, '', trim, 1.6);
    },
    1,
    skirt,
  );
  if (sky < 0.93) leg(front, true);
  arm(palm, false);
  if (assassin) weapon(palm, -16 + 5 * flick);
  glove(palm, -12, !assassin && w !== 'qiang' && w !== 'staff');
  if (p.glow || puppet || demon) aura(palm, 24, light, Math.max(p.glow, 0.46));
  // Split silk coat, with a separate lining, sash and hanging ornament.
  local(hip, 0, () => {
    const hem = Math.min(-p.y - 18, assassin ? 38 : bandit ? 51 : ragged ? 65 : 76);
    const bend = -13 - p.wind * 0.6 + 5 * flick;
    local(
      [0, 0],
      0,
      () => {
        path(
          'M-14 -10 C-21 35 -57 47 -71 59 Q-57 57 -53 65 L-37 60 -40 67 Q-6 54 10 9 L12 -7Z',
          grad(-60, 25, -5, 40, shade, cloth, shade, cloth),
          ink,
          2.4,
        );
        path('M-12 0 Q-20 34 -58 59 L-21 41 -34 57 Q-6 39 6 9Z', shade);
        path('M-15 10 Q-25 35 -55 55 M-22 45 L-33 57', '', sash, 2.7);
      },
      1 + p.wind / 130,
      Math.max(0.2, hem / 76),
    );
    path(
      `M-8 0 Q-7 43 ${bend - 21} ${hem} L${bend + 7} ${hem - 1} 16 13 Q31 26 43 28 L16 -6Z`,
      grad(-23, 0, 18, 22, shade, cloth, shade),
      ink,
      2.2,
    );
    path(`M7 4 L${bend + 3} ${hem - 6} l-27 2 M14 5 Q24 21 38 25`, '', sash, 4);
    path(`M7 4 L${bend + 3} ${hem - 6} l-27 2 M14 5 Q24 21 38 25`, '', trim, 1.2);
    if (hem > 25) {
      path(`M-5 8 Q-9 ${hem * 0.5} ${bend - 14} ${hem - 5} Q${bend + 1} ${hem * 0.69} -5 8`, shade + 'a3');
      path(`M0 10 Q-2 ${hem * 0.55} ${bend - 5} ${hem - 8}`, '', high + '7b', 1.6);
      gem(bend + 3, hem - 14, 0.76);
      if (hero || saint || empress || w === 'qiang')
        local([bend - 11, hem - 11], 18, () => {
          path('M-6 4 Q-2 -6 1 -23 M-2 -7 L-6 -15 M0 -12 L7 -20', '', sash, 1);
          path(
            'M0 -9 Q3 -16 10 -13Z M-3 -9 Q-10 -12 -9 -18Z M0 -17 Q1 -24 6 -27Z M-4 -2 Q1 -7 5 -4Z',
            saint ? trim + '99' : sash,
          );
        });
    }
  });
  local(
    hip,
    p.lean,
    () => {
      path(
        'M-16 1 L-26 -43 -21 -52 -6 -61 13 -60 24 -46 19 -24 16 0Z',
        grad(-22, 0, 21, -40, shade, cloth, cloth),
        ink,
        2.8,
      );
      path('M-21 -47 L-3 -22 -15 -27 13 -13 -13 -17 10 0 -17 -3Z', shade);
      path('M-10 -60 L9 -61 19 -48 9 -28Z', ink);
      path('M-14 -57 L8 -36 16 -52 22 -44 -6 -6 -15 -9 3 -28 -20 -51Z', sash, ink, 1.8);
      path('M-14 -57 L8 -36 M19 -47 L-10 -8 M-16 -18 L10 -9', '', trim, 1.5);
      if (general || demon)
        for (let i = 0; i < 3; i++) path(`M-18 ${-15 - i * 7} l21 5 15 -7`, '', trim, 2);
      if (monk)
        for (let i = 0; i < 9; i++)
          disk(-20 + i * 5, -49 + 18 * Math.sin(i * 0.38), 4.5, '#653827', gold, 1);
    },
    frameWidth,
    1,
  );
  local(hip, 0, () => {
    path('M-19 -10 L19 -7 18 5 -20 6Z', boot, ink, 2);
    path('M-18 -7 L17 3 M-19 4 L19 -4', '', trim, 1.4);
    gem(10, -1, 1.15);
    ribbon([-15, -5], 81, 32, 7, sash, 0.5);
    path(`M-9 0 l${flick * 6 - 7} 22`, '', gold, 1.4);
    gem(flick * 6 - 16, 23, 0.75);
  });
  // Wind trails behind the head even when the torso reverses direction.
  if (!monk && !archer) {
    const length =
      sovereign || wraith || saint ? 121 : assassin || empress ? 96 : hero || master || demon ? 79 : 48;
    const gloss = saint || master ? '#b6a9bd' : '#514355';
    local(head, 0, () => {
      const tip = -length - p.wind * 0.9;
      const drop = length * 0.55 - p.wind * 0.8 + 6 * Math.cos(time * 2.8);
      path(
        `M-6 -12 C-26 -8 -37 ${drop + 15} ${tip} ${drop - 4} C${tip + 20} ${drop + 30} -47 ${drop + 34} -13 13Z`,
        grad(-25, 8, tip, drop, hair, hair, gloss, hair),
        ink,
        1.6,
      );
      for (let i = 0; i < 7; i++) {
        const flutter = Math.sin(time * 2.8 + i * 0.65);
        const x = tip + i * 3 + 9 * flutter + 8 * Math.sin(i * 4.67);
        const y = drop + i * 4 + 6 * Math.cos(time * 3 + i * 0.75);
        const offset = (assassin ? -21 : -11) + i * 2;
        const bend = -38 - 9 * flutter;
        path(
          `M-3 ${offset} C-31 ${offset + 5} ${bend} ${y + 12} ${x} ${y - 6} C${x + 31} ${y + 26} -32 ${y * 0.71} -6 10Z`,
          grad(-12, 0, x, y, hair, gloss, hair, hair),
          i === 0 ? ink : gloss,
          i === 0 ? 1.55 : 0.45,
        );
        path(
          `M-8 ${offset} C-36 ${offset + 8} ${bend - 3} ${y + 12} ${x - 12} ${y - 13}`,
          '',
          i % 3 === 0 ? gloss : hair,
          1,
        );
      }
    });
  }
  local(head, p.head + p.lean * 0.33, () => {
    if (archer) path('M-24 17 Q-32 -22 3 -26 L22 -7 10 20Z', shade, ink, 2.7);
    path(
      'M-13 12 Q-24 -17 -3 -19 Q13 -21 15 -6 L18 2 14 4 12 14 4 17 -5 14Z',
      monk ? '#b96433' : hair,
      ink,
      2.6,
    );
    path('M-12 -1 L17 -6 18 3 13 14 6 17 -8 13Z', ink, ink);
    path('M-6 3 L16 1 11 14 5 16Z', puppet ? high : boot, shade, 1);
    path('M-3 -4 Q9 -6 15 -3 L12 1 Q4 3 -3 -4', monk ? '#cf8865' : '#b37c61');
    path('M1 -3 Q10 -1 14 -3 L10 0Z', ink);
    path('M5 -2 L13 -2 9 0Z', light);
    path('M1 -5 L13 -3', '', ink, 1.2);
    path('M5 5 L14 3 M7 8 L12 7', '', trim, 0.8);
    if (!monk) {
      path('M-15 9 Q-25 -9 -6 -18 Q13 -21 17 -7 L5 -11 -3 6 -1 -5 -14 22Z', hair, ink, 1.5);
      path('M-16 0 Q-12 -16 5 -15 L-6 -11 -11 4Z', saint ? '#c2d7e7' : '#514560');
      path('M0 -9 Q-4 5 -11 13', '', saint ? high : shade, 1.3);
    }
    if (id === 'hook_ferryman') {
      path('M-49 -4 Q-24 -15 -4 -35 L43 -5 Q0 0 -49 -4Z', shade, trim, 2);
      for (let j = -38; j < 37; j += 10) path('M-4 -33 L' + j + ' -6', '', cloth, 1.5);
      path('M-12 4L17 3 6 28 -13 17Z', cloth, ink);
      ribbon([-23, -8], 89, 5, 9, sash, 1);
    } else if (id === 'salt_cutthroat') {
      path('M-22 0Q-21 -33 8 -21L23 -7 -2 -9Z M-12 4 L19 2 9 20 -12 14Z', cloth, ink);
      path('M-17 -7L16 -12 M-11 8L14 6', '', trim, 2);
      ribbon([-16, -5], 82, 10, 15, sash, 1);
    } else if (id === 'snow_weaver') {
      path('M-19 -2 L-24 -28 -11 -21 -2 -40 6 -21 22 -32 17 -7Z', cloth, trim, 1.7);
      gem(1, -17, 1.6);
      path('M-14 3 L18 4 12 22 -4 38 -14 15Z', '#c6f4ffe0', trim, 1);
      ribbon([-14, -8], 127, 7, 12, cloth, 1);
    } else if (id === 'ash_exorcist') {
      path('M-24 -3 L-17 -37 -1 -31 11 -39 22 -5Z', shade, trim, 2);
      for (const x of [-14, 0, 14])
        local([x, -11], -x + flutter * 5, () => {
          path('M-6 0 H6 V33 L0 30 -6 33Z', cloth, ink, 1);
          path('M0 3V23M-4 8H4M-4 12L4 17 -4 21', '', sash, 1.6);
        });
    } else if (id === 'ink_oracle') {
      path('M-22 -7 L21 -8 19 3 -16 7Z', ink, trim, 1.4);
      ribbon([-16, -5], 104, 10, 12, shade, 1);
      local([0, -39 + flutter * 4], 0, () => {
        path('M-24 0Q0 -21 24 0Q0 19 -24 0Z', ink, light, 1.5);
        disk(0, 0, 7, light);
        disk(1, 0, 4, ink);
      });
    } else if (id === 'red_headsman') {
      path('M-26 21L-26 -13 -13 -31 7 -28 23 -10 15 15 1 26 -12 17Z', cloth, ink, 3);
      path('M-16 -6L20 -3 9 4 -12 3Z M-4 12L11 9 4 19Z', ink);
      path('M2 -2L15 -1 8 1Z', gold);
      path('M-19 -4L-34 -35 -7 -12 M10 -11L24 -34 21 -6', trim, ink);
      ribbon([-19, -9], 101, 13, 7, cloth, 1);
    } else if (hero) {
      path(
        'M-44 -8 Q-23 -15 -4 -33 Q13 -22 39 -5 Q-4 -1 -44 -8Z',
        grad(-1, -32, -3, -4, '#ffda8a', '#ce863b', '#57312b'),
        ink,
        2.6,
      );
      for (let i = -37; i < 37; i += 7) path(`M-4 -31 L${i} -7`, '', '#ffd475', 0.9);
      path('M-31 -14 Q-6 -10 25 -13 L33 -8 Q-5 -6 -38 -11Z', boot);
      path('M-42 -8 Q-1 -4 38 -5', '', gold, 2);
      for (let i = 0; i < 4; i++)
        path(
          `M${-14 - i * 6} ${-23 + i * 4} Q-6 ${-20 + i * 4} ${9 + i * 6} ${-22 + i * 4}`,
          '',
          '#512d25aa',
          0.8,
        );
      disk(-4, -32, 4, boot, gold, 1);
      path('M-13 -8 Q-11 12 6 16 L15 12', '', trim, 1);
    } else if (id === 'magistrate_yan') {
      path(
        'M-26 -2 L-21 -36 Q-4 -41 21 -35 L24 -4Z M-16 -25L-69 -31 -64 -20 -13 -16 M14 -25L66 -26 61 -19 14 -16',
        ink,
        trim,
        1.6,
      );
      path('M-22 -10 Q-3 -18 21 -10 L21 -4 -19 -4Z', cloth, gold, 1);
      path('M-18 0 L21 -1 12 21 1 24 -10 15Z', sash, trim, 2);
      path('M-9 3 L15 2 5 7Z', light);
      gem(2, -11, 1);
      ribbon([-20, -12], 86, 10, 10, cloth, 1);
    } else if (id === 'court_bailiff') {
      path('M-23 10 Q-33 -31 -5 -32 L25 -9 17 -3 6 -8 -9 20Z', cloth, trim, 2);
      path('M-9 -1L18 -3 11 19 -2 20Z', shade, ink, 2);
      for (let j = -6; j <= 12; j += 5) path(`M${j} 6l-2 12`, '', trim, 2);
      path('M-18 -12L-25 -43 0 -25Z', sash, ink, 2);
    } else if (id === 'silk_witness') {
      path('M-22 -24 Q-36 -54 -3 -40 L14 -20 -9 -10Z', hair, ink, 2);
      path('M-18 -3L19 -4 18 5 -11 10Z', shade, trim, 1);
      path('M-9 7Q2 15 18 4L10 34 -12 24Z', '#fbe4ebcf', trim, 1);
      ribbon([-16, -3], 120, 8, 12, trim, 1);
      for (const j of [-1, 1]) gem(j * 13, -19, 1);
    } else if (id === 'abbot_shen') {
      path('M-25 1 L-26 -28 -17 -21 -12 -38 0 -25 11 -42 17 -19 24 -23 18 -1 Q2 -12 -25 1Z', sash, trim, 2);
      gem(3, -15, 1.5);
      path('M-6 8 Q8 12 16 7 Q15 41 -11 52 L-5 34 -18 39 Q-5 24 -6 8Z', hair, ink, 1.5);
      for (let j = -4; j < 6; j++) disk(j * 6 - 2, 22 - j * j * 0.52, 4, boot, trim, 1);
    } else if (id === 'bell_keeper') {
      path('M-27 13 Q-32 -38 5 -36 L23 -11 15 1 4 -10 -7 0 -14 20Z', cloth, ink, 2);
      path('M-12 1 L18 -4 13 16 2 22 -7 15Z', shade, trim, 1.3);
      path('M-5 3 L13 0 5 6Z', light);
      ribbon([-19, -12], 76, 16, 8, sash, 1);
    } else if (id === 'reed_lancer') {
      path('M-32 -2 L-4 -34 36 -6 Q6 1 -32 -2Z', shade, trim, 2);
      path('M-20 -6L-4 -30 20 -7Z', cloth);
      ribbon([-16, -12], 85, 17, 10, sash, 1);
    } else if (sovereign) {
      for (const m of [-1, 1])
        local(
          [-2, -10],
          0,
          () => {
            path(
              'M-9 1 Q-37 -9 -30 -42 L-20 -25 -11 -28 -15 -17 1 -7Z',
              grad(-25, -30, 0, -6, trim, sash, ink),
              ink,
              2,
            );
            path('M-27 -33 Q-25 -17 -9 -7', '', trim, 2);
          },
          m,
          1,
        );
      path('M-22 -4 L-12 -20 -2 -38 7 -20 19 -9 14 -5 4 -9 -6 -4Z', shade, trim, 1.5);
      gem(1, -15, 1.2);
      path('M-4 4 L7 8 16 4 11 22 5 16 2 27 -3 16 -13 22Z', sash, trim, 1.3);
      path('M0 7 L3 16 M6 10 L7 16 M11 9 L10 14', '', light, 1);
    } else if (reef) {
      path('M-18 10 L-23 -16 -34 -34 -10 -22 Q10 -23 21 -5 L-6 -4 -4 9Z', shade, ink, 2);
      path('M-29 -29 L-12 -12 15 -8 M-20 -17 L-9 -5 18 -5 M-19 -9 L-10 0 -19 3', '', trim, 1.8);
      path('M-2 3 L21 1 14 16 4 20Z', sash, ink, 1.6);
      ribbon([-21, -20], 91, 22, 10, sash, 1.3);
    } else if (wraith) {
      path('M-25 19 Q-35 -8 -10 -38 L23 -33 11 -22 24 -3 15 -7 5 -13 -10 6 -6 22Z', cloth, ink, 2.4);
      path('M-21 7 L-8 -20 6 -17 17 -10 M-14 -30 L12 -29', '', trim, 1.5);
      path('M-11 3 Q-6 -17 15 -6 L19 2 13 13 3 20 -5 14Z', '#ffeac6', ink, 1.8);
      path('M-2 -2 L14 -3 6 2Z M9 6 L15 4 11 9Z', sash);
      ribbon([-12, -12], 79, 14, 5, light, 2);
    } else if (general || empress || demon || puppet) {
      path('M-13 -7 L-27 -33 -10 -19 -4 -37 4 -20 17 -33 13 -8 1 -4Z', sash, ink, 2.4);
      path('M-24 -29 L-8 -13 -4 -31 1 -13 15 -30 M-14 -11 L2 -7 12 -10', '', trim, 2);
      gem(3, -12, 0.96);
      if (general) {
        path('M-21 15 L-17 -14 Q-4 -27 16 -11 L23 -3 2 -5 -3 8 -3 18Z', boot, ink, 2);
        path('M-18 -10 L19 -5 M-18 -4 L-4 1 M-19 2 L-5 8 M-20 8 L-6 14', '', trim, 1.7);
        ribbon([-9, -22], 71, 16, 14, sash, 1.8);
      }
      if (puppet) {
        path('M-19 -14 H13 L17 6 7 19 -8 12Z', shade, trim, 1.6);
        path('M-14 -6 L15 -4 14 0 -8 1Z', ink);
        disk(8, -2, 2.5, light);
        for (let i = 0; i < 3; i++) path(`M${i * 4 - 2} 5 v7`, '', trim, 1);
      }
      if (demon) path('M-12 -7 Q-35 -18 -24 -40 Q-22 -21 -6 -16Z', boot, trim, 1.7);
      if (empress) for (let i = 0; i < 4; i++) disk(-18 - i * 3, -13 + i * 6, 2, trim);
    } else if (bandit || archer) {
      path('M-18 -10 L18 -7 17 -3 -19 -4Z', sash, ink, 1.1);
      ribbon([-14, -7], 62, 10, 6, sash, 0.8);
    } else if (monk) gem(8, -8, 0.68);
    else if (!saint) {
      disk(-9, -19, 10, hair, ink);
      path('M-25 -16 L6 -20 M-20 -14 L-1 -17', '', trim, 2);
      gem(-12, -16, 0.75);
    }
  });
  if (master)
    local(head, p.head, () => {
      path('M-14 5 Q-24 23 -17 34 L-9 21 -6 42 2 26 5 36 Q14 19 12 10 L8 15 -3 11Z', hair, ink, 1.6);
      path('M-9 11 L-15 26 M-6 15 L-4 32 M4 17 L5 27', '', high, 1.4);
    });
  if (!monk && !archer && !general && !puppet)
    local(head, 0, () => {
      path('M-12 -6 Q-17 12 -1 23 Q-10 12 -8 -3 M-16 -1 Q-15 25 -24 37 Q-11 27 -12 4', hair);
      path('M-11 -4 Q-12 13 -3 19', '', saint ? high : '#664f50', 0.95);
    });
  if (!monk && !general) ribbon([shoulder[0] - 4, shoulder[1] - 10], hero ? 86 : 60, 26, 6, sash, 1.5);
  local(shoulder, p.lean, () => {
    path('M-16 -17 Q-3 -10 14 -12 L15 -4 7 2 -14 -6Z', sash, ink, 1.6);
    path('M-13 -13 L6 -6 14 -9', '', trim, 1.3);
  });
  arm(grip, true);
  drawUnfolding(c,id,head,time,growth,reach,true);
  if (hero && w === 'jian') {
    const knot = polar(grip, -24, p.blade);
    const end = polar(knot, 31, 113 + p.wind * 0.6 + 9 * flick);
    limb(knot, end, 31, () => {
      path('M0 0 L-2 11 -5 31 0 28 4 31 2 11Z', sash, ink, 1);
      disk(0, 9, 2.9, trim, ink, 1);
      path('M0 14 L-1 27', '', steel, 1);
    });
  }
  weapon(grip, p.blade);
  glove(grip, p.blade);
  drawSummit(c,id,head,time,growth,sky,reach,true);
  if (p.glow > 0) aura(grip, 27, light, p.glow * 0.65);
  return { base: polar(grip, w === 'qiang' ? 98 : 12, p.blade), tip: polar(grip, bladeLength, p.blade) };
}
