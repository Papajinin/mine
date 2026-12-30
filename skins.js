// ==========================================================
// skins.js : 스킨 다섯 가지의 색 (낮·밤). 고른 과정은 plan/skin-preview.html
// ==========================================================
// 블루의 색마다 색상만 바꾸고, 눈에 보이는 밝기는 블루와 똑같이 맞춤
const SKINS = (() => {
  const css = { dark: { lb: '#6aa6d8', tx: '#e2f4ff', red2: '#b3263a' }, light: { lb: '#2d4a6b', tx: '#06182e', red2: '#8f0f24' } };
  const blue = { dark: { ...COLORS.dark, ...css.dark }, light: { ...COLORS.light, ...css.light } };
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), lin = v => (v /= 255) <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4);
  const lum = c => { const [r, g, b] = c.map(lin); return .2126 * r + .7152 * g + .0722 * b; };
  const hsl = (h, s, l) => { const a = s * Math.min(l, 1 - l), f = n => { const k = (n + h / 30) % 12; return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))); }; return [f(0), f(8), f(4)]; };
  const sat = c => { const a = Math.max(...c) / 255, b = Math.min(...c) / 255, l = (a + b) / 2; return a === b ? 0 : (a - b) / (1 - Math.abs(2 * l - 1)); };
  const turn = (hex, hue, k) => { const c = rgb(hex), y = lum(c), s = Math.min(1, sat(c) * k); let a = 0, b = 1; for (let i = 0; i < 18; i++) { const m = (a + b) / 2; lum(hsl(hue, s, m)) < y ? a = m : b = m; } return '#' + hsl(hue, s, (a + b) / 2).map(v => v.toString(16).padStart(2, '0')).join(''); };
  const keep = ['flag', 'flagDim', 'mapFlag', 'star', 'starDim', 'hidHard', 'red2', 'num'];
  const make = (hue, k, more = {}) => Object.fromEntries(['dark', 'light'].map(t => [t, { ...Object.fromEntries(Object.entries(blue[t]).map(([n, c]) => [n, keep.includes(n) ? c : turn(c, hue, k)])), num: turn(blue[t].num, hue, k * .6), ...more[t] }]));
  const all = {
    blue,
    green: make(150, .85),
    // 빨간 판에서는 깃발이 묻히므로 깃발을 노랑으로
    red: make(354, .78, { dark: { t4: '#ff5f69', t3: '#b5414a', line: '#b5525a', lb: '#e08a90', flag: '#ffc93d', flagDim: '#86692a', mapFlag: '#4a3a1c', red2: '#c08f1e' }, light: { flag: '#7a4b00', flagDim: '#9a7a48', mapFlag: '#c4ab84', red2: '#5c3800' } }),
    gold: make(43, .95),
    // 사용자가 보내 준 게임 사진의 색
    silver: { dark: { ...blue.dark, hid: '#161719', grid: '#1d1e20', cell: '#2d2f33', done: '#0b0c0e', line: '#6f747e', hid0: '#1e2023', cell0: '#3b3e44', done0: '#131417', bg: '#101113', t1: '#1e2024', t2: '#3b3f47', t3: '#7f858f', t4: '#d9d9d9', num: '#c4c4c4', dim: '#4c4c4e', flag: '#c4004b', flagDim: '#4d0f25', mapOn: '#5c6069', mapDone: '#2d2f33', mapFlag: '#422534', lb: '#a6abb4', tx: '#f2f2f2', red2: '#8a0035' },
      light: Object.fromEntries(Object.entries(make(220, .1).light)) }
  };
  // 고난도 구역: 스킨 색의 경고띠 (고른 과정은 plan/hard-preview.html)
  for (const k in all) for (const t of ['dark', 'light']) { const c = all[k][t]; Object.assign(c, { star: c.t4, starDim: c.t3, hidHard: c.t1, tape: t === 'dark' ? '#05070a' : '#ffffff' }); }
  return all;
})();
const SKIN_NAMES = { blue: '블루', green: '그린', red: '레드', gold: '골드', silver: '실버' };
function paintSkin(cv, C) { // 스킨 견본: 작은 판
  const g = cv.getContext('2d'), U = 48, W = 5, H = 3, map = ['12f..', '1121.', 'dd1f.']; cv.width = W * U; cv.height = H * U;
  g.fillStyle = C.hid; g.fillRect(0, 0, cv.width, cv.height);
  const put = (n, c, x, y) => { const [w, h, art] = SHAPES[n]; g.save(); g.translate(x * U + 22, y * U + 22); g.scale(3, 3); g.translate(-w / 2, -h / 2); g.fillStyle = g.strokeStyle = c; g.lineCap = g.lineJoin = 'round'; art(g); g.restore(); };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const v = map[y][x]; g.fillStyle = C.grid; g.fillRect(x * U + 45, y * U, 3, U); g.fillRect(x * U, y * U + 45, U, 3); if (v === 'f') { put('flag', C.flag, x, y); continue; } if (v === '.') continue; g.fillStyle = v === 'd' ? C.done : C.cell; g.fillRect(x * U, y * U, v === 'd' ? U : 45, v === 'd' ? U : 45); if (v === 'd') put(x ? 'B2' : 'flag', x ? C.dim : C.flagDim, x, y); else put('B' + v, C.num, x, y); }
}
