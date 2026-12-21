import { useNavigate, useLocation } from "react-router-dom";
import { cn } from "@/lib/utils";
import { loadLanguage, persistExplicitLanguage } from "@/lib/i18n";
import { isTranslatedPath, LANGUAGE_NAMES, SITE_LANGUAGES, splitLocale, switchLanguagePath, type SiteLanguage } from "@/lib/locale-routing";

/**
 * Moves to the same page in another language. The language lives in the URL, so
 * this is a navigation: load the target language's bundles first (no English
 * flash), remember the choice, then go to the equivalent URL.
 */
export function useLanguageSwitch() {
  const navigate = useNavigate();
  const { pathname, search, hash } = useLocation();
  const { lang, path } = splitLocale(pathname);
  // English-only pages (legal, security, blog…) have no equivalent in another language.
  const available = isTranslatedPath(path);

  async function switchTo(next: SiteLanguage, onDone?: () => void) {
    if (next === lang) return;
    persistExplicitLanguage(next);
    await loadLanguage(next);
    navigate(switchLanguagePath(`${pathname}${search}${hash}`, next));
    onDone?.();
  }

  return { lang, available, switchTo };
}

/** Header dropdown (desktop). */
export function LanguageSelect({ className }: { className?: string }) {
  const { lang, available, switchTo } = useLanguageSwitch();
  if (!available) return null;
  return (
    <select
      aria-label="Language"
      value={lang}
      onChange={(event) => void switchTo(event.target.value as SiteLanguage)}
      className={cn("site-language h-8 border px-2 text-xs", className)}
    >
      {SITE_LANGUAGES.map((code) => (
        <option key={code} value={code} lang={code}>
          {LANGUAGE_NAMES[code]}
        </option>
      ))}
    </select>
  );
}

/** Row of language buttons for the mobile menu. */
export function LanguageList({ onDone }: { onDone?: () => void }) {
  const { lang, available, switchTo } = useLanguageSwitch();
  if (!available) return null;
  return (
    <div role="group" aria-label="Language" className="mt-6 flex flex-wrap gap-2">
      {SITE_LANGUAGES.map((code) => (
        <button
          key={code}
          type="button"
          lang={code}
          aria-pressed={code === lang}
          onClick={() => void switchTo(code, onDone)}
          className={cn(
            "h-9 border px-3 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            code === lang ? "border-foreground bg-foreground text-background" : "text-muted-foreground hover:text-foreground"
          )}
        >
          {LANGUAGE_NAMES[code]}
        </button>
      ))}
    </div>
  );
}
