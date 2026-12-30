// ==========================================================
// splash.js : 시작 화면. 집을 짓고 깃발을 꽂은 뒤, 화면이 멀어지며 집 둘레의 땅이 넓어짐 (2.5초)
//  누르면 바로 넘어감. 고른 과정은 plan/splash-icon-preview.html의 A
// ==========================================================
(() => {
  const box = $('splash'), cv = $('splashArt'), g = cv.getContext('2d'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const D = Math.min(3, devicePixelRatio || 1), W = innerWidth, H = innerHeight, CX = W / 2, CY = Math.round(H * .45), LEN = 2500, R = 5.6;
  cv.width = Math.round(W * D); cv.height = Math.round(H * D);
  const clamp = v => Math.max(0, Math.min(1, v)), out = t => 1 - Math.pow(1 - clamp(t), 3), smooth = t => { t = clamp(t); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
  const ROOF = Array.from({ length: 9 }, (_, i) => [14 - i, 11 + i, 2 * i + 4, 1, 't4']), HOUSE = [...ROOF, [8, 20, 16, 8, 't4'], [8, 20, 16, 1, 't3'], [14, 22, 4, 6, 'bg']]; // 32칸 도트 그림
  const FLAG = [[15, 3, 2, 9, 'num'], ...[3, 5, 7, 8, 7, 5, 3].map((w, i) => [17, 3 + i, w, 1, i > 3 ? 'flagDim' : 'flag'])];
  // 집 둘레의 땅: 정해 둔 판에서 가져옴 (게임과 같은 숫자)
  const land = createGame(12345), rnd = (x, y) => { const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return v - Math.floor(v); }, L = [], pics = {};
  for (let x = -6; x <= 6; x++) for (let y = -6; y <= 6; y++) { const d = Math.hypot(x, y * 1.05) + (x || y ? rnd(x, y) * 1.5 : 0); if (d <= R) L.push({ x, y, at: Math.pow(d / R, .8) * .86, n: !x && !y ? '' : land.mine(x, y) ? 'flag' : land.count(x, y) ? 'B' + land.count(x, y) : '' }); }
  function put(n, color, cx, cy, k) {
    const [w, h, art] = SHAPES[n]; let s = pics[n + color];
    if (!s) { s = pics[n + color] = document.createElement('canvas'); s.width = w * 10 + 8; s.height = h * 10 + 8; const c = s.getContext('2d'); c.translate(4, 4); c.scale(10, 10); c.fillStyle = c.strokeStyle = color; c.lineCap = c.lineJoin = 'round'; art(c); }
    const q = k / 10; g.drawImage(s, cx - s.width * q / 2, cy - s.height * q / 2, s.width * q, s.height * q);
  }
  function draw(e) {
    const C = COLORS[theme], z = smooth((e - 860) / 1250), U = 172 * Math.pow(Math.min(34, W / 11.4) / 172, z), oy = CY - 30 * z, gap = Math.max(1, U / 16);
    const fill = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
    g.setTransform(D, 0, 0, D, 0, 0); g.globalAlpha = 1; fill(0, 0, W, H, C.bg);
    const f = clamp((e - 700) / 250); if (f) {
      g.globalAlpha = f; fill(0, 0, W, H, C.hid);
      for (let x = -Math.ceil(W / U); x <= W / U; x++) fill(CX + (x + .5) * U - gap, 0, gap, H, C.grid); for (let y = -Math.ceil(H / U); y <= H / U; y++) fill(0, oy + (y + .5) * U - gap, W, gap, C.grid);
    }
    for (const t of L) {
      const p = out(((e - 840) / 1150 - t.at) / .14); if (p <= 0) continue;
      const X = CX + t.x * U, Y = oy - t.y * U, k = .55 + .45 * p, s = (U - gap) * k; if (X < -U || X > W + U || Y < -U || Y > H + U) continue;
      g.beginPath(); if (g.roundRect) g.roundRect(X - s / 2, Y - s / 2, s, s, U * .08); else g.rect(X - s / 2, Y - s / 2, s, s);
      g.globalAlpha = clamp(p * 2.2); if (t.n !== 'flag') { g.fillStyle = C.cell; g.fill(); if (p < 1) { g.globalAlpha = (1 - p) * .6; g.fillStyle = C.t4; g.fill(); g.globalAlpha = clamp(p * 2.2); } }
      if (t.n) put(t.n, t.n === 'flag' ? C.flag : C.num, X, Y, U / 16 * k);
    }
    g.globalAlpha = 1; const px = 6 * U / 172, hx = CX - 16 * px, hy = oy - 19.5 * px, rows = Math.floor(clamp((e - 80) / 550) * 17), drop = (e - 680) / 160; // 집은 아래부터 한 줄씩
    for (const [x, y, w, h, c] of HOUSE) for (let j = 0; j < h; j++) if (28 - y - j <= rows) fill(hx + x * px, hy + (y + j) * px, w * px + .3, px + .3, C[c]);
    if (drop > 0) { g.globalAlpha = clamp(drop * 3); for (const [x, y, w, h, c] of FLAG) fill(hx + x * px, hy + (y - 8 * (1 - clamp(drop))) * px, w * px + .3, h * px + .3, C[c]); }
    const m = clamp((e - 1950) / 130); if (m) { // MINE이 쿵
      g.save(); g.translate(CX + 2, CY + 222); g.scale(1.5 - .5 * m * m, 1.5 - .5 * m * m); g.globalAlpha = clamp(m * 2); g.fillStyle = C.t4; g.font = '48px Px11'; g.textAlign = 'center'; g.textBaseline = 'middle'; if ('letterSpacing' in g) g.letterSpacing = '4px'; g.fillText('MINE', 0, 0); g.restore();
    }
  }
  let over = false; const t0 = performance.now();
  const end = () => { if (over) return; over = true; ready.finally(() => { box.classList.add('out'); setTimeout(() => box.remove(), 160); }); };
  const step = () => { if (over) return; const e = performance.now() - t0; draw(calm ? LEN : Math.min(e, LEN)); if (e < LEN) requestAnimationFrame(step); };
  document.fonts.load('48px Px11').catch(() => {}); step(); setTimeout(end, calm ? 700 : LEN);
  box.addEventListener('pointerdown', e => { e.preventDefault(); end(); });
  box.draw = draw; // 시험용
})();
