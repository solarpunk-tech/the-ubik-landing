import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Link } from "@/lib/locale-link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowCounterClockwiseIcon, ArrowLeftIcon, ArrowRightIcon, CheckCircleIcon, WarningCircleIcon } from "@phosphor-icons/react";
import { cn } from "@/lib/utils";
import { LoopViz, type LoopVizSpec } from "./LoopViz";
import { AppIcon, WorkflowPanel, smooth, type Actor, type PanelFlow } from "./WorkflowPanels";

/**
 * The workflow wall: one workflow fills the width at the front, the rest stand behind it with
 * only their top edges showing, and every edge brings its card forward. Next and previous
 * (buttons, arrow keys, a sideways swipe) drop the front card down and out and raise the next.
 *
 * The front card is a small working prototype of the workflow, not an animation of it. Each
 * workflow has its own five steps: ubik's agents notice, link and act within limits the team set,
 * then one thing is flagged to a person (a rule ubik suggests, to accept or dismiss) and it learns.
 * The steps play on their own while the card is on screen; clicking a step, Accept or Dismiss takes over, and
 * the outcome figure, the picture on the left and the surface on the right all follow the step.
 * On the right the surface grows from the middle: the first thing ubik noticed sits centred, and
 * each new piece lands below and lifts the earlier ones up. On phones it opens on the last step,
 * so the whole story reads at once, and every step is still a tap away.
 */
export type DecisionFlowCopy = PanelFlow;

export type WorkflowStackItem = {
  key: string;
  href: string;
  title: string;
  stage: string;
  headline: string;
  cta: string;
  outcome: { label: string; before: string; after: string; worse: string };
  steps: { name: string; by: Actor; app: string }[];
  viz: LoopVizSpec;
  flow: DecisionFlowCopy;
  onOpen?: () => void;
};

export type WorkflowStackLabels = {
  viewAll: string;
  spine: Record<string, string>;
  stepsAria: string;
  learned: string;
  replay: string;
  acted?: string;
  flagged?: string;
  rule?: string;
  accept?: string;
  dismiss?: string;
  accepted?: string;
  dismissed?: string;
  agents?: string;
};

const BEHIND = 3; // cards whose edges show above the front one
const SWIPE = 48;
const ROUTE_STEP = 180; // px of route between two stops on the spine
const STEPS = 5; // noticed, linked, acted, flagged, learned
const STEP_MS = 1500;
/** Plays the steps while the stage is on screen, until someone clicks; then it is theirs. */
function useStep(activeKey: string) {
  const reduce = Boolean(useReducedMotion());
  const ref = useRef<HTMLDivElement>(null);
  const [narrow, setNarrow] = useState(false);
  const [step, setStep] = useState(0);
  const [auto, setAuto] = useState(true);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const query = window.matchMedia("(max-width: 900px)");
    const update = () => setNarrow(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: 0.3 });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const still = reduce || narrow;
  useEffect(() => {
    setStep(still ? STEPS - 1 : 0);
    setAuto(!still);
  }, [activeKey, still]);

  useEffect(() => {
    if (!auto || !visible || step >= STEPS - 1) return;
    const timer = window.setTimeout(() => setStep(step + 1), step === 0 ? STEP_MS + 400 : STEP_MS);
    return () => window.clearTimeout(timer);
  }, [step, auto, visible]);

  const choose = (next: number) => {
    setAuto(false);
    setStep(Math.max(0, Math.min(STEPS - 1, next)));
  };
  const replay = () => {
    setStep(0);
    setAuto(true);
  };
  return { ref, step, choose, replay };
}

export function WorkflowStack({
  items,
  heading,
  label,
  labels,
  viewAllHref
}: {
  items: WorkflowStackItem[];
  heading: ReactNode;
  label: string;
  labels: WorkflowStackLabels;
  viewAllHref: string;
}) {
  const [active, setActive] = useState(0);
  const [direction, setDirection] = useState<1 | -1>(1);
  const count = items.length;
  const pointer = useRef<{ x: number; y: number; id: number } | null>(null);
  const play = useStep(items[active]?.key ?? "");
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const go = (next: number, dir: 1 | -1) => {
    setDirection(dir);
    setActive(((next % count) + count) % count);
  };
  const move = (dir: 1 | -1) => go(active + dir, dir);

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.target !== event.currentTarget) return;
    if (event.key === "ArrowRight") { event.preventDefault(); move(1); }
    if (event.key === "ArrowLeft") { event.preventDefault(); move(-1); }
  };

  // On wide screens the arrows sit beside the title; on phones they move under the stack, since
  // the card edges at the top already move it.
  const stepper = (where: "head" | "foot") => (
    <div className={cn("wf-stack-controls", `is-${where}`)}>
      <span className="wf-stack-count tabular-nums" aria-live={where === "head" ? "polite" : undefined}>
        {String(active + 1).padStart(2, "0")} / {String(count).padStart(2, "0")}
      </span>
      <button type="button" className="parallax-rail-step" aria-label="Previous workflow" onClick={() => move(-1)}>
        <ArrowLeftIcon aria-hidden />
      </button>
      <button type="button" className="parallax-rail-step" aria-label="Next workflow" onClick={() => move(1)}>
        <ArrowRightIcon aria-hidden />
      </button>
    </div>
  );
  const controls = stepper("head");

  return (
    <div className="wf-stack">
      <div className="wf-stack-head container-page">
        {heading}
        {controls}
      </div>

      <div
        ref={play.ref}
        className="wf-stack-stage"
        role="group"
        aria-roledescription="carousel"
        aria-label={`${label}. Use the arrow keys or swipe to move through the workflows.`}
        tabIndex={0}
        onKeyDown={onKeyDown}
        onPointerDown={(event) => {
          if (event.pointerType === "mouse") return;
          pointer.current = { x: event.clientX, y: event.clientY, id: event.pointerId };
        }}
        onPointerUp={(event) => {
          const start = pointer.current;
          pointer.current = null;
          if (!start || start.id !== event.pointerId) return;
          const dx = event.clientX - start.x;
          const dy = event.clientY - start.y;
          if (Math.abs(dx) > SWIPE && Math.abs(dx) > Math.abs(dy) * 1.4) move(dx < 0 ? 1 : -1);
        }}
        onPointerCancel={() => (pointer.current = null)}
      >
        <Route spine={labels.spine} stage={items[active]?.stage ?? ""} />

        <div className="wf-stack-deck container-page">
          {items.map((item, index) => {
            // An endless loop: the next cards stand behind, wrapping from 08 back to 01.
            const depth = (index - active + count) % count;
            const leaving = depth === count - 1 && direction === 1;
            const front = depth === 0;
            const visible = depth <= BEHIND;
            const style = { "--d": Math.min(depth, BEHIND + 1), zIndex: front ? 30 : leaving ? 40 : 30 - depth } as CSSProperties;
            return (
              <article
                key={item.key}
                className="wf-card"
                data-depth={front ? "front" : visible ? "behind" : "hidden"}
                data-leaving={leaving ? "true" : undefined}
                data-far={depth === BEHIND ? "true" : undefined}
                style={style}
                aria-roledescription="slide"
                aria-label={`${index + 1} of ${count}: ${item.title}`}
              >
                {/* The edge is the one part of a card behind that stays live: it brings the card forward. */}
                <button
                  type="button"
                  className="wf-card-edge"
                  tabIndex={front || !visible ? -1 : 0}
                  aria-label={front ? undefined : `Show ${item.title}`}
                  onClick={() => !front && go(index, 1)}
                >
                  <span className="tabular-nums text-muted-foreground">{String(index + 1).padStart(2, "0")}</span>
                  <span className="font-semibold text-foreground">{item.title}</span>
                  <span className="wf-card-lever">{labels.spine[item.stage]}</span>
                </button>

                {front ? <CardBody item={item} labels={labels} play={play} /> : <div className="wf-card-body" aria-hidden />}
              </article>
            );
          })}
          {/* Unseen copies of every card at its tallest step set the deck's height, so the front card
              keeps one size as you move through the workflows (wide screens only). */}
          {mounted && (
            <div className="wf-card-sizers" aria-hidden ref={(el) => { if (el) el.setAttribute("inert", ""); }}>
              {items.map((item) => (
                <div key={item.key} className="wf-card wf-card-sizer">
                  <CardBody item={item} labels={labels} play={sizerPlay} />
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="container-page wf-stack-foot">
          {stepper("foot")}
          <Link to={viewAllHref} className="wf-card-cta group">
            {labels.viewAll}
            <ArrowRightIcon aria-hidden className="transition-transform group-hover:translate-x-1" />
          </Link>
        </div>
      </div>
    </div>
  );
}

type Play = ReturnType<typeof useStep>;
const noop = () => {};
const sizerPlay: Play = { ref: { current: null }, step: STEPS - 1, choose: noop, replay: noop };

function CardBody({ item, labels, play }: { item: WorkflowStackItem; labels: WorkflowStackLabels; play: Play }) {
  const { step, choose, replay: replayPlay } = play;
  const replay = () => {
    setDismissed(false);
    replayPlay();
  };
  // ubik acts on its own within the team's limits, so the outcome is the good one from step 3 on.
  const choice = Math.max(0, item.flow.options.findIndex((o) => o.good));
  const [dismissed, setDismissed] = useState(false);
  const agents = Array.from(new Set(item.steps.filter((s) => s.by.agent).map((s) => s.by.name)));
  const good = true;
  const decided = step >= 2;
  const value = decided ? item.outcome.after : item.outcome.before;
  const tone = decided ? "good" : "now";

  return (
    <div className="wf-card-body">
      <h3 className="wf-card-headline">{item.headline}</h3>
      <div className="wf-card-copy">

        <div className="wf-kpi" data-tone={tone}>
          <RollingValue value={value} />
          <span className="wf-kpi-label">
            {decided ? good ? <CheckCircleIcon weight="fill" aria-hidden /> : <WarningCircleIcon weight="fill" aria-hidden /> : null}
            {item.outcome.label}
          </span>
        </div>

        <div className="relative">
        <span className="wf-steps-replay">
          <button type="button" aria-label={labels.replay} onClick={replay}>
            <ArrowCounterClockwiseIcon weight="bold" aria-hidden />
          </button>
        </span>
        <ol className="wf-steps" aria-label={labels.stepsAria}>
          {item.steps.map((s, i) => (
            <li key={s.name}>
              <button
                type="button"
                className="wf-step"
                data-state={i < step ? "done" : i === step ? "now" : "next"}
                aria-current={i === step ? "step" : undefined}
                onClick={() => choose(i)}
              >
                <span className="wf-step-bar" aria-hidden />
                <span className="wf-step-name">{s.name}</span>
                <span className="wf-actor">
                  <AppIcon app={s.app} className="wf-actor-app" />
                  <span className="wf-actor-name">{s.by.name}</span>
                </span>
              </button>
            </li>
          ))}
        </ol>
        </div>

        <LoopViz spec={item.viz} after={decided && good} step={step} />

        <Link to={item.href} className="wf-card-cta group" onClick={item.onOpen}>
          {item.cta}
          <ArrowRightIcon aria-hidden className="transition-transform group-hover:translate-x-1" />
        </Link>
      </div>

      <WorkflowPanel
        flow={item.flow}
        labels={labels}
        step={step}
        choice={choice}
        agents={agents}
        dismissed={dismissed}
        onDismiss={() => {
          setDismissed(true);
          choose(3);
        }}
        onApprove={() => {
          setDismissed(false);
          choose(4);
        }}
        onStep={choose}
      />
    </div>
  );
}

function RollingValue({ value }: { value: string }) {
  const reduce = useReducedMotion();
  return (
    <span className="wf-kpi-value tabular-nums" aria-live="polite">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={value}
          initial={reduce ? false : { y: "60%", opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={reduce ? undefined : { y: "-60%", opacity: 0, transition: { duration: 0.16 } }}
          transition={smooth}
          className="inline-block"
        >
          {value}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

/**
 * The trade route above the stack is the order-to-cash spine (Sales to Finance, in the order an
 * exporter's ERP runs it). Every stop is labelled; the hero workflows sit at their stop, and the
 * route pans so the front card's stop sits mid-screen above it.
 */
function Route({ spine, stage }: { spine: Record<string, string>; stage: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(1200);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const keys = Object.keys(spine);
  const count = keys.length;
  const active = Math.max(0, keys.indexOf(stage));
  const pad = width;
  const total = pad * 2 + ROUTE_STEP * (count - 1);
  const nodeX = (i: number) => pad + i * ROUTE_STEP;
  const y = (x: number) => 40 + Math.sin(x / 170) * 14;
  const points: string[] = [];
  for (let x = 0; x <= total; x += 24) points.push(`${x},${y(x).toFixed(1)}`);
  const offset = width / 2 - nodeX(active);

  return (
    <div ref={ref} className="wf-route" aria-hidden>
      <svg width={total} height="120" style={{ transform: `translate3d(${offset}px,0,0)` }}>
        <polyline points={points.join(" ")} className="wf-route-line" />
        {keys.map((key, i) => {
          const x = nodeX(i);
          const on = i === active;
          return (
            <g key={key} transform={`translate(${x},${y(x)})`}>
              <rect x={on ? -7 : -4} y={on ? -7 : -4} width={on ? 14 : 8} height={on ? 14 : 8} className={cn("wf-route-node", on && "is-on")} />
              <text y={30} textAnchor="middle" className={cn("wf-route-label", on && "is-on")}>
                {spine[key]}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
