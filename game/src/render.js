// THE STORM ROAD — canvas renderer. One 1280x720 frame per shot,
// drawn from the reconciled state in state.js, so the four screenshots
// agree. Bright cream banded giant + white storm-cells + lightning blue
// + rust eye on deep violet-black space — bright and legible, a place
// in one frame, not a chart. No panel, no table, no ledger anywhere:
// the 8 systems live in the thin top strip, the costs live ON the arcs,
// the ride/dissipate prices live at the cells, the log is bare lines on
// the map, and the pinch is printed on the hull.
import { WORLDS, CELLS, ARCS, STRUCK_ARC, arcMid, arcPrice, arcFlown, arcLocked, worldPos } from './belt.js';
import { TEMPEST, EYE, eyeFrontTarget } from './tempest.js';
import { DIVE, WIND_GAUGE, windLabel } from './dive.js';
import { LEGS, legCost, pinchLine, eyeLabel, windName } from './state.js';

export const W = 1280, H = 720;
const FONT = '"ui-monospace", Menlo, Consolas, monospace';
const SERIF = 'Georgia, "Times New Roman", serif';
const ICE = '#eef2ff', GOLD = '#ffcf7a', RUST = '#ff9d7a', BLUE = '#7fb8ff', PALE = '#a8d0ff';
const CREAM = '#f2e3c0';

// Deterministic stars: the same sky every run.
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const stars = (() => {
  const rnd = mulberry32(20261207);
  const out = [];
  for (let i = 0; i < 220; i++) out.push({ x: rnd() * W, y: 50 + rnd() * (H - 50), r: rnd() * 1.5 + 0.4, a: 0.25 + rnd() * 0.6 });
  return out;
})();

function text(ctx, s, x, y, size = 13, color = ICE, bold = false, align = 'left', font = FONT) {
  ctx.font = `${bold ? '700 ' : ''}${size}px ${font}`;
  ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'alphabetic';
  ctx.fillText(s, x, y);
}
function shadowText(ctx, s, x, y, size, color, bold, align, font) {
  ctx.save();
  ctx.shadowColor = 'rgba(4,4,16,0.9)'; ctx.shadowBlur = 5; ctx.shadowOffsetY = 1;
  text(ctx, s, x, y, size, color, bold, align, font);
  ctx.restore();
}
function wrapLines(ctx, s, maxW, size) {
  ctx.font = `${size}px ${FONT}`;
  const words = s.split(' '); const out = []; let line = '';
  for (const wd of words) {
    const t = line ? line + ' ' + wd : wd;
    if (ctx.measureText(t).width > maxW && line) { out.push(line); line = wd; }
    else line = t;
  }
  if (line) out.push(line);
  return out;
}
function pill(ctx, x, y, w, h, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 8);
  ctx.fill();
}

function bg(ctx, deep = false) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  if (deep) { g.addColorStop(0, '#160a2e'); g.addColorStop(0.6, '#0d0718'); g.addColorStop(1, '#05030d'); }
  else { g.addColorStop(0, '#1a0f33'); g.addColorStop(0.55, '#120a24'); g.addColorStop(1, '#070412'); }
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  if (!deep) {
    for (const [x, y, r, c] of [[1080, 620, 300, 'rgba(255,207,122,0.05)'], [620, 120, 260, 'rgba(238,242,255,0.05)'], [200, 560, 240, 'rgba(127,184,255,0.04)']]) {
      const rg = ctx.createRadialGradient(x, y, 0, x, y, r);
      rg.addColorStop(0, c); rg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = rg; ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
  }
  for (const s of stars) {
    ctx.globalAlpha = s.a; ctx.fillStyle = '#ffffff';
    ctx.fillRect(s.x, s.y, s.r, s.r);
  }
  ctx.globalAlpha = 1;
}

// The thin top strip: all 8 systems, values changing across shots.
function hudStrip(ctx, st) {
  ctx.fillStyle = 'rgba(12,7,26,0.94)'; ctx.fillRect(0, 0, W, 46);
  ctx.fillStyle = 'rgba(255,207,122,0.55)'; ctx.fillRect(0, 46, W, 1);
  text(ctx, 'CAPT. ASHA VANE · SV GALEBREAKER', 16, 29, 12, '#c9b8f0', true);
  const figs = `FUEL ${st.fuel}/${st.fuelMax} · CHARGE ${st.charge} · CREW ${st.crew}/${st.crewMax} · HULL ${st.hull}% · DAYS ${st.days} · WORLDS ${st.worlds}/${st.worldsMax} · WIND ${st.wind} ${windName(st.wind)} · SITES ${st.sites}/${st.sitesMax}`;
  text(ctx, figs, W - 16, 29, 11, GOLD, true, 'right');
}

function titleBlock(ctx) {
  const g = ctx.createLinearGradient(700, 60, 1264, 60);
  g.addColorStop(0, '#ffcf7a'); g.addColorStop(1, '#e8a54b');
  ctx.fillStyle = g;
  ctx.font = '700 46px ' + SERIF; ctx.textAlign = 'right'; ctx.textBaseline = 'alphabetic';
  ctx.fillText('THE STORM ROAD', 1264, 104);
  text(ctx, 'THE EYE OF TEMPEST', 1264, 130, 15, '#c9b8f0', true, 'right');
}

// The frame label sits top-center-left, clear of the giant (upper-left)
// and the title (upper-right).
function frameLabel(ctx, s) {
  ctx.font = `700 13px ${FONT}`;
  const w = ctx.measureText(s).width + 20;
  pill(ctx, 480, 68, w, 24, 'rgba(12,9,26,0.85)');
  ctx.strokeStyle = 'rgba(255,207,122,0.5)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.roundRect(480, 68, w, 24, 8); ctx.stroke();
  text(ctx, s, 490, 85, 13, ICE, true);
}

// TEMPEST: the cream banded giant, upper-left, dominating the frame,
// with THE EYE — a huge cream-and-rust hurricane eye — on its bands.
function drawTempest(ctx) {
  const { x, y, r } = TEMPEST;
  const glow = ctx.createRadialGradient(x, y, r * 0.4, x, y, r * 2.2);
  glow.addColorStop(0, 'rgba(242,227,192,0.4)');
  glow.addColorStop(0.5, 'rgba(232,213,168,0.12)');
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow; ctx.fillRect(x - r * 2.2, y - r * 2.2, r * 4.4, r * 4.4);
  // the banded body: clipped horizontal bands, cream / gold / rust
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.clip();
  const bands = [
    [0.00, 0.10, '#f7ecd2'], [0.10, 0.18, '#e8d5a8'], [0.18, 0.30, '#d8c090'],
    [0.30, 0.38, '#b4552d'], [0.38, 0.50, '#e8d5a8'], [0.50, 0.62, '#f2e3c0'],
    [0.62, 0.72, '#c9a86a'], [0.72, 0.84, '#e8d5a8'], [0.84, 1.00, '#d8c090'],
  ];
  for (const [a, b, c] of bands) {
    ctx.fillStyle = c;
    ctx.fillRect(x - r, y - r + a * 2 * r, r * 2, (b - a) * 2 * r + 1);
  }
  // band turbulence: wavy seams
  ctx.strokeStyle = 'rgba(120,90,50,0.35)'; ctx.lineWidth = 1.5;
  for (const fy of [0.18, 0.38, 0.62, 0.84]) {
    ctx.beginPath();
    for (let px = -r; px <= r; px += 12) {
      const py = y - r + fy * 2 * r + Math.sin(px * 0.05 + fy * 20) * 4;
      if (px === -r) ctx.moveTo(x + px, py); else ctx.lineTo(x + px, py);
    }
    ctx.stroke();
  }
  // shading: lit upper-left, dark lower-right limb
  const shade = ctx.createRadialGradient(x - r * 0.4, y - r * 0.45, r * 0.1, x, y, r);
  shade.addColorStop(0, 'rgba(255,255,255,0.28)');
  shade.addColorStop(0.6, 'rgba(255,255,255,0.02)');
  shade.addColorStop(1, 'rgba(10,6,20,0.42)');
  ctx.fillStyle = shade;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
  ctx.restore();
  ctx.strokeStyle = 'rgba(242,227,192,0.85)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
  // THE EYE: a huge cream-and-rust hurricane eye — a literal eye,
  // 160 px wide at 1280, impossible to miss at thumbnail.
  const e = EYE;
  const eg = ctx.createRadialGradient(e.x, e.y, 4, e.x, e.y, e.rx * 1.5);
  eg.addColorStop(0, 'rgba(180,85,45,0.5)'); eg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = eg; ctx.fillRect(e.x - e.rx * 1.5, e.y - e.ry * 1.8, e.rx * 3, e.ry * 3.6);
  ctx.fillStyle = '#b4552d';
  ctx.beginPath(); ctx.ellipse(e.x, e.y, e.rx, e.ry, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#d86a3c';
  ctx.beginPath(); ctx.ellipse(e.x, e.y, e.rx * 0.72, e.ry * 0.68, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f7ecd2';
  ctx.beginPath(); ctx.ellipse(e.x, e.y, e.rx * 0.42, e.ry * 0.4, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#8a3a1e';
  ctx.beginPath(); ctx.ellipse(e.x, e.y, e.rx * 0.16, e.ry * 0.18, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(127,184,255,0.8)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(e.x, e.y, e.rx, e.ry, 0, 0, Math.PI * 2); ctx.stroke();
  shadowText(ctx, 'TEMPEST', x, y + r + 26, 13, ICE, true, 'center');
  text(ctx, 'THE BANDED GIANT', x, y + r + 41, 9, '#c9b8f0', false, 'center');
  shadowText(ctx, 'THE EYE OF TEMPEST', e.x, e.y + e.ry + 22, 11, RUST, true, 'center');
}

// One world: a BIG bright disc with a bold fill, never a dark dot.
// Unreachable cluster worlds are dimmed and dashed; stranded ones are
// greyed and struck; a lit cluster glows gold.
function drawWorld(ctx, name, st, big = false) {
  const pos = worldPos(name, st);
  const w = WORLDS[name];
  const x = pos.x, y = pos.y, r = big ? w.r + 32 : w.r;
  const stranded = !!pos.stranded, unreachable = !!pos.unreachable, lit = !!pos.lit;
  ctx.save();
  if (unreachable) ctx.globalAlpha = 0.5;
  if (stranded) ctx.globalAlpha = 0.55;
  const hg = ctx.createRadialGradient(x, y, r * 0.4, x, y, r * 2.2);
  hg.addColorStop(0, lit ? 'rgba(255,207,122,0.35)' : name === 'HOLM' ? 'rgba(255,207,122,0.3)' : 'rgba(238,242,255,0.14)');
  hg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = hg; ctx.fillRect(x - r * 2.2, y - r * 2.2, r * 4.4, r * 4.4);
  const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.35, r * 0.1, x, y, r);
  if (stranded) { g.addColorStop(0, '#6d7b8d'); g.addColorStop(1, '#3a4552'); }
  else {
    g.addColorStop(0, '#ffffff'); g.addColorStop(0.25, w.fill); g.addColorStop(1, w.ring);
  }
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = stranded ? 'rgba(139,152,168,0.7)' : lit ? GOLD : w.ring;
  ctx.lineWidth = lit ? 3 : 2;
  if (unreachable) ctx.setLineDash([6, 5]);
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
  ctx.setLineDash([]);
  // HOLM's sky-city: gold firefly-light spilling from a ringed harbor
  if (name === 'HOLM' && !stranded) {
    ctx.fillStyle = lit || st.pilot ? '#fff3d0' : 'rgba(255,243,208,0.7)';
    for (const [fx, fy, fr] of [[-0.4, -0.3, 2.5], [0.2, -0.45, 2], [0.45, 0.1, 2.5], [-0.1, 0.35, 2], [0.3, 0.4, 1.8]]) {
      ctx.beginPath(); ctx.arc(x + fx * r, y + fy * r, fr, 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = GOLD; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(x, y, r * 1.25, r * 0.35, -0.15, 0, Math.PI * 2); ctx.stroke();
  }
  if (stranded) {
    ctx.strokeStyle = 'rgba(238,242,255,0.85)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x - r - 8, y + r + 6); ctx.lineTo(x + r + 8, y - r - 6); ctx.stroke();
  }
  ctx.restore();
  const labelColor = stranded ? '#8b98a8' : unreachable ? '#8a7a8a' : lit ? GOLD : ICE;
  const ly = y + r + 18;
  shadowText(ctx, w.label, x, ly, 13, labelColor, true, 'center');
  const sub = stranded ? 'STRANDED FOREVER' : unreachable ? (name === 'FARROW' ? 'NO WAY THROUGH — RIDE SIROCCO' : w.sub) : pos.pilot ? 'THE PILOT CAME ABOARD' : w.sub;
  text(ctx, sub, x, ly + 13, 9, stranded ? RUST : unreachable ? '#8a7a8a' : '#c9a86a', false, 'center');
}

// The storm-cells: white rings with lightning-blue cores, on the map
// field, never overlapping TEMPEST's disk. SIROCCO carries BOTH fork
// prices; MISTRAL carries its shortcut price. A ridden cell is gone
// (its open leg stands in its place); a burned cell is a dead ember.
function drawCells(ctx, st) {
  // SIROCCO — the fork
  const s = CELLS.SIROCCO;
  if (!st.rode && !st.dissipated) {
    ctx.save();
    const sg = ctx.createRadialGradient(s.x, s.y, 4, s.x, s.y, s.r * 2.4);
    sg.addColorStop(0, 'rgba(238,242,255,0.5)'); sg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = sg; ctx.fillRect(s.x - s.r * 2.4, s.y - s.r * 2.4, s.r * 4.8, s.r * 4.8);
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = BLUE; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(s.x, s.y, s.r * 0.7, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(s.x, s.y, 5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    shadowText(ctx, 'SIROCCO', s.x, s.y - s.r - 10, 12, ICE, true, 'center');
    // BOTH prices, printed at the cell — the fork, priced on the map.
    // Right-aligned left of the cell, below the giant's labels, above
    // GALEWARD's disc, and clear of the L5 arc sweeping up-right.
    shadowText(ctx, 'RIDE 4 CHARGE — OPENS THE FAR SIDE', s.x - s.r - 12, s.y + 19, 11, GOLD, true, 'right');
    shadowText(ctx, 'DISSIPATE 2 CHARGE — +8 FUEL, STRANDS THE FAR SIDE', s.x - s.r - 12, s.y + 37, 11, RUST, true, 'right');
  } else if (st.rode) {
    // ridden and gone: the open leg stands in its place
    ctx.save();
    ctx.strokeStyle = 'rgba(127,224,138,0.8)'; ctx.lineWidth = 2; ctx.setLineDash([6, 5]);
    ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
    shadowText(ctx, 'SIROCCO RIDDEN — L5 OPEN', s.x, s.y - s.r - 10, 11, '#7fe08a', true, 'center');
  } else {
    // burned out: a dead ember where the cell died
    ctx.save();
    ctx.strokeStyle = 'rgba(139,152,168,0.7)'; ctx.lineWidth = 2; ctx.setLineDash([6, 5]);
    ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
    ctx.fillStyle = '#5d5348';
    ctx.beginPath(); ctx.arc(s.x, s.y, 5, 0, Math.PI * 2); ctx.fill();
    shadowText(ctx, 'SIROCCO BURNED OUT', s.x, s.y - s.r - 10, 11, RUST, true, 'center');
  }
  // MISTRAL — the rider's shortcut on L4
  const m = CELLS.MISTRAL;
  if (!st.mistral) {
    ctx.save();
    const mg = ctx.createRadialGradient(m.x, m.y, 4, m.x, m.y, m.r * 2.2);
    mg.addColorStop(0, 'rgba(168,208,255,0.45)'); mg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = mg; ctx.fillRect(m.x - m.r * 2.2, m.y - m.r * 2.2, m.r * 4.4, m.r * 4.4);
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = BLUE; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(m.x, m.y, m.r * 0.65, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
    shadowText(ctx, 'MISTRAL', m.x, m.y - m.r - 10, 11, ICE, true, 'center');
    // price left of the cell, clear of the L4 arc, the L4 price pill,
    // and CALMHEART's label
    shadowText(ctx, 'RIDE 2 CHARGE — L4 16→12', m.x - m.r - 12, m.y - 4, 11, PALE, true, 'right');
  } else {
    ctx.save();
    ctx.strokeStyle = 'rgba(127,224,138,0.8)'; ctx.lineWidth = 2; ctx.setLineDash([6, 5]);
    ctx.beginPath(); ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
    shadowText(ctx, 'MISTRAL RIDDEN — L4 16→12', m.x, m.y - m.r - 10, 11, '#7fe08a', true, 'center');
  }
}

// The priced arcs: costs live ON the arcs, never in a table. Flown legs
// burn bright; repriced legs show the old price struck through; L5 is
// dashed until the RIDE opens it; L6/L7 hang greyed while the cluster
// is unreachable.
function drawArcs(ctx, st) {
  for (const arc of ARCS) {
    const a = WORLDS[arc.from], b = WORLDS[arc.to];
    const { cost, base, repriced } = arcPrice(arc, st);
    const flown = arcFlown(arc, st);
    const locked = arcLocked(arc, st);
    ctx.save();
    ctx.lineCap = 'round';
    if (locked) ctx.setLineDash([7, 7]);
    ctx.strokeStyle = locked ? 'rgba(139,152,168,0.55)' : flown ? 'rgba(238,242,255,0.95)' : 'rgba(255,207,122,0.75)';
    ctx.lineWidth = flown ? 3.5 : 2.5;
    if (flown) { ctx.shadowColor = 'rgba(255,207,122,0.7)'; ctx.shadowBlur = 8; }
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.quadraticCurveTo(arc.c[0], arc.c[1], b.x, b.y);
    ctx.stroke();
    ctx.restore();
    if (locked) {
      const mid = arcMid(arc);
      if (arc.id === 'L5') shadowText(ctx, 'RIDE SIROCCO TO OPEN', mid.x, mid.y + 32, 10, '#8b98a8', true, 'center');
      continue;
    }
    // price pill on the arc — L4's pill sits off MISTRAL's cell
    let mid = arcMid(arc);
    if (arc.id === 'L4') {
      const t = 0.25;
      mid = {
        x: (1 - t) * (1 - t) * a.x + 2 * (1 - t) * t * arc.c[0] + t * t * b.x,
        y: (1 - t) * (1 - t) * a.y + 2 * (1 - t) * t * arc.c[1] + t * t * b.y,
      };
    }
    const label = repriced ? `${base} → ${cost}` : `${cost}`;
    ctx.font = `700 13px ${FONT}`;
    const w = ctx.measureText(label).width + 16;
    pill(ctx, mid.x - w / 2, mid.y - 12, w, 22, 'rgba(12,9,26,0.88)');
    ctx.strokeStyle = repriced ? '#7fe08a' : 'rgba(255,207,122,0.5)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.roundRect(mid.x - w / 2, mid.y - 12, w, 22, 8); ctx.stroke();
    text(ctx, label, mid.x, mid.y + 4, 13, repriced ? '#7fe08a' : ICE, true, 'center');
  }
  // STRAND's dead leg, struck through from shot 1
  const fa = WORLDS[STRUCK_ARC.from], fb = WORLDS[STRUCK_ARC.to];
  ctx.save();
  ctx.setLineDash([7, 7]);
  ctx.strokeStyle = 'rgba(139,152,168,0.45)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(fa.x, fa.y);
  ctx.quadraticCurveTo(STRUCK_ARC.c[0], STRUCK_ARC.c[1], fb.x, fb.y);
  ctx.stroke();
  ctx.restore();
  const fm = { x: 0.25 * fa.x + 0.5 * STRUCK_ARC.c[0] + 0.25 * fb.x, y: 0.25 * fa.y + 0.5 * STRUCK_ARC.c[1] + 0.25 * fb.y };
  ctx.strokeStyle = 'rgba(255,157,122,0.9)'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(fm.x - 18, fm.y + 10); ctx.lineTo(fm.x + 18, fm.y - 10); ctx.stroke();
}

// The Eye's front: a rust wash over the world it is eating, plus its
// label and the clock line. On the arrival the wash rings CALMHEART's
// edge — the Eye passes over, stopped.
function drawEyeFront(ctx, st) {
  const t = eyeFrontTarget(st);
  const fg = ctx.createRadialGradient(t.x, t.y, t.r * 0.4, t.x, t.y, t.r * 3.2);
  fg.addColorStop(0, 'rgba(180,85,45,0.4)');
  fg.addColorStop(0.6, 'rgba(255,120,60,0.14)');
  fg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = fg; ctx.fillRect(t.x - t.r * 3.2, t.y - t.r * 3.2, t.r * 6.4, t.r * 6.4);
  ctx.save();
  ctx.strokeStyle = 'rgba(255,120,60,0.85)'; ctx.lineWidth = 2; ctx.setLineDash([8, 6]);
  ctx.beginPath(); ctx.arc(t.x, t.y, t.r * 2.1, Math.PI * 0.9, Math.PI * 2.1); ctx.stroke();
  ctx.restore();
  shadowText(ctx, eyeLabel(st), 640, 652, 12, '#ffb08a', true, 'center');
  text(ctx, `EYE IN: DAY ${st.days}`, 640, 668, 10, '#c9a86a', true, 'center');
}

// SV GALEBREAKER: a storm-runner — swept wings, thrust plume, lightning
// rod at the bow. The rod is what dives the eye wall.
export function drawShip(ctx, x, y, angle, scale = 1) {
  ctx.save();
  ctx.translate(x, y); ctx.rotate(angle); ctx.scale(scale, scale);
  // thrust plume: lightning-blue-white
  const pg = ctx.createLinearGradient(-34, 0, -64, 0);
  pg.addColorStop(0, 'rgba(168,208,255,0.95)'); pg.addColorStop(0.5, 'rgba(127,184,255,0.6)'); pg.addColorStop(1, 'rgba(127,184,255,0)');
  ctx.fillStyle = pg;
  ctx.beginPath(); ctx.moveTo(-32, -5); ctx.lineTo(-66, 0); ctx.lineTo(-32, 5); ctx.closePath(); ctx.fill();
  // swept wings
  ctx.fillStyle = '#cfe4ff';
  ctx.beginPath();
  ctx.moveTo(-6, -4); ctx.lineTo(-30, -26); ctx.lineTo(-34, -20); ctx.lineTo(-14, 0);
  ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-6, 4); ctx.lineTo(-30, 26); ctx.lineTo(-34, 20); ctx.lineTo(-14, 0);
  ctx.closePath(); ctx.fill();
  // hull
  ctx.fillStyle = '#eef2ff';
  ctx.beginPath();
  ctx.moveTo(34, 0); ctx.lineTo(18, -9); ctx.lineTo(-22, -9); ctx.lineTo(-32, -4); ctx.lineTo(-32, 4); ctx.lineTo(-22, 9); ctx.lineTo(18, 9);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = GOLD;
  ctx.fillRect(-14, -9, 26, 4);
  // lightning rod at the bow
  ctx.strokeStyle = PALE; ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(34, 0); ctx.lineTo(50, 0); ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(52, 0, 3, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(168,208,255,0.8)';
  ctx.beginPath(); ctx.arc(52, 0, 6, 0, Math.PI * 2); ctx.fill();
  // windows
  ctx.fillStyle = '#120a24';
  ctx.beginPath(); ctx.arc(8, -3, 2.2, 0, Math.PI * 2); ctx.arc(-2, -3, 2.2, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function logLines(ctx, st, x = 16, y = 588, maxLines = 4) {
  st.log.slice(0, maxLines).forEach((line, i) => {
    shadowText(ctx, line, x, y + i * 19, 12, i === 0 ? ICE : '#c9d8f0', i === 0, 'left');
  });
}

function pinch(ctx, st) {
  const lines = wrapLines(ctx, pinchLine(st), 1060, 13);
  lines.forEach((line, i) => {
    shadowText(ctx, line, W / 2, 690 + i * 17, 13, GOLD, true, 'center');
  });
}

function mapView(ctx, st, bigCalm = false) {
  drawTempest(ctx);
  drawEyeFront(ctx, st);
  drawArcs(ctx, st);
  drawCells(ctx, st);
  for (const name of ['HAVEN', 'GALEWARD', 'SHEAR', 'LEEWARD', 'CALMHEART', 'FARROW', 'HOLM', 'STRAND']) {
    drawWorld(ctx, name, st, bigCalm && name === 'CALMHEART');
  }
}

// ---- SHOT 1: the cover — the TEMPEST belt as a place, WITH THE FORK PRICED ON THE MAP ----
function shotCover(ctx, st) {
  bg(ctx);
  mapView(ctx, st);
  if (st.ship) drawShip(ctx, st.ship.x, st.ship.y, st.ship.angle, 1.15);
  hudStrip(ctx, st);
  titleBlock(ctx);
  frameLabel(ctx, 'TEMPEST BELT — SEVEN WORLDS');
  logLines(ctx, st, 16, 596, 3);
  pinch(ctx, st);
}

// ---- SHOT 2: the scan at GALEWARD ----
function shotScan(ctx, st) {
  bg(ctx);
  mapView(ctx, st);
  // scan rings on GALEWARD
  const b = WORLDS.GALEWARD;
  for (let i = 1; i <= 3; i++) {
    ctx.save();
    ctx.strokeStyle = `rgba(255,207,122,${0.85 - i * 0.2})`; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(b.x, b.y, b.r + i * 22, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }
  // the answer plate, top-center — clear of the giant, the title, and the rings
  const plate = 'A SHEAR-LINE — THE NEXT LEG COSTS HALF';
  ctx.font = `700 15px ${FONT}`;
  const pw = ctx.measureText(plate).width + 28;
  pill(ctx, 640 - pw / 2, 60, pw, 30, 'rgba(12,9,26,0.92)');
  ctx.strokeStyle = '#7fe08a'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.roundRect(640 - pw / 2, 60, pw, 30, 8); ctx.stroke();
  shadowText(ctx, plate, 640, 80, 15, '#7fe08a', true, 'center');
  if (st.ship) drawShip(ctx, st.ship.x, st.ship.y, st.ship.angle, 1.15);
  hudStrip(ctx, st);
  titleBlock(ctx);
  logLines(ctx, st, 16, 596, 3);
  pinch(ctx, st);
}

// ---- SHOT 3: the EYE-DIVE — the second mode IN MOTION at SHEAR ----
function shotDive(ctx, st) {
  bg(ctx, true);
  const d = DIVE;
  // the eye wall: cream-and-rust bands sweeping the frame, in motion
  ctx.save();
  ctx.beginPath(); ctx.rect(0, 150, W, 450); ctx.clip();
  const wallBands = [
    [150, 210, 'rgba(242,227,192,0.16)'], [210, 250, 'rgba(180,85,45,0.22)'],
    [250, 310, 'rgba(232,213,168,0.14)'], [310, 350, 'rgba(180,85,45,0.18)'],
    [350, 420, 'rgba(242,227,192,0.12)'], [420, 470, 'rgba(216,106,60,0.2)'],
    [470, 540, 'rgba(232,213,168,0.14)'], [540, 600, 'rgba(180,85,45,0.16)'],
  ];
  for (const [y0, y1, c] of wallBands) {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.moveTo(0, y0);
    for (let px = 0; px <= W; px += 32) ctx.lineTo(px, y0 + Math.sin(px * 0.012 + y0) * 14);
    for (let px = W; px >= 0; px -= 32) ctx.lineTo(px, y1 + Math.sin(px * 0.012 + y1) * 14);
    ctx.closePath(); ctx.fill();
  }
  // wind streaks: diagonal, in motion
  ctx.strokeStyle = 'rgba(238,242,255,0.75)'; ctx.lineWidth = 2; ctx.lineCap = 'round';
  for (const s of d.streaks) {
    ctx.beginPath();
    ctx.moveTo(s.x, s.y);
    ctx.lineTo(s.x + Math.cos(s.a) * s.len, s.y + Math.sin(s.a) * s.len);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(127,184,255,0.5)'; ctx.lineWidth = 1.5;
  for (const s of d.streaks) {
    ctx.beginPath();
    ctx.moveTo(s.x - 14, s.y + 10);
    ctx.lineTo(s.x - 14 + Math.cos(s.a) * s.len * 0.7, s.y + 10 + Math.sin(s.a) * s.len * 0.7);
    ctx.stroke();
  }
  // lightning strikes
  ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  ctx.shadowColor = PALE; ctx.shadowBlur = 18;
  for (const bolt of d.bolts) {
    ctx.beginPath();
    bolt.forEach(([bx, by], i) => { if (i === 0) ctx.moveTo(bx, by); else ctx.lineTo(bx, by); });
    ctx.stroke();
  }
  ctx.shadowBlur = 0;
  ctx.restore();
  // the ship inside the wall, rod lit
  drawShip(ctx, d.ship.x, d.ship.y, 0.3, 1.3);
  // the trim ladder: three passes through the wall, down the right side
  for (const ring of d.ladder) {
    const done = st.diveStep >= ring.n;
    const current = st.diveStep + 1 === ring.n && !st.dove;
    ctx.save();
    ctx.strokeStyle = done ? '#7fe08a' : 'rgba(255,207,122,0.55)';
    ctx.lineWidth = current ? 4 : 2.5;
    if (current) { ctx.shadowColor = GOLD; ctx.shadowBlur = 14; }
    ctx.beginPath(); ctx.arc(ring.x, ring.y, ring.r, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
    text(ctx, `TRIM ${ring.n}`, ring.x, ring.y - 4, 13, done ? '#7fe08a' : ICE, true, 'center');
    text(ctx, '+2 CHARGE · −1 HULL', ring.x, ring.y + ring.r + 14, 9, '#c9a86a', false, 'center');
    if (current) text(ctx, '◀ YOU ARE HERE', ring.x - ring.r - 8, ring.y + 4, 11, GOLD, true, 'right');
  }
  text(ctx, 'SHELTER (H): NEXT TRIM +1 CHARGE · 0 HULL', 1120, 540, 10, PALE, true, 'center');
  // big WIND gauge
  const pg = WIND_GAUGE;
  ctx.save();
  ctx.strokeStyle = 'rgba(238,242,255,0.25)'; ctx.lineWidth = 10;
  ctx.beginPath(); ctx.arc(pg.x, pg.y, pg.r, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = BLUE; ctx.lineWidth = 10; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(pg.x, pg.y, pg.r, -Math.PI / 2, -Math.PI / 2 + (st.wind / 4) * Math.PI * 2); ctx.stroke();
  ctx.restore();
  text(ctx, `${st.wind}`, pg.x, pg.y + 8, 30, BLUE, true, 'center');
  text(ctx, windLabel(st.wind), pg.x, pg.y + pg.r + 22, 12, ICE, true, 'center');
  text(ctx, `CHARGE ${st.charge} — ${st.rode ? 'DIVE +6 · RIDE −4' : `DIVE +${2 * st.diveStep} SO FAR`}`, pg.x, pg.y + pg.r + 44, 11, GOLD, true, 'center');
  // the verbs, on frame
  const verbs = 'T  TRIM · H  SHELTER · R  RIDE';
  ctx.font = `700 13px ${FONT}`;
  const vw = ctx.measureText(verbs).width + 24;
  pill(ctx, 640 - vw / 2, 556, vw, 28, 'rgba(12,9,26,0.92)');
  ctx.strokeStyle = BLUE; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.roundRect(640 - vw / 2, 556, vw, 28, 8); ctx.stroke();
  text(ctx, verbs, 640, 575, 13, PALE, true, 'center');
  // inset map: the RIDE happening — SIROCCO ridden and gone, L5
  // opening, FARROW + HOLM lighting up, the Eye AT GALEWARD
  const ix = 880, iy = 58, iw = 384, ih = 150;
  pill(ctx, ix, iy, iw, ih, 'rgba(8,7,22,0.88)');
  ctx.strokeStyle = 'rgba(255,207,122,0.4)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.roundRect(ix, iy, iw, ih, 10); ctx.stroke();
  text(ctx, 'TEMPEST — THE EYE IS AT GALEWARD', ix + 14, iy + 20, 11, '#ffb08a', true);
  text(ctx, st.rode ? 'SIROCCO RIDDEN — L5 OPENS' : 'RIDE SIROCCO (R) — L5 OPENS', ix + 14, iy + 44, 12, '#7fe08a', true);
  text(ctx, st.rode ? 'FARROW + HOLM LIGHT UP — THE FAR SIDE JOINS' : 'FARROW + HOLM WAIT BEYOND THE CELL', ix + 14, iy + 66, 11, GOLD, true);
  text(ctx, st.rode ? 'CHARGE 2 -> 8 -> 4 · HULL 96 -> 93' : `CHARGE ${st.charge} · HULL ${st.hull} — TRIM TO HARVEST`, ix + 14, iy + 88, 11, '#c9b8f0', true);
  // mini worlds — below the inset's text lines (text ends y 146)
  const mini = [['HAVEN', 930, 192], ['GALEWARD', 985, 184], ['SHEAR', 1040, 188], ['LEEWARD', 1100, 192], ['FARROW', 1085, 168], ['HOLM', 1140, 158], ['CALMHEART', 1205, 172]];
  for (const [name, mx, my] of mini) {
    const dim = name === 'GALEWARD';
    const gold = name === 'HOLM' || name === 'FARROW';
    ctx.fillStyle = dim ? '#5d6b7d' : gold ? GOLD : '#eef2ff';
    ctx.beginPath(); ctx.arc(mx, my, name === 'CALMHEART' ? 8 : 5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(255,207,122,0.5)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(930, 192); ctx.lineTo(985, 184); ctx.lineTo(1040, 188); ctx.lineTo(1100, 192); ctx.stroke();
  ctx.setLineDash([4, 4]); ctx.strokeStyle = 'rgba(127,224,138,0.9)';
  ctx.beginPath(); ctx.moveTo(1040, 188); ctx.lineTo(1085, 168); ctx.lineTo(1140, 158); ctx.lineTo(1205, 172); ctx.stroke();
  ctx.setLineDash([]);
  text(ctx, 'EYE-DIVE — INSIDE THE WALL', 16, 130, 13, ICE, true);
  hudStrip(ctx, st);
  logLines(ctx, st, 16, 600);
  pinch(ctx, st);
}

// ---- SHOT 4: the arrival — CALMHEART huge in the eye's lee, the rewritten map ----
function shotArrival(ctx, st) {
  bg(ctx);
  mapView(ctx, st, st.won);
  if (st.ship) drawShip(ctx, st.ship.x, st.ship.y, st.ship.angle, 1.3);
  hudStrip(ctx, st);
  titleBlock(ctx);
  // the headline
  ctx.font = '700 30px ' + SERIF; ctx.textAlign = 'center';
  ctx.fillStyle = '#fff3d0';
  ctx.shadowColor = 'rgba(255,207,122,0.8)'; ctx.shadowBlur = 16;
  ctx.fillText(st.lost ? 'THE EYE TOOK CALMHEART' : 'CALMHEART IS HOME', 640, 118);
  ctx.shadowBlur = 0;
  text(ctx, st.lost ? 'STRANDED AT LEEWARD' : 'THE EYE PASSES OVER', 640, 150, 16, GOLD, true, 'center');
  logLines(ctx, st, 16, 596, 3);
  pinch(ctx, st);
}

export function drawShot(ctx, shot, st) {
  if (shot === 1) shotCover(ctx, st);
  else if (shot === 2) shotScan(ctx, st);
  else if (shot === 3) shotDive(ctx, st);
  else shotArrival(ctx, st);
}
