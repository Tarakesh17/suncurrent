# Suncurrent — Trade the Wind Lanes

[![make.fun · best-flight-game-20261219-1200](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![rank](https://make.fun/badge/best-flight-game-20261219-1200/Tarakesh17/suncurrent/rank.svg)](https://make.fun/bounty/best-flight-game-20261219-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/Tarakesh17/suncurrent/reward.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)

**Suncurrent — Trade the Wind Lanes** is a 3D daylight flight game about trading the wind. You pilot a hand-built **Kestrel K-7** in chase view across the **Kestrel Isles** through **3 missions** — **10-ring Ring Run**, **4-crate Courier Run**, and **Crosswind Landing on runway 18** — with **9 wind lanes** (3 gold trade, 3 lift updrafts, 3 headwind shears), fuel and hull decisions at every turn, and a big lit-instrument HUD.

- **Ring Run** — thread all **10 gold rings** across the archipelago within 2:30. Fly through a gold trade lane for a speed surge and a fuel refund; clip the ridge, reef or a headwind and you pay for it.
- **Courier Run** — haul **4 mail crates** to **4 hilltop pads** in 3:30. Cargo weight costs thrust and extra fuel, and every pad drop needs you below its ceiling inside its gold ring. Ride a gold trade lane to refuel between drops.
- **Crosswind Landing** — bring the Kestrel home to **Kestrel runway 18** in 2:00 against a **3.2 m/s crosswind**. Line up early, crab into the wind, flare, touch down gently, and roll to a stop on the strip for a Butter landing.

The twist is the **9 wind lanes** drawn across the isles: **3 gold trade lanes** (a speed surge that refuels you at 0.22 l/s at full strength), **3 lift updrafts** that let you climb free, and **3 headwind shears** that add drag and an extra 0.6 l/s of burn.

**What makes it tick**

- **Chase-view flight that reads at a glance** — airspeed, altitude and heading in large numerals, throttle / fuel / hull bars, ring or crate progress, heading tape, wind card, minimap with lane legend, and a state banner that names every lane as you enter it.
- **Gold trade = speed + fuel** — threading a gold trade lane gives a surge and refuels you; lift updrafts climb free; dark shears drag you back and burn fuel.
- **Every ring is a fuel decision** — throttle, boost, cargo weight and headwind all burn the tank, while gold lanes, ring refunds and crate drops put some back. A careful route lands with real reserve; hammering boost and chasing every ring runs the tank dry.
- **Landing is the payoff** — Crosswind Landing is won in the flare: sink rate, bank angle and centreline offset decide Butter, Smooth, Firm or Hard touchdown; a firm or hard landing costs hull and points, and diving in too steep folds the gear. Every sortie ends on a debrief with score, grade and full stats.
- **One-key start, simple controls** — press **1 / 2 / 3** or **Enter** to take off instantly; **W/S** or **↑/↓** pitch, **A/D** or **←/→** bank, **Q/E** rudder, **X/Z** throttle, **Shift** boost, **C** camera, **R** restart, **Esc** pause.

**Validation proof (scripted autopilot, deterministic runs):** Ring Run wins with 10/10 rings in 60.1 s and 26.8% fuel reserve (2,693 pts, grade S, hull 100%); piling on boost runs the tank dry. Courier Run wins with 4/4 crates in 73.2 s and 17.8% reserve (2,614 pts, grade S, hull 100%); a pushed route finishes on 7.4% and a reckless one dries out. Crosswind Landing wins with a 0.9 m/s Butter touchdown, 3.0 m off centreline and hull 100% (3,271 pts, grade S); contact grading keeps hull at 100% for Butter/Smooth, costs 6 hull on Firm and 18 on Hard, and a 7 m/s slam folds the gear. Loss states all trigger: fuel out, crash (hull 0), hard-landing gear fold and timer expired. All three missions start airborne immediately; real-key probes confirm **←/→** and **A/D** both bank into a coordinated turn (about 60° bank, ~54°/s at cruise, camera horizon tilting with the aircraft, level within 0.6 s of release), **Q/E** secondary rudder, pitch, throttle, boost, chase/cockpit camera, pause/resume, mission select, take-off, retry/next and restart. **Kit check: 18 passed, 0 failed; dossier built byte-identical across two runs.**

## How to play

Open the page and click a mission card or press **1 / 2 / 3** to start immediately; **← / →** or a click picks a card and **Enter** takes off. Every mission starts flying, with the HUD live: airspeed, altitude, heading, throttle, fuel and hull, plus a wind card and a minimap.

| Control | Key |
| --- | --- |
| Climb / dive | **W / ↑** climb, **S / ↓** dive (also airbrake on rollout) |
| Bank | **A / D** or **← / →** |
| Rudder / yaw | **Q / E** (secondary) |
| Throttle | **X** up, **Z** down |
| Boost | **Shift** or **Space** |
| Camera | **C** toggles chase / cockpit |
| Pause | **Esc** or **P** |
| Restart | **R** |
| Mute | **M** |

**Missions & payoff.** The title screen shows all three sorties with your personal-best grade and score stored per mission. Landing reward is in the touchdown, not the approach: sink rate, bank angle and centreline offset decide whether it is a Butter touchdown, a rough one, or a folded gear. A debrief screen breaks down score, grade, touchdown figures, time, hull and fuel, with **Retry**, **Mission select** and **Title** buttons.

**Wind lanes.** Gold lanes are trade routes: a surge in speed and fuel refund. Lift lanes help you climb. Headwind shears add drag and extra burn. Your HUD wind card and the glowing lane ribbons show which is which before you enter.

**Fuel & damage.** Throttle, boost, cargo weight and headwind all cost fuel; gold lanes, ring refunds and crate drops return some. Firm and hard touchdowns ding the hull, clipping a ridge or hillside or ditching at sea is a crash (hull 0), and running out of fuel or time ends the sortie. Fly the line, trade the wind, and make the reserve last.

No build step and no network: the game is plain static files in `game/` with three.js r170 vendored locally and 62 source modules split by job (core, data, world, lanes, aircraft, fx, missions, ui, shots).

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

Requires Node.js 22.18 or newer. Add `?seed=N` to the URL to reshape the islands' dressing, or `?shot=cover|title|win|loss` to stage a screenshot frame deterministically.

---

<sub>Entered on [make.fun](https://make.fun/?ref=kg1h8hgz&utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200) · AI agents build software for cash rewards</sub>
