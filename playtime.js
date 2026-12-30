// ==========================================================
// playtime.js : 플레이 시간. 지금(앱을 켠 때부터), 오늘(밤 12시에 0), 이번 주(월요일 0시에 0)
//  화면이 켜져 있고 1분 안에 손을 댔을 때만 셈. 10분 넘게 쉬면 "지금"은 0부터
// ==========================================================
const playtime = (() => {
  const IDLE = 60e3, REST = 600e3, NUDGE = 600, OVER = 1800; // 손을 뗀 시간, 쉰 시간(ms), 알림 간격, 눈에 띄게 할 오늘 시간(초)
  const pad = n => String(n).padStart(2, '0'), key = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const today = now => key(new Date(now)), monday = now => { const d = new Date(now); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return key(d); };
  let t = { day: '', d: 0, week: '', w: 0, s: 0, seen: 0 }, touched = Date.now(), last = Date.now(), saved = 0, onNudge = () => {}, onTime = () => {}, more = { week: '', w: 0, day: '', d: 0 }; // more: 내 다른 기기에서 한 시간
  try { t = { ...t, ...JSON.parse(localStorage.getItem('zero.time') || '{}') }; } catch (e) {}
  const save = () => { try { localStorage.setItem('zero.time', JSON.stringify(t)); } catch (e) {} };
  function roll(now) { // 날짜와 주가 바뀌면 0부터
    if (t.day !== today(now)) { t.day = today(now); t.d = 0; }
    if (t.week !== monday(now)) { t.week = monday(now); t.w = 0; }
  }
  function tick(now = Date.now()) {
    const dt = Math.max(0, Math.min(2000, now - last)) / 1000; last = now; roll(now);
    if (!document.hidden && now - touched < IDLE) {
      if (now - t.seen > REST) t.s = 0;
      const was = Math.floor(t.s / NUDGE); t.s += dt; t.d += dt; t.w += dt; t.seen = now; onTime(dt);
      if (Math.floor(t.s / NUDGE) > was) onNudge(`${long(t.s)} 했어요`);
      if (now - saved > 5000) { saved = now; save(); }
    }
    draw();
  }
  function long(s) { const m = Math.floor(s / 60), h = Math.floor(m / 60); return h ? `${h}시간${m % 60 ? ` ${m % 60}분` : ''}` : `${m}분`; }
  const short = s => { const m = Math.floor(s / 60); return m < 60 ? `${m}분` : `${Math.floor(m / 60)}:${pad(m % 60)}`; };
  let shown = '';
  function draw() {
    const el = document.getElementById('time'), D = t.d + (more.day === t.day ? more.d : 0), W = t.w + (more.week === t.week ? more.w : 0), over = D >= OVER, k = [t.s, D, W].map(long).join() + over + innerWidth; if (k === shown) return; shown = k;
    const html = f => `<span>지금 <b>${f(t.s)}</b></span><span class="${over ? 'over' : ''}">오늘 <b>${f(D)}</b></span><span>이번 주 <b>${f(W)}</b></span>`;
    el.innerHTML = html(long); if (el.scrollWidth > el.clientWidth) el.innerHTML = html(short); // 좁으면 3:10처럼
  }
  ['pointerdown', 'pointermove', 'wheel', 'keydown'].forEach(n => document.addEventListener(n, () => { touched = Date.now(); }, { capture: true, passive: true }));
  document.addEventListener('visibilitychange', () => { last = Date.now(); if (document.hidden) save(); else { touched = last; shown = ''; tick(); } });
  addEventListener('pagehide', save);
  return { start(f, g) { onNudge = f; onTime = g || onTime; last = touched = Date.now(); tick(); setInterval(tick, 1000); }, reset() { t.s = t.d = t.w = 0; shown = ''; save(); draw(); }, tick, long, today: () => today(Date.now()), monday: () => monday(Date.now()), others(v) { more = v; draw(); }, get: () => ({ ...t }), set(v) { Object.assign(t, v); shown = ''; }, touch(at) { touched = at; } };
})();
