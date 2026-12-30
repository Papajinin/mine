// ==========================================================
// sound.js : 소리 (파일 없이 코드로 만듦. 묵직한 "둥" 한 가지 목소리)
//  고른 과정과 다른 후보는 plan/sound-preview.html
// ==========================================================
const sound = (() => {
  let ctx = null, on = true;
  try { on = localStorage.getItem('zero.sound') !== 'off'; } catch (e) {}
  // 손가락이 닿을 때마다 부름 (아이폰은 손댄 뒤에만 소리를 낼 수 있음)
  function wake() {
    if (!on) return;
    try {
      if (!ctx) {
        if (navigator.audioSession) navigator.audioSession.type = 'ambient'; // 듣던 음악을 끊지 않음
        ctx = new (window.AudioContext || window.webkitAudioContext)();
      }
      if (ctx.state !== 'running') ctx.resume().catch(() => {});
    } catch (e) { ctx = null; }
  }
  function note(t, f, dur, vol, to) {       // 살짝 내려앉는 낮은 음. to가 있으면 그 음까지 미끄러짐
    const g = ctx.createGain(), lp = ctx.createBiquadFilter(), o = ctx.createOscillator();
    f *= .75; dur *= 1.35;
    lp.type = 'lowpass'; lp.frequency.value = 900; o.type = 'triangle';
    o.frequency.setValueAtTime(f * 1.6, t); o.frequency.exponentialRampToValueAtTime(f, t + .03);
    if (to) o.frequency.exponentialRampToValueAtTime(to * .75, t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol * .9, t + .004); g.gain.exponentialRampToValueAtTime(.001, t + dur);
    o.connect(lp).connect(g).connect(ctx.destination); o.start(t); o.stop(t + dur + .02);
  }
  function thud(t, dur, vol) {
    const n = Math.ceil(ctx.sampleRate * dur), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3);
    const s = ctx.createBufferSource(), lp = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = b; lp.type = 'lowpass'; lp.frequency.value = 420; g.gain.value = vol; s.connect(lp).connect(g).connect(ctx.destination); s.start(t);
  }
  const STEP = [196, 220, 247, 262, 294, 330, 349, 392, 440, 494];
  const LIST = {
    open(t, n) { if (n < 2) { note(t + .06, 165, .17, .55, 82); thud(t + .06, .1, .5); } else for (let i = 0; i < Math.min(n, 10); i++) note(t + i * .05, STEP[i], .1, .3); }, // 많이 열릴수록 길게, 10번까지
    flag(t) { note(t, 220, .24, .62, 74); note(t, 330, .06, .22, 180); thud(t, .15, .6); }, // 낮고 끝이 묵직한 "쿵"
    unflag(t) { note(t, 156, .13, .36, 120); },
    mine(t) { note(t, 147, .32, .6, 65); thud(t, .3, .7); },
    clear(t, hard) {                       // 구역 클리어 (board.js의 효과와 시간을 맞춤): 0.4초 철컥, 깃발마다 올라가는 음, 1.22초 쿵
      note(t + .4, 247, .1, .4); thud(t + .4, .08, .6); note(t + .47, 165, .16, .45);
      [147, 165, 196, 220, 247, 294, 330, 392].forEach((f, i) => note(t + .44 + i * .066, f, .12, .34));
      note(t + 1.22, 175, .4, .7, 52); thud(t + 1.22, .32, .9);
      if (hard) {                          // 경고띠가 뚝뚝 끊어지고 별이 쿵
        const s = t + 1.22; [0, .05, .1].forEach(d => thud(s + d, .07, .8)); note(s, 330, .1, .4, 120); note(s + .2, 130, .5, .75, 45); thud(s + .2, .35, 1);
        [294, 392, 494, 587].forEach((f, i) => note(s + .42 + i * .1, f, i === 3 ? .7 : .2, .32));
      }
    },
    road(t) { STEP.forEach((f, i) => note(t + i * .1, f, .12, .26 + i * .015)); },                                                     // 집에서 온 길을 빛이 달림
    slam(t) { note(t, 165, .5, .75, 45); thud(t, .4, 1); [196, 294, 392].forEach((f, i) => note(t + .22 + i * .13, f, i === 2 ? .7 : .2, .36)); }, // 큰 깃발이 쿵
    small(t) { note(t, 185, .3, .6, 65); thud(t, .2, .7); note(t + .16, 294, .3, .34); },
    goal(t) { note(t, 196, .16, .42); note(t + .14, 294, .32, .42); },
    arrive(t) { [[196, 0], [196, .16], [262, .32], [330, .56], [294, .8], [330, .96], [392, 1.2]].forEach(([f, d], i) => { const len = i === 6 ? .8 : .24; note(t + d, f, len, .42); if (i > 1) note(t + d, f / 2, len, .2); }); }
  };
  return {
    wake,
    isOn: () => on,
    toggle() { on = !on; try { localStorage.setItem('zero.sound', on ? 'on' : 'off'); } catch (e) {} if (on) wake(); else if (ctx) ctx.suspend().catch(() => {}); return on; },
    rest() { if (ctx && ctx.state === 'running') ctx.suspend().catch(() => {}); }, // 화면을 나가면 쉼
    play(name, n, delay = 0) { if (on && ctx) try { LIST[name](ctx.currentTime + .01 + delay, n); } catch (e) {} },
    ready: () => !!ctx && ctx.state === 'running'
  };
})();
