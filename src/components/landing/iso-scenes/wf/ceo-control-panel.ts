import { fitProjection, iso, lineOnTop, lineSvg, pathOf, planOutline, insetPlan, sideRing, sideSeam, slabOf, solidSvg, type Plan, type Point3, type SolidStyle } from "@/lib/iso/iso-kit";
import { painted, type Box, type Drawn } from "@/lib/iso/order";

/*
 * CEO control panel. Two ledger stacks, yesterday and today. A sweep slices up
 * through both; where today differs, a row lifts out. Then a sun rises behind
 * the stacks and one brief card rises in front. World units: x toward the
 * viewer's right, y toward its left, z up.
 */

export const WIDTH = 360;
export const HEIGHT = 240;
export const LOOP = 13;
export const STILL = 11.4;

const ROWS = 5;
const ROW_H = 2.4;
const ROW_STEP = 3;
const STACK_A: Plan = { x: 0, y: 0, w: 30, d: 22, r: 0.8 };
const STACK_B: Plan = { x: 38, y: 0, w: 30, d: 22, r: 0.8 };
const DIFFER = [1, 3];
const WALL: Plan = { x: -8, y: -10, w: 84, d: 3, r: 0 };
const CARD: Plan = { x: 26, y: 39, w: 24, d: 19, r: 0.6 };
const SUN: Point3 = [34, -13, 0];
const SUN_R = 12;

const P = fitProjection(
  [
    [-14, -12, -3],
    [78, -12, -3],
    [-14, 62, -3],
    [78, 62, -3],
    [34, -13, 24 + SUN_R]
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

const PLINTH: Plan = { x: -14, y: -12, w: 92, d: 74, r: 1.5 };
const plinth = slab(PLINTH, -3, 3, { tone: "lo" }, 0.6) + lineSvg(planOutline(insetPlan(PLINTH, 3), 0, P, 2), { tone: "faint" });
const wall: Drawn = { box: box(WALL, 0, 10), svg: slab(WALL, 0, 10, { tone: "mid" }, 0) };

/** One ledger row: a thin slab with a seam and a short rule on top. */
function row(plan: Plan, z: number, lift: number, kind: "calm" | "lifted"): Drawn {
  const p: Plan = { ...plan, y: plan.y + lift * 8 };
  const top = z + ROW_H;
  const rule = lineSvg(lineOnTop([p.x + 4, p.y + p.d / 2], [p.x + p.w - 8, p.y + p.d / 2], top, P), { tone: kind === "lifted" ? "hi" : "lo" });
  const svg = solidSvg(slabOf(p, z, ROW_H, P, 2, 0.25), { tone: kind === "lifted" ? "hi" : "mid", inner: lineSvg(sideSeam(p, z + ROW_H / 2, P, 2), { tone: "faint" }) }) + rule;
  return { box: [p.x, p.y, z, p.x + p.w, p.y + p.d, top], svg };
}

/** The sweep: a lit outline that rises through both stacks. */
function sweep(z: number, a: number) {
  const grow = (plan: Plan): Plan => ({ x: plan.x - 1.2, y: plan.y - 1.2, w: plan.w + 2.4, d: plan.d + 2.4, r: 1 });
  const rail = lineSvg(pathOf([at([-3, -3, 0]), at([-3, -3, ROWS * ROW_STEP + 1])]), { tone: "faint" }) + lineSvg(pathOf([at([71, -3, 0]), at([71, -3, ROWS * ROW_STEP + 1])]), { tone: "faint" });
  const link = lineSvg(lineOnTop([31.2, 11], [36.8, 11], z, P), { tone: "lit", dotted: true });
  return fade(rail + lineSvg(planOutline(grow(STACK_A), z, P, 2) + planOutline(grow(STACK_B), z, P, 2), { tone: "lit" }) + link, a);
}

function card(rise: number, a: number): Drawn {
  const z = rise * 12;
  const rules: string[] = [];
  for (let i = 0; i < 5; i++) rules.push(lineOnTop([CARD.x + 3, CARD.y + 4 + i * 4.4], [CARD.x + CARD.w - (i === 4 ? 9 : 3), CARD.y + 4 + i * 4.4], z + 1.2, P));
  const ghost = lineSvg(planOutline(CARD, 0, P, 2), { tone: "faint", dashed: true });
  const body = slab(CARD, z, 1.2, { tone: "hi" }, 0.25) + lineSvg(rules.join(""), { tone: "mid" });
  const stem = lineSvg(pathOf([at([CARD.x + CARD.w / 2, CARD.y + CARD.d / 2, 0]), at([CARD.x + CARD.w / 2, CARD.y + CARD.d / 2, z])]), { tone: "faint", dotted: true });
  return { box: [CARD.x, CARD.y, z, CARD.x + CARD.w, CARD.y + CARD.d, z + 1.2], svg: fade(ghost + stem, a) + fade(body, a * clamp(rise * 4)) };
}

function sun(rise: number, a: number) {
  const c: Point3 = [SUN[0], SUN[1], 10 + rise * 13];
  const rays: string[] = [];
  for (let i = 0; i < 12; i++) {
    const ang = (i / 12) * Math.PI * 2;
    const [a0, a1] = [SUN_R + 2.5, SUN_R + 4.5];
    rays.push(pathOf([at([c[0] + a0 * Math.cos(ang), c[1], c[2] + a0 * Math.sin(ang)]), at([c[0] + a1 * Math.cos(ang), c[1], c[2] + a1 * Math.sin(ang)])]));
  }
  return fade(lineSvg(sideRing(c, SUN_R, "y", P, 36), { tone: "hi" }) + lineSvg(sideRing(c, SUN_R * 0.62, "y", P, 28), { tone: "mid" }) + lineSvg(sideRing(c, SUN_R * 0.24, "y", P, 16), { tone: "lit" }) + lineSvg(rays.join(""), { tone: "lo" }), a);
}

export function frame(t: number) {
  const m = master(t);
  const sz = ease((t - 1.2) / 4) * (ROWS * ROW_STEP + 0.5);
  const sweeping = t > 1.2 && t < 5.6 ? m * (1 - clamp((t - 5) / 0.6)) : 0;
  const items: Drawn[] = [wall];
  for (let i = 0; i < ROWS; i++) {
    const z = i * ROW_STEP;
    items.push(row(STACK_A, z, 0, "calm"));
    const differs = DIFFER.includes(i);
    const lift = differs ? ease((t - 1.2 - (z / (ROWS * ROW_STEP)) * 4 - 0.5) / 0.9) * (1 - ease((t - (LOOP - 1.6)) / 0.8)) : 0;
    items.push(row(STACK_B, z, lift, lift > 0.02 ? "lifted" : "calm"));
  }
  items.push(card(ease((t - 8) / 2), m));
  // A thin red dot on the row that got worse.
  const worse = ease((t - 4.2) / 0.6) * m * (1 - ease((t - (LOOP - 1.6)) / 0.8));
  const [dx, dy] = at([STACK_B.x + 24, STACK_B.y + 8 + 15, 3 * ROW_STEP + ROW_H + 0.8]);
  const dot = worse > 0.02 ? `<circle cx="${dx.toFixed(1)}" cy="${dy.toFixed(1)}" r="1.6" style="fill:var(--anatomy-red);stroke:none" opacity="${worse.toFixed(2)}"/>` : "";
  return plinth + sun(ease((t - 6) / 2.4), m * clamp((t - 5.8) / 1)) + painted(items, P) + sweep(sz, sweeping) + dot;
}
