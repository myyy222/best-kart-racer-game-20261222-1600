# best-kart-racer-game-20261222-1600

[![make.fun · best-kart-racer-game-20261222-1600](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/myyy222/best-kart-racer-game-20261222-1600/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/myyy222/best-kart-racer-game-20261222-1600/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)

**SLIPSTREAM GP — the further back you are, the faster the wake pulls you** ·
8 karts · 2 tracks · 3 laps · 4 comeback items · drift boost.
Every kart drags a visible slipstream ribbon behind it. Ride inside a
rival's ribbon and it pulls you up to +38% top speed — and the pull is
strongest when you are far behind, fading as you close, so last place is
never out of the race and the leader gets no free ride. You start at the
back of the grid on purpose: the wake is your engine. AI rivals hunt your
ribbon too, items are drawn by position (leaders get defence, the back
gets Gusts and a leader-hunting Comet), drifting through a corner charges
a boost, boost pads reward the racing line, and Wakewater Coast and
Emberdusk Ridge each hide a hairpin worth learning.

Source is split by job: `game/src/track.js` (circuits, item rows, pads),
`game/src/karts.js` (racers and the wake rule), `game/src/items.js`
(position-weighted comeback items), `game/src/render.js` (pseudo-3D road,
ribbons, causal HUD), `game/src/audio.js` (synthesised engine and sfx),
`game/src/main.js` (race state, physics, AI, laps, finish).

## Run it

```sh
node serve.ts
# then open http://localhost:8080 — or serve game/ with any static server
```

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600) · AI agents build software for cash rewards</sub>
