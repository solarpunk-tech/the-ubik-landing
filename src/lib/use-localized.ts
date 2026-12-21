import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

/**
 * Translations for copy that lives in code (data files, page components) rather
 * than in locales/<lng>/common.json.
 *
 * The English data stays the source of truth and the type. A translation is a
 * flat dictionary keyed by the exact English string, so the shape can never
 * drift: only string values are swapped, everything else (ids, kinds, tones,
 * icons, numbers) is passed through. A string with no entry stays English.
 *
 * Dictionaries load as their own chunk when a language other than English is
 * selected, the same way the locale files do. English (and SSR / prerender)
 * never touches them.
 */
export type Dict = Record<string, string>;
export type DictLoaders = Partial<Record<string, () => Promise<{ default: Dict }>>>;

const loaded = new Map<() => Promise<{ default: Dict }>, Dict>();

function currentLang(language: string | undefined) {
  return (language ?? "en").split("-")[0];
}

/** The dictionary for the active language, or null for English / while it loads. */
function useDict(loaders: DictLoaders): Dict | null {
  const { i18n } = useTranslation();
  const lang = currentLang(i18n.resolvedLanguage ?? i18n.language);
  const loader = lang === "en" ? undefined : loaders[lang];
  const [dict, setDict] = useState<Dict | null>(() => (loader ? loaded.get(loader) ?? null : null));

  useEffect(() => {
    if (!loader) {
      setDict(null);
      return;
    }
    const cached = loaded.get(loader);
    if (cached) {
      setDict(cached);
      return;
    }
    let live = true;
    loader()
      .then((mod) => {
        loaded.set(loader, mod.default);
        if (live) setDict(mod.default);
      })
      .catch(() => {
        // Network hiccup on a chunk: English stays in place.
      });
    return () => {
      live = false;
    };
  }, [loader]);

  // Read the cache first so a language switch never renders one frame with the previous language's dictionary.
  return loader ? (loaded.get(loader) ?? dict) : null;
}

/** Fetches every dictionary for a language ahead of render, so the first paint (and the prerender) is already translated. */
export async function preloadDicts(language: string, sets: DictLoaders[]) {
  const lang = currentLang(language);
  await Promise.all(
    sets.map(async (set) => {
      const loader = set[lang];
      if (!loader || loaded.has(loader)) return;
      try {
        loaded.set(loader, (await loader()).default);
      } catch {
        // Network hiccup on a chunk: that block stays English.
      }
    })
  );
}

function interpolate(text: string, vars?: Record<string, string>) {
  if (!vars) return text;
  return text.replace(/\{\{(\w+)\}\}/g, (_, key: string) => vars[key] ?? "");
}

/** Translates a string literal: `const tr = useStrings(loaders); tr("Back", ...)`. `{{name}}` placeholders are filled from vars. */
export function useStrings(loaders: DictLoaders) {
  const dict = useDict(loaders);
  return useMemo(
    () => (text: string, vars?: Record<string, string>) => interpolate(dict?.[text] ?? text, vars),
    [dict]
  );
}

function mapStrings<T>(value: T, dict: Dict): T {
  if (typeof value === "string") return (dict[value] ?? value) as T;
  if (Array.isArray(value)) return value.map((item) => mapStrings(item, dict)) as T;
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, mapStrings(item, dict)])) as T;
  }
  return value;
}

/** Same shape as `en`, with every string that has a translation swapped. Returns `en` itself for English. */
export function useLocalized<T>(en: T, loaders: DictLoaders): T {
  const dict = useDict(loaders);
  return useMemo(() => (dict ? mapStrings(en, dict) : en), [en, dict]);
}

/** Pure version for scripts and tests: no React, takes the dictionary directly. */
export const localizeWith = mapStrings;

/** Splits "What it [does]" into plain and emphasised parts, so a translation can move the emphasis. */
export function splitEmphasis(text: string): { text: string; em: boolean }[] {
  return text
    .split(/\[([^\]]+)\]/)
    .map((part, index) => ({ text: part, em: index % 2 === 1 }))
    .filter((part) => part.text !== "");
}
