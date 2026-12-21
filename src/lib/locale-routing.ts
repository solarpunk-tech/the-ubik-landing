/**
 * Per-language URLs. English lives at the root (/pricing/); Spanish, Dutch and
 * Portuguese live under /es/, /nl/ and /pt/ with the same paths. The URL alone
 * decides the language: nothing here (or anywhere) redirects on browser
 * language, so crawlers always see English at the root.
 *
 * Legal, security, admin-guide and blog pages are English-only: they have no
 * /xx/ variant, and links to them from a /xx/ page go to the root URL.
 */
export const SITE_ORIGIN = "https://theubik.com";

export const SITE_LANGUAGES = ["en", "es", "nl", "pt"] as const;
export type SiteLanguage = (typeof SITE_LANGUAGES)[number];

/** Languages with a URL prefix (everything but English). */
export const PREFIXED_LANGUAGES = ["es", "nl", "pt"] as const;

/** Language names are written in their own language, so a visitor can find theirs. */
export const LANGUAGE_NAMES: Record<SiteLanguage, string> = {
  en: "English",
  es: "Español",
  nl: "Nederlands",
  pt: "Português"
};

/** og:locale values. */
export const OG_LOCALES: Record<SiteLanguage, string> = {
  en: "en_US",
  es: "es_ES",
  nl: "nl_NL",
  pt: "pt_PT"
};

const PREFIX_RE = /^\/(es|nl|pt)(?=\/|$)/;

/** "/es/pricing/" -> { lang: "es", path: "/pricing/" }; "/pricing/" -> { lang: "en", path: "/pricing/" }. */
export function splitLocale(pathname: string): { lang: SiteLanguage; path: string } {
  const match = PREFIX_RE.exec(pathname);
  if (!match) return { lang: "en", path: pathname || "/" };
  return { lang: match[1] as SiteLanguage, path: pathname.slice(match[0].length) || "/" };
}

const TRANSLATED_PATH_RE = /^\/(?:(?:workflows(?:\/[^/]+)?|platform|pricing|compare|demo|download)\/?)?$/;

/** True for the pages that exist in every language (the path must carry no language prefix). */
export function isTranslatedPath(path: string) {
  return TRANSLATED_PATH_RE.test(path);
}

/** Puts a language prefix on an internal path when that page is translated. Query and hash are kept. */
export function localizePath<T extends string>(to: T, lang: SiteLanguage): T | string {
  if (lang === "en" || !to.startsWith("/") || to.startsWith("//")) return to;
  const cut = to.search(/[?#]/);
  const path = cut === -1 ? to : to.slice(0, cut);
  const suffix = cut === -1 ? "" : to.slice(cut);
  if (PREFIX_RE.test(path) || !isTranslatedPath(path)) return to;
  return `/${lang}${path}${suffix}`;
}

/** The same page in another language, from any URL path (query and hash are kept). */
export function switchLanguagePath(to: string, lang: SiteLanguage) {
  const cut = to.search(/[?#]/);
  const pathname = cut === -1 ? to : to.slice(0, cut);
  const suffix = cut === -1 ? "" : to.slice(cut);
  const { path } = splitLocale(pathname);
  return `${localizePath(path, lang)}${suffix}`;
}

export const withTrailingSlash = (path: string) => (path.endsWith("/") ? path : `${path}/`);

/** hreflang alternates for a translated page, given its English path. */
export function hreflangAlternates(englishPath: string) {
  const path = withTrailingSlash(englishPath);
  return [
    ...SITE_LANGUAGES.map((lang) => ({ hreflang: lang as string, href: `${SITE_ORIGIN}${localizePath(path, lang)}` })),
    { hreflang: "x-default", href: `${SITE_ORIGIN}${path}` }
  ];
}
