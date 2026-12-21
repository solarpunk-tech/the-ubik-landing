import { fitProjection, iso, lineOnTop, lineSvg, pathOf, planOutline, insetPlan, sideSeam, slabOf, solidSvg, type Plan, type Point3, type SolidStyle } from "@/lib/iso/iso-kit";
import { painted, type Box, type Drawn } from "@/lib/iso/order";

/*
 * Customer planning. Pallets leave a short line and slide into slots on a
 * board with three customer lanes. One slot is never filled: past its time it
 * gets a small red flag. At the end a single order-book brief rises.
 * World units: x across the board, y along the lanes, z up.
 */

export const WIDTH = 360;
export const HEIGHT = 240;
export const LOOP = 14;
export const STILL = 12.4;

const TOP = 3;
const BOARD: Plan = { x: 0, y: 0, w: 86, d: 54, r: 1 };
const BELT: Plan = { x: -22, y: -14, w: 13, d: 64, r: 0 };
const BRIEF: Plan = { x: 96, y: 12, w: 24, d: 30, r: 0.6 };
const PALLET = { w: 13, d: 10, h: 5 };
const LANE_Y = [3, 21, 39];
const SLOT_X = [4, 31, 58];
const SLOT: Plan = { x: 0, y: 0, w: 24, d: 14, r: 0.6 };
const GAP = { lane: 1, slot: 1 };
// Pallet j: lane, slot, start time. Far slots first so a pallet never crosses a filled one.
const JOBS = [
  [0, 2], [0, 1], [0, 0],
  [1, 2], [1, 0],
  [2, 2], [2, 1], [2, 0]
].map(([lane, slot], j) => ({ lane, slot, start: 0.6 + j * 0.8 }));

const P = fitProjection(
  [
    [-26, -18, -3],
    [124, -18, -3],
    [-26, 58, -3],
    [124, 58, -3],
    [108, 26, 26]
  ],
  WIDTH,
  HEIGHT,
  { pad: 8, azimuth: 52, elevation: 32 }
);

const at = (p: Point3) => iso(p, P);
const box = ({ x, y, w, d }: Plan, z0: number, z1: number): Box => [x, y, z0, x + w, y + d, z1];
const slab = (plan: Plan, z: number, h: number, style: SolidStyle = {}, bevel = 0.3) => solidSvg(slabOf(plan, z, h, P, 2, bevel), { tone: "mid", ...style });
const clamp = (v: number) => Math.min(1, Math.max(0, v));
const ease = (v: number) => {
  const t = clamp(v);
  return t * t * (3 - 2 * t);
};
const fade = (svg: string, a: number) => (a >= 0.98 ? svg : a <= 0.02 ? "" : `<g opacity="${a.toFixed(2)}">${svg}</g>`);
/** Whole scene breathes in and out so the loop never pops. */
const master = (t: number) => Math.min(clamp(t / 0.6), 1 - clamp((t - (LOOP - 0.9)) / 0.8));

/* ---------- static parts ---------- */

const PLINTH: Plan = { x: -26, y: -18, w: 150, d: 76, r: 1.5 };
const plinth = slab(PLINTH, -3, 3, { tone: "lo" }, 0.6) + lineSvg(planOutline(insetPlan(PLINTH, 3), 0, P, 2), { tone: "faint" });

const rollers: string[] = [];
for (let ry = BELT.y + 3; ry < BELT.y + BELT.d; ry += 5) rollers.push(lineOnTop([BELT.x + 0.6, ry], [BELT.x + BELT.w - 0.6, ry], TOP, P));
const belt: Drawn = {
  box: box(BELT, 0, TOP),
  svg: solidSvg(slabOf(BELT, 0, TOP, P, 2, 0.4), { tone: "hi", inner: lineSvg(sideSeam(BELT, 1.5, P, 2), { tone: "lo" }) }) + lineSvg(rollers.join(""), { tone: "faint" })
};

let boardDetail = "";
for (const [lane, ly] of LANE_Y.entries()) {
  for (const [slot, sx] of SLOT_X.entries()) {
    const plan = { ...SLOT, x: sx, y: ly };
    const flagged = lane === GAP.lane && slot === GAP.slot;
    boardDetail += lineSvg(planOutline(plan, TOP, P, 2), { tone: flagged ? "mid" : "faint", dashed: flagged });
  }
}
const board: Drawn = { box: box(BOARD, 0, TOP), svg: slab(BOARD, 0, TOP, { tone: "hi" }, 0.5) + boardDetail };

/* ---------- moving parts ---------- */

function pallet(x: number, y: number, a: number): Drawn {
  const plan: Plan = { x, y, w: PALLET.w, d: PALLET.d, r: 0.4 };
  const top = TOP + PALLET.h;
  const svg =
    solidSvg(slabOf(plan, TOP, PALLET.h, P, 2, 0.4), { tone: "hi", inner: lineSvg(sideSeam(plan, top - 1.6, P, 2), { tone: "faint" }) }) +
    lineSvg(planOutline(insetPlan(plan, 1.6), top, P, 2), { tone: "lo" });
  return { box: [x, y, TOP, x + PALLET.w, y + PALLET.d, top], svg: fade(svg, a) };
}

function brief(rise: number, a: number): Drawn {
  const z = TOP + rise * 13;
  const lines: string[] = [];
  for (let i = 0; i < 6; i++) lines.push(lineOnTop([BRIEF.x + 3, BRIEF.y + 4 + i * 3.8], [BRIEF.x + BRIEF.w - (i % 3 === 2 ? 8 : 3), BRIEF.y + 4 + i * 3.8], z + 0.9, P));
  const ghost = lineSvg(planOutline(BRIEF, TOP, P, 2), { tone: "faint", dashed: true });
  const sheet = slab(BRIEF, z, 0.9, { tone: "hi" }, 0.2) + lineSvg(lines.join(""), { tone: "mid" });
  const post = lineSvg(pathOf([at([BRIEF.x + BRIEF.w / 2, BRIEF.y + BRIEF.d / 2, TOP]), at([BRIEF.x + BRIEF.w / 2, BRIEF.y + BRIEF.d / 2, z])]), { tone: "faint", dotted: true });
  return { box: [BRIEF.x, BRIEF.y, z, BRIEF.x + BRIEF.w, BRIEF.y + BRIEF.d, z + 0.9], svg: fade(ghost + post, a) + fade(sheet, a * clamp(rise * 3)) };
}

export function frame(t: number) {
  const m = master(t);
  const items: Drawn[] = [board, belt];
  for (const job of JOBS) {
    const age = t - job.start;
    if (age < 0) continue;
    const homeX = SLOT_X[job.slot] + (SLOT.w - PALLET.w) / 2;
    const homeY = LANE_Y[job.lane] + (SLOT.d - PALLET.d) / 2;
    const startY = BELT.y + 2;
    const drive = (homeY - startY) / 24;
    const x0 = BELT.x + 0.5;
    const y = startY + Math.min(age, drive) * 24;
    const x = x0 + (homeX - x0) * ease((age - drive) / Math.max(1.2, (homeX - x0) / 28));
    items.push(pallet(x, y, Math.min(clamp(age / 0.5), m)));
  }
  // The late slot: flagged once everything else has landed.
  const late = clamp((t - 8.6) / 0.7);
  const gx = SLOT_X[GAP.slot];
  const gy = LANE_Y[GAP.lane];
  const centre: Plan = { ...SLOT, x: gx, y: gy };
  const pulse = 0.65 + 0.35 * Math.sin(t * 4);
  const flag =
    fade(lineSvg(planOutline(centre, TOP + 0.05, P, 2), { tone: "red" }), late * pulse * m) +
    fade(
      lineSvg(pathOf([at([gx + 12, gy + 7, TOP]), at([gx + 12, gy + 7, TOP + 8 * late])]), { tone: "red" }) +
        `<circle cx="${at([gx + 12, gy + 7, TOP + 8 * late])[0].toFixed(1)}" cy="${at([gx + 12, gy + 7, TOP + 8 * late])[1].toFixed(1)}" r="1.5" style="fill:var(--anatomy-red);stroke:none"/>`,
      late * m
    );
  items.push(brief(ease((t - 10.2) / 1.8), m));
  return plinth + painted(items, P) + flag;
}
