import { dotsSvg, fitProjection, insetPlan, lineOnTop, lineSvg, pathOf, planOutline, slabOf, solidSvg, iso, type Plan, type Point3, type SolidStyle } from "@/lib/iso/iso-kit";
import { painted, type Box, type Drawn } from "@/lib/iso/order";

/*
 * Export shipments. A container on a short chassis rolls along a track of 15
 * floor tiles, one per stage. Tiles it has passed light up; at three of them a
 * thin document slab drops onto it (the evidence) before it moves on. At the
 * quay a crane lifts the container away. World units: x along the track.
 */

export const WIDTH = 360;
export const HEIGHT = 200;
export const LOOP = 14;

const TILES = 15;
const TW = 10;
const STEP = 11.5;
const TD = 15;
const CW = 30;
const CD = 10;
const TILE_Z = 1;
const BASE = 3.6;
const CH = 10;
const LAST = (TILES - 1) * STEP + TW / 2;
const STOPS = [3, 7, 11];

const P = fitProjection(
  [
    [-18, -8, 0],
    [196, -8, 0],
    [-18, 24, 0],
    [196, 24, 0],
    [150, 0, 46],
    [190, 20, 46]
  ],
  WIDTH,
  HEIGHT,
  { pad: 8, azimuth: 48, elevation: 32 }
);

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const ease = (v: number) => {
  const t = clamp(v);
  return t * t * (3 - 2 * t);
};
const fade = (svg: string, o: number) => (o >= 0.99 ? svg : o <= 0.01 ? "" : `<g opacity="${o.toFixed(2)}">${svg}</g>`);
const box = ({ x, y, w, d }: Plan, z0: number, z1: number): Box => [x, y, z0, x + w, y + d, z1];
const slab = (plan: Plan, z: number, h: number, style: SolidStyle = {}, bevel = 0.3) => solidSvg(slabOf(plan, z, h, P, 2, bevel), { tone: "mid", ...style });

/** Where the container is along the track, in tiles, as a function of loop progress. */
const KEYS: Array<[number, number]> = [
  [0, 0],
  [0.19, STOPS[0]],
  [0.28, STOPS[0]],
  [0.44, STOPS[1]],
  [0.53, STOPS[1]],
  [0.69, STOPS[2]],
  [0.78, STOPS[2]],
  [0.87, TILES - 1]
];
function tilePos(u: number) {
  for (let i = 1; i < KEYS.length; i++) {
    if (u <= KEYS[i][0]) {
      const [u0, p0] = KEYS[i - 1];
      const [u1, p1] = KEYS[i];
      return p0 + (p1 - p0) * ease((u - u0) / (u1 - u0));
    }
  }
  return TILES - 1;
}

/* ---------- static parts ---------- */

const PAD: Plan = { x: -18, y: -8, w: 214, d: 32, r: 1.5 };
const pad = slab(PAD, -2, 2, { tone: "lo" }, 0.5) + lineSvg(planOutline(insetPlan(PAD, 2.5), 0, P, 2), { tone: "faint" });

const tilePlan = (i: number): Plan => ({ x: i * STEP, y: 0, w: TW, d: TD, r: 0.6 });

const PORTAL_X = 186;
const crane: Drawn[] = [
  { box: [PORTAL_X, -6, 0, PORTAL_X + 4, -2, 44], svg: slab({ x: PORTAL_X, y: -6, w: 4, d: 4, r: 0 }, 0, 44, { tone: "hi" }, 0.3) },
  { box: [PORTAL_X, 17, 0, PORTAL_X + 4, 21, 44], svg: slab({ x: PORTAL_X, y: 17, w: 4, d: 4, r: 0 }, 0, 44, { tone: "hi" }, 0.3) },
  { box: [PORTAL_X, -6, 44, PORTAL_X + 4, 21, 48], svg: slab({ x: PORTAL_X, y: -6, w: 4, d: 27, r: 0 }, 44, 4, { tone: "hi" }, 0.3) },
  { box: [148, 5, 44, PORTAL_X, 9, 48], svg: slab({ x: 148, y: 5, w: PORTAL_X - 148, d: 4, r: 0 }, 44, 4, { tone: "mid" }, 0.3) }
];

/* ---------- moving parts ---------- */

function container(x: number, z: number): Drawn {
  const y = (TD - CD) / 2;
  const chassis: Plan = { x: x - CW / 2 - 2, y: y + 1, w: CW + 4, d: CD - 2, r: 0.3 };
  const body: Plan = { x: x - CW / 2, y, w: CW, d: CD, r: 0 };
  const top = z + BASE + CH;
  const wheels = [x - CW / 2 + 3, x + CW / 2 - 5].map((wx) => iso([wx, y + CD - 1, z + 1], P));
  return {
    box: [x - CW / 2 - 2, y, z, x + CW / 2 + 2, y + CD, top],
    svg:
      slab(chassis, z + 1.4, 1.6, { tone: "mid" }, 0.2) +
      dotsSvg(wheels, { size: 1.5, tone: "hi" }) +
      solidSvg(slabOf(body, z + BASE, CH, P, 2, 0.4), { tone: "hi", inner: lineSvg(planOutline(insetPlan(body, 1.5), top, P, 2), { tone: "faint" }) }) +
      lineSvg(pathOf([iso([x - CW / 2 + 2, y + CD, z + BASE + 1.5], P), iso([x + CW / 2 - 2, y + CD, z + BASE + 1.5], P)]), { tone: "faint" }) +
      lineSvg(pathOf([iso([x - CW / 2 + 2, y + CD, z + BASE + CH - 1.5], P), iso([x + CW / 2 - 2, y + CD, z + BASE + CH - 1.5], P)]), { tone: "faint" })
  };
}

function doc(x: number, z: number, lit: boolean): Drawn {
  const plan: Plan = { x: x - 5, y: TD / 2 - 3.5, w: 10, d: 7, r: 0.3 };
  const line = lineOnTop([x - 3, TD / 2 - 0.8], [x + 2, TD / 2 - 0.8], z + 0.8, P);
  return { box: box(plan, z, z + 0.8), svg: slab(plan, z, 0.8, { tone: "hi", lit }, 0) + lineSvg(line, { tone: "lo" }) };
}

export function frame(t: number) {
  const u = (t % LOOP) / LOOP;
  const pos = tilePos(u);
  const x = pos * STEP + TW / 2;
  const lift = ease((u - 0.88) / 0.1);
  const alive = Math.min(clamp(u / 0.05), 1 - clamp((u - 0.9) / 0.09));
  const resetFade = 1 - clamp((u - 0.9) / 0.09);

  const items: Drawn[] = [...crane];
  for (let i = 0; i < TILES; i++) {
    const plan = tilePlan(i);
    const passed = ease((pos - i + 0.1) / 0.5) * resetFade;
    const mark = STOPS.includes(i) ? lineSvg(planOutline(insetPlan(plan, 2), TILE_Z, P, 2), { tone: "mid" }) : "";
    items.push({
      box: box(plan, 0, TILE_Z),
      svg: slab(plan, 0, TILE_Z, { tone: "mid", flat: false }, 0.2) + mark + fade(slab(plan, 0, TILE_Z, { tone: "hi" }, 0.2), passed)
    });
  }

  const z = TILE_Z + lift * 22;
  const cdraw = container(x, z);
  items.push({ ...cdraw, svg: fade(cdraw.svg, alive) });

  // Documents: each drops from above onto the container at its stop and rides along.
  const hold = [0.19, 0.44, 0.69];
  STOPS.forEach((_, k) => {
    const drop = ease((u - hold[k] - 0.005) / 0.05);
    if (u < hold[k]) return;
    const stackTop = z + BASE + CH + k * 1.1;
    const dz = stackTop + (1 - drop) * 20;
    const o = Math.min(clamp(drop * 3), alive);
    const d = doc(x + (k - 1) * 8, dz, drop < 1);
    items.push({ box: d.box, svg: fade(d.svg, o) });
  });

  // Spreader hangs from the trolley; it comes down on the container at the quay.
  const down = ease((u - 0.76) / 0.1);
  const sz = 46 - 4 - down * (46 - 4 - (TILE_Z + BASE + CH + 4)) + lift * 22;
  const sx = LAST;
  const sp: Plan = { x: sx - 8, y: 2.5, w: 16, d: 10, r: 0.4 };
  items.push({
    box: box(sp, sz, sz + 2.2),
    svg: slab(sp, sz, 2.2, { tone: "hi" }, 0.3) + lineSvg(pathOf([iso([sx - 6, 3, sz + 2.2], P), iso([sx - 6, 3, 44], P)]) + pathOf([iso([sx + 6, 11, sz + 2.2], P), iso([sx + 6, 11, 44], P)]), { tone: "mid" })
  });
  const trolley: Plan = { x: sx - 4, y: 5.5, w: 8, d: 4, r: 0.3 };
  items.push({ box: box(trolley, 48, 50), svg: slab(trolley, 48, 2, { tone: "hi" }, 0.2) });

  return pad + painted(items, P);
}

/** The container paused at the second stop with two documents on board. */
export const STILL = 7.6;
