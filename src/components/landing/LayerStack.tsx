import { useState } from "react";
import { useTranslation } from "react-i18next";
import { motion, useReducedMotion } from "motion/react";
import { ArrowBendUpLeftIcon, CheckIcon, FlagIcon } from "@phosphor-icons/react";
import { cn } from "@/lib/utils";

/**
 * How ubik is built, told with one real case instead of a diagram: a supplier moves an ETD, and
 * each layer of the stack (workspace, teammates, apps, harness, models) shows its own part of
 * handling it. The plates on the left are the stack from the seed deck; picking one lifts it
 * and shows what that layer did. Replaces the ledger and the memory graph on the Platform page.
 */
const LAYERS = ["workspace", "teammates", "apps", "harness", "models"] as const;
type Layer = (typeof LAYERS)[number];

type LayersCopy = {
  title: string;
  case: string;
  aria: string;
  items: Record<Layer, { name: string; line: string }>;
  workspace: Record<"title" | "detail" | "draft" | "sent" | "flag" | "decides" | "decider" | "copied" | "copiedWho", string>;
  teammates: { steps: string[] };
  apps: { rows: { logo: string; label: string; what: string }[] };
  harness: { chain: string[]; was: string; wasWhen: string; now: string; nowWhen: string; next: string; nextTime: string };
  models: { rows: { step: string; by: string }[] };
  loop: { label: string; copy: string };
};

const logos: Record<string, string> = {
  gmail: "/logos/gmail.svg",
  excel: "/logos/excel.svg",
  zoho: "/logos/zoho.png",
  outlook: "/logos/outlook.svg"
};

export function LayerStack() {
  const { t } = useTranslation();
  const copy = t("learn.layers", { returnObjects: true }) as LayersCopy;
  const [active, setActive] = useState<Layer>("workspace");
  const reduce = useReducedMotion();

  return (
    <section className="border-b border-border" aria-labelledby="platform-layers-title">
      <div className="container-page py-16 sm:py-24">
        <h2 id="platform-layers-title" className="home-section-title !max-w-none">{copy.title}</h2>
        <p className="mt-4 font-mono text-sm text-muted-foreground">{copy.case}</p>

        <div className="layer-stack mt-10 sm:mt-12">
          <div className="layer-plates" role="tablist" aria-label={copy.aria} aria-orientation="vertical">
            {LAYERS.map((layer, index) => {
              const on = layer === active;
              return (
                <button
                  key={layer}
                  type="button"
                  role="tab"
                  id={`layer-tab-${layer}`}
                  aria-selected={on}
                  aria-controls="layer-panel"
                  className="layer-plate"
                  data-on={on ? "true" : undefined}
                  onClick={() => setActive(layer)}
                  onKeyDown={(event) => {
                    const dir = event.key === "ArrowDown" ? 1 : event.key === "ArrowUp" ? -1 : 0;
                    if (!dir) return;
                    event.preventDefault();
                    const next = LAYERS[(index + dir + LAYERS.length) % LAYERS.length];
                    setActive(next);
                    document.getElementById(`layer-tab-${next}`)?.focus();
                  }}
                  style={{ zIndex: LAYERS.length - index }}
                >
                  <svg viewBox="0 0 200 76" className="layer-plate-shape" aria-hidden>
                    <path d="M0 26 L100 52 V70 L0 44 Z" className="layer-plate-left" />
                    <path d="M200 26 L100 52 V70 L200 44 Z" className="layer-plate-right" />
                    <path d="M100 0 L200 26 L100 52 L0 26 Z" className="layer-plate-top" />
                    {on ? <rect x="93" y="19" width="14" height="14" className="layer-plate-square" /> : null}
                  </svg>
                  <span className="layer-plate-text">
                    <span className="layer-plate-name">{copy.items[layer].name}</span>
                    <span className="layer-plate-line">{copy.items[layer].line}</span>
                  </span>
                </button>
              );
            })}
          </div>

          <div className="layer-panel" id="layer-panel" role="tabpanel" aria-labelledby={`layer-tab-${active}`}>
            <motion.div
              key={active}
              initial={reduce ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              className="layer-panel-inner"
            >
              <LayerBody layer={active} copy={copy} />
            </motion.div>
            <div className="layer-loop">
              <ArrowBendUpLeftIcon aria-hidden className="size-5 shrink-0 text-primary-text" weight="bold" />
              <p>
                <strong>{copy.loop.label}.</strong> {copy.loop.copy}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function LayerBody({ layer, copy }: { layer: Layer; copy: LayersCopy }) {
  switch (layer) {
    case "workspace": {
      const w = copy.workspace;
      return (
        <div className="grid gap-5">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-2">
            <span className="size-2.5 bg-destructive" aria-hidden />
            <p className="text-xl font-semibold">{w.title}</p>
            <span className="inline-flex items-center gap-1 rounded-md border border-border bg-background px-2 py-0.5 text-xs font-medium text-support-text sm:ml-auto">
              <FlagIcon aria-hidden weight="fill" />
              {w.flag}
            </span>
          </div>
          <p className="max-w-2xl text-base leading-7 text-muted-foreground">{w.detail}</p>
          <div className="flex flex-wrap items-center gap-3 border-t border-border pt-5">
            <img src="/logos/outlook.svg" alt="" className="size-5" />
            <span className="text-sm font-medium">{w.draft}</span>
            <span className="ml-auto inline-flex items-center gap-1.5 text-sm font-medium text-ok-text">
              <CheckIcon aria-hidden weight="bold" />
              {w.sent}
            </span>
          </div>
          <dl className="grid grid-cols-2 gap-4 text-sm sm:max-w-md">
            <div><dt className="text-muted-foreground">{w.decides}</dt><dd className="mt-1 font-semibold">{w.decider}</dd></div>
            <div><dt className="text-muted-foreground">{w.copied}</dt><dd className="mt-1 font-semibold">{w.copiedWho}</dd></div>
          </dl>
        </div>
      );
    }
    case "teammates":
      return (
        <ol className="grid gap-0">
          {copy.teammates.steps.map((step, i) => (
            <li key={step} className="flex items-center gap-4 border-b border-border py-3.5 last:border-b-0">
              <span className="inline-grid size-6 shrink-0 place-items-center bg-primary text-primary-foreground">
                <CheckIcon weight="bold" className="size-3.5" />
              </span>
              <span className="text-base">{step}</span>
              <span className="ml-auto font-mono text-xs tabular-nums text-muted-foreground">0{i + 1}</span>
            </li>
          ))}
        </ol>
      );
    case "apps":
      return (
        <ul className="grid gap-3 sm:grid-cols-2">
          {copy.apps.rows.map((row) => (
            <li key={row.label} className="flex items-center gap-4 rounded-lg border border-border p-4">
              <img src={logos[row.logo]} alt="" className="size-8 object-contain" />
              <span>
                <span className="block font-semibold">{row.label}</span>
                <span className="block text-sm text-muted-foreground">{row.what}</span>
              </span>
            </li>
          ))}
        </ul>
      );
    case "harness": {
      const h = copy.harness;
      return (
        <div className="grid gap-7">
          <ol className="flex flex-wrap items-center gap-2 sm:gap-0 sm:gap-y-3">
            {h.chain.map((node, i) => (
              <li key={node} className="flex items-center">
                <span className={cn("rounded-md border px-3 py-2 font-mono text-sm", i === h.chain.length - 1 ? "border-primary text-primary-text" : "border-border-strong")}>{node}</span>
                {i < h.chain.length - 1 ? <span className="mx-1.5 hidden h-px w-10 bg-border-strong sm:block" aria-hidden /> : null}
              </li>
            ))}
          </ol>
          <div className="grid gap-2 font-mono text-sm sm:max-w-lg">
            <p className="flex justify-between gap-4 text-muted-foreground"><span className="line-through">{h.was}</span><span>{h.wasWhen}</span></p>
            <p className="flex justify-between gap-4 font-semibold"><span>{h.now}</span><span>{h.nowWhen}</span></p>
          </div>
          <p className="flex items-center gap-2.5 text-sm">
            <span className="size-2 bg-primary" aria-hidden />
            {h.next} <span className="font-mono font-semibold tabular-nums">{h.nextTime}</span>
          </p>
        </div>
      );
    }
    case "models":
      return (
        <ul className="grid">
          {copy.models.rows.map((row) => (
            <li key={row.step} className="grid gap-1 border-b border-border py-3.5 last:border-b-0 sm:grid-cols-[minmax(0,1fr)_auto] sm:gap-6">
              <span className="text-base">{row.step}</span>
              <span className="text-sm font-semibold sm:text-right">{row.by}</span>
            </li>
          ))}
        </ul>
      );
  }
}
