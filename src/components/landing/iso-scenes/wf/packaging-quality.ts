import { fitProjection, iso, lineOnTop, lineSvg, onTop, planOutline, insetPlan, slabOf, solidSvg, dotsSvg, type Plan, type Point3, type SolidStyle } from "@/lib/iso/iso-kit";
import { painted, type Box, type Drawn } from "@/lib/iso/order";

/*
 * Packaging tracker. Three stations (customer, printer, vendor) sit in a
 * triangle; a task carton travels station to station, gets a lit check mark
 * and settles into the closed tray. World units: x left to right, y front to back.
 */

export const WIDTH = 360;
export const HEIGHT = 240;
export const LOOP = 12;
/** The carton hovering over the closed tray with its check mark drawn. */
export const STILL = 8.3;

const P = fitProjection(
  [
    [-8, -10, -3],
    [104, -10, -3],
    [-8, 62, -3],
    [104, 62, -3],
    [10, 26, 16],
    [84, 26, 16]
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

/* ---------- stations ---------- */

const PLINTH: Plan = { x: -8, y: -10, w: 112, d: 72, r: 1.5 };
const plinth = slab(PLINTH, -3, 3, { tone: "lo" }, 0.6) + lineSvg(planOutline(insetPlan(PLINTH, 3), 0, P, 2), { tone: "faint" });

type Station = { cx: number; cy: number; h: number };
const A: Station = { cx: 10, cy: 26, h: 9 };
const B: Station = { cx: 46, cy: 4, h: 7 };
const C: Station = { cx: 46, cy: 48, h: 9 };
const PAD_H = 1;
const topOf = (s: Station) => PAD_H + s.h;
const padPlan = (s: Station): Plan => ({ x: s.cx - 12, y: s.cy - 12, w: 24, d: 24, r: 1 });
const blockPlan = (s: Station): Plan => ({ x: s.cx - 8, y: s.cy - 8, w: 16, d: 16, r: 0.6 });

function detail(index: number, s: Station) {
  const z = topOf(s);
  const { x, y } = blockPlan(s);
  if (index === 0) return lineSvg(planOutline(insetPlan(blockPlan(s), 3), z, P, 2), { tone: "lo" });
  if (index === 1) return lineSvg(lineOnTop([x + 3, y + 5], [x + 13, y + 5], z, P) + lineOnTop([x + 3, y + 11], [x + 13, y + 11], z, P), { tone: "lo" });
  const dots = [4, 8, 12].flatMap((dx) => [4, 8, 12].map((dy) => at([x + dx, y + dy, z])));
  return dotsSvg(dots, { size: 0.6, tone: "mid" });
}

/** Windows (seconds) in which the carton rests on each station, so the block lights. */
const DWELL: Array<[number, number]> = [[0.3, 1.4], [2.5, 3.7], [4.9, 6.1]];

function station(index: number, s: Station, t: number): Drawn[] {
  const pad = padPlan(s);
  const block = blockPlan(s);
  const [from, to] = DWELL[index];
  const lit = t > from && t < to;
  return [
    { box: box(pad, 0, PAD_H), svg: slab(pad, 0, PAD_H, { tone: "lo" }, 0) },
    { box: box(block, PAD_H, topOf(s)), svg: slab(block, PAD_H, s.h, { tone: "hi" }, 0.3) + detail(index, s) + (lit ? lineSvg(planOutline(block, topOf(s), P, 2), { tone: "lit" }) : "") }
  ];
}

/* ---------- the closed tray ---------- */

const TRAY: Plan = { x: 71, y: 16, w: 26, d: 20, r: 0 };
const WALL = 1.2;
const RIM = 6.6;
const FLOOR = 0.6;
const trayFloor: Drawn = { box: box(TRAY, 0, FLOOR), svg: slab(TRAY, 0, FLOOR, { tone: "lo", flat: true }, 0) };
const wall = (plan: Plan): Drawn => ({ box: box(plan, 0, RIM), svg: slab(plan, 0, RIM, { tone: "mid" }, 0) });
const trayBack = [wall({ x: TRAY.x, y: TRAY.y, w: TRAY.w, d: WALL, r: 0 }), wall({ x: TRAY.x, y: TRAY.y, w: WALL, d: TRAY.d, r: 0 })];
const trayFront = [wall({ x: TRAY.x + TRAY.w - WALL, y: TRAY.y, w: WALL, d: TRAY.d, r: 0 }), wall({ x: TRAY.x, y: TRAY.y + TRAY.d - WALL, w: TRAY.w, d: WALL, r: 0 })];
const T_STOP = { x: 78.5, y: 21.5 };

const routes =
  lineSvg(lineOnTop([A.cx, A.cy], [B.cx, B.cy], 0, P) + lineOnTop([B.cx, B.cy], [C.cx, C.cy], 0, P) + lineOnTop([C.cx, C.cy], [84, 26], 0, P), { tone: "lo", dashed: true }) +
  lineSvg(lineOnTop([A.cx, A.cy], [C.cx, C.cy], 0, P), { tone: "faint", dotted: true });

/* ---------- the task carton ---------- */

const TOKEN = { w: 11, d: 9, h: 6 };

/** Where the carton's base corner is at time t. */
function where(t: number): Point3 {
  const stand = (s: Station): Point3 => [s.cx - TOKEN.w / 2, s.cy - TOKEN.d / 2, topOf(s)];
  const hover: Point3 = [T_STOP.x, T_STOP.y, 10.5];
  const hop = (a: Point3, b: Point3, p: number): Point3 => {
    const e = ease(p);
    return [mix(a[0], b[0], e), mix(a[1], b[1], e), mix(a[2], b[2], e) + 4 * Math.sin(Math.PI * e)];
  };
  if (t < 1.2) return stand(A);
  if (t < 2.6) return hop(stand(A), stand(B), (t - 1.2) / 1.4);
  if (t < 3.6) return stand(B);
  if (t < 5) return hop(stand(B), stand(C), (t - 3.6) / 1.4);
  if (t < 6) return stand(C);
  if (t < 7.5) return hop(stand(C), hover, (t - 6) / 1.5);
  if (t < 8.6) return hover;
  return [hover[0], hover[1], mix(hover[2], FLOOR, ease((t - 8.6) / 0.8))];
}

function token(t: number): Drawn | null {
  const opacity = ease(t / 0.8) * (1 - ease((t - 10.8) / 1));
  if (opacity <= 0) return null;
  const [x, y, z] = where(t);
  const plan: Plan = { x, y, w: TOKEN.w, d: TOKEN.d, r: 0 };
  const top = z + TOKEN.h;
  const tape = lineSvg(lineOnTop([x, y + TOKEN.d / 2], [x + TOKEN.w, y + TOKEN.d / 2], top, P), { tone: "mid" });
  const check = ease((t - 7.7) / 0.6);
  const mark = check > 0.02 ? fade(lineSvg(onTop([[x + 2.4, y + 4.6], [x + 4.6, y + 6.6], [x + 8.6, y + 2]], top, P), { tone: "lit" }), check) : "";
  return { box: [x, y, z, x + TOKEN.w, y + TOKEN.d, top], svg: fade(slab(plan, z, TOKEN.h, { tone: "hi" }, 0.3) + tape + mark, opacity) };
}

export function frame(t: number) {
  const items: Drawn[] = [...station(0, A, t), ...station(1, B, t), ...station(2, C, t), trayFloor, ...trayBack, ...trayFront];
  const carton = token(t);
  if (carton) items.push(carton);
  return plinth + routes + painted(items, P);
}
