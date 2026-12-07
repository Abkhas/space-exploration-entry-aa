// THE EYE-DIVE — the second mode: inside the eye wall. SV GALEBREAKER
// hangs in the storm in motion, wind streaks and lightning around her,
// a big WIND gauge, CHARGE ticking up, the verbs TRIM / SHELTER / RIDE
// on frame. The dive is a different game state, not a panel: a
// different view, its own HUD, different verbs, different stakes — the
// CHARGE harvested here is the fork's ammo. One clear job: the geometry
// of the dive view, so the dive shot and live dive play draw the same
// wall.
import { WIND_NAMES } from './state.js';

// The dive frame: the eye wall fills the frame; the ship hangs center-
// left in the wind; the WIND gauge dominates the right; the inset map
// sits top-right and shows the RIDE happening.
export const DIVE = {
  wallX0: 60, wallY0: 150, wallX1: 780, wallY1: 600,
  ship: { x: 400, y: 380 },
  // wind streaks: fixed, deterministic, in motion by slope
  streaks: [
    { x: 120, y: 200, len: 180, a: 0.28 }, { x: 220, y: 320, len: 220, a: 0.28 },
    { x: 90, y: 460, len: 160, a: 0.28 }, { x: 320, y: 180, len: 200, a: 0.28 },
    { x: 480, y: 300, len: 240, a: 0.28 }, { x: 180, y: 540, len: 190, a: 0.28 },
    { x: 560, y: 200, len: 170, a: 0.28 }, { x: 620, y: 480, len: 210, a: 0.28 },
    { x: 380, y: 540, len: 150, a: 0.28 }, { x: 680, y: 320, len: 190, a: 0.28 },
  ],
  // lightning bolts: fixed strikes, drawn as jagged polylines
  bolts: [
    [[140, 170], [175, 240], [155, 300], [195, 380]],
    [[620, 160], [590, 230], [625, 290], [585, 360]],
    [[380, 560], [410, 500], [385, 450], [420, 400]],
  ],
  // the trim ladder: three passes through the wall, down the right side
  ladder: [
    { n: 1, x: 1120, y: 250, r: 38 },
    { n: 2, x: 1120, y: 360, r: 38 },
    { n: 3, x: 1120, y: 470, r: 38 },
  ],
};

// The big WIND gauge: a ring gauge on the right of the dive view.
export const WIND_GAUGE = { x: 950, y: 340, r: 78 };

// The dive's own HUD line: wind, charge, hull — the map's strip stays
// on top, but the dive's gauges dominate the frame.
export function windLabel(w) { return `WIND ${w} ${WIND_NAMES[w]}`; }
