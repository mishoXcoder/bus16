/* Bus 16 Route Runner - the rules, with no screen and no sound.
 *
 * You drive a Bus 16 along the road: 3 lanes, the bus keeps rolling by itself, you steer between lanes and hold the brake.
 * Only things a real Bus 16 meets are in here:
 *   stopped cars, slow cars that drive in their lane, a stopped service taxi, concrete barriers (roadworks), potholes, speed bumps,
 *   diesel spilled on the road, ice on the mountain road, pedestrian crossings, traffic lights, and bus stops where passengers get off and on.
 * Money: a passenger pays when he GETS OFF, 100,000 to 300,000 LBP, the longer the ride the more.
 *
 * Units: metres and seconds. z = how far the FRONT of the bus has driven. Lanes 0 (left), 1, 2 (right).
 * Deterministic: the same seed and the same inputs give the same run (the road is generated from the seed).
 * It runs in fixed steps of TICK ms. A crash ends the run.
 *
 * A slow car that drives in its lane is placed so that the rules stay fair: its position depends only on where YOUR bus is
 * (car = M + k * (you - M), with k between 0.3 and 0.55), so the place where you meet it is known in advance (M) and the road generator can
 * guarantee that you always have a free lane. In the rules it counts as a car standing on the road for the length of time you are next to it.
 */
(function (root) {
  'use strict';

  var CFG = {
    TICK: 20,
    LANE_W: 3.5, BUS_L: 7, BUS_W: 2.1,
    STEER: 9,            // lanes per second when changing lane
    V_START: 14,         // m/s at the start (50 km/h)
    VC0: 17, VC_MAX: 55.6, VC_TAU: 2600,   // cruise speed: 61 km/h at the start, 200 km/h after about 7.5 km
    ACC: 11,             // m/s2 while the bus speeds back up to cruise (fast)
    COAST: 4,            // m/s2 slowing down towards cruise when you are faster than it
    BRAKE_DEC: 13,       // m/s2 at full brake pressure
    BRAKE_UP: 4, BRAKE_DOWN: 8,   // pressure builds in 0.25 s while you hold and drops in 0.12 s when you let go: a tap does almost nothing, you have to HOLD
    ICE_BRAKE: 0.35,     // on ice the brake only works at 35%
    AHEAD: 520,          // the road is made this far ahead of you
    FIRST: 110,          // nothing for the first 110 m
    HIT: 0.5,            // two vehicles overlap sideways when their lane positions are closer than this (in lanes)
    POT_SLOW: 0.75, BUMP_V: 8, BUMP_K: 0.5, BUMP_CRASH_V: 15,   // speed bump: up to 29 km/h smooth, up to 54 km/h a hard jolt, faster than that the bus crashes
    DIESEL_V: 14, DIESEL_LEN: 14, SLIP_T: 0.8,   // diesel on one lane: slower than 50 km/h you slip a little, faster than that the bus slides and flips
    BOARD_V: 1.5, STOP_LEN: 36, SEQ_DT: 0.28,   // passengers get off and on only when you are (almost) stopped, one by one every 0.28 s
    FARE_MIN: 100000, FARE_MAX: 300000, REQ_MIN: 500, REQ_MAX: 3000, MAX_RIDERS: 14,   // a rider asks to get off after 0.5 to 3 km; he pays 100k to 300k by distance
    ZEBRA_V: 0.65, LIGHT_RED: 5.5, LIGHT_YELLOW: 1.1,
    BP_PER_M: 400, BP_DAILY_CAP: 30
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

  function cruise(z) { return Math.min(CFG.VC_MAX, CFG.VC0 + (CFG.VC_MAX * 1.04 - CFG.VC0) * (1 - Math.exp(-z / CFG.VC_TAU))); }
  function level(z) { return 1 - Math.exp(-z / 3000); }          // 0 at the start, about 0.9 after 7 km: how hard the road is
  function fareFor(dist) { var u = Math.max(0, Math.min(1, (dist - CFG.REQ_MIN) / (CFG.REQ_MAX - CFG.REQ_MIN))); return Math.round((CFG.FARE_MIN + (CFG.FARE_MAX - CFG.FARE_MIN) * u) / 5000) * 5000; }

  function create(opts) {
    opts = opts || {};
    var s = { seed: opts.seed >>> 0, r: rng(opts.seed), r2: rng((opts.seed ^ 0x9E3779B9) >>> 0), t: 0, z: 0, v: CFG.V_START, x: 1, lane: 1, brake: false, bp: 0, onIce: false, slip: 0, acc: 0, over: false, reason: '',
      obs: [], gz: CFG.FIRST, lastStopZ: 0, lastSpecial: -1, nid: 1, events: [], riders: [],
      fares: 0, pax: 0, dropped: 0, missed: 0, potholes: 0, bumps: 0, lights: 0, crossings: 0, slicks: 0, vmax: 0, stopsMade: 0 };
    generate(s);
    return s;
  }

  function add(s, o) { o.id = s.nid++; s.obs.push(o); return o; }

  // how far ahead a thing that makes you slow down must be placed: the distance to slow from vs to v1, plus reaction time, plus a margin
  function lead(vs, v1) { return (vs * vs - v1 * v1) / 20 + vs * 1.2 + 20; }

  // ---- the road, made a little at a time just ahead of the bus ----
  function generate(s) { while (s.gz < s.z + CFG.AHEAD) addNext(s); }

  function needStop(s, z) {
    if (z - s.lastStopZ > 650) return true;
    if (z - s.lastStopZ < 260) return false;
    for (var i = 0; i < s.riders.length; i++) if (s.riders[i].reqd || s.riders[i].reqZ < z + 150) return true;
    return false;
  }

  function addNext(s) {
    var r = s.r, z = s.gz, lv = level(z), vc = cruise(z), i;
    var tg = (1.0 + 1.0 * Math.exp(-z / 2000)) * vc;           // the free road between two groups of obstacles: 2 s at the start, about 1 s later
    var canSpecial = s.lastSpecial < 0 || s.nid - s.lastSpecial >= 2;
    var wRow = 72, wPot = 9, wBump = canSpecial ? 5 : 0, wZeb = (canSpecial && z > 300) ? 5 : 0, wLight = (canSpecial && z > 400) ? 5 : 0,
      wIce = (canSpecial && z > 600) ? Math.min(7, 3 + lv * 5) : 0, wStop = (canSpecial && z - s.lastStopZ > 220) ? 9 : 0;
    var forceStop = needStop(s, z) && canSpecial;
    var tot = wRow + wPot + wBump + wZeb + wLight + wIce + wStop, u = r() * tot, kind;
    if (forceStop) kind = 'stop';
    else if ((u -= wRow) < 0) kind = 'row'; else if ((u -= wPot) < 0) kind = 'pot'; else if ((u -= wBump) < 0) kind = 'bump';
    else if ((u -= wZeb) < 0) kind = 'zebra'; else if ((u -= wLight) < 0) kind = 'light'; else if ((u -= wIce) < 0) kind = 'ice'; else kind = 'stop';

    if (kind === 'row') {
      var two = r() < 0.2 + 0.36 * lv, free = Math.floor(r() * 3), blocked = [];
      if (two) { for (i = 0; i < 3; i++) if (i !== free) blocked.push(i); } else blocked = [(free + 1 + Math.floor(r() * 2)) % 3];   // one or two lanes blocked, never all three
      var roadworks = two && r() < 0.4, len = 0;
      blocked.forEach(function (ln) {
        var o, tone = Math.floor(r() * 6), type;
        if (roadworks) type = 'barrier';
        else if (z > 400 && r() < 0.09 + 0.07 * lv) type = 'diesel';
        else if (ln === 2 && r() < 0.35) type = 'taxi';
        else type = r() < 0.64 ? 'car' : 'barrier';
        if (type === 'diesel') o = add(s, { type: 'diesel', z: z + r() * 2, len: CFG.DIESEL_LEN, lane: ln, hit: false });
        else if (type === 'car' && r() < 0.28 + 0.35 * lv) {           // a car that drives in its lane, slower than you
          var k = 0.3 + r() * 0.25, L = 4.6, leq = (L + CFG.BUS_L) / (1 - k) - CFG.BUS_L;
          o = add(s, { type: 'car', z: z + r() * 2, len: leq, lane: ln, mv: k, cl: L, tone: tone, cones: false });
        } else { var L2 = type === 'barrier' ? 5 : 4.6; o = add(s, { type: type, z: z + r() * 2, len: L2, lane: ln, cones: type === 'barrier' && r() < 0.6, tone: tone }); }
        len = Math.max(len, o.len + 2);
      });
      s.gz = z + len + tg;
    } else if (kind === 'pot') {
      var n = r() < 0.35 ? 2 : 1, lanes = [0, 1, 2];
      for (i = 0; i < n; i++) { var ln = lanes.splice(Math.floor(r() * lanes.length), 1)[0]; add(s, { type: 'pothole', z: z + r() * 3, len: 2.4, lane: ln, hit: false }); }
      s.gz = z + 5 + tg * 0.8;
    } else if (kind === 'bump') {
      var Lb = Math.max(80, lead(vc, 12)), bz = z + Lb;
      add(s, { type: 'bump', z: bz, len: 3, hit: false, sign: bz - Lb * 0.8 }); s.gz = bz + 3 + vc * 0.9 + 10; s.lastSpecial = s.nid;
    } else if (kind === 'zebra') {
      var dir = r() < 0.5 ? 1 : -1, np = r() < 0.4 ? 2 : 1, peds = [], trig = Math.max(80, vc * 4), zz = z + trig + 15;
      for (i = 0; i < np; i++) peds.push({ x0: dir > 0 ? -0.9 - i * 1.3 : 2.9 + i * 1.3, kid: r() < 0.25 });
      add(s, { type: 'zebra', z: zz, len: 6, dir: dir, peds: peds, tStart: -1, trig: trig, sign: zz - (trig + 15) * 0.8 }); s.gz = zz + 6 + vc * 0.9 + 12; s.lastSpecial = s.nid;
    } else if (kind === 'light') {
      var Ll = Math.max(90, lead(vc, 0)), lz = z + Ll, eta = (lz - s.z) / Math.max(s.v, vc * 0.8), red = r() < 0.5, red0 = red ? s.t + Math.max(1.5, eta - 3.4) : Infinity;
      add(s, { type: 'light', z: lz, len: 16, red0: red0, yel0: red0 - CFG.LIGHT_YELLOW, red1: red0 + CFG.LIGHT_RED, crossed: false, sign: lz - Ll * 0.8 }); s.gz = lz + 16 + vc * 1.0; s.lastSpecial = s.nid;
    } else if (kind === 'ice') {
      var Li = Math.max(50, vc * 2.2), Lc = Math.max(90, vc * 3), iz = z + Lc;
      add(s, { type: 'ice', z: iz, len: Li, sign: iz - Lc * 0.8 }); s.gz = iz + Li + vc * 0.8; s.lastSpecial = s.nid;
    } else {                                                                 // a bus stop on the right: passengers get off, others wait to get in
      var Ls = Math.max(90, lead(vc, 1.5)), sz = z + Ls, wait = r() < 0.2 ? 0 : 1 + Math.floor(r() * 3);
      add(s, { type: 'stop', z: sz, len: CFG.STOP_LEN, wait: wait, done: false, missed: false, seq: null, n: 0, t: 0, sign: sz - Ls * 0.8 });
      s.gz = sz + CFG.STOP_LEN + vc * 0.7; s.lastSpecial = s.nid; s.lastStopZ = sz;
    }
  }

  // ---- state helpers ----
  function lightState(L, t) { return t < L.yel0 ? 'green' : t < L.red0 ? 'yellow' : t < L.red1 ? 'red' : 'green'; }
  // where each pedestrian on a crossing is (lane units; they walk across the whole road)
  function pedX(Z, ped, t) { return Z.tStart < 0 ? ped.x0 : ped.x0 + Z.dir * CFG.ZEBRA_V * (t - Z.tStart); }
  function pedOnRoad(x) { return x > -0.55 && x < 2.55; }
  // where a slow car is drawn when you (the front of your bus) are at z
  function carPos(o, z) { return o.mv ? o.z + o.mv * (z - o.z) : o.z; }

  function ev(s, type, extra) { var e = { type: type, t: s.t, z: s.z }; if (extra) for (var k in extra) e[k] = extra[k]; s.events.push(e); }

  function move(s, dir) {
    if (s.over || s.onIce || s.slip > 0) return false;
    var n = Math.max(0, Math.min(2, s.lane + dir)); if (n === s.lane) return false;
    s.lane = n; return true;
  }
  function setBrake(s, on) { s.brake = !!on; }

  function crash(s, why) { if (s.over) return; s.over = true; s.reason = why; s.vHit = s.v; ev(s, 'crash', { why: why, v: s.v }); s.v = 0; s.brake = false; s.bp = 0; }

  // the people at a bus stop: first those who asked to get off, then the ones waiting to get in; one every SEQ_DT
  function buildSeq(s, o) {
    var outs = s.riders.filter(function (r) { return r.reqd; }), room = CFG.MAX_RIDERS - (s.riders.length - outs.length), nIn = Math.min(o.wait, Math.max(0, room)), t = 0.15, j;
    o.seq = [];
    outs.forEach(function (r) { o.seq.push({ k: 'out', at: t, rider: r }); t += CFG.SEQ_DT; });
    if (outs.length && nIn) t += 0.1; t = Math.max(t, 0.3);
    for (j = 0; j < nIn; j++) o.seq.push({ k: 'in', at: t + j * CFG.SEQ_DT });
    o.n = 0; o.t = 0;
  }
  function fire(s, o, it) {
    if (it.k === 'out') {
      var ix = s.riders.indexOf(it.rider); if (ix >= 0) s.riders.splice(ix, 1);
      var dist = s.z - it.rider.z0, fare = fareFor(dist); s.fares += fare; s.dropped++; ev(s, 'alight', { fare: fare, dist: dist, i: o.n - 1, stop: o.id });
    } else {
      s.riders.push({ z0: s.z, reqZ: s.z + CFG.REQ_MIN + s.r2() * (CFG.REQ_MAX - CFG.REQ_MIN), reqd: false }); s.pax++; ev(s, 'board', { i: o.n - 1, stop: o.id });
    }
  }

  function stepOnce(s) {
    if (s.over) return;
    var dt = CFG.TICK / 1000, i, o, prevZ = s.z;
    generate(s);
    // speed
    var vc = cruise(s.z);
    s.bp = s.brake ? Math.min(1, s.bp + CFG.BRAKE_UP * dt) : Math.max(0, s.bp - CFG.BRAKE_DOWN * dt);
    if (s.bp > 0) s.v = Math.max(0, s.v - CFG.BRAKE_DEC * s.bp * (s.onIce ? CFG.ICE_BRAKE : 1) * dt);
    if (s.brake || s.bp > 0.02) { /* braking: no throttle */ }
    else if (s.v < vc) s.v = Math.min(vc, s.v + CFG.ACC * dt); else s.v = Math.max(vc, s.v - CFG.COAST * dt);
    // steering
    var d = s.lane - s.x, st = CFG.STEER * dt; s.x += Math.abs(d) <= st ? d : (d > 0 ? st : -st);
    if (s.slip > 0) s.slip = Math.max(0, s.slip - dt);
    s.z += s.v * dt; s.t += dt; s.tick = (s.tick || 0) + 1; if (s.v > s.vmax) s.vmax = s.v;
    var zf = s.z, zr = s.z - CFG.BUS_L, wasIce = s.onIce; s.onIce = false;
    // riders ask to get off
    for (i = 0; i < s.riders.length; i++) { var rd = s.riders[i]; if (!rd.reqd && s.z >= rd.reqZ) { rd.reqd = true; ev(s, 'request', { n: s.riders.filter(function (q) { return q.reqd; }).length }); } }

    for (i = 0; i < s.obs.length; i++) {
      o = s.obs[i]; var over = zf > o.z && zr < o.z + o.len;
      switch (o.type) {
        case 'car': case 'taxi': case 'barrier':
          if (over && Math.abs(s.x - o.lane) < CFG.HIT) crash(s, o.type === 'barrier' ? 'barrier' : 'car');
          break;
        case 'diesel':
          if (over && !o.hit && Math.abs(s.x - o.lane) < 0.8) {
            o.hit = true; s.slicks++;
            if (s.v > CFG.DIESEL_V) { ev(s, 'diesel', { crash: true, v: s.v }); crash(s, 'diesel'); }
            else { ev(s, 'diesel', { crash: false, v: s.v }); s.slip = CFG.SLIP_T; }
          }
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
          if (o.tStart < 0 && zf >= o.z - o.trig) { o.tStart = s.t; ev(s, 'ped'); }
          if (over) for (var p = 0; p < o.peds.length; p++) { var px = pedX(o, o.peds[p], s.t); if (pedOnRoad(px) && Math.abs(px - s.x) < CFG.HIT) crash(s, 'pedestrian'); }
          if (!o.passed && zr > o.z + o.len) { o.passed = true; s.crossings++; }
          break;
        case 'light':
          if (!o.crossed && prevZ < o.z && zf >= o.z) { o.crossed = true; s.lights++; if (lightState(o, s.t) === 'red') crash(s, 'light'); }
          break;
        case 'stop':
          if (!o.done && over && Math.abs(s.x - 2) < CFG.HIT && s.v <= CFG.BOARD_V) {
            if (!o.seq) buildSeq(s, o);
            o.t += dt;
            while (o.n < o.seq.length && o.t >= o.seq[o.n].at) { var it = o.seq[o.n]; o.n++; fire(s, o, it); }
            if (o.n >= o.seq.length) { o.done = true; if (o.seq.length) s.stopsMade++; ev(s, 'baydone', { n: o.seq.length }); }
          }
          if (!o.done && !o.missed && zr > o.z + o.len * 0.5 && zf > o.z + o.len) {
            o.missed = true;
            var work = o.seq ? o.n < o.seq.length : (o.wait > 0 || s.riders.some(function (q) { return q.reqd; }));
            if (work) {
              s.missed++; ev(s, 'missed');
              s.riders.forEach(function (q) { if (q.reqd) { q.reqd = false; q.reqZ = s.z + 400 + s.r2() * 400; } });   // he asks again a bit later
            }
          }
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

  function bpReward(s) { return Math.floor(s.z / CFG.BP_PER_M) + s.dropped; }

  var api = { CFG: CFG, rng: rng, cruise: cruise, level: level, fareFor: fareFor, carPos: carPos, create: create, generate: generate, move: move, setBrake: setBrake, stepOnce: stepOnce, advance: advance,
    lightState: lightState, pedX: pedX, pedOnRoad: pedOnRoad, bpReward: bpReward };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.bus16RunnerCore = api;
})(typeof window !== 'undefined' ? window : this);
