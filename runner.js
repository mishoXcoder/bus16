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
  function trimN(x, d) { return String(parseFloat(x.toFixed(d))); }
  // 250000 -> 250k, 12500 -> 12.5k, 2400000 -> 2.4M
  function money(n) { n = Math.round(n); if (n >= 999500) { var m = n / 1e6; return trimN(m, m >= 100 ? 0 : m >= 10 ? 1 : 2) + t('rn.m'); } if (n >= 1000) { var k = n / 1000; return trimN(k, k >= 100 ? 0 : 1) + t('rn.k'); } return String(n); }
  function fmtKm(z) { return trimN(z / 1000, 2); }
  function dayNum() {
    try { var p = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Beirut', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date()).reduce(function (o, x) { o[x.type] = x.value; return o; }, {}); return Date.UTC(+p.year, +p.month - 1, +p.day) / 86400000; } catch (e) { return Math.floor(Date.now() / 86400000); }
  }

  /* ================= sound (all generated) =================
     The engine is a diesel engine made in code (a 4-cylinder firing pattern that speeds up with the revs, with gear changes), the music is a loop made in code.
     To use a recording of the real Rosa instead, put an mp3 (about 10 s of the engine idling, steady) in the site and set window.BUS16_ENGINE_URL = 'engine.mp3'. */
  var A = (function () {
    var ctx = null, master, sfx, engBus, mus, muted = lsGet('bus16_run_mute') === '1', eng = null, nbuf = null, ebuf = null, esample = null, last = {}, mu = null;
    function init() {
      if (!ctx) {
        var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false;
        ctx = new AC(); master = ctx.createGain(); master.gain.value = muted ? 0 : 0.85;
        var comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 6; master.connect(comp); comp.connect(ctx.destination);
        sfx = ctx.createGain(); sfx.connect(master); engBus = ctx.createGain(); engBus.gain.value = 0.5; engBus.connect(master); mus = ctx.createGain(); mus.gain.value = 0; mus.connect(master);
        if (window.BUS16_ENGINE_URL) { try { fetch(window.BUS16_ENGINE_URL).then(function (r) { return r.arrayBuffer(); }).then(function (b) { ctx.decodeAudioData(b, function (d) { esample = d; }, function () {}); }).catch(function () {}); } catch (e) {} }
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
      out.connect(g); g.connect(o.to || sfx); os.start(at); os.stop(at + o.dur + 0.05);
    }
    function noiseBuf() { if (!nbuf) { nbuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); var d = nbuf.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } return nbuf; }
    function noise(o) {
      if (!ctx) return; var at = ctx.currentTime + (o.at || 0), s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      s.buffer = noiseBuf(); f.type = o.type || 'bandpass'; f.frequency.value = o.freq || 1500; f.Q.value = o.q || 1;
      g.gain.setValueAtTime(o.vol || 0.3, at); g.gain.exponentialRampToValueAtTime(0.0001, at + o.dur);
      s.connect(f); f.connect(g); g.connect(o.to || sfx); s.start(at, Math.random() * 0.5); s.stop(at + o.dur + 0.02);
    }
    // one loop (1.2 s) of a diesel idling at about 800 rpm: 32 firing thumps, a little uneven like a real 4-cylinder, over a deep rumble. The screen plays it faster for more revs.
    function engBuffer() {
      if (ebuf) return ebuf;
      var sr = ctx.sampleRate, N = 32, per = 0.0375, len = Math.round(N * per * sr), b = ctx.createBuffer(1, len, sr), d = b.getChannelData(0), i, k, h, sd = 987654321, TP = 6.2832;
      function rnd() { sd = (Math.imul(sd, 1664525) + 1013904223) >>> 0; return sd / 4294967296; }
      for (k = 0; k < N; k++) {
        var t0 = Math.round((k * per + (rnd() - 0.5) * 0.005) * sr), amp = 0.8 + rnd() * 0.5, f1 = 46 + rnd() * 8, dur = Math.round(0.05 * sr);
        if (k % 4 === 3) amp *= 0.7;
        for (i = 0; i < dur; i++) { var tt = i / sr; d[(t0 + i) % len] += amp * Math.exp(-tt * 65) * (0.8 * Math.sin(TP * f1 * tt) + 0.35 * Math.sin(TP * f1 * 2 * tt + 0.7)) + amp * (rnd() * 2 - 1) * 0.5 * Math.exp(-tt * 300); }
      }
      for (h = 18; h <= 90; h += 2) { var ph = rnd() * TP, a = 0.05 * (1 - h / 110); for (i = 0; i < len; i++) d[i] += a * Math.sin(TP * h * i / len + ph); }
      var mx = 0; for (i = 0; i < len; i++) mx = Math.max(mx, Math.abs(d[i])); for (i = 0; i < len; i++) d[i] = d[i] / mx * 0.9;
      ebuf = b; return b;
    }
    // ----- the music: a bouncy loop in A minor, 4 bars (Am - F - C - G); more instruments come in as you go further -----
    var CH = [[57, 60, 64, 67], [53, 57, 60, 64], [55, 60, 64, 67], [55, 59, 62, 67]], BASS = [45, 41, 48, 43], ARP = [0, 2, 1, 3, 1, 2, 3, 1];
    var LEAD = [[[0, 76], [3, 72], [4, 74], [6, 76], [8, 79], [11, 76], [12, 74]], [[0, 77], [3, 76], [4, 72], [6, 74], [8, 76], [10, 72], [12, 69]], [[0, 72], [2, 76], [4, 79], [6, 76], [8, 84], [11, 79], [12, 76]], [[0, 74], [3, 79], [4, 83], [6, 81], [8, 79], [10, 74], [12, 71]]];
    function mtof(m) { return 440 * Math.pow(2, (m - 69) / 12); }
    function sched(step, at) {
      var bar = Math.floor(step / 16) % 4, st = step % 16, z = mu.getZ(), lvl = z > 2000 ? 2 : z > 400 ? 1 : 0, off = Math.max(0, at - ctx.currentTime), ch = CH[bar];
      if (st === 0 || st === 8 || (st === 10 && bar % 2)) tone({ f: 140, f2: 42, type: 'sine', dur: 0.2, vol: 0.55, at: off, to: mus });
      if (lvl >= 1 && (st === 4 || st === 12)) { noise({ dur: 0.14, vol: 0.22, freq: 1900, q: 0.7, at: off, to: mus }); tone({ f: 200, f2: 120, type: 'triangle', dur: 0.1, vol: 0.12, at: off, to: mus }); }
      if (lvl >= 1 && st % 2 === 0) noise({ dur: 0.045, vol: st % 4 === 2 ? 0.1 : 0.05, freq: 7500, q: 0.8, type: 'highpass', at: off, to: mus });
      if (lvl >= 2 && st % 2 === 1) noise({ dur: 0.04, vol: 0.04, freq: 7500, q: 0.8, type: 'highpass', at: off, to: mus });
      if ([0, 3, 6, 8, 11, 14].indexOf(st) >= 0) { var root = BASS[bar], n = (st === 6 || st === 14) ? root + 7 : (st === 11 ? root + 12 : root); tone({ f: mtof(n), type: 'sawtooth', lp: 420, dur: 0.2, vol: 0.3, atk: 0.008, at: off, to: mus }); }
      if (st % 2 === 0) tone({ f: mtof(ch[ARP[st / 2]] + 12), type: 'triangle', lp: 3000, dur: 0.17, vol: 0.11, at: off, to: mus });
      LEAD[bar].forEach(function (p) { if (p[0] === st) { tone({ f: mtof(p[1]), type: 'triangle', dur: 0.3, vol: 0.13, atk: 0.012, at: off, to: mus }); tone({ f: mtof(p[1]) * 2.004, type: 'sine', dur: 0.2, vol: 0.03, at: off, to: mus }); } });
      if (st === 0) ch.forEach(function (m) { tone({ f: mtof(m), type: 'sine', dur: 3.4, vol: 0.045, atk: 0.4, at: off, to: mus }); });
    }
    var api = {
      init: init, get muted() { return muted; }, get musicOn() { return !!mu; }, engBuffer: function () { return ctx ? engBuffer() : null; },
      setMuted: function (m) { muted = m; lsSet('bus16_run_mute', m ? '1' : '0'); if (ctx) master.gain.setTargetAtTime(m ? 0 : 0.85, ctx.currentTime, 0.02); },
      ui: function () { if (!gate('ui', 60)) return; tone({ f: 640, f2: 520, type: 'triangle', dur: 0.05, vol: 0.1 }); },
      move: function () { if (!gate('mv', 50)) return; noise({ dur: 0.09, vol: 0.12, freq: 700, q: 0.8 }); },
      pothole: function () { tone({ f: 120, f2: 50, type: 'sine', dur: 0.2, vol: 0.4 }); noise({ dur: 0.08, vol: 0.2, freq: 500, q: 1 }); },
      bump: function (hard) { var v = hard ? 0.5 : 0.22; tone({ f: 90, f2: 45, type: 'sine', dur: 0.26, vol: v }); noise({ dur: 0.1, vol: v * 0.5, freq: 400, q: 1 }); if (hard) tone({ f: 70, f2: 40, type: 'sine', dur: 0.3, vol: 0.4, at: 0.16 }); },
      crash: function () { noise({ dur: 0.5, vol: 0.6, freq: 900, q: 0.6 }); tone({ f: 160, f2: 40, type: 'sawtooth', dur: 0.5, vol: 0.4, lp: 700 }); },
      scrape: function () { noise({ dur: 0.9, vol: 0.3, freq: 2400, q: 0.9, type: 'bandpass' }); tone({ f: 900, f2: 300, type: 'sawtooth', dur: 0.7, vol: 0.05, lp: 1800 }); },
      ding: function () { tone({ f: 988, type: 'sine', dur: 0.18, vol: 0.2 }); tone({ f: 1318, type: 'sine', dur: 0.3, vol: 0.18, at: 0.1 }); },
      bell: function () { tone({ f: 1175, type: 'sine', dur: 0.35, vol: 0.22 }); tone({ f: 1568, type: 'sine', dur: 0.5, vol: 0.2, at: 0.18 }); },
      door: function () { if (!gate('door', 90)) return; noise({ dur: 0.12, vol: 0.14, freq: 5000, q: 0.5, type: 'highpass' }); },
      coin: function (n) { for (var i = 0; i < (n || 1); i++) tone({ f: 1500 + Math.random() * 1000, type: 'sine', dur: 0.09, vol: 0.1, at: i * 0.055 }); },
      warn: function () { if (!gate('warn', 700)) return; tone({ f: 740, type: 'sine', dur: 0.09, vol: 0.14 }); tone({ f: 740, type: 'sine', dur: 0.09, vol: 0.14, at: 0.14 }); },
      ice: function () { noise({ dur: 0.7, vol: 0.25, freq: 3500, q: 0.5, type: 'highpass' }); tone({ f: 1800, f2: 900, type: 'sine', dur: 0.4, vol: 0.06 }); },
      slip: function () { noise({ dur: 0.8, vol: 0.28, freq: 2800, q: 2, type: 'bandpass' }); tone({ f: 1500, f2: 700, type: 'sawtooth', dur: 0.6, vol: 0.05, lp: 2600 }); },
      redOn: function () { if (!gate('red', 800)) return; tone({ f: 330, type: 'square', dur: 0.16, vol: 0.1, lp: 1500 }); },
      go: function () { tone({ f: 523, type: 'triangle', dur: 0.14, vol: 0.14 }); tone({ f: 784, type: 'triangle', dur: 0.2, vol: 0.14, at: 0.1 }); },
      horn: function () { [370, 466].forEach(function (f) { tone({ f: f, type: 'sawtooth', dur: 0.5, vol: 0.1, lp: 1500, atk: 0.02 }); }); },
      // the engine: pitch and firing speed follow the revs, the revs follow your speed through 6 gears (they drop at every gear change); wind noise grows with speed
      engineStart: function () {
        if (!ctx || eng) return;
        var src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
        src.buffer = esample || engBuffer(); src.loop = true; f.type = 'lowpass'; f.frequency.value = 600; f.Q.value = 0.7; g.gain.value = 0; src.connect(f); f.connect(g); g.connect(engBus); src.start();
        var ns = ctx.createBufferSource(), nf = ctx.createBiquadFilter(), ng = ctx.createGain(); ns.buffer = noiseBuf(); ns.loop = true; nf.type = 'lowpass'; nf.frequency.value = 600; ng.gain.value = 0; ns.connect(nf); nf.connect(ng); ng.connect(sfx); ns.start();
        var s2 = ctx.createBufferSource(), bp = ctx.createBiquadFilter(), sg = ctx.createGain(); s2.buffer = noiseBuf(); s2.loop = true; bp.type = 'bandpass'; bp.frequency.value = 2600; bp.Q.value = 7; sg.gain.value = 0; s2.connect(bp); bp.connect(sg); sg.connect(sfx); s2.start();
        eng = { src: src, f: f, g: g, ns: ns, nf: nf, ng: ng, s2: s2, sg: sg };
      },
      engineSet: function (v, braking) {
        if (!eng) return; var T = ctx.currentTime, gears = [0, 8, 15, 24, 34, 45, 60], gi = 0; while (gi < 5 && v >= gears[gi + 1]) gi++;
        var rpm = 950 + Math.min(1, (v - gears[gi]) / (gears[gi + 1] - gears[gi])) * 2200;
        eng.src.playbackRate.setTargetAtTime(rpm / 800, T, 0.07); eng.f.frequency.setTargetAtTime(380 + rpm * 0.45, T, 0.07); eng.g.gain.setTargetAtTime(braking ? 0.5 : 0.9, T, 0.1);
        eng.ng.gain.setTargetAtTime(Math.pow(Math.min(1, v / 56), 2) * 0.16, T, 0.1); eng.nf.frequency.setTargetAtTime(500 + v * 45, T, 0.1);
        eng.sg.gain.setTargetAtTime(braking && v > 6 ? Math.min(0.06, v * 0.004) : 0, T, 0.05);
      },
      engineStop: function () { if (!eng) return; var e = eng; eng = null; var T = ctx.currentTime; e.g.gain.setTargetAtTime(0, T, 0.05); e.ng.gain.setTargetAtTime(0, T, 0.05); e.sg.gain.setTargetAtTime(0, T, 0.05); setTimeout(function () { try { e.src.stop(); e.ns.stop(); e.s2.stop(); } catch (x) {} }, 400); },
      musicStart: function (getZ) {
        if (!ctx || mu) return; mu = { step: 0, next: ctx.currentTime + 0.12, getZ: getZ, timer: 0 };
        mu.timer = setInterval(function () { if (!mu) return; var bpm = 104 + Math.min(14, mu.getZ() / 700); while (mu.next < ctx.currentTime + 0.2) { sched(mu.step, mu.next); mu.next += 60 / bpm / 4; mu.step++; } }, 40);
        mus.gain.cancelScheduledValues(ctx.currentTime); mus.gain.setTargetAtTime(0.55, ctx.currentTime, 0.1);
      },
      musicStop: function (fade) { if (!mu) return; clearInterval(mu.timer); mu = null; if (ctx) mus.gain.setTargetAtTime(0, ctx.currentTime, fade || 0.15); },
      hush: function (on) { if (!ctx) return; engBus.gain.setTargetAtTime(on ? 0 : 0.5, ctx.currentTime, 0.05); if (mu) mus.gain.setTargetAtTime(on ? 0.12 : 0.55, ctx.currentTime, 0.1); }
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
    '.rn-stats .wide{grid-column:1/3}' +
    '.rn-scores{margin:12px 0 0;text-align:center;font-size:14px;line-height:1.6;color:#b7c2d8}.rn-scores b{color:#ffd58a}.rn-scores .nb{display:inline-block;padding:2px 12px;border-radius:99px;background:#ffc43d;color:#3a2400;font-weight:900}' +
    '.rn-lamp{position:absolute;left:10px;bottom:10px;z-index:2;padding:5px 12px;border-radius:10px;font-weight:900;font-size:15px;letter-spacing:.04em;background:rgba(10,15,28,.7);border:2px solid rgba(255,255,255,.18);color:rgba(255,255,255,.35);pointer-events:none}' +
    '.rn-lamp.on{background:#ff2a36;border-color:#ffb3b8;color:#fff;box-shadow:0 0 18px rgba(255,42,54,.9);animation:rnpulse .4s ease-in-out infinite alternate}@keyframes rnpulse{from{transform:scale(1)}to{transform:scale(1.1)}}' +
    '.rn-paxc{position:absolute;right:10px;bottom:10px;z-index:2;display:flex;align-items:center;gap:6px;padding:5px 11px;border-radius:10px;font-weight:900;font-size:16px;background:rgba(10,15,28,.7);border:2px solid rgba(255,255,255,.18);pointer-events:none;font-variant-numeric:tabular-nums}' +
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
  function uid() { var u = user(); return (u && u.uid) || 'guest'; }
  function bestKey() { return 'bus16_run_bestkm_' + uid(); }
  function bestZ() { var v = Number(lsGet(bestKey())); if (v > 0) return v; try { var o = JSON.parse(lsGet('bus16_run_best') || 'null'); if (o && o.z > 0) return o.z; } catch (e) {} return 0; }
  function lbpKey() { return 'bus16_run_lbp_' + uid(); }
  function lbpTotal() { return Number(lsGet(lbpKey())) || 0; }
  function lbpAdd(n) { lsSet(lbpKey(), String(lbpTotal() + Math.max(0, Math.round(n)))); }
  function bestLine(isNew, z) { return esc(t(isNew ? 'rn.newbestkm' : 'rn.bestscore')) + ': ' + ltr(fmtKm(z)) + ' ' + esc(t('rn.km')); }
  function totalLine() { return esc(t('rn.total')) + ': ' + esc(money(lbpTotal()) + ' ' + t('rn.lbp')); }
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
    var bz = bestZ(), tot = lbpTotal(), dev = isDev();
    el.lobby.innerHTML = '<div class="rn-head"><button class="rn-ib" id="rnBack" aria-label="' + esc(t('rc.close')) + '">' + svgBack + '</button><h2>' + esc(t('rn.title')) + '</h2><button class="rn-ib" id="rnMute" aria-label="' + esc(t('rc.sound')) + '">' + svgSound(A.muted) + '</button></div>' +
      '<div class="rn-body"><p class="rn-lead">' + esc(t('rn.lead')) + '</p><ul class="rn-how"><li><b>1</b><span>' + esc(t('rn.how1')) + '</span></li><li><b>2</b><span>' + esc(t('rn.how2')) + '</span></li><li><b>3</b><span>' + esc(t('rn.how3')) + '</span></li><li><b>4</b><span>' + esc(t('rn.how4')) + '</span></li></ul>' +
            '<p class="rn-note">' + esc(dev ? t('rn.bp.test', { n: CFG.BP_DAILY_CAP }) : t('rn.bp.soon')) + '</p></div>' +
      '<div class="rn-foot"><button class="rn-go" id="rnStart">' + esc(t('rn.start')) + '</button>' + ((bz > 0 || tot > 0) ? '<p class="rn-scores">' + (bz > 0 ? '<b>' + bestLine(false, bz) + '</b>' : '') + (bz > 0 && tot > 0 ? '<br>' : '') + (tot > 0 ? totalLine() : '') + '</p>' : '') + '</div>';
    el.lobby.querySelector('#rnBack').onclick = function () { A.ui(); close(); };
    var m = el.lobby.querySelector('#rnMute'); m.onclick = function () { A.init(); A.setMuted(!A.muted); m.innerHTML = svgSound(A.muted); };
    el.lobby.querySelector('#rnStart').onclick = function () { A.init(); start(); };
  }

  /* ================= game ================= */
  function start() {
    clearTimers(); var seed = (Math.random() * 4294967295) >>> 0;
    G = { s: C.create({ seed: seed }), phase: 'ready', t0: now(), last: now(), brake: false, shake: 0, flash: 0, floats: [], banner: null, shown: {}, lastLight: '', W: 0, H: 0, over: 0, redSeen: {}, ding: 0, fx: [], cr: null, hop: null, coast: 0, hintDone: false, tut: lsGet('bus16_run_tut') !== '1', ppl: {}, out: [], nOut: 0, slipAt: 0 };
    renderGame(); show('game'); sizeCanvas(); document.documentElement.classList.add('rnning');
    cancelAnimationFrame(raf); raf = requestAnimationFrame(frame);
  }
  function renderGame() {
    el.game.innerHTML = '<div class="rn-top"><div class="rn-st"><span>' + esc(t('rn.kmh')) + '</span><b id="rnSpd">0</b></div><div class="rn-st mid"><span>' + esc(t('rn.fares')) + ' · ' + esc(t('rn.lbp')) + '</span><b id="rnFare">0</b></div><div class="rn-st"><span>' + esc(t('rn.km')) + '</span><b id="rnDist">0.00</b></div>' +
      '<button class="rn-ib" id="rnGMute" aria-label="' + esc(t('rc.sound')) + '">' + svgSound(A.muted) + '</button><button class="rn-ib" id="rnQuit" aria-label="' + esc(t('rc.quit.yes')) + '">' + svgX + '</button></div>' +
      '<div class="rn-board" id="rnBoard"><canvas id="rnCv"></canvas><div class="rn-banner" id="rnBanner"></div><div class="rn-cd" id="rnCd"></div><div class="rn-hint" id="rnHint"><i>\u2039</i><span>' + esc(t('rn.swipe')) + '</span><i>\u203A</i></div><div class="rn-lamp" id="rnLamp">' + esc(t('rn.lamp')) + '</div><div class="rn-paxc"><svg viewBox="0 0 24 24" width="18" height="18" fill="#fff"><circle cx="12" cy="7" r="4"/><path d="M4 21c0-4.4 3.6-8 8-8s8 3.6 8 8z"/></svg><b id="rnPax">0</b></div></div>' +
      '<div class="rn-ctl"><button class="rn-b" id="rnBrake" aria-label="' + esc(t('rn.brake')) + '">' + svgBrake + '<span>' + esc(t('rn.brake')) + '</span></button></div>';
    G.cv = el.game.querySelector('#rnCv'); G.cx = G.cv.getContext('2d');
    G.dom = { spd: el.game.querySelector('#rnSpd'), fare: el.game.querySelector('#rnFare'), dist: el.game.querySelector('#rnDist'), banner: el.game.querySelector('#rnBanner'), cd: el.game.querySelector('#rnCd'), hint: el.game.querySelector('#rnHint'), lamp: el.game.querySelector('#rnLamp'), pax: el.game.querySelector('#rnPax') };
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
    if (!G || G.phase === 'over' || G.phase === 'end') return; G.paused = true; C.setBrake(G.s, false); A.hush(true);
    el.confirm.innerHTML = '<div class="box"><h3>' + esc(t('rn.quit')) + '</h3><p>' + esc(t('rn.quit.body')) + '</p><button class="rn-go alt" id="rnKeep" style="margin-top:0">' + esc(t('rn.quit.no')) + '</button><button class="rn-go" id="rnQuitYes" style="margin-top:10px;background:#ff4b55;color:#fff;box-shadow:0 4px 0 #9b1b24">' + esc(t('rn.quit.yes')) + '</button></div>';
    el.confirm.hidden = false;
    el.confirm.querySelector('#rnKeep').onclick = function () { el.confirm.hidden = true; if (G) { G.paused = false; G.last = now(); C.setBrake(G.s, G.brake); A.hush(false); } };
    el.confirm.querySelector('#rnQuitYes').onclick = function () { el.confirm.hidden = true; var g = G; endGame(); finishRun(g, true); };
  }
  function endGame() { cancelAnimationFrame(raf); clearTimers(); A.engineStop(); A.musicStop(0.2); A.hush(false); G = null; keys.b = false; document.documentElement.classList.remove('rnning'); }

  /* ----- one frame ----- */
  function banner(text, kind, ms) { var b = G.dom.banner; b.textContent = text; b.className = 'rn-banner on' + (kind ? ' ' + kind : ''); G.bannerUntil = now() + (ms || 1800); }
  function frame() {
    if (!G) return; raf = requestAnimationFrame(frame);
    var tn = now(), dt = (tn - G.last) / 1000; G.last = tn; var s = G.s, dom = G.dom;
    if (G.phase === 'ready') {
      var left = 900 - (tn - G.t0); dom.cd.textContent = left > 0 ? t('rn.ready') : t('rn.go');
      if (!G.hintDone && G.tut) dom.hint.className = 'rn-hint on';
      if (left <= -350) { G.phase = 'run'; dom.cd.textContent = ''; A.engineStart(); A.musicStart(function () { return G ? G.s.z : 0; }); A.go(); if (G.brake) C.setBrake(s, true); if (G.tut) { banner(t('rn.tip'), '', 3200); G.hintUntil = tn + 3600; } }
    } else if (G.phase === 'run' && !G.paused) {
      var ev = C.advance(s, dt); for (var i = 0; i < ev.length; i++) onEvent(ev[i]);
      updPeople(Math.min(dt, 0.05)); lookAhead();
      if (G.tut && s.z >= 1000) { G.tut = false; lsSet('bus16_run_tut', '1'); dom.banner.className = 'rn-banner'; dom.hint.className = 'rn-hint'; }   // the first game that passes 1 km ends the instructions for good
      dom.spd.textContent = Math.round(s.v * 3.6); dom.fare.textContent = money(s.fares); dom.dist.textContent = (s.z / 1000).toFixed(2); dom.pax.textContent = s.riders.length;
      var asked = false; for (var ri = 0; ri < s.riders.length; ri++) if (s.riders[ri].reqd) asked = true; if (asked !== G.asked) { G.asked = asked; dom.lamp.className = 'rn-lamp' + (asked ? ' on' : ''); }
      // speed bump coming: the speed number is green when it is slow enough, amber when you will get a jolt, red when the bus would crash
      var nb = null, bi; for (bi = 0; bi < s.obs.length; bi++) { var bo = s.obs[bi]; if (bo.type === 'bump' && !bo.hit && bo.z - s.z > -1 && bo.z - s.z < Math.max(130, s.v * 3.5)) { nb = bo; break; } }
      dom.spd.style.color = nb ? (s.v > CFG.BUMP_CRASH_V - 0.3 ? '#ff5a63' : s.v > CFG.BUMP_V ? '#ffc43d' : '#7ff0a8') : '';
      if (G.pedal) G.pedal.style.setProperty('--bp', s.bp.toFixed(2));
      A.engineSet(s.v, G.brake && s.v > 1);
      if (s.over) { G.phase = 'over'; G.overAt = tn; A.engineStop(); A.musicStop(0.5); dom.spd.style.color = ''; if (G.pedal) G.pedal.style.setProperty('--bp', 0); var gg = G; later(function () { if (G === gg) { var g2 = G; endGame(); finishRun(g2, false); } }, G.cr && G.cr.why === 'diesel' ? 3000 : G.cr && G.cr.why === 'bump' ? 2400 : 1500); }
    } else if (G.phase === 'over' && G.cr) {
      G.coast += G.cr.cv * Math.exp(-(tn - G.cr.t0) / 1000 * 2.4) * Math.min(dt, 0.05);   // the bus rolls on a little after a crash
    }
    if (G && G.hintUntil && tn > G.hintUntil) { dom.hint.className = 'rn-hint'; G.hintUntil = 0; G.hintDone = true; }
    if (G && G.bannerUntil && tn > G.bannerUntil) { dom.banner.className = 'rn-banner'; G.bannerUntil = 0; }
    if (G) render(tn);
  }

  // signs: while the instructions are on (first game, first km) warn the player once when a sign comes into view; the light sounds always play
  function lookAhead() {
    var s = G.s, i, o, rg = Math.max(120, s.v * 2.6);
    for (i = 0; i < s.obs.length; i++) {
      o = s.obs[i];
      if (G.tut && !G.shown[o.id]) {
        if (o.sign != null && o.sign - s.z < rg) { G.shown[o.id] = 1; var k = o.type; banner(t('rn.warn.' + k), k === 'ice' ? 'cold' : (k === 'stop' ? '' : 'bad'), 2200); if (k !== 'stop') A.warn(); else A.ui(); }
        else if (o.type === 'diesel' && o.z > s.z && o.z - s.z < Math.max(120, s.v * 2.8)) { G.shown[o.id] = 1; banner(t('rn.warn.diesel'), 'bad', 2200); A.warn(); }
      }
      if (o.type === 'light') { var st = C.lightState(o, s.t); if (st === 'red' && o.z > s.z && o.z - s.z < 160 && !G.redSeen[o.id]) { G.redSeen[o.id] = 1; A.redOn(); } if (st === 'green' && G.redSeen[o.id] === 1 && o.z > s.z) { G.redSeen[o.id] = 2; if (o.z - s.z < 40 && s.v < 2) A.go(); } }
    }
  }
  function vib(p) { if (navigator.vibrate) try { navigator.vibrate(p); } catch (x) {} }
  function onEvent(e) {
    var s = G.s, tut = G.tut;
    if (e.type === 'pothole') { A.pothole(); G.shake = 0.5; vib(30); if (tut) G.floats.push({ txt: t('rn.pothole'), t0: now(), c: '#ffd58a' }); }
    else if (e.type === 'bump') {
      if (e.crash) { G.cr = { why: 'bump', t0: now(), v: e.v, cv: e.v * 0.8, side: (s.seed & 1) ? 1 : -1 }; A.bump(true); G.shake = 1; }   // the crash event follows straight after
      else { A.bump(e.hard); G.shake = e.hard ? 0.9 : 0.25; if (e.hard) { G.hop = { t0: now(), amp: G.W * 0.082 * 0.3 }; if (tut) G.floats.push({ txt: t('rn.bump'), t0: now(), c: '#ffd58a' }); } }
    }
    else if (e.type === 'ice') { A.ice(); if (tut) banner(t('rn.onice'), 'cold', 1800); }
    else if (e.type === 'diesel') {
      if (e.crash) { G.cr = { why: 'diesel', t0: now(), v: e.v, cv: e.v * 0.5, side: s.x < 0.9 ? -1 : s.x > 1.1 ? 1 : ((s.seed & 1) ? 1 : -1) }; A.slip(); }
      else { G.slipAt = now(); A.slip(); G.shake = 0.4; G.floats.push({ txt: t('rn.slip'), t0: now(), c: '#c9b6ff' }); }
    }
    else if (e.type === 'request') { A.bell(); if (tut) banner(t('rn.req'), '', 2600); }
    else if (e.type === 'alight') { A.ding(); A.door(); A.coin(3); lbpAdd(e.fare); G.floats.push({ txt: '+' + money(e.fare) + ' ' + t('rn.lbp'), t0: now(), c: '#9ff0bf', big: true }); spawnOut(); }
    else if (e.type === 'board') { A.door(); A.coin(1); boardOne(e); }
    else if (e.type === 'missed') { G.floats.push({ txt: t('rn.missed1'), t0: now(), c: '#ff9aa0' }); }
    else if (e.type === 'crash') {
      if (e.why === 'bump') later(function () { A.crash(); }, 230);
      else if (e.why === 'diesel') later(function () { if (!G) return; G.shake = 1.2; G.flash = 1; A.crash(); A.scrape(); vib([80, 40, 120]); banner(t('rn.r.diesel'), 'bad', 2000); }, 950);
      else { A.crash(); G.cr = { why: e.why, t0: now(), v: e.v, cv: e.v * 0.15, side: (s.seed & 1) ? 1 : -1 }; }
      if (e.why !== 'diesel') { G.shake = 1.2; G.flash = 1; banner(t('rn.r.' + e.why), 'bad', e.why === 'bump' ? 2300 : 1500); vib([80, 40, 120]); }
    }
  }

  /* ----- the people at the bus stop ----- */
  // waiting people stand by the shelter; when the bus slows down in the bay they walk along the kerb to the bus door (right side), then step in one by one when the game lets them in.
  // people who get off step out of the door, walk to the kerb and away.
  function pplFor(o) {
    var arr = [], j; G.ppl[o.id] = arr;
    for (j = 0; j < o.wait; j++) { var hz = o.z + 9 + j * 1.5 + hash(o.id * 5 + j) * 1.2, hx = 6.3 + (j % 2) * 0.6 + hash(o.id + j * 3) * 0.3; arr.push({ z: hz, x: hx, hz: hz, hx: hx, st: 0, go: false, mv: false, col: o.id * 3 + j, kid: hash(o.id * 3 + j) < 0.2 }); }
    return arr;
  }
  function toward(v, to, step) { return Math.abs(to - v) <= step ? to : v + (to > v ? step : -step); }
  function updPeople(dt) {
    var s = G.s, i, j, o, dZ = s.z - 3.2;
    for (i = 0; i < s.obs.length; i++) {
      o = s.obs[i]; if (o.type !== 'stop') continue;
      var arr = G.ppl[o.id]; if (!arr) { if (o.z - s.z > MAXD + 60 || s.z - o.z > o.len + 60) continue; arr = pplFor(o); }
      var near = s.z > o.z && s.z - BL < o.z + o.len && Math.abs(s.x - 2) < 0.8 && s.v < 12;
      for (j = 0; j < arr.length; j++) {
        var q = arr[j]; if (q.st === 2) continue; var oz = q.z, ox = q.x;
        if (q.go) { q.z = toward(q.z, dZ, 15 * dt); q.x = toward(q.x, 4.7, 15 * dt); if (Math.abs(q.z - dZ) < 0.3 && q.x <= 4.85) q.st = 2; }
        else if (near) { q.z = toward(q.z, dZ + (j % 3) * 0.4, 5.5 * dt); if (Math.abs(q.z - dZ) < 1.4) q.x = toward(q.x, 4.75, 3.6 * dt); else q.x = toward(q.x, 6.0, 3 * dt); }
        else { q.z = toward(q.z, q.hz, 3 * dt); q.x = toward(q.x, q.hx, 3 * dt); }
        q.mv = q.z !== oz || q.x !== ox;
      }
    }
    for (j = G.out.length - 1; j >= 0; j--) {
      var w = G.out[j], ox2 = w.x, oz2 = w.z;
      if (w.x < 6.9) w.x = toward(w.x, 6.9, 3.8 * dt), w.z += w.dir * 0.8 * dt; else { w.x += 2.4 * dt; w.z += w.dir * 2.6 * dt; }
      w.mv = true; if (w.x > 11) G.out.splice(j, 1);
    }
  }
  function boardOne(e) {
    var s = G.s, i, o = null, dZ = s.z - 3.2; for (i = 0; i < s.obs.length; i++) if (s.obs[i].id === e.stop) o = s.obs[i]; if (!o) return;
    var arr = G.ppl[o.id] || pplFor(o), best = null, bd = 1e9; for (i = 0; i < arr.length; i++) if (arr[i].st === 0 && !arr[i].go) { var d = Math.abs(arr[i].z - dZ) + Math.abs(arr[i].x - 4.75); if (d < bd) { bd = d; best = arr[i]; } }
    if (best) best.go = true;
  }
  function spawnOut() { G.nOut++; G.out.push({ z: G.s.z - 3.2, x: 4.75, dir: G.nOut % 2 ? 1 : -1, col: G.nOut * 1.7 + 2, kid: G.nOut % 5 === 0, mv: true }); }

  /* ----- drawing: a view from behind the bus ----- */
  var K0 = 30, MAXD = 320;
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
    var k0 = Math.floor(zr / 9) - 1, k, dz;
    for (k = k0 + Math.ceil(MAXD / 9) + 2; k >= k0; k--) { dz = k * 9 - zr; if (dz < -9 || dz > MAXD) continue; gq(-5.18, 5.18, dz, dz + 0.2, 'rgba(0,0,0,.2)'); }   // road joints: they flash past and make the speed visible
    k0 = Math.floor(zr / 5) - 1;
    for (k = k0 + Math.ceil(MAXD / 5) + 2; k >= k0; k--) { dz = k * 5 - zr; if (dz + 2.2 < -9 || dz > MAXD) continue; gq(-1.78, -1.72, Math.max(dz, -9), dz + 2.2, '#f1f1ea'); gq(1.72, 1.78, Math.max(dz, -9), dz + 2.2, '#f1f1ea'); }
    gq(-5.18, -5.05, -9, MAXD * 3, '#f1f1ea'); gq(5.05, 5.18, -9, MAXD * 3, '#f1f1ea');
    // scenery on both sides (trees, houses)
    var sc0 = Math.floor(zr / 14), n;
    // roadside reflector posts every 10 m
    var pk = Math.floor(zr / 10) - 1;
    for (k = pk + Math.ceil(MAXD / 10) + 2; k >= pk; k--) { dz = k * 10 - zr; if (dz < -9 || dz > MAXD) continue; var pq = P(dz), pyb = gy(pq), pw = 0.16 * PM * pq, ph = 0.85 * PM * pq; c.fillStyle = '#e9e9e2'; c.fillRect(gx(-5.7, pq) - pw / 2, pyb - ph, pw, ph); c.fillRect(gx(5.7, pq) - pw / 2, pyb - ph, pw, ph); c.fillStyle = '#d6232a'; c.fillRect(gx(-5.7, pq) - pw / 2, pyb - ph, pw, ph * 0.22); c.fillRect(gx(5.7, pq) - pw / 2, pyb - ph, pw, ph * 0.22); }
    for (n = sc0 + Math.ceil(MAXD / 14) + 1; n >= sc0 - 1; n--) {
      dz = n * 14 - zr; if (dz < -9 || dz > MAXD) continue; var h1 = hash(n * 7 + 1), h2 = hash(n * 13 + 5), p = P(dz), yb = gy(p);
      // left: pines / rocks / wall ; right: houses and trees
      var xl = -9.5 - h2 * 5, hh = 3.5 + h1 * 3;
      c.fillStyle = '#4a3a2b'; c.fillRect(gx(xl, p) - 0.18 * PM * p, yb - 1.6 * PM * p, 0.36 * PM * p, 1.6 * PM * p);
      c.fillStyle = h1 < 0.5 ? '#2f5a34' : '#3b6b3a'; c.beginPath(); c.moveTo(gx(xl, p), yb - hh * PM * p); c.lineTo(gx(xl - 1.5, p), yb - 1.2 * PM * p); c.lineTo(gx(xl + 1.5, p), yb - 1.2 * PM * p); c.closePath(); c.fill();
      if (h2 < 0.6 && p > 0.05) { var bw = 6 + h1 * 3, bh = 5 + h2 * 9, bx = 9.5 + bw / 2 + h1 * 2; c.fillStyle = ['#d8c8a6', '#e3ddd0', '#c9b99a', '#b8b2a4'][Math.floor(h1 * 4)]; c.fillRect(gx(bx - bw / 2, p), yb - bh * PM * p, bw * PM * p, bh * PM * p); c.fillStyle = 'rgba(40,55,75,.75)';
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
        case 'diesel': {
          var dl = LX(o.lane), da = Math.max(d1, -9), dh = d2 - da;
          var dm = d1 + o.len / 2, bl = function (ox, zc, rx, rz, col) { var b1 = P(Math.max(zc - rz, -9)), b2 = P(Math.max(zc + rz, -9)), bp = (b1 + b2) / 2; c.fillStyle = col; c.beginPath(); c.ellipse(gx(dl + ox, bp), (gy(b1) + gy(b2)) / 2, rx * PM * bp, Math.max(1, Math.abs(gy(b1) - gy(b2)) / 2), 0, 0, 6.283); c.fill(); };
          if (dm + 7 > -9) {
            bl(0, dm, 1.75, 7, 'rgba(10,8,18,.93)'); bl(0.5, dm + 1.2, 1.4, 5.2, 'rgba(20,12,34,.92)'); bl(-0.9, dm - 2.2, 1.0, 3.6, 'rgba(8,6,16,.92)');
            bl(0.4, dm + 2.4, 0.5, 2.2, 'rgba(150,90,230,.5)'); bl(-0.5, dm - 0.6, 0.45, 1.9, 'rgba(60,200,210,.45)'); bl(0.7, dm - 2.8, 0.4, 1.5, 'rgba(235,195,70,.4)'); bl(-0.2, dm + 4.4, 0.35, 1.2, 'rgba(150,90,230,.4)');
          }
          break; }
      }
    }
    // vehicles and barriers (they stand up), far to near
    var vs = [], dr;
    for (i = 0; i < list.length; i++) { o = list[i]; if (o.type !== 'car' && o.type !== 'taxi' && o.type !== 'barrier') continue; o.cz = o.mv ? C.carPos(o, s.z + G.coast) : o.z; if (o.cz + (o.cl || o.len) - zr < -9 || o.cz - zr > MAXD) continue; vs.push(o); }
    vs.sort(function (a, b) { return b.cz - a.cz; });
    for (i = 0; i < vs.length; i++) {
      o = vs[i]; dr = o.cz - zr;
      var pp = P(Math.max(dr, -9)), xx = gx(LX(o.lane), pp), yy = gy(pp); c.globalAlpha = Math.min(1, (MAXD - dr) / 60);
      if (o.type === 'barrier') drawBarrier(c, xx, yy, pp, PM, o, tn, function (extra) { var pe = P(Math.max(dr - extra, -9)); return { x: gx(LX(o.lane), pe), y: gy(pe), p: pe }; });
      else drawCar(c, xx, yy, pp, PM, o, T);
      c.globalAlpha = 1;
    }
    drawPeople(c, tn, zr, PM, P, gx, gy);
    // pedestrians on crossings
    for (i = 0; i < list.length; i++) { o = list[i]; if (o.type !== 'zebra') continue; var zc = o.z + o.len / 2 - zr; if (zc < -9 || zc > MAXD) continue; for (var pi = 0; pi < o.peds.length; pi++) { var pd = o.peds[pi], px = C.pedX(o, pd, T), moving = o.tStart >= 0 && C.pedOnRoad(px), pz = P(zc); drawPed(c, gx(px * CFG.LANE_W - CFG.LANE_W, pz), gy(pz), pz, PM, pd, moving ? T : 0, o.dir); } }
    // haze at the horizon so things appear gradually
    var hz = c.createLinearGradient(0, hy - 2, 0, hy + (by - hy) * 0.22); hz.addColorStop(0, 'rgba(228,240,251,1)'); hz.addColorStop(1, 'rgba(228,240,251,0)'); c.fillStyle = hz; c.fillRect(-10, hy - 2, W + 20, (by - hy) * 0.22 + 2);

    // my bus
    var bxm = (s.x - 1) * CFG.LANE_W, bcx = gx(bxm, 1), tilt = (s.lane - s.x) * 0.07, jolt = shake ? -Math.abs(Math.sin(tn * 0.05)) * 3 * shake : 0;
    var fx = busFx(tn, PM, s, bcx, by); bcx += fx.dx;
    // speed streaks flying past the edges
    if (!reduce && s.v > 28 && !s.over) { var sv = Math.min(1, (s.v - 28) / 27), ph = (s.z * 0.012) % 1; c.lineWidth = 2; for (i = 0; i < 12; i++) { var rr0 = (ph + i / 12) % 1, ex = W / 2 + (hash(i * 5 + 1) - 0.5) * W * 1.7, ey = by + H * 0.05, q0 = rr0 * rr0, q1 = Math.min(1, rr0 + 0.07 + 0.05 * sv), q1s = q1 * q1; c.strokeStyle = 'rgba(255,255,255,' + (0.22 * sv * rr0) + ')'; c.beginPath(); c.moveTo(W / 2 + (ex - W / 2) * q0, hy + (ey - hy) * q0); c.lineTo(W / 2 + (ex - W / 2) * q1s, hy + (ey - hy) * q1s); c.stroke(); } }
    drawMyBus(c, bcx, by + jolt, PM, tilt + fx.tilt, s.bp > 0.08 && !s.over, tn, s, fx.lift, fx.haz, fx.piv);
    drawFx(c, tn);
    c.restore();
    // floating texts
    for (i = G.floats.length - 1; i >= 0; i--) { var f = G.floats[i], age = (tn - f.t0) / 950; if (age >= 1) { G.floats.splice(i, 1); continue; } c.globalAlpha = 1 - age * age; c.fillStyle = f.c; c.font = '900 ' + (f.big ? 27 : 18) + 'px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.shadowColor = 'rgba(0,0,0,.7)'; c.shadowBlur = 6; c.fillText(f.txt, W / 2, by - 150 - age * 60 - i * 24); c.shadowBlur = 0; c.globalAlpha = 1; }
    // crash flash
    if (G.flash > 0) { c.fillStyle = 'rgba(255,60,60,' + (0.45 * G.flash) + ')'; c.fillRect(0, 0, W, H); G.flash = Math.max(0, G.flash - 0.03); }
    if (s.onIce) { c.fillStyle = 'rgba(170,215,255,.14)'; c.fillRect(0, 0, W, H); }
  }

  // what happens to my bus when it jolts or crashes: a hop over a hard bump; a fast bump = it flies, bangs down, sparks and dust, rocks, then sits with its hazard lights on
  function busFx(tn, PM, s, cx, by) {
    var fx = { lift: 0, tilt: 0, haz: false, dx: 0, piv: 0 }, w = 2.3 * PM, k;
    if (G.hop) { var u = (tn - G.hop.t0) / 330; if (u >= 1) G.hop = null; else if (!reduce) fx.lift = G.hop.amp * 4 * u * (1 - u); }
    if (G.slipAt && !G.cr) { var su = (tn - G.slipAt) / 1000 / CFG.SLIP_T; if (su >= 1) G.slipAt = 0; else if (!reduce) { fx.tilt += 0.2 * Math.sin(su * 15.7) * (1 - su); fx.dx += 0.4 * PM * Math.sin(su * 12.6) * (1 - su); if (Math.random() < 0.5) dust(cx, by, w, tn, 1); } }
    var cr = G.cr; if (!cr) return fx;
    var a = (tn - cr.t0) / 1000, side = cr.side;
    fx.haz = a > 0.6 && Math.floor(a * 2.5) % 2 === 0;
    if (cr.why === 'diesel') {
      // 1) the back end swings out, 2) the bus leans and tips over onto its side while it slides, sparks and dust, 3) it lies there with its hazard lights on
      var TW = 0.7, TF = 0.75, u2 = Math.min(1, Math.max(0, (a - TW) / TF)), e2 = u2 * u2 * (3 - 2 * u2);
      fx.haz = a > 1.9 && Math.floor((a - 1.9) * 2.5) % 2 === 0;
      if (reduce) { fx.tilt = side * 1.45 * (a > 0.3 ? 1 : 0); fx.piv = side; fx.dx = side * 2.6 * PM; }
      else {
        var wob = Math.sin(a * 17) * Math.min(1, a / 0.25) * 0.24 * Math.exp(-Math.max(0, a - TW) * 3);
        fx.tilt = wob * (1 - e2) + side * 1.45 * e2; fx.piv = e2 > 0.02 ? side : 0;
        fx.dx = side * PM * (2.2 * (1 - Math.exp(-a * 1.3))) + Math.sin(a * 9) * 0.45 * PM * Math.min(1, a / 0.3) * (1 - e2);
        var pv = cx + fx.dx + side * w / 2, h3 = 3.1 * PM * e2;   // keep the bus on the screen when it lies on its side
        if (side < 0) pv = Math.max(pv, h3 + 8); else pv = Math.min(pv, G.W - h3 - 8);
        fx.dx = pv - cx - side * w / 2;
        fx.lift = Math.max(fx.lift, 0.5 * PM * 4 * u2 * (1 - u2));
        if (a > TW && a < TW + TF + 0.7) for (k = 0; k < 3; k++) G.fx.push({ k: 's', x: cx + fx.dx + side * w * (0.5 + 0.4 * u2) + (Math.random() - 0.5) * w * 0.4, y: by - 3, vx: side * (30 + Math.random() * 160), vy: -40 - Math.random() * 120, t0: tn, life: 0.45 });
        if (a > TW && a < TW + TF + 0.9 && Math.random() < 0.5) dust(cx + fx.dx, by, w, tn, 1);
      }
      if (a >= TW + TF && !cr.l1) { cr.l1 = 1; G.shake = 1; dust(cx + fx.dx, by, w, tn, 8); }
    } else if (cr.why === 'bump') {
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
  function drawMyBus(c, cx, yb, PM, tilt, braking, tn, s, lift, haz, piv) {
    var w = 2.3 * PM, h = 3.1 * PM, x = -w / 2; lift = lift || 0;
    c.save(); c.translate(cx, yb);
    c.fillStyle = 'rgba(0,0,0,' + (0.3 * (1 - Math.min(0.6, lift / h))) + ')'; c.beginPath(); c.ellipse(0, 0, w * (0.62 - Math.min(0.15, lift / h * 0.3)), h * 0.07, 0, 0, 6.283); c.fill();
    c.translate(0, -lift); if (piv) { c.translate(piv * w / 2, 0); c.rotate(tilt); c.translate(-piv * w / 2, 0); } else c.rotate(tilt);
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
    var amber = o.type === 'taxi' && Math.floor(T * 2.5) % 2 === 0, hazard = o.type === 'car' && !o.mv && o.tone % 2 === 0 && Math.floor(T * 2.5) % 2 === 0;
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
  function drawPeople(c, tn, zr, PM, P, gx, gy) {
    var s = G.s, list = [], i, j, o;
    for (i = 0; i < s.obs.length; i++) { o = s.obs[i]; if (o.type !== 'stop') continue; var arr = G.ppl[o.id]; if (!arr) continue; for (j = 0; j < arr.length; j++) if (arr[j].st !== 2) list.push(arr[j]); }
    for (i = 0; i < G.out.length; i++) list.push(G.out[i]);
    list.sort(function (a, b) { return b.z - a.z; });
    for (i = 0; i < list.length; i++) {
      var q = list[i], dz = q.z - zr; if (dz < -9 || dz > MAXD) continue; var pp = P(dz), bob = q.mv ? Math.abs(Math.sin(tn * 0.014 + q.col)) * 0.1 * PM * pp : 0;
      drawPed(c, gx(q.x, pp), gy(pp) - bob, pp, PM, { x0: q.col * 0.37 + 0.1, kid: q.kid }, q.mv ? tn / 1000 * 1.1 : 0, 0);
    }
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
    var ask = false; for (var ri = 0; ri < s.riders.length; ri++) if (s.riders[ri].reqd) ask = true;
    gqq(3.9, 5.18, Math.max(d1, -9), d2, ask ? 'rgba(255,196,61,' + (0.32 + 0.14 * Math.sin(s.t * 8)) + ')' : 'rgba(255,196,61,.22)');
    for (var k = 0; k < o.len; k += 4) { var a = d1 + k; if (a + 2 < -9) continue; gqq(3.95, 4.2, Math.max(a, -9), a + 2, '#f2c230'); }
    // shelter + people
    var mid = d1 + 12, p = P(Math.max(mid, -9)), x = gx(7.6, p), yb = gy(p);
    if (mid > -9) {
      c.fillStyle = 'rgba(150,190,220,.45)'; c.fillRect(x - 2.2 * PM * p, yb - 2.6 * PM * p, 4.4 * PM * p, 2.6 * PM * p); c.fillStyle = '#2f343d'; c.fillRect(x - 2.4 * PM * p, yb - 2.8 * PM * p, 4.8 * PM * p, 0.3 * PM * p); c.fillRect(x - 2.4 * PM * p, yb - 2.8 * PM * p, 0.2 * PM * p, 2.8 * PM * p); c.fillRect(x + 2.2 * PM * p, yb - 2.8 * PM * p, 0.2 * PM * p, 2.8 * PM * p);
    }
  }

  /* ================= results ================= */
  function finishRun(g, quit) {
    var s = g.s, km = s.z / 1000, prev = bestZ(), isBest = s.z >= 10 && s.z > prev + 1;
    if (isBest) lsSet(bestKey(), String(Math.round(s.z)));
    // BP: only in test mode (kept on this phone), 1 BP per 400 m and per passenger dropped off, 30 a day at most
    var dev = isDev(), reward = C.bpReward(s), bpLine = '', pos = false;
    if (dev && !quit) {
      var st = bpState(), give = Math.max(0, Math.min(reward, CFG.BP_DAILY_CAP - st.got));
      if (give > 0 && window.bus16DevAddPoints) { st.got += give; lsSet('bus16_run_bp', JSON.stringify(st)); Promise.resolve(window.bus16DevAddPoints(give)); bpLine = t('rn.bp.got', { n: give }) + (st.got >= CFG.BP_DAILY_CAP ? ' · ' + t('rn.bp.cap', { n: CFG.BP_DAILY_CAP }) : ''); pos = true; }
      else bpLine = t('rn.bp.cap', { n: CFG.BP_DAILY_CAP });
    } else if (!dev) bpLine = t('rn.bp.soon');
    var why = quit ? t('rn.ended') : t('rn.r.' + s.reason), shownBest = isBest ? s.z : prev;
    el.res.className = 'rn-res';
    el.res.innerHTML = '<h2>' + esc(quit ? t('rn.ended') : t('rn.over')) + '</h2><p class="sub">' + esc(quit ? '' : why) + '</p>' +
      '<div class="rn-stats"><div class="big"><b>' + esc(money(s.fares) + ' ' + t('rn.lbp')) + '</b>' + esc(t('rn.fares')) + '</div><div><b>' + ltr(km.toFixed(2) + ' ' + t('rn.km')) + '</b>' + esc(t('rn.dist')) + '</div><div><b>' + Math.round(s.vmax * 3.6) + '</b>' + esc(t('rn.top')) + '</div><div><b>' + s.pax + '</b>' + esc(t('rn.pax')) + '</div><div><b>' + s.dropped + '</b>' + esc(t('rn.drop')) + '</div><div class="wide"><b>' + s.missed + '</b>' + esc(t('rn.missed')) + '</div></div>' +
      (bpLine ? '<p class="rn-bp' + (pos ? ' pos' : '') + '">' + esc(bpLine) + '</p>' : '') +
      '<div style="margin-top:auto;padding-top:6px"><button class="rn-go" id="rnAgain">' + esc(t('rn.again')) + '</button><button class="rn-go alt" id="rnMenu">' + esc(t('rc.menu')) + '</button>' +
      '<p class="rn-scores">' + (shownBest > 0 ? (isBest ? '<span class="nb">' + bestLine(true, shownBest) + '</span>' : '<b>' + bestLine(false, shownBest) + '</b>') : '') + '<br>' + totalLine() + '</p></div>';
    show('res'); document.documentElement.classList.remove('rnning'); if (!quit) { if (s.dropped > 0) A.coin(5); }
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
  window.bus16Run = { open: open, close: close, _money: money, _A: A, _state: function () { return G && G.s; }, _G: function () { return G; } };
})();
