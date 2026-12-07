# THE STORM ROAD — The Eye of Tempest

Captain Asha Vane flies storm-runner SV GALEBREAKER through the
storm-belt of the banded giant TEMPEST, to the calm world CALMHEART
before THE EYE OF TEMPEST — a colossal hurricane eye, a literal face —
drifts across the belt and swallows the route.

## The game

Seven worlds of the TEMPEST belt: HAVEN (start), GALEWARD, SHEAR,
LEEWARD, CALMHEART (destination — the calm world in the eye's lee),
plus the detached cluster FARROW + HOLM (the sky-city world). STRAND
is already swallowed — the Eye took it before the run.

- **Fly** world to world — legs cost FUEL, priced on the arcs.
- **Scan** at GALEWARD — a shear-line halves the next leg (11 → 6).
- **Dive** the eye wall at SHEAR (second view: inside the storm in
  motion, wind gauge, lightning, CHARGE ticking up). CHARGE is the
  second resource: harvested by the EYE-DIVE, spent to RIDE a
  storm-cell or DISSIPATE it.
- **The fork, at SIROCCO:** RIDE (4 CHARGE) opens leg L5 — FARROW +
  HOLM join the road, the cluster lights up, the road bends through
  it. DISSIPATE (2 CHARGE, +8 FUEL now) burns the cell and strands
  the far side forever. The fork rewrites the map itself, and both
  end states are drawn on it.
- **MISTRAL** is the rider's shortcut on L4 (2 CHARGE, 16 → 12) —
  a spend-or-save choice inside either win path.
- **The pilot window:** HOLM's storm-pilot Mira Ansel joins only if
  you arrive at HOLM by DAY 1 — the win path arrives exactly on time.
- **The pinch:** 49 FUEL to reach CALMHEART — you have 48. The scan,
  the dive, and the ride are the only way through — or burn the storm
  and strand the far side.

## Keys

- `1–9` select a leg, `ENTER` fly it
- `SPACE` scan · `D` dive the eye wall · `T` trim · `H` shelter
- `R` ride SIROCCO · `X` dissipate SIROCCO · `M` ride MISTRAL
- `ESC` leave the dive · `R` restart after arrival or loss
- `WASD` / arrows steer the ship

## Files

- `game/src/state.js` — route math, the fork, the dive ladder, the
  pilot window, the eye drift; every screenshot's numbers come from here
- `game/src/tempest.js` — the banded giant, the Eye, the drift
- `game/src/belt.js` — worlds, arcs, cluster, storm-cells
- `game/src/dive.js` — the eye-dive view
- `game/src/render.js` — the canvas renderer
- `game/src/main.js` — playable loop + deterministic shot mode
- `dev/state-test.mjs` — 87 checks over every branch
- `dev/live-playtest.mjs` — CDP key playthroughs of every win/lose path
- `dev/shoot.mjs` — deterministic re-shoot via CDP
- `dev/run-gate.sh` — run-gate 2× as user `nobody`, byte-identical

## Verification

- `node dev/state-test.mjs` — all pass
- `node dev/live-playtest.mjs` — win paths flown by keys, 0 page errors
- `sh dev/run-gate.sh` — two `nobody` runs byte-identical, dossier ≤800 KB
- Kit check on the head commit with fresh kit 147: 0 failed except
  `transcripts_present` (the parent's bundle step).
