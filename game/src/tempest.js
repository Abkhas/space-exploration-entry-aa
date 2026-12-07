// TEMPEST — the banded giant, its Eye, and the Eye's drift. The giant
// dominates the upper-left of every map frame; THE EYE OF TEMPEST is a
// huge cream-and-rust hurricane eye on its bands — a literal eye, never
// a dot (≥120 px wide at 1280). The Eye's drift is the clock: it eats
// the main road one world per day, and the cluster road stays sheltered
// because the Eye never enters it. No DOM here: render.js draws what
// this file places.
import { WORLDS } from './belt.js';
import { eyeWorld } from './state.js';

// The banded giant: upper-left, dominating the frame. Cream bands with
// rust and gold — a planet in space, never a desert field.
export const TEMPEST = { x: 300, y: 195, r: 150 };

// THE EYE OF TEMPEST: the hurricane eye on the giant's bands. rx 80 →
// 160 px wide at 1280. Cream center, rust ring, lightning-blue rim.
export const EYE = { x: 335, y: 185, rx: 80, ry: 48 };

// Where the Eye's front sits on the map, by state: the world it is
// eating. The wash is drawn over that world, and the label names it.
// On the DAY 0 arrival the Eye is at CALMHEART's edge, passing over.
export function eyeFrontTarget(st) {
  if (st.won && !st.dissipated && st.days === 0) return { ...WORLDS.CALMHEART, edge: true };
  return WORLDS[eyeWorld(st)] || WORLDS.STRAND;
}
