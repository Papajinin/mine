// ==========================================================
// board.js : 게임판 그리기. 그림은 도트지만 크기와 움직임은 이어짐
//  view.z = 한 칸의 크기(화면 px, 소수도 됨). 15보다 크면 게임, 10보다 작으면 지도, 사이는 서서히 바뀜
//  그리기는 기기 화소(px x D)로. d = 도트 하나의 크기 (칸의 16분의 1)
// ==========================================================
const ZMIN = 2, ZMAX = 56, ZHOME = 32;
const COLORS = {
  // hid 안 연 칸, grid 그 칸 선, cell 연 칸, done 푼 구역, line 구역 선, hidHard 고난도의 안 연 칸
  // 끝에 0이 붙은 색: X가 0인 세로줄, Y가 0인 가로줄 (집이 있는 줄)
  // 지도: mapOn 풀고 있는 땅(밝게), mapDone 다 푼 땅(가라앉게), mapFlag 다 푼 땅의 깃발
  dark: { mapOn: '#346c9e', mapDone: '#14283d', mapFlag: '#3f2233', hid0: '#0e1c2e', cell0: '#2b4f73', done0: '#0d1c2d', hid: '#070d16', grid: '#101b29', cell: '#1f3751', done: '#091220', line: '#4a86ba', hidHard: '#17150d', bg: '#050c16', t1: '#0a1726', t2: '#1b3f63', t3: '#3d7db5', t4: '#6cc4ff', num: '#c9d6e2', dim: '#48617a', flag: '#ff3b52', flagDim: '#7d2838', star: '#ffd23d', starDim: '#a88a2c' },
  light: { mapOn: '#2f74ad', mapDone: '#b3c4d2', mapFlag: '#c4a3ad', hid0: '#acbfce', cell0: '#dcebf6', done0: '#bccedb', hid: '#bccad6', grid: '#aebecb', cell: '#f7fbfe', done: '#ccd8e2', line: '#3f6388', hidHard: '#cfc6a4', bg: '#dbe6ee', t1: '#c6d5e1', t2: '#93afc6', t3: '#3f6388', t4: '#0b2a4d', num: '#0b1f38', dim: '#5a7086', flag: '#c8102e', flagDim: '#b4495a', star: '#8a5a00', starDim: '#a8854a' }
};
const BITS = { // 아래 버튼 그림 (도트)
  home: ['.....#.....', '....###....', '...#####...', '..#######..', '.#########.', '###########', '.#########.', '.###...###.', '.###...###.', '.###...###.'],
  gear: ['....###....', '.#..###..#.', '.#########.', '..#######..', '####...####', '###.....###', '####...####', '..#######..', '.#########.', '.#..###..#.', '....###....'],
  cup: ['.#########.', '###########', '#.#######.#', '#.#######.#', '.#.#####.#.', '...#####...', '....###....', '.....#.....', '....###....', '...#####...']
};
const bitSvg = name => { // 버튼 그림
  const b = BITS[name], w = Math.max(...b.map(r => r.length));
  let d = ''; b.forEach((r, y) => { for (const m of r.matchAll(/#+/g)) d += `M${m.index} ${y}h${m[0].length}v1h-${m[0].length}z`; });
  return `<svg viewBox="0 0 ${w} ${b.length}" width="${w * 4}" height="${b.length * 4}" shape-rendering="crispEdges" aria-hidden="true"><path fill="currentColor" d="${d}"/></svg>`;
};

// ---------- 판 위의 그림: 도트가 아니라 매끈한 모양 (크게 봐도 눈이 편하게) ----------
// [너비, 높이, 그리기]. 단위는 칸의 16분의 1
const SHAPES = (() => {
  const T = .95, M = 5, B = 9.05, L = 1.05, R = 5.95;
  const line = (c, pts, close) => { // 모서리가 둥근 굵은 선
    c.beginPath();
    if (close) { c.moveTo((pts[0][0] + pts[1][0]) / 2, (pts[0][1] + pts[1][1]) / 2); for (let i = 1; i <= pts.length; i++) { const a = pts[i % pts.length], b = pts[(i + 1) % pts.length]; c.arcTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 1.5); } c.closePath(); }
    else { c.moveTo(...pts[0]); for (let i = 1; i < pts.length - 1; i++) c.arcTo(...pts[i], ...pts[i + 1], 1.5); c.lineTo(...pts[pts.length - 1]); }
    c.stroke();
  };
  const N = {
    0: c => line(c, [[L, T], [R, T], [R, B], [L, B]], true),
    1: c => { c.beginPath(); c.moveTo(2.2, 2.5); c.lineTo(4.1, T); c.lineTo(4.1, B); c.stroke(); },
    2: c => line(c, [[L, T], [R, T], [R, M], [L, M], [L, B], [R, B]]),
    3: c => { line(c, [[L, T], [R, T], [R, B], [L, B]]); line(c, [[2.2, M], [R, M]]); },
    4: c => { line(c, [[L, T], [L, 6], [R, 6]]); line(c, [[R, T], [R, B]]); },
    5: c => line(c, [[R, T], [L, T], [L, M], [R, M], [R, B], [L, B]]),
    6: c => { line(c, [[R, T], [L, T], [L, M]]); line(c, [[L, M], [R, M], [R, B], [L, B]], true); line(c, [[L, 3], [L, 7]]); },
    7: c => line(c, [[L, T], [R, T], [R, 3], [3.2, B]]),
    8: c => { line(c, [[L, T], [R, T], [R, B], [L, B]], true); line(c, [[L, M], [R, M]]); },
    9: c => { line(c, [[L, T], [R, T], [R, M], [L, M]], true); line(c, [[R, 3], [R, B], [L, B]]); }
  };
  const poly = (c, pts) => { c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(...p) : c.moveTo(...p)); c.closePath(); };
  const star = c => poly(c, Array.from({ length: 10 }, (_, i) => { const a = i * Math.PI / 5 - Math.PI / 2, q = i % 2 ? 2 : 4.3; return [4.5 + Math.cos(a) * q, 4.7 + Math.sin(a) * q]; }));
  const S = {
    flag: [9, 10, c => { c.fillRect(.7, .2, 1.4, 9.6); poly(c, [[2.8, .6], [8.4, 3.4], [2.8, 6.2]]); c.fill(); c.lineWidth = .6; c.stroke(); }],
    mine: [9, 9, c => { c.lineWidth = 1.1; for (let i = 0; i < 4; i++) { const a = i * Math.PI / 4, q = i % 2 ? 3.7 : 3.9; c.beginPath(); c.moveTo(4.5 - Math.cos(a) * q, 4.5 - Math.sin(a) * q); c.lineTo(4.5 + Math.cos(a) * q, 4.5 + Math.sin(a) * q); c.stroke(); } c.beginPath(); c.arc(4.5, 4.5, 2.9, 0, 7); c.fill(); c.globalCompositeOperation = 'destination-out'; c.beginPath(); c.arc(3.5, 3.5, .75, 0, 7); c.fill(); }],
    home: [11, 10, c => { c.lineWidth = .8; poly(c, [[5.5, .7], [10.4, 5.3], [.6, 5.3]]); c.fill(); c.stroke(); poly(c, [[1.9, 5], [9.1, 5], [9.1, 9.4], [1.9, 9.4]]); c.fill(); c.stroke(); c.globalCompositeOperation = 'destination-out'; c.fillRect(4.3, 6.6, 2.4, 3.4); }],
    star: [9, 9, c => { star(c); c.fill(); c.lineWidth = .5; c.stroke(); }],
    starO: [9, 9, c => { star(c); c.lineWidth = .9; c.stroke(); }],
    dia: [5, 5, c => { poly(c, [[2.5, .4], [4.6, 2.5], [2.5, 4.6], [.4, 2.5]]); c.fill(); c.lineWidth = .4; c.stroke(); }]
  };
  for (const n in N) S['B' + n] = [7, 10, c => { c.lineWidth = 1.65; N[n](c); }];
  return S;
})();

function createBoard(canvas, getGame) {
  let g = canvas.getContext('2d', { alpha: false });
  const view = { x: 0, y: 0, z: ZHOME };   // 화면 한가운데의 칸 좌표, 칸 크기
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const MARCH = 400, RISE = 950, HIT = 1220; // 구역을 풀었을 때(ms): 0 테두리 빛 → 깃발 행진 → 땅이 떠오름 → 쿵
  let W0 = 0, H0 = 0, D = 1, W = 0, H = 0; // 화면 크기(px), 화소 배율, 화소 크기
  let C = COLORS.dark, asked = false, press = null, fx = [], shake = 0, anim = null;
  const SINK = 80, LIFT = 180;             // 숫자칸 하나를 열 때(ms): 깊이 눌림, 올라옴
  const DROP = 90; let planted = new Map(); // 깃발이 떨어지는 시간(ms), 지금 박히는 깃발
  let busy = false;                        // 손가락이 움직이는 중
  let U = 32, ox = 0, oy = 0;              // 이번에 그릴 칸 크기와 (0, 0) 자리 (화소)
  const sprites = new Map(), minis = new Map();
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  function sprite(name, color, k) {        // 모양을 한 번만 그려 두고 다시 씀. k = 단위 하나의 화소 수
    const id = name + color + k; let s = sprites.get(id);
    if (!s) {
      if (sprites.size > 500) sprites.clear();
      const [w, h, art] = SHAPES[name]; s = document.createElement('canvas'); s.w = w; s.h = h; s.width = Math.ceil(w * k) + 2; s.height = Math.ceil(h * k) + 2;
      const c = s.getContext('2d'); c.translate(1, 1); c.scale(k, k); c.fillStyle = c.strokeStyle = color; c.lineCap = c.lineJoin = 'round'; art(c); // 둘레 1화소 여백
      sprites.set(id, s);
    }
    return s;
  }
  const put = (name, color, cx, cy, d, big) => { // 움직이는 중에는 조금 크게 그린 것을 줄여 쓰고, 멈추면 그 크기로 새로 그려 또렷하게
    const k = big || anim || busy ? Math.ceil(big || d) : Math.max(.5, Math.round(d * 20) / 20), s = sprite(name, color, k), q = d / k;
    g.drawImage(s, cx - s.w * d / 2 - q, cy - s.h * d / 2 - q, s.width * q, s.height * q);
  };
  const box = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  const tile = (x, y, w, h, c) => {        // 칸 하나. 클수록 모서리가 살짝 둥글어짐
    const q = U / 16 * 1.3 * clamp((view.z - 16) / 10, 0, 1); if (q < .7 || !g.roundRect) { box(x, y, w, h, c); return; }
    g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, q); g.fill();
  };
  const sx = x => Math.round(ox + x * U), sy = y => Math.round(oy - y * U); // 칸 (x, y)의 왼쪽 위

  function resize() {
    const r = canvas.parentElement.getBoundingClientRect(); W0 = r.width; H0 = r.height; D = Math.min(3, window.devicePixelRatio || 1);
    const w = Math.round(W0 * D), h = Math.round(H0 * D);
    if (W !== w || H !== h) { W = canvas.width = w; H = canvas.height = h; canvas.style.width = W0 + 'px'; canvas.style.height = H0 + 'px'; }
    draw();
  }
  function setTheme(t) { C = COLORS[t]; sprites.clear(); minis.clear(); forget(); draw(); }
  function draw() { if (!asked) { asked = true; requestAnimationFrame(() => { asked = false; paint(); }); } }

  // ---------- 크기와 자리 ----------
  // 크기를 z로. (px, py)에 있던 땅은 그 자리에 둠
  function zoomTo(z, px, py) {
    const dx = px - W0 / 2, dy = py - H0 / 2, a = view.z;
    view.x += dx / a - dx / z; view.y -= dy / a - dy / z; view.z = z; draw();
  }
  // 손가락으로 끝까지 가면 고무줄처럼 조금만 더 늘어남
  function stretch(z) { const e = z > ZMAX ? ZMAX : z < ZMIN ? ZMIN : 0; return e ? e * Math.exp(Math.log(z / e) * .22) : z; }
  function run(ms, step, end) {            // 부드럽게 움직이기. 손을 대면 그 자리에서 멈춤
    stop(); const t0 = performance.now(), me = anim = { end };
    const go = () => { if (anim !== me) return; const t = Math.min(1, (performance.now() - t0) / ms); step(1 - Math.pow(1 - t, 3)); draw(); if (t < 1) requestAnimationFrame(go); else { anim = null; if (end) end(); } };
    if (calm.matches) { anim = null; step(1); draw(); if (end) end(); } else go();
  }
  function stop() { const a = anim; anim = null; if (a) { view.z = clamp(view.z, ZMIN, ZMAX); draw(); if (a.end) a.end(); } }
  // 손을 떼면 하던 속도(v: 1ms에 커지는 정도)로 조금 더 가다가 서서히 멈춤. 끝을 넘었으면 돌아옴
  function settle(px, py, v, end) {
    const to = clamp(view.z * Math.exp(clamp(v * 90, -.45, .45)), ZMIN, ZMAX), all = Math.log(to / view.z); let was = 0;
    if (Math.abs(all) < .002) { if (end) end(); return; }
    run(320, t => { zoomTo(view.z * Math.exp(all * (t - was)), px, py); was = t; }, end);
  }
  function fly(x, y, z, end, any) {        // 그곳으로 다가가기 (any: 아무리 멀어도 미끄러지며)
    const a = view.z, dx = (x - view.x) * a, dy = (y - view.y) * a;
    if (!any && Math.hypot(dx, dy) > 2500) { stop(); view.x = x; view.y = y; view.z = z; draw(); if (end) end(); return; }
    run(420, t => { view.z = a * Math.pow(z / a, t); view.x = x - dx * (1 - t) / view.z; view.y = y - dy * (1 - t) / view.z; if (t === 1) Object.assign(view, { x, y, z }); }, end);
  }

  // ---------- 게임판 ----------
  const loaded = (i, j) => getGame().chunks.get((i + 100000) * 1000000 + (j + 100000));
  function sectors(f) { // 화면에 걸친 구역마다: 번호, 왼쪽 위, 오른쪽 아래
    const i0 = Math.floor((-ox / U - 1) / 10), i1 = Math.floor(((W - ox) / U + 1) / 10), j0 = Math.floor(((oy - H) / U - 1) / 10), j1 = Math.floor((oy / U + 2) / 10);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) f(i, j, sx(i * 10), sy(j * 10 + 9), sx(i * 10 + 10), sy(j * 10 - 1));
  }
  function goals(f) { // 화면에 보이는 좌표 목표
    const far = Math.max(Math.abs(view.x) + W / U, Math.abs(view.y) + H / U), L = [10, 50]; for (let d = 100; d <= far + 100; d += 100) L.push(d);
    for (const d of L) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = a * d, y = b * d, X = ox + (x + .5) * U, Y = oy - (y - .5) * U, m = 24 * D;
      if (X > -m && Y > -m && X < W + m && Y < H + m) f(d, x, y, X, Y);
    }
  }
  function sector(c, i, j, now, f, opens) { // 구역 하나의 연 칸과 깃발. f = 막 푼 구역의 효과
    const game = getGame(), d = U / 16, gap = Math.max(1, Math.round(d)), h = U / 2;
    const num = c.n || (c.n = new Uint8Array(100));
    if (c.cleared && !f) box(sx(i * 10), sy(j * 10 + 9), sx(i * 10 + 10) - sx(i * 10), sy(j * 10 - 1) - sy(j * 10 + 9), C.done);
    if (c.cleared && !f && i === 0) box(sx(0), sy(j * 10 + 9), sx(1) - sx(0), sy(j * 10 - 1) - sy(j * 10 + 9), C.done0);
    if (c.cleared && !f && j === 0) box(sx(i * 10), sy(0), sx(i * 10 + 10) - sx(i * 10), sy(-1) - sy(0), C.done0);
    for (let q = 0; q < 100; q++) {
      let st = c.s[q]; if (!st) continue;
      const x = i * 10 + q % 10, y = j * 10 + Math.floor(q / 10), X = sx(x), X1 = sx(x + 1); if (X1 < 0 || X > W) continue;
      const Y = sy(y), Y1 = sy(y - 1); if (Y1 < 0 || Y > H) continue;
      const mx = ox + x * U + h - d / 2, my = oy - y * U + h - d / 2, home = x === 0 && y === 0, axis = x === 0 || y === 0;
      if (st === 1 && !num[q]) num[q] = game.count(x, y) + 1; // 열린 칸의 숫자는 바뀌지 않으니 한 번만 셈
      let done = c.cleared, up = 1, glow = 0, lit = 0, dim = 0, pop = 0;
      if (f) {                           // 막 푼 구역: 깃발이 차례로 빛나고, 쿵 할 때 어두워짐
        const e = now - f.t, o = f.order.get(q); dim = clamp((e - HIT) / 160, 0, 1); done = dim > .5;
        lit = e < MARCH ? 0 : .35 * clamp(1 - (e - MARCH) / 220, 0, 1);
        if (o !== undefined) { const v = e - MARCH - o * 480; if (v >= 0) { lit = Math.max(lit, .55 * clamp(1 - v / 200, 0, 1)); pop = Math.pow(1 - clamp(v / 170, 0, 1), 3); } else if (f.auto.has(q)) continue; }
      }
      if (st === 1 && (f || !done)) {    // 누른 칸부터 차례로 열리고, 막 열린 칸은 잠깐 빛남
        let wait = false;
        for (const o of opens) { const t = o.at.get(x + ',' + y); if (t === undefined) continue; const e = now - o.t - t; if (o.heavy) { up = e < SINK ? -Math.max(0, e) / SINK : 1 - Math.pow(1 - Math.min(1, (e - SINK) / LIFT), 3); continue; } if (e < 0) wait = true; else if (e < 190) glow = 1 - e / 190; }
        if (wait) continue;
        if (up < 1) {                    // 하나만 열 때: 깊이 눌렸다가 숫자가 묵직하게 올라옴 (up: 0 아래는 눌리는 중)
          const v = Math.round((up <= 0 ? 1.5 + 1.5 * (1 - Math.pow(1 + up, 3)) : 3 * (1 - up)) * d), w = X1 - X - gap - 2 * v, h = Y1 - Y - gap - 2 * v;
          box(X, Y, X1 - X - gap, Y1 - Y - gap, C.bg); tile(X + v, Y + v, w, h, up <= 0 ? C.t1 : axis ? C.cell0 : C.cell); if (up <= 0) continue;
          g.globalAlpha = .5 * (1 - up); tile(X + v, Y + v, w, h, C.t1); g.globalAlpha = Math.min(1, up * 1.6);
          if (num[q] > 1) put('B' + (num[q] - 1), C.num, mx, my, d * (.72 + .28 * up), d); g.globalAlpha = 1; continue;
        }
      }
      if ((f || !done) && st !== 2) {
        const q = Math.round(glow * d * 1.8); tile(X + q, Y + q, X1 - X - gap - 2 * q, Y1 - Y - gap - 2 * q, axis ? C.cell0 : C.cell); // 눌렸던 칸이 올라옴
        if (glow) { g.globalAlpha = glow * .45; tile(X + q, Y + q, X1 - X - gap - 2 * q, Y1 - Y - gap - 2 * q, C.t3); g.globalAlpha = 1; }
      }
      if (dim) { g.globalAlpha = dim; box(X, Y, X1 - X, Y1 - Y, axis ? C.done0 : C.done); g.globalAlpha = 1; }
      if (lit) { g.globalAlpha = lit; tile(X, Y, X1 - X - gap, Y1 - Y - gap, c.hard ? C.star : C.t4); g.globalAlpha = 1; }
      const pl = st === 2 && planted.get(x + ',' + y);
      if (pl !== undefined && pl !== false) { // 위에서 떨어져 쿵 박히고, 칸이 살짝 내려앉았다 제자리로
        const q = pl < DROP ? 1 : 1 - Math.min(1, (pl - DROP) / 190), v = Math.round(q * 1.6 * d);
        if (q) tile(X + v, Y + v, X1 - X - gap - 2 * v, Y1 - Y - gap - 2 * v, C.t2);
        if (pl >= DROP) put('flag', C.flag, mx, my + q * 1.8 * d, d); // 떨어지는 동안은 sparks에서 (다른 구역에 안 가리게)
      } else if (st === 2) put('flag', done ? C.flagDim : C.flag, mx, my - pop * 1.6 * d, d * (1 + .75 * pop), pop && d * 1.75);
      else if (st === 3) put('mine', done ? C.dim : C.t3, mx, my, d);
      else if (home) put('home', C.t4, mx, my, d);
      else if (num[q] > 1) put('B' + (num[q] - 1), done ? C.dim : C.num, mx, my, d);
    }
  }
  // 구역 그림을 미리 만들어 둠: 밀거나 확대·축소할 때 수백 칸을 매번 다시 그리지 않게
  //  near: 지금 크기 그대로 (밀 때), wide: 축소용 작은 그림
  const wide = { k: 40, max: 50, map: new Map() }, near = { k: 0, max: 16, map: new Map() }; let warm = 0;
  const forget = () => { wide.map.clear(); near.map.clear(); };
  function picture(set, c, i, j) {
    const old = set.map.get(c), cv = c.s.some(v => v) ? old && old.cv || document.createElement('canvas') : null, keep = [g, U, ox, oy, W, H, anim, busy], w = Math.round(set.k * 10);
    if (cv) {
      cv.width = cv.height = w; g = cv.getContext('2d'); U = set.k; W = H = w; ox = -i * 10 * U; oy = (j * 10 + 9) * U; anim = null; busy = false; planted = new Map();
      sector(c, i, j, 0, null, []); [g, U, ox, oy, W, H, anim, busy] = keep;
    }
    const p = { rev: c.rev, cv }; set.map.delete(c); set.map.set(c, p);
    if (set.map.size > set.max) set.map.delete(set.map.keys().next().value);
    return p;
  }
  function fits() { return near.k && U / near.k > .8 && U / near.k < 1.25 ? near : U <= wide.k * 1.4 ? wide : null; }
  function prepare() {                     // 쉬는 틈에 둘레 구역을 조금씩 미리 그려 둠
    clearTimeout(warm); if (anim || busy || !getGame()) return;
    const x = view.x / 10 - .45, y = view.y / 10 - .45, z = view.z * D, a = Math.ceil(W / z / 20 + .5), b = Math.ceil(H / z / 20 + .5); let n = 0, best = null, dist = 99;
    if (view.z > 15 && near.k !== z) { near.k = z; near.map.clear(); near.max = Math.min(40, Math.floor(80e6 / (400 * z * z))); } // 80MB까지만
    const look = (set, p, q) => {
      for (let i = Math.round(x) - p; i <= Math.round(x) + p; i++) for (let j = Math.round(y) - q; j <= Math.round(y) + q; j++) {
        const c = loaded(i, j); if (!c || (!c.rev && !c.saved)) continue; const o = set.map.get(c); if (o && o.rev === c.rev) continue;
        n++; const r = Math.hypot(i - x, j - y); if (r < dist) { dist = r; best = [set, c, i, j]; }
      }
    };
    if (near.k === z && (2 * a + 1) * (2 * b + 1) <= near.max) look(near, a, b);
    if (!best) look(wide, 2, 4);
    if (best) { picture(...best); warm = setTimeout(prepare, 24); return; }
    n = 0; for (const c of getGame().chunks.values()) { // 지도용 그림도
      const m = minis.get(c); if ((!c.rev && !c.saved) || (m && m.rev === c.rev)) continue;
      mini(c); if (++n >= 12) { warm = setTimeout(prepare, 24); return; }
    }
  }
  function cells(now) {
    const game = getGame(), d = U / 16, gap = Math.max(1, Math.round(d)), h = U / 2;
    const clears = fx.filter(f => f.kind === 'clear'), opens = fx.filter(f => f.kind === 'open');
    // 안 연 땅: 바탕과 희미한 선
    box(0, 0, W, H, C.hid);
    sectors((i, j, X, Y, X1, Y1) => { if (game.isHard(i, j)) box(X, Y, X1 - X, Y1 - Y, C.hidHard); });
    box(sx(0), 0, sx(1) - sx(0), H, C.hid0); box(0, sy(0), W, sy(-1) - sy(0), C.hid0);
    for (let x = Math.floor(-ox / U); sx(x) < W + gap; x++) box(sx(x) - gap, 0, gap, H, C.grid);
    for (let y = Math.floor((oy - H) / U) - 1; sy(y) > -U; y++) box(0, sy(y) - gap, W, gap, C.grid);
    planted = new Map(fx.filter(f => f.kind === 'plant').map(f => [f.x + ',' + f.y, now - f.t]));
    if (press && game.state(press.x, press.y) === 0) { // 누른 칸은 살짝 들어감
      const a = sx(press.x), b = sy(press.y), w = sx(press.x + 1) - a - gap, q = Math.round(d * (.8 + .9 * holding(now)));
      box(a, b, w, w, C.bg); tile(a + q, b + q, w - 2 * q, w - 2 * q, C.t2);
    }
    goals((n, x, y, X, Y) => { if (game.state(x, y) === 0) put('dia', C.num, X - d / 2, Y - d / 2, d); });
    // 연 칸과 깃발
    const set = (anim || busy) && !opens.length && !planted.size && fits(); let make = 2;
    sectors((i, j, X, Y, X1, Y1) => {
      const c = loaded(i, j); if (!c || (!c.rev && !c.saved) || clears.some(f => f.c === c)) return; // 막 푼 구역은 맨 나중에 위에 그림
      if (set) { // 움직이는 중에는 구역을 통째로 그려 둔 그림을 씀
        let p = set.map.get(c); if ((!p || p.rev !== c.rev) && make > 0) { make--; p = picture(set, c, i, j); }
        if (p && p.rev === c.rev) { if (p.cv) g.drawImage(p.cv, X, Y, X1 - X, Y1 - Y); return; }
      }
      sector(c, i, j, now, null, opens);
    });
    goals((n, x, y) => passed(x, y, gap));
    // 구역 선, 고난도 구역은 굵은 노란 테두리와 별
    const p = Math.max(1, Math.round(2 * D * Math.min(1, view.z / 24)));
    sectors((i, j, X, Y, X1) => { box(X - p, 0, p, H, C.line); box(0, Y - p, W, p, C.line); });
    sectors((i, j, X, Y, X1, Y1) => { if (game.isHard(i, j)) { const c = loaded(i, j); crown(X, Y, X1, Y1, p, c && c.cleared); } });
    for (const f of clears) settling(f, now, opens, p, gap);
  }
  function passed(x, y, gap) {             // 지나간 목표: 그 칸에 테두리
    if (getGame().state(x, y) !== 1) return; const a = sx(x), b = sy(y), w = sx(x + 1) - a - gap, t = gap * 2;
    box(a, b, w, t, C.t4); box(a, b + w - t, w, t, C.t4); box(a, b, t, w, C.t4); box(a + w - t, b, t, w, C.t4);
  }
  function tapes(color, k) {               // 경고띠: 가로와 세로 한 줄씩 그려 두고 다시 씀. k = 그릴 때의 칸 크기
    const id = 'tape' + color + k; let s = sprites.get(id); if (s) return s;
    const b = Math.max(3, Math.round(k * .3)), L = 10 * k + b, step = k * 10 / 12;
    s = [[L, b], [b, L]].map(([w, h]) => {
      const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const c = cv.getContext('2d'); c.fillStyle = color; c.fillRect(0, 0, w, h); c.fillStyle = C.tape;
      for (let v = 0; v < w + h; v += step) { c.beginPath(); c.moveTo(v, 0); c.lineTo(v + step / 2, 0); c.lineTo(v + step / 2 - h, h); c.lineTo(v - h, h); c.fill(); }
      return cv;
    });
    sprites.set(id, s); return s;
  }
  function crown(X, Y, X1, Y1, p, done) {  // 고난도 구역의 테두리와 별
    const d = U / 16, m = (X + X1) / 2, w = X1 - X, h = Y1 - Y, b = Math.max(p * 2, Math.round(U * .3)), x = X - Math.round((p + b) / 2), y = Y - Math.round((p + b) / 2);
    const [flat, tall] = tapes(done ? C.starDim : C.star, anim || busy ? 40 : Math.max(8, Math.round(U)));
    g.drawImage(flat, x, y, w + b, b); g.drawImage(flat, x, y + h, w + b, b); g.drawImage(tall, x, y, b, h + b); g.drawImage(tall, x + w, y, b, h + b);
    box(m - 7.5 * d, Y - 7.5 * d, 15 * d, 13 * d, C.bg); put(done ? 'star' : 'starO', C.star, m, Y - d, d);
  }
  // 막 푼 구역: 테두리에 빛이 돌아 잠기고, 깃발이 차례로 빛나고, 통째로 떴다가 쿵 내려앉음 (고른 과정은 plan/clear-preview.html)
  function settling(f, now, opens, p, gap) {
    const i = f.c.sx, j = f.c.sy, X = sx(i * 10), Y = sy(j * 10 + 9), X1 = sx(i * 10 + 10), Y1 = sy(j * 10 - 1), w = X1 - X, h = Y1 - Y, e = now - f.t;
    if (X1 < -w || Y1 < -h || X > W + w || Y > H + h) return;
    const t = e - RISE, k = t < 0 ? 1 : t < 190 ? 1 + .055 * (1 - Math.pow(1 - t / 190, 3)) : t < 270 ? 1.055 - .08 * Math.pow((t - 190) / 80, 2) : t < 420 ? .975 + .025 * (1 - Math.pow(1 - (t - 270) / 150, 3)) : 1;
    const hit = e - HIT, mx = (X + X1) / 2, my = (Y + Y1) / 2, color = f.hard ? C.star : C.t4;
    box(X - p, Y - p, w + p, h + p, C.hid); // 땅이 뜬 자리
    if (k > 1) box(X - p + (k - 1) * .2 * w, Y - p + (k - 1) * .57 * h, w + p, h + p, 'rgba(0,0,0,.55)');
    g.save(); if (hit >= 0 && hit < 140) g.translate(0, Math.sin(hit / 11) * U * .1 * (1 - hit / 140));
    g.translate(mx, my); g.scale(k, k); g.translate(-mx, -my);
    box(X, Y, w, h, f.hard ? C.hidHard : C.hid);
    if (i === 0) box(X, Y, sx(1) - X, h, C.hid0); if (j === 0) box(X, sy(0), w, Y1 - sy(0), C.hid0);
    for (let q = 1; q <= 10; q++) { box(sx(i * 10 + q) - gap, Y, gap, h, C.grid); box(X, sy(j * 10 + 9 - q) - gap, w, gap, C.grid); }
    sector(f.c, i, j, now, f, opens);
    goals((n, x, y) => { if (Math.floor(x / 10) === i && Math.floor(y / 10) === j) passed(x, y, gap); });
    if (f.hard) crown(X, Y, X1, Y1, p, hit > 80); else { box(X - p, Y - p, w + p, p, C.line); box(X - p, Y1 - p, w + p, p, C.line); box(X - p, Y - p, p, h + p, C.line); box(X1 - p, Y - p, p, h + p, C.line); }
    if (e < 0) { /* 화면이 물러나는 중 */ } else if (e < MARCH) around(f, e / MARCH, X - p / 2, Y - p / 2, w, h, p, color);
    else if (hit < 0) { g.strokeStyle = color; g.lineWidth = p * ((f.hard ? 2 : 1.5) + 2 * clamp(1 - (e - MARCH) / 220, 0, 1)); g.strokeRect(X - p / 2, Y - p / 2, w, h); }
    g.restore();
  }
  function around(f, t, X, Y, w, h, p, color) { // 마지막 칸에서 가까운 변에서 양쪽으로 돌아 반대편에서 만나는 빛
    const at = v => { v = ((v % 4) + 4) % 4; return v < 1 ? [X + v * w, Y] : v < 2 ? [X + w, Y + (v - 1) * h] : v < 3 ? [X + (3 - v) * w, Y + h] : [X, Y + (4 - v) * h]; };
    g.save(); g.lineCap = g.lineJoin = 'round'; g.lineWidth = p * 2.5; g.strokeStyle = color; g.fillStyle = C.num;
    for (const s of [1, -1]) {
      const to = f.edge + s * 2 * t; g.beginPath(); g.moveTo(...at(f.edge));
      for (let v = s > 0 ? Math.floor(f.edge) + 1 : Math.ceil(f.edge) - 1; s > 0 ? v < to : v > to; v += s) g.lineTo(...at(v)); // 모서리
      g.lineTo(...at(to)); g.stroke(); g.beginPath(); g.arc(...at(to), p * 2.5, 0, 7); g.fill();
    }
    g.restore();
  }

  // ---------- 효과 ----------
  const holding = now => press && press.ms ? clamp((now - press.t - 70) / (press.ms - 70), 0, 1) : 0; // 꾹 누른 정도 (짧은 톡에는 안 나오게 70ms 뒤부터)
  const squeeze = p => press.off ? .6 + p * .8 : 1.55 - p * 1; // 꽂을 때는 조여 들고, 뽑을 때는 벌어짐
  function grip(now) { // 꾹 누르는 동안 손가락 둘레의 테두리
    const p = holding(now); if (!p) return; const u = U / 16;
    g.globalAlpha = .25 + .75 * p; ring(ox + (press.x + .5) * U, oy - (press.y - .5) * U, U * squeeze(p), Math.max(1, Math.round((1.2 + 2 * p) * u)), press.off ? C.flagDim : C.flag); g.globalAlpha = 1;
  }
  function ring(X, Y, r, p, c) { r = Math.round(r); g.strokeStyle = c; g.lineWidth = p; g.strokeRect(Math.round(X) - r + p / 2, Math.round(Y) - r + p / 2, r * 2 - p, r * 2 - p); }
  function sparks(now) {
    const z = U, u = U / 16, rnd = (i, k) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
    for (const f of fx) {
      const e = now - f.t, t = e / 1000, X = ox + (f.x + .5) * U, Y = oy - (f.y - .5) * U; if (e < 0) continue;
      if (f.kind === 'loose') {     // 꾹 누르다 만 테두리가 풀림
        const p = Math.min(1, e / 130); g.globalAlpha = f.a * (1 - p); ring(X, Y, z * (f.r + p * .35), Math.max(1, Math.round(2 * u)), C[f.color]); g.globalAlpha = 1;
      } else if (f.kind === 'lift') {      // 깃발을 뽑음
        const p = Math.min(1, e / 150); g.globalAlpha = 1 - p; put('flag', C.flag, X - u / 2, Y - u / 2 - p * z * .7, u); g.globalAlpha = 1;
      } else if (f.kind === 'plant' && e < DROP) { // 위에서 떨어짐
        const p = e / DROP; ring(X - u / 2, Y - u / 2, z * .55, Math.max(1, Math.round(3.2 * u)), C.flag); put('flag', C.flag, X - u / 2, Y - u / 2 - (1 - p * p) * z * 1.9, u * (1.9 - .9 * p * p));
      } else if (f.kind === 'plant') { // 박히는 순간: 칸 테두리가 굵게 닫히고 흙이 낮게 튐
        const p = Math.min(1, (e - DROP) / 200); g.globalAlpha = 1 - p; ring(X - u / 2, Y - u / 2, z * .56, Math.max(1, Math.round(3 * u * (1 - p * .5))), C.flag);
        for (let i = 0; i < 6; i++) { const v = i % 2 ? 1 : -1, q = (2.4 - i * .25) * u; box(X + v * z * (.3 + p * (.45 + i * .1)) - q / 2, Y + z * (.42 - Math.sin(p * 3.14) * (.1 + i * .03)) - q / 2, q, q, C.t3); }
        g.globalAlpha = 1;
      } else if (f.kind === 'boom') {
        if (e < 70) { box(X - z / 2, Y - z / 2, z - u, z - u, C.num); continue; }
        for (let i = 0; i < 18; i++) {
          const a = i / 18 * 6.283 + rnd(i, 1) * .3, v = 60 + rnd(i, 2) * 90, q = (4 - i % 3) * u; if (t > .3 + rnd(i, 3) * .3) continue;
          box(X + Math.cos(a) * v * t * u, Y + (Math.sin(a) * v * t + 130 * t * t) * u, q, q, i % 2 ? C.t4 : C.num);
        }
      } else if (f.kind === 'clear' && e > HIT) { // 쿵 할 때: 둘레로 먼지 (고난도의 별은 bigfx.js)
        const q = Math.min(1, (e - HIT) / 480), v = U / 30, L = sx(f.c.sx * 10), T = sy(f.c.sy * 10 + 9), w = 10 * U, h = (e - HIT) / 1000;
        if (q < 1) {
          g.globalAlpha = 1 - q;
          for (let i = 0; i < 44; i++) {
            const s = i % 4, a = rnd(i, 1) * w, o = (1 - Math.pow(1 - q, 3)) * (8 + rnd(i, 2) * 20) * v, r = (5 - 3 * q) * (.6 + rnd(i, 3) * .6) * v;
            box(L + (s < 2 ? a : s === 2 ? -o : w + o) - r / 2, T + (s === 0 ? -o : s === 1 ? w + o : a) - r / 2, r, r, i % 3 ? C.t3 : f.hard ? C.star : C.t4);
          }
        }
        g.globalAlpha = 1;
      } else if (f.kind === 'pole') {      // 거리 목표: 깃대가 올라왔다 내려감
        const down = clamp((e - 1900) / 200, 0, 1), h = 26 * u * Math.min(1, e / 260) * (1 - down), w = 14 * u * clamp((e - 240) / 160, 0, 1) * (1 - down), b = Y + 6 * u, p = 2 * u;
        box(X - u, b - h, p, h, C.num); box(X - 4 * u, b, 8 * u, p, C.num);
        if (w) { box(X + u, b - h, w / 2, 8 * u, C.t4); box(X + u + w / 2, b - h + Math.floor(e / 160) % 2 * u, w / 2, 8 * u, C.t4); }
      }
    }
  }

  // ---------- 지도 ----------
  function mini(c) {                       // 지도용 작은 그림 (구역 하나 = 10 x 10)
    let m = minis.get(c);
    if (m && m.rev === c.rev) return m.cv;
    const cv = m && m.cv || document.createElement('canvas'); cv.width = cv.height = 10;
    const q = cv.getContext('2d'); let any = false; q.clearRect(0, 0, 10, 10);
    for (let i = 0; i < 100; i++) {
      const s = c.s[i]; if (!s) continue; any = true;
      q.fillStyle = s === 1 ? (c.cleared ? C.mapDone : C.mapOn) : s === 2 ? (c.cleared ? C.mapFlag : C.flag) : c.cleared ? C.mapFlag : C.t2;
      q.fillRect(i % 10, 9 - Math.floor(i / 10), 1, 1);
    }
    minis.set(c, { rev: c.rev, cv: any ? cv : null });
    return any ? cv : null;
  }
  function map(alpha) {
    const game = getGame(), k = 2 * D, thin = Math.max(1, Math.round(D));
    g.globalAlpha = alpha; box(0, 0, W, H, C.bg);
    g.imageSmoothingEnabled = false;
    sectors((i, j, X, Y, X1, Y1) => {
      const c = loaded(i, j), m = c && mini(c); if (m) g.drawImage(m, X, Y, X1 - X, Y1 - Y);
      if (m) { g.globalAlpha = alpha * .55; box(X, Y, X1 - X, thin, C.bg); box(X, Y, thin, Y1 - Y, C.bg); g.globalAlpha = alpha; } else box(X, Y, k, k, C.t2);
    });
    g.imageSmoothingEnabled = true;
    const hx = ox + U / 2, hy = oy + U / 2, step = 4 * k;
    for (let x = ((hx % step) + step) % step; x < W; x += step) box(x, hy, k, k, C.t4);
    for (let y = ((hy % step) + step) % step; y < H; y += step) box(hx, y, k, k, C.t4);
    const st = k * clamp(view.z / 4, .5, 1); // 멀리 볼수록 별도 작게
    sectors((i, j, X, Y, X1, Y1) => {
      if (!game.isHard(i, j)) return;
      const c = loaded(i, j), done = c && c.cleared, mx = (X + X1) / 2, my = (Y + Y1) / 2;
      box(mx - 6 * st, my - 5.5 * st, 12 * st, 11 * st, C.bg); put(done ? 'star' : 'starO', done ? C.starDim : C.star, mx, my, st);
    });
    goals((n, x, y, X, Y) => {
      const show = n === 10 ? clamp((view.z - 2.4) / 1.2, 0, 1) : 1; if (!show) return; g.globalAlpha = alpha * show;
      const c = loaded(Math.floor(x / 10), Math.floor(y / 10)), col = c && game.state(x, y) === 1 ? C.num : C.t3;
      box(X - 3.5 * k, Y - 3.5 * k, 7 * k, 7 * k, C.bg); put('dia', col, X, Y, k);
      if (n >= 100) { const t = String(n); const w = 4.4 * k; let u = X - t.length * w / 2; box(u - k, Y + 5 * k, t.length * w + 2 * k, 8 * k, C.bg); for (const v of t) { put('B' + v, col, u + w / 2, Y + 9 * k, k * .58); u += w; } }
      g.globalAlpha = alpha;
    });
    box(hx - 7.5 * k, hy - 7 * k, 15 * k, 14 * k, C.bg); put('home', C.t4, hx, hy, k);
    g.globalAlpha = 1;
  }

  function paint() {
    if (!W || !getGame()) return;
    const now = performance.now(); fx = fx.filter(f => now - f.t < f.len);
    U = view.z * D; ox = W / 2 - (view.x + .5) * U; oy = H / 2 + (view.y - .5) * U;
    if (!anim && busy !== 'zoom') { ox = Math.round(ox); oy = Math.round(oy); } // 멈췄을 때는 화소에 딱 맞춰 또렷하게
    const far = clamp((15 - view.z) / 5, 0, 1); // 0 게임, 1 지도
    const move = shake && [[4, 2], [-4, -2], [3, -2], [-3, 2], [2, 0], [-1, 0]][Math.floor((now - shake) / 35)];
    const big = fx.filter(f => now > f.t && bigFx.has(f)), quake = big.reduce((a, f) => a + bigFx.quake(f, now - f.t), 0);
    if (move) g.setTransform(1, 0, 0, 1, move[0] * 2 * D, move[1] * 2 * D); else shake = 0;
    if (quake) g.setTransform(1, 0, 0, 1, 0, quake * D);
    if (far < 1) { cells(now); if (fx.length) sparks(now); if (press) grip(now); }
    g.setTransform(1, 0, 0, 1, 0, 0);
    if (far) map(far);
    if (big.length) { const set = { C, U, D, W, H, X: x => ox + (x + .5) * U, Y: y => oy - (y - .5) * U + quake * D }; for (const f of big) bigFx.draw(g, set, f, now - f.t); }
    if (fx.length || shake || (press && press.ms)) draw(); else { clearTimeout(warm); if (!anim && !busy) warm = setTimeout(prepare, 250); }
  }
  const add = f => { if (!calm.matches) { fx.push({ t: performance.now(), ...f }); draw(); } };
  return {
    view, draw, resize, setTheme, zoomTo, stretch, settle, fly, stop,
    moving(v) { if (busy !== v) { busy = v; draw(); } }, // 손가락이 움직이는 중
    isMap: () => view.z < 12,
    // 누르기 시작: { x, y, ms: 꾹까지 걸리는 시간, off: 뽑는 중 }. 손을 떼면 press(null), 꾹이 다 되면 press(null, true)
    press(p, full) {
      const now = performance.now(), k = holding(now);
      if (!p && press && !full && k > .05) add({ kind: 'loose', x: press.x, y: press.y, r: squeeze(k), a: .25 + .75 * k, color: press.off ? 'flagDim' : 'flag', len: 130 });
      press = p ? { ...p, ms: calm.matches ? 0 : p.ms, t: now } : null; draw();
    },
    // 구역을 다 풂. (x, y) = 마지막에 누른 칸, wait = 화면이 물러나는 동안 기다리는 시간(ms)
    clear(e, x, y, wait = 0) {
      const c = getGame().chunk(e.sx, e.sy); x = clamp(x - e.sx * 10, 0, 9); y = clamp(y - e.sy * 10, 0, 9);
      const L = []; for (let q = 0; q < 100; q++) if (c.s[q] > 1) L.push([q, Math.hypot(q % 10 - x, Math.floor(q / 10) - y)]);
      L.sort((a, b) => a[1] - b[1]);
      const a = (x + .5) / 10, b = (9.5 - y) / 10, near = Math.min(a, 1 - a, b, 1 - b); // 둘레 위의 자리: 0~1 위, 1~2 오른쪽, 2~3 아래, 3~4 왼쪽
      const edge = near === b ? a : near === 1 - a ? 1 + b : near === 1 - b ? 3 - a : 4 - b;
      add({ kind: 'clear', t: performance.now() + wait, c, hard: e.hard, x: e.sx * 10 + x, y: e.sy * 10 + y, edge, order: new Map(L.map(([q], n) => [q, n / Math.max(1, L.length - 1)])), auto: new Set(e.auto), len: e.hard ? 3100 : 1720 });
    },
    boom(x, y) { if (!calm.matches) shake = performance.now(); add({ kind: 'boom', x, y, len: 640 }); },
    pole(x, y) { add({ kind: 'pole', x, y, len: 2100 }); },
    small(x, y, d, wait = 0) { add({ kind: 'small', x, y, d, t: performance.now() + wait, len: 1500 }); },
    road(x, y, d) { add({ kind: 'road', x, y, d, dx: Math.sign(x), dy: Math.sign(y), len: ROAD.end }); },
    dropRoad() { fx = fx.filter(f => f.kind !== 'road'); draw(); },
    // 새로 열린 칸들: (x, y)에서 가까운 칸부터
    open(cells, x, y) {
      if (cells.length === 1) { add({ kind: 'open', heavy: true, at: new Map([[cells[0].join(), 0]]), len: SINK + LIFT }); return; }
      const far = Math.max(1, ...cells.map(([a, b]) => Math.hypot(a - x, b - y))), all = Math.min(cells.length, 10) * 36;
      add({ kind: 'open', at: new Map(cells.map(([a, b]) => [a + ',' + b, Math.hypot(a - x, b - y) / far * all])), len: all + 200 });
    },
    flagged(x, y, on) { add({ kind: on ? 'plant' : 'lift', x, y, len: on ? DROP + 210 : 150 }); },
    clock: kind => performance.now() - fx.find(f => f.kind === kind).t, // 시험용: 효과가 시작된 뒤 지난 시간
    effects: kind => kind ? fx.filter(f => f.kind === kind).length : fx.length,
    // 화면 위치(px) → 칸
    cellAt(px, py) { return { x: Math.floor(view.x + .5 + (px - W0 / 2) / view.z), y: Math.ceil(view.y - .5 - (py - H0 / 2) / view.z) }; },
    pan(dx, dy) { view.x -= dx / view.z; view.y += dy / view.z; draw(); }
  };
}
