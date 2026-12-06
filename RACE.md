# سباق ال١٦ / Bus 16 Race

Status (6 Dec 2026): **Practice works for everyone. PvP works in test mode only** (simulated players, BP kept on the phone). Real online PvP needs a server, see section 4.

## 1. How the game works

- 60 seconds, 2 to 4 buses, one lane each, a button under each lane.
- Every 1.6 to 3.4 seconds the screen flips instantly between two phases:
  - **FAST (red):** tap **your own** button (the gas pedal). More taps means more speed.
  - **SLOW (blue):** tap the **STOP bell** under the other buses to slow them down, usually the leader.
- Wrong button, wrong moment (as you asked):
  - Your own button in SLOW slows you a little (keeps 97% of your speed per tap).
  - A rival's button in FAST boosts them slightly (+2.5 km/h per tap).
- Fast fingers win: a run of quick taps builds a combo (up to +60% per tap), speed fades out near the top so nobody runs away, and the game ignores taps closer than 45 ms (about 22 per second) so a simple auto-clicker gains nothing.
- The bus in front when the clock hits zero wins. The camera follows the leader, the others fall back by their real gap.
- The button's look: gas pedal on your lane, passenger STOP bell on the others, glowing red or blue in the active phase and dimmed when pressing it would be a mistake.
- Sound, all generated (no files): engine pitch follows your speed, a tick per tap, different sounds for hits and being hit, a rising sweep for FAST and a falling bell for SLOW, bus horn at the start and finish. The music is a maqam Hijaz riff over a maqsum drum pattern, and the tempo goes up in the last 10 seconds. A mute button is in the lobby and in the race (remembered).

## 2. Modes

| | Cost | Prize |
|---|---|---|
| Practice (2, 3 or 4 buses, Easy / Pro / Legend) | free, no BP | none |
| PvP 1 v 1 | 30 BP | 60 BP |
| PvP 1 v 1 v 1 | 30 BP | 90 BP |
| PvP 1 v 1 v 1 v 1 | 30 BP | 120 BP |

The entry is taken when the match is found (you see it leave your balance), the winner gets the whole pot added with a coin shower, a loser's balance stays reduced. The prize is exactly everybody's entries, the house takes nothing, so the only way new BP enters the game is still the daily wheel.

Computer drivers (tested with a simulated human who taps at a steady speed):
- **Easy** is beaten by about 5 to 6 taps a second.
- **Pro** needs about 7 taps a second. A casual 5 to 6 loses almost always.
- **Legend** needs about 10 or more.
They stop the old action the instant the phase changes, wait a human reaction time (110 to 330 ms depending on level), press the right button about 98% of the time and hit the leader most of the time.

## 3. Who can do what today

| Player | Practice | PvP |
|---|---|---|
| Guest | yes | asked to sign in |
| Developer mode (testers) | yes | yes, **simulated players**, BP stays on the phone |
| Real signed-in account | yes | locked: "Online PvP opens soon" (`PVP_LIVE = false` at the top of `race.js`) |

Real accounts are locked on purpose. Their BP lives in the database, and anything the phone itself can write, a cheater can write too. The database rules only allow +100 BP together with a new daily spin, so the app **cannot** pay a PvP prize from the phone, and I will not loosen those rules to make it possible.

## 4. Real online PvP (next step, needs the Firebase Blaze plan, same one the cheat-proof wheel needs)

The rules file `race-core.js` is deterministic: the same seed and the same taps always give the same result. That is what makes a cheat-proof server possible. `functions/race-logic.js` already does the settlement (tested), and `functions/race-core.js` is an identical copy of the phone's rules (a test checks they match).

Flow:
1. **Join** (Cloud Function): checks the player has 30 BP, takes it with the admin rights, puts the player in a waiting list for 2, 3 or 4. When the room is full it creates `races/<id>` with a random `seed` and a start time 6 seconds ahead, using the server clock.
2. **Play:** every phone runs the same game from the seed. Each phone streams its own taps to `races/<id>/taps/<uid>` (database rules: only your own node, only appending, only inside the race window). Opponents' buses are drawn from their streamed taps, a few hundred milliseconds late. This is only for display.
3. **Settle** (Cloud Function, a few seconds after the end): replays every player's taps with `race-logic.settle()`, decides the winner, adds the prize with the admin rights, marks the room settled so it cannot pay twice. Nobody can edit the winner from a phone.
4. **Leavers and no-shows:** a player who never connects is refunded, a player who quits mid-race loses the entry (same as now).

What this does and does not stop:
- Stops: changing your own BP, claiming a win, sending taps for another player, sending thousands of taps (rejected), sending taps outside the 60 seconds.
- Does **not** stop: an auto-clicker running at the allowed rate (about 22 taps a second, faster than almost any human, so an app that taps for you at 20 a second beats most players). No server can see that. If it becomes a problem, add an easy cap in the phone UI and report-a-cheater later.
- Two accounts owned by the same person can pass BP between each other. That does not create BP, it just moves it.

Cost and limits: the free Spark plan allows about 100 phones connected at the same time, enough to test with friends, not to launch.

## 5. Store rules to remember (blunt)

- **Do not let people buy BP and also wager BP.** Paid points that can be staked and won is gambling under both Apple's and Google's rules, and it is also a legal problem in many countries. Today BP is free (daily wheel only), keep it that way, or keep PvP and any BP shop completely separate. This also fits the earlier advice not to sell BP at all.
- If the PvP loot is ever real prizes (free rides, shop vouchers), tell me first, the store rules change.
- A privacy policy and an age line are needed before either store.

## 6. Files

| File | What |
|---|---|
| `race-core.js` | The rules (no screen, no sound). Phone and server use the same file. |
| `race.js` | Lobby, matchmaking screen, the race screen, sounds, music, results. Opens with `bus16Race.open()`. |
| `index.html` | A "Bus 16 Race" row under Daily spin in the Games menu, and the two script lines at the bottom. |
| `i18n.js` | 69 race texts in English, Arabic and French (plus the menu line). |
| `auth-guard.js` | `bus16DevAddPoints()` so test mode can pay and win BP on the phone. Developer mode only. |
| `functions/race-logic.js`, `functions/race-core.js` | Server settlement, not deployed. |

The `?v=` on the script tags went up, so upload **all** the pages from the zip.

## 7. Not verified here

- Sound and music were generated without errors but I cannot hear them. Check the volume balance, the engine and the music loop on your phone.
- Multi-finger tapping, haptics and the real feel on a touch screen. I tested with simulated taps. Check that fast tapping with two thumbs on one button registers and that the page doesn't zoom or scroll.
- The balance numbers come from a simulated tapper, not real people. Expect to tune the three driver levels after a few real races.
- Safari on iPhone (audio starts only after a tap, the game does that, but I could not test Safari).
