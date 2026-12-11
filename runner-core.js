/* Bus 16 Route Runner - the rules, with no screen and no sound.
 *
 * You drive a Bus 16 along the road: 3 lanes, the bus keeps rolling by itself, you steer between lanes and hold the brake.
 * Only things a real Bus 16 meets are in here:
 *   stopped cars, a stopped service taxi, concrete barriers (roadworks), potholes, speed bumps, ice on the mountain road,
 *   pedestrian crossings, traffic lights, and bus stops with passengers waiting (you must slow down and stop to take them).
 * Money earned = the real fares (200,000 / 250,000 / 350,000 LBP per passenger).
 *
 * Units: metres and seconds. z = how far the FRONT of the bus has driven. Lanes 0 (left), 1, 2 (right).
 * Deterministic: the same seed and the same inputs give the same run (the road is generated from the seed).
 * It runs in fixed steps of TICK ms. A crash ends the run.
 */
(function (root) {
  'use strict';

  var CFG = {
    TICK: 20,
    LANE_W: 3.5, BUS_L: 7, BUS_W: 2.1,
    STEER: 7,            // lanes per second when changing lane
    V_START: 8,          // m/s at the start (about 29 km/h)
    VC0: 11, VC_MAX: 21, VC_TAU: 1800,   // cruise speed: 40 km/h at the start, up to ~76 km/h after several km
    ACC: 3.5,            // m/s2 while the bus speeds back up to cruise
    BRAKE_DEC: 9,        // m/s2 at full brake pressure
    BRAKE_UP: 4, BRAKE_DOWN: 8,   // pressure builds in 0.25 s while you hold and drops in 0.12 s when you let go: a tap does almost nothing, you have to HOLD
    ICE_BRAKE: 0.35,     // on ice the brake only works at 35%
    AHEAD: 190,          // the road is made this far ahead of you
    FIRST: 140,          // nothing for the first 140 m
    HIT: 0.5,            // two vehicles overlap sideways when their lane positions are closer than this (in lanes)
    POT_SLOW: 0.62, BUMP_V: 7, BUMP_K: 0.5, BUMP_CRASH_V: 12,   // speed bump: up to 25 km/h smooth, up to 43 km/h a hard jolt, faster than that the bus crashes
    BOARD_V: 1.5, BOARD_T: 0.9, STOP_LEN: 34,   // passengers board only when you are (almost) stopped
    PRICES: [200000, 250000, 350000], PRICE_W: [0.5, 0.3, 0.2],
    ZEBRA_V: 0.65, LIGHT_RED: 5.5, LIGHT_YELLOW: 1.1, LIGHT_LEAD: 3.4,
    BP_PER_M: 250, BP_DAILY_CAP: 30
  };

  function rng(seed) {                                   // mulberry32
    var a = (seed >>> 0) || 1;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function cruise(z) { return CFG.VC0 + (CFG.VC_MAX - CFG.VC0) * (1 - Math.exp(-z / CFG.VC_TAU)); }

  function create(opts) {
    opts = opts || {};
    var s = { seed: opts.seed >>> 0, r: rng(opts.seed), t: 0, z: 0, v: CFG.V_START, x: 1, lane: 1, brake: false, bp: 0, onIce: false, acc: 0, over: false, reason: '',
      obs: [], gz: CFG.FIRST, lastStopZ: 0, lastSpecial: -1, nid: 1, events: [],
      fares: 0, pax: 0, missed: 0, potholes: 0, bumps: 0, lights: 0, crossings: 0, vmax: 0, stopsMade: 0 };
    generate(s);
    return s;
  }

  function pickPrice(r) { var u = r(), w = CFG.PRICE_W, i = 0; while (i < w.length - 1 && u >= w[i]) { u -= w[i]; i++; } return CFG.PRICES[i]; }

  function add(s, o) { o.id = s.nid++; s.obs.push(o); return o; }

  // ---- the road, made a little at a time just ahead of the bus ----
  function generate(s) { while (s.gz < s.z + CFG.AHEAD) addNext(s); }

  function addNext(s) {
    var r = s.r, z = s.gz, km = z / 1000, vc = cruise(z), tg = (1.7 + 1.3 * Math.exp(-z / 1500)) * vc, k, i;
    var canSpecial = s.lastSpecial < 0 || s.nid - s.lastSpecial >= 2;
    var wRow = 62, wPot = 12, wBump = canSpecial ? 5 : 0, wZeb = (canSpecial && z > 300) ? 5 : 0, wLight = (canSpecial && z > 400) ? 5 : 0,
      wIce = (canSpecial && z > 600) ? Math.min(8, 4 + km * 2) : 0, wStop = (canSpecial && z - s.lastStopZ > 160) ? 10 : 0;
    var forceStop = z - s.lastStopZ > 420;
    var tot = wRow + wPot + wBump + wZeb + wLight + wIce + wStop, u = r() * tot, kind;
    if (forceStop) kind = 'stop';
    else if ((u -= wRow) < 0) kind = 'row'; else if ((u -= wPot) < 0) kind = 'pot'; else if ((u -= wBump) < 0) kind = 'bump';
    else if ((u -= wZeb) < 0) kind = 'zebra'; else if ((u -= wLight) < 0) kind = 'light'; else if ((u -= wIce) < 0) kind = 'ice'; else kind = 'stop';

    if (kind === 'row') {
      var two = r() < 0.22 + 0.2 * (1 - Math.exp(-z / 2000)), free = Math.floor(r() * 3), blocked = [];
      if (two) { for (i = 0; i < 3; i++) if (i !== free) blocked.push(i); } else blocked = [(free + 1 + Math.floor(r() * 2)) % 3];   // one or two lanes blocked, never all three
      var roadworks = two && r() < 0.5, len = 0;
      blocked.forEach(function (ln) {
        var type = roadworks ? 'barrier' : (ln === 2 && r() < 0.4) ? 'taxi' : (r() < 0.62 ? 'car' : 'barrier');
        var L = type === 'barrier' ? 5 : 4.6; len = Math.max(len, L);
        add(s, { type: type, z: z + (r() * 2), len: L, lane: ln, cones: type === 'barrier' && r() < 0.6, tone: Math.floor(r() * 6) });
      });
      s.gz = z + len + tg;
    } else if (kind === 'pot') {
      var n = r() < 0.35 ? 2 : 1, lanes = [0, 1, 2];
      for (i = 0; i < n; i++) { var ln = lanes.splice(Math.floor(r() * lanes.length), 1)[0]; add(s, { type: 'pothole', z: z + r() * 3, len: 2.4, lane: ln, hit: false }); }
      s.gz = z + 5 + tg * 0.8;
    } else if (kind === 'bump') {
      add(s, { type: 'bump', z: z + 70, len: 3, hit: false, sign: z + 70 - 60 }); s.gz = z + 70 + 3 + 22; s.lastSpecial = s.nid;
    } else if (kind === 'zebra') {
      var dir = r() < 0.5 ? 1 : -1, np = r() < 0.4 ? 2 : 1, peds = [];
      for (i = 0; i < np; i++) peds.push({ x0: dir > 0 ? -0.9 - i * 1.3 : 2.9 + i * 1.3, kid: r() < 0.25 });
      add(s, { type: 'zebra', z: z + 65, len: 6, dir: dir, peds: peds, tStart: -1, sign: z + 65 - 50 }); s.gz = z + 65 + 6 + 28; s.lastSpecial = s.nid;
    } else if (kind === 'light') {
      var lz = z + 70, eta = (lz - s.z) / Math.max(s.v, 12), red = r() < 0.5, red0 = red ? s.t + Math.max(1.5, eta - CFG.LIGHT_LEAD) : Infinity;
      add(s, { type: 'light', z: lz, len: 16, red0: red0, yel0: red0 - CFG.LIGHT_YELLOW, red1: red0 + CFG.LIGHT_RED, crossed: false, sign: lz - 40 }); s.gz = lz + 16 + 30; s.lastSpecial = s.nid;
    } else if (kind === 'ice') {
      add(s, { type: 'ice', z: z + 90, len: 50, sign: z + 90 - 80 }); s.gz = z + 90 + 50 + 22; s.lastSpecial = s.nid;
    } else {                                                                 // a bus stop on the right, with passengers waiting
      var np2 = 1 + Math.floor(r() * 4), fares = [];
      for (i = 0; i < np2; i++) fares.push(pickPrice(r));
      add(s, { type: 'stop', z: z + 55, len: CFG.STOP_LEN, fares: fares, prog: 0, done: false, missed: false, sign: z + 55 - 45 });
      s.gz = z + 55 + CFG.STOP_LEN + 24; s.lastSpecial = s.nid; s.lastStopZ = z + 55;
    }
  }

  // ---- state helpers ----
  function lightState(L, t) { return t < L.yel0 ? 'green' : t < L.red0 ? 'yellow' : t < L.red1 ? 'red' : 'green'; }
  // where each pedestrian on a crossing is (lane units; they walk across the whole road)
  function pedX(Z, ped, t) { return Z.tStart < 0 ? ped.x0 : ped.x0 + Z.dir * CFG.ZEBRA_V * (t - Z.tStart); }
  function pedOnRoad(x) { return x > -0.55 && x < 2.55; }

  function ev(s, type, extra) { var e = { type: type, t: s.t, z: s.z }; if (extra) for (var k in extra) e[k] = extra[k]; s.events.push(e); }

  function move(s, dir) {
    if (s.over || s.onIce) return false;
    var n = Math.max(0, Math.min(2, s.lane + dir)); if (n === s.lane) return false;
    s.lane = n; return true;
  }
  function setBrake(s, on) { s.brake = !!on; }

  function crash(s, why) { if (s.over) return; s.over = true; s.reason = why; s.vHit = s.v; ev(s, 'crash', { why: why, v: s.v }); s.v = 0; s.brake = false; s.bp = 0; }

  function stepOnce(s) {
    if (s.over) return;
    var dt = CFG.TICK / 1000, i, o, prevZ = s.z;
    generate(s);
    // speed
    var vc = cruise(s.z);
    s.bp = s.brake ? Math.min(1, s.bp + CFG.BRAKE_UP * dt) : Math.max(0, s.bp - CFG.BRAKE_DOWN * dt);
    if (s.bp > 0) s.v = Math.max(0, s.v - CFG.BRAKE_DEC * s.bp * (s.onIce ? CFG.ICE_BRAKE : 1) * dt);
    if (s.brake || s.bp > 0.02) { /* braking: no throttle */ }
    else if (s.v < vc) s.v = Math.min(vc, s.v + CFG.ACC * dt); else s.v = Math.max(vc, s.v - 2 * dt);
    // steering
    var d = s.lane - s.x, st = CFG.STEER * dt; s.x += Math.abs(d) <= st ? d : (d > 0 ? st : -st);
    s.z += s.v * dt; s.t += dt; s.tick = (s.tick || 0) + 1; if (s.v > s.vmax) s.vmax = s.v;
    var zf = s.z, zr = s.z - CFG.BUS_L, wasIce = s.onIce; s.onIce = false;

    for (i = 0; i < s.obs.length; i++) {
      o = s.obs[i]; var over = zf > o.z && zr < o.z + o.len;
      switch (o.type) {
        case 'car': case 'taxi': case 'barrier':
          if (over && Math.abs(s.x - o.lane) < CFG.HIT) crash(s, o.type === 'barrier' ? 'barrier' : 'car');
          break;
        case 'pothole':
          if (over && !o.hit && Math.abs(s.x - o.lane) < CFG.HIT) { o.hit = true; s.v *= CFG.POT_SLOW; s.potholes++; ev(s, 'pothole'); }
          break;
        case 'bump':
          if (over && !o.hit) { o.hit = true; s.bumps++; var hard = s.v > CFG.BUMP_V, wreck = s.v > CFG.BUMP_CRASH_V; ev(s, 'bump', { hard: hard, crash: wreck, v: s.v }); if (wreck) crash(s, 'bump'); else if (hard) s.v -= (s.v - CFG.BUMP_V) * CFG.BUMP_K; }
          break;
        case 'ice':
          if (over) s.onIce = true;
          break;
        case 'zebra':
          if (o.tStart < 0 && zf >= o.z - 80) { o.tStart = s.t; ev(s, 'ped'); }
          if (over) for (var p = 0; p < o.peds.length; p++) { var px = pedX(o, o.peds[p], s.t); if (pedOnRoad(px) && Math.abs(px - s.x) < CFG.HIT) crash(s, 'pedestrian'); }
          if (!o.passed && zr > o.z + o.len) { o.passed = true; s.crossings++; }
          break;
        case 'light':
          if (!o.crossed && prevZ < o.z && zf >= o.z) { o.crossed = true; s.lights++; if (lightState(o, s.t) === 'red') crash(s, 'light'); }
          break;
        case 'stop':
          if (over && Math.abs(s.x - 2) < CFG.HIT && !o.done) {
            if (s.v <= CFG.BOARD_V) { o.prog += dt / CFG.BOARD_T; if (o.prog >= 1) { o.done = true; var sum = 0; o.fares.forEach(function (f) { sum += f; }); s.fares += sum; s.pax += o.fares.length; s.stopsMade++; ev(s, 'board', { n: o.fares.length, fare: sum }); } }
            else o.prog = Math.max(0, o.prog - dt * 0.5);
          }
          if (!o.done && !o.missed && zr > o.z + o.len * 0.5 && zf > o.z + o.len) { o.missed = true; s.missed++; ev(s, 'missed'); }
          break;
      }
      if (s.over) break;
    }
    if (s.onIce && !wasIce) ev(s, 'ice');
    // forget what is far behind
    while (s.obs.length && s.obs[0].z + s.obs[0].len < zr - 40) s.obs.shift();
    if (s.obs.length > 1 && s.obs[0].z > s.obs[1].z + 400) s.obs.sort(function (a, b) { return a.z - b.z; });
  }

  // run for dtReal seconds of real time; returns the events that happened (the screen reads and plays them)
  function advance(s, dtReal) {
    s.acc += Math.min(dtReal, 0.25); var n = 0;
    while (s.acc >= CFG.TICK / 1000 && !s.over && n < 20) { s.acc -= CFG.TICK / 1000; stepOnce(s); n++; }
    if (s.over) s.acc = 0;
    var e = s.events; s.events = []; return e;
  }

  function bpReward(s) { return Math.floor(s.z / CFG.BP_PER_M) + s.pax; }

  var api = { CFG: CFG, rng: rng, cruise: cruise, create: create, move: move, setBrake: setBrake, stepOnce: stepOnce, advance: advance,
    lightState: lightState, pedX: pedX, pedOnRoad: pedOnRoad, bpReward: bpReward };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.bus16RunnerCore = api;
})(typeof window !== 'undefined' ? window : this);
