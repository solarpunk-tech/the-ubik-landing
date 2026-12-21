import type { DictLoaders } from "@/lib/use-localized";

/** Lazy per-language dictionaries (see lib/use-localized.ts). English is the source data and needs none. */
export const workflowRunLoaders: DictLoaders = {
  es: () => import("./workflow-runs.es"),
  nl: () => import("./workflow-runs.nl"),
  pt: () => import("./workflow-runs.pt")
};

export const pageLoaders: DictLoaders = {
  es: () => import("./pages.es"),
  nl: () => import("./pages.nl"),
  pt: () => import("./pages.pt")
};
