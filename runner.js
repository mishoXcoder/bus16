/* Bus 16 Route Runner - the screen: a view from behind your bus, controls, sound, results.
 * The rules live in runner-core.js. Open it with bus16Run.open().
 * Only real things: stopped cars, a service taxi, barriers, potholes, speed bumps, ice, pedestrian crossings, traffic lights, bus stops.
 */
(function () {
  'use strict';
  var C = window.bus16RunnerCore, I = window.I18N;
  if (!C || !I) return;
  var CFG = C.CFG, BL = CFG.BUS_L;
  var reduce = false; try { reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}

  function t(k, v) { return I.t(k, v); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function user() { return window.BUS16_USER || null; }
  function now() { return performance.now(); }
  function ltr(txt) { return '<bdi dir="ltr">' + esc(txt) + '</bdi>'; }
  function money(n) { return Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function dayNum() {
    try { var p = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Beirut', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date()).reduce(function (o, x) { o[x.type] = x.value; return o; }, {}); return Date.UTC(+p.year, +p.month - 1, +p.day) / 86400000; } catch (e) { return Math.floor(Date.now() / 86400000); }
  }

  /* ================= sound (all generated) ================= */
  var A = (function () {
    var ctx = null, master, muted = lsGet('bus16_run_mute') === '1', eng = null, sq = null, nbuf = null, last = {};
    function init() {
      if (!ctx) {
        var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false;
        ctx = new AC(); master = ctx.createGain(); master.gain.value = muted ? 0 : 0.8;
        var comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 6; master.connect(comp); comp.connect(ctx.destination);
      }
      if (ctx.state === 'suspended') ctx.resume();
      return true;
    }
    function gate(k, ms) { var n = now(); if (last[k] && n - last[k] < ms) return false; last[k] = n; return true; }
    function tone(o) {
      if (!ctx) return; var at = ctx.currentTime + (o.at || 0), g = ctx.createGain(), os = ctx.createOscillator(), out = os;
      os.type = o.type || 'sine'; os.frequency.setValueAtTime(o.f, at); if (o.f2) os.frequency.exponentialRampToValueAtTime(Math.max(20, o.f2), at + o.dur);
      g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(o.vol || 0.3, at + (o.atk || 0.01)); g.gain.exponentialRampToValueAtTime(0.0001, at + o.dur);
      if (o.lp) { var f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lp; os.connect(f); out = f; }
      out.connect(g); g.connect(master); os.start(at); os.stop(at + o.dur + 0.05);
    }
    function noiseBuf() { if (!nbuf) { nbuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); var d = nbuf.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } return nbuf; }
    function noise(o) {
      if (!ctx) return; var at = ctx.currentTime + (o.at || 0), s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      s.buffer = noiseBuf(); f.type = o.type || 'bandpass'; f.frequency.value = o.freq || 1500; f.Q.value = o.q || 1;
      g.gain.setValueAtTime(o.vol || 0.3, at); g.gain.exponentialRampToValueAtTime(0.0001, at + o.dur);
      s.connect(f); f.connect(g); g.connect(master); s.start(at, Math.random() * 0.5); s.stop(at + o.dur + 0.02);
    }
    var api = {
      init: init, get muted() { return muted; },
      setMuted: function (m) { muted = m; lsSet('bus16_run_mute', m ? '1' : '0'); if (ctx) master.gain.setTargetAtTime(m ? 0 : 0.8, ctx.currentTime, 0.02); },
      ui: function () { if (!gate('ui', 60)) return; tone({ f: 640, f2: 520, type: 'triangle', dur: 0.05, vol: 0.1 }); },
      move: function () { if (!gate('mv', 50)) return; noise({ dur: 0.09, vol: 0.12, freq: 700, q: 0.8 }); },
      pothole: function () { tone({ f: 120, f2: 50, type: 'sine', dur: 0.2, vol: 0.4 }); noise({ dur: 0.08, vol: 0.2, freq: 500, q: 1 }); },
      bump: function (hard) { var v = hard ? 0.5 : 0.22; tone({ f: 90, f2: 45, type: 'sine', dur: 0.26, vol: v }); noise({ dur: 0.1, vol: v * 0.5, freq: 400, q: 1 }); if (hard) tone({ f: 70, f2: 40, type: 'sine', dur: 0.3, vol: 0.4, at: 0.16 }); },
      crash: function () { noise({ dur: 0.5, vol: 0.6, freq: 900, q: 0.6 }); tone({ f: 160, f2: 40, type: 'sawtooth', dur: 0.5, vol: 0.4, lp: 700 }); },
      ding: function () { tone({ f: 988, type: 'sine', dur: 0.18, vol: 0.2 }); tone({ f: 1318, type: 'sine', dur: 0.3, vol: 0.18, at: 0.1 }); },
      coin: function (n) { for (var i = 0; i < (n || 1); i++) tone({ f: 1500 + Math.random() * 1000, type: 'sine', dur: 0.09, vol: 0.1, at: i * 0.055 }); },
      warn: function () { if (!gate('warn', 700)) return; tone({ f: 740, type: 'sine', dur: 0.09, vol: 0.14 }); tone({ f: 740, type: 'sine', dur: 0.09, vol: 0.14, at: 0.14 }); },
      ice: function () { noise({ dur: 0.7, vol: 0.25, freq: 3500, q: 0.5, type: 'highpass' }); tone({ f: 1800, f2: 900, type: 'sine', dur: 0.4, vol: 0.06 }); },
      redOn: function () { if (!gate('red', 800)) return; tone({ f: 330, type: 'square', dur: 0.16, vol: 0.1, lp: 1500 }); },
      go: function () { tone({ f: 523, type: 'triangle', dur: 0.14, vol: 0.14 }); tone({ f: 784, type: 'triangle', dur: 0.2, vol: 0.14, at: 0.1 }); },
      horn: function () { [370, 466].forEach(function (f) { tone({ f: f, type: 'sawtooth', dur: 0.5, vol: 0.1, lp: 1500, atk: 0.02 }); }); },
      // the engine drone follows your speed; the tyres squeal a little when you brake hard
      engineStart: function () {
        if (!ctx || eng) return; var o1 = ctx.createOscillator(), o2 = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain();
        o1.type = 'sawtooth'; o2.type = 'square'; f.type = 'lowpass'; f.frequency.value = 400; g.gain.value = 0;
        o1.connect(f); o2.connect(f); f.connect(g); g.connect(master); o1.start(); o2.start(); eng = { o1: o1, o2: o2, f: f, g: g };
        var s = ctx.createBufferSource(), bp = ctx.createBiquadFilter(), sg = ctx.createGain(); s.buffer = noiseBuf(); s.loop = true; bp.type = 'bandpass'; bp.frequency.value = 2600; bp.Q.value = 7; sg.gain.value = 0;
        s.connect(bp); bp.connect(sg); sg.connect(master); s.start(); sq = { s: s, g: sg };
      },
      engineSet: function (v, braking) {
        if (!eng) return; var T = ctx.currentTime, fr = 40 + v * 3.2;
        eng.o1.frequency.setTargetAtTime(fr, T, 0.06); eng.o2.frequency.setTargetAtTime(fr * 0.5, T, 0.06);
        eng.f.frequency.setTargetAtTime(260 + v * 22, T, 0.06); eng.g.gain.setTargetAtTime(0.03 + Math.min(1, v / 22) * 0.05, T, 0.1);
        if (sq) sq.g.gain.setTargetAtTime(braking && v > 6 ? Math.min(0.06, v * 0.004) : 0, T, 0.05);
      },
      engineStop: function () { if (!eng) return; var e = eng, q = sq; eng = null; sq = null; var T = ctx.currentTime; e.g.gain.setTargetAtTime(0, T, 0.05); if (q) q.g.gain.setTargetAtTime(0, T, 0.05); setTimeout(function () { try { e.o1.stop(); e.o2.stop(); if (q) q.s.stop(); } catch (x) {} }, 400); }
    };
    return api;
  })();

  /* ================= styles ================= */
  var css =
    '.rn{position:fixed;inset:0;z-index:90;background:#070b16;color:#eef1f7;font-family:var(--font,system-ui,sans-serif);opacity:0;transition:opacity .22s;-webkit-user-select:none;user-select:none;overflow:hidden;touch-action:none}' +
    '.rn.on{opacity:1}.rn[hidden]{display:none}' +
    '.rn *{box-sizing:border-box;-webkit-tap-highlight-color:transparent}' +
    ':where(.rn) button{font:inherit;color:inherit;border:0;background:none;cursor:pointer;padding:0}' +
    '.rn-in{position:relative;max-width:440px;height:100%;margin:0 auto;display:flex;flex-direction:column}' +
    '.rn section{display:flex;flex-direction:column;flex:1;min-height:0}.rn section[hidden]{display:none}' +
    '.rn-head{display:flex;align-items:center;gap:10px;padding:calc(12px + env(safe-area-inset-top)) 14px 8px}' +
    '.rn-head h2{flex:1;margin:0;font-size:22px;font-weight:800;line-height:1.2;min-width:0}' +
    '.rn-ib{flex:none;width:44px;height:44px;border-radius:50%;display:grid;place-items:center;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.12)}' +
    '.rn-body{flex:1;overflow:auto;padding:4px 18px 12px;-webkit-overflow-scrolling:touch}' +
    '.rn-lead{margin:0 0 14px;color:#b7c2d8;font-size:15px;line-height:1.55}' +
    '.rn-how{list-style:none;margin:0 0 14px;padding:0;display:flex;flex-direction:column;gap:9px}' +
    '.rn-how li{display:flex;gap:12px;align-items:flex-start;padding:11px 13px;border-radius:14px;background:rgba(255,255,255,.06);font-size:14.5px;line-height:1.45}' +
    '.rn-how li b{flex:none;width:26px;height:26px;border-radius:50%;display:grid;place-items:center;background:#ffc43d;color:#3a2400;font-size:14px}' +
    '.rn-best{margin:0 0 12px;padding:10px 14px;border-radius:14px;background:rgba(255,196,61,.12);border:1px solid rgba(255,196,61,.3);font-size:14px;line-height:1.5}' +
    '.rn-note{margin:0;color:#93a0b8;font-size:12.5px;line-height:1.5}' +
    '.rn-foot{padding:10px 18px calc(16px + env(safe-area-inset-bottom))}' +
    '.rn-go{display:block;width:100%;padding:15px;border-radius:15px;text-align:center;font-weight:800;font-size:18px;background:#ffc43d;color:#3a2400;box-shadow:0 4px 0 #a86d05}' +
    '.rn-go.alt{background:rgba(255,255,255,.1);color:#fff;box-shadow:none;margin-top:10px}' +
    '.rn-go:active{transform:translateY(2px)}' +
    /* game */
    '.rn-game{direction:ltr;position:relative}' +
    '.rn-top{display:flex;align-items:center;gap:6px;padding:calc(8px + env(safe-area-inset-top)) 8px 6px;background:#0a0f1c;z-index:3;overflow:hidden}' +
    '.rn-st{flex:0 1 auto;min-width:46px;font-size:11px;color:#93a0b8;line-height:1.25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.rn-st b{display:block;font-size:19px;color:#fff;font-variant-numeric:tabular-nums}' +
    '.rn-st.mid{flex:1 1 0;text-align:center}.rn-st.mid b{color:#ffd58a}' +
    '.rn-top .rn-ib{width:38px;height:38px}' +
    '.rn-board{position:relative;flex:1;min-height:0;background:#7fb7e6}.rn-board canvas{position:absolute;inset:0;width:100%;height:100%;display:block}' +
    '.rn-banner{position:absolute;left:8px;right:8px;top:8px;text-align:center;pointer-events:none;z-index:2;font-weight:900;font-size:17px;padding:8px 12px;border-radius:12px;background:rgba(10,15,28,.82);border:2px solid #ffc43d;opacity:0;transform:translateY(-8px);transition:opacity .15s,transform .15s}' +
    '.rn-banner.on{opacity:1;transform:none}.rn-banner.bad{border-color:#ff4b55}.rn-banner.cold{border-color:#7db0ff}' +
    '.rn-cd{position:absolute;inset:0;display:grid;place-items:center;pointer-events:none;font-size:64px;font-weight:900;color:#fff;text-shadow:0 6px 30px rgba(0,0,0,.8)}' +
    '.rn-ctl{padding:10px 10px calc(12px + env(safe-area-inset-bottom));background:#0a0f1c;z-index:3}' +
    '.rn-b{position:relative;overflow:hidden;width:100%;height:92px;border-radius:22px;display:flex;align-items:center;justify-content:center;gap:14px;background:#3a0f14;border:2px solid #ff4b55;color:#ff8d94;box-shadow:0 5px 0 rgba(0,0,0,.45);touch-action:none;-webkit-touch-callout:none}' +
    '.rn-b::before{content:"";position:absolute;left:0;right:0;bottom:0;height:calc(var(--bp,0) * 100%);background:rgba(255,75,85,.5);pointer-events:none}' +
    '.rn-b.dn{background:#5a141b;transform:translateY(4px);box-shadow:0 1px 0 rgba(0,0,0,.45)}' +
    '.rn-b>*{position:relative}.rn-b span{font-weight:900;font-size:17px;letter-spacing:.05em}.rn-b svg{display:block}' +
    '.rn-hint{position:absolute;left:0;right:0;top:46%;display:flex;justify-content:center;align-items:center;gap:16px;pointer-events:none;z-index:2;font-weight:900;font-size:20px;color:#fff;text-shadow:0 2px 12px rgba(0,0,0,.85);opacity:0;transition:opacity .25s}.rn-hint.on{opacity:1}' +
    '.rn-hint i{font-style:normal;font-size:38px;line-height:1}.rn-hint i:first-child{animation:rnswl .9s ease-in-out infinite alternate}.rn-hint i:last-child{animation:rnswr .9s ease-in-out infinite alternate}' +
    '@keyframes rnswl{from{transform:translateX(0);opacity:1}to{transform:translateX(-12px);opacity:.35}}@keyframes rnswr{from{transform:translateX(0);opacity:1}to{transform:translateX(12px);opacity:.35}}' +
    '.rn-confirm{position:absolute;inset:0;z-index:20;background:rgba(3,5,10,.82);display:grid;place-items:center;padding:24px}.rn-confirm[hidden]{display:none}' +
    '.rn-confirm .box{background:#0f1629;border:1px solid rgba(255,255,255,.14);border-radius:20px;padding:20px;width:100%;max-width:340px}' +
    '.rn-confirm h3{margin:0 0 6px;font-size:20px}.rn-confirm p{margin:0 0 14px;color:#b7c2d8;font-size:14px;line-height:1.5}' +
    /* results */
    '.rn-res{padding:calc(16px + env(safe-area-inset-top)) 18px calc(16px + env(safe-area-inset-bottom));overflow:auto}' +
    '.rn-res h2{margin:6px 0 4px;font-size:30px;font-weight:900;text-align:center}.rn-res .sub{margin:0 0 16px;text-align:center;color:#b7c2d8;font-size:15px;line-height:1.5}' +
    '.rn-stats{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:0 0 12px}.rn-stats div{padding:12px;border-radius:14px;background:rgba(255,255,255,.07);text-align:center;font-size:12.5px;color:#93a0b8}' +
    '.rn-stats b{display:block;font-size:22px;color:#fff;font-variant-numeric:tabular-nums;margin-bottom:2px}.rn-stats .big{grid-column:1/3;background:rgba(255,196,61,.14);border:1px solid rgba(255,196,61,.35)}.rn-stats .big b{color:#ffd58a;font-size:28px}' +
    '.rn-bp{margin:0 0 12px;padding:11px 14px;border-radius:14px;background:rgba(255,255,255,.06);font-size:14px;line-height:1.5;text-align:center}.rn-bp.pos{background:rgba(70,200,120,.16);border:1px solid rgba(70,200,120,.4);color:#9ff0bf;font-weight:800}' +
    '.rn-newbest{display:inline-block;margin-inline-start:6px;padding:1px 8px;border-radius:99px;background:#ffc43d;color:#3a2400;font-size:11px;font-weight:900}' +
    'html.rnning,html.rnning body{overflow:hidden}';
  function addCss() { if (document.getElementById('rnCss')) return; var s = document.createElement('style'); s.id = 'rnCss'; s.textContent = css; document.head.appendChild(s); }

  var svgBack = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 6l-6 6 6 6"/></svg>';
  var svgX = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  function svgSound(off) { return '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5v5h3.6l4.4 3.8V5.7L7.6 9.5z"/>' + (off ? '<path d="M16 9.5l5 5M21 9.5l-5 5"/>' : '<path d="M15.6 9a4.2 4.2 0 0 1 0 6M18 6.6a7.6 7.6 0 0 1 0 10.8"/>') + '</svg>'; }
  var svgBrake = '<svg viewBox="0 0 76 64" width="46" height="38"><rect x="32" y="1" width="12" height="12" rx="3" fill="currentColor"/><rect x="3" y="11" width="70" height="48" rx="13" fill="currentColor"/><path d="M14 26h48M14 35h48M14 44h48" stroke="#3a0f14" stroke-width="3" stroke-linecap="round"/></svg>';

  /* ================= state ================= */
  var root = null, el = {}, G = null, raf = 0, timers = [], open_ = false;
  function later(fn, ms) { var id = setTimeout(fn, ms); timers.push(id); return id; }
  function clearTimers() { timers.forEach(clearTimeout); timers = []; }
  function best() { try { return JSON.parse(lsGet('bus16_run_best') || 'null') || { z: 0, fares: 0 }; } catch (e) { return { z: 0, fares: 0 }; } }
  function bpState() { try { var o = JSON.parse(lsGet('bus16_run_bp') || 'null'); return o && o.day === dayNum() ? o : { day: dayNum(), got: 0 }; } catch (e) { return { day: dayNum(), got: 0 }; } }
  function isDev() { var u = user(); return !!(u && u.dev); }

  function show(name) { ['lobby', 'game', 'res'].forEach(function (k) { el[k].hidden = k !== name; }); el.screen = name; }
  function build() {
    addCss();
    root = document.createElement('div'); root.id = 'runner'; root.className = 'rn'; root.hidden = true; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true');
    root.innerHTML = '<div class="rn-in"><section class="rn-lobby"></section><section class="rn-game"></section><section class="rn-res"></section><div class="rn-confirm" hidden></div></div>';
    document.body.appendChild(root);
    el.lobby = root.querySelector('.rn-lobby'); el.game = root.querySelector('.rn-game'); el.res = root.querySelector('.rn-res'); el.confirm = root.querySelector('.rn-confirm');
    addEventListener('keydown', onKey); addEventListener('keyup', onKeyUp);
    addEventListener('resize', function () { if (G) sizeCanvas(); });
    addEventListener('bus16:lang', function () { if (open_ && el.screen === 'lobby') renderLobby(); });
    document.addEventListener('visibilitychange', function () { if (document.hidden && G && G.phase === 'run' && el.confirm.hidden) askQuit(); });
  }

  /* ================= lobby ================= */
  function renderLobby() {
    var b = best(), dev = isDev();
    el.lobby.innerHTML = '<div class="rn-head"><button class="rn-ib" id="rnBack" aria-label="' + esc(t('rc.close')) + '">' + svgBack + '</button><h2>' + esc(t('rn.title')) + '</h2><button class="rn-ib" id="rnMute" aria-label="' + esc(t('rc.sound')) + '">' + svgSound(A.muted) + '</button></div>' +
      '<div class="rn-body"><p class="rn-lead">' + esc(t('rn.lead')) + '</p><ul class="rn-how"><li><b>1</b><span>' + esc(t('rn.how1')) + '</span></li><li><b>2</b><span>' + esc(t('rn.how2')) + '</span></li><li><b>3</b><span>' + esc(t('rn.how3')) + '</span></li><li><b>4</b><span>' + esc(t('rn.how4')) + '</span></li></ul>' +
      (b.z > 0 ? '<p class="rn-best">' + esc(t('rn.best')) + ': ' + ltr((b.z / 1000).toFixed(2) + ' ' + t('rn.km')) + ' · ' + ltr(money(b.fares) + ' ' + t('rn.lbp')) + '</p>' : '') +
      '<p class="rn-note">' + esc(dev ? t('rn.bp.test', { n: CFG.BP_DAILY_CAP }) : t('rn.bp.soon')) + '</p></div>' +
      '<div class="rn-foot"><button class="rn-go" id="rnStart">' + esc(t('rn.start')) + '</button></div>';
    el.lobby.querySelector('#rnBack').onclick = function () { A.ui(); close(); };
    var m = el.lobby.querySelector('#rnMute'); m.onclick = function () { A.init(); A.setMuted(!A.muted); m.innerHTML = svgSound(A.muted); };
    el.lobby.querySelector('#rnStart').onclick = function () { A.init(); start(); };
  }

  /* ================= game ================= */
  function start() {
    clearTimers(); var seed = (Math.random() * 4294967295) >>> 0;
    G = { s: C.create({ seed: seed }), phase: 'ready', t0: now(), last: now(), brake: false, shake: 0, flash: 0, floats: [], banner: null, shown: {}, lastLight: '', W: 0, H: 0, over: 0, redSeen: {}, ding: 0, fx: [], cr: null, hop: null, coast: 0, hintDone: false };
    renderGame(); show('game'); sizeCanvas(); document.documentElement.classList.add('rnning');
    cancelAnimationFrame(raf); raf = requestAnimationFrame(frame);
  }
  function renderGame() {
    el.game.innerHTML = '<div class="rn-top"><div class="rn-st"><span>' + esc(t('rn.kmh')) + '</span><b id="rnSpd">0</b></div><div class="rn-st mid"><span>' + esc(t('rn.fares')) + ' · ' + esc(t('rn.lbp')) + '</span><b id="rnFare">0</b></div><div class="rn-st"><span>' + esc(t('rn.km')) + '</span><b id="rnDist">0.00</b></div>' +
      '<button class="rn-ib" id="rnGMute" aria-label="' + esc(t('rc.sound')) + '">' + svgSound(A.muted) + '</button><button class="rn-ib" id="rnQuit" aria-label="' + esc(t('rc.quit.yes')) + '">' + svgX + '</button></div>' +
      '<div class="rn-board" id="rnBoard"><canvas id="rnCv"></canvas><div class="rn-banner" id="rnBanner"></div><div class="rn-cd" id="rnCd"></div><div class="rn-hint" id="rnHint"><i>\u2039</i><span>' + esc(t('rn.swipe')) + '</span><i>\u203A</i></div></div>' +
      '<div class="rn-ctl"><button class="rn-b" id="rnBrake" aria-label="' + esc(t('rn.brake')) + '">' + svgBrake + '<span>' + esc(t('rn.brake')) + '</span></button></div>';
    G.cv = el.game.querySelector('#rnCv'); G.cx = G.cv.getContext('2d');
    G.dom = { spd: el.game.querySelector('#rnSpd'), fare: el.game.querySelector('#rnFare'), dist: el.game.querySelector('#rnDist'), banner: el.game.querySelector('#rnBanner'), cd: el.game.querySelector('#rnCd'), hint: el.game.querySelector('#rnHint') };
    // the brake is a pedal: it works while you HOLD it. The window listens for the release, so sliding your thumb off it does not leave it stuck.
    var pedal = el.game.querySelector('#rnBrake'), pid = null; G.pedal = pedal;
    var rel = function (e) { if (e && e.pointerId !== pid) return; pid = null; pedal.classList.remove('dn'); window.removeEventListener('pointerup', rel); window.removeEventListener('pointercancel', rel); setBrake(false); };
    pedal.addEventListener('pointerdown', function (e) { e.preventDefault(); if (pid !== null) return; pid = e.pointerId; try { pedal.setPointerCapture(e.pointerId); } catch (x) {} pedal.classList.add('dn'); setBrake(true); window.addEventListener('pointerup', rel); window.addEventListener('pointercancel', rel); });
    pedal.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    el.game.querySelector('#rnQuit').onclick = askQuit;
    var gm = el.game.querySelector('#rnGMute'); gm.onclick = function () { A.setMuted(!A.muted); gm.innerHTML = svgSound(A.muted); };
    // steering is a swipe on the road: every 26 px sideways = one lane
    var sx = null, id = null, bd = el.game.querySelector('#rnBoard');
    bd.addEventListener('pointerdown', function (e) { sx = e.clientX; id = e.pointerId; try { bd.setPointerCapture(e.pointerId); } catch (x) {} });
    bd.addEventListener('pointermove', function (e) { if (sx == null || e.pointerId !== id) return; var d = e.clientX - sx; if (Math.abs(d) >= 26) { steer(d > 0 ? 1 : -1); sx = e.clientX; } });
    var endSw = function (e) { if (e.pointerId === id) sx = null; }; bd.addEventListener('pointerup', endSw); bd.addEventListener('pointercancel', endSw);
  }
  function sizeCanvas() {
    if (!G || !G.cv) return; var b = G.cv.parentNode, dpr = Math.min(2, window.devicePixelRatio || 1);
    G.W = b.clientWidth; G.H = b.clientHeight; G.cv.width = Math.round(G.W * dpr); G.cv.height = Math.round(G.H * dpr); G.dpr = dpr;
  }
  function steer(d) { if (!G || G.phase !== 'run' || G.s.over || !el.confirm.hidden) return; if (C.move(G.s, d)) { A.move(); G.hintDone = true; G.dom.hint.className = 'rn-hint'; } }
  function setBrake(on) { if (!G || G.s.over) return; G.brake = on; C.setBrake(G.s, on && G.phase === 'run' && el.confirm.hidden); }
  var keys = {};
  function onKey(e) {
    if (!open_) return;
    if (e.key === 'Escape') { if (el.screen === 'game') askQuit(); else if (el.screen === 'lobby') close(); return; }
    if (el.screen !== 'game' || !G) return;
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') { if (!e.repeat) steer(-1); e.preventDefault(); }
    else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') { if (!e.repeat) steer(1); e.preventDefault(); }
    else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S' || e.key === ' ') { if (!keys.b) { keys.b = true; setBrake(true); } e.preventDefault(); }
  }
  function onKeyUp(e) { if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S' || e.key === ' ') { keys.b = false; if (G) setBrake(false); } }

  function askQuit() {
    if (!G || G.phase === 'over' || G.phase === 'end') return; G.paused = true; C.setBrake(G.s, false);
    el.confirm.innerHTML = '<div class="box"><h3>' + esc(t('rn.quit')) + '</h3><p>' + esc(t('rn.quit.body')) + '</p><button class="rn-go alt" id="rnKeep" style="margin-top:0">' + esc(t('rn.quit.no')) + '</button><button class="rn-go" id="rnQuitYes" style="margin-top:10px;background:#ff4b55;color:#fff;box-shadow:0 4px 0 #9b1b24">' + esc(t('rn.quit.yes')) + '</button></div>';
    el.confirm.hidden = false;
    el.confirm.querySelector('#rnKeep').onclick = function () { el.confirm.hidden = true; if (G) { G.paused = false; G.last = now(); C.setBrake(G.s, G.brake); } };
    el.confirm.querySelector('#rnQuitYes').onclick = function () { el.confirm.hidden = true; var g = G; endGame(); finishRun(g, true); };
  }
  function endGame() { cancelAnimationFrame(raf); clearTimers(); A.engineStop(); G = null; keys.b = false; document.documentElement.classList.remove('rnning'); }

  /* ----- one frame ----- */
  function banner(text, kind, ms) { var b = G.dom.banner; b.textContent = text; b.className = 'rn-banner on' + (kind ? ' ' + kind : ''); G.bannerUntil = now() + (ms || 1800); }
  function frame() {
    if (!G) return; raf = requestAnimationFrame(frame);
    var tn = now(), dt = (tn - G.last) / 1000; G.last = tn; var s = G.s, dom = G.dom;
    if (G.phase === 'ready') {
      var left = 900 - (tn - G.t0); dom.cd.textContent = left > 0 ? t('rn.ready') : t('rn.go');
      if (!G.hintDone) dom.hint.className = 'rn-hint on';
      if (left <= -350) { G.phase = 'run'; dom.cd.textContent = ''; A.engineStart(); A.go(); if (G.brake) C.setBrake(s, true); banner(t('rn.tip'), '', 3200); G.hintUntil = tn + 3600; }
    } else if (G.phase === 'run' && !G.paused) {
      var ev = C.advance(s, dt); for (var i = 0; i < ev.length; i++) onEvent(ev[i]);
      if (G.banner !== false) lookAhead();
      dom.spd.textContent = Math.round(s.v * 3.6); dom.fare.textContent = money(s.fares); dom.dist.textContent = (s.z / 1000).toFixed(2);
      // speed bump coming: the speed number is green when it is slow enough, amber when you will get a jolt, red when the bus would crash
      var nb = null, bi; for (bi = 0; bi < s.obs.length; bi++) { var bo = s.obs[bi]; if (bo.type === 'bump' && !bo.hit && bo.z - s.z > -1 && bo.z - s.z < 130) { nb = bo; break; } }
      dom.spd.style.color = nb ? (s.v > CFG.BUMP_CRASH_V - 0.3 ? '#ff5a63' : s.v > CFG.BUMP_V ? '#ffc43d' : '#7ff0a8') : '';
      if (G.pedal) G.pedal.style.setProperty('--bp', s.bp.toFixed(2));
      A.engineSet(s.v, G.brake && s.v > 1);
      if (s.over) { G.phase = 'over'; G.overAt = tn; A.engineStop(); dom.spd.style.color = ''; if (G.pedal) G.pedal.style.setProperty('--bp', 0); var gg = G; later(function () { if (G === gg) { var g2 = G; endGame(); finishRun(g2, false); } }, G.cr && G.cr.why === 'bump' ? 2400 : 1500); }
    } else if (G.phase === 'over' && G.cr) {
      G.coast += G.cr.cv * Math.exp(-(tn - G.cr.t0) / 1000 * 2.4) * Math.min(dt, 0.05);   // the bus rolls on a little after a crash
    }
    if (G && G.hintUntil && tn > G.hintUntil) { dom.hint.className = 'rn-hint'; G.hintUntil = 0; G.hintDone = true; }
    if (G && G.bannerUntil && tn > G.bannerUntil) { dom.banner.className = 'rn-banner'; G.bannerUntil = 0; }
    if (G) render(tn);
  }

  // signs: warn the player once when a sign comes into view
  function lookAhead() {
    var s = G.s, i, o;
    for (i = 0; i < s.obs.length; i++) {
      o = s.obs[i]; if (o.sign == null || G.shown[o.id]) continue;
      if (o.sign - s.z < 95) {
        G.shown[o.id] = 1;
        var k = o.type; banner(t('rn.warn.' + k), k === 'ice' ? 'cold' : (k === 'stop' ? '' : 'bad'), 2200); if (k !== 'stop') A.warn(); else A.ui();
      }
      if (o.type === 'light') { var st = C.lightState(o, s.t); if (st === 'red' && o.z > s.z && o.z - s.z < 120 && !G.redSeen[o.id]) { G.redSeen[o.id] = 1; A.redOn(); } if (st === 'green' && G.redSeen[o.id] === 1 && o.z > s.z) { G.redSeen[o.id] = 2; if (o.z - s.z < 40 && s.v < 2) A.go(); } }
    }
  }
  function onEvent(e) {
    if (e.type === 'pothole') { A.pothole(); G.shake = 0.5; if (navigator.vibrate) try { navigator.vibrate(30); } catch (x) {} G.floats.push({ txt: t('rn.pothole'), t0: now(), c: '#ffd58a' }); }
    else if (e.type === 'bump') {
      if (e.crash) { G.cr = { why: 'bump', t0: now(), v: e.v, cv: e.v * 0.8, side: (G.s.seed & 1) ? 1 : -1 }; A.bump(true); G.shake = 1; }   // the crash event follows straight after
      else { A.bump(e.hard); G.shake = e.hard ? 0.9 : 0.25; if (e.hard) { G.hop = { t0: now(), amp: G.W * 0.082 * 0.3 }; G.floats.push({ txt: t('rn.bump'), t0: now(), c: '#ffd58a' }); } }
    }
    else if (e.type === 'ice') { A.ice(); banner(t('rn.onice'), 'cold', 1800); }
    else if (e.type === 'board') { A.ding(); A.coin(Math.min(8, e.n * 2)); G.floats.push({ txt: '+' + money(e.fare) + ' ' + t('rn.lbp'), t0: now(), c: '#9ff0bf', big: true }); }
    else if (e.type === 'missed') { G.floats.push({ txt: t('rn.missed1'), t0: now(), c: '#ff9aa0' }); }
    else if (e.type === 'crash') {
      if (e.why === 'bump') later(function () { A.crash(); }, 230); else { A.crash(); G.cr = { why: e.why, t0: now(), v: e.v, cv: e.v * 0.15, side: (G.s.seed & 1) ? 1 : -1 }; }
      G.shake = 1.2; G.flash = 1; banner(t('rn.r.' + e.why), 'bad', e.why === 'bump' ? 2300 : 1500); if (navigator.vibrate) try { navigator.vibrate([80, 40, 120]); } catch (x) {}
    }
  }

  /* ----- drawing: a view from behind the bus ----- */
  var K0 = 30, MAXD = 200;
  var CARS = ['#b11d2d', '#1d4fa0', '#2b2f36', '#c9ccd1', '#5b6b3a', '#7a4b2a'];
  function rr(c, x, y, w, h, r) { r = Math.max(0, Math.min(r, w / 2, h / 2)); c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  function hash(k) { var x = Math.imul(k | 0, 2654435761) >>> 0; x = (x ^ (x >>> 15)) >>> 0; return (Math.imul(x, 2246822519) >>> 0) / 4294967296; }

  function render(tn) {
    var c = G.cx, W = G.W, H = G.H, s = G.s; if (!W) return;
    c.setTransform(G.dpr, 0, 0, G.dpr, 0, 0);
    var hy = H * 0.32, by = H * 0.84, PM = W * 0.082, zr = s.z + G.coast - BL, T = s.t;
    var shake = reduce ? 0 : G.shake; G.shake = Math.max(0, G.shake - 0.04);
    var sxj = shake ? (Math.random() - 0.5) * 8 * shake : 0, syj = shake ? (Math.random() - 0.5) * 8 * shake : 0;
    c.save(); c.translate(sxj, syj);
    function P(dz) { return K0 / (K0 + Math.max(dz, -9)); }
    function gy(p) { return hy + (by - hy) * p; }
    function gx(xm, p) { return W / 2 + xm * PM * p; }
    function gq(x0, x1, d1, d2, fill) { var p1 = P(d1), p2 = P(d2); c.fillStyle = fill; c.beginPath(); c.moveTo(gx(x0, p1), gy(p1)); c.lineTo(gx(x1, p1), gy(p1)); c.lineTo(gx(x1, p2), gy(p2)); c.lineTo(gx(x0, p2), gy(p2)); c.closePath(); c.fill(); }
    function LX(l) { return (l - 1) * CFG.LANE_W; }

    // sky, mountains, ground
    var cold = s.onIce ? 1 : 0, sg = c.createLinearGradient(0, 0, 0, hy); sg.addColorStop(0, cold ? '#8fb0d4' : '#6aa8e0'); sg.addColorStop(1, '#e4f0fb'); c.fillStyle = sg; c.fillRect(-10, -10, W + 20, hy + 10);
    c.fillStyle = '#9db6cf'; c.beginPath(); c.moveTo(-10, hy); for (var mx = -10; mx <= W + 10; mx += 12) c.lineTo(mx, hy - 26 - 18 * Math.sin(mx * 0.013 + 1.2) - 10 * Math.sin(mx * 0.04)); c.lineTo(W + 10, hy); c.closePath(); c.fill();
    c.fillStyle = '#7f9ab0'; c.beginPath(); c.moveTo(-10, hy); for (mx = -10; mx <= W + 10; mx += 12) c.lineTo(mx, hy - 12 - 12 * Math.sin(mx * 0.021 + 3) - 6 * Math.sin(mx * 0.07)); c.lineTo(W + 10, hy); c.closePath(); c.fill();
    c.fillStyle = '#5f7d4a'; c.fillRect(-10, hy, W + 20, H - hy + 10);
    // road + shoulders
    gq(-7.6, -5.25, 0 - 9, MAXD * 3, '#8d8a7a'); gq(5.25, 7.6, 0 - 9, MAXD * 3, '#8d8a7a');
    gq(-5.25, 5.25, -9, MAXD * 3, '#3b404b');
    // far-away road is lighter (haze)
    // lane lines
    var k0 = Math.floor(zr / 8) - 1, k, dz;
    for (k = k0 + Math.ceil(MAXD / 8) + 2; k >= k0; k--) { dz = k * 8 - zr; if (dz + 3.5 < -9 || dz > MAXD) continue; gq(-1.78, -1.72, Math.max(dz, -9), dz + 3.5, '#f1f1ea'); gq(1.72, 1.78, Math.max(dz, -9), dz + 3.5, '#f1f1ea'); }
    gq(-5.18, -5.05, -9, MAXD * 3, '#f1f1ea'); gq(5.05, 5.18, -9, MAXD * 3, '#f1f1ea');
    // scenery on both sides (trees, houses)
    var sc0 = Math.floor(zr / 22), n;
    for (n = sc0 + Math.ceil(MAXD / 22) + 1; n >= sc0 - 1; n--) {
      dz = n * 22 - zr; if (dz < -9 || dz > MAXD) continue; var h1 = hash(n * 7 + 1), h2 = hash(n * 13 + 5), p = P(dz), yb = gy(p);
      // left: pines / rocks / wall ; right: houses and trees
      var xl = -9.5 - h2 * 5, hh = 3.5 + h1 * 3;
      c.fillStyle = '#4a3a2b'; c.fillRect(gx(xl, p) - 0.18 * PM * p, yb - 1.6 * PM * p, 0.36 * PM * p, 1.6 * PM * p);
      c.fillStyle = h1 < 0.5 ? '#2f5a34' : '#3b6b3a'; c.beginPath(); c.moveTo(gx(xl, p), yb - hh * PM * p); c.lineTo(gx(xl - 1.5, p), yb - 1.2 * PM * p); c.lineTo(gx(xl + 1.5, p), yb - 1.2 * PM * p); c.closePath(); c.fill();
      if (h2 < 0.6) { var bw = 6 + h1 * 3, bh = 5 + h2 * 9, bx = 9.5 + bw / 2 + h1 * 2; c.fillStyle = ['#d8c8a6', '#e3ddd0', '#c9b99a', '#b8b2a4'][Math.floor(h1 * 4)]; c.fillRect(gx(bx - bw / 2, p), yb - bh * PM * p, bw * PM * p, bh * PM * p); c.fillStyle = 'rgba(40,55,75,.75)';
        for (var wy = 1.2; wy < bh - 1; wy += 2.4) for (var wx = 0.8; wx < bw - 1; wx += 1.9) c.fillRect(gx(bx - bw / 2 + wx, p), yb - (wy + 1) * PM * p, 0.9 * PM * p, 1.1 * PM * p);
        c.fillStyle = '#a8553a'; c.fillRect(gx(bx - bw / 2, p) - 1, yb - (bh + 0.4) * PM * p, bw * PM * p + 2, 0.4 * PM * p); }
      else { c.fillStyle = '#4a3a2b'; c.fillRect(gx(10.5 + h1 * 3, p) - 0.2 * PM * p, yb - 1.8 * PM * p, 0.4 * PM * p, 1.8 * PM * p); c.fillStyle = '#3f7a3d'; c.beginPath(); c.arc(gx(10.5 + h1 * 3, p), yb - 3 * PM * p, 1.8 * PM * p, 0, 6.283); c.fill(); }
    }
    // the road's own things, far to near
    var list = s.obs.slice().sort(function (a, b) { return b.z - a.z; }), i, o;
    var lightsDrawn = [];
    for (i = 0; i < list.length; i++) {
      o = list[i]; var d1 = o.z - zr, d2 = o.z + o.len - zr;
      if (o.sign != null) drawSign(o, o.sign - zr);
      if (d2 < -9 || d1 > MAXD) continue;
      switch (o.type) {
        case 'pothole': { var p1 = P(Math.max(d1, -9)), p2 = P(Math.max(d2, -9)), cx = gx(LX(o.lane), (p1 + p2) / 2), cy = gy((p1 + p2) / 2); c.fillStyle = '#1d2027'; c.beginPath(); c.ellipse(cx, cy, 0.85 * PM * (p1 + p2) / 2, Math.max(1.5, (gy(p1) - gy(p2)) / 2), 0, 0, 6.283); c.fill(); c.strokeStyle = 'rgba(255,255,255,.14)'; c.lineWidth = 1; c.stroke(); break; }
        case 'bump': { gq(-5.18, 5.18, Math.max(d1, -9), d2, '#2b2b2b'); for (var bs = 0; bs < 10; bs++) gq(-5.18 + bs * 1.036, -5.18 + (bs + 0.5) * 1.036, Math.max(d1, -9), d2, '#f2c230'); break; }
        case 'ice': { var ia = c.createLinearGradient(0, gy(P(d2)), 0, gy(P(Math.max(d1, -9)))); ia.addColorStop(0, 'rgba(200,232,255,.78)'); ia.addColorStop(1, 'rgba(160,210,250,.7)'); gq(-5.18, 5.18, Math.max(d1, -9), d2, ia); for (var q = 0; q < 6; q++) { var zz = d1 + 6 + q * 8.5 + (q % 2) * 2; if (zz > -9 && zz < d2) gq(-4 + (q * 1.7) % 7, -3.2 + (q * 1.7) % 7, zz, zz + 1.8, 'rgba(255,255,255,.55)'); } break; }
        case 'zebra': { for (var zb = -5; zb < 5; zb += 1.1) gq(zb, zb + 0.6, Math.max(d1, -9), d2, '#f4f4ee'); break; }
        case 'light': { drawLight(o, d1, d2, PM, gx, gy, P); lightsDrawn.push(o); break; }
        case 'stop': { drawStop(o, d1, d2, PM, gx, gy, P); break; }
      }
    }
    // vehicles and barriers (they stand up), far to near
    for (i = 0; i < list.length; i++) {
      o = list[i]; if (o.type !== 'car' && o.type !== 'taxi' && o.type !== 'barrier') continue; var dr = o.z - zr; if (o.z + o.len - zr < -9 || dr > MAXD) continue;
      var pp = P(Math.max(dr, -9)), xx = gx(LX(o.lane), pp), yy = gy(pp);
      if (o.type === 'barrier') drawBarrier(c, xx, yy, pp, PM, o, tn, function (extra) { var pe = P(Math.max(dr - extra, -9)); return { x: gx(LX(o.lane), pe), y: gy(pe), p: pe }; });
      else drawCar(c, xx, yy, pp, PM, o, T);
    }
    // pedestrians on crossings
    for (i = 0; i < list.length; i++) { o = list[i]; if (o.type !== 'zebra') continue; var zc = o.z + o.len / 2 - zr; if (zc < -9 || zc > MAXD) continue; for (var pi = 0; pi < o.peds.length; pi++) { var pd = o.peds[pi], px = C.pedX(o, pd, T), moving = o.tStart >= 0 && C.pedOnRoad(px), pz = P(zc); drawPed(c, gx(px * CFG.LANE_W - CFG.LANE_W, pz), gy(pz), pz, PM, pd, moving ? T : 0, o.dir); } }
    // haze at the horizon so things appear gradually
    var hz = c.createLinearGradient(0, hy - 2, 0, hy + (by - hy) * 0.22); hz.addColorStop(0, 'rgba(228,240,251,1)'); hz.addColorStop(1, 'rgba(228,240,251,0)'); c.fillStyle = hz; c.fillRect(-10, hy - 2, W + 20, (by - hy) * 0.22 + 2);

    // my bus
    var bxm = (s.x - 1) * CFG.LANE_W, bcx = gx(bxm, 1), tilt = (s.lane - s.x) * 0.07, jolt = shake ? -Math.abs(Math.sin(tn * 0.05)) * 3 * shake : 0;
    var fx = busFx(tn, PM, s, bcx, by);
    drawMyBus(c, bcx, by + jolt, PM, tilt + fx.tilt, s.bp > 0.08 && !s.over, tn, s, fx.lift, fx.haz);
    drawFx(c, tn);
    // boarding progress
    var stp = null; for (i = 0; i < list.length; i++) if (list[i].type === 'stop' && !list[i].done && list[i].prog > 0 && s.z > list[i].z && s.z < list[i].z + list[i].len) stp = list[i];
    if (stp) { var bwid = 130, bx0 = W / 2 - bwid / 2, byy = by - 128; c.fillStyle = 'rgba(10,15,28,.85)'; rr(c, bx0 - 8, byy - 8, bwid + 16, 30, 10); c.fill(); c.fillStyle = '#ffc43d'; rr(c, bx0, byy, bwid * Math.min(1, stp.prog), 14, 7); c.fill(); c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = 2; rr(c, bx0, byy, bwid, 14, 7); c.stroke(); }
    c.restore();
    // floating texts
    for (i = G.floats.length - 1; i >= 0; i--) { var f = G.floats[i], age = (tn - f.t0) / 1300; if (age >= 1) { G.floats.splice(i, 1); continue; } c.globalAlpha = 1 - age * age; c.fillStyle = f.c; c.font = '900 ' + (f.big ? 24 : 17) + 'px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.shadowColor = 'rgba(0,0,0,.7)'; c.shadowBlur = 6; c.fillText(f.txt, W / 2, by - 150 - age * 50 - i * 22); c.shadowBlur = 0; c.globalAlpha = 1; }
    // crash flash
    if (G.flash > 0) { c.fillStyle = 'rgba(255,60,60,' + (0.45 * G.flash) + ')'; c.fillRect(0, 0, W, H); G.flash = Math.max(0, G.flash - 0.03); }
    if (s.onIce) { c.fillStyle = 'rgba(170,215,255,.14)'; c.fillRect(0, 0, W, H); }
  }

  // what happens to my bus when it jolts or crashes: a hop over a hard bump; a fast bump = it flies, bangs down, sparks and dust, rocks, then sits with its hazard lights on
  function busFx(tn, PM, s, cx, by) {
    var fx = { lift: 0, tilt: 0, haz: false }, w = 2.3 * PM, k;
    if (G.hop) { var u = (tn - G.hop.t0) / 330; if (u >= 1) G.hop = null; else if (!reduce) fx.lift = G.hop.amp * 4 * u * (1 - u); }
    var cr = G.cr; if (!cr) return fx;
    var a = (tn - cr.t0) / 1000, side = cr.side;
    fx.haz = a > 0.6 && Math.floor(a * 2.5) % 2 === 0;
    if (cr.why === 'bump') {
      var T1 = 0.62, T2 = 0.34, H1 = (0.5 + 0.9 * Math.min(1, cr.v / 21)) * PM, u1;
      if (!reduce) {
        if (a < T1) { u1 = a / T1; fx.lift = Math.max(fx.lift, H1 * 4 * u1 * (1 - u1)); }
        else if (a < T1 + T2) { u1 = (a - T1) / T2; fx.lift = Math.max(fx.lift, H1 * 0.32 * 4 * u1 * (1 - u1)); }
        fx.tilt = side * (0.22 * Math.sin(a * 11) * Math.exp(-a * 1.5) + 0.05 * (1 - Math.exp(-a * 4)));
        if (a < 0.62) for (k = 0; k < 2; k++) G.fx.push({ k: 's', x: cx + (Math.random() - 0.5) * w * 0.8, y: by - 4, vx: (Math.random() - 0.5) * 220, vy: -50 - Math.random() * 140, t0: tn, life: 0.5 });
      } else fx.tilt = side * 0.05;
      if (a >= T1 && !cr.l1) { cr.l1 = 1; G.shake = 1; A.bump(true); dust(cx, by, w, tn, 7); }
      if (a >= T1 + T2 && !cr.l2) { cr.l2 = 1; G.shake = 0.5; A.bump(false); dust(cx, by, w, tn, 4); }
    } else {
      fx.tilt = reduce ? 0 : side * 0.09 * Math.sin(a * 14) * Math.exp(-a * 3);
      if (!cr.l1) { cr.l1 = 1; dust(cx, by, w, tn, 6); }
    }
    return fx;
  }
  function dust(cx, by, w, tn, n) { for (var k = 0; k < n; k++) G.fx.push({ k: 'd', x: cx + (Math.random() - 0.5) * w * 1.3, y: by - 3, r: w * (0.12 + Math.random() * 0.14), t0: tn, life: 0.9 + Math.random() * 0.4 }); }
  function drawFx(c, tn) {
    for (var i = G.fx.length - 1; i >= 0; i--) {
      var f = G.fx[i], a = (tn - f.t0) / 1000; if (a >= f.life) { G.fx.splice(i, 1); continue; } var q = a / f.life;
      if (f.k === 's') { c.fillStyle = q < 0.4 ? '#fff3b0' : '#ff9a2e'; c.globalAlpha = 1 - q; c.fillRect(f.x + f.vx * a, f.y + f.vy * a + 420 * a * a, 3, 3); }
      else { c.fillStyle = '#cfc7b8'; c.globalAlpha = 0.5 * (1 - q); c.beginPath(); c.arc(f.x, f.y - 26 * a, f.r + 46 * a, 0, 6.283); c.fill(); }
      c.globalAlpha = 1;
    }
  }
  function drawMyBus(c, cx, yb, PM, tilt, braking, tn, s, lift, haz) {
    var w = 2.3 * PM, h = 3.1 * PM, x = -w / 2; lift = lift || 0;
    c.save(); c.translate(cx, yb);
    c.fillStyle = 'rgba(0,0,0,' + (0.3 * (1 - Math.min(0.6, lift / h))) + ')'; c.beginPath(); c.ellipse(0, 0, w * (0.62 - Math.min(0.15, lift / h * 0.3)), h * 0.07, 0, 0, 6.283); c.fill();
    c.translate(0, -lift); c.rotate(tilt);
    // wheels
    c.fillStyle = '#15171c'; rr(c, x + w * 0.04, -h * 0.16, w * 0.2, h * 0.16, 3); c.fill(); rr(c, x + w * 0.76, -h * 0.16, w * 0.2, h * 0.16, 3); c.fill();
    // body
    c.fillStyle = '#f2f4f7'; rr(c, x, -h, w, h * 0.9, w * 0.1); c.fill();
    c.fillStyle = '#d7dbe2'; rr(c, x, -h * 0.62, w, h * 0.04, 2); c.fill();
    // rear window
    c.fillStyle = '#1c2432'; rr(c, x + w * 0.1, -h * 0.93, w * 0.8, h * 0.3, w * 0.06); c.fill(); c.fillStyle = 'rgba(255,255,255,.14)'; c.beginPath(); c.moveTo(x + w * 0.18, -h * 0.9); c.lineTo(x + w * 0.4, -h * 0.9); c.lineTo(x + w * 0.28, -h * 0.66); c.lineTo(x + w * 0.14, -h * 0.66); c.fill();
    // route number plate + black band
    c.fillStyle = '#ffc43d'; rr(c, -w * 0.17, -h * 0.5, w * 0.34, h * 0.14, 3); c.fill(); c.fillStyle = '#111'; c.font = '900 ' + Math.round(h * 0.11) + 'px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('16', 0, -h * 0.43);
    // lights
    var on = braking || haz; c.fillStyle = haz ? '#ffb020' : on ? '#ff2a36' : '#9c1d26'; if (on) { c.shadowColor = haz ? '#ffb020' : '#ff2a36'; c.shadowBlur = 16; } rr(c, x + w * 0.04, -h * 0.34, w * 0.2, h * 0.1, 3); c.fill(); rr(c, x + w * 0.76, -h * 0.34, w * 0.2, h * 0.1, 3); c.fill(); c.shadowBlur = 0;
    // bumper
    c.fillStyle = '#2a2d34'; rr(c, x + w * 0.02, -h * 0.2, w * 0.96, h * 0.1, 3); c.fill();
    c.restore();
  }
  function drawCar(c, xx, yy, p, PM, o, T) {
    var w = 1.9 * PM * p, h = 1.6 * PM * p, x = xx - w / 2, y = yy - h, col = o.type === 'taxi' ? '#f1f1ec' : CARS[o.tone % CARS.length];
    c.fillStyle = 'rgba(0,0,0,.28)'; c.beginPath(); c.ellipse(xx, yy, w * 0.6, h * 0.1, 0, 0, 6.283); c.fill();
    c.fillStyle = '#14161b'; rr(c, x + w * 0.04, yy - h * 0.16, w * 0.18, h * 0.16, 2); c.fill(); rr(c, x + w * 0.78, yy - h * 0.16, w * 0.18, h * 0.16, 2); c.fill();
    c.fillStyle = col; rr(c, x, y + h * 0.38, w, h * 0.5, w * 0.1); c.fill();
    c.fillStyle = col; rr(c, x + w * 0.12, y, w * 0.76, h * 0.5, w * 0.12); c.fill(); c.fillStyle = 'rgba(0,0,0,.12)'; rr(c, x + w * 0.12, y, w * 0.76, h * 0.5, w * 0.12); c.fill();
    c.fillStyle = '#202938'; rr(c, x + w * 0.2, y + h * 0.07, w * 0.6, h * 0.3, w * 0.07); c.fill();
    var amber = o.type === 'taxi' && Math.floor(T * 2.5) % 2 === 0, hazard = o.type === 'car' && o.tone % 2 === 0 && Math.floor(T * 2.5) % 2 === 0;
    c.fillStyle = (amber || hazard) ? '#ffb020' : '#a3202a'; if (amber || hazard) { c.shadowColor = '#ffb020'; c.shadowBlur = 10 * p; } rr(c, x + w * 0.04, y + h * 0.5, w * 0.2, h * 0.1, 2); c.fill(); rr(c, x + w * 0.76, y + h * 0.5, w * 0.2, h * 0.1, 2); c.fill(); c.shadowBlur = 0;
    c.fillStyle = o.type === 'taxi' ? '#c4222d' : '#eee'; rr(c, xx - w * 0.14, y + h * 0.66, w * 0.28, h * 0.1, 1); c.fill();            // service taxis carry red plates
    c.fillStyle = '#23262d'; rr(c, x + w * 0.02, y + h * 0.82, w * 0.96, h * 0.1, 2); c.fill();
    if (o.type === 'taxi') { c.fillStyle = '#ffc43d'; rr(c, xx - w * 0.16, y - h * 0.1, w * 0.32, h * 0.12, 2); c.fill(); }
  }
  function drawBarrier(c, xx, yy, p, PM, o, tn, at) {
    var w = 3 * PM * p, h = 1.05 * PM * p, x = xx - w / 2;
    if (o.cones) for (var q = 1; q <= 3; q++) { var a = at(q * 3.2), cw = 0.5 * PM * a.p, ch = 0.75 * PM * a.p; c.fillStyle = '#f26a1b'; c.beginPath(); c.moveTo(a.x, a.y - ch); c.lineTo(a.x - cw / 2, a.y); c.lineTo(a.x + cw / 2, a.y); c.closePath(); c.fill(); c.fillStyle = '#fff'; c.fillRect(a.x - cw * 0.3, a.y - ch * 0.55, cw * 0.6, ch * 0.16); }
    c.fillStyle = 'rgba(0,0,0,.28)'; c.beginPath(); c.ellipse(xx, yy, w * 0.55, h * 0.12, 0, 0, 6.283); c.fill();
    c.fillStyle = '#b9b8b0'; c.beginPath(); c.moveTo(x, yy); c.lineTo(x + w * 0.07, yy - h * 0.55); c.lineTo(x + w * 0.2, yy - h); c.lineTo(x + w * 0.8, yy - h); c.lineTo(x + w * 0.93, yy - h * 0.55); c.lineTo(x + w, yy); c.closePath(); c.fill();
    c.fillStyle = '#d63a3a'; c.fillRect(x + w * 0.2, yy - h, w * 0.6, h * 0.2); c.fillStyle = '#fff'; for (var s2 = 0; s2 < 5; s2++) c.fillRect(x + w * (0.2 + s2 * 0.12), yy - h, w * 0.06, h * 0.2);
    c.fillStyle = 'rgba(0,0,0,.15)'; c.fillRect(x + w * 0.07, yy - h * 0.1, w * 0.86, h * 0.1);
  }
  function drawPed(c, x, yb, p, PM, pd, T, dir) {
    var sc = pd.kid ? 0.68 : 1, H = 1.75 * PM * p * sc, wd = 0.5 * PM * p * sc, sw = Math.sin(T * 9 + (pd.x0 * 3)) * 0.14 * PM * p * sc, cols = ['#c44536', '#2b6cb0', '#6b8e23', '#8a4fb0'];
    c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(x, yb, wd * 0.8, wd * 0.2, 0, 0, 6.283); c.fill();
    c.fillStyle = '#2a2f3a'; c.fillRect(x - wd * 0.3 + sw, yb - H * 0.46, wd * 0.24, H * 0.46); c.fillRect(x + wd * 0.06 - sw, yb - H * 0.46, wd * 0.24, H * 0.46);
    c.fillStyle = cols[Math.floor(Math.abs(pd.x0) * 7) % 4]; rr(c, x - wd * 0.5, yb - H * 0.82, wd, H * 0.4, wd * 0.2); c.fill();
    c.fillStyle = '#e0b48f'; c.beginPath(); c.arc(x, yb - H * 0.9, H * 0.1, 0, 6.283); c.fill();
  }
  function drawSign(o, dz) {
    var c = G.cx, W = G.W, H = G.H, hy = H * 0.32, by = H * 0.84, PM = W * 0.082; if (dz < -9 || dz > MAXD) return; var p = K0 / (K0 + Math.max(dz, -9)), x = W / 2 + 6.5 * PM * p, yb = hy + (by - hy) * p, hgt = 2.9 * PM * p, sz = 1.5 * PM * p;
    c.fillStyle = '#8a8d94'; c.fillRect(x - 0.05 * PM * p, yb - hgt, 0.1 * PM * p, hgt);
    var cy = yb - hgt - sz * 0.45, k = o.type;
    if (k === 'stop' || k === 'zebra') { c.fillStyle = '#1c5db8'; rr(c, x - sz / 2, cy - sz / 2, sz, sz, sz * 0.1); c.fill(); c.fillStyle = '#fff'; if (k === 'stop') { c.font = '900 ' + Math.max(6, sz * 0.34) + 'px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('BUS', x, cy); } else { c.beginPath(); c.arc(x, cy - sz * 0.25, sz * 0.09, 0, 6.283); c.fill(); c.fillRect(x - sz * 0.06, cy - sz * 0.15, sz * 0.12, sz * 0.3); c.fillRect(x - sz * 0.2, cy + sz * 0.12, sz * 0.12, sz * 0.22); c.fillRect(x + sz * 0.05, cy + sz * 0.12, sz * 0.12, sz * 0.22); } return; }
    c.fillStyle = '#fff'; c.strokeStyle = '#d6232a'; c.lineWidth = Math.max(2, sz * 0.12); c.beginPath(); c.moveTo(x, cy - sz * 0.55); c.lineTo(x + sz * 0.62, cy + sz * 0.45); c.lineTo(x - sz * 0.62, cy + sz * 0.45); c.closePath(); c.fill(); c.stroke();
    c.strokeStyle = '#111'; c.fillStyle = '#111'; c.lineWidth = Math.max(1, sz * 0.06);
    if (k === 'ice') { c.strokeStyle = '#2a7bd6'; for (var a = 0; a < 3; a++) { c.beginPath(); c.moveTo(x + Math.cos(a * 1.047) * sz * 0.22, cy + sz * 0.1 + Math.sin(a * 1.047) * sz * 0.22); c.lineTo(x - Math.cos(a * 1.047) * sz * 0.22, cy + sz * 0.1 - Math.sin(a * 1.047) * sz * 0.22); c.stroke(); } }
    else if (k === 'bump') { c.beginPath(); c.arc(x, cy + sz * 0.3, sz * 0.2, Math.PI, 0); c.stroke(); c.beginPath(); c.moveTo(x - sz * 0.35, cy + sz * 0.3); c.lineTo(x + sz * 0.35, cy + sz * 0.3); c.stroke(); }
    else if (k === 'light') { [['#d6232a', -0.18], ['#f2c230', 0.02], ['#2fa84f', 0.22]].forEach(function (L) { c.fillStyle = L[0]; c.beginPath(); c.arc(x, cy + sz * 0.12 + L[1] * sz * 0.9 - sz * 0.05, sz * 0.07, 0, 6.283); c.fill(); }); }
  }
  function drawLight(o, d1, d2, PM, gx, gy, P) {
    var c = G.cx, W = G.W, s = G.s, st = C.lightState(o, s.t), p = P(Math.max(d1, -9));
    // stop line
    var gqq = function (x0, x1, a, b, f) { var p1 = P(a), p2 = P(b); c.fillStyle = f; c.beginPath(); c.moveTo(gx(x0, p1), gy(p1)); c.lineTo(gx(x1, p1), gy(p1)); c.lineTo(gx(x1, p2), gy(p2)); c.lineTo(gx(x0, p2), gy(p2)); c.closePath(); c.fill(); };
    gqq(-5.18, 5.18, Math.max(d1 - 0.5, -9), Math.max(d1 - 0.1, -9) + 0.0001, '#f4f4ee');
    // the street that crosses: lighter patch, and cars when it is red for you
    if (d2 > -9) { gqq(-60, 60, Math.max(d1, -9), d2, '#3b404b'); gqq(-60, 60, Math.max(d1, -9), Math.max(d1, -9) + 0.4, '#8d8a7a'); gqq(-60, 60, d2 - 0.4, d2, '#8d8a7a'); }
    if (st !== 'green') {
      for (var q = 0; q < 3; q++) { var dir = q % 2 ? -1 : 1, xm = ((s.t * 9 * dir + q * 17 + 40) % 44) - 22, dz = d1 + 4 + q * 4.2, pz = P(Math.max(dz, -9)); if (dz < -9) continue; var cw = 4.4 * PM * pz, ch = 1.5 * PM * pz, cx = gx(xm, pz), cy = gy(pz);
        c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(cx, cy, cw * 0.55, ch * 0.12, 0, 0, 6.283); c.fill(); c.fillStyle = CARS[(q + 1) % 6]; rr(c, cx - cw / 2, cy - ch * 0.7, cw, ch * 0.6, ch * 0.15); c.fill(); c.fillStyle = '#202938'; rr(c, cx - cw * 0.25, cy - ch, cw * 0.5, ch * 0.32, ch * 0.1); c.fill(); c.fillStyle = '#14161b'; c.beginPath(); c.arc(cx - cw * 0.3, cy - ch * 0.1, ch * 0.18, 0, 6.283); c.arc(cx + cw * 0.3, cy - ch * 0.1, ch * 0.18, 0, 6.283); c.fill(); }
    }
    // poles with the lamps
    [-6.3, 6.3].forEach(function (xm) {
      var x = gx(xm, p), yb = gy(p), hgt = 4.4 * PM * p, bw = 0.8 * PM * p, bh = 2.2 * PM * p;
      c.fillStyle = '#4a4e57'; c.fillRect(x - 0.06 * PM * p, yb - hgt, 0.12 * PM * p, hgt); c.fillStyle = '#14161b'; rr(c, x - bw / 2, yb - hgt - bh * 0.7, bw, bh, bw * 0.2); c.fill();
      var cols = [['red', '#ff2a36', '#3b1115'], ['yellow', '#ffc43d', '#3b3011'], ['green', '#35d06a', '#10331c']];
      cols.forEach(function (L, i) { var on = st === L[0]; c.fillStyle = on ? L[1] : L[2]; if (on) { c.shadowColor = L[1]; c.shadowBlur = 14 * p; } c.beginPath(); c.arc(x, yb - hgt - bh * 0.7 + bh * (0.2 + i * 0.3), bw * 0.3, 0, 6.283); c.fill(); c.shadowBlur = 0; });
    });
  }
  function drawStop(o, d1, d2, PM, gx, gy, P) {
    var c = G.cx, s = G.s, p1 = P(Math.max(d1, -9)), p2 = P(Math.max(d2, -9)), gqq = function (x0, x1, a, b, f) { var q1 = P(a), q2 = P(b); c.fillStyle = f; c.beginPath(); c.moveTo(gx(x0, q1), gy(q1)); c.lineTo(gx(x1, q1), gy(q1)); c.lineTo(gx(x1, q2), gy(q2)); c.lineTo(gx(x0, q2), gy(q2)); c.closePath(); c.fill(); };
    // the bay marked on the right lane
    gqq(3.9, 5.18, Math.max(d1, -9), d2, 'rgba(255,196,61,.22)');
    for (var k = 0; k < o.len; k += 4) { var a = d1 + k; if (a + 2 < -9) continue; gqq(3.95, 4.2, Math.max(a, -9), a + 2, '#f2c230'); }
    // shelter + people
    var mid = (d1 + d2) / 2 + 4, p = P(Math.max(mid, -9)), x = gx(7.6, p), yb = gy(p);
    if (mid > -9) {
      c.fillStyle = 'rgba(150,190,220,.45)'; c.fillRect(x - 2.2 * PM * p, yb - 2.6 * PM * p, 4.4 * PM * p, 2.6 * PM * p); c.fillStyle = '#2f343d'; c.fillRect(x - 2.4 * PM * p, yb - 2.8 * PM * p, 4.8 * PM * p, 0.3 * PM * p); c.fillRect(x - 2.4 * PM * p, yb - 2.8 * PM * p, 0.2 * PM * p, 2.8 * PM * p); c.fillRect(x + 2.2 * PM * p, yb - 2.8 * PM * p, 0.2 * PM * p, 2.8 * PM * p);
      if (!o.done) for (var i = 0; i < o.fares.length; i++) { var lerp = Math.min(1, o.prog), px = gx(6.6 - i * 0.9 - lerp * (1.6), p); drawPed(c, px, yb + 2, p, PM, { x0: i * 1.3 + 0.2, kid: false }, 0, 0); }
    }
  }

  /* ================= results ================= */
  function finishRun(g, quit) {
    var s = g.s, km = s.z / 1000, b = best(), isBest = s.z > b.z + 1;
    if (isBest) lsSet('bus16_run_best', JSON.stringify({ z: Math.round(s.z), fares: s.fares }));
    // BP: only in test mode (kept on this phone), 1 BP per 250 m and per passenger, 30 a day at most
    var dev = isDev(), reward = C.bpReward(s), bpLine = '', pos = false;
    if (dev && !quit) {
      var st = bpState(), give = Math.max(0, Math.min(reward, CFG.BP_DAILY_CAP - st.got));
      if (give > 0 && window.bus16DevAddPoints) { st.got += give; lsSet('bus16_run_bp', JSON.stringify(st)); Promise.resolve(window.bus16DevAddPoints(give)); bpLine = t('rn.bp.got', { n: give }) + (st.got >= CFG.BP_DAILY_CAP ? ' · ' + t('rn.bp.cap', { n: CFG.BP_DAILY_CAP }) : ''); pos = true; }
      else bpLine = t('rn.bp.cap', { n: CFG.BP_DAILY_CAP });
    } else if (!dev) bpLine = t('rn.bp.soon');
    var why = quit ? t('rn.ended') : t('rn.r.' + s.reason);
    el.res.className = 'rn-res';
    el.res.innerHTML = '<h2>' + esc(quit ? t('rn.ended') : t('rn.over')) + (isBest ? '<span class="rn-newbest">' + esc(t('rn.newbest')) + '</span>' : '') + '</h2><p class="sub">' + esc(quit ? '' : why) + '</p>' +
      '<div class="rn-stats"><div class="big"><b>' + ltr(money(s.fares) + ' ' + t('rn.lbp')) + '</b>' + esc(t('rn.fares')) + '</div><div><b>' + ltr(km.toFixed(2) + ' ' + t('rn.km')) + '</b>' + esc(t('rn.dist')) + '</div><div><b>' + s.pax + '</b>' + esc(t('rn.pax')) + '</div><div><b>' + s.missed + '</b>' + esc(t('rn.missed')) + '</div><div><b>' + Math.round(s.vmax * 3.6) + '</b>' + esc(t('rn.top')) + '</div></div>' +
      (bpLine ? '<p class="rn-bp' + (pos ? ' pos' : '') + '">' + esc(bpLine) + '</p>' : '') +
      '<div style="margin-top:auto;padding-top:6px"><button class="rn-go" id="rnAgain">' + esc(t('rn.again')) + '</button><button class="rn-go alt" id="rnMenu">' + esc(t('rc.menu')) + '</button></div>';
    show('res'); document.documentElement.classList.remove('rnning'); if (!quit) { if (s.pax > 0) A.coin(5); }
    el.res.querySelector('#rnAgain').onclick = function () { A.init(); start(); };
    el.res.querySelector('#rnMenu').onclick = function () { show('lobby'); renderLobby(); };
  }

  /* ================= open / close ================= */
  function open() {
    if (!root) build(); A.init(); clearTimers(); open_ = true;
    root.hidden = false; void root.offsetWidth; root.classList.add('on'); document.documentElement.classList.add('rnning');
    show('lobby'); renderLobby();
  }
  function close() {
    if (!root) return; open_ = false; endGame(); clearTimers(); root.classList.remove('on');
    setTimeout(function () { if (!open_) root.hidden = true; }, 230);
  }
  window.bus16Run = { open: open, close: close, _state: function () { return G && G.s; }, _G: function () { return G; } };
})();
