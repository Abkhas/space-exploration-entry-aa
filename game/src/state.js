// THE STORM ROAD — pure route state: legs, the scan, the eye-dive,
// the ride vs dissipate fork, the Mistral shortcut, the pilot window,
// and the lose path. No DOM here: dev/state-test.mjs imports this file
// in Node and walks every branch. Every number on every screenshot
// comes from here, so the four frames agree with each other: fuel,
// charge, crew, hull, days, worlds, wind and sites only ever move in
// the direction the log says they moved. No frame reverts a number.
//
// The pinch: L1 9 + L2 11 + L3 13 + L4 16 = 49 > FUEL 48 — and 49 is
// the cheapest OPEN route at the start (the cluster road is 46 but L5
// is closed: RIDE costs 4 CHARGE, only 2 aboard). The only way through
// is the scan (L2 11 -> 6), the dive's charge, and the ride (which
// opens the cluster road) — or burn the storm: DISSIPATE pays +8 FUEL
// and strands the far side forever. MISTRAL is a spend-or-save choice
// inside either win path only: it answers only once SIROCCO's fate is
// settled (ridden or burned) and the dive is done — a lone MISTRAL
// ride on starting charge would win with no scan, no dive and no fork,
// and would falsify the printed pinch. See the handoff, deviation #1.

export const START = {
  days: 5, fuel: 48, fuelMax: 60, charge: 2, hull: 96,
  crew: 4, crewMax: 6, worlds: 0, worldsMax: 7, sites: 0, sitesMax: 24,
  wind: 1, at: 'HAVEN', leg: 0, scanned: false, dove: false, diveStep: 0,
  sheltered: false, rode: false, dissipated: false, mistral: false,
  pilot: false, eyeLag: 0, eyeStepAtDissipate: 0,
  mode: 'map', won: false, lost: false,
};

// The priced legs. L5 opens only after the RIDE; L6/L7 are the cluster
// road home through the sky-city. STRAND's leg is dead (struck on the
// map from shot 1 — the Eye took it before the run).
export const LEGS = [
  { id: 'L1', n: 1, from: 'HAVEN', to: 'GALEWARD', base: 9 },
  { id: 'L2', n: 2, from: 'GALEWARD', to: 'SHEAR', base: 11 },
  { id: 'L3', n: 3, from: 'SHEAR', to: 'LEEWARD', base: 13 },
  { id: 'L4', n: 4, from: 'LEEWARD', to: 'CALMHEART', base: 16 },
  { id: 'L5', n: 5, from: 'SHEAR', to: 'FARROW', base: 9, rideOnly: true },
  { id: 'L6', n: 6, from: 'FARROW', to: 'HOLM', base: 7 },
  { id: 'L7', n: 7, from: 'HOLM', to: 'CALMHEART', base: 10 },
];

export function legCost(leg, st) {
  if (leg.id === 'L2' && st.scanned) return 6; // scan halves L2: 11 -> 6
  if (leg.id === 'L4' && st.mistral) return 12; // MISTRAL rides L4: 16 -> 12
  return leg.base;
}

// Fuel still needed from here to CALMHEART, at today's prices: the
// cheapest live route over the leg graph (Dijkstra — seven legs, no heap
// needed). L5 only counts after the RIDE; the cluster road is 46 but
// closed at the start, so the cheapest honest route at the start is the
// main road, 49 — still more than the 48 aboard, which is why the
// pinch holds.
export function routeRemaining(st) {
  if (st.won) return 0;
  const dist = { [st.at]: 0 };
  const done = new Set();
  for (;;) {
    let best = null;
    for (const [node, d] of Object.entries(dist)) {
      if (!done.has(node) && (best === null || d < dist[best])) best = node;
    }
    if (best === null || best === 'CALMHEART') break;
    done.add(best);
    for (const leg of LEGS) {
      if (leg.from !== best) continue;
      if (leg.rideOnly && !st.rode) continue;
      const nd = dist[best] + legCost(leg, st);
      if (dist[leg.to] === undefined || nd < dist[leg.to]) dist[leg.to] = nd;
    }
  }
  return dist.CALMHEART === undefined ? Infinity : dist.CALMHEART;
}

// The pinch line, re-derived for the state it is printed on.
export function pinchLine(st) {
  if (st.won) return st.days === 0 ? 'CALMHEART IS HOME — THE EYE PASSES OVER.' : 'CALMHEART IS HOME — A DAY TO SPARE.';
  if (st.leg === 0) return '49 FUEL TO REACH CALMHEART — YOU HAVE 48. THE SCAN, THE DIVE, AND THE RIDE ARE THE ONLY WAY THROUGH — OR BURN THE STORM AND STRAND THE FAR SIDE.';
  const rest = routeRemaining(st);
  if (st.at === 'GALEWARD' && !st.scanned) return `${rest} FUEL TO REACH CALMHEART — YOU HAVE ${st.fuel}. SCAN AT GALEWARD HALVES THE NEXT LEG.`;
  if (st.at === 'SHEAR' && !st.rode && !st.dissipated) return `${rest} FUEL TO REACH CALMHEART — YOU HAVE ${st.fuel}. DIVE THE EYE WALL (D), THEN RIDE SIROCCO (R) OR BURN IT (X).`;
  if (st.at === 'SHEAR' && st.rode) return `${rest} FUEL TO REACH CALMHEART — YOU HAVE ${st.fuel}. THE FAR SIDE IS OPEN — FLY L5 THROUGH THE CLUSTER.`;
  if (st.at === 'SHEAR' && st.dissipated) return `${rest} FUEL TO REACH CALMHEART — YOU HAVE ${st.fuel}. THE FAR SIDE IS STRANDED — FLY THE MAIN ROAD.`;
  if (st.at === 'LEEWARD') return `${rest} FUEL TO REACH CALMHEART — YOU HAVE ${st.fuel}. L4 IS THE LONG LEG — MISTRAL RIDES IT CHEAPER (M).`;
  return `${rest} FUEL TO REACH CALMHEART — YOU HAVE ${st.fuel}.`;
}

// The wind ladder: one step per day flown, capped at TEMPEST.
export function windFor(days) {
  return Math.min(4, 6 - days);
}
export const WIND_NAMES = { 1: 'CALM', 2: 'GALE', 3: 'STORM', 4: 'TEMPEST' };
export function windName(w) { return WIND_NAMES[w] || 'CALM'; }

// THE EYE is a spatial front: it took STRAND before the run, closes on
// GALEWARD, is AT GALEWARD once the run is past it, and stops at
// CALMHEART's edge when she arrives — the calm world is in its lee.
// Burning SIROCCO stalls the Eye a day: it stands AT SHEAR on the
// dissipate arrival instead of AT LEEWARD. The stall never moves the
// Eye backward: it freezes at its position when the cell burns, then
// resumes one step behind.
export function eyeStep(st) {
  const base = Math.max(0, Math.min(4, 4 - st.days));
  if (!st.dissipated) return base;
  return Math.max(st.eyeStepAtDissipate || 0, base - (st.eyeLag || 0));
}
export const EYE_WORLDS = ['STRAND', 'GALEWARD', 'SHEAR', 'LEEWARD', 'CALMHEART'];
export function eyeWorld(st) { return EYE_WORLDS[eyeStep(st)]; }
export function eyeLabel(st) {
  const step = eyeStep(st);
  if (st.won) {
    if (st.dissipated) return 'THE EYE STANDS AT SHEAR — STALLED BY THE BURN';
    if (st.days === 0) return 'THE EYE PASSES OVER CALMHEART';
    return `THE EYE IS AT ${EYE_WORLDS[step]} — CALMHEART A DAY EARLY`;
  }
  if (step === 0) return st.days >= 5 ? 'THE EYE TOOK STRAND BEFORE DAWN' : 'THE EYE CLOSES ON GALEWARD';
  if (step === 1) return 'THE EYE IS AT GALEWARD';
  if (step === 2) return 'THE EYE IS AT SHEAR';
  if (step === 3) return 'THE EYE IS AT LEEWARD';
  return 'THE EYE IS AT CALMHEART’S EDGE';
}

// The pilot window: HOLM's sky-city pilot joins only if you arrive at
// HOLM by DAY 1 — the win path arrives on DAY 1, exactly on time.
// Arrive on DAY 0 and the sky-city is dark.
export function pilotWindowOpen(st) {
  return st.days >= 1;
}

// The eye-dive ladder: one dive, at SHEAR on DAY 3 (WIND 3). Each TRIM
// is a pass through the eye wall: +2 CHARGE, −1 HULL. SHELTER braces
// for the next gust: the next TRIM yields +1 CHARGE and costs 0 HULL —
// charge for MISTRAL traded against hull. Three trims complete the
// dive: +6 CHARGE, −3 HULL on the plain win path.
export const DIVE_TRIMS = 3;
export function diveYield(st) {
  const w = windFor(st.days);
  return { charge: 2 * w, hull: w };
}

export function flyLeg(st, legId) {
  const leg = LEGS.find((l) => l.id === legId);
  if (!leg || st.mode === 'dive' || st.mode === 'arrival' || st.mode === 'lost' || st.won || st.lost) {
    return { st, log: [], refused: true };
  }
  if (leg.from !== st.at) {
    return { st, log: [`THAT LEG IS NOT FROM HERE — YOU ARE AT ${st.at}.`], refused: true };
  }
  if (leg.rideOnly && !st.rode) {
    return { st, log: ['NO WAY THROUGH — RIDE SIROCCO.'], refused: true };
  }
  const cost = legCost(leg, st);
  if (st.fuel < cost) {
    const log = [`NOT ENOUGH FUEL for ${leg.to} (${cost}). FUEL ${st.fuel}.`];
    if (leg.to === 'CALMHEART') {
      log.push('STRANDED AT LEEWARD — THE EYE TAKES CALMHEART AT DAY 0.');
      return { st: { ...st, mode: 'lost', lost: true, days: 0, wind: 4 }, log, refused: true };
    }
    return { st, log, refused: true };
  }
  const next = { ...st, fuel: st.fuel - cost, days: st.days - 1,
    sites: st.sites + 3, at: leg.to, leg: leg.n };
  next.wind = windFor(next.days);
  const log = [`LEG ${leg.from} -> ${leg.to} — FUEL -${cost}. DAY ${next.days}.`];
  if (leg.to === 'CALMHEART') {
    next.mode = 'arrival'; next.won = true;
    next.worlds = st.worlds + 1;
    if (st.dissipated) log.push('CALMHEART REACHED — BUT FARROW AND HOLM ARE STRANDED FOREVER.');
    else log.push('CALMHEART IS HOME — THE EYE PASSES OVER.');
    if (st.pilot) log.push('I RODE SIROCCO WHEN IT WAS YOUNG. TAKE ME HOME.');
    if (next.fuel <= 4) log.push('CALMHEART ON FUMES.');
  } else {
    next.worlds = st.worlds + 1;
    if (leg.to === 'HOLM') {
      if (pilotWindowOpen(next)) {
        next.crew = 5; next.pilot = true; next.sites += 1;
        log.push('THE SKY-CITY IS LIT — THE PILOT JOINS. CREW 4/6 -> 5/6.');
        log.push('I RODE SIROCCO WHEN IT WAS YOUNG. TAKE ME HOME.');
      } else {
        log.push('THE SKY-CITY IS DARK — TOO LATE. NO PILOT ABOARD.');
      }
    }
    if (leg.to === 'SHEAR') log.push('SHEAR AHEAD — DIVE THE EYE WALL (D), THEN RIDE SIROCCO (R) OR BURN IT (X).');
    if (leg.from === 'GALEWARD' && next.days === 3) log.push('GALEWARD GOES DARK BEHIND YOU — THE EYE TAKES IT THIS MORNING.');
  }
  return { st: next, log, refused: false };
}

// Scan: at GALEWARD it answers — a shear-line, and the next leg costs
// half, repriced 11 -> 6 on the map. Anywhere else it finds nothing
// worth the next leg (at HAVEN: still storm-belt, no answer).
export function scan(st) {
  if (st.mode === 'dive' || st.mode === 'arrival' || st.mode === 'lost' || st.won || st.lost) {
    return { st, log: [], found: false };
  }
  if (st.at === 'GALEWARD' && !st.scanned) {
    return { st: { ...st, scanned: true, sites: st.sites + 1 },
      log: ['A SHEAR-LINE — THE NEXT LEG COSTS HALF.', 'L2: 11 -> 6. THE BELT ANSWERS.'],
      found: true };
  }
  if (st.at === 'HAVEN') {
    return { st, log: ['SCAN — NOTHING BUT STORM AT HAVEN.'], found: false };
  }
  return { st, log: [`SCAN AT ${st.at} — NO SHEAR-LINE HERE.`], found: false };
}

// EYE-DIVE: enter the eye wall at SHEAR on DAY 3. One dive only — the
// wall is spent after it.
export function dive(st) {
  if (st.mode === 'dive' || st.mode === 'arrival' || st.mode === 'lost' || st.won || st.lost) {
    return { st, log: [], ok: false };
  }
  if (st.dove) return { st, log: ['THE EYE WALL IS SPENT — YOU ALREADY DOVE.'], ok: false };
  if (st.at !== 'SHEAR' || st.days !== 3) {
    return { st, log: ['NO EYE WALL HERE — ONLY AT SHEAR, DAY 3.'], ok: false };
  }
  const next = { ...st, mode: 'dive', sheltered: false };
  // diveStep is NOT reset on re-entry: exiting mid-dive and coming
  // back resumes the climb — otherwise charge could be farmed by
  // re-entering. The dive completes at 3 trims, once, ever.
  return { st: next, log: ['EYE-DIVE — INSIDE THE WALL. TRIM (T) TO HARVEST CHARGE.'], ok: true };
}

// TRIM: one pass through the eye wall. +2 CHARGE, −1 HULL — or +1
// CHARGE, 0 HULL if sheltered for the gust. Three trims complete the
// dive and return to the map.
export function trim(st) {
  if (st.mode !== 'dive' || st.won || st.lost) {
    return { st, log: [], ok: false };
  }
  const sheltered = !!st.sheltered;
  const gain = sheltered ? 1 : 2;
  const cost = sheltered ? 0 : 1;
  const next = { ...st, charge: st.charge + gain, hull: st.hull - cost,
    diveStep: st.diveStep + 1, sheltered: false };
  const log = [sheltered
    ? `SHELTERED TRIM — CHARGE +${gain} (${st.charge} -> ${next.charge}). NO HULL LOST.`
    : `TRIM — CHARGE +${gain} (${st.charge} -> ${next.charge}). LIGHTNING CLIP — HULL ${st.hull} -> ${next.hull}.`];
  if (next.diveStep >= DIVE_TRIMS) {
    next.mode = 'map'; next.dove = true; next.sites = st.sites + 1;
    log.push(`EYE-DIVE DONE — CHARGE ${next.charge}. THE WALL IS SPENT.`);
  }
  return { st: next, log, ok: true };
}

// SHELTER: brace for the next gust — the next TRIM is gentler.
export function shelter(st) {
  if (st.mode !== 'dive' || st.won || st.lost) {
    return { st, log: [], ok: false };
  }
  if (st.sheltered) return { st, log: ['ALREADY BRACED FOR THE NEXT GUST.'], ok: false };
  return { st: { ...st, sheltered: true }, log: ['SHELTER — BRACED. THE NEXT TRIM IS GENTLE.'], ok: true };
}

// RIDE: spend 4 CHARGE to ride cell SIROCCO — the cell is ridden and
// gone, and leg L5 SHEAR→FARROW OPENS: FARROW + HOLM join the road.
export function ride(st) {
  if (st.mode === 'dive' || st.mode === 'arrival' || st.mode === 'lost' || st.won || st.lost) {
    return { st, log: [], ok: false };
  }
  if (st.at !== 'SHEAR') return { st, log: ['NOTHING TO RIDE HERE — SIROCCO HANGS AT SHEAR.'], ok: false };
  if (st.rode) return { st, log: ['SIROCCO IS ALREADY RIDDEN — THE FAR SIDE IS OPEN.'], ok: false };
  if (st.dissipated) return { st, log: ['SIROCCO IS BURNED OUT — THE FAR SIDE IS STRANDED.'], ok: false };
  if (st.charge < 4) return { st, log: [`NOT ENOUGH CHARGE TO RIDE SIROCCO (4). CHARGE ${st.charge} — DIVE FIRST.`], ok: false };
  const next = { ...st, rode: true, charge: st.charge - 4, sites: st.sites + 1 };
  return { st: next,
    log: [`SIROCCO RIDDEN — CHARGE ${st.charge} -> ${next.charge} (-4). L5 OPENS.`,
      'THE FAR SIDE JOINS THE ROAD.'],
    ok: true };
}

// DISSIPATE: burn cell SIROCCO instead — +8 FUEL now, but the cell
// dies: L5 never opens, FARROW + HOLM are STRANDED forever, HULL −4,
// and the Eye stalls a day (it stands AT SHEAR on the final map).
export function dissipate(st) {
  if (st.mode === 'dive' || st.mode === 'arrival' || st.mode === 'lost' || st.won || st.lost) {
    return { st, log: [], ok: false };
  }
  if (st.at !== 'SHEAR') return { st, log: ['NOTHING TO BURN HERE — SIROCCO HANGS AT SHEAR.'], ok: false };
  if (st.dissipated) return { st, log: ['SIROCCO IS ALREADY BURNED OUT.'], ok: false };
  if (st.rode) return { st, log: ['SIROCCO IS ALREADY RIDDEN — THE FAR SIDE IS OPEN.'], ok: false };
  if (st.charge < 2) return { st, log: [`NOT ENOUGH CHARGE TO BURN SIROCCO (2). CHARGE ${st.charge}.`], ok: false };
  const next = { ...st, dissipated: true, charge: st.charge - 2, fuel: st.fuel + 8,
    hull: st.hull - 4, sites: st.sites + 1, eyeLag: 1, eyeStepAtDissipate: eyeStep(st) };
  return { st: next,
    log: [`SIROCCO BURNED — FUEL +8 (${st.fuel} -> ${next.fuel}). CHARGE ${st.charge} -> ${next.charge}.`,
      'FARROW AND HOLM ARE STRANDED FOREVER.',
      `DEATH-THROES — HULL ${st.hull} -> ${next.hull} (-4). THE EYE STALLS A DAY.`],
    ok: true };
}

// MISTRAL: ride the second cell on L4 — reprices L4 16 -> 12. A
// spend-or-save choice inside either win path only: it answers only
// once the dive is done and SIROCCO's fate is settled (ridden or
// burned). Without that gate a lone MISTRAL ride on starting charge
// wins with no scan, no dive and no fork — and falsifies the pinch.
export function mistral(st) {
  if (st.mode === 'dive' || st.mode === 'arrival' || st.mode === 'lost' || st.won || st.lost) {
    return { st, log: [], ok: false };
  }
  if (st.at !== 'LEEWARD') return { st, log: ['NOTHING TO RIDE HERE — MISTRAL HANGS ON L4.'], ok: false };
  if (st.mistral) return { st, log: ['MISTRAL IS ALREADY RIDDEN — L4 IS CALM.'], ok: false };
  if (!st.dove) return { st, log: ['MISTRAL ANSWERS ONLY TO A STORM-DIVER — DIVE THE EYE WALL FIRST.'], ok: false };
  if (!st.rode && !st.dissipated) return { st, log: ['MISTRAL WAITS FOR SIROCCO’S FATE — RIDE OR BURN IT FIRST.'], ok: false };
  if (st.charge < 2) return { st, log: [`NOT ENOUGH CHARGE TO RIDE MISTRAL (2). CHARGE ${st.charge}.`], ok: false };
  const next = { ...st, mistral: true, charge: st.charge - 2 };
  return { st: next,
    log: [`MISTRAL RIDDEN — CHARGE ${st.charge} -> ${next.charge} (-2). L4: 16 -> 12.`],
    ok: true };
}

// Shot states: each is START played forward by the moves its log
// describes. `ship` places SV GALEBREAKER; `eye` places the front.
export function stateFor(shot) {
  if (shot === 1) return { ...START, shot: 1, mode: 'map',
    ship: { x: 150, y: 395, angle: 0.4 },
    log: [
      'STRAND IS GONE. THE EYE TOOK IT BEFORE DAWN.',
      'THE EYE TAKES ONE WORLD A DAY. FLY FASTER THAN IT.',
    ]};
  if (shot === 2) return { // L1 flown (9): FUEL 48 -> 39, DAYS 5 -> 4, WIND 1 -> 2, SITES 0 -> 3
    // Scan at GALEWARD: L2 11 -> 6, SITES 3 -> 4.
    // The Eye closes on GALEWARD (logged).
    ...START, shot: 2, mode: 'map', at: 'GALEWARD', leg: 1, fuel: 39, days: 4,
    wind: 2, worlds: 1, sites: 4,
    scanned: true,
    ship: { x: 430, y: 520, angle: 0.2 },
    log: [
      'A SHEAR-LINE — THE NEXT LEG COSTS HALF. L2: 11 -> 6.',
      'SCAN RINGS ON GALEWARD — THE EYE CLOSES ON IT.',
    ]};
  if (shot === 3) return { // L2 scan-halved (6): FUEL 39 -> 33, DAYS 4 -> 3, WIND 2 -> 3, SITES 4 -> 7
    // EYE-DIVE (in motion): CHARGE 2 -> 8 (+6), HULL 96 -> 93 (-3), SITES 7 -> 8.
    // RIDE cell SIROCCO (4 CHARGE): CHARGE 8 -> 4, L5 OPENS, SITES 8 -> 9.
    // The Eye takes GALEWARD behind you (logged).
    ...START, shot: 3, mode: 'dive', at: 'SHEAR', leg: 2, fuel: 33, days: 3,
    wind: 3, worlds: 2, sites: 9, charge: 4, hull: 93,
    scanned: true, dove: true, diveStep: 3, rode: true,
    ship: { x: 640, y: 430, angle: 0.3 },
    log: [
      'EYE-DIVE — CHARGE +6 (2 -> 8). LIGHTNING CLIP — HULL 96 -> 93.',
      'SIROCCO RIDDEN — CHARGE 8 -> 4. L5 OPENS.',
    ]};
  // Arrival: L5 (9): FUEL 33 -> 24, DAYS 3 -> 2, SITES 9 -> 12.
  // L6 (7): FUEL 24 -> 17, DAYS 2 -> 1, SITES 12 -> 15.
  // At HOLM, inside the pilot window (DAY 1): CREW 4 -> 5, SITES 15 -> 16.
  // L7 (10): FUEL 17 -> 7, DAYS 1 -> 0, SITES 16 -> 19. WON.
  return { ...START, shot: 4, mode: 'arrival', at: 'CALMHEART', leg: 7, fuel: 7, days: 0,
    wind: 4, worlds: 5, sites: 19, charge: 4, hull: 93, crew: 5,
    scanned: true, dove: true, diveStep: 3, rode: true, pilot: true,
    won: true,
    ship: { x: 880, y: 540, angle: -0.4 },
    log: [
      'SIROCCO RIDDEN — THE FAR SIDE JOINS THE ROAD.',
      'CALMHEART IS HOME — THE EYE PASSES OVER.',
      'I RODE SIROCCO WHEN IT WAS YOUNG. TAKE ME HOME.',
    ]};
}
