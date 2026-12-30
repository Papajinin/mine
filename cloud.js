// ==========================================================
// cloud.js : 구글 로그인과 땅 저장 (Firebase, 프로젝트 mine-a3c6c). 로그인하지 않아도 게임은 그대로 됨
//  users/{uid}                          지금 쓰는 땅의 번호(seed), 보던 자리, 연 칸 수
//  users/{uid}/games/{seed}/land/{구역 묶음}   구역 10 x 10개를 문서 하나에. 바뀐 구역만 합쳐 넣음
//  기기 저장(store.js)이 먼저이고, 바뀐 구역 목록(pending)을 기기에 적어 뒀다가 올림. 인터넷이 없으면 나중에
//  규칙은 plan/firestore.rules (가족 계정만)
// ==========================================================
const FIREBASE_CONFIG = { apiKey: 'AIzaSyAdRkJ-pj-Uo9dJhezvXagb0fUKTk938sw', authDomain: 'mine-a3c6c.firebaseapp.com', projectId: 'mine-a3c6c', storageBucket: 'mine-a3c6c.firebasestorage.app', messagingSenderId: '139479822640', appId: '1:139479822640:web:9a967d3a81c80615e5d8f5' };
const cloud = (() => {
  const SDK = 'https://www.gstatic.com/firebasejs/10.12.2/firebase-', WAIT = 8000, SMALL = 150; // 올리는 간격(ms), 막 시작한 땅으로 볼 칸 수
  let auth = null, db = null, user = null, state = 'load', stops = [], timer = 0, again = 0, pushing = false, turn = 0;
  let sync = { uid: '', at: 0 }, pending = new Set(); // 이 기기의 땅이 누구 것인지, 어디까지 받았는지, 아직 못 올린 구역
  let h = null;                                       // main.js가 주는 것: game, swap, merge, ask, draw, view
  const key = c => c.sx + ',' + c.sy, bundle = k => k.split(',').map(v => Math.floor(v / 10)).join('_');
  const progress = d => { let n = 0; for (let i = 0; i < 100; i++) { const s = d[i] & 3; if (s === 1 || s === 3 || d[i] & 8) n++; } return n; }; // 구역이 얼마나 풀렸는지
  const same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
  const say = s => { state = s; if (h) h.draw(); };
  const me = () => db.doc('users/' + user.uid), land = seed => db.collection(`users/${user.uid}/games/${seed}/land`);
  const stamp = () => firebase.firestore.FieldValue.serverTimestamp();

  function script(src) { return new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.append(s); }); }
  async function start(hooks, meta) {
    h = hooks; if (meta && meta.sync) { sync = { uid: meta.sync.uid, at: meta.sync.at || 0 }; pending = new Set(meta.sync.pending); }
    await load();
  }
  async function load() {
    say('load');
    try { if (!window.firebase) for (const n of ['app-compat', 'auth-compat', 'firestore-compat']) await script(`${SDK}${n}.js`); } catch (e) { say('offline'); return; }
    if (!auth) {
      firebase.initializeApp(FIREBASE_CONFIG); auth = firebase.auth(); db = firebase.firestore();
      auth.getRedirectResult().catch(fail);
      auth.onAuthStateChanged(u => { leave(); user = u; if (u) link(); else say(state === 'denied' ? 'denied' : 'out'); });
    }
  }
  function fail(e) { console.warn(e); if (e && ['auth/popup-closed-by-user', 'auth/cancelled-popup-request'].includes(e.code)) return; say('fail'); }
  function login() {
    if (!auth) { load(); return; }
    const p = new firebase.auth.GoogleAuthProvider(); p.setCustomParameters({ prompt: 'select_account' });
    auth.signInWithPopup(p).catch(e => ['auth/popup-blocked', 'auth/operation-not-supported-in-this-environment'].includes(e.code) ? auth.signInWithRedirect(p).catch(fail) : fail(e));
  }
  function leave() { turn++; stops.forEach(f => f()); stops = []; clearTimeout(timer); clearTimeout(again); timer = 0; }
  async function logout() { if (user) { await Promise.race([push(), new Promise(r => setTimeout(r, 3000))]); await auth.signOut(); } }

  // ---------- 로그인한 뒤: 이 기기의 땅과 저장된 땅을 맞춤 ----------
  async function link() {
    const my = ++turn; say('sync');
    let snap; try { snap = await me().get(); } catch (e) {
      if (my !== turn) return;
      if (e.code === 'permission-denied') { state = 'denied'; auth.signOut(); return; }
      say('offline'); again = setTimeout(link, 20000); return; // 인터넷이 없음: 게임은 계속, 나중에 다시
    }
    if (my !== turn) return;
    try {
      const saved = snap.exists ? snap.data() : null, mine = !sync.uid || sync.uid === user.uid, game = h.game();
      if (!saved) { if (!mine) await h.fresh(owner(0)); else adopt(); await claim(); }
      else if (saved.seed === h.game().seed && mine) { if (!sync.uid) adopt(); }
      else {
        const here = game.stats.opened, there = saved.opened || 0; let keep = false;
        if (!sync.uid) keep = here < SMALL ? false : there < SMALL ? true : await h.ask(here, there); // 로그인 전에 이 기기에서 하던 땅이 따로 있을 때
        if (my !== turn) return;
        if (keep) { adopt(); await claim(); } else await take(saved, my);
      }
      if (my !== turn) return;
      listen(my); say('on'); h.on(); if (pending.size) soon(500);
    } catch (e) { if (my !== turn) return; console.warn(e); say('offline'); again = setTimeout(link, 20000); }
  }
  const owner = at => { sync = { uid: user.uid, at }; pending = new Set(); return meta(); };
  function adopt() { sync = { uid: user.uid, at: 0 }; pending = new Set([...h.game().chunks.values()].filter(c => c.rev || c.saved).map(key)); h.save(); } // 이 기기의 땅을 내 것으로: 전부 올림
  function claim() { return me().set({ v: 1, ...h.view(), seed: h.game().seed, opened: h.game().stats.opened, at: stamp() }, { merge: true }); }
  async function take(saved, my) { // 저장된 땅을 이 기기로 (하던 땅은 기기에 따로 남겨 둠)
    const all = await land(saved.seed).get(), list = []; let at = 0; if (my !== turn) return;
    all.forEach(d => { const v = d.data(); at = Math.max(at, v.at ? v.at.toMillis() : 0); for (const [k, b] of Object.entries(v.s || {})) list.push([...k.split(',').map(Number), b.toUint8Array()]); });
    await h.swap(saved.seed, list, saved.view, owner(at));
  }
  // 처음부터 다시: 저장된 땅의 번호를 먼저 새 땅으로 바꾸고, 되면 이 기기도 바꿈. 옛날 땅은 games/{옛 번호}에 남음
  async function restart() {
    if (!sync.uid) { await h.begin(h.make(), undefined); return true; } // 로그인한 적이 없는 기기
    if (!user || !stops.length || state !== 'on') return false;         // 인터넷이 없으면 못 함 (나중에 옛날 땅이 다시 내려오므로)
    await push(); const g = h.make();
    try { await Promise.race([me().set({ v: 1, seed: g.seed, opened: g.stats.opened, view: { x: 0, y: 0, z: 32 }, at: stamp() }, { merge: true }), new Promise((_, no) => setTimeout(no, 8000))]); } catch (e) { return false; }
    const my = (leave(), turn); await h.begin(g, owner(0)); adopt(); listen(my); say('on'); soon(300); return true;
  }
  function listen(my) { // 다른 기기에서 푼 땅을 바로 받음
    const seed = h.game().seed, seen = Math.max(0, sync.at - 60000);
    stops.push(me().onSnapshot(d => { if (my === turn && d.exists && !d.metadata.hasPendingWrites && d.data().seed !== h.game().seed) { leave(); link(); } }, lost));
    stops.push(land(seed).where('at', '>', firebase.firestore.Timestamp.fromMillis(seen)).onSnapshot(q => {
      if (my !== turn) return; const got = [];
      q.docChanges().forEach(({ type, doc }) => {
        if (type === 'removed' || doc.metadata.hasPendingWrites) return; const v = doc.data(); if (v.at) sync.at = Math.max(sync.at, v.at.toMillis());
        for (const [k, b] of Object.entries(v.s || {})) {
          const [sx, sy] = k.split(',').map(Number), d = b.toUint8Array(), c = h.game().chunks.get((sx + 100000) * 1000000 + (sy + 100000)), old = c && (c.rev || c.saved) ? h.game().pack(c) : null;
          if (!old) { got.push([sx, sy, d]); continue; } if (same(old, d)) continue;
          const p = progress(d), q = progress(old); // 더 많이 푼 쪽을 남김. 같으면 아직 못 올린 이 기기 것을 남김
          if (p > q || (p === q && !pending.has(k))) { got.push([sx, sy, d]); pending.delete(k); } else if (p < q) pending.add(k);
        }
      });
      if (got.length) h.merge(got); if (pending.size) soon();
    }, lost));
  }
  function lost(e) { console.warn(e); leave(); say('offline'); again = setTimeout(link, 20000); }

  // ---------- 올리기 ----------
  function soon(ms = WAIT) { if (user && stops.length && !pushing && !timer) timer = setTimeout(push, ms); } // 처음 바뀐 때부터 8초 뒤에 모아서
  async function push() {
    clearTimeout(timer); timer = 0; if (!user || !stops.length || pushing || !pending.size) return; pushing = true; h.draw();
    const my = turn, game = h.game(), groups = new Map(), sent = new Map();
    for (const k of pending) { const [sx, sy] = k.split(',').map(Number), d = game.pack(game.chunk(sx, sy)), b = bundle(k); sent.set(k, d); if (!groups.has(b)) groups.set(b, {}); groups.get(b)[k] = firebase.firestore.Blob.fromUint8Array(d); }
    try {
      const L = [...groups];
      for (let i = 0; i < L.length; i += 20) { const w = db.batch(); for (const [b, s] of L.slice(i, i + 20)) w.set(land(game.seed).doc(b), { at: stamp(), s }, { merge: true }); await w.commit(); }
      if (my === turn && game === h.game()) {
        await claim(); for (const [k, d] of sent) { const [sx, sy] = k.split(',').map(Number); if (same(d, game.pack(game.chunk(sx, sy)))) pending.delete(k); }
        h.save();
      }
    } catch (e) { console.warn(e); } finally { pushing = false; h.draw(); if (pending.size) soon(); }
  }
  const meta = () => sync.uid ? { uid: sync.uid, at: sync.at, pending: [...pending] } : undefined;
  addEventListener('online', () => { if (state === 'offline') { if (user) { leave(); link(); } else load(); } });
  document.addEventListener('visibilitychange', () => { if (document.hidden) push(); });
  return {
    me: () => user && stops.length ? { uid: user.uid, email: user.email, db } : null,
    restart, start, login, logout, meta, push,
    changed(list) { if (!sync.uid || !list.length) return; list.forEach(c => pending.add(key(c))); soon(); },
    info: () => ({ state, email: user ? user.email : '', left: pending.size, pushing })
  };
})();
