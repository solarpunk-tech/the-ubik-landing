import { useEffect, useState } from "react";
import { CheckIcon, CircleNotchIcon, LockSimpleIcon, MinusIcon, PaperPlaneTiltIcon, WarningIcon } from "@phosphor-icons/react";
import { useReducedMotion } from "motion/react";
import { Badge } from "@/components/ui/badge";
import { AppMark, fileLogo } from "@/components/landing/AppMark";
import { appIcons, workflowApps } from "@/lib/apps";
import { Button } from "@/components/ui/button";
import { useInView } from "@/lib/use-in-view";
import { cn } from "@/lib/utils";
import {
  workflowRuns,
  type ApproveScreen,
  type CompareScreen,
  type DraftScreen,
  type ListScreen,
  type Pill,
  type RunScreen,
  type WorkflowRunData
} from "@/lib/workflow-runs";
import type { WorkflowSlug, WorkflowStep } from "@/lib/workflows";

const STEP_MS = 5600;
const PHASE_MS = 1700;

/* Status chips: one neutral outline for every state. Colour sits on the text only, when something is flagged or late. No tints. */
const toneClass: Record<Pill["tone"], string> = {
  ok: "text-foreground",
  warn: "text-support-text",
  bad: "text-destructive",
  muted: "text-muted-foreground"
};

function PillTag({ pill, className }: { pill: Pill; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1 whitespace-nowrap rounded-md border border-border bg-background px-1.5 py-0.5 text-[11px] font-medium leading-4 transition-colors duration-500", toneClass[pill.tone], className)}>
      {pill.tone === "ok" ? <CheckIcon aria-hidden weight="bold" className="text-ok-text" /> : pill.tone === "bad" || pill.tone === "warn" ? <WarningIcon aria-hidden weight="fill" /> : <MinusIcon aria-hidden weight="bold" />}
      {pill.text}
    </span>
  );
}

/* While ubik works a row, the chip spins; then the verdict pops in. */
function Working({ on, pill, className, delay = 0 }: { on: boolean; pill: Pill; className?: string; delay?: number }) {
  return on ? (
    <PillTag pill={pill} className={cn("run-pop", className)} />
  ) : (
    <span className={cn("inline-flex items-center gap-1 rounded-md border border-dashed border-border px-1.5 py-0.5 text-[11px] font-medium leading-4 text-muted-foreground", className)} style={{ animationDelay: `${delay}ms` }}>
      <CircleNotchIcon aria-hidden weight="bold" className="animate-spin" /> Working
    </span>
  );
}

/* A pointer that travels to the primary action and presses it. */
function Cursor({ on }: { on: boolean }) {
  if (!on) return null;
  return (
    <svg aria-hidden viewBox="0 0 16 20" className="run-cursor pointer-events-none absolute right-3 top-1/2 z-10 size-5 drop-shadow">
      <path d="M1 1v15l4.2-4 2.6 6.2 2.6-1.1-2.6-6.1H14z" fill="hsl(var(--foreground))" stroke="hsl(var(--card))" strokeWidth="1.4" strokeLinejoin="round" />
    </svg>
  );
}

const reveal = (on: boolean) => cn("transition-all duration-500", on ? "translate-y-0 opacity-100" : "translate-y-1 opacity-0");
const label = "text-[12px] font-semibold text-muted-foreground";

function ListPanel({ s, phase }: { s: ListScreen; phase: number }) {
  return (
    <div className={cn("grid gap-4", s.side && "lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:gap-4")}>
      <div>
        <p className={label}>{s.title}</p>
        <ul className="mt-3 grid gap-2">
          {s.rows.map((row, index) => (
            <li
              key={row.title}
              className="run-row rounded-xl border border-border bg-background px-3 py-2.5"
              style={{ animationDelay: `${index * 140}ms` }}
            >
              <div className="flex items-center gap-2.5">
                {row.icon ? (
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-lg border border-border bg-card">
                    <img src={row.icon} alt="" className="size-3.5 object-contain" />
                  </span>
                ) : null}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-medium">{row.title}</p>
                  {row.meta ? <p className="truncate text-[11.5px] text-muted-foreground">{row.meta}</p> : null}
                </div>
                <Working on={phase >= 1} pill={row.pill} delay={index * 120} />
              </div>
              {row.files ? (
                <p className="mt-2 flex flex-wrap gap-1.5 pl-[2.375rem]">
                  {row.files.map((file) => (
                    <span key={file} className="inline-flex items-center gap-1 rounded-md border border-border bg-card px-1.5 py-0.5 text-[11.5px] text-muted-foreground">
                      <AppMark src={fileLogo(file)} className="size-3" /> {file}
                    </span>
                  ))}
                </p>
              ) : null}
              {row.reason ? <p className={cn("mt-1.5 pl-[2.375rem] text-[11.5px] text-muted-foreground", reveal(phase >= 1))}>{row.reason}</p> : null}
            </li>
          ))}
        </ul>
      </div>
      {s.side ? (
        <div className="self-start rounded-xl border border-border bg-background p-3">
          <p className={label}>{s.side.title}</p>
          <ul className="mt-2 grid divide-y divide-border">
            {s.side.items.map((item) => (
              <li key={item.label} className="flex items-center justify-between gap-2 py-2 text-[12.5px]">
                <span className="min-w-0">{item.label}</span>
                <PillTag key={phase >= 2 ? "after" : "before"} pill={phase >= 2 ? item.after : item.before} className={phase >= 2 ? "run-pop" : undefined} />
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}

function ComparePanel({ s, phase }: { s: CompareScreen; phase: number }) {
  const afterCol = s.columns.length - 1;
  const beforeCol = s.columns.length - 2;
  /* Only a true before/after table strikes the old value through. */
  const diff = s.columns[beforeCol] === "Before" && s.columns[afterCol] === "After";
  return (
    <div>
      <p className={label}>{s.title}</p>
      <div className="mt-3 overflow-x-auto rounded-xl border border-border bg-background">
        <table className="w-full min-w-[28rem] text-left text-[12.5px]">
          <thead className="border-b border-border bg-card text-[11px] text-muted-foreground">
            <tr>
              {[...s.columns, ""].map((head, index) => <th key={`${head}-${index}`} className="whitespace-nowrap px-2.5 py-2 font-medium">{head}</th>)}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {s.rows.map((row, rowIndex) => {
              const checked = phase >= 1;
              const changed = checked && row.verdict.tone !== "muted" && row.flag !== undefined;
              const hot = checked && row.verdict.tone === "bad";
              return (
                <tr key={row.cells.join("|")} className="run-row" style={{ animationDelay: `${rowIndex * 120}ms` }}>
                  {row.cells.map((cell, cellIndex) => (
                    <td key={cellIndex} className={cn("px-2.5 py-2.5", cellIndex === 0 ? "whitespace-nowrap font-medium" : diff && cellIndex === 1 ? "text-muted-foreground" : diff ? "whitespace-nowrap font-mono tabular-nums" : "font-mono tabular-nums")}>
                      {diff && changed && cellIndex === beforeCol && row.flag === afterCol ? (
                        <span className="text-muted-foreground line-through decoration-1">{cell}</span>
                      ) : changed && cellIndex === row.flag ? (
                        <span className={cn("run-pop font-semibold", hot ? "text-destructive" : "text-primary-text")}>{cell}</span>
                      ) : (
                        cell
                      )}
                    </td>
                  ))}
                  <td className="px-2.5 py-2.5 text-right">
                    <Working on={checked} pill={row.verdict} delay={rowIndex * 120} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {s.finding ? (
        <div
          className={cn(
            "mt-3 flex flex-wrap items-center gap-2 rounded-xl border p-3 text-[12.5px]",
            s.finding.tone === "warn" ? "border-support/60" : "border-destructive/40",
            reveal(phase >= 2)
          )}
        >
          <PillTag pill={{ text: s.finding.severity, tone: s.finding.tone ?? "bad" }} />
          <span className="font-medium">{s.finding.text}</span>
          <span className="ml-auto text-[12px] text-muted-foreground">{s.finding.owner}</span>
        </div>
      ) : null}
    </div>
  );
}

function DraftPanel({ s, phase, mail }: { s: DraftScreen; phase: number; mail?: string }) {
  return (
    <div className="overflow-hidden rounded-xl border border-border bg-background">
      <div className="grid gap-1.5 border-b border-border bg-card px-3.5 py-2.5 text-[12.5px]">
        <p className="flex items-center gap-2"><span className="w-[3.25rem] text-muted-foreground">To</span><AppMark src={mail} className="size-3.5" /> {s.to}</p>
        <p className="flex items-center gap-2"><span className="w-[3.25rem] shrink-0 text-muted-foreground">Subject</span> <span className="font-medium">{s.subject}</span></p>
      </div>
      <div className="grid gap-2 px-3.5 py-3 text-[13px] leading-6">
        {s.body.map((line, index) => (
          <p key={line} className="run-type" style={{ animationDelay: `${150 + index * 380}ms` }}>
            {line}
            {index === s.body.length - 1 && phase === 0 ? <span aria-hidden className="run-caret ml-0.5 inline-block h-4 w-px translate-y-0.5 bg-foreground" /> : null}
          </p>
        ))}
        {s.attached ? (
          <p className="run-type inline-flex w-fit items-center gap-1.5 rounded-md border border-border bg-card px-2 py-1 text-[12px] text-muted-foreground" style={{ animationDelay: `${150 + s.body.length * 380}ms` }}>
            <AppMark src={fileLogo(s.attached)} className="size-3.5" /> {s.attached}
          </p>
        ) : null}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-3.5 py-2.5">
        <p className="flex items-center gap-1.5 text-[12px] text-muted-foreground"><LockSimpleIcon aria-hidden /> {s.note}</p>
        {phase >= 2 ? (
          <span className="run-pop inline-flex items-center gap-1.5 text-[12.5px] font-medium text-primary-text"><CheckIcon aria-hidden weight="bold" /> {s.sent}</span>
        ) : (
          <span className="relative">
            <Button size="sm" className={cn("transition-transform", phase === 1 && "run-press")}>
              <PaperPlaneTiltIcon data-icon="inline-start" aria-hidden /> {s.send}
            </Button>
            <Cursor on={phase === 1} />
          </span>
        )}
      </div>
    </div>
  );
}

function ApprovePanel({ s, phase }: { s: ApproveScreen; phase: number }) {
  const passed = phase >= 1 ? s.checks.length : 1;
  return (
    <div className={cn("grid gap-4", s.side && "lg:grid-cols-2 lg:gap-4")}>
      <div className="rounded-xl border border-border bg-background p-3.5">
        <p className="flex items-center justify-between gap-2 text-[13px] font-semibold">
          {s.title} {s.badge ? <Badge variant="outline" className="rounded-md font-mono">{s.badge}</Badge> : null}
        </p>
        <div className="mt-3 flex items-center gap-2 text-[11px] text-muted-foreground">
          <span className="h-1 flex-1 overflow-hidden rounded-full bg-border">
            <span className="block h-full rounded-full bg-primary transition-[width] duration-700 ease-out" style={{ width: `${(passed / s.checks.length) * 100}%` }} />
          </span>
          <span className="tabular-nums">{passed}/{s.checks.length} checks</span>
        </div>
        <ul className="mt-3 grid gap-1.5 text-[12.5px]">
          {s.checks.map((line, index) => {
            const on = phase >= 1 || index === 0;
            return (
              <li key={line} className="flex items-start gap-2">
                <span className={cn("mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full border transition-colors duration-300", on ? "border-primary bg-primary text-primary-foreground" : "border-border")} style={{ transitionDelay: `${index * 140}ms` }}>
                  {on ? <CheckIcon aria-hidden weight="bold" className="size-2.5" /> : null}
                </span>
                <span className={cn("transition-colors duration-300", on ? "text-foreground" : "text-muted-foreground")} style={{ transitionDelay: `${index * 140}ms` }}>{line}</span>
              </li>
            );
          })}
        </ul>
        {phase >= 2 ? (
          <p className="run-pop mt-4 flex items-center gap-1.5 text-[12.5px] font-medium text-primary-text"><CheckIcon aria-hidden weight="bold" /> {s.done}</p>
        ) : (
          <span className="relative mt-4 block">
            <Button size="sm" className={cn("w-full", phase === 1 && "run-press")}>{s.button}</Button>
            <Cursor on={phase === 1} />
          </span>
        )}
        {s.footnote ? <p className="mt-3 text-[11px] leading-4 text-muted-foreground">{s.footnote}</p> : null}
      </div>
      {s.side ? (
        <div className={cn("rounded-xl border border-border bg-background p-3.5", reveal(phase >= 1))}>
          <p className="flex items-center gap-2 text-[13px] font-semibold">{s.side.icon ? <AppMark src={s.side.icon} /> : null} {s.side.title}</p>
          <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-[12.5px]">
            {s.side.rows.map(([key, value]) => (
              <div key={key} className="contents">
                <dt className="text-muted-foreground">{key}</dt>
                <dd className="min-w-0 break-words font-medium">{value}</dd>
              </div>
            ))}
          </dl>
          {phase >= 2 ? (
            <p className="run-pop mt-4 flex items-center gap-1.5 text-[12.5px] font-medium text-primary-text"><CheckIcon aria-hidden weight="bold" /> {s.side.done}</p>
          ) : (
            <Button size="sm" variant="outline" className="mt-4 w-full">{s.side.button}</Button>
          )}
        </div>
      ) : null}
    </div>
  );
}

function Screen({ screen, phase, mail }: { screen: RunScreen; phase: number; mail?: string }) {
  switch (screen.kind) {
    case "list":
      return <ListPanel s={screen} phase={phase} />;
    case "compare":
      return <ComparePanel s={screen} phase={phase} />;
    case "draft":
      return <DraftPanel s={screen} phase={phase} mail={mail} />;
    case "approve":
      return <ApprovePanel s={screen} phase={phase} />;
  }
}

/** The mail app this workflow reads and sends from, as its mark. */
const mailFor = (slug: WorkflowSlug) => (workflowApps[slug].core.includes("Gmail") ? appIcons.Gmail : appIcons.Outlook);

/** What ubik is doing on each kind of screen, then what it finished. */
const statusLine: Record<RunScreen["kind"], [string, string]> = {
  list: ["Working through the list", "Up to date"],
  compare: ["Checking field by field", "Checked"],
  draft: ["Drafted for you to send", "Sent from your mailbox"],
  approve: ["Waiting for a named approver", "Approved and logged"]
};

/** The product window: app name, the record, its status, which step is showing and what ubik is doing. */
function Frame({ run, children, className, step, phase, kind }: { run: WorkflowRunData; children: React.ReactNode; className?: string; step?: number; phase?: number; kind?: RunScreen["kind"] }) {
  const done = (phase ?? 0) >= 2;
  return (
    <div className={cn("overflow-hidden rounded-2xl border border-border bg-card text-foreground shadow-[0_1px_2px_hsl(var(--foreground)/0.04),0_12px_32px_-12px_hsl(var(--foreground)/0.12)]", className)}>
      <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-2.5">
        <p className="flex min-w-0 items-center gap-2 text-[12.5px] text-muted-foreground">
          <span aria-hidden className="size-2.5 shrink-0 bg-primary" />
          <span className="truncate">{run.app}</span> <span aria-hidden>/</span>
          <span className="truncate font-mono font-medium text-foreground">{run.ref}</span>
        </p>
        <span className="flex shrink-0 items-center gap-3 text-[12px] font-medium">
          {run.badges.map((badge, index) => (
            <span key={badge} className={cn("inline-flex items-center gap-1.5", index > 0 && "hidden text-muted-foreground sm:inline-flex")}>
              {index === 0 ? (
                <span aria-hidden className="relative flex size-1.5">
                  <span className="absolute inset-0 animate-ping rounded-full bg-support opacity-75 motion-reduce:hidden" />
                  <span className="relative size-1.5 rounded-full bg-support" />
                </span>
              ) : null}
              {badge}
            </span>
          ))}
          {step !== undefined ? (
            <span aria-hidden className="flex items-center gap-1">
              {run.screens.map((_, index) => (
                <span key={index} className={cn("h-1 rounded-full transition-all duration-500", index === step ? "w-4 bg-primary" : index < step ? "w-1.5 bg-primary/50" : "w-1.5 bg-border")} />
              ))}
            </span>
          ) : null}
        </span>
      </div>
      {children}
      {kind ? (
        <div className="flex items-center justify-between gap-3 border-t border-border px-4 py-2 text-[11.5px] text-muted-foreground">
          <span key={`${kind}-${done}`} className="run-pop inline-flex items-center gap-1.5">
            {done ? <CheckIcon aria-hidden weight="bold" className="text-ok-text" /> : <CircleNotchIcon aria-hidden weight="bold" className="animate-spin text-primary-text" />}
            {statusLine[kind][done ? 1 : 0]}
          </span>
          <span className="hidden items-center gap-1.5 sm:inline-flex"><LockSimpleIcon aria-hidden /> Nothing goes out without approval</span>
        </div>
      ) : null}
    </div>
  );
}

/** A still of the workflow's first screen, for cards and heroes that have no picture of their own. */
export function RunPreview({ slug, className }: { slug: WorkflowSlug; className?: string }) {
  const run = workflowRuns[slug];
  return (
    <Frame run={run} className={cn("text-left", className)}>
      <div className="bg-muted/40 p-3 sm:p-4">
        <Screen screen={run.screens[0]} phase={2} mail={mailFor(slug)} />
      </div>
    </Frame>
  );
}

/** How it runs, as the product shows it: the steps on the left drive the screen on the right. */
export function WorkflowRun({ slug, steps, title }: { slug: WorkflowSlug; steps: WorkflowStep[]; title: string }) {
  const run = workflowRuns[slug];
  const reducedMotion = Boolean(useReducedMotion());
  const { ref, inView } = useInView<HTMLDivElement>({ threshold: 0.3, once: false });
  const [active, setActive] = useState(0);
  const [phase, setPhase] = useState(reducedMotion ? 2 : 0);
  const [paused, setPaused] = useState(false);
  const shown = reducedMotion ? 2 : phase;

  useEffect(() => {
    if (reducedMotion || !inView) return;
    if (phase === 2 && paused) return;
    const timer = window.setTimeout(() => {
      if (phase < 2) setPhase(phase + 1);
      else {
        setActive((value) => (value + 1) % steps.length);
        setPhase(0);
      }
    }, phase < 2 ? PHASE_MS : STEP_MS - PHASE_MS * 2);
    return () => window.clearTimeout(timer);
  }, [phase, paused, inView, reducedMotion, steps.length]);

  return (
    <div ref={ref} className="grid gap-8 lg:grid-cols-[0.75fr_1.25fr] lg:gap-12">
      <div>
        <h2 className="text-2xl font-semibold">{title}</h2>
        <ol className="mt-6 grid gap-2" role="tablist" aria-label={title}>
          {steps.map((step, index) => (
            <li key={step.title}>
              <button
                type="button"
                role="tab"
                aria-selected={index === active}
                onClick={() => {
                  setActive(index);
                  setPhase(reducedMotion ? 2 : 0);
                  setPaused(true);
                }}
                className={cn(
                  "relative grid w-full grid-cols-[2rem_1fr] gap-x-2 overflow-hidden rounded-xl border px-4 py-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  index === active ? "border-primary/50 bg-card shadow-sm" : "border-transparent hover:bg-card/60"
                )}
              >
                <span className="tabular-nums text-[12.5px] font-medium text-primary-text">0{index + 1}</span>
                <span>
                  <span className={cn("block text-lg font-semibold", index !== active && "text-muted-foreground")}>{step.title}</span>
                  {index === active ? <span className="mt-1 block text-sm leading-6 text-muted-foreground">{step.copy}</span> : null}
                </span>
                {index === active && !paused && !reducedMotion ? (
                  <span key={active} aria-hidden className="run-progress absolute inset-x-0 bottom-0 h-0.5 origin-left bg-primary" style={{ animationDuration: `${STEP_MS}ms` }} />
                ) : null}
              </button>
            </li>
          ))}
        </ol>
      </div>
      <div className="min-w-0" role="tabpanel">
        <Frame run={run} step={active} phase={shown} kind={run.screens[active].kind}>
          <div className="min-h-[23rem] bg-muted/40 p-3 sm:p-4">
            <div key={active} className="run-screen">
              <Screen screen={run.screens[active]} phase={shown} mail={mailFor(slug)} />
            </div>
          </div>
        </Frame>
      </div>
    </div>
  );
}
