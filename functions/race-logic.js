'use strict';
// Race settlement: decides the winner and the BP payout from the taps, with the SAME rules file the phones use.
// Pure functions (no Firebase), so they can be tested with plain node. The Cloud Function around it is described in RACE.md.
const Core = require('./race-core.js');

const ENTRY = 30;                      // BP each player pays to enter
const MODES = { 2: 60, 3: 90, 4: 120 };// players -> prize (= everybody's entry, the house takes nothing)
const MAX_TAPS_PER_PLAYER = 60 * 22 + 40;   // 22 taps a second is the rate cap in race-core.js

// room = { seed, players: [uid...] (lane order), taps: { uid: [ {t, to}, ... ] } }
// Returns { ok, winnerUid, prize, order: [uid...] } or { ok:false, reason }.
function settle(room) {
  const n = room && room.players && room.players.length;
  if (!MODES[n]) return { ok: false, reason: 'players' };
  if (new Set(room.players).size !== n) return { ok: false, reason: 'players' };
  if (!Number.isInteger(room.seed)) return { ok: false, reason: 'seed' };
  const taps = [];
  for (let lane = 0; lane < n; lane++) {
    const list = (room.taps && room.taps[room.players[lane]]) || [];
    if (!Array.isArray(list) || list.length > MAX_TAPS_PER_PLAYER) return { ok: false, reason: 'too_many_taps' };
    for (const x of list) {
      if (!x || !Number.isFinite(x.t) || !Number.isInteger(x.to)) return { ok: false, reason: 'bad_tap' };
      taps.push({ t: x.t, from: lane, to: x.to });          // `from` comes from WHO sent it, never from the tap itself
    }
  }
  const r = Core.replay({ seed: room.seed, n: n }, taps);
  return { ok: true, winnerUid: room.players[r.winner], prize: MODES[n], order: r.order.map(i => room.players[i]) };
}

module.exports = { ENTRY, MODES, settle };
