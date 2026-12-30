// ==========================================================
// main.js : 시작, 손동작, 위쪽 숫자, 축하, 기록 화면
// ==========================================================
const $ = id => document.getElementById(id);
const comma = n => n.toLocaleString('ko-KR');
let game = null, store = null, theme = 'dark';
const board = createBoard($('board'), () => game);

// ---------- 화면 밝기 ----------
let skin = 'blue'; try { skin = localStorage.getItem('zero.skin') || 'blue'; } catch (e) {} if (!SKINS[skin]) skin = 'blue';
function applyTheme(t, name = skin) { // t: 낮·밤, name: 스킨
  theme = t; skin = name; COLORS.dark = SKINS[name].dark; COLORS.light = SKINS[name].light;
  const C = COLORS[t], root = document.documentElement; root.dataset.theme = t;
  for (const [k, v] of Object.entries({ bg: C.bg, t1: C.t1, t2: C.t2, t3: C.t3, t4: C.t4, lb: C.lb, tx: C.tx, red: C.flag, red2: C.red2 })) root.style.setProperty('--' + k, v);
  document.querySelector('meta[name=theme-color]').content = C.bg;
  try { localStorage.setItem('zero.theme', t); localStorage.setItem('zero.skin', name); } catch (e) {}
  board.setTheme(t);
}

// ---------- 저장 ----------
let saveTimer = 0, saving = null, warned = false;
function saveSoon() { clearTimeout(saveTimer); saveTimer = setTimeout(saveNow, 200); }
function saveNow() {
  clearTimeout(saveTimer);
  if (!game) return Promise.resolve();
  if (!store) { warn(); return Promise.resolve(); }
  const list = [...game.dirty]; game.dirty.clear(); cloud.changed(list);
  const meta = gameMeta();
  saving = store.save(meta, list.map(c => [c.sx, c.sy, game.pack(c)])).then(() => { list.forEach(c => { c.saved = true; }); warned = false; })
    .catch(() => { list.forEach(c => game.dirty.add(c)); warn(); });
  return saving;
}
function gameMeta(sync = cloud.meta()) { const at = tour || board.view; return { v: 1, seed: game.seed, view: { x: at.x, y: at.y, z: Math.max(ZMIN, Math.min(ZMAX, at.z)) }, sync }; } // 구역을 보러 간 사이에는 돌아갈 자리를 저장
// 로그인했을 때 cloud.js가 부르는 것들
async function swapGame(next, view, sync) { // 다른 땅으로 바꿈
  clearTimeout(saveTimer); if (saving) await saving; dropTour(); board.stop(); marksPassed.length = 0;
  game = next; game.dirty.clear(); Object.assign(board.view, { x: 0, y: 0, z: ZHOME }, view);
  const L = [...game.chunks.values()].filter(c => c.rev || c.saved); L.forEach(c => { c.saved = true; });
  if (store) await store.replace(gameMeta(sync), L.map(c => [c.sx, c.sy, game.pack(c)]));
  drawHead(); board.draw();
}
const cloudHooks = {
  on() { rank.join().then(() => { drawCloud(); rank.watchAgain(); }); },
  game: () => game, save: saveNow, draw: () => drawCloud(), view: () => ({ view: gameMeta().view }),
  fresh(sync) { const g = createGame(goodSeed(newSeed)); g.start(); return swapGame(g, null, sync); },
  swap(seed, list, view, sync) { const g = createGame(seed); list.forEach(([x, y, d]) => g.unpack(x, y, d)); g.recount(); return swapGame(g, view, sync); },
  merge(list) { // 다른 기기에서 푼 구역
    for (const [x, y, d] of list) { const old = game.chunk(x, y); game.dirty.delete(old); game.unpack(x, y, d); }
    game.recount(); if (store) store.save(gameMeta(), list).catch(warn); drawHead(); board.draw();
  },
  ask(here, there) { // 이 기기의 땅과 저장된 땅 가운데 고르기. 이 기기의 땅이면 true
    $('chooseHere').textContent = `${comma(here)}칸`; $('chooseThere').textContent = `${comma(there)}칸`; $('settings').hidden = true; $('choose').hidden = false;
    return new Promise(ok => { for (const [id, v] of [['hereBtn', true], ['thereBtn', false]]) $(id).onclick = () => { $('choose').hidden = true; ok(v); }; });
  }
};
function warn() { if (!warned) { warned = true; toast('저장이 안 되고 있어요'); } }

// ---------- 위쪽 숫자 ----------
const land = s => (s.opened + s.mines) / 100; // 푼 넓이 (구역 단위): 연 칸 + 다 푼 구역의 지뢰 칸
const soccer = n => Math.floor(n / SOCCER * 10 + 1e-9) / 10;
const nextMark = n => LANDMARKS.findIndex(l => l.need > n);
let shownXY = '';
function drawXY() {
  const x = Math.round(board.view.x) + 0, y = Math.round(board.view.y) + 0, k = x + ',' + y;
  if (k === shownXY) return; shownXY = k;
  if (!$('xy').firstChild) $('xy').innerHTML = '<i>X</i><b></b><i>Y</i><b></b>';
  const b = $('xy').querySelectorAll('b'); b[0].textContent = x; b[1].textContent = y;
}
function drawHead() {
  const n = land(game.stats), i = nextMark(n), c = COURTS.find(c => c.need > n * 100) || COURTS[COURTS.length - 1]; // 다음 경기장. 축구장을 채운 뒤에는 축구장 몇 개인지
  $('fieldName').textContent = c.name; $('fields').textContent = (Math.floor(n * 100 / c.need * 10 + 1e-9) / 10).toFixed(1);
  const from = i > 0 ? LANDMARKS[i - 1].need : 0, part = i < 0 ? 10 : Math.floor((n - from) / (LANDMARKS[i].need - from) * 10);
  $('bar').innerHTML = Array.from({ length: 10 }, (_, k) => `<i class="${k < part ? 'on' : ''}"></i>`).join('');
  drawXY();
}

// ---------- 축하 ----------
const toasts = []; let toastOn = false;
function toast(text) { toasts.push(text); if (!toastOn) nextToast(); }
function nextToast() {
  const t = toasts.shift(), el = $('toast');
  toastOn = !!t; if (!t) return;
  el.textContent = t; el.classList.add('show');
  setTimeout(() => { el.classList.remove('show'); setTimeout(nextToast, 200); }, 1900);
}
// 푼 구역이 화면에 다 안 보이면: 물러나서 효과를 다 보여 주고 하던 자리로 돌아옴 (고른 과정은 plan/zoom-clear-preview.html)
const AWAY = 380, SHOW = 1720; // 물러나는 시간, 효과를 보는 시간(ms). 고난도는 별 때문에 조금 더
let tour = null;               // { x, y, z: 돌아갈 곳, timer, back: 돌아오는 중 }
function showSectors(list) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  const r = $('board').parentElement.getBoundingClientRect(), v = board.view, a = r.width / 2 / v.z + .6, b = r.height / 2 / v.z + .6;
  const X = list.map(e => e.sx * 10), Y = list.map(e => e.sy * 10), x0 = Math.min(...X) - .5, x1 = Math.max(...X) + 9.5, y0 = Math.min(...Y) - .5, y1 = Math.max(...Y) + 9.5;
  if (x0 >= v.x - a && x1 <= v.x + a && y0 >= v.y - b && y1 <= v.y + b) return false; // 이미 다 보임
  dropTour(); tour = { x: v.x, y: v.y, z: v.z, back: false };
  board.fly((x0 + x1) / 2, (y0 + y1) / 2, Math.max(15, Math.min(v.z, r.width / (x1 - x0 + 1.3), r.height / (y1 - y0 + 1.3))));
  tour.timer = setTimeout(comeBack, AWAY + SHOW + (list.some(e => e.hard) ? 360 : 0));
  return true;
}
function comeBack() {
  const h = tour; if (!h || h.back) return; h.back = true; clearTimeout(h.timer);
  board.fly(h.x, h.y, h.z, () => { if (tour !== h) return; tour = null; Object.assign(board.view, { x: h.x, y: h.y, z: h.z }); board.draw(); drawXY(); saveSoon(); });
}
function dropTour() { if (tour) { clearTimeout(tour.timer); tour = null; } }
const marksPassed = []; // 도착 화면을 기다리는 명소
function arrive() {
  if (!marksPassed.length || !$('arrive').hidden) return;
  const i = marksPassed.shift();
  buildArt(i); sound.play('arrive');
  $('arriveName').textContent = LANDMARKS[i].name;
  $('arriveText').textContent = `축구장 ${(LANDMARKS[i].need / SOCCER).toFixed(1)}개만큼 풀었어요`;
  $('arrive').hidden = false; $('arriveGo').focus({ preventScroll: true });
}
function buildArt(i) { // 명소 그림이 아래부터 한 줄씩 지어짐 (멜로디와 함께 1.5초)
  const a = $('arriveArt').getContext('2d'), C = COLORS[theme], t0 = performance.now();
  const step = () => {
    if (marksShown !== i || $('arrive').hidden && performance.now() - t0 > 100) return;
    const k = calm ? 32 : Math.min(32, Math.floor((performance.now() - t0) / 1500 * 32));
    paintArt(a, i, C.t4, C.bg);
    if (k < 32) { a.fillStyle = C.bg; a.fillRect(0, 0, 44, 32 - k); if (k) { a.fillStyle = C.t2; a.fillRect(0, 31 - k, 44, 1); } requestAnimationFrame(step); }
  };
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches; marksShown = i; step();
}
let marksShown = -1;
const mineGoal = n => n >= 1000 ? Math.floor(n / 1000) * 1000 : n >= 500 ? 500 : n >= 100 ? 100 : 0;
const hardGoal = n => n >= 10 ? Math.floor(n / 10) * 10 : n >= 5 ? 5 : n >= 1 ? 1 : 0;
function grow(was, delay) { // 넓이가 늘었으면: 경기장, 축구장, 명소
  const p = land(was), q = land(game.stats); if (q <= p) return;
  rank.add({ cells: Math.round((q - p) * 100), mines: game.stats.mines - was.mines, hard: game.stats.hard - was.hard });
  const a = p / SOCCER, b = q / SOCCER, court = COURTS.filter(c => c.name !== '축구장' && p * 100 < c.need && q * 100 >= c.need).pop(), more = Math.floor(b + 1e-9) > Math.floor(a + 1e-9);
  if (court && !more) toast(`${court.name} 하나만큼 풀었어요`);
  if (a < 0.5 && b >= 0.5 && b < 1) toast('축구장 반 개');
  if (more) toast(`축구장 ${Math.floor(b + 1e-9)}개`);
  if (court || more) { $('fields').classList.remove('blink'); void $('fields').offsetWidth; $('fields').classList.add('blink'); }
  LANDMARKS.forEach((l, i) => { if (p < l.need && q >= l.need) marksPassed.push(i); });
  if (marksPassed.length) setTimeout(arrive, delay);
  drawHead();
}
function after(events, was, at) { // 누른 뒤: 달라진 기록을 보고 축하. at = 누른 칸
  const now = game.stats, has = t => events.some(e => e.type === t), n = events.reduce((a, e) => a + (e.type === 'open' ? e.n : 0), 0);
  if (has('boom')) sound.play('mine'); else if (n && !has('goal')) sound.play('open', has('cleared') ? 1 : n);
  const cleared = events.filter(e => e.type === 'cleared'), wait = at && cleared.length && showSectors(cleared) ? AWAY : 0;
  if (has('cleared')) sound.play('clear', cleared.some(e => e.hard) ? 1 : 0, wait / 1000);
  if (has('goal')) sound.play('goal', 0, has('cleared') ? 1.9 + wait / 1000 : has('boom') ? .8 : 0);
  const opened = [];
  let far = 0, dir = ''; for (const e of events) if (e.type === 'open') for (const [x, y] of e.cells) for (const [v, n] of [[x, '동'], [-x, '서'], [-y, '남'], [y, '북']]) if (v > far) { far = v; dir = n; } if (far) rank.add({ far, dir });
  for (const e of events) {
    if (e.type === 'cleared') board.clear(e, at ? at.x : e.sx * 10 + 5, at ? at.y : e.sy * 10 + 5, wait);
    if (e.type === 'open' && at) opened.push(...e.cells);
    if (e.type === 'boom') board.boom(e.x, e.y);
    if (e.type === 'goal') board.pole(e.x, e.y), toast(`(${e.x}, ${e.y}) 도착`);
  }
  if (opened.length) board.open(opened, at.x, at.y);
  grow(was, wait ? 2950 : has('cleared') ? 1800 : 900);
  if (now.cleared !== was.cleared) {
    if (hardGoal(now.hard) > hardGoal(was.hard)) toast(`고난도 구역 ${hardGoal(now.hard)}개`);
    if (mineGoal(now.mines) > mineGoal(was.mines)) toast(`찾은 지뢰 ${comma(mineGoal(now.mines))}개`);
  }
  drawHead(); board.draw(); saveSoon();
}
$('arriveGo').onclick = () => { $('arrive').hidden = true; arrive(); };

// ---------- 손동작: 톡 열기, 꾹 깃발, 밀기, 두 손가락 확대·축소 ----------
const HOLD = 250, SLOP = 9, PINCH = 1, PAN = .85; // 길게 누르는 시간(ms), 줌 속도, 미는 속도
const el = $('board'), fingers = new Map();
let act = null, glide = 0;
const spot = e => { const r = el.parentElement.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
function tapAt(p) {
  const c = board.cellAt(p.x, p.y);
  if (board.isMap()) { board.fly(c.x, c.y, ZHOME, () => { drawXY(); saveSoon(); }); return; } // 지도에서는 그곳으로 가기
  const was = { ...game.stats }; after(game.tap(c.x, c.y), was, c);
}
function flagAt(p) { if (board.isMap()) return; const c = board.cellAt(p.x, p.y), all = { ...game.stats }, was = all.mines; if (game.flag(c.x, c.y)) { grow(all, 900); if (mineGoal(game.stats.mines) > mineGoal(was)) toast(`찾은 지뢰 ${comma(mineGoal(game.stats.mines))}개`); board.flagged(c.x, c.y, game.state(c.x, c.y) === 2); if (sound.ready()) game.state(c.x, c.y) === 2 ? sound.play('flag', 0, .08) : sound.play('unflag'); board.draw(); saveSoon(); } }
function endHold() { if (act) clearTimeout(act.timer); board.press(null); }
el.addEventListener('pointerdown', e => {
  if (!game) return; e.preventDefault(); cancelAnimationFrame(glide);
  try { el.setPointerCapture(e.pointerId); } catch (x) {}
  const p = spot(e); fingers.set(e.pointerId, p);
  if (tour) { act = { kind: 'done' }; if (tour.back) board.stop(); else comeBack(); return; } // 구역을 보는 중에 누르면 바로 돌아옴 (칸은 안 열림)
  board.stop(); board.moving(false);
  if (fingers.size === 1) {
    if (e.button === 2) { flagAt(p); act = { kind: 'done' }; return; }
    act = { kind: 'tap', p, last: p, t: performance.now(), v: { x: 0, y: 0 } };
    if (!board.isMap()) { const c = board.cellAt(p.x, p.y); const s = game.state(c.x, c.y); if (game.canFlag(c.x, c.y)) board.press({ ...c, ms: HOLD, off: s === 2 }); }
    act.timer = setTimeout(() => { if (act && act.kind === 'tap') { act.kind = 'done'; board.press(null, true); flagAt(p); } }, HOLD);
  } else if (fingers.size === 2) {
    endHold(); board.moving('zoom'); const [a, b] = [...fingers.values()];
    act = { kind: 'pinch', d: Math.hypot(a.x - b.x, a.y - b.y) || 1, z: board.view.z, v: 0, t: performance.now(), mid: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } };
  }
});
el.addEventListener('pointermove', e => {
  if (!fingers.has(e.pointerId) || !act) return;
  const p = spot(e); fingers.set(e.pointerId, p);
  if (act.kind === 'pinch' && fingers.size >= 2) {
    const [a, b] = [...fingers.values()], mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    board.pan(mid.x - act.mid.x, mid.y - act.mid.y); act.mid = mid;
    const was = board.view.z, now = performance.now(), dt = Math.max(1, now - act.t);
    board.zoomTo(board.stretch(act.z * Math.pow((Math.hypot(a.x - b.x, a.y - b.y) || 1) / act.d, PINCH)), mid.x, mid.y);
    const k = Math.min(1, dt / 40); act.v += (Math.log(board.view.z / was) / dt - act.v) * k; act.t = now; drawXY(); return;
  }
  if (act.kind === 'tap' && Math.hypot(p.x - act.p.x, p.y - act.p.y) > SLOP) { endHold(); board.moving('pan'); act.kind = 'pan'; act.last = p; act.t = performance.now(); }
  if (act.kind === 'pan') {
    const now = performance.now(), dt = Math.max(1, now - act.t), dx = (p.x - act.last.x) * PAN, dy = (p.y - act.last.y) * PAN;
    board.pan(dx, dy); act.v = { x: act.v.x * .6 + dx / dt * .4, y: act.v.y * .6 + dy / dt * .4 }; act.last = p; act.t = now; drawXY();
  }
});
function up(e, cancel) {
  if (!fingers.delete(e.pointerId) || !act) return;
  const a = act;
  if (a.kind === 'tap') { endHold(); act = null; if (!cancel) tapAt(a.p); return; }
  if (a.kind === 'pinch') { // 한 손가락이 남으면 그 손가락으로 이어서 밀기
    const p = [...fingers.values()][0], still = performance.now() - a.t > 80; act = p ? { kind: 'pan', p, last: p, t: performance.now(), v: { x: 0, y: 0 } } : null;
    board.settle(a.mid.x, a.mid.y, still ? 0 : a.v, () => { drawXY(); saveSoon(); });
    board.moving(p ? 'pan' : false); return;
  }
  if (a.kind === 'pan') {
    act = null; let v = performance.now() - a.t < 60 ? a.v : { x: 0, y: 0 }, t = performance.now();
    const go = n => { const dt = Math.min(40, n - t); t = n; if (Math.hypot(v.x, v.y) < .02) { board.moving(false); saveSoon(); return; } board.pan(v.x * dt, v.y * dt); drawXY(); const k = Math.pow(.993, dt); v = { x: v.x * k, y: v.y * k }; glide = requestAnimationFrame(go); };
    glide = requestAnimationFrame(go);
  }
  if (!fingers.size) { act = null; if (a.kind !== 'pan') board.moving(false); }
}
el.addEventListener('pointerup', e => up(e, false));
el.addEventListener('pointercancel', e => up(e, true));
el.addEventListener('contextmenu', e => e.preventDefault());
let wheel = 0, wheelTo = 0, wheelAt = 0;
el.addEventListener('wheel', e => {
  if (!game) return; e.preventDefault(); if (tour) return; clearTimeout(wheel); cancelAnimationFrame(glide); board.stop();
  const p = spot(e), d = Math.max(-120, Math.min(120, e.deltaMode ? e.deltaY * 30 : e.deltaY));
  const now = performance.now(); wheelTo = Math.max(ZMIN, Math.min(ZMAX, (now - wheelAt < 250 ? wheelTo : board.view.z) * Math.exp(-d * (e.ctrlKey ? .012 : .004)))); wheelAt = now;
  if (Math.abs(d) < 30) { board.zoomTo(wheelTo, p.x, p.y); drawXY(); wheel = setTimeout(saveSoon, 140); } // 트랙패드는 그대로, 마우스 휠은 한 칸씩 끊기므로 이어 줌
  else board.settle(p.x, p.y, Math.log(wheelTo / board.view.z) / 90, () => { drawXY(); saveSoon(); });
}, { passive: false });
['gesturestart', 'dblclick'].forEach(n => document.addEventListener(n, e => e.preventDefault())); // 사파리 화면 확대 막기

// ---------- 아래 버튼 ----------
$('homeBtn').innerHTML = bitSvg('home') + '<span>집</span>';
$('recordBtn').innerHTML = bitSvg('cup') + '<span>기록</span>';
$('homeBtn').onclick = () => { dropTour(); cancelAnimationFrame(glide); board.stop(); board.fly(0, 0, ZHOME, () => { drawXY(); saveSoon(); }); };
['pointerdown', 'pointerup', 'click'].forEach(n => document.addEventListener(n, () => sound.wake(), true));
$('recordBtn').onclick = openRecord;
$('recordClose').onclick = () => { $('record').hidden = true; rank.unwatch(); };

// ---------- 설정 화면: 스킨, 낮·밤, 소리 ----------
$('setBtn').innerHTML = bitSvg('gear') + '<span>설정</span>';
$('setBtn').onclick = () => { drawSettings(); $('settings').hidden = false; $('settings').querySelector('.record-body').scrollTop = 0; };
$('setClose').onclick = () => { $('settings').hidden = true; };
$('skins').innerHTML = Object.keys(SKINS).map(k => `<button type="button" role="radio" data-v="${k}"><canvas></canvas>${SKIN_NAMES[k]}</button>`).join('');
const pick = (id, f) => $(id).querySelectorAll('button').forEach(b => { b.onclick = () => { f(b.dataset.v); drawSettings(); }; });
pick('skins', v => applyTheme(theme, v)); pick('segTheme', v => applyTheme(v)); pick('segSound', v => { if ((v === 'on') !== sound.isOn() && sound.toggle()) sound.play('flag'); });
$('gBtn').onclick = () => cloud.info().state === 'on' || cloud.info().email ? cloud.logout() : cloud.login();
$('nameBox').onsubmit = async e => { e.preventDefault(); $('nameIn').blur(); $('nameMsg').textContent = await rank.rename($('nameIn').value) ? '바꿨어요' : '바꾸지 못했어요'; drawCloud(); setTimeout(() => { $('nameMsg').textContent = '랭킹에 이 이름으로 보여요'; }, 2500); };
function drawCloud() {
  const c = cloud.info(), inside = !!c.email;
  $('gBtn').textContent = inside ? '로그아웃' : c.state === 'load' ? '연결하는 중' : '구글 로그인'; $('gBtn').disabled = !inside && c.state === 'load';
  $('nameBox').hidden = !inside || !rank.get().joined; if (document.activeElement !== $('nameIn')) $('nameIn').value = rank.get().name;
  $('gWho').textContent = c.email; $('gWho').hidden = !inside;
  $('gMsg').textContent = inside ? (c.state === 'offline' ? '인터넷이 연결되면 저장해요' : c.state === 'sync' ? '땅을 맞추는 중이에요' : c.left ? '저장하는 중이에요' : '모두 저장됐어요')
    : { denied: '우리 가족 계정이 아니에요', fail: '로그인하지 못했어요. 다시 해 주세요', offline: '인터넷 연결을 확인해 주세요' }[c.state] || '로그인하면 폰을 바꿔도 땅이 그대로예요';
}
function drawSettings() {
  drawCloud();
  $('skins').querySelectorAll('button').forEach(b => { b.setAttribute('aria-checked', b.dataset.v === skin); paintSkin(b.firstChild, SKINS[b.dataset.v][theme]); });
  for (const [id, v] of [['segTheme', theme], ['segSound', sound.isOn() ? 'on' : 'off']]) $(id).querySelectorAll('button').forEach(b => { b.classList.toggle('on', b.dataset.v === v); b.setAttribute('aria-pressed', b.dataset.v === v); });
}

// ---------- 기록 화면 ----------
function paintPitch(cv, part) { // 지금 채우는 축구장 하나
  const g = cv.getContext('2d'), C = COLORS[theme], w = cv.width, h = cv.height;
  const box = (x, y, a, b, c) => { g.fillStyle = c; g.fillRect(x, y, a, b); };
  box(0, 0, w, h, C.t3); box(1, 1, w - 2, h - 2, C.bg); box(1, 1, Math.round((w - 2) * part), h - 2, C.t2);
  const frame = (x, y, a, b) => { box(x, y, a, 1, C.t3); box(x, y + b - 1, a, 1, C.t3); box(x, y, 1, b, C.t3); box(x + a - 1, y, 1, b, C.t3); };
  const m = w >> 1, k = h >> 1; box(m, 0, 1, h, C.t3); frame(0, k - 17, 21, 35); frame(w - 21, k - 17, 21, 35); frame(0, k - 9, 9, 19); frame(w - 9, k - 9, 9, 19);
  for (let i = 0; i < 80; i++) box(m + Math.round(Math.cos(i / 40 * Math.PI) * 11), k + Math.round(Math.sin(i / 40 * Math.PI) * 11), 1, 1, C.t3);
}
function openRecord() {
  const s = game.stats, n = land(s), i = nextMark(n), got = LANDMARKS.filter(l => l.need <= n).length;
  const row = (a, b) => `<div class="row"><span>${a}</span><em></em><b>${b}</b></div>`;
  $('recordBody').innerHTML = `
    <section id="family"></section>
    <div class="big"><b>${soccer(n).toFixed(1)}</b><span>축구장</span></div>
    <canvas id="pitch" width="160" height="62"></canvas>
    ${row('연 타일', comma(s.opened))}${row('클리어한 구역', comma(s.cleared))}${row('찾은 지뢰', comma(s.mines))}${row('고난도 구역', comma(s.hard))}
    <h2>가장 멀리</h2>
    <div class="four">${[['동', s.east], ['서', s.west], ['남', s.south], ['북', s.north]].map(([a, b]) => `<div><span>${a}</span><b>${b}</b></div>`).join('')}</div>
    <h2>경기장<span>${COURTS.filter(c => c.need <= n * 100).length}/${COURTS.length}</span></h2>
    ${COURTS.map(c => `<div class="row${c.need <= n * 100 ? '' : ' yet'}"><span>${c.name}</span><em></em><b>${comma(c.need)}</b><span class="u">칸</span></div>`).join('')}
    <h2>세계 명소<span>${got}/${LANDMARKS.length}</span></h2>
    ${i < 0 ? '' : `<p>다음 명소까지 ${comma(Math.ceil(LANDMARKS[i].need - n))}구역</p>`}
    <div class="marks">${LANDMARKS.map((l, k) => k < got ? `<div class="got"><canvas width="44" height="32" data-art="${k}"></canvas><span>${l.name}</span></div>` : '<div><i>?</i></div>').join('')}</div>`;
  const f = n / SOCCER; paintPitch($('pitch'), f - Math.floor(f));
  document.querySelectorAll('[data-art]').forEach(c => paintArt(c.getContext('2d'), +c.dataset.art, COLORS[theme].t4, COLORS[theme].bg));
  $('record').hidden = false; $('recordBody').scrollTop = 0; drawFamily(); rank.watch(drawFamily);
}
const safe = t => t.replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
function drawFamily(list) { // 이번 주 가족 랭킹. undefined 받는 중, null 못 봄
  const d = rank.left(), c = cloud.info(), head = `<h2 class="first">우리 가족 이번 주<span>${d === 1 ? '오늘까지' : `${d}일 남음`}</span></h2>`;
  if (!list || !list.length) { $('family').innerHTML = head + `<p>${!c.email ? '설정에서 구글 로그인을 하면 보여요' : list === null && c.state === 'offline' ? '인터넷이 연결되면 보여요' : list && !list.length ? '아직 아무도 안 했어요' : '불러오는 중이에요'}</p>`; return; }
  const top = Math.max(1, list[0].cells), king = (label, k, f) => { const t = [...list].sort((a, b) => b[k] - a[k])[0]; return t[k] ? `<div class="row"><span>${label}</span><em></em><span class="who">${safe(t.name)}</span><b>${f(t)}</b></div>` : ''; };
  $('family').innerHTML = head + list.map((t, i) => `<div class="man${t.id === (cloud.me() || {}).uid ? ' me' : ''}"><b>${i + 1}</b><div><p><span>${safe(t.name)}</span><span>${comma(t.cells)}칸</span><i>${playtime.long(t.time)}</i></p><div class="gauge"><i style="width:${Math.max(2, t.cells / top * 100)}%"></i></div></div></div>`).join('')
    + king('고난도 왕', 'hard', t => `${t.hard}개`) + king('탐험 왕', 'far', t => `${t.dir} ${comma(t.far)}`) + king('지뢰 왕', 'mines', t => `${comma(t.mines)}개`);
}

// ---------- 시작 ----------
const newSeed = () => crypto.getRandomValues(new Uint32Array(1))[0];
async function begin() {
  let t = 'dark'; try { if (localStorage.getItem('zero.theme') === 'light') t = 'light'; } catch (e) {}
  applyTheme(t);
  let old = null, broken = false;
  try { store = await openStore(); old = await store.load(); } catch (e) { broken = true; store = null; }
  if (old && old.meta) {
    game = createGame(old.meta.seed);
    for (const [sx, sy, d] of old.sectors) game.unpack(sx, sy, d);
    game.recount();
    const v = old.meta.view || {}; Object.assign(board.view, { x: v.x || 0, y: v.y || 0, z: v.z || [2, 4, 8, 16, 24, 32, 48][v.zi] || ZHOME }); // zi: 버전 2까지의 크기
  } else {
    game = createGame(goodSeed(newSeed));
    game.start(); if (store) saveNow();
  }
  playtime.start(toast, time => rank.add({ time })); board.resize(); drawHead();
  if (broken) warn(); else setTimeout(() => cloud.start(cloudHooks, old && old.meta), 600);
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
}
addEventListener('resize', () => board.resize());
document.addEventListener('visibilitychange', () => { if (document.hidden) { saveNow(); sound.rest(); } });
addEventListener('pagehide', saveNow);
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
const ready = begin();
