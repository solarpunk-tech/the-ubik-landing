import i18n from "i18next";
import { initReactI18next } from "react-i18next";

import en from "../locales/en/common.json";
import { pageLoaders, workflowRunLoaders } from "./i18n-data";
import { preloadDicts } from "./use-localized";

/**
 * Locales are loaded on demand.
 *
 * This glob is deliberately NOT eager: there are 24 locale files totalling
 * ~192KB, and an eager glob put every one of them in the main bundle so each
 * visitor downloaded 24 languages in order to read one. English ships inline
 * (it is the fallback and the overwhelmingly common case) and any other
 * language is fetched as its own chunk when it is actually selected.
 */
const localeLoaders = import.meta.glob("../locales/*/common.json") as Record<
  string,
  () => Promise<{ default: Record<string, string> }>
>;

const localeByLang = Object.entries(localeLoaders).reduce<
  Record<string, () => Promise<{ default: Record<string, string> }>>
>((acc, [path, loader]) => {
  const lang = path.split("/").at(-2);
  if (lang) acc[lang] = loader;
  return acc;
}, {});

/**
 * On: the translated pages have their own URLs (/es/, /nl/, /pt/; English stays
 * at the root), so the header shows the language switcher. The URL alone picks
 * the language. The browser language is never consulted and nothing redirects,
 * so crawlers and visitors at the root always get English. The switcher moves
 * between equivalent URLs and remembers the choice (see locale-routing.ts).
 * The translation job keeps es/pt/nl current.
 */
export const LANGUAGE_SWITCHER_ENABLED = true;

export const LANGUAGE_STORAGE_KEY = "ubik-lang";
export const LANGUAGE_EXPLICIT_STORAGE_KEY = "ubik-lang-explicit";
export const supportedLanguages = Object.keys(localeByLang).sort();

const loaded = new Set<string>(["en"]);

/** Fetches a locale bundle and registers it, then re-renders with it applied. */
export async function ensureLanguage(language: string) {
  const lang = language.split("-")[0];
  if (loaded.has(lang) || !localeByLang[lang]) return;
  try {
    const mod = await localeByLang[lang]();
    i18n.addResourceBundle(lang, "common", mod.default, true, true);
    loaded.add(lang);
    // Nudge i18next so components re-read the newly available strings.
    if (i18n.resolvedLanguage === lang || i18n.language === lang) {
      await i18n.changeLanguage(lang);
    }
  } catch {
    // Network hiccup on a locale chunk — English stays in place as fallback.
  }
}

function clearStoredLanguage() {
  localStorage.removeItem(LANGUAGE_STORAGE_KEY);
  localStorage.removeItem(LANGUAGE_EXPLICIT_STORAGE_KEY);
  document.cookie = `${LANGUAGE_STORAGE_KEY}=; Max-Age=0; path=/; SameSite=Lax`;
}

export function persistExplicitLanguage(language: string) {
  if (typeof window === "undefined") return;

  const normalizedLanguage = language.split("-")[0];
  if (!supportedLanguages.includes(normalizedLanguage)) {
    clearStoredLanguage();
    return;
  }

  localStorage.setItem(LANGUAGE_EXPLICIT_STORAGE_KEY, "true");
  localStorage.setItem(LANGUAGE_STORAGE_KEY, normalizedLanguage);
  document.cookie = `${LANGUAGE_STORAGE_KEY}=${encodeURIComponent(normalizedLanguage)}; Max-Age=31536000; path=/; SameSite=Lax`;
}

i18n
  .use(initReactI18next)
  .init({
    // The URL decides the language (see activateLanguage); everything starts as English.
    lng: "en",
    resources: { en: { common: en } },
    partialBundledLanguages: true,
    supportedLngs: supportedLanguages,
    nonExplicitSupportedLngs: true,
    load: "languageOnly",
    fallbackLng: "en",
    defaultNS: "common",
    interpolation: { escapeValue: false },
    showSupportNotice: false
  });

/** Loads everything a language needs (UI strings plus the in-code dictionaries) without switching to it. */
export async function loadLanguage(language: string) {
  const lang = language.split("-")[0];
  await Promise.all([ensureLanguage(lang), preloadDicts(lang, [workflowRunLoaders, pageLoaders])]);
}

/**
 * Makes `language` the active one, loading its bundles first. Awaited before the
 * first client render and before every prerendered page, so there is no English
 * flash and the static HTML is already in the right language.
 */
export async function activateLanguage(language: string) {
  const lang = language.split("-")[0];
  await loadLanguage(lang);
  if (i18n.language !== lang) await i18n.changeLanguage(lang);
}

export default i18n;
