# Route Runner (مشوار ال١٦ / Trajet du 16)

A pass-the-time game for the actual bus. Only things a real Bus 16 meets. No power-ups, no fantasy.

## Controls
- **Swipe left / right** on the road to change lane (3 lanes). No buttons. Keyboard: arrows / A D.
- **Hold the red pedal** (or S / Space / Down) to brake. The brake builds up over 0.25 s and fades in 0.12 s, so a quick tap does almost nothing. A short hold slows you a little, keep holding to stop completely.
- Esc or X = quit (asks first). The game pauses if you leave the tab.

## What is on the road
| Thing | What happens |
|---|---|
| Stopped car, service taxi (red plate, hazards), concrete barrier / roadworks | Hit it = crash |
| Pothole | Speed x0.62, once |
| **Speed bump** (sign 60 m before) | up to 25 km/h smooth, 25-43 km/h hard jolt (loses speed, bus hops), **over 43 km/h = crash** (bus flies, bangs down, sparks and dust, rocks, hazard lights) |
| Ice (sign 80 m before) | 50 m, no steering, brake only 35% |
| Pedestrian crossing | People wait at the kerb, then cross. Hit one = crash |
| Traffic light | Crossing the line on red = crash |
| Bus stop (right lane bay, 34 m) | Hold the brake until the bus is **fully stopped** (under 5 km/h) for about 1 s. Passengers board only while stopped |

The speed number on the top bar turns green / amber / red when a bump is close, so you can see if you are slow enough.

## Scoring
Fares are the real prices: 200,000 / 250,000 / 350,000 LBP per passenger (1-4 per stop). Score = fares + distance.
BP: test mode only (dev account), 1 BP per 250 m + 1 per passenger, max 30 per Beirut day. Real accounts and guests get no BP until the server step (the database rules do not let the phone write points).

## Fairness proof
The road is generated from a seed, only static obstacles, never 3 lanes blocked, nothing near special events. A simulated driver that reacts every 100-200 ms (steers, brakes for bumps, stops at bays, waits at crossings and lights) reached 5 km in 58 of 60 runs. The only crashes were the bot walking into pedestrians. So the road is beatable.

## NOT verified
- Sound was never heard by me (all generated tones).
- How it feels in a thumb: swipe distance (26 px), brake build-up, and the 43 km/h bump limit need your playtest.
- No real village names are used (no verified stop order).

## Files
runner-core.js (rules), runner.js (screen), keys `rn.*` in i18n.js, menu row `#gmRun` in index.html. Tests are not shipped.
