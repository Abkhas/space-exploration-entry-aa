// THE BELT — the seven worlds of the TEMPEST belt, the detached
// cluster, the two storm-cells, and the priced arcs between them. One
// source of truth for every world's place on the map, so the cover, the
// scan, the dive inset and the arrival all agree. Storm-cells are drawn
// on the map field, NEVER overlapping TEMPEST's disk. No DOM here:
// render.js draws what this file places.
import { LEGS, legCost } from './state.js';

// The seven worlds + the lost one. STRAND is already swallowed — the
// Eye took it before the run. FARROW + HOLM are the detached cluster:
// unreachable until SIROCCO is ridden, stranded forever if it burns.
export const WORLDS = {
  HAVEN:     { x: 140, y: 520, r: 30, label: 'HAVEN', sub: 'START', fill: '#f2e3c0', ring: '#c9b183' },
  GALEWARD:  { x: 340, y: 470, r: 32, label: 'GALEWARD', sub: 'SCAN HERE', fill: '#d08a5a', ring: '#a8663c' },
  SHEAR:     { x: 530, y: 490, r: 32, label: 'SHEAR', sub: 'DIVE HERE', fill: '#cfe4ff', ring: '#7fb8ff' },
  LEEWARD:   { x: 740, y: 530, r: 30, label: 'LEEWARD', sub: 'LONG LEG', fill: '#e8c87a', ring: '#b8934a' },
  CALMHEART: { x: 1020, y: 380, r: 46, label: 'CALMHEART', sub: 'THE CALM WORLD', fill: '#e8f2ff', ring: '#a8c8e8' },
  FARROW:    { x: 960, y: 170, r: 30, label: 'FARROW', sub: 'THE FAR SIDE', fill: '#d8a05a', ring: '#a87838' },
  HOLM:      { x: 1100, y: 170, r: 32, label: 'HOLM', sub: 'THE SKY-CITY', fill: '#ffcf7a', ring: '#e8a54b' },
  STRAND:    { x: 560, y: 260, r: 24, label: 'STRAND', sub: 'SWALLOWED', fill: '#6d7b8d', ring: '#4a5563' },
};

export function world(name) { return WORLDS[name]; }

// The two storm-cells, on the map field — never overlapping TEMPEST's
// disk (disk: center 300,195 r 150; SIROCCO is 305 px away, MISTRAL
// 636 px away). SIROCCO is the fork; MISTRAL is the rider's shortcut.
export const CELLS = {
  SIROCCO: { x: 530, y: 395, r: 36, label: 'SIROCCO', sub: 'THE FORK' },
  MISTRAL: { x: 880, y: 455, r: 30, label: 'MISTRAL', sub: 'RIDER’S SHORTCUT' },
};

// STRAND's dead leg: struck through from shot 1 — the Eye took it
// before the run, and no leg is priced there.
export const STRUCK_ARC = { from: 'STRAND', to: 'HAVEN', c: [350, 400] };

// Each leg's arc: a quadratic curve from world to world, with its price
// printed on the arc itself. L5 is dashed until the RIDE opens it.
export const ARCS = [
  { id: 'L1', from: 'HAVEN', to: 'GALEWARD', c: [240, 500] },
  { id: 'L2', from: 'GALEWARD', to: 'SHEAR', c: [435, 445] },
  { id: 'L3', from: 'SHEAR', to: 'LEEWARD', c: [635, 505] },
  { id: 'L4', from: 'LEEWARD', to: 'CALMHEART', c: [900, 480] },
  { id: 'L5', from: 'SHEAR', to: 'FARROW', c: [760, 330], rideOnly: true },
  { id: 'L6', from: 'FARROW', to: 'HOLM', c: [1030, 130] },
  { id: 'L7', from: 'HOLM', to: 'CALMHEART', c: [1120, 280] },
];

// Midpoint of a quadratic bezier: where the price sits on the arc.
export function arcMid(arc) {
  const a = WORLDS[arc.from], b = WORLDS[arc.to], c = arc.c;
  return { x: 0.25 * a.x + 0.5 * c[0] + 0.25 * b.x, y: 0.25 * a.y + 0.5 * c[1] + 0.25 * b.y };
}

// The price the arc shows on the map: the live cost, or the repriced
// one after the scan / the MISTRAL ride — with the old price struck
// through in the label.
export function arcPrice(arc, st) {
  const leg = LEGS.find((l) => l.id === arc.id);
  const cost = legCost(leg, st);
  return { cost, base: leg.base, repriced: cost !== leg.base };
}

// Which legs the ship has already flown (solid bright) vs still to fly.
export function arcFlown(arc, st) {
  const leg = LEGS.find((l) => l.id === arc.id);
  return leg.n <= st.leg;
}

// Is this arc locked on the map: L5 before the RIDE (dashed, greyed),
// L6/L7 while the cluster is unreachable (they hang off the closed L5).
export function arcLocked(arc, st) {
  if (arc.rideOnly && !st.rode) return true;
  if ((arc.id === 'L6' || arc.id === 'L7') && !st.rode) return true;
  return false;
}

// Where a world sits: the cluster lights up once ridden; FARROW + HOLM
// grey out and are marked STRANDED once SIROCCO burns.
export function worldPos(name, st) {
  const w = WORLDS[name];
  const cluster = name === 'FARROW' || name === 'HOLM';
  if (cluster && st.dissipated) return { ...w, stranded: true };
  if (cluster && !st.rode) return { ...w, unreachable: true };
  if (cluster && st.rode) return { ...w, lit: true };
  if (name === 'HOLM' && st.pilot) return { ...w, pilot: true };
  return { ...w };
}
