import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "@/lib/locale-link";
import { ArrowLeftIcon, ArrowRightIcon } from "@phosphor-icons/react";
import { cn } from "@/lib/utils";

/**
 * An endless strip of cards. Drag it, swipe it, scroll it sideways on a trackpad, or focus it
 * and use the arrow keys: it glides to a stop, and the content inside each frame drifts against
 * the motion, so the strip reads as depth rather than a flat scroll.
 *
 * Adapted from ObsidianUI's parallax slider to ubik-design: card radius and soft shadow (§1, §6),
 * --ease-out, no hover-only captions (the workflow name is the point, so it always shows), and
 * vertical wheel left to the page so a long landing page never gets stuck on it.
 */
export type ParallaxRailItem = {
  key: string;
  href: string;
  title: string;
  summary: string;
  cta: string;
  frame: ReactNode;
  onOpen?: () => void;
};

const LERP = 0.085;
const MOUSE_DRAG = 1.6;
const TOUCH_DRAG = 1.25;
const DRAG_THRESHOLD = 5;
const SETTLE_MS = 200;
const DRIFT = 0.07;
// Copies of the sequence: one before the readable copy so the track wraps without a jump.
const LEAD_COPIES = 1;
const MIN_COPIES = 3;

export function ParallaxRail({ items, label, heading, className }: { items: ParallaxRailItem[]; label: string; heading?: ReactNode; className?: string }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const controlsRef = useRef<{ step: (dir: 1 | -1) => void } | null>(null);
  const positionRef = useRef<number | null>(null);
  const [copies, setCopies] = useState(MIN_COPIES);
  const count = items.length;

  useEffect(() => {
    const root = rootRef.current;
    const viewport = viewportRef.current;
    const track = trackRef.current;
    if (!root || !viewport || !track || count === 0) return;

    const slides = Array.from(track.children) as HTMLElement[];
    const layers = slides.map((slide) => slide.querySelector<HTMLElement>("[data-rail-drift]"));
    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const state = {
      current: 0, target: 0, inset: 0, width: 0, slideWidth: 0, offset: 0, pitch: 0, sequence: 0, room: 0,
      lastInput: 0, moving: false, frame: 0, pointer: null as number | null, pointerX: 0, pointerY: 0,
      dragDistance: 0, dragged: false, axis: null as "x" | "y" | null, reduce: motionQuery.matches
    };
    let releaseTimer = 0;

    const setMoving = (moving: boolean) => {
      if (moving === state.moving) return;
      state.moving = moving;
      root.dataset.moving = String(moving);
    };

    // Keeps the visible window inside the copies, so the strip never runs out.
    const wrap = () => {
      if (!state.sequence) return;
      const high = -state.sequence * LEAD_COPIES + state.inset;
      while (state.current > high) { state.current -= state.sequence; state.target -= state.sequence; }
      while (state.current < high - state.sequence) { state.current += state.sequence; state.target += state.sequence; }
    };

    const paintLayer = (index: number) => {
      const layer = layers[index];
      if (!layer) return;
      const distance = state.current + state.offset + index * state.pitch + state.slideWidth / 2 - state.width / 2;
      if (Math.abs(distance) > state.width / 2 + state.slideWidth * 2) return;
      const drift = state.reduce ? 0 : Math.max(-state.room, Math.min(state.room, distance * -DRIFT));
      layer.style.transform = `translate3d(${drift}px, 0, 0)`;
    };

    const paint = () => {
      track.style.transform = `translate3d(${state.current}px, 0, 0)`;
      for (let index = 0; index < layers.length; index++) paintLayer(index);
    };

    const step = () => {
      state.frame = 0;
      const delta = (state.target - state.current) * (state.reduce ? 1 : LERP);
      state.current = Math.abs(state.target - state.current - delta) < 0.05 ? state.target : state.current + delta;
      wrap();
      const recent = performance.now() - state.lastInput < SETTLE_MS;
      setMoving(state.dragged || Math.abs(delta) >= 0.1 || recent);
      paint();
      if (state.current !== state.target || recent || state.dragged || state.pointer !== null) {
        state.frame = requestAnimationFrame(step);
      } else {
        setMoving(false);
      }
    };

    const tick = () => {
      if (!state.frame) state.frame = requestAnimationFrame(step);
    };

    const nudge = (amount: number) => {
      state.target += amount;
      state.lastInput = performance.now();
      tick();
    };

    // Snaps the target to the nearest card edge, so a button press always lands a card flush.
    const snapBy = (dir: 1 | -1) => {
      const base = Math.round(state.target / state.pitch) * state.pitch;
      state.target = base - dir * state.pitch;
      state.lastInput = performance.now();
      tick();
    };
    controlsRef.current = { step: snapBy };

    const measure = () => {
      const previousPitch = state.pitch;
      state.width = viewport.clientWidth;
      state.slideWidth = slides[0].offsetWidth;
      state.offset = slides[0].offsetLeft;
      state.pitch = slides.length > 1 ? slides[1].offsetLeft - slides[0].offsetLeft : state.slideWidth;
      state.sequence = state.pitch * count;
      const firstLayer = layers[0];
      state.room = firstLayer?.parentElement ? (firstLayer.offsetWidth - firstLayer.parentElement.offsetWidth) / 2 : 0;
      if (!state.sequence) return;
      if (previousPitch) {
        state.current *= state.pitch / previousPitch;
        state.target *= state.pitch / previousPitch;
      } else {
        // First load lines the readable copy up with the page column, not the window edge.
        const head = root.querySelector<HTMLElement>(".parallax-rail-head");
        state.inset = head ? Math.max(0, head.offsetLeft + parseFloat(getComputedStyle(head).paddingLeft) - state.offset) : 0;
        state.current = state.target =
          positionRef.current !== null ? positionRef.current * state.pitch : -count * LEAD_COPIES * state.pitch + state.inset;
      }
      const needed = Math.max(MIN_COPIES, LEAD_COPIES + 2 + Math.ceil(state.width / state.sequence));
      if (needed > copies) setCopies(needed);
      wrap();
      paint();
    };

    // Sideways trackpad swipes move the strip; vertical wheel stays with the page.
    const onWheel = (event: WheelEvent) => {
      if (Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return;
      event.preventDefault();
      const unit = event.deltaMode === 1 ? 16 : 1;
      nudge(-Math.max(-150, Math.min(150, event.deltaX * unit * 1.5)));
    };

    const onPointerDown = (event: PointerEvent) => {
      if (event.button !== 0 || state.pointer !== null) return;
      window.clearTimeout(releaseTimer);
      state.pointer = event.pointerId;
      state.pointerX = event.clientX;
      state.pointerY = event.clientY;
      state.dragDistance = 0;
      state.dragged = false;
      state.axis = event.pointerType === "mouse" ? "x" : null;
      state.lastInput = performance.now();
    };

    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerId !== state.pointer) return;
      // On touch, the first few pixels decide whether this is a page scroll or a strip drag.
      if (state.axis === null) {
        const dx = Math.abs(event.clientX - state.pointerX);
        const dy = Math.abs(event.clientY - state.pointerY);
        if (dx < 6 && dy < 6) return;
        state.axis = dx > dy ? "x" : "y";
      }
      if (state.axis === "y") return;
      const delta = (event.clientX - state.pointerX) * (event.pointerType === "mouse" ? MOUSE_DRAG : TOUCH_DRAG);
      state.pointerX = event.clientX;
      state.dragDistance += Math.abs(delta);
      if (!state.dragged && state.dragDistance > DRAG_THRESHOLD) {
        state.dragged = true;
        root.dataset.dragging = "true";
      }
      nudge(delta);
    };

    const onPointerUp = (event: PointerEvent) => {
      if (event.pointerId !== state.pointer) return;
      state.pointer = null;
      root.dataset.dragging = "false";
      if (!state.dragged) return;
      // Keeps the click that ends a drag from opening a card.
      releaseTimer = window.setTimeout(() => {
        state.dragged = false;
        tick();
      }, 100);
    };

    const onClick = (event: MouseEvent) => {
      if (!state.dragged) return;
      event.preventDefault();
      event.stopPropagation();
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      event.preventDefault();
      snapBy(event.key === "ArrowLeft" ? -1 : 1);
    };

    const onFocusIn = (event: FocusEvent) => {
      viewport.scrollLeft = 0;
      const slide = (event.target as HTMLElement).closest<HTMLElement>("[data-rail-slide]");
      const index = slide ? slides.indexOf(slide) : -1;
      if (index < 0) return;
      state.target = state.width / 2 - (state.offset + index * state.pitch + state.slideWidth / 2);
      state.lastInput = performance.now();
      tick();
    };

    const onMotionChange = () => {
      state.reduce = motionQuery.matches;
      paint();
    };

    const resizeObserver = new ResizeObserver(measure);
    resizeObserver.observe(viewport);
    viewport.addEventListener("wheel", onWheel, { passive: false });
    viewport.addEventListener("pointerdown", onPointerDown);
    viewport.addEventListener("click", onClick, true);
    viewport.addEventListener("keydown", onKeyDown);
    viewport.addEventListener("focusin", onFocusIn);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerUp);
    motionQuery.addEventListener("change", onMotionChange);

    return () => {
      if (state.pitch) positionRef.current = state.current / state.pitch;
      controlsRef.current = null;
      cancelAnimationFrame(state.frame);
      window.clearTimeout(releaseTimer);
      resizeObserver.disconnect();
      viewport.removeEventListener("wheel", onWheel);
      viewport.removeEventListener("pointerdown", onPointerDown);
      viewport.removeEventListener("click", onClick, true);
      viewport.removeEventListener("keydown", onKeyDown);
      viewport.removeEventListener("focusin", onFocusIn);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);
      motionQuery.removeEventListener("change", onMotionChange);
    };
  }, [count, copies]);

  return (
    <div ref={rootRef} className={cn("parallax-rail", className)} data-moving="false">
      <div className="parallax-rail-head container-page">
        {heading}
        <div className="parallax-rail-controls">
        <button type="button" className="parallax-rail-step" aria-label="Previous workflow" onClick={() => controlsRef.current?.step(-1)}>
          <ArrowLeftIcon aria-hidden />
        </button>
        <button type="button" className="parallax-rail-step" aria-label="Next workflow" onClick={() => controlsRef.current?.step(1)}>
          <ArrowRightIcon aria-hidden />
        </button>
        </div>
      </div>
      <div
        ref={viewportRef}
        className="parallax-rail-viewport"
        role="group"
        aria-roledescription="carousel"
        aria-label={`${label}. Drag, swipe, or use the arrow keys to browse.`}
        tabIndex={0}
      >
        <div ref={trackRef} className="parallax-rail-track">
          {Array.from({ length: copies }, (_, copy) =>
            items.map((item, index) => {
              const readable = copy === LEAD_COPIES;
              return (
                <div
                  key={`${copy}-${item.key}`}
                  data-rail-slide=""
                  className="parallax-rail-slide"
                  role={readable ? "group" : undefined}
                  aria-roledescription={readable ? "slide" : undefined}
                  aria-label={readable ? `${index + 1} of ${count}: ${item.title}` : undefined}
                  aria-hidden={readable ? undefined : true}
                >
                  <Link to={item.href} className="parallax-rail-card group" draggable={false} tabIndex={readable ? undefined : -1} onClick={item.onOpen}>
                    <span className="parallax-rail-frame">
                      <span data-rail-drift="" className="parallax-rail-drift">
                        {item.frame}
                      </span>
                    </span>
                    <span className="parallax-rail-body">
                      <span className="parallax-rail-index tabular-nums">{String(index + 1).padStart(2, "0")}</span>
                      <span className="parallax-rail-title">{item.title}</span>
                      <span className="parallax-rail-summary">{item.summary}</span>
                      <span className="parallax-rail-cta">
                        {item.cta}
                        <ArrowRightIcon aria-hidden className="transition-transform group-hover:translate-x-1" />
                      </span>
                    </span>
                  </Link>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
