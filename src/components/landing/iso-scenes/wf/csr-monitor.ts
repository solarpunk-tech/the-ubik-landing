import { dotsSvg, fitProjection, iso, lineOnTop, lineSvg, pathOf, planOutline, insetPlan, sideRing, sideSeam, slabOf, solidSvg, type Flat, type Plan, type Point3, type SolidStyle } from "@/lib/iso/iso-kit";
import { painted, type Box, type Drawn } from "@/lib/iso/order";

/*
 * CSR monitor. Four slim source towers at the back send pulses along a shared
 * line to a reading desk. Each source gets a grade bar; the memo on the desk
 * gains lines as pulses arrive. One pulse is rejected at a gate and never
 * reaches the memo. World units: x toward the viewer's right, y left, z up.
 */

export const WIDTH = 360;
export const HEIGHT = 240;
export const LOOP = 13;
export const STILL = 9.6;

const TOWER_Y = [0, 16, 32, 48];
const TOWER_H = [24, 28, 22, 26];
const TOWER_W = 8;
const GRADE = [17, 10, 4, 13];
const EMIT = [1.0, 2.2, 3.4, 4.6];
const REJECT = 2;
const TRAVEL = 2.4;
const BUS_X = 30;
const DESK: Plan = { x: 46, y: 12, w: 36, d: 32, r: 1 };
const DESK_H = 5;
const MEMO: Plan = { x: 54, y: 17, w: 24, d: 22, r: 0.4 };
const Y_MID = 28;
const FLOOR = 0.3;

const P = fitProjection(
  [
    [-6, -6, -3],
    [86, -6, -3],
    [-6, 60, -3],
    [86, 60, -3],
    [0, 0, 32],
    [60, 30, 12]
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

/** Floor route of source i: out along x to the bus, along the bus to the middle, then to the desk. */
const route = (i: number): Flat[] => {
  const y = TOWER_Y[i] + TOWER_W / 2;
  return [[TOWER_W, y], [BUS_X, y], [BUS_X, Y_MID], [DESK.x, Y_MID]];
};
const lengthOf = (r: Flat[]) => r.slice(1).reduce((sum, p, k) => sum + Math.hypot(p[0] - r[k][0], p[1] - r[k][1]), 0);
function pointAt(r: Flat[], s: number): Flat {
  let left = Math.max(0, s);
  for (let k = 1; k < r.length; k++) {
    const seg = Math.hypot(r[k][0] - r[k - 1][0], r[k][1] - r[k - 1][1]);
    if (left <= seg) return [r[k - 1][0] + ((r[k][0] - r[k - 1][0]) * left) / seg, r[k - 1][1] + ((r[k][1] - r[k - 1][1]) * left) / seg];
    left -= seg;
  }
  return r[r.length - 1];
}

const PLINTH: Plan = { x: -6, y: -6, w: 92, d: 66, r: 1.5 };
const plinth = slab(PLINTH, -3, 3, { tone: "lo" }, 0.6) + lineSvg(planOutline(insetPlan(PLINTH, 3), 0, P, 2), { tone: "faint" });
const paths = [0, 1, 2, 3].map((i) => lineSvg(pathOf(route(i).map(([x, y]) => at([x, y, FLOOR]))), { tone: "lo" })).join("");
const desk: Drawn = { box: box(DESK, 0, DESK_H), svg: slab(DESK, 0, DESK_H, { tone: "hi" }, 0.5) + lineSvg(planOutline(insetPlan(DESK, 2), DESK_H, P, 2), { tone: "faint" }) };

function tower(i: number, t: number, m: number): Drawn {
  const plan: Plan = { x: 0, y: TOWER_Y[i], w: TOWER_W, d: TOWER_W, r: 0.4 };
  const h = TOWER_H[i];
  const emitting = t > EMIT[i] - 0.15 && t < EMIT[i] + 0.5;
  const rungs = [0.3, 0.55, 0.8].map((f) => lineOnTop([0.8, TOWER_Y[i] + TOWER_W], [TOWER_W - 0.8, TOWER_Y[i] + TOWER_W], h * f, P));
  void m;
  const svg = solidSvg(slabOf(plan, 0, h, P, 2, 0.4), { tone: "hi", inner: lineSvg(rungs.join(""), { tone: "faint" }) }) + dotsSvg([at([TOWER_W / 2, TOWER_Y[i] + TOWER_W / 2, h + 1.8])], { size: 1, tone: "hi" }) + (emitting ? lineSvg(sideRing([TOWER_W / 2, TOWER_Y[i] + TOWER_W / 2, h + 1.8], 2.6, "x", P, 14), { tone: "lit" }) : "");
  return { box: [0, TOWER_Y[i], 0, TOWER_W, TOWER_Y[i] + TOWER_W, h], svg };
}

function gradeBar(i: number, t: number, m: number): Drawn {
  const grow = ease((t - EMIT[i] - 0.5) / 1.2);
  const h = Math.max(0.01, GRADE[i] * grow);
  const plan: Plan = { x: 13, y: TOWER_Y[i], w: 4, d: 3.4, r: 0 };
  const track = lineSvg(pathOf([at([15, TOWER_Y[i] + 1.7, 0]), at([15, TOWER_Y[i] + 1.7, 18])]), { tone: "faint", dotted: true });
  const bar = h > 0.2 ? slab(plan, 0, h, { tone: "hi" }, 0) : "";
  return { box: [12, TOWER_Y[i], 0, 16, TOWER_Y[i] + 3.4, 18], svg: fade(track + bar, m) };
}

function memo(t: number, m: number): Drawn {
  const arrivals = EMIT.map((e, i) => e + TRAVEL + 0.2).filter((_, i) => i !== REJECT);
  const lines: string[] = [];
  let n = 0;
  arrivals.forEach((a) => {
    for (let k = 0; k < 2; k++) {
      const grow = ease((t - a - k * 0.35) / 0.5);
      if (grow <= 0.02) continue;
      const y = MEMO.y + 3.5 + n * 2.6;
      lines.push(lineOnTop([MEMO.x + 2.5, y], [MEMO.x + 2.5 + (MEMO.w - 5 - (n % 3) * 2.5) * grow, y], DESK_H + 1.5, P));
      n++;
    }
  });
  const first = ease((t - arrivals[0] + 0.6) / 0.6);
  const under = slab({ ...MEMO, x: MEMO.x + 0.8, y: MEMO.y + 0.8 }, DESK_H, 0.6, { tone: "mid" }, 0.15);
  const sheet = slab(MEMO, DESK_H + 0.6, 0.9, { tone: "hi" }, 0.2) + lineSvg(lines.join(""), { tone: "hi" });
  return { box: [MEMO.x, MEMO.y, DESK_H, MEMO.x + MEMO.w, MEMO.y + MEMO.d, DESK_H + 1.6], svg: fade(under + sheet, first * m) };
}

export function frame(t: number) {
  const m = master(t);
  const items: Drawn[] = [desk];
  for (let i = 0; i < 4; i++) items.push(tower(i, t, m), gradeBar(i, t, m));
  items.push(memo(t, m));
  let live = "";
  for (let i = 0; i < 4; i++) {
    const r = route(i);
    const total = lengthOf(r);
    const age = (t - EMIT[i]) / TRAVEL;
    if (age < 0) continue;
    const gate = TOWER_W + 17;
    const rejected = i === REJECT;
    const s = rejected ? Math.min(age * total, gate) : age * total;
    const alpha = rejected ? 1 - ease((age * total - gate + 1) / 4) : 1 - clamp((age - 1) / 0.2);
    const dots = [0, 1, 2, 3, 4].map((k): [number, number, number] => {
      const [x, y] = pointAt(r, s - k * 2.6);
      const [sx, sy] = at([x, y, FLOOR + 1.2]);
      return [sx, sy, Math.max(0, alpha) * (1 - k * 0.22) * m];
    });
    if (alpha > 0.02 && age <= 1.25) live += dotsSvg(dots, { size: 2, tone: "hi" });
    if (rejected && age * total > gate - 1) {
      const y = TOWER_Y[i] + TOWER_W / 2;
      const a = ease((age * total - gate + 1) / 2) * m;
      const cross = lineSvg(pathOf([at([gate + 2, y - 2.6, FLOOR + 0.5]), at([gate + 2, y + 2.6, FLOOR + 0.5])]), { tone: "red" }) + lineSvg(pathOf([at([gate + 4.6, y - 2.6, FLOOR + 0.5]), at([gate + 4.6, y + 2.6, FLOOR + 0.5])]), { tone: "red" });
      live += fade(cross, a);
    }
  }
  return plinth + fade(paths, m) + painted(items, P) + live;
}
