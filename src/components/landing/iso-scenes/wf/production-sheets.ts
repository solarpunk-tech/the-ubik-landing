import { cylinder, dotsSvg, fitProjection, insetPlan, iso, lineSvg, pathOf, planOutline, ring, slabOf, solidSvg, type Plan, type Point3, type SolidStyle } from "@/lib/iso/iso-kit";
import { painted, type Box, type Drawn } from "@/lib/iso/order";

/*
 * Production sheets. A handwritten sheet on a clipboard; a camera above it
 * flashes, two read heads sweep across in turn, and small figure cubes lift
 * off the sheet and drop into a cylinder, the data warehouse.
 * World units: x along the desk, y toward the viewer, z up.
 */

export const WIDTH = 360;
export const HEIGHT = 240;
export const LOOP = 13;

const SHEET: Plan = { x: -22, y: -15, w: 38, d: 30, r: 0.5 };
const SHEET_Z = 2.4;
const WH = { x: 36, y: 2, r: 8, h: 15 };
const FIGURES: Point3[] = [
  [8, -6, SHEET_Z],
  [8, 0, SHEET_Z],
  [8, 6, SHEET_Z]
];
const LIFT = [8.0, 8.7, 9.4];
const FLIGHT = 1.5;

const P = fitProjection(
  [
    [-46, -28, 0],
    [48, -28, 0],
    [-46, 26, 0],
    [48, 26, 0],
    [-36, 0, 50],
    [0, 0, 50]
  ],
  WIDTH,
  HEIGHT,
  { pad: 8, azimuth: 52, elevation: 32 }
);

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const ease = (v: number) => {
  const t = clamp(v);
  return t * t * (3 - 2 * t);
};
const fade = (svg: string, o: number) => (o >= 0.99 ? svg : o <= 0.01 ? "" : `<g opacity="${o.toFixed(2)}">${svg}</g>`);
const box = ({ x, y, w, d }: Plan, z0: number, z1: number): Box => [x, y, z0, x + w, y + d, z1];
const slab = (plan: Plan, z: number, h: number, style: SolidStyle = {}, bevel = 0.3) => solidSvg(slabOf(plan, z, h, P, 2, bevel), { tone: "mid", ...style });
const at = (p: Point3) => iso(p, P);
/** A pulse that rises and falls once between a and b. */
const pulse = (t: number, a: number, b: number) => Math.sin(clamp((t - a) / (b - a)) * Math.PI);

/* ---------- static parts ---------- */

const DESK: Plan = { x: -46, y: -28, w: 94, d: 54, r: 1.5 };
const desk = slab(DESK, -3, 3, { tone: "lo" }, 0.6) + lineSvg(planOutline(insetPlan(DESK, 3), 0, P, 2), { tone: "faint" });

const BOARD: Plan = { x: -25, y: -18, w: 44, d: 36, r: 1 };
// Handwriting: wobbly rows of strokes, and a column of figures at the right.
const rows: string[] = [];
for (let r = 0; r < 6; r++) {
  const y = -11 + r * 4.4;
  const pts: Point3[] = [];
  for (let k = 0; k <= 14; k++) pts.push([-18 + k * 1.0, y + Math.sin(k * 1.9 + r * 2.1) * 0.7, SHEET_Z]);
  rows.push(pathOf(pts.map(at)));
}
const board: Drawn = {
  box: [BOARD.x, BOARD.y, 0, BOARD.x + BOARD.w, BOARD.y + BOARD.d, SHEET_Z + 0.6],
  svg:
    slab(BOARD, 0, 1.6, { tone: "mid" }, 0.4) +
    slab(SHEET, 1.6, SHEET_Z - 1.6, { tone: "hi" }, 0.2) +
    lineSvg(rows.join(""), { tone: "lo" }) +
    lineSvg(FIGURES.map(([fx, fy]) => pathOf([at([fx - 3, fy, SHEET_Z]), at([fx + 3, fy, SHEET_Z])])).join(""), { tone: "mid" }) +
    slab({ x: -6, y: -19.5, w: 10, d: 3, r: 0.4 }, 1.2, 2.4, { tone: "hi" }, 0.2)
};

const warehouse: Drawn = {
  box: [WH.x - WH.r, WH.y - WH.r, 0, WH.x + WH.r, WH.y + WH.r, WH.h],
  svg: solidSvg(cylinder(WH.x, WH.y, WH.r, 0, WH.h, P, 28, 0.4), { tone: "hi" }) + lineSvg(ring(WH.x, WH.y, WH.r, WH.h * 0.5, P) + ring(WH.x, WH.y, WH.r, WH.h * 0.25, P), { tone: "faint" })
};

const stand: Drawn[] = [
  { box: [-38, -2, 0, -34, 2, 50], svg: slab({ x: -40, y: -4, w: 8, d: 8, r: 0.5 }, 0, 2, { tone: "mid" }, 0.3) + solidSvg(cylinder(-36, 0, 1.6, 2, 46, P, 16, 0.2), { tone: "hi" }) },
  { box: [-38, -1.5, 46, 2, 1.5, 49], svg: slab({ x: -38, y: -1.5, w: 40, d: 3, r: 0 }, 46, 3, { tone: "hi" }, 0.3) }
];

/* ---------- moving parts ---------- */

function camera(flash: number): Drawn[] {
  const body: Plan = { x: -8, y: -5, w: 16, d: 10, r: 0.6 };
  return [
    { box: box(body, 38, 46), svg: slab(body, 38, 8, { tone: "hi", lit: flash > 0.15 }, 0.5) + dotsSvg([at([8, 2, 43]), at([8, 4, 43])], { size: 0.8, tone: "mid" }) },
    { box: [-3, -3, 33, 3, 3, 38], svg: solidSvg(cylinder(0, 0, 3, 33, 5, P, 20, 0.3), { tone: "mid", lit: flash > 0.15 }) }
  ];
}

function head(t: number, from: number, to: number, lit: boolean): { item: Drawn; trail: string } | null {
  const a = (t - from) / (to - from);
  if (a < -0.1 || a > 1.1) return null;
  const x = SHEET.x + 3 + (SHEET.w - 9) * ease(a);
  const o = Math.min(clamp((a + 0.1) * 6), clamp((1.1 - a) * 6));
  const plan: Plan = { x: x - 0.9, y: SHEET.y - 2, w: 1.8, d: SHEET.d + 4, r: 0.3 };
  const trail = fade(lineSvg(pathOf([at([x, SHEET.y + 1, SHEET_Z + 0.1]), at([x, SHEET.y + SHEET.d - 1, SHEET_Z + 0.1])]), { tone: "lit" }), o);
  return { item: { box: box(plan, 5, 7), svg: fade(slab(plan, 5, 2, { tone: "hi", lit }, 0.3), o) }, trail };
}

export function frame(t: number) {
  const u = t % LOOP;
  const out = 1 - ease((u - 11.5) / 1.1);
  const flash = pulse(u, 1.2, 2.0);
  const items: Drawn[] = [board, warehouse, ...stand, ...camera(flash)];
  let overlay = "";

  // The photograph: the sheet's outline and the four rays from the lens, lit for a moment.
  if (flash > 0.01) {
    const corners: Point3[] = [
      [SHEET.x, SHEET.y, SHEET_Z],
      [SHEET.x + SHEET.w, SHEET.y, SHEET_Z],
      [SHEET.x + SHEET.w, SHEET.y + SHEET.d, SHEET_Z],
      [SHEET.x, SHEET.y + SHEET.d, SHEET_Z]
    ];
    const rays = corners.map((c) => pathOf([at([0, 0, 33]), at(c)])).join("");
    overlay += fade(lineSvg(rays, { tone: "lit", dashed: true }) + lineSvg(pathOf(corners.map(at), true), { tone: "lit" }), flash);
  }

  // Two read heads sweep the sheet in turn; the second reads it back the other way.
  const a = head(u, 2.4, 4.8, false);
  const b = head(u, 5.2, 7.6, true);
  for (const h of [a, b]) {
    if (!h) continue;
    items.push(h.item);
    overlay += h.trail;
  }

  // Arithmetic check: a short underline beneath the column of figures.
  const check = Math.min(ease((u - 7.7) / 0.4), 1 - ease((u - 9.8) / 0.6)) * out;
  if (check > 0.01) overlay += fade(lineSvg(pathOf([at([5, 9.6, SHEET_Z]), at([11, 9.6, SHEET_Z])]), { tone: "lit" }), check);

  // Figures lift off the sheet and drop into the warehouse.
  let filled = 0;
  FIGURES.forEach((f, i) => {
    const a2 = (u - LIFT[i]) / FLIGHT;
    if (a2 < -0.25) return;
    const k = ease(a2);
    const to: Point3 = [WH.x, WH.y, WH.h + 3];
    const x = f[0] + (to[0] - f[0]) * k;
    const y = f[1] + (to[1] - f[1]) * k;
    const z = f[2] + 1.2 + (to[2] - f[2]) * k + Math.sin(k * Math.PI) * 16;
    const o = Math.min(clamp((a2 + 0.25) * 4), 1 - clamp((a2 - 0.85) / 0.15), out);
    if (a2 > 0.9) filled++;
    const plan: Plan = { x: x - 2.1, y: y - 2.1, w: 4.2, d: 4.2, r: 0.2 };
    items.push({ box: box(plan, z, z + 4.2), svg: fade(slab(plan, z, 4.2, { tone: "hi" }, 0.2), o) });
  });
  if (filled) overlay += fade(lineSvg(ring(WH.x, WH.y, WH.r, 2 + filled * 3.5, P), { tone: "lit" }), ease(filled / 3) * out);

  return desk + painted(items, P) + overlay;
}

/** Figures in flight to the warehouse, the sheet read. */
export const STILL = 9.3;
