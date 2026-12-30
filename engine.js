// ==========================================================
// engine.js : 게임 규칙 (화면과 상관없는 계산만)
//  - 판은 끝이 없고, 10 x 10칸 묶음(구역)마다 필요할 때 만든다
//  - 칸 상태: 0 안 열림, 1 열림, 2 깃발, 3 터진 지뢰
//  - 좌표: 오른쪽이 X+, 위쪽이 Y+
// ==========================================================
const RULES = {
  size: 10,          // 구역 한 변의 칸 수
  mine: 0.21,        // 보통 구역의 지뢰 비율
  hardMine: 0.26,    // 고난도 구역의 지뢰 비율
  hardRate: 1 / 20,  // 고난도 구역이 나올 확률
  near: 7            // 찍기 판정 때 둘러보는 거리 (이 안에 확실히 안전한 칸이 있으면 찍기가 아님)
};

function createGame(seed) {
  const S = RULES.size;
  const chunks = new Map();
  const dirty = new Set();       // 저장할 구역
  const stats = { opened: 0, cleared: 0, mines: 0, hard: 0, east: 0, west: 0, north: 0, south: 0 };
  let events = [];

  const ckey = (sx, sy) => (sx + 100000) * 1000000 + (sy + 100000);
  const pkey = (x, y) => (x + 1000000) * 4000000 + (y + 1000000);
  const div = v => Math.floor(v / S);
  const idx = (x, y) => (y - div(y) * S) * S + (x - div(x) * S);

  // 좌표마다 늘 같은 0~1 사이 숫자
  function hash(x, y, salt) {
    let h = (seed ^ salt) >>> 0;
    h = Math.imul(h ^ (x | 0), 0x9E3779B1); h ^= h >>> 15;
    h = Math.imul(h ^ (y | 0), 0x85EBCA77); h ^= h >>> 13;
    h = Math.imul(h, 0xC2B2AE3D); h ^= h >>> 16;
    h = Math.imul(h, 0x27D4EB2F); h ^= h >>> 15;
    return (h >>> 0) / 4294967296;
  }

  // ---------- 고난도 구역 ----------
  const nearHome = (sx, sy) => sx >= -2 && sx <= 1 && sy >= -2 && sy <= 1; // 집에서 20칸 안
  const first = (() => { // 첫 고난도 구역: 집에서 20~40칸 사이에 꼭 하나
    const ring = [];
    for (let sx = -4; sx <= 3; sx++) for (let sy = -4; sy <= 3; sy++) if (!nearHome(sx, sy)) ring.push([sx, sy]);
    return ring[Math.floor(hash(7, 7, 303) * ring.length)];
  })();
  const isHard = (sx, sy) => !nearHome(sx, sy) && ((sx === first[0] && sy === first[1]) || hash(sx, sy, 202) < RULES.hardRate);

  // ---------- 지뢰를 두지 않는 칸: 집 둘레와 좌표 목표 ----------
  function goalAt(x, y) { // 목표 칸이면 거리, 아니면 0
    if (x !== 0 && y !== 0) return 0;
    const d = Math.abs(x) + Math.abs(y);
    return d === 10 || d === 50 || (d > 0 && d % 100 === 0) ? d : 0;
  }
  const alwaysSafe = (x, y) => (Math.abs(x) <= 1 && Math.abs(y) <= 1) || goalAt(x, y) > 0;

  function chunk(sx, sy) {
    const k = ckey(sx, sy);
    let c = chunks.get(k);
    if (c) return c;
    c = { sx, sy, hard: isHard(sx, sy), cleared: false, m: new Uint8Array(S * S), s: new Uint8Array(S * S), k: new Uint8Array(S * S), rev: 0 };
    const p = c.hard ? RULES.hardMine : RULES.mine;
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
      const x = sx * S + i, y = sy * S + j;
      c.m[j * S + i] = !alwaysSafe(x, y) && hash(x, y, 101) < p ? 1 : 0;
    }
    chunks.set(k, c);
    return c;
  }
  const at = (x, y) => chunk(div(x), div(y));
  const mine = (x, y) => at(x, y).m[idx(x, y)];
  const state = (x, y) => at(x, y).s[idx(x, y)];
  const burst = (x, y) => at(x, y).k[idx(x, y)]; // 터진 뒤 깃발로 바꾼 칸 (지뢰인 걸 이미 봄)
  function setState(x, y, v) { const c = at(x, y); c.s[idx(x, y)] = v; c.rev++; dirty.add(c); }

  const AROUND = [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]];
  function count(x, y) { let n = 0; for (const [a, b] of AROUND) n += mine(x + a, y + b); return n; }

  // ==========================================================
  // 논리로 따지기
  //  tryValue(칸, 값): "이 칸이 지뢰(1)/안전(0)이라면" 지금 보이는 숫자를 모두 맞출 수 있는가?
  //  맞출 수 있으면 실제 판에서 바꿔야 할 칸 목록, 불가능하면 null, 너무 복잡하면 undefined
  // ==========================================================
  function known(x, y) { // 이미 정해진 안 열린 칸: 0 안전, 1 지뢰, -1 모름
    if (alwaysSafe(x, y)) return 0;
    if (at(x, y).cleared) return mine(x, y);
    return -1;
  }
  function tryValue(x0, y0, value, budget) {
    const k0 = known(x0, y0);
    if (k0 >= 0 && k0 !== value) return null;
    const pins = new Map(), trail = [];
    let steps = budget || 4000;
    const pin = (x, y, v, queue) => {
      const k = pkey(x, y), p = pins.get(k);
      if (p) return p.v === v;
      const cell = { x, y, v };
      pins.set(k, cell); trail.push(k); queue.push(cell);
      return true;
    };
    // 숫자 칸 하나 살펴보기
    const look = (nx, ny) => {
      let need = count(nx, ny), fixed = 0, guess = 0; const free = [];
      for (const [a, b] of AROUND) {
        const x = nx + a, y = ny + b, s = state(x, y);
        if (s === 1) continue;
        if (s === 3 || burst(x, y)) { fixed++; continue; }
        const k = known(x, y);
        if (k >= 0) { fixed += k; continue; }
        const p = pins.get(pkey(x, y));
        if (p) { fixed += p.v; continue; }
        free.push([x, y]); guess += mine(x, y);
      }
      return { need, fixed, guess, free };
    };
    const spread = queue => { // 뻔하게 정해지는 칸을 계속 채움
      while (queue.length) {
        const c = queue.pop();
        for (const [a, b] of AROUND) {
          const nx = c.x + a, ny = c.y + b;
          if (state(nx, ny) !== 1) continue;
          const { need, fixed, free } = look(nx, ny);
          if (fixed > need || fixed + free.length < need) return false;
          if (free.length && (fixed === need || fixed + free.length === need)) {
            const v = fixed === need ? 0 : 1;
            for (const [x, y] of free) if (!pin(x, y, v, queue)) return false;
          }
        }
      }
      return true;
    };
    const search = () => {
      if (--steps < 0) return undefined;
      // 실제 판과 달라진 칸 때문에 안 맞게 된 숫자를 찾음 (고를 것이 가장 적은 것부터)
      let bad = null;
      for (const k of trail) {
        const c = pins.get(k);
        if (c.v === mine(c.x, c.y)) continue;
        for (const [a, b] of AROUND) {
          const nx = c.x + a, ny = c.y + b;
          if (state(nx, ny) !== 1) continue;
          const l = look(nx, ny);
          if (l.fixed + l.guess !== l.need && (!bad || l.free.length < bad.free.length)) bad = l;
        }
      }
      if (!bad) return trail.map(k => pins.get(k)).filter(c => c.v !== mine(c.x, c.y));
      const want = bad.fixed + bad.guess > bad.need ? 0 : 1;
      const pick = bad.free.find(([x, y]) => mine(x, y) !== want);
      if (!pick) return null;
      for (const v of [want, 1 - want]) {
        const mark = trail.length, queue = [];
        if (pin(pick[0], pick[1], v, queue) && spread(queue)) {
          const r = search();
          if (r !== null) return r;
        }
        while (trail.length > mark) pins.delete(trail.pop());
      }
      return null;
    };
    const queue = [];
    pin(x0, y0, value, queue);
    return spread(queue) ? search() : null;
  }
  const surelySafe = (x, y) => !mine(x, y) && tryValue(x, y, 1) === null;
  const surelyMine = (x, y) => !!mine(x, y) && tryValue(x, y, 0) === null;
  const closed = (x, y) => { const s = state(x, y); return s === 0 || (s === 2 && !burst(x, y)); };
  const touchesNumber = (x, y) => AROUND.some(([a, b]) => state(x + a, y + b) === 1);

  // 지뢰인 칸을 눌렀을 때: 정말 찍을 수밖에 없는 자리였으면 바꿀 칸 목록, 아니면 null(터짐)
  function forcedGuess(x0, y0) {
    if (touchesNumber(x0, y0)) {
      const change = tryValue(x0, y0, 0, 40000);
      if (!change) return null;                       // 생각하면 지뢰인 걸 알 수 있었음
      const seen = new Set([pkey(x0, y0)]), numbers = new Set(), todo = [[x0, y0]];
      while (todo.length) {                           // 숫자로 이어진 가까운 칸들
        const [cx, cy] = todo.pop();
        for (const [a, b] of AROUND) {
          const nx = cx + a, ny = cy + b, nk = pkey(nx, ny);
          if (numbers.has(nk) || state(nx, ny) !== 1) continue;
          numbers.add(nk);
          for (const [p, q] of AROUND) {
            const x = nx + p, y = ny + q, k = pkey(x, y);
            if (seen.has(k) || !closed(x, y) || Math.max(Math.abs(x - x0), Math.abs(y - y0)) > RULES.near) continue;
            seen.add(k);
            if (surelySafe(x, y)) return null;        // 먼저 열 수 있는 안전한 칸이 있었음
            todo.push([x, y]);
          }
        }
      }
      return change;
    }
    // 숫자와 닿지 않은 칸: 지뢰로 둘러싸여 알 방법이 없는 작은 주머니일 때만 찍기로 봄
    const seen = new Set([pkey(x0, y0)]), todo = [[x0, y0]];
    while (todo.length) {
      const [cx, cy] = todo.pop();
      for (const [a, b] of AROUND) {
        const x = cx + a, y = cy + b, k = pkey(x, y);
        if (seen.has(k) || !closed(x, y)) continue;
        seen.add(k);
        if (at(x, y).cleared && mine(x, y)) continue;
        if (touchesNumber(x, y)) {
          if (surelyMine(x, y)) continue;
          if (surelySafe(x, y)) return null;
        }
        todo.push([x, y]);
        if (todo.length + seen.size > 60) return null; // 넓은 빈 땅
      }
    }
    return [{ x: x0, y: y0, v: 0 }];
  }

  // ---------- 열기 ----------
  function checkCleared(c) {
    if (c.cleared) return;
    let found = 0;
    for (let i = 0; i < S * S; i++) {
      if (c.m[i]) { if (c.s[i] !== 3) found++; } else if (c.s[i] !== 1) return;
    }
    c.cleared = true; c.rev++; dirty.add(c);
    const auto = []; // 저절로 꽂힌 깃발 (구역 안 자리)
    for (let i = 0; i < S * S; i++) if (c.m[i] && c.s[i] !== 3) { if (c.s[i] !== 2) auto.push(i); c.s[i] = 2; }
    stats.cleared++; stats.mines += found; if (c.hard) stats.hard++;
    events.push({ type: 'cleared', sx: c.sx, sy: c.sy, hard: c.hard, auto });
  }
  function flood(x0, y0) {
    const todo = [[x0, y0]], touched = new Set(), cells = [];
    while (todo.length) {
      const [x, y] = todo.pop();
      const s = state(x, y);
      if (s === 1 || s === 3 || mine(x, y)) continue;
      setState(x, y, 1); cells.push([x, y]); stats.opened++;
      touched.add(at(x, y));
      stats.east = Math.max(stats.east, x); stats.west = Math.max(stats.west, -x);
      stats.north = Math.max(stats.north, y); stats.south = Math.max(stats.south, -y);
      const g = goalAt(x, y); if (g) events.push({ type: 'goal', x, y, d: g });
      // 숫자가 나중에 달라지지 않게, 맞닿은 구역도 함께 저장
      for (const [a, b] of AROUND) { const c = at(x + a, y + b); if (!c.saved) dirty.add(c); }
      if (count(x, y) === 0) for (const [a, b] of AROUND) if (state(x + a, y + b) !== 1) todo.push([x + a, y + b]);
    }
    if (cells.length) events.push({ type: 'open', n: cells.length, cells });
    touched.forEach(checkCleared);
  }
  function reveal(x, y) {
    if (state(x, y) !== 0) return;
    if (mine(x, y)) {
      const change = forcedGuess(x, y);
      if (!change) { setState(x, y, 3); events.push({ type: 'boom', x, y }); return; }
      const touched = new Set();
      for (const c of change) { const k = at(c.x, c.y); k.m[idx(c.x, c.y)] = c.v; k.rev++; dirty.add(k); touched.add(k); }
      flood(x, y);
      touched.forEach(checkCleared);
      return;
    }
    flood(x, y);
  }
  // 내 땅에 맞닿은 칸인지: 둘레에 연 칸이나, 터진 지뢰나, 다 푼 구역의 지뢰가 있음 (뒤의 둘은 지뢰로 둘러싸여도 막히지 않게)
  function reach(x, y) {
    return AROUND.some(([a, b]) => { const s = state(x + a, y + b); return s === 1 || s === 3 || (s === 2 && (burst(x + a, y + b) || at(x + a, y + b).cleared)); });
  }
  const done = () => { const e = events; events = []; return e; };

  return {
    seed, stats, chunks, dirty, chunk, isHard, goalAt, count, mine, state, first,
    reach, tryValue, surelySafe, surelyMine, touchesNumber, forcedGuess,
    // 톡: 안 열린 칸이면 열고, 숫자면 (깃발을 다 꽂았을 때) 둘레를 한꺼번에 염
    tap(x, y) {
      const s = state(x, y);
      if (s === 0) reveal(x, y);
      else if (s === 1) {
        const n = count(x, y); if (!n) return done();
        let marked = 0; const rest = [];
        for (const [a, b] of AROUND) {
          const t = state(x + a, y + b);
          if (t === 2 || t === 3) marked++; else if (t === 0) rest.push([x + a, y + b]);
        }
        if (marked === n) rest.forEach(([a, b]) => reveal(a, b));
      }
      return done();
    },
    // 꾹: 깃발 꽂기·빼기. 터진 지뢰는 깃발로 바뀜 (진짜 지뢰라서 다시 빼지는 않음)
    canFlag(x, y) { const s = state(x, y); return s === 3 || (s !== 1 && !at(x, y).cleared && !burst(x, y)); },
    flag(x, y) {
      const s = state(x, y), c = at(x, y);
      if (s === 3) { c.k[idx(x, y)] = 1; setState(x, y, 2); if (c.cleared) stats.mines++; return true; }
      if (burst(x, y)) return false;
      if (c.cleared || (s !== 0 && s !== 2)) return false;
      setState(x, y, s === 0 ? 2 : 0);
      return true;
    },
    start() { flood(0, 0); return done(); },
    // 저장: 칸마다 1바이트 (상태 + 지뢰면 4 + 터졌던 지뢰의 깃발이면 8), 맨 끝 1바이트는 다 푼 구역 표시
    pack(c) {
      const d = new Uint8Array(S * S + 1);
      for (let i = 0; i < S * S; i++) d[i] = c.s[i] | (c.m[i] << 2) | (c.k[i] << 3);
      d[S * S] = (c.cleared ? 1 : 0) | (c.hard ? 2 : 0);
      return d;
    },
    unpack(sx, sy, d) {
      const c = { sx, sy, hard: !!(d[S * S] & 2), cleared: !!(d[S * S] & 1), m: new Uint8Array(S * S), s: new Uint8Array(S * S), k: new Uint8Array(S * S), rev: 0, saved: true };
      for (let i = 0; i < S * S; i++) { c.s[i] = d[i] & 3; c.m[i] = d[i] >> 2 & 1; c.k[i] = d[i] >> 3 & 1; }
      chunks.set(ckey(sx, sy), c);
      return c;
    },
    // 기록은 저장된 칸에서 다시 셈 (따로 저장한 숫자가 어긋날 일이 없음)
    recount() {
      Object.keys(stats).forEach(k => { stats[k] = 0; });
      for (const c of chunks.values()) {
        if (c.cleared) { stats.cleared++; if (c.hard) stats.hard++; }
        for (let i = 0; i < S * S; i++) {
          if (c.cleared && c.m[i] && c.s[i] !== 3) stats.mines++;
          if (c.s[i] !== 1) continue;
          stats.opened++;
          const x = c.sx * S + i % S, y = c.sy * S + Math.floor(i / S);
          stats.east = Math.max(stats.east, x); stats.west = Math.max(stats.west, -x);
          stats.north = Math.max(stats.north, y); stats.south = Math.max(stats.south, -y);
        }
      }
    }
  };
}

// 시작하기 좋은 판 고르기: 처음에 넓게 열리고, 찍지 않고 생각만으로 한참 풀 수 있는 판
const START = { open: 30, solve: 150, tries: 400 };
function openCells(game) {
  const L = [];
  for (const c of game.chunks.values()) for (let i = 0; i < 100; i++) if (c.s[i] === 1) L.push([c.sx * 10 + i % 10, c.sy * 10 + Math.floor(i / 10)]);
  return L;
}
function solveFrom(game, want) { // 확실히 안전한 칸만 열어 가며 몇 칸까지 가는지
  for (;;) {
    const L = openCells(game); if (L.length >= want) return L.length;
    let moved = false; const tried = new Set();
    for (const [x, y] of L) for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) {
      const X = x + a, Y = y + b, k = X + ',' + Y;
      if (tried.has(k) || game.state(X, Y) !== 0) continue;
      tried.add(k); if (game.surelySafe(X, Y)) { game.tap(X, Y); moved = true; }
    }
    if (!moved) return L.length;
  }
}
function goodSeed(next) { // next(): 새 숫자 하나
  let best = 0, far = -1;
  for (let i = 0; i < START.tries; i++) {
    const seed = next(), g = createGame(seed); g.start();
    if (openCells(g).length < START.open) continue;
    const n = solveFrom(g, START.solve);
    if (n > far) { far = n; best = seed; }
    if (n >= START.solve) break;
  }
  return best;
}
