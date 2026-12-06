import { useMemo, type CSSProperties, type ReactNode } from "react";
import { geoMercator, geoPath } from "d3-geo";
import { feature } from "topojson-client";
import type { GeometryCollection, Topology } from "topojson-specification";
import land110m from "world-atlas/land-110m.json";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { CheckCircleIcon, CheckIcon, ClockIcon, FilePdfIcon, TruckIcon, WarningCircleIcon, XIcon } from "@phosphor-icons/react";
import { cn } from "@/lib/utils";

/**
 * The right half of a workflow card: the surface the work actually happens on, drawn in the
 * shape of that work rather than one template. A quote is a mail thread with a reply being
 * written, credit is a customer ledger, a supplier slip is their spreadsheet, a container is the
 * carrier's event feed, a document pack is two papers side by side, customs is the entry form,
 * free days is a trucking board and a short-pay is the remittance advice.
 *
 * Every surface follows the same five steps (noticed, linked, decision, approved, learned): each
 * part opens in when its step is reached, the surface grows from the middle of the column, and
 * the option a person picks changes what the surface shows before and after they approve.
 */
export type Actor = { name: string; role?: string; agent?: boolean };
export type Option = { label: string; note: string; good: boolean };

export type PanelSpec =
  | {
      kind: "mail";
      subject: string;
      body: string;
      ruler: { min: number; max: number; cost: number; floor: number; ask: number; last: number; prices: number[]; labels: Record<"cost" | "floor" | "ask" | "last" | "ours", string> };
      to: string;
      reply: string;
      prices: string[];
    }
  | { kind: "ledger"; account: string; limitLabel: string; scale: number; limit: number; open: number; order: number; orderLabel: string; paidLabel: string; lateLabel: string; aging: { label: string; amount: number; late?: boolean }[] }
  | { kind: "sheet"; file: string; columns: string[]; customerColumn: string; rows: { cells: string[]; date: string; customer: string; changed?: boolean }[]; was: string; dates: string[] }
  | {
      kind: "feed";
      ref: string;
      carrier: string;
      ports: { name: string; note: string; at: [number, number]; state: "done" | "here" | "ahead" }[];
      path: [number, number][];
      sailed: number;
      alert: { date: string; text: string };
      order: { id: string; note: string; late: string; told: string };
      to: string;
      draft: string;
      quiet: string;
    }
  | { kind: "compare"; docs: [string, string]; icons: [string, string]; rows: { field: string; a: string; b: string; fixed?: string }[] }
  | { kind: "entry"; title: string; fields: { label: string; value: string }[]; rateLabel: string; rates: string[]; depositLabel: string; deposits: string[]; reference: string; referenceNote: string }
  | {
      kind: "slots";
      box: string;
      terminal: string;
      status: string;
      clock: string;
      clockLabel: string;
      days: string[];
      month: string;
      free: number;
      today: number;
      freeLabel: string;
      chargeLabel: string;
      slots: { carrier: string; time: string; day: number; option: number }[];
    }
  | { kind: "remit"; header: string; billedLabel: string; billed: string; paidLabel: string; paid: string; lines: { label: string; amount: string; proof: string; holds: boolean }[]; results: string[] };

export type PanelFlow = {
  app: string;
  from: Actor;
  signal: string;
  question: string;
  options: Option[];
  decider: Actor;
  learned: string;
  action: string;
  done: string;
  panel: PanelSpec;
};

export type PanelLabels = { learned: string };

export const smooth = { type: "spring", duration: 0.45, bounce: 0 } as const;

export const appLogo: Record<string, string> = {
  gmail: "/logos/gmail.svg",
  outlook: "/logos/outlook.svg",
  excel: "/logos/excel.svg",
  sheets: "/logos/google-sheets.svg",
  zoho: "/logos/zoho.png",
  pdf: "/logos/pdf.svg",
  whatsapp: "/logos/whatsapp.svg",
  slack: "/logos/slack.svg",
  bc: "/logos/business-central.png",
  cma: "/logos/cma-cgm.png",
  odoo: "/logos/odoo.png",
  sap: "/logos/sap.png",
  powerbi: "/logos/powerbi.png",
  ubik: "/logos/ubik-app-icon.png"
};

export const AppIcon = ({ app, className }: { app: string; className?: string }) => <img src={appLogo[app] ?? appLogo.ubik} alt="" className={cn("wp-app", className)} />;

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

/** A person or an agent: initials in a circle for people, the blue square for ubik's agents. */
export function Avatar({ actor, size = "sm" }: { actor: Actor; size?: "sm" | "md" }) {
  return (
    <span className={cn("wf-avatar", actor.agent ? "is-agent" : "is-person", size === "md" && "is-md")} aria-hidden>
      {actor.agent ? null : initials(actor.name)}
    </span>
  );
}

/** A contact card that opens on hover or focus: who they are and what they own. */
export function PersonCard({ actor, children }: { actor: Actor; children: ReactNode }) {
  return (
    <span className="wf-hover" tabIndex={0}>
      {children}
      <span className="wf-hover-card" role="tooltip">
        <Avatar actor={actor} size="md" />
        <span>
          <strong>{actor.name}</strong>
          {actor.role ? <span>{actor.role}</span> : null}
        </span>
      </span>
    </span>
  );
}

/** One part of a surface: it opens (height and fade) once its step is reached. */
function Part({ at, step, children, className }: { at: number; step: number; children: ReactNode; className?: string }) {
  const reduce = useReducedMotion();
  return (
    <AnimatePresence initial={false}>
      {step >= at ? (
        <motion.div
          key="part"
          initial={reduce ? false : { opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          exit={reduce ? undefined : { opacity: 0, height: 0, transition: { duration: 0.16 } }}
          transition={reduce ? { duration: 0 } : smooth}
          className="wp-part"
        >
          <div className={className}>{children}</div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}

const Mark = ({ good }: { good: boolean }) => (good ? <CheckCircleIcon weight="fill" aria-hidden /> : <WarningCircleIcon weight="fill" aria-hidden />);

/** The options, drawn three ways so each surface keeps its own shape: chips, tiles or rows. */
function Choice({ flow, choice, onChoose, variant, hideNotes }: { flow: PanelFlow; choice: number; onChoose: (i: number) => void; variant: "chips" | "tiles" | "rows"; hideNotes?: boolean }) {
  return (
    <div className={cn("wp-choice", `is-${variant}`)} role="radiogroup" aria-label={flow.question}>
      {flow.options.map((option, i) => {
        const on = i === choice;
        return (
          <button key={option.label} type="button" role="radio" aria-checked={on} className="wp-option" data-chosen={on ? "true" : undefined} onClick={() => onChoose(i)}>
            <span className="df-radio" aria-hidden />
            <span className="wp-option-label">{option.label}</span>
            {hideNotes ? null : (
              <span className={cn("df-impact", option.good ? "is-good" : "is-bad")}>
                <Mark good={option.good} />
                {option.note}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

/** Who decides, and the one button that does it; once done, what was done. */
function Approve({ flow, step, choice, onApprove }: { flow: PanelFlow; step: number; choice: number; onApprove: () => void }) {
  const reduce = useReducedMotion();
  const option = flow.options[choice];
  const good = option?.good ?? true;
  return (
    <div className="wp-approve">
      <PersonCard actor={flow.decider}>
        <span className="df-person">
          <Avatar actor={flow.decider} />
          <span>
            <strong>{flow.decider.name}</strong>
            <span>{flow.decider.role}</span>
          </span>
        </span>
      </PersonCard>
      <AnimatePresence mode="popLayout" initial={false}>
        {step >= 3 ? (
          <motion.span key="done" className={cn("df-approved", !good && "is-bad")} initial={reduce ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={smooth}>
            <Mark good={good} />
            {good ? flow.done : `${flow.done}: ${option?.note.toLowerCase()}`}
          </motion.span>
        ) : (
          <motion.button key="go" type="button" className="df-btn is-primary" onClick={onApprove} exit={reduce ? undefined : { opacity: 0, scale: 0.96, transition: { duration: 0.14 } }}>
            {flow.action}
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
}

function Learned({ flow, labels, step, onStep }: { flow: PanelFlow; labels: PanelLabels; step: number; onStep: (i: number) => void }) {
  return (
    <Part at={4} step={step}>
      <button type="button" className="wp-learned" onClick={() => onStep(4)}>
        <i className="df-mark" aria-hidden />
        <span>
          <strong>{labels.learned}.</strong> {flow.learned}
        </span>
      </button>
    </Part>
  );
}

type PanelProps = {
  flow: PanelFlow;
  labels: PanelLabels;
  step: number;
  choice: number;
  onChoose: (i: number) => void;
  onApprove: () => void;
  onStep: (i: number) => void;
};

export function WorkflowPanel(props: PanelProps) {
  const { flow } = props;
  const body = (() => {
    switch (flow.panel.kind) {
      case "mail": return <MailPanel {...props} spec={flow.panel} />;
      case "ledger": return <LedgerPanel {...props} spec={flow.panel} />;
      case "sheet": return <SheetPanel {...props} spec={flow.panel} />;
      case "feed": return <FeedPanel {...props} spec={flow.panel} />;
      case "compare": return <ComparePanel {...props} spec={flow.panel} />;
      case "entry": return <EntryPanel {...props} spec={flow.panel} />;
      case "slots": return <SlotsPanel {...props} spec={flow.panel} />;
      case "remit": return <RemitPanel {...props} spec={flow.panel} />;
    }
  })();
  return (
    <div className="df" aria-live="polite">
      {body}
    </div>
  );
}

type Of<K extends PanelSpec["kind"]> = PanelProps & { spec: Extract<PanelSpec, { kind: K }> };

const decided = (step: number) => step >= 3;
const goodChoice = (flow: PanelFlow, choice: number) => flow.options[choice]?.good ?? true;

/* 1. Quotes: the buyer's mail, the cost under it, and the reply being written with the price in it. */
function MailPanel({ flow, labels, step, choice, onChoose, onApprove, onStep, spec }: Of<"mail">) {
  const [before, after] = spec.reply.split("{price}");
  return (
    <div className="wp wp-mail">
      <div className="wp-chrome">
        <AppIcon app={flow.app} />
        <span className="wp-chrome-title">{spec.subject}</span>
      </div>
      <div className="wp-mail-msg">
        <PersonCard actor={flow.from}>
          <span className="df-from">
            <Avatar actor={flow.from} />
            {flow.from.name}
          </span>
        </PersonCard>
        <p className="wp-mail-body">{spec.body}</p>
      </div>
      <Part at={1} step={step} className="wp-ruler-wrap">
        <PriceRuler ruler={spec.ruler} price={step >= 2 ? spec.ruler.prices[choice] : undefined} good={goodChoice(flow, choice)} />
      </Part>
      <Part at={2} step={step} className="wp-mail-reply">
        <p className="wp-mail-to">
          <i className="df-mark" aria-hidden />
          {spec.to}
        </p>
        <p className="wp-mail-draft">
          {before}
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.strong key={choice} className={cn("wp-price", goodChoice(flow, choice) ? "is-good" : "is-bad")} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={smooth}>
              {spec.prices[choice]}
            </motion.strong>
          </AnimatePresence>
          {after}
        </p>
        <Choice flow={flow} choice={choice} onChoose={onChoose} variant="chips" />
        <Approve flow={flow} step={step} choice={choice} onApprove={onApprove} />
      </Part>
      <Learned flow={flow} labels={labels} step={step} onStep={onStep} />
    </div>
  );
}

const money = (v: number) => `$${v.toFixed(2)}`;

/** A price line from cost to last quote: below the floor is the red zone, our price rides on it. */
function PriceRuler({ ruler, price, good }: { ruler: Extract<PanelSpec, { kind: "mail" }>["ruler"]; price?: number; good: boolean }) {
  const at = (v: number) => `${((v - ruler.min) / (ruler.max - ruler.min)) * 100}%`;
  const L = ruler.labels;
  return (
    <div className="wp-ruler">
      <span className="wp-ruler-below" style={{ width: at(ruler.floor) }} />
      <span className="wp-ruler-track" />
      <span className="wp-ruler-mark is-up" style={{ left: at(ruler.ask) }}><em>{L.ask}</em>{money(ruler.ask)}</span>
      <span className="wp-ruler-mark is-up" style={{ left: at(ruler.last) }}><em>{L.last}</em>{money(ruler.last)}</span>
      <span className="wp-ruler-mark is-down" style={{ left: at(ruler.cost) }}><em>{L.cost}</em>{money(ruler.cost)}</span>
      <span className="wp-ruler-mark is-down is-floor" style={{ left: at(ruler.floor) }}><em>{L.floor}</em>{money(ruler.floor)}</span>
      {price !== undefined ? <span className={cn("wp-ruler-ours", good ? "is-good" : "is-bad")} style={{ left: at(price) }} aria-label={`${L.ours} ${money(price)}`} /> : null}
    </div>
  );
}

/* 2. Credit: the customer's ledger, the order on top of what they owe, and the limit line. */
function LedgerPanel({ flow, labels, step, choice, onChoose, onApprove, onStep, spec }: Of<"ledger">) {
  const pct = (v: number) => `${(v / spec.scale) * 100}%`;
  const cleared = decided(step) && goodChoice(flow, choice);
  const split = step >= 1;
  let left = 0;
  return (
    <div className="wp wp-ledger">
      <div className="wp-ledger-head">
        <span>
          <strong>{spec.account}</strong>
          <span className="wp-ledger-limit">{spec.limitLabel}</span>
        </span>
        <PersonCard actor={flow.from}>
          <span className="df-from">
            <AppIcon app={flow.app} />
            {flow.from.name}
          </span>
        </PersonCard>
      </div>
      <div className="wp-meter" data-split={split ? "true" : undefined}>
        {spec.aging.map((seg) => {
          const style = { left: pct(left), width: pct(seg.amount) };
          left += seg.amount;
          return (
            <span key={seg.label} className={cn("wp-meter-seg", seg.late && "is-late")} style={style}>
              <em className="tabular-nums">${Math.round(seg.amount / 1000)}K</em>
            </span>
          );
        })}
        <span className={cn("wp-meter-order", cleared && "is-cleared")} style={{ left: pct(spec.open), width: cleared ? 0 : pct(spec.order) }}>
          <em className="tabular-nums">{spec.orderLabel}</em>
        </span>
        <span className="wp-meter-limit" style={{ left: pct(spec.limit) }} />
      </div>
      <div className="wp-meter-legend">
        <Part at={1} step={step} className="wp-meter-late">
          <i aria-hidden />
          {spec.lateLabel}
        </Part>
        <span className={cn("wp-meter-state", cleared ? "text-ok-text" : "text-destructive")}>
          <Mark good={cleared} />
          {cleared ? spec.paidLabel : flow.options[0]?.note}
        </span>
      </div>
      <Part at={2} step={step} className="wp-decide">
        <Choice flow={flow} choice={choice} onChoose={onChoose} variant="tiles" />
        <Approve flow={flow} step={step} choice={choice} onApprove={onApprove} />
      </Part>
      <Learned flow={flow} labels={labels} step={step} onStep={onStep} />
    </div>
  );
}

/* 3. Supplier orders: the supplier's own sheet, the changed cell, and the customer date beside it. */
function SheetPanel({ flow, labels, step, choice, onChoose, onApprove, onStep, spec }: Of<"sheet">) {
  const settled = decided(step);
  return (
    <div className="wp wp-sheet">
      <div className="wp-chrome">
        <AppIcon app="excel" />
        <span className="wp-chrome-title">{spec.file}</span>
        <span className="wp-chrome-via">
          <AppIcon app={flow.app} />
          {flow.from.name}
        </span>
      </div>
      <div className="wp-grid" data-linked={step >= 1 ? "true" : undefined}>
        <span className="wp-grid-row is-head">
          {spec.columns.map((col) => (
            <span key={col}>{col}</span>
          ))}
          <span className="wp-grid-extra">{spec.customerColumn}</span>
        </span>
        {spec.rows.map((row) => (
          <span key={row.cells[0]} className={cn("wp-grid-row", row.changed && "is-changed")}>
            {row.cells.map((cell) => (
              <span key={cell}>{cell}</span>
            ))}
            <span className={cn("wp-grid-date", row.changed && (settled ? (goodChoice(flow, choice) ? "is-good" : "is-bad") : "is-slip"))}>
              {row.changed && !settled ? <s>{spec.was}</s> : null}
              {row.changed ? (settled ? spec.dates[choice] : row.date) : row.date}
            </span>
            <span className="wp-grid-extra">{row.customer}</span>
          </span>
        ))}
      </div>
      <Part at={2} step={step} className="wp-decide">
        <p className="wp-question">{flow.question}</p>
        <Choice flow={flow} choice={choice} onChoose={onChoose} variant="tiles" />
        <Approve flow={flow} step={step} choice={choice} onApprove={onApprove} />
      </Part>
      <Learned flow={flow} labels={labels} step={step} onStep={onStep} />
    </div>
  );
}

/* 4. Container tracking: the lane on a real map, with the pieces that matter pinned over it: the
   carrier's change at the port the box is waiting in, the order it makes late at the far end, and
   the note to the buyer. Sailed legs solid, planned legs dashed, as the tracking screen draws them. */
const land = (() => {
  const topo = land110m as unknown as Topology<{ land: GeometryCollection }>;
  return feature(topo, topo.objects.land);
})();
const MAP_W = 600;
const MAP_H = 440;

function FeedPanel({ flow, labels, step, choice, onChoose, onApprove, onStep, spec }: Of<"feed">) {
  const send = goodChoice(flow, choice);
  const map = useMemo(() => {
    const projection = geoMercator().fitExtent([[40, 70], [MAP_W - 130, 200]], { type: "LineString", coordinates: spec.path });
    const draw = geoPath(projection);
    const line = (coordinates: [number, number][]) => draw({ type: "LineString", coordinates }) ?? "";
    const place = (at: [number, number]) => {
      const [x, y] = projection(at) ?? [0, 0];
      return { x, y, left: `${(x / MAP_W) * 100}%`, top: `${(y / MAP_H) * 100}%` };
    };
    return {
      land: draw(land) ?? "",
      sailed: line(spec.path.slice(0, spec.sailed + 1)),
      planned: line(spec.path.slice(spec.sailed)),
      ports: spec.ports.map((port) => ({ ...port, ...place(port.at) }))
    };
  }, [spec]);
  const here = map.ports.find((port) => port.state === "here");

  return (
    <div className="wp wp-map">
      <div className="wp-map-canvas">
        <div className="wp-map-stage">
        <svg viewBox={`0 0 ${MAP_W} ${MAP_H}`} aria-hidden>
          <path d={map.land} className="wp-map-land" />
          <path d={map.planned} className="wp-map-route is-planned" />
          <path d={map.sailed} className="wp-map-route is-sailed" />
          {map.ports.map((port) => (
            <g key={port.name} transform={`translate(${port.x},${port.y})`} className="wp-map-port" data-state={port.state}>
              {port.state === "here" ? <circle r="11" className="wp-map-pulse" /> : null}
              <circle r={port.state === "here" ? 6 : 4.5} />
            </g>
          ))}
        </svg>
        {map.ports.map((port) => (
          <span key={port.name} className="wp-map-label" data-state={port.state} style={{ left: port.left, top: port.top }}>
            <strong>{port.name}</strong>
            {port.note}
          </span>
        ))}

        <div className="wp-map-chip">
          <AppIcon app={flow.app} />
          <span className="tabular-nums">{spec.ref}</span>
          <span className="wp-map-carrier">{spec.carrier}</span>
        </div>
        </div>

        <div className="wp-map-layer">
          {here ? (
            <div className="wp-map-pin is-alert" style={{ "--x": here.left, "--y": here.top } as CSSVars}>
              <span className="wp-map-pin-date">{spec.alert.date}</span>
              {spec.alert.text}
            </div>
          ) : null}
          <Part at={1} step={step} className="wp-map-pin is-order">
            <span className="df-id">{spec.order.id}</span>
            <span>{spec.order.note}</span>
            <strong className={cn(decided(step) && send ? "text-ok-text" : "text-destructive")}>{decided(step) && send ? spec.order.told : spec.order.late}</strong>
          </Part>
          <div className="wp-map-dock">
            <Part at={2} step={step} className="wp-map-card">
              <p className="wp-question">{flow.question}</p>
              <Choice flow={flow} choice={choice} onChoose={onChoose} variant="chips" hideNotes />
              <AnimatePresence mode="popLayout" initial={false}>
                {decided(step) ? null : (
                <motion.div key={send ? "send" : "wait"} className={cn("wp-bubble", !send && "is-quiet")} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, transition: { duration: 0.14 } }} transition={smooth}>
                  {send ? (
                    <>
                      <span className="wp-bubble-to">
                        <AppIcon app="outlook" />
                        {spec.to}
                      </span>
                      {spec.draft}
                    </>
                  ) : (
                    <>
                      <ClockIcon aria-hidden weight="bold" />
                      {spec.quiet}
                    </>
                  )}
                </motion.div>
                )}
              </AnimatePresence>
              <Approve flow={flow} step={step} choice={choice} onApprove={onApprove} />
            </Part>
            <Learned flow={flow} labels={labels} step={step} onStep={onStep} />
          </div>
        </div>
      </div>
    </div>
  );
}

type CSSVars = CSSProperties & Record<`--${string}`, string>;

/* 5. Document packs: the invoice and the order side by side, checked line by line. */
function ComparePanel({ flow, labels, step, choice, onChoose, onApprove, onStep, spec }: Of<"compare">) {
  const fixed = decided(step) && goodChoice(flow, choice);
  return (
    <div className="wp wp-compare" data-checked={step >= 1 ? "true" : undefined}>
      <div className="wp-compare-head">
        <span />
        {spec.docs.map((doc, i) => (
          <span key={doc} className="wp-doc">
            <AppIcon app={spec.icons[i]} />
            {doc}
          </span>
        ))}
        <span />
      </div>
      {spec.rows.map((row) => {
        const differs = row.a !== row.b;
        const a = differs && fixed && row.fixed ? row.fixed : row.a;
        const ok = !differs || (fixed && Boolean(row.fixed));
        return (
          <div key={row.field} className={cn("wp-compare-row", differs && "is-diff", ok && differs && "is-fixed")}>
            <span className="wp-compare-field">{row.field}</span>
            <span className="tabular-nums">{a}</span>
            <span className="tabular-nums">{row.b}</span>
            <span className="wp-compare-mark" aria-hidden>
              {ok ? <CheckIcon weight="bold" /> : <XIcon weight="bold" />}
            </span>
          </div>
        );
      })}
      <Part at={2} step={step} className="wp-decide">
        <p className="wp-question">{flow.question}</p>
        <Choice flow={flow} choice={choice} onChoose={onChoose} variant="rows" />
        <Approve flow={flow} step={step} choice={choice} onApprove={onApprove} />
      </Part>
      <Learned flow={flow} labels={labels} step={step} onStep={onStep} />
    </div>
  );
}

/* 6. Customs: the entry as filed, the rate that matters, and the deposit it comes to. */
function EntryPanel({ flow, labels, step, choice, onChoose, onApprove, onStep, spec }: Of<"entry">) {
  const picked = step >= 2 ? choice : 0;
  const good = goodChoice(flow, picked);
  return (
    <div className="wp wp-entry">
      <div className="wp-chrome">
        <AppIcon app={flow.app} />
        <span className="wp-chrome-title">{spec.title}</span>
        <span className="wp-chrome-via">{flow.from.name}</span>
      </div>
      <div className="wp-form">
        {spec.fields.map((field) => (
          <span key={field.label} className="wp-field">
            <span>{field.label}</span>
            <strong className="tabular-nums">{field.value}</strong>
          </span>
        ))}
        <span className={cn("wp-field is-key", good ? "is-good" : "is-bad")}>
          <span>{spec.rateLabel}</span>
          <strong className="tabular-nums">{spec.rates[picked]}</strong>
        </span>
        <span className={cn("wp-field is-key", good ? "is-good" : "is-bad")}>
          <span>{spec.depositLabel}</span>
          <strong className="tabular-nums">{spec.deposits[picked]}</strong>
        </span>
      </div>
      <Part at={1} step={step} className="wp-reference">
        <FilePdfIcon aria-hidden weight="fill" />
        <span>
          <strong>{spec.reference}</strong> {spec.referenceNote}
        </span>
      </Part>
      <Part at={2} step={step} className="wp-decide">
        <Choice flow={flow} choice={choice} onChoose={onChoose} variant="chips" />
        <Approve flow={flow} step={step} choice={choice} onApprove={onApprove} />
      </Part>
      <Learned flow={flow} labels={labels} step={step} onStep={onStep} />
    </div>
  );
}

/* 7. Free days: the box's week at the terminal, free days and charged days, with the trucks that
   can collect it pinned on the day they come. Picking a truck moves the pickup and the bill. */
function SlotsPanel({ flow, labels, step, choice, onChoose, onApprove, onStep, spec }: Of<"slots">) {
  const shown = step >= 2;
  const pickup = shown ? spec.slots.find((slot) => slot.option === choice)?.day ?? spec.today : spec.today;
  return (
    <div className="wp wp-slots">
      <div className="wp-slots-head">
        <span>
          <strong className="tabular-nums">{spec.box}</strong>
          <span>{spec.terminal}</span>
        </span>
        <span className="wp-status">{spec.status}</span>
      </div>
      <div className="wp-week" data-counted={step >= 1 ? "true" : undefined} style={{ "--n": String(spec.days.length) } as CSSVars}>
        {spec.days.map((day, i) => {
          const n = i + 1;
          const free = n <= spec.free;
          const charged = !free && shown && n <= pickup;
          return (
            <span key={day} className="wp-day" data-free={free ? "true" : undefined} data-charged={charged ? "true" : undefined} data-today={n === spec.today ? "true" : undefined}>
              <span className="wp-day-num tabular-nums">{day}</span>
              <span className="wp-day-cell" />
              {n === spec.today ? (
                <span className="wp-day-clock">
                  <ClockIcon aria-hidden weight="bold" />
                  <span className="tabular-nums">{spec.clock}</span>
                </span>
              ) : null}
            </span>
          );
        })}
        <span className="wp-week-legend">
          <span><i data-free="true" />{spec.freeLabel}</span>
          <span><i data-charged="true" />{spec.chargeLabel}</span>
        </span>
      </div>
      <Part at={2} step={step} className="wp-trucks">
        <div className="wp-trucks-row" role="radiogroup" aria-label={flow.question} style={{ "--n": String(spec.days.length) } as CSSVars}>
          {spec.slots.map((slot) => {
            const option = flow.options[slot.option];
            const on = slot.option === choice;
            return (
              <button
                key={slot.carrier}
                type="button"
                role="radio"
                aria-checked={on}
                className={cn("wp-truck", option?.good ? "is-good" : "is-bad")}
                data-chosen={on ? "true" : undefined}
                style={{ "--day": String(slot.day) } as CSSVars}
                onClick={() => onChoose(slot.option)}
              >
                <TruckIcon weight="fill" aria-hidden />
                <span>
                  <strong className="tabular-nums">{slot.time}</strong>
                  {slot.carrier}
                </span>
                <span className="wp-truck-cost">
                  <Mark good={option?.good ?? true} />
                  {option?.note}
                </span>
              </button>
            );
          })}
        </div>
      </Part>
      <Part at={2} step={step} className="wp-decide">
        <Approve flow={flow} step={step} choice={choice} onApprove={onApprove} />
      </Part>
      <Learned flow={flow} labels={labels} step={step} onStep={onStep} />
    </div>
  );
}

/* 8. Payments: the remittance advice, each deduction with its proof, and what comes back. */
function RemitPanel({ flow, labels, step, choice, onChoose, onApprove, onStep, spec }: Of<"remit">) {
  const contest = goodChoice(flow, choice);
  return (
    <div className="wp wp-remit">
      <div className="wp-chrome">
        <AppIcon app={flow.app} />
        <span className="wp-chrome-title">{spec.header}</span>
      </div>
      <div className="wp-remit-sum tabular-nums">
        <span>
          <span>{spec.billedLabel}</span>
          <strong>{spec.billed}</strong>
        </span>
        <span>
          <span>{spec.paidLabel}</span>
          <strong className="text-destructive">{spec.paid}</strong>
        </span>
      </div>
      {spec.lines.map((line) => (
        <div key={line.label} className="wp-remit-line">
          <span className="wp-remit-label">
            {line.label}
            <strong className="tabular-nums">{line.amount}</strong>
          </span>
          <Part at={1} step={step} className={cn("wp-proof", line.holds ? "is-holds" : "is-fails")}>
            <FilePdfIcon aria-hidden weight="fill" />
            {line.proof}
          </Part>
        </div>
      ))}
      <Part at={2} step={step} className="wp-decide">
        <Choice flow={flow} choice={choice} onChoose={onChoose} variant="rows" />
        <p className={cn("wp-remit-result tabular-nums", contest ? "text-ok-text" : "text-destructive")}>{spec.results[choice]}</p>
        <Approve flow={flow} step={step} choice={choice} onApprove={onApprove} />
      </Part>
      <Learned flow={flow} labels={labels} step={step} onStep={onStep} />
    </div>
  );
}
