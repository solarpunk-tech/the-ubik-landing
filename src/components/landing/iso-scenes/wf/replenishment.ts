import { dotsSvg, fitProjection, insetPlan, iso, lineSvg, pathOf, planOutline, slabOf, solidSvg, type Plan, type Point3, type SolidStyle } from "@/lib/iso/iso-kit";
import { painted, type Box, type Drawn } from "@/lib/iso/order";

/*
 * Replenishment. A shelf with three bins whose stock blocks shrink over the
 * loop. When a bin runs low it lights up and a single reorder carton appears
 * in the queue tray in front; the cartons line up one by one, then stock and
 * queue clear together. World units: x along the shelf, y toward the viewer.
 */

export const WIDTH = 360;
export const HEIGHT = 240;
export const LOOP = 14;

const BIN_X = [0, 28, 56];
const BIN = { w: 22, d: 16 };
const SHELF_Z = 8;
const BLOCK = 8;
const DRAIN: Array<[number, number]> = [
  [0.8, 3.6],
  [3.6, 6.4],
  [6.4, 9.2]
];
const TRAY: Plan = { x: -6, y: 24, w: 114, d: 12, r: 0.8 };
const TRAY_Z = 3;
const SLOT = [98, 87, 76];
const RESET = 12.2;

const P = fitProjection(
  [
    [-10, -8, 0],
    [112, -8, 0],
    [-10, 38, 0],
    [112, 38, 0],
    [-8, -4, 32],
    [82, -4, 32]
  ],
  WIDTH,
  HEIGHT,
  { pad: 8, azimuth: 56, elevation: 32 }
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

const FLOOR: Plan = { x: -10, y: -8, w: 122, d: 46, r: 1.5 };
const floor = slab(FLOOR, -3, 3, { tone: "lo" }, 0.6) + lineSvg(planOutline(insetPlan(FLOOR, 3), 0, P, 2), { tone: "faint" });

const SHELF: Plan = { x: -4, y: -6, w: 86, d: 22, r: 0.5 };
const rack: Drawn[] = [
  { box: [-4, -6, 0, -1, -3, 32], svg: slab({ x: -4, y: -6, w: 3, d: 3, r: 0 }, 0, 32, { tone: "hi" }, 0.2) },
  { box: [79, -6, 0, 82, -3, 32], svg: slab({ x: 79, y: -6, w: 3, d: 3, r: 0 }, 0, 32, { tone: "hi" }, 0.2) },
  { box: [-4, -6, 29, 82, -3, 32], svg: slab({ x: -4, y: -6, w: 86, d: 3, r: 0 }, 29, 3, { tone: "mid" }, 0.2) },
  { box: [-4, -6, SHELF_Z - 2, 82, 16, SHELF_Z], svg: slab(SHELF, SHELF_Z - 2, 2, { tone: "hi" }, 0.3) }
];

function bin(i: number, level: number, glow: number): Drawn[] {
  const x = BIN_X[i];
  const y = -4;
  const back: Plan = { x, y, w: BIN.w, d: 1.2, r: 0 };
  const left: Plan = { x, y, w: 1.2, d: BIN.d, r: 0 };
  const right: Plan = { x: x + BIN.w - 1.2, y, w: 1.2, d: BIN.d, r: 0 };
  const front: Plan = { x, y: y + BIN.d - 1.2, w: BIN.w, d: 1.2, r: 0 };
  const floorP: Plan = { x, y, w: BIN.w, d: BIN.d, r: 0 };
  const out: Drawn[] = [
    { box: box(floorP, SHELF_Z, SHELF_Z + 0.6), svg: slab(floorP, SHELF_Z, 0.6, { tone: "lo", flat: true }, 0) },
    { box: box(back, SHELF_Z, SHELF_Z + 10), svg: slab(back, SHELF_Z, 10, { tone: "mid" }, 0) + slab(left, SHELF_Z, 10, { tone: "mid" }, 0) },
    { box: box(right, SHELF_Z, SHELF_Z + 10), svg: slab(right, SHELF_Z, 10, { tone: "mid" }, 0) },
    { box: box(front, SHELF_Z, SHELF_Z + 4), svg: slab(front, SHELF_Z, 4, { tone: "mid" }, 0) }
  ];
  // Stock: four blocks in a row; each shrinks away in turn as the level falls.
  for (let j = 0; j < 4; j++) {
    const h = BLOCK * clamp(level - j);
    if (h < 0.3) continue;
    const plan: Plan = { x: x + 2.2 + j * 4.8, y: y + 2.4, w: 4, d: BIN.d - 5.5, r: 0.2 };
    out.push({ box: box(plan, SHELF_Z + 0.6, SHELF_Z + 0.6 + h), svg: slab(plan, SHELF_Z + 0.6, h, { tone: "hi" }, 0.25) });
  }
  if (glow > 0.01) {
    const rim = lineSvg(planOutline({ x: x - 0.6, y: y - 0.6, w: BIN.w + 1.2, d: BIN.d + 1.2, r: 0.4 }, SHELF_Z + 10.4, P, 2), { tone: "lit" });
    const [cx, cy] = at([x + BIN.w / 2, y + BIN.d / 2, SHELF_Z + 17]);
    out.push({ box: [x, y, SHELF_Z + 10, x + BIN.w, y + BIN.d, SHELF_Z + 11], svg: fade(rim + `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="1.5" style="fill:var(--anatomy-lit)"/>`, glow) });
  }
  return out;
}

const tray: Drawn = {
  box: box(TRAY, 0, TRAY_Z),
  svg: slab(TRAY, 0, TRAY_Z, { tone: "hi" }, 0.4) + lineSvg(planOutline(insetPlan(TRAY, 2), TRAY_Z, P, 2), { tone: "faint" }) + dotsSvg([at([SLOT[0] + 8, TRAY.y + 6, TRAY_Z]), at([SLOT[0] + 11, TRAY.y + 6, TRAY_Z])], { size: 0.8, tone: "mid" })
};

/* ---------- moving parts ---------- */

function carton(x: number, z: number, o: number): Drawn {
  const plan: Plan = { x: x - 4.5, y: TRAY.y + 2, w: 9, d: 8, r: 0.3 };
  const top = z + 7;
  return {
    box: box(plan, z, top),
    svg: fade(slab(plan, z, 7, { tone: "hi" }, 0.4) + lineSvg(pathOf([at([x - 4.5, TRAY.y + 2 + 4, top]), at([x + 4.5, TRAY.y + 2 + 4, top])]), { tone: "mid" }), o)
  };
}

export function frame(t: number) {
  const u = t % LOOP;
  const refill = ease((u - RESET) / 1.3);
  const gone = 1 - ease((u - RESET) / 1.0);
  const items: Drawn[] = [...rack, tray];

  BIN_X.forEach((bx, i) => {
    const [from, to] = DRAIN[i];
    const level = 4 - 3 * ease((u - from) / (to - from)) + 3 * refill;
    const low = clamp((u - (to - 0.5)) / 0.4);
    const glow = Math.min(low, 1 - refill);
    items.push(...bin(i, level, glow));

    // The reorder carton: appears in front of its bin, then slides to the end of the queue.
    const born = to - 0.1;
    const a = u - born;
    if (a < 0) return;
    const drop = ease(a / 0.7);
    const slide = ease((a - 0.8) / 1.5);
    const x = bx + BIN.w / 2 + (SLOT[i] - (bx + BIN.w / 2)) * slide;
    const z = TRAY_Z + (1 - drop) * 12;
    items.push(carton(x, z, Math.min(clamp(a * 3), gone)));
  });

  return floor + painted(items, P);
}

/** Two bins are low and two cartons are queued. */
export const STILL = 8.6;
