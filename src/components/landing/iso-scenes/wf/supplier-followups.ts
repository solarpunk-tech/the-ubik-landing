import { dotsSvg, fitProjection, iso, lineOnTop, lineSvg, planOutline, insetPlan, slabOf, solidSvg, type Plan, type Point3, type SolidStyle } from "@/lib/iso/iso-kit";
import { painted, type Box, type Drawn } from "@/lib/iso/order";

/*
 * Supplier updates. A hub sheet sends three thin sheets out to three supplier
 * blocks; they come back, and only one rises with one row lit: the change.
 * The others settle flat and quiet. World units: x runs hub to suppliers.
 */

export const WIDTH = 360;
export const HEIGHT = 240;
export const LOOP = 12;
/** One sheet raised with a lit row, the other two flat. */
export const STILL = 9.6;

const P = fitProjection(
  [
    [-8, -8, -3],
    [82, -8, -3],
    [-8, 54, -3],
    [82, 54, -3],
    [66, 4, 22],
    [10, 40, 16]
  ],
  WIDTH,
  HEIGHT,
  { pad: 12, azimuth: 52, elevation: 32 }
);

const at = (point: Point3) => iso(point, P);
const box = ({ x, y, w, d }: Plan, z0: number, z1: number): Box => [x, y, z0, x + w, y + d, z1];
const slab = (plan: Plan, z: number, h: number, style: SolidStyle = {}, bevel = 0.3) => solidSvg(slabOf(plan, z, h, P, 2, bevel), { tone: "mid", ...style });
const clamp = (v: number) => Math.min(1, Math.max(0, v));
const ease = (v: number) => {
  const t = clamp(v);
  return t * t * (3 - 2 * t);
};
const mix = (a: number, b: number, v: number) => a + (b - a) * v;
const fade = (svg: string, o: number) => (o >= 0.99 ? svg : o <= 0.01 ? "" : `<g opacity="${o.toFixed(2)}">${svg}</g>`);

/* ---------- static parts ---------- */

const SHEET = { w: 14, d: 9, h: 0.8 };
const SLOT_X = 9;
const slotY = (i: number) => 4 + i * 14;
const HUB: Plan = { x: 0, y: 0, w: 32, d: 45, r: 0.8 };
const HUB_TOP = 3;
const SUP_X = 58;
const SUP_H = [7, 9, 6];
const SUP_SHEET_X = 59;

const PLINTH: Plan = { x: -8, y: -8, w: 90, d: 62, r: 1.5 };
const plinth = slab(PLINTH, -3, 3, { tone: "lo" }, 0.6) + lineSvg(planOutline(insetPlan(PLINTH, 3), 0, P, 2), { tone: "faint" });

const hubRows = [0, 1, 2].map((i) => lineOnTop([3, 8 + i * 14], [3 + (i === 1 ? 3 : 4), 8 + i * 14], HUB_TOP, P)).join("");
const slotOutlines = [0, 1, 2].map((i) => planOutline({ x: SLOT_X, y: slotY(i), w: SHEET.w, d: SHEET.d, r: 0 }, HUB_TOP, P, 2)).join("");
const hub: Drawn = {
  box: box(HUB, 0, HUB_TOP),
  svg: slab(HUB, 0, HUB_TOP, { tone: "hi" }, 0.5) + lineSvg(hubRows, { tone: "mid" }) + lineSvg(slotOutlines, { tone: "faint" })
};

const routes = [0, 1, 2].map((i) => lineOnTop([HUB.w, slotY(i) + SHEET.d / 2], [SUP_X, slotY(i) + SHEET.d / 2], 0, P)).join("");
const supplierPlan = (i: number): Plan => ({ x: SUP_X, y: slotY(i) - 1, w: 16, d: 11, r: 0.5 });
const suppliers: Drawn[] = [0, 1, 2].map((i) => {
  const plan = supplierPlan(i);
  return {
    box: box(plan, 0, SUP_H[i]),
    svg: slab(plan, 0, SUP_H[i], { tone: "mid" }, 0.4) + lineSvg(planOutline(insetPlan(plan, 2), SUP_H[i], P, 2), { tone: "lo" }) + dotsSvg([at([SUP_X + 4, slotY(i) + 4, SUP_H[i]]), at([SUP_X + 8, slotY(i) + 4, SUP_H[i]]), at([SUP_X + 12, slotY(i) + 4, SUP_H[i]])], { size: 0.7, tone: "mid" })
  };
});
const STATIC: Drawn[] = [hub, ...suppliers];

/* ---------- moving parts ---------- */

const OUT_AT = (i: number) => 1 + i * 0.5;
const BACK_AT = (i: number) => 5.4 + i * 0.4;
const TRAVEL = 2.2;
const CHANGED = 1;

function sheet(i: number, t: number): Drawn {
  const out = ease((t - OUT_AT(i)) / TRAVEL);
  const back = ease((t - BACK_AT(i)) / TRAVEL);
  const q = out - back;
  const x = mix(SLOT_X, SUP_SHEET_X, q);
  let z = mix(HUB_TOP, SUP_H[i], q) + 6 * Math.sin(Math.PI * (t < BACK_AT(i) ? out : back));
  let lit = 0;
  if (i === CHANGED) {
    const lift = ease((t - 8.6) / 0.8) - ease((t - 10.6) / 0.8);
    z += lift * 7;
    lit = ease((t - 8.7) / 0.5) - ease((t - 11) / 0.7);
  }
  const y = slotY(i);
  const plan: Plan = { x, y, w: SHEET.w, d: SHEET.d, r: 0 };
  const top = z + SHEET.h;
  const rows = [2.5, 4.5, 6.5].map((ry, r) => lineOnTop([x + 1.5, y + ry], [x + (r === 2 ? 8 : 12), y + ry], top, P)).join("");
  const litRow = lit > 0.02 ? fade(lineSvg(lineOnTop([x + 1.5, y + 4.5], [x + 12, y + 4.5], top, P), { tone: "lit" }), lit) : "";
  return { box: [x, y, z, x + SHEET.w, y + SHEET.d, top], svg: slab(plan, z, SHEET.h, { tone: "hi" }, 0.2) + lineSvg(rows, { tone: "mid" }) + litRow };
}

export function frame(t: number) {
  const items: Drawn[] = [...STATIC, ...[0, 1, 2].map((i) => sheet(i, t))];
  return plinth + lineSvg(routes, { tone: "faint", dashed: true }) + painted(items, P);
}
