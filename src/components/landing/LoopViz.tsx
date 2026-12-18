import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";

/**
 * One small picture per workflow, filling the left column of a stack card. Each is scoped to
 * the same record the decision panel shows, so it reads as "this shipment", not a market claim,
 * and each shows the change the loop makes: the "before" state while ubik senses and decides,
 * the "after" state once a person has approved. Forms follow the shape of the data (ubik-design:
 * chart form follows data shape; squares only for checklists; colour only the exceptions).
 *
 *   people  people involved before, the few who decide after (organisational change)
 *   bars    two horizontal bars on one scale, before and after (days, hours, amounts)
 *   window  a run of days with the free ones, today, and the day charges start
 *   checks  a checklist of documents or fields, the exceptions marked (squares are right here)
 *   ladder  a value against a floor or a limit, before and after the decision
 *   stages  a record's stages with where it stood and where it is now
 *   journey a container's port calls as the tracking screen draws them (ubik-webapp
 *           ShipmentPanel): sailed legs solid, planned legs dashed, the stop it is at ringed,
 *           and the ETA change in the attention colour until someone acts on it
 */
export type LoopVizSpec =
  | { kind: "people"; total: number; after: number; before: string; afterLabel: string }
  | { kind: "bars"; max: number; unit: string; rows: { label: string; before: number; after: number }[] }
  | { kind: "window"; days: number; free: number; today: number; cleared: number; label: string; afterLabel: string }
  | { kind: "checks"; items: { label: string; state: "ok" | "diff" | "miss"; fixed?: boolean }[] }
  | { kind: "ladder"; min: number; max: number; floor: number; floorLabel: string; before: number; after: number; format: string; bad: "below" | "above" }
  | { kind: "stages"; stages: string[]; before: number; after: number; late?: number }
  | {
      kind: "journey";
      carrier: string;
      logo: string;
      ref: string;
      day: number;
      days: number;
      here: number;
      stops: { port: string; code: string; time: string; vessel?: string }[];
      slip: string;
      fixed: string;
    };

const fmt = (format: string, value: number) => format.replace("{v}", value.toLocaleString("en-US"));

export function LoopViz({ spec, after, step = 4, className }: { spec: LoopVizSpec; after: boolean; step?: number; className?: string }) {
  return (
    <div className={cn("lv", className)} data-after={after ? "true" : undefined} aria-hidden>
      {render(spec, after, step)}
    </div>
  );
}

function render(spec: LoopVizSpec, after: boolean, step: number) {
  switch (spec.kind) {
    case "people":
      return (
        <>
          <div className="lv-people">
            {Array.from({ length: spec.total }, (_, i) => (
              <span key={i} className={cn("lv-person", i < spec.after ? "is-kept" : "is-freed")} style={{ "--i": i } as CSSProperties}>
                <svg viewBox="0 0 16 22">
                  <circle cx="8" cy="5" r="4" />
                  <path d="M1 21v-5.5A5.5 5.5 0 0 1 6.5 10h3A5.5 5.5 0 0 1 15 15.5V21z" />
                </svg>
              </span>
            ))}
          </div>
          <p className="lv-caption">{after ? spec.afterLabel : spec.before}</p>
        </>
      );
    case "bars":
      return (
        <div className="lv-bars">
          {spec.rows.map((row) => {
            const value = after ? row.after : row.before;
            return (
              <div key={row.label} className="lv-bar-row">
                <span className="lv-bar-label">{row.label}</span>
                <span className="lv-bar-track">
                  <span className="lv-bar-ghost" style={{ width: `${(row.before / spec.max) * 100}%` }} />
                  <span className="lv-bar" style={{ width: `${(value / spec.max) * 100}%` }} />
                </span>
                <span className="lv-bar-value tabular-nums">{fmt(spec.unit, value)}</span>
              </div>
            );
          })}
        </div>
      );
    case "window": {
      const end = after ? spec.cleared : spec.days;
      return (
        <>
          <div className="lv-days" style={{ "--n": spec.days } as CSSProperties}>
            {Array.from({ length: spec.days }, (_, i) => {
              const day = i + 1;
              const state = day > end ? "off" : day <= spec.free ? "free" : "charged";
              return <span key={i} className="lv-day" data-state={state} data-today={day === spec.today ? "true" : undefined} />;
            })}
          </div>
          <div className="lv-days-axis tabular-nums">
            <span>Day 1</span>
            <span>Free to day {spec.free}</span>
            <span>Day {spec.days}</span>
          </div>
          <p className="lv-caption">{after ? spec.afterLabel : spec.label}</p>
        </>
      );
    }
    case "checks":
      return (
        <ul className="lv-checks">
          {spec.items.map((item) => {
            const state = after && item.fixed ? "ok" : item.state;
            return (
              <li key={item.label} data-state={state}>
                <span className="lv-check" />
                {item.label}
              </li>
            );
          })}
        </ul>
      );
    case "ladder": {
      const pos = (v: number) => `${((v - spec.min) / (spec.max - spec.min)) * 100}%`;
      const value = after ? spec.after : spec.before;
      const below = spec.bad === "below" ? value < spec.floor : value > spec.floor;
      return (
        <div className="lv-ladder">
          <div className="lv-ladder-track">
            <span className="lv-ladder-safe" style={spec.bad === "below" ? { left: pos(spec.floor), right: 0 } : { left: 0, right: `calc(100% - ${pos(spec.floor)})` }} />
            <span className="lv-ladder-floor" style={{ left: pos(spec.floor) }}>
              <em>{spec.floorLabel}</em>
            </span>
            <span className={cn("lv-ladder-dot", below && "is-below")} style={{ left: pos(value) }}>
              <em className="tabular-nums">{fmt(spec.format, value)}</em>
            </span>
          </div>
        </div>
      );
    }
    case "stages": {
      const at = after ? spec.after : spec.before;
      return (
        <ol className="lv-stages">
          {spec.stages.map((stage, i) => (
            <li key={stage} data-state={i < at ? "done" : i === at ? (spec.late === i && !after ? "late" : "now") : "next"}>
              <span className="lv-stage-dot" />
              <span className="lv-stage-name">{stage}</span>
            </li>
          ))}
        </ol>
      );
    }
    case "journey":
      return (
        <div className="lv-journey">
          <div className="lv-journey-bar">
            <span style={{ width: `${(spec.day / spec.days) * 100}%` }} />
          </div>
          <ol className="lv-journey-stops">
            {spec.stops.map((stop, i) => {
              const state = i < spec.here ? "done" : i === spec.here ? "here" : "ahead";
              return (
                <li key={stop.code} data-state={state}>
                  <span className="lv-journey-dot" />
                  <strong className="lv-journey-port">{stop.port}</strong>
                  <span className="lv-journey-time tabular-nums">
                    {stop.code} · {stop.time}
                  </span>
                  {stop.vessel ? <span className="lv-journey-vessel">{stop.vessel}</span> : null}
                </li>
              );
            })}
          </ol>
          <p className={cn("lv-journey-note", after ? "is-fixed" : step >= 1 ? "is-slip" : "is-quiet")}>{after ? spec.fixed : spec.slip}</p>
        </div>
      );
  }
}
