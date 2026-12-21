import { dotsSvg, fitProjection, iso, lineOnTop, lineSvg, pathOf, planOutline, insetPlan, sideSeam, slabOf, solidSvg, type Plan, type Point3, type SolidStyle } from "@/lib/iso/iso-kit";
import { painted, type Box, type Drawn } from "@/lib/iso/order";

/*
 * Packaging specifications. An exploded pack (outer carton, inner box, pouch)
 * separates vertically and settles back. Beside it a photo frame, and a
 * checklist whose dots fill in one by one; one stays hollow, the missing item.
 * World units: x toward the viewer's right, y left, z up.
 */

export const WIDTH = 360;
export const HEIGHT = 240;
export const LOOP = 12;
export const STILL = 7.6;

const CARTON: Plan = { x: -6, y: 30, w: 24, d: 26, r: 0.8 };
const INNER: Plan = { x: -3, y: 33, w: 18, d: 20, r: 0.6 };
const POUCH: Plan = { x: 0, y: 37, w: 12, d: 12, r: 4 };
const PHOTO: Plan = { x: 8, y: 12, w: 2, d: 16, r: 0 };
const CHECK: Plan = { x: 8, y: -6, w: 2, d: 16, r: 0 };
const PANEL_H = 32;
const FACE_X = 10;
const ROW_Z = [6, 12, 18, 24, 30].map((z) => z - 1);
const ROW_AT = [1.3, 2.1, 3.0, 3.8, 4.6].map((v) => 2.4 + v * 0.8);
const MISSING = 2;

const P = fitProjection(
  [
    [-14, -12, -3],
    [22, -12, -3],
    [-14, 62, -3],
    [22, 62, -3],
    [0, 40, 44],
    [10, -6, PANEL_H]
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
const master = (t: number) => Math.min(clamp(t / 0.7), 1 - clamp((t - (LOOP - 0.9)) / 0.8));

const PLINTH: Plan = { x: -14, y: -12, w: 36, d: 74, r: 1.5 };
const plinth = slab(PLINTH, -3, 3, { tone: "lo" }, 0.6) + lineSvg(planOutline(insetPlan(PLINTH, 3), 0, P, 2), { tone: "faint" });
const faceLine = (points: Array<[number, number, number]>) => pathOf(points.map(at));

/** The photo frame: a standing slab with a small landscape on its face. */
const photo: Drawn = (() => {
  const y0 = PHOTO.y + 2;
  const y1 = PHOTO.y + PHOTO.d - 2;
  const frame = [[y0, 7], [y1, 7], [y1, 26], [y0, 26], [y0, 7]].map(([y, z]) => [FACE_X, y, z] as Point3);
  const ridge = [[y0, 11], [y0 + 4, 17], [y0 + 7, 13], [y0 + 10, 20], [y1, 12]].map(([y, z]) => [FACE_X, y, z] as Point3);
  const [sx, sy] = at([FACE_X, y0 + 11, 22]);
  return {
    box: box(PHOTO, 0, PANEL_H),
    svg:
      slab(PHOTO, 0, PANEL_H, { tone: "hi" }, 0.3) +
      lineSvg(faceLine(frame), { tone: "mid" }) +
      lineSvg(faceLine(ridge), { tone: "hi" }) +
      `<circle cx="${sx.toFixed(1)}" cy="${sy.toFixed(1)}" r="1.5" class="iso-line" data-tone="hi"/>` +
      lineSvg(faceLine([[FACE_X, y0, 3], [FACE_X, y0 + 8, 3]]), { tone: "lo" })
  };
})();

function checklist(t: number, m: number): Drawn {
  let marks = "";
  ROW_Z.forEach((z, i) => {
    const y = CHECK.y + 4;
    const [cx, cy] = at([FACE_X, y, z + 1]);
    const done = ease((t - ROW_AT[i]) / 0.45);
    const rule = lineSvg(faceLine([[FACE_X, CHECK.y + 8, z + 1], [FACE_X, CHECK.y + 8 + 5.5 - (i % 2) * 1.8, z + 1]]), { tone: done > 0.5 ? "hi" : "faint" });
    if (i === MISSING) {
      const miss = ease((t - ROW_AT[i] - 0.5) / 0.6);
      marks += rule + `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="2.1" class="iso-line" data-tone="${miss > 0.5 ? "red" : "mid"}"/>`;
    } else {
      marks += rule + `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="2.1" class="iso-line" data-tone="faint"/>` + fade(dotsSvg([[cx, cy]], { size: 2.1, tone: "hi" }), done);
    }
  });
  return { box: box(CHECK, 0, PANEL_H), svg: slab(CHECK, 0, PANEL_H, { tone: "hi" }, 0.3) + fade(marks, m) };
}

export function frame(t: number) {
  const m = master(t);
  const explode = ease((t - 0.8) / 1.8) * (1 - ease((t - 8.6) / 1.8));
  const gap = 0.9 + explode * 11;
  const zInner = 7 + gap;
  const zPouch = zInner + 6 + gap;
  const carton: Drawn = {
    box: box(CARTON, 0, 7),
    svg: slab(CARTON, 0, 7, { tone: "hi", inner: lineSvg(sideSeam(CARTON, 5, P, 2), { tone: "faint" }) }, 0.4) + lineSvg(planOutline(insetPlan(CARTON, 2.4), 7, P, 2), { tone: "lo" })
  };
  const inner: Drawn = {
    box: box(INNER, zInner, zInner + 6),
    svg: slab(INNER, zInner, 6, { tone: "hi", inner: lineSvg(sideSeam(INNER, zInner + 4, P, 2), { tone: "faint" }) }, 0.35) + lineSvg(lineOnTop([INNER.x + 2, INNER.y + INNER.d / 2], [INNER.x + INNER.w - 2, INNER.y + INNER.d / 2], zInner + 6, P), { tone: "lo" })
  };
  const pouch: Drawn = {
    box: box(POUCH, zPouch, zPouch + 3.5),
    svg: slab(POUCH, zPouch, 3.5, { tone: "hi" }, 0.8) + lineSvg(planOutline(insetPlan(POUCH, 2), zPouch + 3.5, P, 4), { tone: "lo" })
  };
  // Guide line through the three layers, longer as they part.
  const guide = fade(lineSvg(pathOf([at([6, 43, 7]), at([6, 43, zPouch])]), { tone: "faint", dotted: true }), clamp(explode * 2) * m);
  // Faint link from the pack to the photo and on to the checklist.
  const link = lineSvg(lineOnTop([FACE_X + 2, CARTON.y - 4], [FACE_X + 2, CHECK.y + 6], 0, P), { tone: "faint", dotted: true });
  return plinth + fade(link, m) + painted([photo, checklist(t, m), carton, inner, pouch], P) + guide;
}
