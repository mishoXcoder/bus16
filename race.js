/* Bus 16 Race (سباق ال١٦) - screens, sound and music. The rules live in race-core.js.
 *
 * Opens from the Games menu:  window.bus16Race.open()
 *
 * Practice: free, for everybody (guests too), against skilled computer drivers.
 * PvP (play for BP): entry 30 BP, the winner takes the whole pot (60 / 90 / 120 BP).
 *   For now the other players are SIMULATED and BP is kept on the phone (developer / test mode only),
 *   because real online PvP with real BP needs a server. See RACE.md. Real accounts see "opens soon".
 *   Switch PVP_LIVE to true only after the server part exists.
 */
(function () {
  'use strict';
  var C = window.bus16RaceCore, I = window.I18N;
  if (!C || !I) return;
  var PVP_LIVE = false;
  var ENTRY = 30, PRIZE = { 2: 60, 3: 90, 4: 120 };
  var COLORS = ['#ffc43d', '#3ddc97', '#b18cff', '#e8edf5'];       // slot colours: you, then the others
  var PXM = 14;                                                       // pixels per metre on screen
  var reduce = false; try { reduce = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}

  function t(k, v) { return I.t(k, v); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function user() { return window.BUS16_USER || null; }
  function bp() { var u = user(); return Math.max(0, Number(u && u.profile && u.profile.points) || 0); }
  function now() { return performance.now(); }
  // "30 BP" kept as one left-to-right block, so Arabic sentences don't scramble the number and the letters
  function bpTxt(n) { return '\u2066' + n + ' BP\u2069'; }
  function bpHtml(txt) { return '<bdi dir="ltr">' + esc(txt) + '</bdi>'; }

  /* ================= sound + music (all made with the Web Audio API, no files) ================= */
  var A = (function () {
    var ctx = null, master, musicBus, sfxBus, muted = lsGet('bus16_race_mute') === '1', eng = null, mus = null, bpm = 108, inten = 0;
    function init() {
      if (!ctx) {
        var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false;
        ctx = new AC(); master = ctx.createGain(); master.gain.value = muted ? 0 : 0.8; var comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 6; master.connect(comp); comp.connect(ctx.destination);
        musicBus = ctx.createGain(); musicBus.gain.value = 0.2; musicBus.connect(master);
        sfxBus = ctx.createGain(); sfxBus.gain.value = 0.7; sfxBus.connect(master);
      }
      if (ctx.state === 'suspended') ctx.resume();
      return true;
    }
    function tone(o) {                         // one note: {f, f2, type, dur, vol, at, bus, lp}
      if (!ctx) return; var at = ctx.currentTime + (o.at || 0), g = ctx.createGain(), os = ctx.createOscillator(), out = g;
      os.type = o.type || 'sine'; os.frequency.setValueAtTime(o.f, at);
      if (o.f2) os.frequency.exponentialRampToValueAtTime(Math.max(20, o.f2), at + o.dur);
      g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(o.vol || 0.3, at + (o.atk || 0.008)); g.gain.exponentialRampToValueAtTime(0.0001, at + o.dur);
      os.connect(g);
      if (o.lp) { var f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lp; f.Q.value = o.q || 1; g.disconnect(); os.disconnect(); os.connect(f); f.connect(g); }
      g.connect(o.bus || sfxBus); os.start(at); os.stop(at + o.dur + 0.05);
    }
    var nbuf = null;
    function noise(o) {                        // short burst of noise: {dur, vol, freq, q, type, at, bus}
      if (!ctx) return; if (!nbuf) { nbuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); var d = nbuf.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
      var at = ctx.currentTime + (o.at || 0), s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      s.buffer = nbuf; f.type = o.type || 'bandpass'; f.frequency.value = o.freq || 1500; f.Q.value = o.q || 1;
      g.gain.setValueAtTime(o.vol || 0.3, at); g.gain.exponentialRampToValueAtTime(0.0001, at + o.dur);
      s.connect(f); f.connect(g); g.connect(o.bus || sfxBus); s.start(at, Math.random() * 0.5); s.stop(at + o.dur + 0.02);
    }
    var last = {};
    function gate(k, ms) { var n = now(); if (last[k] && n - last[k] < ms) return false; last[k] = n; return true; }
    var D = 146.83;                                                    // D3, the root of the music
    function hz(semi) { return D * Math.pow(2, semi / 12); }
    var api = {
      init: init, get muted() { return muted; },
      setMuted: function (m) { muted = m; lsSet('bus16_race_mute', m ? '1' : '0'); if (ctx) master.gain.setTargetAtTime(m ? 0 : 0.8, ctx.currentTime, 0.02); },
      tick: function (combo) { if (!gate('tick', 38)) return; tone({ f: 420 + combo * 22, f2: 300 + combo * 16, type: 'triangle', dur: 0.05, vol: 0.16 }); },
      bad: function () { if (!gate('bad', 60)) return; tone({ f: 130, f2: 90, type: 'square', dur: 0.12, vol: 0.14, lp: 600 }); },
      hit: function () { if (!gate('hit', 45)) return; noise({ dur: 0.07, vol: 0.22, freq: 1100, q: 2 }); tone({ f: 700, f2: 260, type: 'sine', dur: 0.08, vol: 0.12 }); },
      hurt: function () { if (!gate('hurt', 120)) return; tone({ f: 110, f2: 55, type: 'sine', dur: 0.16, vol: 0.3 }); noise({ dur: 0.1, vol: 0.12, freq: 500 }); },
      fast: function () { tone({ f: 300, f2: 1000, type: 'sawtooth', dur: 0.2, vol: 0.14, lp: 2400 }); tone({ f: 600, f2: 1500, type: 'square', dur: 0.14, vol: 0.05, at: 0.05, lp: 3000 }); },
      slow: function () { tone({ f: 880, f2: 880, type: 'sine', dur: 0.22, vol: 0.2 }); tone({ f: 660, f2: 440, type: 'sine', dur: 0.32, vol: 0.2, at: 0.12 }); tone({ f: 70, f2: 45, type: 'sine', dur: 0.3, vol: 0.3 }); },
      warn: function (next) { var a = next === 'slow' ? [880, 620] : [620, 880]; tone({ f: a[0], type: 'sine', dur: 0.09, vol: 0.2 }); tone({ f: a[1], type: 'sine', dur: 0.11, vol: 0.22, at: 0.13 }); },
      beep: function () { tone({ f: 523, type: 'square', dur: 0.16, vol: 0.14, lp: 2500 }); },
      go: function () { tone({ f: 1046, type: 'square', dur: 0.38, vol: 0.14, lp: 3000 }); api.horn(0.02, 0.35); },
      horn: function (at, dur) { dur = dur || 0.55; [370, 466].forEach(function (f) { tone({ f: f, type: 'sawtooth', dur: dur, vol: 0.12, at: at || 0, lp: 1600, atk: 0.02 }); }); },
      low: function () { if (!gate('low', 800)) return; tone({ f: 880, type: 'sine', dur: 0.08, vol: 0.15 }); },
      win: function () { [0, 4, 7, 12, 16, 19].forEach(function (s, i) { tone({ f: hz(s + 12), type: 'triangle', dur: 0.28, vol: 0.2, at: i * 0.09, lp: 3000 }); }); api.horn(0.55, 0.5); },
      lose: function () { [7, 5, 3, 0].forEach(function (s, i) { tone({ f: hz(s), f2: hz(s) * 0.97, type: 'sawtooth', dur: 0.34, vol: 0.12, at: i * 0.22, lp: 900 }); }); },
      coin: function (n) { for (var i = 0; i < (n || 1); i++) tone({ f: 1500 + Math.random() * 1200, type: 'sine', dur: 0.09, vol: 0.12, at: i * 0.055 }); },
      clunk: function () { tone({ f: 200, f2: 60, type: 'sine', dur: 0.2, vol: 0.35 }); noise({ dur: 0.08, vol: 0.2, freq: 900, q: 3 }); tone({ f: 330, f2: 200, type: 'triangle', dur: 0.15, vol: 0.1, at: 0.05 }); },
      found: function () { [0, 7, 12].forEach(function (s, i) { tone({ f: hz(s + 12), type: 'triangle', dur: 0.14, vol: 0.16, at: i * 0.08 }); }); },
      ui: function () { if (!gate('ui', 60)) return; tone({ f: 640, f2: 520, type: 'triangle', dur: 0.05, vol: 0.1 }); },

      // the engine: two oscillators through a low-pass filter, pitch follows the speed
      engineStart: function () {
        if (!ctx || eng) return; var o1 = ctx.createOscillator(), o2 = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain();
        o1.type = 'sawtooth'; o2.type = 'square'; f.type = 'lowpass'; f.frequency.value = 400; g.gain.value = 0;
        o1.connect(f); o2.connect(f); f.connect(g); g.connect(sfxBus); o1.start(); o2.start(); eng = { o1: o1, o2: o2, f: f, g: g };
      },
      engineSet: function (v) {
        if (!eng) return; var T = ctx.currentTime, fr = 48 + v * 1.7;
        eng.o1.frequency.setTargetAtTime(fr, T, 0.05); eng.o2.frequency.setTargetAtTime(fr * 0.5, T, 0.05);
        eng.f.frequency.setTargetAtTime(300 + v * 10, T, 0.05); eng.g.gain.setTargetAtTime(0.035 + Math.min(1, v / 110) * 0.05, T, 0.08);
      },
      engineStop: function () { if (!eng) return; var e = eng; eng = null; e.g.gain.setTargetAtTime(0, ctx.currentTime, 0.05); setTimeout(function () { try { e.o1.stop(); e.o2.stop(); } catch (x) {} }, 400); },

      // music: a soft, warm groove (kick, clap, hats, bass, pads, and a little pluck late in the race), A minor.
      // musicSet() makes it faster and louder as the race goes on.
      musicStart: function () {
        if (!ctx || mus) return; bpm = 108; inten = 0; musicBus.gain.cancelScheduledValues(ctx.currentTime); musicBus.gain.value = 0.14;
        var step = 0, next = ctx.currentTime + 0.1, roots = [0, -4, 3, -2], thirds = [3, 4, 4, 4], pent = [0, 3, 5, 7, 10, 12, 15, 12], lm = [0, 2, 4, 3, 5, 4, 2, 1];
        function hzA(semi) { return 110 * Math.pow(2, semi / 12); }
        var iv = setInterval(function () {
          while (next < ctx.currentTime + 0.15) {
            var s16 = step % 16, bar = Math.floor(step / 16) % 4, at = next - ctx.currentTime, sd = 60 / bpm / 4, root = roots[bar];
            if (s16 === 0 || s16 === 8 || (inten > 0.5 && s16 === 10) || (inten > 0.8 && (s16 === 4 || s16 === 12))) tone({ f: 125, f2: 42, type: 'sine', dur: 0.2, vol: 0.8, at: at, bus: musicBus });
            if (s16 === 4 || s16 === 12) noise({ dur: 0.1, vol: 0.3, freq: 1900, q: 0.7, at: at, bus: musicBus });
            if (s16 % 4 === 2) noise({ dur: 0.03, vol: 0.09, freq: 8500, type: 'highpass', at: at, bus: musicBus });
            else if (inten > 0.7 && s16 % 2 === 1) noise({ dur: 0.02, vol: 0.05, freq: 8500, type: 'highpass', at: at, bus: musicBus });
            if (s16 === 0 || s16 === 3 || s16 === 6 || s16 === 8 || s16 === 11 || s16 === 14) tone({ f: hzA(root + (s16 === 3 || s16 === 11 ? 7 : 0)), type: 'triangle', dur: sd * 2, vol: 0.5, at: at, bus: musicBus, lp: 520 });
            if (s16 === 0) [0, thirds[bar], 7].forEach(function (iv2) { tone({ f: hzA(root + 12 + iv2), type: 'sine', dur: sd * 16 * 1.05, vol: 0.08, at: at, bus: musicBus, atk: 0.3, lp: 1500 }); });
            if (inten > 0.5 && s16 % 2 === 0 && (s16 === 2 || s16 === 6 || s16 === 10 || s16 === 14)) tone({ f: hzA(24 + pent[lm[(step >> 1) % 8]]), type: 'triangle', dur: sd * 1.7, vol: 0.05 + 0.08 * inten, at: at, bus: musicBus, lp: 2200 });
            next += sd; step++;
          }
        }, 30);
        mus = { iv: iv };
      },
      // p = how far into the race (0..1): tempo 108 -> 132 bpm by 50 s, then up to 156 in the last 10 s, and louder all the way
      musicSet: function (p) {
        p = Math.max(0, Math.min(1, p)); var e = p * 60; bpm = e <= 50 ? 108 + 24 * (e / 50) : 132 + 24 * ((e - 50) / 10); inten = p;
        if (ctx && musicBus && mus) musicBus.gain.setTargetAtTime(e <= 50 ? 0.14 + 0.2 * (e / 50) : 0.34 + 0.1 * ((e - 50) / 10), ctx.currentTime, 0.15);
      },
      musicStop: function () { if (!mus) return; clearInterval(mus.iv); mus = null; }
    };
    return api;
  })();

  /* ================= styles ================= */
  var css = '' +
    '.rc{position:fixed;inset:0;z-index:90;background:#070b16;color:#eef1f7;font-family:var(--font,system-ui,sans-serif);opacity:0;transition:opacity .22s;-webkit-user-select:none;user-select:none;overflow:hidden}' +
    '.rc[hidden]{display:none}.rc.on{opacity:1}' +
    ':where(.rc) button{font:inherit;color:inherit;border:0;background:none;padding:0;margin:0;cursor:pointer;text-align:inherit;-webkit-tap-highlight-color:transparent;touch-action:manipulation}' +
    ':where(.rc) button:focus-visible{outline:3px solid #ffd58a;outline-offset:2px}' +
    '.rc svg{display:block}' +
    '.rc-in{position:relative;max-width:440px;height:100%;margin:0 auto;display:flex;flex-direction:column}' +
    '.rc section[hidden]{display:none!important}' +
    '.rc-head{display:flex;align-items:center;gap:10px;padding:calc(12px + env(safe-area-inset-top)) 14px 8px}' +
    '.rc-head h2{flex:1;margin:0;font-size:20px;font-weight:800;line-height:1.2;min-width:0}' +
    '.rc-ib{flex:none;width:44px;height:44px;border-radius:50%;display:grid;place-items:center;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.12)}' +
    '[dir=rtl] .rc-ib.back svg{transform:scaleX(-1)}' +
    '.rc-bp{display:flex;align-items:center;gap:7px;height:44px;padding:0 14px 0 6px;border-radius:99px;background:rgba(12,18,34,.8);border:1px solid rgba(255,213,138,.38);font-weight:800;font-size:18px;font-variant-numeric:tabular-nums;position:relative}' +
    '[dir=rtl] .rc-bp{padding:0 6px 0 14px}' +
    '.rc-coin{width:30px;height:30px;border-radius:50%;display:grid;place-items:center;font-size:11px;font-weight:900;color:#5a3600;background:radial-gradient(circle at 35% 30%,#fff1b8,#f7b835 58%,#c9780c);box-shadow:inset 0 1px 0 rgba(255,255,255,.8)}' +
    '.rc-float{position:absolute;top:50px;inset-inline-end:0;font-weight:900;font-size:20px;pointer-events:none;animation:rcfloat 1.3s ease-out forwards;text-shadow:0 2px 6px rgba(0,0,0,.6)}' +
    '.rc-float.neg{color:#ff6b73}.rc-float.pos{color:#5df0a4}' +
    '@keyframes rcfloat{0%{opacity:0;transform:translateY(-8px) scale(.8)}15%{opacity:1;transform:none scale(1.15)}100%{opacity:0;transform:translateY(26px)}}' +
    '.rc-scroll{flex:1;overflow-y:auto;padding:4px 16px calc(24px + env(safe-area-inset-bottom));-webkit-overflow-scrolling:touch}' +
    '.rc-lead{margin:0 0 14px;color:#b7c2d8;font-size:14.5px;line-height:1.55}' +
    '.rc-chips{display:flex;gap:8px;margin:6px 0 14px}' +
    '.rc-chip{flex:1;padding:11px 8px;border-radius:14px;text-align:center;font-weight:700;font-size:14px;background:rgba(255,255,255,.07);border:1.5px solid rgba(255,255,255,.12)}' +
    '.rc-chip.f{background:rgba(229,72,77,.18);border-color:rgba(255,90,98,.55);color:#ffb3b7}' +
    '.rc-chip.s{background:rgba(47,123,255,.18);border-color:rgba(90,160,255,.55);color:#b7d3ff}' +
    '.rc-chip[aria-pressed=true]{background:#ffc43d;color:#3a2400;border-color:#ffc43d;box-shadow:0 3px 0 #a86d05}' +
    '.rc-card{background:#0f1629;border:1px solid rgba(255,255,255,.1);border-radius:18px;padding:14px;margin:0 0 14px}' +
    '.rc-card h3{margin:0 0 4px;font-size:17px;font-weight:800}' +
    '.rc-card .sub{margin:0 0 10px;color:#93a0b8;font-size:13px}' +
    '.rc-lbl{display:block;margin:4px 0 6px;font-size:12.5px;color:#93a0b8;font-weight:600}' +
    '.rc-go{display:block;width:100%;padding:14px;border-radius:15px;text-align:center;font-weight:800;font-size:17px;background:#ffc43d;color:#3a2400;box-shadow:0 4px 0 #a86d05;margin-top:4px}' +
    '.rc-go:active{transform:translateY(2px);box-shadow:0 2px 0 #a86d05}' +
    '.rc-go.alt{background:rgba(255,255,255,.1);color:#eef1f7;box-shadow:none}' +
    '.rc-go[disabled]{opacity:.5}' +
    '.rc-pvp{display:flex;align-items:center;gap:12px;width:100%;padding:12px;border-radius:16px;margin-bottom:10px;background:linear-gradient(180deg,#5aa2ff,#2260e6 60%,#1840a8);box-shadow:inset 0 1.5px 0 rgba(255,255,255,.5),0 6px 16px rgba(20,70,200,.4);color:#fff}' +
    '.rc-pvp[aria-disabled=true]{background:linear-gradient(180deg,#3b455d,#252c3d);box-shadow:0 0 0 1px rgba(255,255,255,.08);color:#aab4c8}' +
    '.rc-pvp .mini{flex:none;display:flex;gap:3px;width:62px}' +
    '.rc-pvp .mini i{flex:1;height:34px;border-radius:5px;background:#fff;opacity:.95;position:relative}' +
    '.rc-pvp .mini i::before{content:"";position:absolute;left:15%;right:15%;top:12%;height:20%;border-radius:2px;background:#10182c}' +
    '.rc-pvp .tx{flex:1;min-width:0}.rc-pvp b{display:block;font-size:18px;font-weight:800}' +
    '.rc-pvp small{display:block;margin-top:2px;font-size:12.5px;font-weight:600;opacity:.95}' +
    '.rc-pvp .pl{flex:none;padding:8px 14px;border-radius:99px;background:#ffc43d;color:#3a2400;font-weight:800;font-size:14px;box-shadow:0 3px 0 #a86d05}' +
    '.rc-pvp[aria-disabled=true] .pl{background:rgba(255,255,255,.12);color:#cfd6e6;box-shadow:none}' +
    '.rc-note{margin:2px 0 12px;font-size:13px;line-height:1.5;color:#ffd58a;background:rgba(244,166,42,.1);border:1px solid rgba(244,166,42,.35);border-radius:12px;padding:10px 12px}' +
    '.rc-how{margin:0;padding:0;list-style:none;display:grid;gap:8px;font-size:13.5px;line-height:1.5;color:#c9d2e4}' +
    '.rc-how li{display:flex;gap:10px;align-items:flex-start}.rc-how .d{flex:none;width:12px;height:12px;border-radius:50%;margin-top:5px}' +
    /* matchmaking */
    '.rc-search{flex:1;display:flex;flex-direction:column}' +
    '.rc-slots{display:grid;gap:10px;padding:8px 16px}' +
    '.rc-slot{display:flex;align-items:center;gap:12px;padding:12px 14px;border-radius:16px;background:#0f1629;border:1px solid rgba(255,255,255,.1);min-height:60px}' +
    '.rc-slot .av{flex:none;width:36px;height:36px;border-radius:50%;display:grid;place-items:center;font-weight:800;color:#10182c}' +
    '.rc-slot.empty .av{background:rgba(255,255,255,.08);color:#93a0b8}' +
    '.rc-slot.empty .av::after{content:"";width:18px;height:18px;border-radius:50%;border:3px solid rgba(255,255,255,.25);border-top-color:#ffd58a;animation:rcspin .8s linear infinite}' +
    '@keyframes rcspin{to{transform:rotate(360deg)}}' +
    '.rc-slot b{font-size:16px}.rc-slot.in{animation:rcpop .35s ease-out}' +
    '@keyframes rcpop{0%{transform:scale(.9);opacity:.3}60%{transform:scale(1.04)}100%{transform:none;opacity:1}}' +
    '.rc-msg{padding:10px 16px;text-align:center;font-size:18px;font-weight:800;min-height:48px}' +
    /* the race */
    '.rc-game{position:relative;flex:1;display:flex;flex-direction:column;direction:ltr;min-height:0}' +
    '.rc-top{display:flex;align-items:center;gap:6px;padding:calc(8px + env(safe-area-inset-top)) 8px 6px;background:#0a0f1c;z-index:3;overflow:hidden}' +
    '.rc-clock{flex:1 1 0;min-width:64px;text-align:center;line-height:1}.rc-clock b{font-size:28px;font-weight:900;font-variant-numeric:tabular-nums}' +
    '.rc-clock.low b{color:#ff6b73;animation:rcblink .5s steps(2) infinite}@keyframes rcblink{50%{opacity:.45}}' +
    '.rc-bar{height:4px;border-radius:2px;background:rgba(255,255,255,.12);margin-top:5px;overflow:hidden}.rc-bar i{display:block;height:100%;width:0;background:#ffc43d}' +
    '.rc-side{flex:0 1 auto;min-width:46px;max-width:72px;font-size:11px;color:#93a0b8;line-height:1.25;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.rc-side b{display:block;font-size:18px;color:#fff;font-variant-numeric:tabular-nums}.rc-top .rc-ib{flex:none;width:38px;height:38px}' +
    '.rc-side.r{text-align:right}' +
    '.rc-board{position:relative;flex:1;min-height:0}' +
    '.rc-board canvas{position:absolute;inset:0;width:100%;height:100%;display:block}' +
    '.rc-banner{position:absolute;left:0;right:0;top:4px;text-align:center;pointer-events:none;z-index:2;text-shadow:0 3px 14px rgba(0,0,0,.7)}' +
    '.rc-banner b{display:block;font-size:48px;font-weight:900;line-height:1;letter-spacing:.02em}' +
    '.rc-banner small{display:block;margin-top:4px;font-size:13.5px;font-weight:700;color:#fff;opacity:.9;padding:0 14px}' +
    '.rc-banner.f b{color:#ff4b55}.rc-banner.s b{color:#4d93ff}' +
    '.rc-banner.pop b{animation:rcbang .28s ease-out}@keyframes rcbang{0%{transform:scale(1.5);opacity:.2}100%{transform:none;opacity:1}}' +
    '.rc-cd{position:absolute;inset:0;display:grid;place-items:center;z-index:4;pointer-events:none;font-size:150px;font-weight:900;color:#fff;text-shadow:0 6px 30px rgba(0,0,0,.8)}' +
    '.rc-cd.pop{animation:rcbang .4s ease-out}' +
    '.rc-btns{display:flex;gap:6px;padding:8px 6px calc(8px + env(safe-area-inset-bottom));background:#0a0f1c;z-index:3}' +
    '.rc-btn{position:relative;flex:1;min-width:0;height:clamp(92px,15vh,128px);border-radius:16px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;overflow:hidden;touch-action:none;' +
    'background:#141b2e;border:2px solid rgba(255,255,255,.12);transition:transform .06s,opacity .1s}' +
    '.rc-btn.dn{transform:scale(.93)}' +
    '.rc-btn .tag{font-size:11px;font-weight:800;max-width:96%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;padding:2px 8px;border-radius:99px;color:#10182c}' +
    '.rc-btn .ico{height:46px;display:grid;place-items:center}.rc-btn .ico svg{height:46px;width:auto}' +
    '.rc-btn .cap{font-size:13px;font-weight:900;letter-spacing:.04em}' +
    '.rc-btn .gas,.rc-btn .brake{fill:#6b7690}.rc-btn .ridge{stroke:#10182c;fill:none}' +
    '.rc-btn .ico .brake,.rc-btn .cap.b{display:none}' +
    '.rc-game.s .rc-btn .ico .gas,.rc-game.s .rc-btn .cap.g{display:none}.rc-game.s .rc-btn .ico .brake{display:block}.rc-game.s .rc-btn .cap.b{display:inline}' +
    '.rc-btn.me{outline:3px solid #ffc43d;outline-offset:-1px}' +
    '.rc-game.f .rc-btn{background:#3a0f14;border-color:#ff4b55;box-shadow:0 0 22px rgba(255,75,85,.55),inset 0 0 18px rgba(255,75,85,.35);animation:rcpulse .5s ease-in-out infinite alternate}' +
    '.rc-game.f .rc-btn .gas{fill:#ff4b55}.rc-game.f .rc-btn .cap{color:#ff8d94}' +
    '.rc-game.s .rc-btn{background:#0d2147;border-color:#4d93ff;box-shadow:0 0 22px rgba(77,147,255,.55),inset 0 0 18px rgba(77,147,255,.35);animation:rcpulse .5s ease-in-out infinite alternate}' +
    '.rc-game.s .rc-btn .brake{fill:#4d93ff}.rc-game.s .rc-btn .cap{color:#9cc3ff}' +
    '.rc-warn{position:absolute;inset:0;pointer-events:none;z-index:2;opacity:0}' +
    '.rc-game.wf .rc-warn{opacity:1;box-shadow:inset 0 0 46px 10px rgba(255,75,85,.9);animation:rcwarn .25s steps(2) infinite}' +
    '.rc-game.ws .rc-warn{opacity:1;box-shadow:inset 0 0 46px 10px rgba(77,147,255,.9);animation:rcwarn .25s steps(2) infinite}' +
    '@keyframes rcwarn{50%{opacity:.3}}' +
    '.rc-banner.warn small{font-size:17px;font-weight:900;animation:rcwarn .25s steps(2) infinite}' +
    '.rc-banner.warn.wf small{color:#ff6b73}.rc-banner.warn.ws small{color:#7db0ff}' +
    '.sim{font-style:normal;font-size:11px;font-weight:800;padding:2px 7px;border-radius:99px;background:rgba(244,166,42,.18);color:#ffd58a;margin-inline-start:6px;white-space:nowrap}' +
    '@keyframes rcpulse{to{transform:scale(1.02)}}' +
    '.rc-game .rc-btn.dn{animation:none}' +
    /* result */
    '.rc-res{flex:1;display:flex;flex-direction:column;overflow-y:auto;padding:calc(18px + env(safe-area-inset-top)) 16px calc(20px + env(safe-area-inset-bottom))}' +
    '.rc-res h2{margin:6px 0 2px;font-size:34px;font-weight:900;text-align:center}.rc-res .sub{text-align:center;color:#93a0b8;margin:0 0 14px;font-size:14px}' +
    '.rc-res.win h2{color:#ffd54a}' +
    '.rc-row{display:flex;align-items:center;gap:10px;padding:11px 12px;border-radius:14px;background:#0f1629;border:1px solid rgba(255,255,255,.08);margin-bottom:8px}' +
    '.rc-row.me{border-color:#ffc43d;background:#1b1a14}' +
    '.rc-row .pl{flex:none;width:30px;text-align:center;font-weight:900;font-size:18px}.rc-row .dot{flex:none;width:12px;height:12px;border-radius:50%}' +
    '.rc-row .nm{flex:1;min-width:0;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.rc-row .ds{flex:none;color:#93a0b8;font-size:13px;font-variant-numeric:tabular-nums}' +
    '.rc-stats{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:6px 0 14px}' +
    '.rc-stats div{background:#0f1629;border-radius:12px;padding:10px 6px;text-align:center;font-size:12px;color:#93a0b8}.rc-stats b{display:block;font-size:18px;color:#fff;font-variant-numeric:tabular-nums}' +
    '.rc-bpl{display:flex;justify-content:space-between;align-items:center;padding:12px 14px;border-radius:14px;margin-bottom:8px;font-weight:800;background:#0f1629;border:1px solid rgba(255,255,255,.08)}' +
    '.rc-bpl.pos{color:#5df0a4;border-color:rgba(93,240,164,.4)}.rc-bpl.neg{color:#ff8d94;border-color:rgba(255,107,115,.35)}' +
    '.rc-coinfall{position:absolute;top:-30px;width:26px;height:26px;pointer-events:none;z-index:6;animation:rcfall linear forwards}' +
    '@keyframes rcfall{to{transform:translateY(110vh) rotate(540deg)}}' +
    '.rc-confirm{position:absolute;inset:0;z-index:20;background:rgba(3,5,10,.82);display:grid;place-items:center;padding:24px}' +
    '.rc-confirm[hidden]{display:none}.rc-confirm .box{background:#0f1629;border:1px solid rgba(255,255,255,.14);border-radius:20px;padding:20px;width:100%;max-width:340px}' +
    '.rc-confirm h3{margin:0 0 6px;font-size:20px}.rc-confirm p{margin:0 0 14px;color:#b7c2d8;font-size:14px;line-height:1.5}' +
    'html.racing,html.racing body{overflow:hidden}';
  function addCss() { if (document.getElementById('rcCss')) return; var s = document.createElement('style'); s.id = 'rcCss'; s.textContent = css; document.head.appendChild(s); }

  /* ================= icons ================= */
  var svgBack = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 6l-6 6 6 6"/></svg>';
  var svgX = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  function svgSound(off) { return '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5v5h3.6l4.4 3.8V5.7L7.6 9.5z"/>' + (off ? '<path d="M16 9.5l5 5M21 9.5l-5 5"/>' : '<path d="M15.6 9a4.2 4.2 0 0 1 0 6M18 6.6a7.6 7.6 0 0 1 0 10.8"/>') + '</svg>'; }
  // every lane has the same pedal: a tall GAS pedal in FAST, a wide BRAKE pedal in SLOW
  var svgGas = '<svg class="gas" viewBox="0 0 44 64"><path class="gas" d="M9 4h26a5 5 0 0 1 5 5l-3 46a5 5 0 0 1-5 4.7H12A5 5 0 0 1 7 55L4 9a5 5 0 0 1 5-5z"/><path class="ridge" stroke-width="3" stroke-linecap="round" d="M12 18h20M12 28h20M12 38h20M12 48h20"/></svg>';
  var svgBrake = '<svg class="brake" viewBox="0 0 76 64"><rect class="brake" x="32" y="1" width="12" height="12" rx="3"/><rect class="brake" x="3" y="11" width="70" height="48" rx="13"/><path class="ridge" stroke-width="3" stroke-linecap="round" d="M14 26h48M14 35h48M14 44h48"/></svg>';
  function coinHtml() { return '<span class="rc-coin">BP</span>'; }

  /* ================= state ================= */
  var root = null, el = {}, G = null, raf = 0, timers = [], open_ = false;
  var prefs = (function () { try { return Object.assign({ n: 3, level: 'pro' }, JSON.parse(lsGet('bus16_race_prefs') || '{}')); } catch (e) { return { n: 3, level: 'pro' }; } })();
  function savePrefs() { lsSet('bus16_race_prefs', JSON.stringify(prefs)); }
  function later(fn, ms) { var id = setTimeout(fn, ms); timers.push(id); return id; }
  function clearTimers() { timers.forEach(clearTimeout); timers = []; }
  function $(s) { return root.querySelector(s); }
  function show(name) {
    ['lobby', 'search', 'game', 'res'].forEach(function (k) { el[k].hidden = k !== name; });
    el.screen = name;
  }

  function build() {
    addCss();
    root = document.createElement('div'); root.id = 'race'; root.className = 'rc'; root.hidden = true; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true');
    root.innerHTML = '<div class="rc-in"><section class="rc-lobby" style="display:flex;flex-direction:column;flex:1;min-height:0"></section><section class="rc-search"></section><section class="rc-game"></section><section class="rc-res" ></section><div class="rc-confirm" hidden></div></div>';
    document.body.appendChild(root);
    el.lobby = root.querySelector('.rc-lobby'); el.search = root.querySelector('.rc-search'); el.game = root.querySelector('.rc-game'); el.res = root.querySelector('.rc-res'); el.confirm = root.querySelector('.rc-confirm');
    el.res.setAttribute('role', 'region');
    addEventListener('keydown', onKey);
    addEventListener('bus16:lang', function () { if (open_ && el.screen === 'lobby') renderLobby(); });
    addEventListener('resize', function () { if (G) sizeCanvas(); });
  }

  /* ================= BP chip ================= */
  function chip(id) { return '<div class="rc-bp" ' + (id ? 'id="' + id + '"' : '') + '>' + coinHtml() + '<b class="n">' + bp() + '</b></div>'; }
  function floatBp(text, kind) {
    var c = root.querySelector('.rc-bp:not([hidden])'); var visible = root.querySelectorAll('.rc-bp'); c = null;
    for (var i = 0; i < visible.length; i++) if (visible[i].offsetParent) c = visible[i];
    if (!c) return; var f = document.createElement('span'); f.className = 'rc-float ' + kind; f.textContent = text; c.appendChild(f); setTimeout(function () { f.remove(); }, 1400);
  }
  function countBp(from, to, ms) {
    var vis = root.querySelectorAll('.rc-bp .n'), n = null; for (var i = 0; i < vis.length; i++) if (vis[i].offsetParent) n = vis[i];
    if (!n) return; var t0 = now();
    (function f() { var k = Math.min(1, (now() - t0) / ms); n.textContent = Math.round(from + (to - from) * k); if (k < 1 && open_) requestAnimationFrame(f); })();
  }

  /* ================= lobby ================= */
  function pvpState() { var u = user(); return !u ? 'guest' : (u.dev || PVP_LIVE) ? 'open' : 'soon'; }
  function headHtml(title, withBack) {
    return '<div class="rc-head"><button class="rc-ib back" id="rcBack" aria-label="' + esc(t('rc.close')) + '">' + (withBack ? svgBack : svgX) + '</button><h2>' + esc(title) + '</h2>' + chip() +
      '<button class="rc-ib" id="rcMute" aria-label="' + esc(t('rc.sound')) + '">' + svgSound(A.muted) + '</button></div>';
  }
  function wireHead(onBack) {
    el.lobby.querySelector('#rcBack').onclick = onBack;
    var m = el.lobby.querySelector('#rcMute'); m.onclick = function () { A.init(); A.setMuted(!A.muted); m.innerHTML = svgSound(A.muted); };
  }
  function renderLobby() {
    var st = pvpState(), pts = bp(), dev = user() && user().dev;
    var lv = ['easy', 'pro', 'legend'].map(function (k) { return '<button class="rc-chip" data-lv="' + k + '" aria-pressed="' + (prefs.level === k) + '">' + esc(t('rc.' + k)) + '</button>'; }).join('');
    var ns = [2, 3, 4].map(function (k) { return '<button class="rc-chip" data-n="' + k + '" aria-pressed="' + (prefs.n === k) + '">' + esc(t('rc.n' + k)) + '</button>'; }).join('');
    var pv = [2, 3, 4].map(function (k) {
      var dis = st !== 'open' || pts < ENTRY, mini = ''; for (var i = 0; i < k; i++) mini += '<i></i>';
      return '<button class="rc-pvp" data-pv="' + k + '" aria-disabled="' + dis + '"><span class="mini">' + mini + '</span><span class="tx"><b>' + esc(t('rc.mode' + k)) + '</b><small>' +
        esc(t('rc.entry', { n: bpTxt(ENTRY) })) + ' · ' + esc(t('rc.win', { n: bpTxt(PRIZE[k]) })) + '</small></span><span class="pl">' + esc(t('rc.play')) + '</span></button>';
    }).join('');
    var note = st === 'guest' ? t('rc.locked.guest') : st === 'soon' ? t('rc.locked.soon') : pts < ENTRY ? t('rc.need', { n: bpTxt(ENTRY) }) : '';
    el.lobby.innerHTML = headHtml(t('rc.title'), true) +
      '<div class="rc-scroll"><p class="rc-lead">' + esc(t('rc.lead')) + '</p>' +
      '<div class="rc-card"><h3>' + esc(t('rc.practice')) + '</h3><p class="sub">' + esc(t('rc.practice.sub')) + '</p><span class="rc-lbl">' + esc(t('rc.bots')) + '</span><div class="rc-chips">' + ns + '</div><span class="rc-lbl">' + esc(t('rc.lvl')) + '</span><div class="rc-chips">' + lv + '</div><button class="rc-go" id="rcPractice">' + esc(t('rc.start')) + '</button></div>' +
      '<div class="rc-card"><h3>' + esc(t('rc.pvp')) + '</h3><p class="sub">' + esc(t('rc.pvp.sub')) + '</p>' + (note ? '<div class="rc-note">' + esc(note) + '</div>' : '') + pv +
      (dev && st === 'open' ? '<p class="sub" style="margin:4px 0 0">' + esc(t('rc.test')) + '</p>' : '') + '</div>' +
      '<div class="rc-card"><h3>' + esc(t('rc.how.title')) + '</h3><ul class="rc-how"><li><span class="d" style="background:#ff4b55"></span><span>' + esc(t('rc.how1')) + '</span></li><li><span class="d" style="background:#4d93ff"></span><span>' + esc(t('rc.how2')) + '</span></li><li><span class="d" style="background:#ffc43d"></span><span>' + esc(t('rc.how3')) + '</span></li></ul></div>' + '</div>';
    wireHead(close);
    el.lobby.querySelectorAll('[data-n]').forEach(function (b) { b.onclick = function () { prefs.n = +b.dataset.n; savePrefs(); A.ui(); renderLobby(); }; });
    el.lobby.querySelectorAll('[data-lv]').forEach(function (b) { b.onclick = function () { prefs.level = b.dataset.lv; savePrefs(); A.ui(); renderLobby(); }; });
    el.lobby.querySelector('#rcPractice').onclick = function () { A.init(); startRace({ mode: 'practice', n: prefs.n, level: prefs.level }); };
    el.lobby.querySelectorAll('[data-pv]').forEach(function (b) {
      b.onclick = function () {
        A.init();
        if (st === 'guest') { close(); setTimeout(function () { if (window.bus16SignInSheet) window.bus16SignInSheet(t('rc.locked.guest'), false, 'index.html'); }, 260); return; }
        if (b.getAttribute('aria-disabled') === 'true') { A.bad(); return; }
        findMatch(+b.dataset.pv);
      };
    });
  }

  /* ================= matchmaking (simulated for now) ================= */
  var HANDLES = ['karim_aley', 'nour_16', 'sami_bhamdoun', 'tony_k', 'layal.88', 'hadi_mtn', 'rita_j', 'elie_kola', 'maya_beirut', 'joe_16bus', 'zeina.s', 'fadi_99'];
  function pick(a, r) { return a[Math.floor(r() * a.length)]; }
  function findMatch(n) {
    clearTimers(); var r = C.rng((Math.random() * 4294967295) >>> 0), names = [], used = {};
    while (names.length < n - 1) { var h = pick(HANDLES, r); if (!used[h]) { used[h] = 1; names.push(h); } }
    show('search');
    var slotsHtml = function (filled) {
      var o = '<div class="rc-slot in"><span class="av" style="background:' + COLORS[0] + '">' + esc((user().username || 'me').charAt(0).toUpperCase()) + '</span><b>' + esc(user().username || t('rc.you')) + ' · ' + esc(t('rc.you')) + '</b></div>';
      for (var i = 0; i < n - 1; i++) {
        o += i < filled ? '<div class="rc-slot in" data-i="' + i + '"><span class="av" style="background:' + COLORS[i + 1] + '">' + esc(names[i].charAt(0).toUpperCase()) + '</span><b>' + esc(names[i]) + (PVP_LIVE ? '' : '<i class="sim">' + esc(t('rc.sim')) + '</i>') + '</b></div>'
          : '<div class="rc-slot empty"><span class="av"></span><b style="color:#93a0b8;font-weight:600">' + esc(t('rc.waiting')) + '</b></div>';
      }
      return o;
    };
    var paint = function (filled, msg) {
      el.search.innerHTML = '<div class="rc-head"><button class="rc-ib back" id="rcSBack" aria-label="' + esc(t('rc.cancel')) + '">' + svgBack + '</button><h2>' + esc(t('rc.mode' + n)) + '</h2>' + chip() + '</div>' +
        '<div class="rc-msg" id="rcSMsg">' + esc(msg) + '</div><div class="rc-slots">' + slotsHtml(filled) + '</div>' +
        '<div style="padding:12px 16px"><button class="rc-go alt" id="rcSCancel">' + esc(t('rc.cancel')) + '</button></div>';
      var cancel = function () { clearTimers(); show('lobby'); renderLobby(); };
      el.search.querySelector('#rcSBack').onclick = cancel; var c2 = el.search.querySelector('#rcSCancel'); if (c2) c2.onclick = cancel;
    };
    paint(0, t('rc.search')); var filled = 0, at = 700;
    for (var i = 0; i < n - 1; i++) (function (i) {
      at += 600 + r() * 1500;
      later(function () { filled = i + 1; paint(filled, t('rc.search')); A.ui(); }, at);
    })(i);
    later(function () {
      A.found(); paint(n - 1, t('rc.found')); var c2 = el.search.querySelector('#rcSCancel'); if (c2) c2.hidden = true;
      later(function () {                                                     // the entry fee leaves your balance, in front of your eyes
        var before = bp(), res = window.bus16DevAddPoints ? window.bus16DevAddPoints(-ENTRY) : null;
        Promise.resolve(res).then(function (r2) {
          if (!r2 || !r2.ok) { A.bad(); show('lobby'); renderLobby(); return; }
          A.clunk(); floatBp('−' + ENTRY, 'neg'); countBp(before, before - ENTRY, 700);
          el.search.querySelector('#rcSMsg').textContent = t('rc.entryPaid', { n: bpTxt(ENTRY) });
          later(function () { startRace({ mode: 'pvp', n: n, names: names, paid: true }); }, 1500);
        });
      }, 700);
    }, at + 700);
  }

  /* ================= the race ================= */
  function startRace(o) {
    clearTimers(); var n = o.n, seed = (Math.random() * 4294967295) >>> 0, meLane = n === 4 ? 2 : 1, P = [], bots = [], r = C.rng(seed + 5), others = 0;
    var u = user();
    for (var i = 0; i < n; i++) {
      if (i === meLane) { P.push({ me: true, name: (u && u.username) || t('rc.you'), color: COLORS[0] }); bots.push(null); continue; }
      others++;
      P.push({ me: false, name: o.mode === 'pvp' ? o.names[others - 1] : t('rc.bot' + others), color: COLORS[others] });
      var lvl = o.mode === 'pvp' ? 'rival' : o.level;   // simulated PvP players: a bit stronger than Pro
      bots.push(C.makeBot(lvl, i, seed));
    }
    G = { mode: o.mode, n: n, me: meLane, P: P, bots: bots, seed: seed, s: C.create({ seed: seed, n: n }), taps: [], used: 0, phase: 'cd', cdStart: now(), t0: 0, lastType: null, flashT: -9999, flashType: 'fast',
      sim: o.mode === 'pvp' && !PVP_LIVE, parts: [], hurtT: [], boostT: [], cdN: 4, paid: !!o.paid, level: o.level, prefsN: n, myTaps: 0, lowN: 4, endAt: 0, W: 0, H: 0, pendingFx: [] };
    for (i = 0; i < n; i++) { G.hurtT.push(-9999); G.boostT.push(-9999); }
    renderGame(); show('game'); sizeCanvas(); document.documentElement.classList.add('racing');
    cancelAnimationFrame(raf); raf = requestAnimationFrame(frame);
  }

  function renderGame() {
    var n = G.n, btns = '';
    for (var i = 0; i < n; i++) {
      var me = i === G.me, p = G.P[i];
      btns += '<button class="rc-btn' + (me ? ' me' : '') + '" data-lane="' + i + '" aria-label="' + esc(t('rc.gas') + ' / ' + t('rc.brake') + ' ' + p.name) + '"><span class="tag" style="background:' + p.color + '">' + esc(me ? t('rc.you') : p.name) + '</span><span class="ico">' + svgGas + svgBrake + '</span><span class="cap g">' + esc(t('rc.gas')) + '</span><span class="cap b">' + esc(t('rc.brake')) + '</span></button>';
    }
    el.game.className = 'rc-game';
    el.game.innerHTML = '<div class="rc-top"><div class="rc-side"><span>' + esc(t('rc.pos')) + '</span><b id="rcPos">–</b></div><div class="rc-clock" id="rcClock"><b id="rcTime">1:00</b><div class="rc-bar"><i id="rcBar"></i></div></div>' +
      '<div class="rc-side r"><span>' + esc(t('rc.kmh')) + '</span><b id="rcSpd">0</b></div><button class="rc-ib" id="rcGMute" aria-label="' + esc(t('rc.sound')) + '">' + svgSound(A.muted) + '</button><button class="rc-ib" id="rcQuit" aria-label="' + esc(t('rc.quit.yes')) + '">' + svgX + '</button></div>' +
      '<div class="rc-board" id="rcBoard"><canvas id="rcCv"></canvas><div class="rc-warn"></div><div class="rc-banner" id="rcBanner"><b></b><small></small></div><div class="rc-cd" id="rcCd"></div></div>' +
      '<div class="rc-btns" id="rcBtns">' + btns + '</div>';
    G.cv = el.game.querySelector('#rcCv'); G.cx = G.cv.getContext('2d');
    el.game.querySelectorAll('.rc-btn').forEach(function (b) {
      b.addEventListener('pointerdown', function (e) { e.preventDefault(); press(+b.dataset.lane); b.classList.add('dn'); });
      var up = function () { b.classList.remove('dn'); }; b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('pointerleave', up);
    });
    el.game.querySelector('#rcQuit').onclick = askQuit;
    var gm = el.game.querySelector('#rcGMute'); gm.onclick = function () { A.setMuted(!A.muted); gm.innerHTML = svgSound(A.muted); };
    G.dom = { pos: el.game.querySelector('#rcPos'), time: el.game.querySelector('#rcTime'), bar: el.game.querySelector('#rcBar'), spd: el.game.querySelector('#rcSpd'), clock: el.game.querySelector('#rcClock'), banner: el.game.querySelector('#rcBanner'), cd: el.game.querySelector('#rcCd') };
  }
  function sizeCanvas() {
    if (!G || !G.cv) return; var b = G.cv.parentNode, dpr = Math.min(2, window.devicePixelRatio || 1);
    G.W = b.clientWidth; G.H = b.clientHeight; G.cv.width = Math.round(G.W * dpr); G.cv.height = Math.round(G.H * dpr); G.dpr = dpr;
  }

  function press(lane) {
    if (!G || G.phase !== 'run' || G.s.done) return;
    var rt = now() - G.t0; G.taps.push({ t: rt, from: G.me, to: lane }); G.myTaps++;
  }
  function onKey(e) {
    if (!open_) return;
    if (e.key === 'Escape') { if (el.screen === 'game') { askQuit(); } else if (el.screen === 'lobby') close(); return; }
    if (el.screen === 'game' && /^[1-4]$/.test(e.key) && !e.repeat && +e.key <= G.n) press(+e.key - 1);
  }

  function spawn(type, x, y, n) {
    if (reduce) n = Math.ceil(n / 3);
    for (var i = 0; i < n; i++) {
      var a = Math.random() * 6.283, sp = 30 + Math.random() * 90, p = { type: type, x: x, y: y, vx: Math.cos(a) * sp * (type === 'smoke' ? 0.2 : 1), vy: Math.sin(a) * sp * (type === 'smoke' ? 0.2 : 1), life: 0, max: 0.35 + Math.random() * 0.4, s: 3 + Math.random() * 4 };
      if (type === 'smoke') { p.vy = 60 + Math.random() * 60; p.max = 0.5 + Math.random() * 0.4; p.s = 5 + Math.random() * 6; }
      if (type === 'fire') { p.vy = 90 + Math.random() * 100; p.vx *= 0.25; }
      if (G.parts.length < 220) G.parts.push(p);
    }
  }

  function tickTo(rt) {
    var s = G.s, C_ = C;
    while (!s.done && s.t + C_.CFG.TICK <= rt) {
      for (var i = 0; i < G.n; i++) if (G.bots[i]) { var x = G.bots[i](s, s.t); if (x) G.taps.push(x); }
      var a = C_.advance(s, s.t + C_.CFG.TICK, G.taps, G.used); G.used = a.used;
      for (var k = 0; k < a.events.length; k++) onEvent(a.events[k]);
      var ph = C_.phaseAt(s.schedule, s.t).type; if (ph !== G.lastType) onPhase(ph);
    }
  }
  function onEvent(ev) {
    var tp = ev.tap, me = G.me, res = ev.res; if (res === 'ignored') return;
    var tgt = tp.to;
    if (tp.from === me) {
      var combo = G.s.buses[me].combo;
      if (res === 'ok') { A.tick(combo); G.boostT[me] = now(); }
      else if (res === 'hit') { A.hit(); }
      else A.bad();
    }
    if (res === 'hit') { G.hurtT[tgt] = now(); if (tgt === me && tp.from !== me) A.hurt(); if (Math.random() < 0.5) G.pendingFx.push({ type: 'ice', lane: tgt }); }
    if (res === 'ok' && tp.from !== me && Math.random() < 0.25) G.boostT[tp.from] = now();
  }
  function onPhase(type) {
    var first = G.lastType === null; G.lastType = type; G.flashT = now(); G.flashType = type;
    el.game.classList.remove('f', 's', 'wf', 'ws'); el.game.classList.add(type === 'fast' ? 'f' : 's'); G.warn = null;
    var b = G.dom.banner; b.className = 'rc-banner pop ' + (type === 'fast' ? 'f' : 's');
    b.querySelector('b').textContent = t(type === 'fast' ? 'rc.fast' : 'rc.slow'); b.querySelector('small').textContent = t(type === 'fast' ? 'rc.fast.hint' : 'rc.slow.hint');
    void b.offsetWidth;
    if (!first) { if (type === 'fast') A.fast(); else A.slow(); try { navigator.vibrate && navigator.vibrate(18); } catch (e) {} }
  }

  function frame(ts) {
    if (!G) return; raf = requestAnimationFrame(frame);
    if (!G.pendingFx) G.pendingFx = [];
    var tnow = now(), dom = G.dom;
    if (G.phase === 'cd') {
      var el_ = tnow - G.cdStart, nn = Math.ceil((C.CFG.COUNTDOWN - el_) / 1000);
      if (nn !== G.cdN && nn > 0) { G.cdN = nn; dom.cd.textContent = nn; dom.cd.classList.remove('pop'); void dom.cd.offsetWidth; dom.cd.classList.add('pop'); A.beep(); }
      if (el_ >= C.CFG.COUNTDOWN) {
        G.phase = 'run'; G.t0 = tnow; dom.cd.textContent = ''; A.go(); A.engineStart(); A.musicStart();
        tickTo(0); onPhase(C.phaseAt(G.s.schedule, 0).type);
      }
    }
    var rt = 0;
    if (G.phase === 'run') {
      rt = tnow - G.t0; tickTo(rt);
      var left = Math.max(0, G.s.duration - G.s.t), sec = Math.ceil(left / 1000);
      dom.time.textContent = Math.floor(sec / 60) + ':' + ('0' + (sec % 60)).slice(-2); dom.bar.style.width = (G.s.t / G.s.duration * 100) + '%';
      dom.clock.classList.toggle('low', left <= 10000);
      A.musicSet(G.s.t / G.s.duration);
      // 0.5 s warning before every real FAST <-> SLOW switch
      var segs = G.segs || (G.segs = C.segments(G.s.schedule)), ks = -1, wt = null;
      for (var q2 = 0; q2 < segs.length; q2++) if (rt < segs[q2].t1) { ks = q2; break; }
      if (ks >= 0 && ks < segs.length - 1 && segs[ks].t1 - rt <= 500 && !G.s.done) wt = segs[ks + 1].type;
      if (wt !== G.warn) {
        G.warn = wt;
        if (wt) {
          el.game.classList.add(wt === 'slow' ? 'ws' : 'wf'); A.warn(wt);
          dom.banner.classList.add('warn', wt === 'slow' ? 'ws' : 'wf'); dom.banner.querySelector('small').textContent = t('rc.warn.' + wt);
        } else el.game.classList.remove('wf', 'ws');
      }
      if (sec <= 3 && sec !== G.lowN && sec > 0) { G.lowN = sec; A.low(); }
      var order = C.ranking(G.s), place = order.indexOf(G.me) + 1; dom.pos.textContent = t('rc.p' + place);
      var v = G.s.buses[G.me].v; dom.spd.textContent = Math.round(v); A.engineSet(v);
      if (G.s.done) { finishRace(); }
    }
    render(tnow, rt);
  }

  /* ----- drawing ----- */
  function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  function drawBus(c, cx, cy, w, h, col, st) {
    c.save(); c.translate(cx, cy);
    if (st.shake) c.translate((Math.random() - .5) * 5, 0);
    if (st.you) { c.shadowColor = '#ffc43d'; c.shadowBlur = 22; }
    else { c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = 12; c.shadowOffsetY = 4; }
    var x = -w / 2, y = -h / 2;
    // wheels
    c.shadowBlur = 0; c.fillStyle = '#0b0d14'; var ww = w * 0.1, wh = h * 0.13;
    [[-w / 2 - ww * 0.5, y + h * 0.17], [w / 2 - ww * 0.5, y + h * 0.17], [-w / 2 - ww * 0.5, y + h * 0.7], [w / 2 - ww * 0.5, y + h * 0.7]].forEach(function (p) { rr(c, p[0], p[1], ww, wh, 2); c.fill(); });
    // body
    if (st.you) { c.shadowColor = '#ffc43d'; c.shadowBlur = 20; }
    var g = c.createLinearGradient(x, 0, x + w, 0); g.addColorStop(0, '#cfd6e0'); g.addColorStop(.18, '#ffffff'); g.addColorStop(.82, '#f1f4f8'); g.addColorStop(1, '#bcc4d0');
    c.fillStyle = g; rr(c, x, y, w, h, w * 0.2); c.fill(); c.shadowBlur = 0;
    // windshield band (front is at the top)
    c.fillStyle = '#10182c'; rr(c, x + w * 0.09, y + h * 0.045, w * 0.82, h * 0.17, w * 0.1); c.fill();
    c.fillStyle = 'rgba(160,200,255,.25)'; rr(c, x + w * 0.14, y + h * 0.06, w * 0.34, h * 0.05, 2); c.fill();
    // roof, vents and the lane-colour stripe
    c.fillStyle = '#e6eaf0'; rr(c, x + w * 0.1, y + h * 0.26, w * 0.8, h * 0.62, w * 0.1); c.fill();
    c.fillStyle = col; c.fillRect(x + w * 0.1, y + h * 0.52, w * 0.8, h * 0.05);
    c.fillStyle = '#c3cad6'; rr(c, x + w * 0.24, y + h * 0.31, w * 0.52, h * 0.07, 3); c.fill(); rr(c, x + w * 0.24, y + h * 0.78, w * 0.52, h * 0.07, 3); c.fill();
    // roof "16" sign
    c.fillStyle = '#10182c'; c.beginPath(); c.arc(0, y + h * 0.43, w * 0.2, 0, 6.283); c.fill();
    c.fillStyle = '#ffd58a'; c.font = '900 ' + Math.round(w * 0.24) + 'px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('16', 0, y + h * 0.435);
    // mirrors, lights
    c.fillStyle = '#10182c'; c.fillRect(x - w * 0.08, y + h * 0.2, w * 0.08, h * 0.04); c.fillRect(x + w, y + h * 0.2, w * 0.08, h * 0.04);
    c.fillStyle = st.fast ? '#fff6c8' : '#e9dfae'; rr(c, x + w * 0.06, y - 1, w * 0.18, h * 0.03, 2); c.fill(); rr(c, x + w * 0.76, y - 1, w * 0.18, h * 0.03, 2); c.fill();
    c.fillStyle = st.brake ? '#ff2a36' : '#8a1b22'; if (st.brake) { c.shadowColor = '#ff2a36'; c.shadowBlur = 12; } rr(c, x + w * 0.05, y + h - h * 0.035, w * 0.2, h * 0.03, 2); c.fill(); rr(c, x + w * 0.75, y + h - h * 0.035, w * 0.2, h * 0.03, 2); c.fill(); c.shadowBlur = 0;
    if (st.hurt) { c.fillStyle = 'rgba(80,150,255,.45)'; rr(c, x, y, w, h, w * 0.2); c.fill(); }
    c.restore();
  }
  function fmtDist(m) { return m < 1000 ? Math.round(m) + ' m' : (m / 1000).toFixed(1) + ' km'; }
  function render(tnow, rt) {
    var c = G.cx, W = G.W, H = G.H, n = G.n, s = G.s; if (!W) return;
    c.setTransform(G.dpr, 0, 0, G.dpr, 0, 0);
    var type = G.lastType || 'fast', fl = Math.max(0, 1 - (tnow - G.flashT) / 450);
    // asphalt + phase colour (it changes the very instant the phase changes)
    c.fillStyle = '#171c28'; c.fillRect(0, 0, W, H);
    var tint = type === 'fast' ? '255,60,72' : '56,130,255';
    c.fillStyle = 'rgba(' + tint + ',' + (0.14 + 0.34 * fl) + ')'; c.fillRect(0, 0, W, H);
    var vg = c.createLinearGradient(0, 0, 0, H); vg.addColorStop(0, 'rgba(' + tint + ',.28)'); vg.addColorStop(.5, 'rgba(' + tint + ',0)'); vg.addColorStop(1, 'rgba(' + tint + ',.22)'); c.fillStyle = vg; c.fillRect(0, 0, W, H);
    // positions (smooth between steps)
    var alpha = G.phase === 'run' ? Math.max(0, Math.min(1, (rt - s.t) / C.CFG.TICK)) : 0, xs = [], mx = -1;
    for (var i = 0; i < n; i++) { var b = s.buses[i]; xs[i] = b.x + b.v / 3.6 * (C.CFG.TICK / 1000) * alpha; if (xs[i] > mx) mx = xs[i]; }
    var laneW = W / n, scroll = xs[G.me] * PXM;
    // lane lines (dashed, scrolling with the leader)
    c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 3; c.setLineDash([26, 22]); c.lineDashOffset = -(scroll % 48);
    for (i = 1; i < n; i++) { c.beginPath(); c.moveTo(i * laneW, 0); c.lineTo(i * laneW, H); c.stroke(); }
    c.setLineDash([]);
    c.fillStyle = 'rgba(255,196,61,.9)'; c.fillRect(0, 0, 4, H); c.fillRect(W - 4, 0, 4, H);
    // little road marks that make speed visible
    c.fillStyle = 'rgba(255,255,255,.07)'; for (i = 0; i < n; i++) { var oy = (scroll * 1.0 + i * 91) % 160; for (var yy = -160; yy < H + 160; yy += 160) c.fillRect(i * laneW + laneW * 0.2, yy + oy, 2, 28); }
    // buses. The camera follows YOUR bus. Gaps are squeezed on a log scale, so a rival who is a little ahead or behind
    // stays on screen; only past DMAX metres does the bus leave and a pointer with the real distance take its place.
    var bw = Math.min(laneW * 0.5, 58, H * 0.085), bh = bw * 2.1, bandTop = 86, meL = G.me;
    var meY = bandTop + (H - bandTop) * 0.56, upR = Math.max(10, meY - (bandTop + 30 + bh / 2)), dnR = Math.max(10, (H - 28 - bh / 2) - meY);
    var D0 = 14, DMAX = 110, LK = Math.log(1 + DMAX / D0), order = [], ptrs = [];
    // the start line: a chequered strip across all lanes where the buses begin, it rolls away behind you as you drive
    var ly = meY - bh / 2 - 52 + xs[meL] * PXM;
    if (ly < H + 30) {
      var sq = 11, cols = Math.ceil((W - 8) / sq);
      c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(4, ly + 2, W - 8, sq * 2 + 2);
      for (var rw = 0; rw < 2; rw++) for (var cl = 0; cl < cols; cl++) { c.fillStyle = (rw + cl) % 2 ? '#10131c' : '#f4f6fb'; c.fillRect(4 + cl * sq, ly + rw * sq, Math.min(sq, W - 4 - 4 - cl * sq), sq); }
      c.fillStyle = 'rgba(255,255,255,.9)'; c.font = '900 11px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillText(t('rc.startline'), W / 2, ly - 5);
    }
    for (i = 0; i < n; i++) order.push(i); order.sort(function (a, b) { return xs[b] - xs[a]; });
    var rank = C.ranking(s), nt = tnow;
    for (var q = n - 1; q >= 0; q--) {
      i = order[q]; var d = xs[i] - xs[meL], ad = Math.abs(d), cx = i * laneW + laneW / 2, bus = s.buses[i];
      if (i !== meL && ad >= DMAX) { ptrs.push({ i: i, d: d, cx: cx }); G.P[i]._cy = null; continue; }
      var f = Math.log(1 + ad / D0) / LK, cy = d >= 0 ? meY - upR * f : meY + dnR * f;
      G.P[i]._cy = cy;
      // speed streaks behind
      var sl = Math.min(1, bus.v / 90); if (sl > 0.05) { c.strokeStyle = 'rgba(255,255,255,' + (0.1 + 0.18 * sl) + ')'; c.lineWidth = 2; for (var k = -1; k <= 1; k += 2) { var yo = (nt * 0.9 + k * 37 + i * 13) % 60; c.beginPath(); c.moveTo(cx + k * bw * 0.62, cy + bh / 2 + yo); c.lineTo(cx + k * bw * 0.62, cy + bh / 2 + yo + 20 + 40 * sl); c.stroke(); } }
      // headlight beam
      if (type === 'fast') { var bg = c.createLinearGradient(0, cy - bh / 2, 0, cy - bh / 2 - bh * 0.9); bg.addColorStop(0, 'rgba(255,246,200,.28)'); bg.addColorStop(1, 'rgba(255,246,200,0)'); c.fillStyle = bg; c.beginPath(); c.moveTo(cx - bw * 0.35, cy - bh / 2); c.lineTo(cx - bw * 0.7, cy - bh / 2 - bh * 0.9); c.lineTo(cx + bw * 0.7, cy - bh / 2 - bh * 0.9); c.lineTo(cx + bw * 0.35, cy - bh / 2); c.fill(); }
      var hurt = nt - G.hurtT[i] < 260, boost = nt - G.boostT[i] < 160;
      if (G.phase === 'run' && Math.random() < 0.55 * sl) spawn('smoke', cx + (Math.random() - .5) * bw * 0.5, cy + bh / 2, 1);
      if (boost && Math.random() < 0.6) spawn('fire', cx + (Math.random() - .5) * bw * 0.4, cy + bh / 2, 1);
      drawBus(c, cx, cy, bw, bh, G.P[i].color, { you: i === G.me, fast: type === 'fast', brake: type === 'slow' || hurt, hurt: hurt, shake: hurt });
      // name tag with the place
      var place = rank.indexOf(i) + 1, label = '#' + place + ' ' + (i === G.me ? t('rc.you') : G.P[i].name);
      c.font = '800 12px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; var tw = Math.min(laneW - 6, c.measureText(label).width + 16);
      c.fillStyle = i === G.me ? '#ffc43d' : 'rgba(10,15,28,.82)'; rr(c, cx - tw / 2, cy - bh / 2 - 24, tw, 20, 10); c.fill();
      c.fillStyle = i === G.me ? '#3a2400' : '#fff'; var shown = label; while (shown.length > 3 && c.measureText(shown).width > tw - 10) shown = shown.slice(0, -2); if (shown !== label) shown += '…'; c.fillText(shown, cx, cy - bh / 2 - 14);
      // how far this rival really is from you (the picture is squeezed, so say the true number)
      if (i !== meL) {
        var dt2 = (d > 0 ? '▲ ' : '▼ ') + fmtDist(ad); c.font = '800 11px sans-serif'; var dw = c.measureText(dt2).width + 14;
        c.fillStyle = 'rgba(10,15,28,.82)'; rr(c, cx - dw / 2, cy + bh / 2 + 4, dw, 17, 8.5); c.fill(); c.fillStyle = G.P[i].color; c.fillText(dt2, cx, cy + bh / 2 + 13);
      }
    }
    // pointers for the buses that are too far to show: a pill at the edge of their lane with the real distance
    ptrs.forEach(function (pt) {
      var ahead = pt.d > 0, col = G.P[pt.i].color, txt = '#' + (rank.indexOf(pt.i) + 1) + ' ' + (ahead ? '▲' : '▼') + ' ' + fmtDist(Math.abs(pt.d));
      c.font = '800 13px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
      var pw = Math.min(laneW - 10, c.measureText(txt).width + 18), ph = 26, px = pt.cx - pw / 2, py = ahead ? bandTop + 6 : H - ph - 6;
      var gg = c.createLinearGradient(0, ahead ? bandTop : H, 0, ahead ? bandTop + 64 : H - 64); gg.addColorStop(0, col); gg.addColorStop(1, 'rgba(0,0,0,0)');
      c.globalAlpha = 0.28; c.fillStyle = gg; c.fillRect(pt.cx - laneW / 2 + 2, ahead ? bandTop : H - 64, laneW - 4, 64); c.globalAlpha = 1;
      c.fillStyle = 'rgba(10,15,28,.92)'; rr(c, px, py, pw, ph, 13); c.fill(); c.lineWidth = 3; c.strokeStyle = col; rr(c, px, py, pw, ph, 13); c.stroke();
      c.fillStyle = '#fff'; var sh2 = txt; while (sh2.length > 4 && c.measureText(sh2).width > pw - 12) sh2 = sh2.slice(0, -1); c.fillText(sh2, pt.cx, py + ph / 2 + 1);
    });
    // pending effects (ice on hit buses)
    if (G.pendingFx) { G.pendingFx.forEach(function (f) { var p = G.P[f.lane]; if (p && p._cy != null) spawn('ice', f.lane * laneW + laneW / 2, p._cy - bh * 0.1, 3); }); G.pendingFx.length = 0; }
    // particles
    var dt = Math.min(0.05, (tnow - (G.lastDraw || tnow)) / 1000); G.lastDraw = tnow;
    for (i = G.parts.length - 1; i >= 0; i--) {
      var p = G.parts[i]; p.life += dt; if (p.life >= p.max) { G.parts.splice(i, 1); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt; var k2 = 1 - p.life / p.max;
      if (p.type === 'smoke') { c.fillStyle = 'rgba(210,215,225,' + 0.22 * k2 + ')'; c.beginPath(); c.arc(p.x, p.y, p.s * (1.5 - k2), 0, 6.283); c.fill(); }
      else if (p.type === 'fire') { c.fillStyle = 'rgba(255,' + Math.round(80 + 140 * k2) + ',40,' + k2 + ')'; c.beginPath(); c.arc(p.x, p.y, p.s * k2 + 1, 0, 6.283); c.fill(); }
      else { c.fillStyle = 'rgba(150,200,255,' + k2 + ')'; c.fillRect(p.x - p.s / 2, p.y - p.s / 2, p.s, p.s * 1.6); }
    }
  }

  function askQuit() {
    if (!G || G.phase === 'end') return; var paid = G.mode === 'pvp' && G.paid;
    el.confirm.hidden = false;
    el.confirm.innerHTML = '<div class="box"><h3>' + esc(t('rc.quit')) + '</h3><p>' + esc(paid ? t('rc.quit.pvp', { n: bpTxt(ENTRY) }) : t('rc.quit.free')) + '</p><button class="rc-go alt" id="rcKeep">' + esc(t('rc.quit.no')) + '</button><button class="rc-go" id="rcQuitYes" style="margin-top:10px;background:#e5484d;color:#fff;box-shadow:0 4px 0 #8f2a2e">' + esc(t('rc.quit.yes')) + '</button></div>';
    el.confirm.querySelector('#rcKeep').onclick = function () { el.confirm.hidden = true; };
    el.confirm.querySelector('#rcQuitYes').onclick = function () { el.confirm.hidden = true; endGame(); show('lobby'); renderLobby(); };
  }
  function endGame() { cancelAnimationFrame(raf); clearTimers(); A.engineStop(); A.musicStop(); G = null; document.documentElement.classList.remove('racing'); }

  function finishRace() {
    if (G.phase === 'end') return; G.phase = 'end'; A.engineStop(); A.musicStop(); A.horn(0, 0.7);
    var b = G.dom.banner; b.className = 'rc-banner pop'; b.querySelector('b').textContent = t('rc.time'); b.querySelector('b').style.color = '#fff'; b.querySelector('small').textContent = '';
    el.game.classList.remove('f', 's');
    var g = G; later(function () { results(g); }, 1700);
  }

  /* ================= results ================= */
  function results(g) {
    if (!G || G !== g) return; var s = g.s, order = C.ranking(s), place = order.indexOf(g.me) + 1, won = place === 1, pvp = g.mode === 'pvp' && g.paid, prize = PRIZE[g.n], me = s.buses[g.me];
    var rows = order.map(function (lane, k) {
      var b = s.buses[lane], p = g.P[lane];
      return '<div class="rc-row' + (p.me ? ' me' : '') + '"><span class="pl">' + (k + 1) + '</span><span class="dot" style="background:' + p.color + '"></span><span class="nm">' + esc(p.me ? t('rc.you') + ' · ' + p.name : p.name) + (g.sim && !p.me ? '<i class="sim">' + esc(t('rc.sim')) + '</i>' : '') + '</span><span class="ds">' + (b.x / 1000).toFixed(2) + ' ' + esc(t('rc.km')) + '</span></div>';
    }).join('');
    var bpLines = '';
    if (pvp) bpLines = won ? '<div class="rc-bpl pos"><span>' + esc(t('rc.prize')) + '</span>' + bpHtml('+' + prize + ' BP') + '</div>' : '<div class="rc-bpl neg"><span>' + esc(t('rc.lost', { n: bpTxt(ENTRY) })) + '</span>' + bpHtml('−' + ENTRY + ' BP') + '</div>';
    else bpLines = '<div class="rc-bpl"><span>' + esc(t('rc.kept')) + '</span><span></span></div>';
    var tps = (me.taps / (s.duration / 1000)).toFixed(1);
    el.res.className = 'rc-res' + (won ? ' win' : '');
    var canAgain = g.mode === 'practice' || (user() && user().dev && bp() + (won ? prize : 0) >= ENTRY);
    el.res.innerHTML = '<div style="display:flex;justify-content:flex-end">' + chip() + '</div><h2>' + esc(won ? t('rc.won') : t('rc.p' + place)) + '</h2><p class="sub">' + esc(t('rc.place', { p: place, n: g.n })) + '</p>' +
      rows + '<div class="rc-stats"><div><b>' + tps + '</b>' + esc(t('rc.tps')) + '</div><div><b>' + Math.round(me.vmax) + '</b>' + esc(t('rc.top')) + '</div><div><b>' + me.hits + '</b>' + esc(t('rc.hits')) + '</div></div>' + bpLines +
      '<div style="margin-top:auto;padding-top:10px"><button class="rc-go" id="rcAgain"' + (canAgain ? '' : ' disabled') + '>' + esc(t('rc.again')) + '</button><button class="rc-go alt" id="rcMenu" style="margin-top:10px">' + esc(t('rc.menu')) + '</button></div>';
    show('res'); document.documentElement.classList.remove('racing');
    var o = { mode: g.mode, n: g.n, level: g.level };
    el.res.querySelector('#rcMenu').onclick = function () { endGame(); show('lobby'); renderLobby(); };
    el.res.querySelector('#rcAgain').onclick = function () { if (!canAgain) return; endGame(); A.init(); if (o.mode === 'practice') startRace(o); else findMatch(o.n); };
    if (pvp && won) {
      var before = bp(); A.win();
      Promise.resolve(window.bus16DevAddPoints ? window.bus16DevAddPoints(prize) : null).then(function () {
        later(function () { floatBp('+' + prize, 'pos'); countBp(before, before + prize, 900); A.coin(10); coinRain(); }, 350);
      });
    } else if (won) A.win(); else A.lose();
  }
  function coinRain() {
    if (reduce) return;
    for (var i = 0; i < 26; i++) { var c = document.createElement('div'); c.className = 'rc-coinfall'; c.innerHTML = coinHtml(); c.style.left = Math.random() * 94 + '%'; c.style.animationDuration = 1.4 + Math.random() * 1.2 + 's'; c.style.animationDelay = Math.random() * 0.8 + 's'; root.appendChild(c); (function (c) { setTimeout(function () { c.remove(); }, 3600); })(c); }
  }

  /* ================= open / close ================= */
  function open() {
    if (!root) build(); A.init(); clearTimers(); open_ = true;
    root.hidden = false; void root.offsetWidth; root.classList.add('on'); document.documentElement.classList.add('racing');
    show('lobby'); renderLobby();
  }
  function close() {
    if (!root) return; open_ = false; endGame(); clearTimers(); root.classList.remove('on');
    setTimeout(function () { if (!open_) root.hidden = true; }, 230);
  }
  window.bus16Race = { open: open, close: close, _A: A };
})();
