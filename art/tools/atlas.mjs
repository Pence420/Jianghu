// Run with Node and Playwright (Chrome). All paths are drawn at the final texel density.
import { chromium } from 'playwright';
import { writeFileSync } from 'node:fs';
const browser = await chromium.launch({ channel: 'chrome' });
try {
  const page = await browser.newPage();
  const data = await page.evaluate(() => {
    const c = document.createElement('canvas');
    c.width = c.height = 4096;
    const g = c.getContext('2d');
    let seed = 29;
    const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    function path(d, fill, w = 0) {
      const p = new Path2D(d);
      if (w) {
        g.strokeStyle = fill;
        g.lineWidth = w;
        g.stroke(p);
      } else {
        g.fillStyle = fill;
        g.fill(p);
      }
    }
    function dot(x, y, r, col) {
      g.fillStyle = col;
      g.beginPath();
      g.arc(x, y, r, 0, 2 * Math.PI);
      g.fill();
    }
    function rect(x, y, w, h, col) {
      g.fillStyle = col;
      g.fillRect(x, y, w, h);
    }
    function grad(x, y, u, v, ...colors) {
      const a = g.createLinearGradient(x, y, u, v);
      colors.forEach((col, i) => a.addColorStop(i / (colors.length - 1), col));
      return a;
    }
    // Face in portrait mesh coordinates. Mirrored tapered strokes, clipped amber irises.
    g.save();
    g.translate(1024, 1000);
    g.scale(26, 22);
    g.translate(0, -90);
    rect(
      -40,
      44,
      80,
      95,
      grad(-34, 0, 34, 0, '#ad6663', '#e9aa8f', '#ffd7b7', '#ffe0c1', '#f7c7ac', '#db907f', '#a96361'),
    );
    path('M-34 78L-10 73L1 76L9 71L32 80V45H-34Z', '#a34a513e');
    for (const s of [1, -1]) {
      g.save();
      g.scale(s, 1);
      path('M2 87L26 80L21 91L12 94L5 93Z', '#ad58534a');
      path('M3 85Q15 80 25 81L20 82Q15 82 4 87Z', '#211928');
      path('M3 85L1.5 83L5 85L14 82L4 87Z', '#32202b');
      path('M5 89Q11 85 21 87Q13 86 5 89', '#793f47');
      const eye = 'M5 91Q10 88 21 88Q16 95 5 91';
      g.save();
      g.clip(new Path2D(eye));
      path(eye, grad(0, 88, 0, 93, '#958598', '#fff5ed', '#fff9f6'));
      dot(12.5, 89.55, 3.43, '#190f21');
      dot(12.5, 89.55, 2.92, grad(0, 89, 0, 93, '#3b2022', '#bd6730', '#ffd176'));
      for (let i = 0; i < 21; i++) {
        let a = i * 0.31;
        path('M12.5 89.55l' + 3 * Math.sin(a) + ' ' + 3 * Math.cos(a), '#2b101949', 0.1);
      }
      dot(12.5, 89.5, 1.69, '#180f20');
      dot(11.1, 89.55, 0.58, 'white');
      dot(13.9, 91.1, 0.25, '#fff7cb');
      g.restore();
      path('M4 92Q7 88 16 87.6L23 86L20 89Q12 88 4 92', '#190f22');
      path('M5 91Q13 95 21 88Q16 95.5 5 91', '#48232b');
      path('M11 94L17 93L14 94.4Z', '#ae5b55');
      path('M28 94L22 103L28 99L22 118L35 105Z', '#9e465038');
      path('M1 105Q4 103 5 105L3 104.8Z', '#783b40');
      g.restore();
    }
    path('M0 91L.8 100L4 103L0 106L-2 105L1 103Z', '#ac555551');
    path('M-1 99L0 103L-1.8 103Z', '#fff0d6');
    path('M-10 114Q-6 114 0 112.95L10 113.4L1 114.3Z', '#572733');
    path('M-5 116L5 115.6L0 117Z', '#b66361');
    path('M-3 115L1 114.9L-2 115.4Z', '#fff2d3');
    g.restore();
    // Ink-blue locks with broken, directional reflection bands.
    rect(2048, 0, 2048, 2048, '#151421');
    for (let i = 0; i < 1400; i++) {
      const x = 2058 + rand() * 2025,
        y = 490 + 95 * Math.sin(x * 0.012) + rand() * 110;
      const col = grad(0, y - 230, 0, y + 420, '#0e0e1c', '#202233', '#505879', '#252639', '#121323');
      g.globalAlpha = 0.25 + rand() * 0.74;
      path('M' + x + ' 0q-22 530 0 1024t0 1024', i % 4 ? col : '#0d0d19', rand() * 9 + 0.6);
      if (i % 7 === 0) path('M' + (x - 11) + ' ' + y + 'l6 -60l-1 113Z', '#959fc3');
    }
    g.globalAlpha = 1;
    // Jacket, layered lapels and neck. Projection shares the portrait's centreline.
    g.save();
    g.beginPath();
    g.rect(3072, 0, 1024, 2048);
    g.clip();
    g.translate(3584, 50);
    g.scale(4.7, 9.6);
    g.translate(0, -98);
    rect(-110, 90, 220, 232, grad(-97, 0, 97, 0, '#777c93', '#d6d1cd', '#fff4db', '#e1dfdb', '#948d97'));
    for (const side of [1, -1]) {
      g.save();
      g.scale(side, 1);
      path('M33 125L12 226L85 155L72 149Z M90 201L16 247L82 215Z M69 253L-9 272L56 267Z', '#5f617137');
      path('M85 175L63 246L67 146L86 170Z', '#34405866');
      path('M84 153L64 226L73 176Z', '#fff1dd');
      g.restore();
    }
    path('M-46 96H46L0 196Z', grad(0, 117, 0, 187, '#a55f52', '#e7a580', '#ffd0a6', '#efa886'));
    for (const side of [1, -1]) {
      g.save();
      g.scale(side, 1);
      path('M-24 134L-12 165L0 178L-15 165Z', '#ad5f55aa');
      g.restore();
    }
    for (const side of [1, -1]) {
      g.save();
      g.scale(side, 1);
      path('M-27 123Q-11 182 51 235L59 263Q-21 190 -32 126Z', '#fff7e5');
      path(
        'M-31 125Q-13 188 66 250L56 283Q-29 202 -46 128Z',
        grad(-36, 0, 59, 0, '#18203a', '#384467', '#111c35'),
      );
      path('M-33 127Q-15 190 64 252M-42 125Q-24 193 57 276', '#d5ae69', 0.85);
      for (let j = 0; j < 16; j++) {
        const t = j / 16,
          x = -37 + 34 * t + 62 * t * t,
          y = 130 + 135 * t;
        path('M' + x + ' ' + y + 'l3 2l-1 4l-3 -2Z', '#e9bb6866', 0.42);
      }
      g.restore();
    }
    g.restore();
    // Layered robe. Panels wrap at the centre front and back.
    g.save();
    g.translate(0, 2048);
    rect(0, 0, 4096, 2048, '#17243e');
    for (let k = 0; k < 4; k++) {
      g.save();
      g.translate(k * 1024, 0);
      if (k % 2) {
        g.translate(1024, 0);
        g.scale(-1, 1);
      }
      path(
        'M0 0H528L317 2048H0Z',
        grad(0, 0, 417, 38, '#babac4', '#fcf1da', '#dddce0', '#fff8e9', '#aeaab6'),
      );
      path('M545 0L334 2048M570 0L359 2048', '#d7ad67', 6);
      for (let j = 0; j < 10; j++) {
        const x = j * 114;
        path('M' + x + ' 0l-102 2048h75Z', '#0a123135');
        path('M' + x + ' 0l-60 2048h42Z', '#f6f6ff16');
      }
      // Bamboo hand embroidery
      for (const [x, y, a, sc] of [
        [70, 2040, 0.21, 1],
        [250, 2000, -0.15, 0.63],
        [690, 2010, 0.12, 1.3],
        [785, 1860, -0.14, 0.74],
      ]) {
        g.save();
        g.translate(x, y);
        g.rotate(a);
        g.scale(sc, sc);
        const ink = x > 400 ? '#d8b779ab' : '#2a3c58aa';
        for (let i = 0; i < 6; i++) {
          g.rotate(0.055 * rand() - 0.035);
          path('M-7 0L-5 -127H5L7 0Z', ink);
          rect(-9, -132, 18, 4, ink);
          g.translate(0, -135);
          if (i < 1) continue;
          g.save();
          g.scale(i % 2 ? 1 : -1, 1);
          path('M0 0Q60 -70 153 -61', ink, 3);
          for (let b = 0; b < 6; b++) {
            g.save();
            g.translate(30 + b * 20, -30 - b * 6);
            g.rotate(b % 2 ? -0.95 : 0.64);
            path('M0 0Q38 4 70 41Q25 31 0 0', ink);
            g.restore();
          }
          g.restore();
        }
        g.restore();
      }
      g.restore();
    }
    for (let i = 0; i < 2048; i += 4) rect(0, i, 4096, 1, '#10122b21');
    for (let i = 0; i < 4096; i += 4) rect(i, 0, 1, 2048, '#fef2e320');
    rect(0, 1890, 4096, 158, '#111b31');
    for (const y of [1895, 1908, 1984, 1998]) rect(0, y, 4096, 4, '#deb578');
    for (let i = 0; i < 4096; i += 64)
      path('M' + i + ' 1946l32 -27l32 27l-32 27Z m14 0l18 -15l18 15l-18 15Z', '#d7ae72', 3);
    return c.toDataURL().split(',')[1];
  });
  writeFileSync(
    new URL('../references/lin-feng/moon-silk.png', import.meta.url),
    Buffer.from(data, 'base64'),
  );
} finally {
  await browser.close();
}
