/* Bus 16 Race - the rules of the game, with no screen and no sound.
 *
 * Everything here is deterministic: the same seed + the same list of taps always gives the same result.
 * That is on purpose. The phone uses it to play, and later a server (Cloud Function) can replay the same
 * taps with this same file to decide the winner, so nobody can cheat by editing their own phone.
 * Keep this file identical in the site and in functions/ (a test checks that).
 *
 * Time is in milliseconds, the game runs in fixed steps of TICK ms.
 * A "tap" is { t, from, to }: at time t, lane `from` pressed the pedal under lane `to`.
 *   - phase FAST: every pedal is a GAS pedal. Your own speeds you up. Someone else's helps THEM (a mistake).
 *   - phase SLOW: every pedal is a BRAKE. Someone else's slows THEM down (good). Your own slows YOU (a mistake).
 *   A brake press always removes BRAKE km/h, it never stops a bus on the spot.
 */
(function (root) {
  'use strict';

  var CFG = {
    TICK: 20,              // ms per simulation step
    DURATION: 60000,       // a race lasts one minute
    COUNTDOWN: 3000,       // 3-2-1 before the clock starts (not part of the race time)
    MIN_GAP: 45,           // ms: a player cannot tap faster than ~22 times a second (stops auto-clickers a little)
    DRAG: 0.4,             // a bus rolls: it loses 40% of its speed per second by itself...
    FRICTION: 1.0,         // ...and 1 km/h more per second, so it does coast to a stop, slowly
    GAS: 3.2,              // km/h gained by one gas press
    COMBO_MAX: 20,         // presses in a row (each within COMBO_GAP) that build the bonus
    COMBO_GAP: 320,        // ms
    COMBO_BONUS: 0.6,      // +60% gas at full combo
    V_CAP: 140,            // the gas fades out as speed approaches this
    BRAKE: 1,              // km/h taken away by ONE brake press (1 km/h: it only nudges a bus, the drag does the rest)
    HELP: 0.6              // a rival whose gas you press by mistake gets 60% of a normal gas press (no combo)
  };

  // ---- small seeded random generator (mulberry32) so every phone sees the same phases ----
  function rng(seed) {
    var a = (seed >>> 0) || 1;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // The list of FAST / SLOW phases for a race. The first one is always FAST so the start is a tap race.
  // Each lasts 1.6 to 3.4 seconds, about 56% are FAST, and the same kind never comes 3 times in a row.
  function makeSchedule(seed, duration) {
    duration = duration || CFG.DURATION;
    var r = rng(seed ^ 0x9E3779B9), list = [], t = 0, last = null, run = 0;
    while (t < duration) {
      var type = list.length === 0 ? 'fast' : (r() < 0.56 ? 'fast' : 'slow');
      if (type === last && run >= 2) type = type === 'fast' ? 'slow' : 'fast';
      var len = Math.round((1600 + r() * 1800) / CFG.TICK) * CFG.TICK;
      list.push({ t0: t, t1: Math.min(duration, t + len), type: type });
      run = type === last ? run + 1 : 1; last = type; t += len;
    }
    return list;
  }

  function phaseAt(schedule, t) {
    for (var i = 0; i < schedule.length; i++) if (t < schedule[i].t1) return schedule[i];
    return schedule[schedule.length - 1];
  }

  // The same list, but neighbours of the same kind joined, so each entry is a real FAST<->SLOW switch.
  function segments(schedule) {
    var out = [];
    for (var i = 0; i < schedule.length; i++) {
      var p = schedule[i], l = out[out.length - 1];
      if (l && l.type === p.type) l.t1 = p.t1; else out.push({ t0: p.t0, t1: p.t1, type: p.type });
    }
    return out;
  }

  function create(opts) {
    var n = opts.n, duration = opts.duration || CFG.DURATION, buses = [];
    for (var i = 0; i < n; i++) buses.push({ x: 0, v: 0, combo: 0, lastTap: -1e9, lastOk: -1e9, taps: 0, ok: 0, bad: 0, hits: 0, hurt: 0, vmax: 0 });
    return { n: n, seed: opts.seed, duration: duration, schedule: makeSchedule(opts.seed, duration), tick: 0, t: 0, buses: buses, done: false, log: [] };
  }

  // Apply one tap. Returns what happened, for sound and animation: 'ok' | 'bad' | 'hit' | 'help' | 'ignored'.
  function tap(s, from, to, t) {
    if (s.done) return 'ignored';
    var P = s.buses[from], T = s.buses[to];
    if (!P || !T) return 'ignored';
    if (t - P.lastTap < CFG.MIN_GAP) return 'ignored';
    P.lastTap = t; P.taps++;
    var ph = phaseAt(s.schedule, t).type, res;
    if (ph === 'fast') {
      if (from === to) {                                 // own gas
        P.combo = (t - P.lastOk <= CFG.COMBO_GAP) ? Math.min(CFG.COMBO_MAX, P.combo + 1) : 1; P.lastOk = t;
        var f = Math.max(0, 1 - Math.pow(P.v / CFG.V_CAP, 2));
        P.v += CFG.GAS * (1 + CFG.COMBO_BONUS * P.combo / CFG.COMBO_MAX) * f; P.ok++; res = 'ok';
      } else {                                           // wrongly gave a rival gas
        P.combo = 0; P.bad++;
        T.v += CFG.GAS * CFG.HELP * Math.max(0, 1 - Math.pow(T.v / CFG.V_CAP, 2)); res = 'help';
      }
    } else {
      T.v = Math.max(0, T.v - CFG.BRAKE);                // a brake press, whoever's pedal it was
      if (from !== to) { T.hurt++; P.hits++; P.ok++; res = 'hit'; }
      else { P.combo = 0; P.bad++; res = 'bad'; }       // braked yourself
    }
    return res;
  }

  // Move the race forward by one step.
  function stepOnce(s) {
    var dt = CFG.TICK / 1000, e = Math.exp(-CFG.DRAG * dt);
    for (var i = 0; i < s.n; i++) {
      var b = s.buses[i];
      b.v = Math.max(0, b.v * e - CFG.FRICTION * dt);
      b.x += b.v / 3.6 * dt;                             // metres
      if (b.v > b.vmax) b.vmax = b.v;
    }
    s.tick++; s.t = s.tick * CFG.TICK;
    if (s.t >= s.duration) s.done = true;
  }

  // Play the race up to time `t`, applying the given taps (sorted by time) that fall before it.
  // `from` index = how many taps were already used (so it can be called again and again while playing).
  function advance(s, t, taps, from) {
    var i = from || 0, events = [];
    while (!s.done && s.t + CFG.TICK <= t) {
      var end = s.t + CFG.TICK;
      while (i < taps.length && taps[i].t < end) { var r = tap(s, taps[i].from, taps[i].to, taps[i].t); events.push({ tap: taps[i], res: r }); i++; }
      stepOnce(s);
    }
    return { used: i, events: events };
  }

  function ranking(s) {
    var idx = []; for (var i = 0; i < s.n; i++) idx.push(i);
    idx.sort(function (a, b) { var A = s.buses[a], B = s.buses[b]; return (B.x - A.x) || (B.ok - A.ok) || (a - b); });
    return idx;
  }

  // Replay a whole race from its taps (this is what a server would do to decide the winner).
  function replay(opts, taps) {
    var s = create(opts), sorted = taps.slice().sort(function (a, b) { return a.t - b.t; });
    // Reject impossible input: time outside the race, lanes that don't exist.
    sorted = sorted.filter(function (x) { return x.t >= 0 && x.t < s.duration && x.from >= 0 && x.from < s.n && x.to >= 0 && x.to < s.n && x.from % 1 === 0 && x.to % 1 === 0; });
    advance(s, s.duration + CFG.TICK, sorted, 0);
    return { state: s, order: ranking(s), winner: ranking(s)[0] };
  }

  // ---- computer players ----
  // Skilled: they stop the old action the moment the phase changes, wait a human-sized reaction time,
  // then tap at their own steady speed with a little jitter. They almost never press the wrong button.
  var LEVELS = {
    easy:   { rate: 4.6, react: [210, 330], wrong: 0.05, aim: 0.55 },
    pro:    { rate: 6.8, react: [150, 250], wrong: 0.02, aim: 0.75 },
    legend: { rate: 8.8, react: [110, 190], wrong: 0.01, aim: 0.9 },
    rival:  { rate: 7.7, react: [130, 230], wrong: 0.02, aim: 0.8 }     // the simulated PvP players: a bit stronger than Pro
  };

  // A bot decides its taps one at a time. `next` returns { t, to } or null (it is waiting).
  function makeBot(level, lane, seed) {
    var L = typeof level === 'string' ? LEVELS[level] : level, r = rng(seed * 7919 + lane * 104729 + 13);
    var rate = L.rate * (0.9 + r() * 0.2);                    // each bot has its own speed, +-10%
    var st = { nextT: 0, phaseStart: -1, ready: 0, mod: 1 };
    return function next(s, now) {
      var ph = phaseAt(s.schedule, now);
      if (ph.t0 !== st.phaseStart) {                           // phase just changed: think, then act
        st.phaseStart = ph.t0; st.mod = 0.72 + r() * 0.56; st.ready = ph.t0 + L.react[0] + r() * (L.react[1] - L.react[0]); st.nextT = st.ready;
      }
      if (now < st.nextT) return null;
      var gap = 1000 / (rate * st.mod) * (0.75 + r() * 0.5), to = lane;
      if (ph.type === 'slow') {
        // aim at the bus in front of us that is hurting most to leave in front (the leader), mostly
        var best = -1, bx = -1e9;
        for (var i = 0; i < s.n; i++) if (i !== lane && s.buses[i].x > bx) { bx = s.buses[i].x; best = i; }
        if (r() > L.aim) { do { best = Math.floor(r() * s.n); } while (best === lane && s.n > 1); }
        to = best;
      }
      if (r() < L.wrong) to = ph.type === 'fast' ? (lane + 1) % s.n : lane;   // rare slip
      st.nextT = now + gap;
      return { t: now, from: lane, to: to };
    };
  }

  var api = { CFG: CFG, LEVELS: LEVELS, rng: rng, makeSchedule: makeSchedule, segments: segments, phaseAt: phaseAt, create: create, tap: tap, stepOnce: stepOnce,
    advance: advance, ranking: ranking, replay: replay, makeBot: makeBot };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.bus16RaceCore = api;
})(typeof window !== 'undefined' ? window : this);
