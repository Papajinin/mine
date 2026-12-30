// ==========================================================
// rank.js : 가족 랭킹 (이번 주만. 월요일 0시에 0부터)
//  weeks/{월요일 날짜}/members/{uid} = { name, dev: { 기기: { cells, hard, mines, far, dir, time, day, dayTime } } }
//  기기마다 자기 칸에만 쓰고, 볼 때 더함. 이 기기의 숫자는 localStorage 'zero.week'에도 둠
// ==========================================================
const rank = (() => {
  const FIRST = '2026-12-28', NAMES = { '3de22a97': '아빠', 'eec749b7': '엄마', '74480830': '딸', 'abeba208': '딸' }; // 처음 이름 (계정을 섞은 값 → 이름)
  const zero = () => ({ week: playtime.monday(), cells: 0, hard: 0, mines: 0, far: 0, dir: '', time: 0, day: '', dayTime: 0 });
  let s = { uid: '', ...zero() }, dev = '', name = '', dirty = false, kept = 0, stop = null, joined = false;
  try { dev = localStorage.getItem('zero.dev') || Math.random().toString(36).slice(2, 8); localStorage.setItem('zero.dev', dev); const old = JSON.parse(localStorage.getItem('zero.week') || 'null'); if (old) s = { ...s, ...old }; else { const t = playtime.get(); if (t.week === s.week) s.time = t.w; } } catch (e) { dev = dev || 'x'; }
  const keep = () => { kept = Date.now(); try { localStorage.setItem('zero.week', JSON.stringify(s)); } catch (e) {} };
  function roll() { if (s.week !== playtime.monday()) { s = { uid: s.uid, reset: s.reset, ...zero() }; watchAgain(); } if (s.day !== playtime.today()) { s.day = playtime.today(); s.dayTime = 0; } }
  const doc = m => m.db.doc(`weeks/${s.week}/members/${m.uid}`);
  function add(o) { // 방금 늘어난 만큼 더함
    roll(); for (const k of ['cells', 'hard', 'mines', 'time']) s[k] += o[k] || 0; if (o.time) s.dayTime += o.time;
    if (o.far > s.far) { s.far = o.far; s.dir = o.dir; } dirty = true; if (!o.time || Date.now() - kept > 5000) keep();
  }
  async function join() { // 로그인하고 땅을 맞춘 뒤
    const m = cloud.me(); if (!m) return; joined = false;
    try {
      const [u, d] = await Promise.all([m.db.doc('users/' + m.uid).get(), (roll(), doc(m).get())]), was = d.exists ? d.data() : null;
      if (s.uid && s.uid !== m.uid) s = { uid: m.uid, ...zero() }; s.uid = m.uid; roll();
      if (was && (was.reset || 0) > (s.reset || 0)) { s = { uid: m.uid, ...zero(), reset: was.reset }; playtime.reset(); } // 다른 기기에서 처음부터 다시 했음
      if (!was && s.week === FIRST) { const g = game.stats, [far, dir] = [[g.east, '동'], [g.west, '서'], [g.south, '남'], [g.north, '북']].sort((a, b) => b[0] - a[0])[0]; Object.assign(s, { cells: g.opened + g.mines, mines: g.mines, hard: g.hard, far, dir }); } // 앱이 나온 주: 랭킹이 생기기 전에 푼 것도 넣음
      name = u.exists && u.data().name || NAMES[await hash(m.email)] || (m.email || '').split('@')[0].slice(0, 8);
      others(was); joined = true; dirty = true; keep(); await push();
    } catch (e) { console.warn(e); }
  }
  async function hash(t) { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode((t || '').toLowerCase())); return [...new Uint8Array(b)].map(v => v.toString(16).padStart(2, '0')).join('').slice(0, 8); }
  function others(d) { // 내 다른 기기에서 한 시간도 위쪽 줄에 더함
    let w = 0, day = 0; for (const [k, v] of Object.entries(d && d.dev || {})) if (k !== dev) { w += v.time || 0; if (v.day === playtime.today()) day += v.dayTime || 0; }
    playtime.others({ week: s.week, w, day: playtime.today(), d: day });
  }
  async function push() {
    const m = cloud.me(); if (!m || !joined || !dirty || s.uid !== m.uid) return; roll(); dirty = false; const { uid, week, reset, ...mine } = s; mine.time = Math.round(mine.time); mine.dayTime = Math.round(mine.dayTime);
    try { await doc(m).set({ name, dev: { [dev]: mine }, at: firebase.firestore.FieldValue.serverTimestamp() }, { merge: true }); } catch (e) { dirty = true; }
  }
  async function reset() { // 처음부터 다시: 내 다른 기기의 숫자까지 지움
    s = { uid: s.uid, ...zero(), reset: Date.now() }; playtime.reset(); others(null); keep(); const m = cloud.me(); if (!m || !joined) return;
    const { uid, week, reset: at, ...mine } = s; try { await doc(m).set({ name, reset: at, dev: { [dev]: mine }, at: firebase.firestore.FieldValue.serverTimestamp() }); } catch (e) { dirty = true; }
  }
  async function rename(v) {
    v = v.trim().slice(0, 8); const m = cloud.me(); if (!v || !m || !joined) return false;
    try { await m.db.doc('users/' + m.uid).set({ name: v }, { merge: true }); name = v; dirty = true; await push(); return true; } catch (e) { return false; }
  }
  const total = (id, d) => { const t = { id, name: String(d.name || '').slice(0, 8), cells: 0, hard: 0, mines: 0, time: 0, far: 0, dir: '' }; for (const v of Object.values(d.dev || {})) { for (const k of ['cells', 'hard', 'mines', 'time']) t[k] += +v[k] || 0; if (v.far > t.far) { t.far = v.far; t.dir = v.dir; } } return t; };
  let onList = null;
  function watch(f) { // 기록 화면이 열려 있는 동안 바로바로 받음. f(목록) 또는 f(null: 못 봄)
    unwatch(); onList = f; const m = cloud.me(); if (!m) { f(null); return; } push(); roll();
    stop = m.db.collection(`weeks/${s.week}/members`).onSnapshot(q => { const L = []; q.forEach(d => { if (d.id === m.uid) others(d.data()); L.push(total(d.id, d.data())); }); f(L.filter(t => t.cells || t.time >= 60).sort((a, b) => b.cells - a.cells)); }, e => { console.warn(e); f(null); });
  }
  function unwatch() { if (stop) stop(); stop = null; onList = null; }
  function watchAgain() { if (onList) watch(onList); }
  const left = () => 7 - (new Date().getDay() + 6) % 7; // 이번 주가 며칠 남았는지 (일요일이면 1)
  setInterval(push, 60000); document.addEventListener('visibilitychange', () => { if (document.hidden) { keep(); push(); } }); addEventListener('pagehide', keep);
  return { add, join, push, reset, rename, watch, unwatch, watchAgain, left, get: () => ({ ...s, name, joined }) };
})();
