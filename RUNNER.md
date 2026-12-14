# Route Runner v3 (مشوار ال١٦ / Trajet du 16)

A pass-the-time game for the actual bus. Only things a real Bus 16 meets. No power-ups, no fantasy.

## Controls
- **Swipe left / right** on the road = change lane (3 lanes). Keyboard: arrows / A D.
- **Hold the red pedal** (or S / Space / Down) = brake. It builds up in 0.25 s, so a quick tap does almost nothing. Let go and the bus pulls away fast again.
- Esc or X = quit (asks first). The game pauses if you leave the tab.

## Speed
- Starts at **61 km/h** and gets faster with distance: about 108 km/h at 1 km, 160 km/h at 3 km, **200 km/h from about 8 km**.
- The screen itself is faster too: closer camera, flashing road joints, lane dashes every 5 m, roadside posts, scenery every 14 m, and white speed streaks from 100 km/h.
- Gaps between obstacles shrink with distance (2 s at the start, about 1 s later) and more of the road is blocked (up to 2 of 3 lanes, never 3).

## What is on the road
| Thing | What happens |
|---|---|
| **Stopped car** (hazard lights), service taxi, barrier / roadworks | Hit = crash |
| **Moving car** (no hazards) | Drives in its lane at 30-55% of your speed. Hit = crash. Appears more often as you go further |
| **Diesel on the road** (one lane, dark oily patch) | Under 50 km/h: the bus slips for 0.8 s (no steering). Over 50 km/h: the back swings out, the bus slides and flips onto its side = crash |
| Pothole | Speed x0.75, once |
| **Speed bump** | Up to 29 km/h smooth, 29-54 km/h hard jolt, **over 54 km/h = crash** (bus flies, bangs down, sparks) |
| Ice | 50+ m, no steering, brake only 35% |
| Pedestrian crossing | People wait, then cross. Hit one = crash |
| Traffic light | Crossing on red = crash |
| Bus stop (right lane bay) | Stop in the bay. Waiting people walk along the kerb to the **right-side door** and get in one by one. People who asked to get off step out first |

## Passengers and money
- Each passenger asks to get off after 0.5-3 km. The **STOP lamp** (bottom left) lights up and a bell rings. Stop at the next bay in the right lane.
- They pay **when they get off**, by distance: **100,000 LBP minimum, 300,000 maximum**, rounded to 5,000.
- If you drive past a bay where someone wanted off, that is a missed stop, and they ask again 400-800 m later.
- Up to 14 passengers on board.
- Money is shown short: 250k, 12.5k, 2.4M (Arabic: ٢٥٠ ألف, ٢.٤ مليون).
- **Total earned** is saved on the phone (per account) and every dropped-off fare is added at once, even if you quit.
- **Best score** (distance) is saved. The lobby and results show "Best score: X km", or "New best: X km" the first time and every time you beat it.

## Instructions
Only in your first game, until you pass **1 km** (a game that crashes before 1 km does not count). After that the tip, the swipe hint, the sign banners and the warning texts never show again. The crash reason and money texts stay.

## Sound (NOT recorded, all made in code)
- Engine: a diesel made from firing thumps that speed up with the revs, with 6 gear changes and wind noise. It is NOT a recording of the real Mini Rosa. If you record one (10 s of steady idle, mp3), put it in the site and add `window.BUS16_ENGINE_URL = 'engine.mp3'` before the game opens. It is used instead.
- Music: a 4-bar bouncy loop in A minor, 104 BPM rising to 118. Drums, arpeggio and a lead melody come in as you go further. It is louder than the engine.
- Mute button works as before.

## BP
Test mode only (dev account): 1 BP per 400 m + 1 per passenger dropped off, max 30 per Beirut day. Real accounts and guests get no BP until the server step.

## Fairness proof
The road is generated from a seed. A moving car is turned into an exact "standing equivalent" for the crash rules, so what you see is what hits you. A simulated driver (reacts every 100-200 ms) reaches 8 km in 59/60 and 60/60 runs. At 300 ms it drops to 56/60, so a real thumb on a bad day should find it hard but not impossible.

## NOT verified (needs your playtest)
- I never heard the sound or the music. Volume balance, and whether it feels like the real bus, are yours to judge.
- The feel: speed ramp, how hard the late road is, swipe distance, brake build-up.
- Real people have slower reactions than my simulated driver. If 200 km/h is unfair, lower `VC_MAX` in runner-core.js.
- No real village names are used (no verified stop order).

## Files
runner-core.js (rules), runner.js (screen and sound), keys `rn.*` in i18n.js, menu row `#gmRun` in index.html. Tests are not shipped.
