import { fitProjection, lineOnTop, lineSvg, planOutline, insetPlan, slabOf, solidSvg, type Plan, type SolidStyle } from "@/lib/iso/iso-kit";
import { painted, type Box, type Drawn } from "@/lib/iso/order";

/*
 * Production planning. A low calendar plinth carries eight day tiles; a load
 * block sits on each tile and a progress bar fills along each day in turn.
 * One day falls behind (its bar stops short) and gets a small lit pin.
 * World units: x along a week row, y across the two rows.
 */

export const WIDTH = 360;
export const HEIGHT = 240;
export const LOOP = 12;
/** Every day filled but one, with the pin standing over it. */
export const STILL = 8.4;

const P = fitProjection(
  [
    [-4, -4, -3],
    [85, -4, -3],
    [-4, 38, -3],
    [85, 38, -3],
    [60, 24, 24],
    [4, 4, 14]
  ],
  WIDTH,
  HEIGHT,
  { pad: 12, azimuth: 52, elevation: 32 }
);

const box = ({ x, y, w, d }: Plan, z0: number, z1: number): Box => [x, y, z0, x + w, y + d, z1];
const slab = (plan: Plan, z: number, h: number, style: SolidStyle = {}, bevel = 0.3) => solidSvg(slabOf(plan, z, h, P, 2, bevel), { tone: "mid", ...style });
const clamp = (v: number) => Math.min(1, Math.max(0, v));
const ease = (v: number) => {
  const t = clamp(v);
  return t * t * (3 - 2 * t);
};
const fade = (svg: string, o: number) => (o >= 0.99 ? svg : o <= 0.01 ? "" : `<g opacity="${o.toFixed(2)}">${svg}</g>`);

/* ---------- static parts ---------- */

const PLINTH: Plan = { x: -4, y: -4, w: 89, d: 42, r: 1.5 };
const TILE_TOP = 4.2;
const HEIGHTS = [5, 6, 5, 6, 6, 5, 6, 5];
const LATE = 5;
const LATE_FRACTION = 0.42;

const plinth = slab(PLINTH, -3, 6, { tone: "lo" }, 0.6) + lineSvg(planOutline(insetPlan(PLINTH, 2), 3, P, 2), { tone: "faint" });
const tilePlan = (i: number): Plan => ({ x: (i % 4) * 21, y: Math.floor(i / 4) * 19, w: 18, d: 16, r: 0.5 });
const FILL_W = 14;
const fillOrigin = (i: number) => ({ x: tilePlan(i).x + 2, y: tilePlan(i).y + 9.5 });

const tiles: Drawn[] = Array.from({ length: 8 }, (_, i) => {
  const plan = tilePlan(i);
  const o = fillOrigin(i);
  const track = lineSvg(planOutline({ x: o.x, y: o.y, w: FILL_W, d: 4.5, r: 0 }, TILE_TOP, P, 2), { tone: "lo" });
  return {
    box: box(plan, 3, TILE_TOP),
    svg: slab(plan, 3, TILE_TOP - 3, { tone: "hi" }, 0.2) + track
  };
});
const loads: Drawn[] = Array.from({ length: 8 }, (_, i) => {
  const plan = tilePlan(i);
  const load: Plan = { x: plan.x + 2, y: plan.y + 1.2, w: FILL_W, d: 6.5, r: 0.3 };
  const top = TILE_TOP + HEIGHTS[i];
  return {
    box: box(load, TILE_TOP, top),
    svg: slab(load, TILE_TOP, HEIGHTS[i], { tone: "hi" }, 0.3) + lineSvg(lineOnTop([load.x + 2, load.y + 3.2], [load.x + FILL_W - 2, load.y + 3.2], top, P), { tone: "mid" })
  };
});

/* ---------- moving parts ---------- */

const GROW_AT = (i: number) => 1.2 + i * 0.75;
const GROW_FOR = 0.7;
const CLEAR_FROM = 10.4;

function progress(i: number, t: number): Drawn | null {
  const grown = ease((t - GROW_AT(i)) / GROW_FOR) * (i === LATE ? LATE_FRACTION : 1) * (1 - ease((t - CLEAR_FROM) / 1));
  if (grown < 0.02) return null;
  const o = fillOrigin(i);
  const plan: Plan = { x: o.x, y: o.y, w: Math.max(1, FILL_W * grown), d: 4.5, r: 0 };
  return { box: box(plan, TILE_TOP, TILE_TOP + 2.6), svg: slab(plan, TILE_TOP, 2.6, { tone: "hi" }, 0.2) };
}

function pin(t: number): Drawn | null {
  const start = GROW_AT(LATE) + GROW_FOR + 0.2;
  const o = ease((t - start) / 0.7) * (1 - ease((t - CLEAR_FROM) / 0.7));
  if (o <= 0) return null;
  const plan = tilePlan(LATE);
  const cx = plan.x + 2 + FILL_W / 2;
  const cy = plan.y + 4.4;
  const base = TILE_TOP + HEIGHTS[LATE];
  const bob = Math.sin((t - start) * 2.2) * 0.5 * ease((t - start - 0.7) / 0.5);
  const lift = (1 - ease((t - start) / 0.7)) * 8 + 6 + bob;
  const head: Plan = { x: cx - 2.2, y: cy - 2.2, w: 4.4, d: 4.4, r: 0 };
  const z = base + lift + 5;
  const stem: Plan = { x: cx - 0.4, y: cy - 0.4, w: 0.8, d: 0.8, r: 0 };
  const svg = slab(stem, base, z - base, { tone: "hi" }, 0) + slab(head, z, 4.4, { tone: "hi" }, 0.2) + lineSvg(planOutline(head, z + 4.4, P, 2), { tone: "lit" });
  return { box: [cx - 2.2, cy - 2.2, base, cx + 2.2, cy + 2.2, z + 4.4], svg: fade(svg, o) };
}

export function frame(t: number) {
  const items: Drawn[] = [...tiles, ...loads];
  for (let i = 0; i < 8; i++) {
    const p = progress(i, t);
    if (p) items.push(p);
  }
  const marker = pin(t);
  if (marker) items.push(marker);
  return plinth + painted(items, P);
}
