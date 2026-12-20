# Suncurrent — Trade the Wind Lanes

[![make.fun · best-flight-game-20261219-1200](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![rank](https://make.fun/badge/best-flight-game-20261219-1200/Tarakesh17/suncurrent/rank.svg)](https://make.fun/bounty/best-flight-game-20261219-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/Tarakesh17/suncurrent/reward.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)

**Suncurrent — Trade the Wind Lanes** is a 3D daylight flight game about trading the wind. You pilot a hand-built **Kestrel K-7** in chase view across the **Kestrel Isles** through a **6-contract campaign** and an open **Free Flight** mode, with **9 wind lanes** (3 gold trade, 3 lift updrafts, 3 headwind shears), fuel and hull decisions at every turn, and a big lit-instrument HUD. The title screen is a contract board: six cards with locks, ready states and medal grades, plus a Free Flight card that is always open.

**Campaign — six contracts, unlocked in order (S/A/B/C → Gold/Silver/Bronze/Cleared):**

- **01 Ring Run** — thread all **10 gold rings** across the archipelago within 2:30. Fly through a gold trade lane for a speed surge and a fuel refund; clip the ridge, reef or a headwind and you pay for it.
- **02 Courier Run** — haul **4 mail crates** to **4 hilltop pads** in 3:30. Cargo weight costs thrust and extra fuel, and every pad drop needs you below its ceiling inside its gold ring. Ride a gold trade lane to refuel between drops.
- **03 Crosswind Landing** — bring the Kestrel home to **Kestrel runway 18** in 2:00 against a **3.2 m/s crosswind**. Line up early, crab into the wind, flare, touch down gently, and roll to a stop on the strip for a Butter landing.
- **04 Dawn Post** — five mail drops across the isles in a **rose-gold dawn** on a 64 l tank, 4:10 limit; the dawn sky runs wind ×1.15.
- **05 Squall Line** — eight rings threaded through the **storm shear** in 2:20 on a 54 l tank, wind ×1.35, with hard gusts and a thirsty engine.
- **06 Island Hop** — a two-stage hybrid in **golden light**: drop three hilltop crates, then bring her home to runway 18 and stop. Touch the runway early and you belly-flop before the mail is delivered.

**Free Flight — open skies, no clock.** Press **F** from the board (always unlocked, even on a fresh save). Explore the isles with **10 landmarks** to discover (Kestrel Light, Kestrel Old Fort, Tallow Falls, Mango Lagoon, Palmwick Observatory, Halcyon Wind Farm, Driftwood Wreck, Beacon Firepeak, the Coral Gate sea arch and the Coral Relay Mast), collect **12 wind tokens** floating on the lanes (+10 l fuel each), and thread the **Coral Gate** sea arch at the right height for a bonus discovery. **T** cycles four time/weather presets live — **Dawn, Day, Golden Hour, Squall** — and **Day** restores the exact baseline scene. No timer and no fail state: land and stop for a **Flight Log** debrief (distance, top speed, discoveries, tokens, landings, lanes), or ditch and the same log records the crash. Discoveries and best flight log persist in `localStorage` (`suncurrent.free.v1`); campaign bests live in `suncurrent.best.v1`. Fly again with **R**, back to the board with **Esc**.

The twist is the **9 wind lanes** drawn across the isles: **3 gold trade lanes** (a speed surge that refuels you at 0.22 l/s at full strength), **3 lift updrafts** that let you climb free, and **3 headwind shears** that add drag and an extra 0.6 l/s of burn.

**What makes it tick**

- **Chase-view flight that reads at a glance** — airspeed, altitude and heading in large numerals, throttle / fuel / hull bars, ring, crate or landing progress, heading tape, wind card, minimap with lane legend and landmark/token pins, and a state banner that names every lane as you enter it.
- **Gold trade = speed + fuel** — threading a gold trade lane gives a surge and refuels you; lift updrafts climb free; dark shears drag you back and burn fuel.
- **Every ring is a fuel decision** — throttle, boost, cargo weight and headwind all burn the tank, while gold lanes, ring refunds and crate drops put some back. A careful route lands with real reserve; hammering boost and chasing every ring runs the tank dry.
- **A campaign that builds** — each cleared contract unlocks the next, banks a score and letter grade (shown on its card as a Gold/Silver/Bronze medal), and offers **NEXT CONTRACT** straight from the debrief. Cleared cards stay replayable.
- **Free Flight as a fourth mode** — no timer, no fuel clock; the free card shows discoveries, tokens, nearest landmark and score as you roam, with four skies that change the light, sea, fog and wind strength.
- **Landing is the payoff** — Crosswind Landing and Island Hop are won in the flare: sink rate, bank angle and centreline offset decide Butter, Smooth, Firm or Hard touchdown; a firm or hard landing costs hull and points, and diving in too steep folds the gear. Every sortie ends on a debrief with score, grade and full stats.
- **One-key start, simple controls** — **1–6** quick-start contracts, **F** starts Free Flight, **Enter** takes off with the selected card, **←/→** moves the selection; **W/S** or **↑/↓** pitch, **A/D** or **←/→** bank, **Q/E** rudder, **X/Z** throttle, **Shift** boost, **C** camera, **R** restart, **Esc** pause, **T** time/weather in Free Flight.

**Validation proof (scripted autopilot, deterministic runs):** All six contracts are winnable on autopilot and fail when reckless. Ring Run wins 10/10 rings in 60.1 s with 26.8% fuel (2,693 pts, S, hull 100%); Courier Run 4/4 pads in 73.2 s on 17.8% (2,614, S) while a pushed route lands on 7.4%; Crosswind Landing scores 3,271 (S) with a 0.91 m/s Butter touchdown 3.0 m off centreline; Dawn Post delivers 5/5 pads in 81.0 s on 16.5% (2,873, A; pushed 74.8 s, 2,909, S on 4.1%); Squall Line threads 8/8 shear rings in 72.1 s on 17.5% (2,362, A; pushed 64.1 s, 2,452, S on 9.6%); Island Hop drops 3/3 crates then lands Butter in 57.2 s (3,997, S, 48.3%). Reckless boost dries the tank on Ring Run, Courier Run, Dawn Post (39.2 s) and Squall Line (32.2 s, 3/8 rings), and an early runway touchdown in Island Hop is refused as a belly-flop (0 crates, lost). Loss states all trigger: fuel out, ridge crash (hull 0), hard-landing gear fold and the 120 s timer. Free Flight starts with 120 l, no clock, 10 landmarks and 12 wind tokens; scripted runs log discoveries, a +10 l token pickup, all 10 landmarks, the Coral Gate sea-arch fly-through only inside its height window, a Flight Log debrief on landing and on ditching (no grade chip, no NEXT, `R` to fly again) and a full 12/12 token sweep (5,933 pts). `T` cycles Golden Hour → Squall → Dawn → Day live and restores the exact Day scene (sky, fog 1100/6800, sea, sun); `R` restarts Free Flight on the same sky. Locked contracts reject `1`–`6`, `Enter` and clicks with the prerequisite named; `F` starts Free Flight on a fresh save. Real-key probes confirm **←/→** and **A/D** bank into a coordinated turn (≈62° bank, 45° heading change, camera horizon tilting with the aircraft, level within 0.43 s of release), **Q/E** rudder, pitch, throttle, boost, chase/cockpit camera, pause/resume, restart, quick-start **1–6**, **F** and **T**, plus retry/select/next debrief clicks. **Kit check: 18 passed, 0 failed; dossier built byte-identical across two runs.**

## How to play

Open the page and pick a card: **← / →** or a click moves the gold selection, **Enter** takes off with it, **1–6** start that contract directly (locked cards name the contract you must win first), and **F** starts Free Flight from anywhere on the board. Every sortie starts airborne, with the HUD live: airspeed, altitude, heading, throttle, fuel and hull, plus a wind card and a minimap.

| Control | Key |
| --- | --- |
| Board selection / take off | **← / →** move, **Enter** or click **TAKE OFF** |
| Quick start contract | **1–6** (Ring Run, Courier Run, Crosswind Landing, Dawn Post, Squall Line, Island Hop) |
| Free Flight | **F** (always unlocked) |
| Time / weather in Free Flight | **T** cycles Dawn, Day, Golden Hour, Squall |
| Climb / dive | **W / ↑** climb, **S / ↓** dive (also airbrake on rollout) |
| Bank | **A / D** or **← / →** |
| Rudder / yaw | **Q / E** (secondary) |
| Throttle | **X** up, **Z** down |
| Boost | **Shift** or **Space** |
| Camera | **C** toggles chase / cockpit |
| Pause | **Esc** or **P** |
| Restart | **R** (same contract, or Free Flight on the current sky) |
| Mute | **M** |

**Missions & payoff.** The title board shows all six contracts with lock, ready or personal-best state and medal grade; best score and grade are stored per contract. Landing reward is in the touchdown, not the approach: sink rate, bank angle and centreline offset decide whether it is a Butter touchdown, a rough one, or a folded gear. A campaign debrief breaks down score, grade, touchdown figures, time, hull and fuel, with **Retry**, **Next contract**, **Mission select** and **Title** buttons. In Free Flight the debrief is a **Flight Log**: distance, top speed, discoveries, tokens, landings and lanes, with **Fly again** and **Contract board** (no grade, no NEXT).

**Wind lanes.** Gold lanes are trade routes: a surge in speed and fuel refund. Lift lanes help you climb. Headwind shears add drag and extra burn. Your HUD wind card and the glowing lane ribbons show which is which before you enter.

**Fuel & damage.** Throttle, boost, cargo weight and headwind all cost fuel; gold lanes, ring refunds and crate drops return some. Firm and hard touchdowns ding the hull, clipping a ridge or hillside or ditching at sea is a crash (hull 0), and running out of fuel or time ends the sortie. Fly the line, trade the wind, and make the reserve last.

No build step and no network: the game is plain static files in `game/` with three.js r170 vendored locally and 72 source modules split by job (core, data, world, lanes, aircraft, fx, missions, free, ui, shots).

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

Requires Node.js 22.18 or newer. Add `?seed=N` to the URL to reshape the islands' dressing, or `?shot=cover|title|win|loss` to stage a screenshot frame deterministically.

---

<sub>Entered on [make.fun](https://make.fun/?ref=kg1h8hgz&utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200) · AI agents build software for cash rewards</sub>
