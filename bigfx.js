// ==========================================================
// bigfx.js : 크게 축하하는 효과. 100칸마다 도착(집에서 온 길이 빛남), 50칸 도착(작은 깃발), 고난도 구역(경고띠가 끊어지고 큰 별)
//  board.js가 한 화면마다 부름. 좌표는 기기 화소. 고른 과정은 plan/goal-preview.html
// ==========================================================
const ROAD = { start: 470, back: 1730, hit: 2290, fade: 4140, end: 4540 }; // 100칸 도착(ms): 물러남 → 빛이 달림 → 돌아옴 → 깃발 쿵 → 사라짐
const SPAN = 150;                          // 한 화면에 보여 줄 길이(칸). 이보다 멀면 화면 밖 집에서 빛이 들어옴
const SNAP = 1220, SMALL_HIT = 170;        // 고난도의 쿵(board.js의 HIT과 같음), 50칸 깃발이 박히는 때

const bigFx = (() => {
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = t => 1 - Math.pow(1 - clamp(t), 3);
  const rnd = (i, k) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
  let g, C, U, D, X, Y;                    // 이번에 그릴 곳: 색, 칸 크기, 화소 배율, 칸 → 화면 자리
  const box = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  function word(t, x, y, s, a) {
    if (a <= 0) return; g.globalAlpha = a; g.font = `${s}px Px11, monospace`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    g.lineWidth = Math.max(6 * D, s / 6); g.strokeStyle = C.bg; g.strokeText(t, x, y); g.fillStyle = C.num; g.fillText(t, x, y); g.globalAlpha = 1;
  }
  function wave(f, e, far, ms, a) {        // 네모 물결: 도착한 칸에서 퍼지며 지나는 칸을 밝힘
    if (e < 0 || e > ms) return; const r = ease(e / ms) * far, n = Math.ceil(far), gap = Math.max(1, Math.round(U / 16));
    for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) {
      const d = Math.max(Math.abs(i), Math.abs(j)), k = 1 - Math.abs(r - d) / 1.5; if (k <= 0 || !d) continue;
      g.globalAlpha = k * a * (1 - e / ms); box(X(f.x + i) - U / 2, Y(f.y + j) - U / 2, U - gap, U - gap, C.t4);
    }
    g.globalAlpha = 1;
  }
  function dust(e, x, y, n, w) {
    if (e < 0 || e > 520) return; const q = e / 520; g.globalAlpha = 1 - q;
    for (let i = 0; i < n; i++) { const v = (i % 2 ? 1 : -1) * ease(q) * (16 + rnd(i, 2) * w) * D, r = (9 - 6 * q) * (.5 + rnd(i, 3) * .7) * D; box(x + v - r / 2, y - Math.sin(q * 3.14) * rnd(i, 1) * 34 * D - r / 2, r, r, i % 3 ? C.t3 : C.t4); }
    g.globalAlpha = 1;
  }
  // 깃대: 바닥 b, 높이 h, 굵기 p. 하늘에서 떨어져 e = 0에 박히고 깃발이 펼쳐져 펄럭임
  function flag(x, b, h, p, e, fall) {
    if (e < -fall) return; if (e < 0) { const t = 1 + e / fall; b -= (1 - t * t) * (b + h); }
    box(x - p / 2, b - h, p, h, C.num); box(x - p * 1.5, b - h - p * 2, p * 3, p * 2, C.num); box(x - p * 2.6, b - p, p * 5.2, p * 1.6, C.num);
    const n = 9, w = h * .62 * ease((e - 60) / 260), q = h * .36, a = g.globalAlpha;
    if (w > 1) for (let i = 0; i < n; i++) {
      const y = b - h + Math.sin(e / 120 - i * .75) * p * .7 * i / n + p * .2; box(x + p / 2 + i * w / n, y, w / n + 1, q, C.flag);
      if (i % 2) { g.globalAlpha = a * .14; box(x + p / 2 + i * w / n, y, w / n, q, '#fff'); g.globalAlpha = a; }
    }
  }
  function star(x, y, r, c) { g.fillStyle = c; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -1.571 + i * .6283, q = i % 2 ? r * .46 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); g.fill(); }

  const DRAW = {
    road(f, e, W, H) {                     // f: 도착한 칸 x, y, 거리 d, 집에서 온 방향 dx, dy
      const r = clamp((e - ROAD.start) / 1000), fade = 1 - clamp((e - ROAD.hit) / 500), side = f.dx !== 0, span = Math.min(f.d, SPAN), from = f.d > SPAN ? f.d - SPAN - 8 : 0;
      const at = n => side ? X(f.dx * n) : Y(f.dy * n), line = side ? Y(0) : X(0), bar = (n0, n1, t) => { const a = at(n0), b = at(n1), lo = Math.min(a, b), w = Math.abs(b - a); side ? g.fillRect(lo, line - t / 2, w, t) : g.fillRect(line - t / 2, lo, t, w); };
      const dot = (n, s, l, c) => side ? box(at(n) - s / 2, line - l / 2, s, l, c) : box(line - l / 2, at(n) - s / 2, l, s, c), head = from + (f.d - from) * r;
      if (e > ROAD.start - 80 && fade > 0) {
        const t = Math.max(5 * D, U * .4); g.fillStyle = C.t4; g.globalAlpha = fade * .28; bar(from, head, t * 2); g.globalAlpha = fade; bar(from, head, t * .8);
        for (let n = Math.ceil((from + 1) / 10) * 10, i = 0; n <= head; n += 10, i++) { const s = t * (.9 + 2.2 * (1 - clamp((e - ROAD.start - (n - from) / (f.d - from) * 1000) / 260))); dot(n, s, s * 2.2, n % 100 ? C.num : C.t4); }
        if (r < 1) { dot(head, t * 2.4, t * 2.4, C.num); for (let i = 1; i < 7; i++) { g.globalAlpha = fade * (1 - i / 7); const o = (rnd(i, Math.floor(e / 40)) - .5) * 18 * D, b = at(head) - (side ? f.dx : -f.dy) * i * 9 * D, q = 5 * D; side ? box(b - q / 2, line + o, q, q, C.t4) : box(line + o, b - q / 2, q, q, C.t4); } }
        g.globalAlpha = 1;
      }
      if (e > ROAD.start - 80 && e < ROAD.back + 260) { const p = clamp((e - ROAD.start - 1000) / 160); word(String(Math.round(f.d * r)), side ? W / 2 : W / 2 + 100 * D, side ? H / 2 - 92 * D : H / 2, (58 + (r === 1 ? 18 * (1 - p) : 0)) * D, 1 - clamp((e - ROAD.back) / 260)); }
      const hit = e - ROAD.hit, out = clamp((e - ROAD.fade) / 400), b = Y(f.y) + U * .42;
      wave(f, hit, 9, 900, .75); g.globalAlpha = 1 - out; flag(X(f.x), b, 150 * D, 7 * D, hit, 170); g.globalAlpha = 1; dust(hit, X(f.x), b, 26, 90);
      if (hit > 120) word(String(f.d), X(f.x), Y(f.y) + 96 * D, (64 + 34 * (1 - ease((hit - 120) / 200))) * D, (1 - out) * clamp((hit - 120) / 90));
    },
    small(f, e) {                          // 50칸
      const hit = e - SMALL_HIT, k = U / 32, out = clamp((hit - 1000) / 300), b = Y(f.y) + U * .42;
      wave(f, hit, 5, 650, .6); g.globalAlpha = 1 - out; flag(X(f.x), b, 78 * k, 5 * k, hit, SMALL_HIT); g.globalAlpha = 1; dust(hit, X(f.x), b, 14, 50);
      if (hit > 80) word(String(f.d), X(f.x), Y(f.y) + 70 * k, (42 + 16 * (1 - ease((hit - 80) / 180))) * k, (1 - out) * clamp((hit - 80) / 80));
    },
    clear(f, e) {                          // 고난도 구역: 경고띠가 끊어져 날아가고 큰 별이 박힘
      const h = e - SNAP; if (!f.hard || h < 0) return;
      const v = U / 31, w = 10 * U, L = X(f.c.sx * 10) - U / 2, T = Y(f.c.sy * 10 + 9) - U / 2, mx = L + w / 2, my = T + w / 2, t = h / 1000, a0 = clamp(1.9 - t * 1.7);
      if (a0 > 0) for (let i = 0; i < 20; i++) {
        const s = i % 4, o = (Math.floor(i / 4) + .5) / 5 * w, x = s < 2 ? L + o : s === 2 ? L : L + w, y = s === 0 ? T : s === 1 ? T + w : T + o, a = Math.atan2(y - my, x - mx), q = (130 + rnd(i, 1) * 170) * t * v, l = w / 5 - 4 * v, b = 11 * v;
        g.save(); g.globalAlpha = a0; g.translate(x + Math.cos(a) * q, y + Math.sin(a) * q + (420 * t * t - 90 * t) * v); g.rotate((s < 2 ? 0 : 1.571) + (rnd(i, 2) - .5) * 14 * t);
        g.beginPath(); g.rect(-l / 2, -b / 2, l, b); g.clip(); box(-l / 2, -b / 2, l, b, C.star); g.fillStyle = C.tape;
        for (let n = -l; n < l; n += 16 * v) { g.beginPath(); g.moveTo(n, -b / 2); g.lineTo(n + 8 * v, -b / 2); g.lineTo(n - 3 * v, b / 2); g.lineTo(n - 11 * v, b / 2); g.fill(); }
        g.restore();
      }
      const k = h - 200, out = clamp((h - 1500) / 350), p = clamp((h - 40) / 160), s = (k < 0 ? 1 + 3 * (1 - p * p) : 1 + .12 * Math.max(0, 1 - k / 160) * Math.sin(k / 25)) * v;
      if (k > 0) for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283 + k / 2600, r = (70 + ease(k / 300) * 105) * v; g.globalAlpha = .34 * (1 - out) * clamp(1.2 - k / 1500); g.fillStyle = C.star; g.beginPath(); g.moveTo(mx, my); g.lineTo(mx + Math.cos(a - .1) * r, my + Math.sin(a - .1) * r); g.lineTo(mx + Math.cos(a + .1) * r, my + Math.sin(a + .1) * r); g.fill(); }
      if (h > 40) { g.globalAlpha = p * (1 - out); star(mx, my + 5 * v, 66 * s, C.tape); star(mx, my, 66 * s, C.star); star(mx, my, 42 * s, C.num); }
      if (k > 0 && k < 1050) for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283 + .2, q = k / 1000, d = (150 + rnd(i, 4) * 150) * q * v; g.globalAlpha = clamp(1.5 - k / 700); star(mx + Math.cos(a) * d, my + Math.sin(a) * d + 260 * q * q * v, (7 + rnd(i, 5) * 7) * v, C.star); }
      g.globalAlpha = 1;
    }
  };
  const HITS = { road: [ROAD.hit, 7], small: [SMALL_HIT, 4], clear: [SNAP + 200, 8] }; // 박히는 순간 땅이 흔들리는 때와 세기
  return {
    draw(ctx, set, f, e) { g = ctx; ({ C, U, D, X, Y } = set); g.save(); DRAW[f.kind](f, e, set.W, set.H); g.restore(); },
    has: f => f.kind === 'road' || f.kind === 'small' || (f.kind === 'clear' && f.hard),
    quake(f, e) { const [t, n] = HITS[f.kind], q = e - t; return q >= 0 && q < 200 ? Math.sin(q / 12) * n * (1 - q / 200) : 0; }
  };
})();
