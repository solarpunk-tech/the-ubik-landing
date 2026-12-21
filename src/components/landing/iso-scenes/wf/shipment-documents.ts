import { fitProjection, iso, lineOnTop, lineSvg, planOutline, insetPlan, slabOf, solidSvg, type Plan, type Point3, type SolidStyle } from "@/lib/iso/iso-kit";
import { painted, type Box, type Drawn } from "@/lib/iso/order";

/*
 * Document verification. Three supplier documents drop onto a PO tray, a scan
 * line sweeps across them, one row does not match (a single small red mark)
 * and that document lifts off the row; then the fix email, a thin envelope
 * slab, leaves. World units: x across the tray, y away from the viewer.
 */

export const WIDTH = 360;
export const HEIGHT = 240;
export const LOOP = 12;
/** The odd document lifted and marked, the envelope just setting off. */
export const STILL = 7.6;

const P = fitProjection(
  [
    [-8, -8, -3],
    [70, -8, -3],
    [-8, 38, -3],
    [70, 38, -3],
    [24, 54, 16],
    [24, 4, 12]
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

const PLINTH: Plan = { x: -8, y: -8, w: 78, d: 46, r: 1.5 };
const plinth = slab(PLINTH, -3, 3, { tone: "lo" }, 0.6) + lineSvg(planOutline(insetPlan(PLINTH, 3), 0, P, 2), { tone: "faint" });

const TRAY: Plan = { x: 0, y: 0, w: 62, d: 30, r: 1 };
const TRAY_TOP = 2.5;
const tray: Drawn = {
  box: box(TRAY, 0, TRAY_TOP),
  svg: slab(TRAY, 0, TRAY_TOP, { tone: "hi" }, 0.4) + lineSvg(planOutline(insetPlan(TRAY, 2), TRAY_TOP, P, 2), { tone: "lo" })
};

/* ---------- documents ---------- */

const DOC = { w: 17, d: 22, h: 1.2 };
const docX = (k: number) => 3 + k * 19;
const DOC_Y = 4;
const DROP_AT = (k: number) => 0.6 + k * 0.7;
const ODD = 1;
const ODD_ROW = 2;
const ROW_Y = [3.5, 7, 10.5, 14, 17.5];

const SCAN_FROM = 3.6;
const SCAN_TO = 5.8;
const scanX = (t: number) => mix(-2, 64, clamp((t - SCAN_FROM) / (SCAN_TO - SCAN_FROM)));
const OUT_OF = 10.8;

function doc(k: number, t: number): Drawn | null {
  const age = t - DROP_AT(k);
  if (age < 0) return null;
  const e = ease(age / 0.9);
  let z = TRAY_TOP + (1 - e) * 22;
  let opacity = clamp(age / 0.35) * (1 - ease((t - OUT_OF) / 0.9));
  if (opacity <= 0) return null;
  const odd = k === ODD;
  if (odd) z += ease((t - 6) / 0.8) * 5;
  const x = docX(k);
  const plan: Plan = { x, y: DOC_Y, w: DOC.w, d: DOC.d, r: 0 };
  const top = z + DOC.h;
  const rows = ROW_Y.map((ry, r) => lineOnTop([x + 3, DOC_Y + ry], [x + (r === 4 ? 9 : 14), DOC_Y + ry], top, P)).join("");
  let svg = slab(plan, z, DOC.h, { tone: "hi" }, 0.2) + lineSvg(rows, { tone: "mid" });
  if (odd) {
    const mark = ease((t - 4.8) / 0.4);
    if (mark > 0.02) {
      const ry = DOC_Y + ROW_Y[ODD_ROW];
      const [cx, cy] = at([x + 15.5, ry, top]);
      const red = lineSvg(lineOnTop([x + 6, ry], [x + 14, ry], top, P), { tone: "red" }) + `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="1.9" style="fill:var(--anatomy-red);stroke:none"/>`;
      svg += fade(red, mark);
    }
  }
  return { box: [x, DOC_Y, z, x + DOC.w, DOC_Y + DOC.d, top], svg: fade(svg, opacity) };
}

/* ---------- the fix email leaving ---------- */

function envelope(t: number): Drawn | null {
  const start = 6.8;
  const travel = ease((t - 7) / 3.4);
  const opacity = clamp((t - start) / 0.5) * (1 - ease((t - 9.6) / 0.9));
  if (opacity <= 0) return null;
  const x = docX(ODD) + 1.5;
  const y = mix(8, 52, travel);
  const z = mix(10, 15, travel);
  const plan: Plan = { x, y, w: 14, d: 9, r: 0.3 };
  const top = z + 0.9;
  const flap = lineSvg(lineOnTop([x, y], [x + 7, y + 5], top, P) + lineOnTop([x + 14, y], [x + 7, y + 5], top, P), { tone: "mid" });
  return { box: [x, y, z, x + 14, y + 9, top], svg: fade(slab(plan, z, 0.9, { tone: "hi" }, 0.2) + flap, opacity) };
}

export function frame(t: number) {
  const items: Drawn[] = [tray];
  for (let k = 0; k < 3; k++) {
    const d = doc(k, t);
    if (d) items.push(d);
  }
  const env = envelope(t);
  if (env) items.push(env);
  const sweep = clamp((t - SCAN_FROM) / 0.3) * (1 - clamp((t - SCAN_TO + 0.3) / 0.3));
  const scan =
    sweep > 0.02
      ? fade(
          lineSvg(lineOnTop([scanX(t), 1], [scanX(t), 29], 4.8, P), { tone: "lit" }) + lineSvg(lineOnTop([scanX(t) - 2.2, 1], [scanX(t) - 2.2, 29], 4.8, P), { tone: "mid" }),
          sweep
        )
      : "";
  return plinth + painted(items, P) + scan;
}
