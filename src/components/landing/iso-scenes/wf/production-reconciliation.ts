import { cylinder, dotsSvg, fitProjection, insetPlan, iso, lineSvg, pathOf, planOutline, slabOf, solidSvg, type Plan, type Point3, type SolidStyle } from "@/lib/iso/iso-kit";
import { painted, type Box, type Drawn } from "@/lib/iso/order";

/*
 * Production reconciliation. Three plant blocks each send a report slab to a
 * balance. The beam settles level for the first two; the third report tips it,
 * the plant gets a small red mark and a thin question slab rises from it.
 * World units: x across the scene, y toward the viewer, z up.
 */

export const WIDTH = 360;
export const HEIGHT = 240;
export const LOOP = 13;

const PIVOT: Point3 = [0, 10, 22];
const ARM = 28;
const PLANTS = [-34, 0, 34];
const HEIGHTS = [16, 20, 14];
const PLANT_Y = -26;
const SEND = [0.6, 3.6, 6.6];
const TRAVEL = 1.1;
const BAD = 2;
const RESET = 11.3;

const P = fitProjection(
  [
    [-52, -38, 0],
    [52, -38, 0],
    [-52, 30, 0],
    [52, 30, 0],
    [34, PLANT_Y, 50],
    [-34, PLANT_Y, 36]
  ],
  WIDTH,
  HEIGHT,
  { pad: 6, azimuth: 74, elevation: 30 }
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

/* ---------- static parts ---------- */

const FLOOR: Plan = { x: -52, y: -38, w: 104, d: 68, r: 1.5 };
const floor = slab(FLOOR, -3, 3, { tone: "lo" }, 0.6) + lineSvg(planOutline(insetPlan(FLOOR, 3), 0, P, 2), { tone: "faint" });

function plant(i: number, alarm: number): Drawn {
  const x = PLANTS[i];
  const h = HEIGHTS[i];
  const plan: Plan = { x: x - 9, y: PLANT_Y - 6, w: 18, d: 12, r: 0.4 };
  const stack: Plan = { x: x + 3, y: PLANT_Y - 4, w: 4, d: 4, r: 0 };
  const windows = [0, 1, 2].map((k) => at([x - 6 + k * 5, PLANT_Y + 6, h - 5]));
  let mark = "";
  if (alarm > 0.01) {
    // A thin red ring on the roof and a small red dot above it: the exception.
    const [dx, dy] = at([x, PLANT_Y, h + 9]);
    mark = fade(lineSvg(planOutline(insetPlan(plan, 0.8), h, P, 2), { tone: "red" }) + `<circle cx="${dx.toFixed(1)}" cy="${dy.toFixed(1)}" r="2.2" style="fill:var(--anatomy-red)"/>`, alarm);
  }
  return {
    box: [x - 9, PLANT_Y - 6, 0, x + 9, PLANT_Y + 6, h + 10],
    svg: slab(plan, 0, h, { tone: "hi" }, 0.4) + lineSvg(planOutline(insetPlan(plan, 2), h, P, 2), { tone: "faint" }) + dotsSvg(windows, { size: 0.9, tone: "mid" }) + slab(stack, h, 6, { tone: "mid" }, 0) + mark
  };
}

const post: Drawn = {
  box: [-9, PIVOT[1] - 5, 0, 9, PIVOT[1] + 5, PIVOT[2] - 1],
  svg: slab({ x: -9, y: PIVOT[1] - 5, w: 18, d: 10, r: 0.5 }, 0, 3, { tone: "mid" }, 0.4) + solidSvg(cylinder(0, PIVOT[1], 1.6, 3, PIVOT[2] - 4, P, 18, 0.2), { tone: "hi" })
};

/* ---------- moving parts ---------- */

/** Beam angle (positive: right side down): a damped wobble after each report lands, tipping for the bad one. */
function angle(t: number) {
  let a = 0;
  SEND.forEach((s) => {
    const hit = t - (s + TRAVEL);
    if (hit > 0) a += Math.exp(-hit * 2.2) * Math.cos(hit * 5.5) * 0.14;
  });
  a += 0.2 * ease((t - (SEND[BAD] + TRAVEL)) / 0.9);
  return a * (1 - ease((t - RESET) / 1.2));
}

/** A hanging pan under one beam end; returns where its top surface is. */
function pan(end: number, tilt: number, items: Drawn[]) {
  const x = end * Math.cos(tilt);
  const z = PIVOT[2] - end * Math.sin(tilt);
  const plan: Plan = { x: x - 8, y: PIVOT[1] - 5, w: 16, d: 10, r: 0.5 };
  const pz = z - 11;
  const strings = lineSvg(pathOf([at([x - 7, PIVOT[1], z]), at([x - 7, PIVOT[1], pz + 1.2])]) + pathOf([at([x + 7, PIVOT[1], z]), at([x + 7, PIVOT[1], pz + 1.2])]), { tone: "mid" });
  items.push({ box: box(plan, pz, pz + 1.2), svg: slab(plan, pz, 1.2, { tone: "hi" }, 0.3) + strings });
  return { x, top: pz + 1.2 };
}

export function frame(t: number) {
  const u = t % LOOP;
  const out = 1 - ease((u - RESET) / 1.0);
  const items: Drawn[] = [post];
  const tilt = angle(u);
  const alarm = Math.min(ease((u - (SEND[BAD] + TRAVEL + 0.6)) / 0.5), out);
  PLANTS.forEach((_, i) => items.push(plant(i, i === BAD ? alarm : 0)));

  // The left pan carries the policy weight, the right pan receives the reports.
  const lp = pan(-ARM, tilt, items);
  const rp = pan(ARM, tilt, items);
  const weight: Plan = { x: lp.x - 4, y: PIVOT[1] - 3.5, w: 8, d: 7, r: 0.3 };
  items.push({ box: box(weight, lp.top, lp.top + 6), svg: slab(weight, lp.top, 6, { tone: "hi" }, 0.3) });

  // Reports: arc from the plant to the right pan, then settle and fade (except the one that fails).
  SEND.forEach((s, i) => {
    const a = (u - s) / TRAVEL;
    if (a < 0) return;
    const k = ease(a);
    const from: Point3 = [PLANTS[i], PLANT_Y + 6, HEIGHTS[i] + 11];
    const x = from[0] + (rp.x - from[0]) * k;
    const y = from[1] + (PIVOT[1] - from[1]) * k;
    const z = from[2] + (rp.top + 0.2 - from[2]) * k + Math.sin(k * Math.PI) * 9;
    const gone = i === BAD ? 0 : ease((u - (s + TRAVEL + 1.7)) / 0.7);
    const o = Math.min(clamp(a * 4), 1 - gone, out);
    const plan: Plan = { x: x - 5, y: y - 3.5, w: 10, d: 7, r: 0.3 };
    const line = lineSvg(pathOf([at([x - 3, y, z + 0.8]), at([x + 3, y, z + 0.8])]), { tone: "lo" });
    items.push({ box: box(plan, z, z + 0.8), svg: fade(slab(plan, z, 0.8, { tone: "hi", lit: a < 1 }, 0) + line, o) });
  });

  // The question: a thin slab that rises from the failing plant, edged in red.
  const qa = (u - (SEND[BAD] + TRAVEL + 1.3)) / 2.6;
  if (qa > 0) {
    const x = PLANTS[BAD];
    const z = HEIGHTS[BAD] + 12 + ease(qa) * 14;
    const plan: Plan = { x: x - 6, y: PLANT_Y - 4, w: 12, d: 8, r: 0.3 };
    const lines = [-2.4, 0, 2.4].map((dy) => pathOf([at([x - 4, PLANT_Y + dy, z + 0.8]), at([x + (dy === 0 ? 2 : 4), PLANT_Y + dy, z + 0.8])])).join("");
    const o = Math.min(clamp(qa * 3), out);
    items.push({ box: box(plan, z, z + 0.8), svg: fade(slab(plan, z, 0.8, { tone: "hi" }, 0) + lineSvg(lines, { tone: "mid" }) + lineSvg(planOutline(plan, z + 0.8, P, 2), { tone: "red" }), o) });
  }

  // The beam on top: a heavy line with a paper core, like the arm in the packing cell.
  const d = pathOf([at([-ARM * Math.cos(tilt), PIVOT[1], PIVOT[2] + ARM * Math.sin(tilt)]), at([ARM * Math.cos(tilt), PIVOT[1], PIVOT[2] - ARM * Math.sin(tilt)])]);
  const beam = `<path class="pl-arm" d="${d}"/><path class="pl-arm-core" d="${d}"/>` + dotsSvg([at(PIVOT)], { size: 2, tone: "hi" });
  return floor + painted(items, P) + beam;
}

/** The third report has tipped the beam and the question is rising. */
export const STILL = 10.4;
