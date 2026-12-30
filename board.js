// ==========================================================
// board.js : 게임판 그리기 (모든 그림을 2px 크기의 도트로)
//  z = 한 칸의 도트 수. 12 이상이면 게임, 4 이하면 지도
// ==========================================================
const PX = 2;                              // 도트 하나 = 화면 2px
const ZOOMS = [1, 2, 4, 8, 12, 16, 24];
const COLORS = {
  // hid 안 연 칸, grid 그 칸 선, cell 연 칸, done 푼 구역, line 구역 선, hidHard 고난도의 안 연 칸
  dark: { hid: '#070d16', grid: '#101b29', cell: '#17293e', done: '#0a1421', line: '#4a86ba', hidHard: '#17150d', bg: '#050c16', t1: '#0a1726', t2: '#1b3f63', t3: '#3d7db5', t4: '#6cc4ff', num: '#e6eef6', dim: '#5f7f9e', un: '#255a8c', uh: '#4a8cc4', flag: '#ff3b52', flagDim: '#a32f42', star: '#ffd23d', starDim: '#a88a2c', hardUn: '#5b5a3c', hardUh: '#8d8650' },
  light: { hid: '#bccad6', grid: '#aebecb', cell: '#f7fbfe', done: '#ccd8e2', line: '#3f6388', hidHard: '#cfc6a4', bg: '#dbe6ee', t1: '#c6d5e1', t2: '#93afc6', t3: '#3f6388', t4: '#0b2a4d', num: '#0b1f38', dim: '#5a7086', un: '#7497b6', uh: '#9dbad1', flag: '#c8102e', flagDim: '#b4495a', star: '#8a5a00', starDim: '#a8854a', hardUn: '#b39c5e', hardUh: '#cdba84' }
};
const BITS = {
  n1: ['.##..', '###..', '.##..', '.##..', '.##..', '.##..', '.##..'],
  n2: ['####.', '...##', '...##', '.###.', '##...', '##...', '#####'],
  n3: ['####.', '...##', '...##', '.###.', '...##', '...##', '####.'],
  n4: ['##.##', '##.##', '##.##', '#####', '...##', '...##', '...##'],
  n5: ['#####', '##...', '####.', '...##', '...##', '...##', '####.'],
  n6: ['.###.', '##...', '##...', '####.', '##.##', '##.##', '.###.'],
  n7: ['#####', '...##', '...##', '..##.', '..##.', '.##..', '.##..'],
  n8: ['.###.', '##.##', '##.##', '.###.', '##.##', '##.##', '.###.'],
  s1: ['.#.', '##.', '.#.', '.#.', '###'], s2: ['##.', '..#', '.#.', '#..', '###'], s3: ['##.', '..#', '##.', '..#', '##.'], s4: ['#.#', '#.#', '###', '..#', '..#'],
  s5: ['###', '#..', '##.', '..#', '##.'], s6: ['.##', '#..', '###', '#.#', '###'], s7: ['###', '..#', '.#.', '.#.', '.#.'], s8: ['###', '#.#', '###', '#.#', '###'],
  B1: ['..##.', '.###.', '####.', '..##.', '..##.', '..##.', '..##.', '..##.', '..##.', '..##.'].map(r => '.' + r + '.'),
  B2: ['.#####.', '##...##', '.....##', '.....##', '....##.', '...##..', '..##...', '.##....', '##.....', '#######'],
  B3: ['.#####.', '##...##', '.....##', '.....##', '..####.', '.....##', '.....##', '.....##', '##...##', '.#####.'],
  B4: ['....##.', '...###.', '..####.', '.##.##.', '##..##.', '##..##.', '#######', '....##.', '....##.', '....##.'],
  B5: ['#######', '##.....', '##.....', '######.', '.....##', '.....##', '.....##', '.....##', '##...##', '.#####.'],
  B6: ['.#####.', '##...##', '##.....', '##.....', '######.', '##...##', '##...##', '##...##', '##...##', '.#####.'],
  B7: ['#######', '.....##', '.....##', '....##.', '....##.', '...##..', '...##..', '..##...', '..##...', '..##...'],
  B8: ['.#####.', '##...##', '##...##', '##...##', '.#####.', '##...##', '##...##', '##...##', '##...##', '.#####.'],
  flag: ['##.......', '#####....', '########.', '#########', '########.', '#####....', '##.......', '##.......', '##.......', '####.....'],
  flagS: ['##....', '####..', '######', '####..', '##....', '##....', '###...'],
  mine: ['....#....', '.#..#..#.', '..#####..', '.##.####.', '#########', '.#######.', '..#####..', '.#..#..#.', '....#....'],
  mineS: ['..#..', '#.#.#', '.###.', '#####', '.###.', '#.#.#', '..#..'],
  home: ['.....#.....', '....###....', '...#####...', '..#######..', '.#########.', '###########', '.#########.', '.###...###.', '.###...###.', '.###...###.'],
  star: ['....#....', '....#....', '...###...', '#########', '.#######.', '..#####..', '..#####..', '.###.###.', '.#.....#.'],
  starO: ['....#....', '...#.#...', '...#.#...', '####.####', '.#.....#.', '..#...#..', '..#...#..', '.#..#..#.', '.##...##.'],
  dia: ['..#..', '.###.', '#####', '.###.', '..#..'],
  sun: ['.....#.....', '.#...#...#.', '..#.....#..', '....###....', '...#####...', '##.#####.##', '...#####...', '....###....', '..#.....#..', '.#...#...#.', '.....#.....'],
  moon: ['...####....', '..###......', '.###.......', '.##........', '.##........', '.###.....#.', '.####...##.', '..########.', '...######..', '....###....'],
  sound: ['....#......', '...##...#..', '.####....#.', '#####.#..#.', '#####..#.#.', '#####..#.#.', '#####.#..#.', '.####....#.', '...##...#..', '....#......'],
  mute: ['....#......', '...##......', '.####......', '#####.#...#', '#####..#.#.', '#####...#..', '#####..#.#.', '.####.#...#', '...##......', '....#......'],
  cup: ['.#########.', '###########', '#.#######.#', '#.#######.#', '.#.#####.#.', '...#####...', '....###....', '.....#.....', '....###....', '...#####...'],
  d0: ['###', '#.#', '#.#', '#.#', '###'], d9: ['###', '#.#', '###', '..#', '##.']
};
['1', '2', '3', '4', '5', '6', '7', '8'].forEach(n => { BITS['d' + n] = BITS['s' + n]; });
const bitSvg = name => { // 버튼 그림
  const b = BITS[name], w = Math.max(...b.map(r => r.length));
  let d = ''; b.forEach((r, y) => { for (const m of r.matchAll(/#+/g)) d += `M${m.index} ${y}h${m[0].length}v1h-${m[0].length}z`; });
  return `<svg viewBox="0 0 ${w} ${b.length}" width="${w * 4}" height="${b.length * 4}" shape-rendering="crispEdges" aria-hidden="true"><path fill="currentColor" d="${d}"/></svg>`;
};

function createBoard(canvas, getGame) {
  const g = canvas.getContext('2d');
  const view = { x: 0, y: 0, zi: 5 };      // 화면 한가운데의 칸 좌표, 확대 단계
  let W = 0, H = 0, W0 = 0, H0 = 0, scale = 1, anim = null; // W0: 보이는 크기, W: 그리는 크기(확대 중엔 더 넓게), scale: 확대 중에만 1이 아님
  let C = COLORS.dark, asked = false, press = null;
  let fx = [], shake = 0;                  // 지금 보이는 효과들, 흔들림이 시작된 때
  const calm = matchMedia('(prefers-reduced-motion: reduce)'), WAVE = 620;
  const sprites = new Map(), minis = new Map();
  const zoom = () => ZOOMS[view.zi];

  function sprite(name, color, k) {        // 도트 그림을 한 번만 만들어 두고 다시 씀
    const id = name + color + k; let s = sprites.get(id);
    if (!s) {
      const b = BITS[name]; s = document.createElement('canvas');
      s.width = Math.max(...b.map(r => r.length)) * k; s.height = b.length * k;
      const c = s.getContext('2d'); c.fillStyle = color;
      b.forEach((r, y) => [...r].forEach((v, x) => { if (v === '#') c.fillRect(x * k, y * k, k, k); }));
      sprites.set(id, s);
    }
    return s;
  }
  const put = (name, color, cx, cy, k = 1) => { const s = sprite(name, color, k); g.drawImage(s, Math.round(cx - s.width / 2), Math.round(cy - s.height / 2)); };
  const box = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  // 칸 (x, y)의 왼쪽 위 도트 자리
  const sx = x => Math.round(W / 2 + (x - view.x - 0.5) * zoom());
  const sy = y => Math.round(H / 2 + (view.y - y - 0.5) * zoom());

  function resize() {
    const r = canvas.parentElement.getBoundingClientRect();
    W0 = Math.ceil(r.width / PX); H0 = Math.ceil(r.height / PX); draw();
  }
  function fit() {                         // 확대·축소 중에는 가장자리가 비지 않게 1.5배 넓게 그림
    const m = scale === 1 ? 0 : .25, w = W0 + 2 * Math.ceil(W0 * m), h = H0 + 2 * Math.ceil(H0 * m), t = canvas.style;
    if (W !== w || H !== h) { W = canvas.width = w; H = canvas.height = h; t.width = w * PX + 'px'; t.height = h * PX + 'px'; t.left = (W0 - w) / 2 * PX + 'px'; t.top = (H0 - h) / 2 * PX + 'px'; }
    if (scale === 1) { t.transform = ''; return; }
    const z = zoom(), a = W / 2 - (view.x + .5) * z, b = H / 2 + (view.y - .5) * z; // 도트에 맞추느라 밀린 만큼 되돌려 떨림을 없앰
    t.transform = `translate(${(a - Math.round(a)) * PX * scale}px, ${(b - Math.round(b)) * PX * scale}px) scale(${scale})`;
  }
  // 크기를 r(한 칸의 도트 수, 소수도 됨)로. (px, py)는 제자리에 둠
  const real = () => zoom() * scale;
  function zoomTo(r, px, py) {
    r = Math.max(ZOOMS[0], Math.min(ZOOMS[ZOOMS.length - 1], r));
    const dx = px / PX - W0 / 2, dy = py / PX - H0 / 2, a = real(), off = i => Math.abs(Math.log(ZOOMS[i] / r));
    view.x += dx / a - dx / r; view.y -= dy / a - dy / r;
    let best = view.zi; ZOOMS.forEach((z, i) => { if (off(i) < off(best) - (best === view.zi ? .08 : 0)) best = i; });
    view.zi = best; scale = r / ZOOMS[best]; draw();
  }
  function run(ms, step, end) {            // 부드럽게 움직이기. stop()하면 바로 끝으로
    stop(); const t0 = performance.now(), me = anim = { finish() { anim = null; step(1); scale = 1; draw(); if (end) end(); } };
    const go = () => { if (anim !== me) return; const t = (performance.now() - t0) / ms; if (t >= 1) { me.finish(); return; } step(1 - Math.pow(1 - t, 3)); requestAnimationFrame(go); };
    if (calm.matches) me.finish(); else go();
  }
  function stop() { if (anim) anim.finish(); }
  function settle(px, py, end) {           // 손을 떼면 가장 가까운 또렷한 크기로 스르륵
    const a = real(); let i = 0; ZOOMS.forEach((z, k) => { if (Math.abs(Math.log(z / a)) < Math.abs(Math.log(ZOOMS[i] / a))) i = k; });
    run(160, t => { zoomTo(a * Math.pow(ZOOMS[i] / a, t), px, py); if (t === 1) view.zi = i; }, end);
  }
  function fly(x, y, zi, end) {            // 지도에서 누른 곳으로 다가가기
    const a = real(), dx = (x - view.x) * a, dy = (y - view.y) * a;
    run(380, t => { zoomTo(a * Math.pow(ZOOMS[zi] / a, t), W0 / 2 * PX, H0 / 2 * PX); const r = real(); view.x = x - dx * (1 - t) / r; view.y = y - dy * (1 - t) / r; if (t === 1) { view.zi = zi; view.x = x; view.y = y; } }, end);
  }
  function setTheme(t) { C = COLORS[t]; sprites.clear(); minis.clear(); draw(); }
  function draw() { if (!asked) { asked = true; requestAnimationFrame(() => { asked = false; paint(); }); } }

  function cells(z) {
    const game = getGame(), k = z === 24 ? 2 : 1;
    const x0 = Math.floor(view.x - W / 2 / z - 1), x1 = Math.ceil(view.x + W / 2 / z + 1), y0 = Math.floor(view.y - H / 2 / z - 1), y1 = Math.ceil(view.y + H / 2 / z + 1);
    const now = performance.now(), waves = fx.filter(f => f.kind === 'wave'), opens = fx.filter(f => f.kind === 'open');
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const X = sx(x), Y = sy(y), s = game.state(x, y), c = game.chunk(Math.floor(x / 10), Math.floor(y / 10)), mx = X + z / 2, my = Y + z / 2;
      let done = c.cleared, st = s;
      const f = done && waves.length ? waves.find(w => w.c === c) : null;
      if (f) {                             // 구역을 푼 물결: 빛이 지나간 칸부터 흐려짐
        const d = Math.hypot(x - f.x, y - f.y), r = Math.max(0, now - f.t) / WAVE * (f.far + 1.6);
        done = d < r - 1.5;
        if (!done && d < r) { box(X, Y, z - 1, z - 1, c.hard ? C.star : C.t4); front(s, x, y, z, k, mx, my); continue; }
        if (!done && f.auto.has(x + ',' + y)) st = 0;
      }
      let glow = 0;
      if (!f && st === 1) for (const o of opens) { // 누른 칸부터 차례로 열리고, 막 열린 칸은 잠깐 빛남
        const t = o.at.get(x + ',' + y); if (t === undefined) continue;
        const e = now - o.t - t; if (e < 0) st = 0; else if (e < 170) glow = e < 60 ? 2 : 1;
      }
      if (done && st) box(X, Y, z, z, C.done); else if (st === 1 || st === 3) box(X, Y, z - 1, z - 1, glow ? (glow > 1 ? C.t4 : C.t3) : C.cell);
      if (st === 0 || (st === 2 && !done)) {
        if (st === 0) {
          const down = press && press.x === x && press.y === y;
          box(X, Y, z, z, C.grid); box(X, Y, z - 1, z - 1, down ? C.t2 : c.hard ? C.hidHard : C.hid);
        } else { box(X, Y, z, z, C.grid); box(X, Y, z - 1, z - 1, c.hard ? C.hidHard : C.hid); }
      }
      if (x === 0 && y === 0 && st === 1) { z >= 16 ? put('home', C.t4, mx, my, k) : z >= 12 ? put('home', C.t4, mx, my) : box(X + 1, Y + 1, z - 3, z - 3, C.t4); continue; }
      const goal = game.goalAt(x, y);
      if (goal && st === 0) { put('dia', C.num, mx - .5, my - .5, z >= 24 ? 2 : 1); continue; }
      if (st === 2) z >= 16 ? put(z === 24 ? 'flagS' : 'flag', done ? C.flagDim : C.flag, mx, my, k) : z >= 12 ? put('flagS', done ? C.flagDim : C.flag, mx, my) : box(X + 2, Y + 2, 4, 4, done ? C.flagDim : C.flag);
      else if (st === 3) z >= 16 ? put(z === 24 ? 'mineS' : 'mine', done ? C.dim : C.t3, mx, my, k) : z >= 12 ? put('mineS', done ? C.dim : C.t3, mx, my) : box(X + 2, Y + 2, 4, 4, C.t3);
      else if (st === 1) {
        const n = game.count(x, y), col = done ? C.dim : glow > 1 ? C.bg : C.num;
        if (n) put((z === 16 ? 'B' : z === 8 ? 's' : 'n') + n, col, mx, my, z === 24 ? 2 : 1);
        if (goal && z >= 12) put('dia', C.t4, X + z - 4, Y + 4);
      }
    }
    lines(z);
  }
  function front(s, x, y, z, k, mx, my) { // 물결의 밝은 칸: 글자는 바탕색으로
    if (s === 2) put(z === 16 ? 'flag' : z >= 12 ? 'flagS' : 'dia', C.bg, mx, my, z === 24 ? 2 : 1);
    else if (s === 3) put(z === 16 ? 'mine' : z >= 12 ? 'mineS' : 'dia', C.bg, mx, my, z === 24 ? 2 : 1);
    else { const n = getGame().count(x, y); if (n) put((z === 16 ? 'B' : z === 8 ? 's' : 'n') + n, C.bg, mx, my, z === 24 ? 2 : 1); }
  }
  function ring(X, Y, r, p, c) { r = Math.round(r); X = Math.round(X); Y = Math.round(Y); box(X - r, Y - r, r * 2, p, c); box(X - r, Y + r - p, r * 2, p, c); box(X - r, Y - r, p, r * 2, c); box(X + r - p, Y - r, p, r * 2, c); }
  // 칸 위로 튀는 것들. 40ms마다 뚝뚝 끊겨 움직임
  function sparks(z) {
    const now = performance.now(), u = z / 16, rnd = (i, k) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
    for (const f of fx) {
      const e = now - f.t, t = Math.floor(e / 40) * .04, X = sx(f.x) + z / 2, Y = sy(f.y) + z / 2; if (e < 0) continue;
      if (f.kind === 'ring') {             // 손가락 밖으로 퍼지는 테두리 (깃발을 뺄 때는 안으로 모임)
        const p = Math.min(1, Math.floor(e / 30) * 30 / 270), q = f.back ? 1 - p : p;
        if (p < 1) ring(X, Y, z * (.6 + q * 1.9), Math.max(1, Math.round((q < .6 ? 3 : 2) * u)), C[f.color]);
      } else if (f.kind === 'flag') {      // 깃발이 손가락 위로 크게 솟았다 내려와 꽂힘
        const p = e < 60 ? e / 60 : e < 170 ? 1 : Math.max(0, 1 - (e - 170) / 110), n = Math.max(1, Math.round((1 + 2 * p) * u));
        if (e < 280) put('flag', C.flag, X, Math.max((H - H0) / 2 + 5 * n + 2, Y - p * z * 2.3), n); // 맨 위에서도 안 잘리게
      } else if (f.kind === 'boom') {
        if (e < 70) { box(X - z / 2, Y - z / 2, z - 1, z - 1, C.num); continue; }
        for (let i = 0; i < 18; i++) {
          const a = i / 18 * 6.283 + rnd(i, 1) * .3, v = 60 + rnd(i, 2) * 90, q = Math.max(1, Math.round((4 - i % 3) * u)); if (t > .3 + rnd(i, 3) * .3) continue;
          box(Math.round(X + Math.cos(a) * v * t * u), Math.round(Y + (Math.sin(a) * v * t + 130 * t * t) * u), q, q, i % 2 ? C.t4 : C.num);
        }
      } else if (f.kind === 'wave' && f.hard) {
        for (let i = 0; i < 6; i++) { const h = t - .42 - (i % 2) * .06; if (h >= 0 && h <= .75) put('star', C.star, X + (i - 2.5) * 62 * h * u, Y + (-(150 + rnd(i, 5) * 50) * h + 230 * h * h) * u); }
      } else if (f.kind === 'pole') {      // 거리 목표: 깃대가 올라왔다 내려감
        const down = Math.max(0, Math.min(1, (e - 1900) / 200)), h = Math.round(26 * u * Math.min(1, e / 260) * (1 - down)), w = Math.round(14 * u * Math.max(0, Math.min(1, (e - 240) / 160)) * (1 - down)), b = Math.round(Y + 6 * u), p = Math.max(1, Math.round(2 * u)), x = Math.round(X);
        box(x - 1, b - h, p, h, C.num); box(x - Math.round(4 * u), b, Math.round(8 * u), p, C.num);
        if (w) { const v = Math.round(8 * u), m = w >> 1; box(x - 1 + p, b - h, m, v, C.t4); box(x - 1 + p + m, b - h + Math.floor(e / 160) % 2, w - m, v, C.t4); }
      }
    }
  }
  function sectors(z, f) {
    for (let j = Math.floor((view.y - H / 2 / z) / 10) - 1; j <= Math.ceil((view.y + H / 2 / z) / 10); j++)
      for (let i = Math.floor((view.x - W / 2 / z) / 10) - 1; i <= Math.ceil((view.x + W / 2 / z) / 10); i++) f(i, j, sx(i * 10), sy(j * 10 + 9), z * 10);
  }
  function lines(z) {
    const game = getGame();
    sectors(z, (i, j, X, Y, w) => {
      box(X - 1, Y - 1, w, 1, C.line); box(X - 1, Y - 1, 1, w, C.line);
    });
    sectors(z, (i, j, X, Y, w) => {        // 고난도 구역: 굵은 노란 테두리와 별
      if (!game.isHard(i, j)) return;
      const ch = game.chunk(i, j), done = ch.cleared && !fx.some(f => f.c === ch && performance.now() - f.t < WAVE), c = done ? C.starDim : C.star;
      box(X - 1, Y - 1, w, 2, c); box(X - 1, Y + w - 2, w, 2, c); box(X - 1, Y - 1, 2, w, c); box(X + w - 2, Y - 1, 2, w + 1, c);
      const p = z >= 12 ? 15 : 11; box(X + (w - p >> 1), Y - (p >> 1), p, p - 2, C.bg); put(done ? 'star' : 'starO', C.star, X + w / 2, Y - 1);
    });
  }

  function mini(c) {                       // 지도용 작은 그림 (구역 하나 = 10 x 10)
    let m = minis.get(c);
    if (m && m.rev === c.rev) return m.cv;
    const cv = m ? m.cv : document.createElement('canvas'); cv.width = cv.height = 10;
    const q = cv.getContext('2d'); let any = false; q.clearRect(0, 0, 10, 10);
    for (let i = 0; i < 100; i++) {
      const s = c.s[i]; if (!s) continue; any = true;
      q.fillStyle = s === 1 ? (c.cleared ? C.t3 : C.un) : s === 2 ? (c.cleared ? C.un : C.flag) : C.t2;
      q.fillRect(i % 10, 9 - Math.floor(i / 10), 1, 1);
    }
    minis.set(c, { rev: c.rev, cv: any ? cv : null });
    return any ? cv : null;
  }
  function map(z) {
    const game = getGame(); g.imageSmoothingEnabled = false;
    const loaded = (i, j) => game.chunks.get((i + 100000) * 1000000 + (j + 100000));
    sectors(z, (i, j, X, Y, w) => {
      const c = loaded(i, j), m = c && mini(c); if (m) g.drawImage(m, X, Y, w, w);
      box(X, Y, 1, 1, C.t2);
      if (m) { g.fillStyle = C.bg; g.globalAlpha = .55; g.fillRect(X, Y, w, 1); g.fillRect(X, Y, 1, w); g.globalAlpha = 1; }
    });
    const hx = sx(0) + (z >> 1), hy = sy(0) + (z >> 1);
    g.fillStyle = C.t4;
    for (let x = hx % 4; x < W; x += 4) g.fillRect(x, hy, 1, 1);
    for (let y = hy % 4; y < H; y += 4) g.fillRect(hx, y, 1, 1);
    sectors(z, (i, j, X, Y, w) => {
      if (!game.isHard(i, j)) return;
      const c = loaded(i, j), done = c && c.cleared;
      if (z >= 2) { box(X + (w >> 1) - 6, Y + (w >> 1) - 5, 12, 11, C.bg); put(done ? 'star' : 'starO', C.star, X + w / 2, Y + w / 2); }
      else done ? put('dia', C.star, X + 5, Y + 5) : box(X + 4, Y + 4, 2, 2, C.star);
    });
    const far = Math.ceil(Math.max(Math.abs(view.x) + W / z, Math.abs(view.y) + H / z) / 100) * 100;
    const goals = z > 1 ? [10, 50] : [50]; for (let d = 100; d <= far; d += 100) goals.push(d);
    for (const d of goals) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = a * d, y = b * d, X = sx(x) + (z >> 1), Y = sy(y) + (z >> 1);
      if (X < -20 || Y < -20 || X > W + 20 || Y > H + 20) continue;
      const c = loaded(Math.floor(x / 10), Math.floor(y / 10)), got = c && game.state(x, y) === 1;
      box(X - 3, Y - 3, 7, 7, C.bg); put('dia', got ? C.num : C.t3, X + .5, Y + .5);
      if (d >= 100) { const t = String(d); let u = X - (t.length * 4 >> 1) + 1; box(u - 1, Y + 5, t.length * 4 + 1, 7, C.bg); for (const n of t) { g.drawImage(sprite('d' + n, got ? C.num : C.t3, 1), u, Y + 6); u += 4; } }
    }
    box(hx - 7, hy - 7, 15, 14, C.bg); put('home', C.t4, hx + .5, hy + .5);
  }
  function paint() {
    if (!W0 || !getGame()) return;
    fit();
    box(0, 0, W, H, C.bg);
    const z = zoom(), now = performance.now();
    fx = fx.filter(f => now - f.t < f.len);
    const move = shake && [[4, 2], [-4, -2], [3, -2], [-3, 2], [2, 0], [-1, 0]][Math.floor((now - shake) / 35)];
    if (move) g.setTransform(1, 0, 0, 1, move[0], move[1]); else shake = 0;
    if (z >= 8) { cells(z); if (fx.length) sparks(z); } else map(z);
    g.setTransform(1, 0, 0, 1, 0, 0);
    if (fx.length || shake) draw();
  }
  const add = f => { if (!calm.matches) { fx.push({ t: performance.now(), ...f }); draw(); } };
  return {
    view, draw, resize, setTheme, zoom, real, zoomTo, settle, fly, stop,
    isMap: () => zoom() <= 4,
    press(p) { press = p; draw(); },
    // 구역을 다 풂: (x, y)에 가장 가까운 칸부터 물결
    wave(e, x, y) {
      const X = e.sx * 10, Y = e.sy * 10, near = (v, a) => Math.max(a, Math.min(a + 9, v)); x = near(x, X); y = near(y, Y);
      const far = Math.hypot(Math.max(x - X, X + 9 - x), Math.max(y - Y, Y + 9 - y));
      add({ kind: 'wave', c: getGame().chunk(e.sx, e.sy), hard: e.hard, x, y, far, auto: new Set(e.auto.map(i => (X + i % 10) + ',' + (Y + Math.floor(i / 10)))), len: e.hard ? 1300 : WAVE });
    },
    boom(x, y) { if (!calm.matches) shake = performance.now(); add({ kind: 'boom', x, y, len: 640 }); },
    pole(x, y) { add({ kind: 'pole', x, y, len: 2100 }); },
    // 새로 열린 칸들: (x, y)에서 가까운 칸부터
    open(cells, x, y) {
      if (cells.length === 1) { add({ kind: 'ring', x, y, color: 't4', len: 270 }); add({ kind: 'open', at: new Map([[cells[0].join(), 0]]), len: 200 }); return; }
      const far = Math.max(1, ...cells.map(([a, b]) => Math.hypot(a - x, b - y))), all = Math.min(cells.length, 10) * 36;
      add({ kind: 'open', at: new Map(cells.map(([a, b]) => [a + ',' + b, Math.hypot(a - x, b - y) / far * all])), len: all + 200 });
    },
    flagged(x, y, on) { add({ kind: 'ring', x, y, color: on ? 'flag' : 'flagDim', back: !on, len: 270 }); if (on) add({ kind: 'flag', x, y, len: 280 }); },
    effects: kind => kind ? fx.filter(f => f.kind === kind).length : fx.length,
    // 화면 위치(px) → 칸
    cellAt(px, py) { const z = real(); return { x: Math.floor(view.x + 0.5 + (px / PX - W0 / 2) / z), y: Math.ceil(view.y - 0.5 - (py / PX - H0 / 2) / z) }; },
    pan(dx, dy) { const z = real() * PX; view.x -= dx / z; view.y += dy / z; draw(); },
    // 정해진 크기로 바로 바꾸기
    setZoom(zi, px, py) {
      stop(); zi = Math.max(0, Math.min(ZOOMS.length - 1, zi)); if (zi === view.zi) return false;
      const dx = (px == null ? 0 : px / PX - W0 / 2), dy = (py == null ? 0 : py / PX - H0 / 2), a = zoom(), b = ZOOMS[zi];
      view.x += dx / a - dx / b; view.y -= dy / a - dy / b; view.zi = zi; draw(); return true;
    }
  };
}
