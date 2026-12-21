import { forwardRef } from "react";
import {
  Link as RouterLink,
  NavLink as RouterNavLink,
  useLocation,
  useNavigate,
  type LinkProps,
  type NavLinkProps,
  type To
} from "react-router-dom";
import { localizePath, splitLocale, type SiteLanguage } from "@/lib/locale-routing";

/** The language of the current URL: /es/... is Spanish, everything else English. */
export function useLocale(): SiteLanguage {
  return splitLocale(useLocation().pathname).lang;
}

function localizeTo(to: To, lang: SiteLanguage): To {
  if (typeof to === "string") return localizePath(to, lang);
  if (to.pathname) return { ...to, pathname: localizePath(to.pathname, lang) };
  return to;
}

/** Keeps an internal path in the current language (when that page is translated). */
export function useLocalizedPath() {
  const lang = useLocale();
  return (to: string) => localizePath(to, lang);
}

/** `navigate`, staying in the current language. */
export function useLocalizedNavigate() {
  const navigate = useNavigate();
  const lang = useLocale();
  return (to: string) => navigate(localizePath(to, lang));
}

/** Drop-in for react-router's Link: internal links on a /xx/ page stay under /xx/. English-only pages keep their root URL. */
export const Link = forwardRef<HTMLAnchorElement, LinkProps>(function Link({ to, ...props }, ref) {
  return <RouterLink ref={ref} to={localizeTo(to, useLocale())} {...props} />;
});

/** Drop-in for react-router's NavLink, with the same language handling as Link. */
export const NavLink = forwardRef<HTMLAnchorElement, NavLinkProps>(function NavLink({ to, ...props }, ref) {
  return <RouterNavLink ref={ref} to={localizeTo(to, useLocale())} {...props} />;
});
