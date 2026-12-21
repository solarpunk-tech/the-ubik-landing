import { lazy, Suspense, useEffect, useLayoutEffect } from "react";
import { Route, Routes, useLocation } from "react-router-dom";
import { DotLoader } from "@/components/landing/DotLoader";
import { useTranslation } from "react-i18next";
import { activateLanguage } from "@/lib/i18n";
import { PREFIXED_LANGUAGES, splitLocale } from "@/lib/locale-routing";
import { trackEvent } from "@/lib/posthog";

const Index = lazy(() => import("@/pages/Index"));
const Try = lazy(() => import("@/pages/Try"));
const Privacy = lazy(() => import("@/pages/Privacy"));
const Subprocessors = lazy(() => import("@/pages/Subprocessors"));
const Cookies = lazy(() => import("@/pages/Cookies"));
const Terms = lazy(() => import("@/pages/Terms"));
const SecurityMemo = lazy(() => import("@/pages/SecurityMemo"));
const HowItWorks = lazy(() => import("@/pages/HowItWorks"));
const Blog = lazy(() => import("@/pages/Blog"));
const Compare = lazy(() => import("@/pages/Compare"));
const Pricing = lazy(() => import("@/pages/Pricing"));
const Download = lazy(() => import("@/pages/Download"));
const GoogleWorkspaceAdminGuide = lazy(() => import("@/pages/GoogleWorkspaceAdminGuide"));
const Workflows = lazy(() => import("@/pages/Workflows"));
const WorkflowPage = lazy(() => import("@/pages/WorkflowPage"));
const Demo = lazy(() => import("@/pages/Demo"));
const NotFound = lazy(() => import("@/pages/NotFound"));

const useIsomorphicLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/**
 * The URL decides the language. The first render is already in the right one
 * (main.tsx and the prerender load it first); this follows later navigation,
 * such as the back button between /es/ and the English root.
 */
function LocaleSync() {
  const { pathname } = useLocation();
  const { lang } = splitLocale(pathname);
  const { i18n } = useTranslation();

  useIsomorphicLayoutEffect(() => {
    document.documentElement.lang = lang;
    if (i18n.language.split("-")[0] !== lang) void activateLanguage(lang);
  }, [lang, i18n]);

  return null;
}

function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [pathname]);

  return null;
}

/**
 * Prerendered pages ship their HTML in #prerender and mount React into a
 * hidden #root. This sits inside the Suspense boundary, so it only commits once
 * the route's lazy page has loaded; swapping any earlier would flash the
 * loader over content the visitor was already reading.
 */
function RevealApp() {
  useEffect(() => {
    document.getElementById("prerender")?.remove();
    const root = document.getElementById("root");
    if (root) root.hidden = false;
  }, []);

  return null;
}

function RouteChangeTracker() {
  const location = useLocation();

  useEffect(() => {
    trackEvent("$pageview", { $current_url: window.location.href, path: location.pathname });
  }, [location.pathname]);

  return null;
}

export default function App() {
  return (
    <>
      <LocaleSync />
      <ScrollToTop />
      <RouteChangeTracker />
      <Suspense
        fallback={
          <div className="grid min-h-dvh place-items-center bg-background text-foreground">
            <DotLoader />
          </div>
        }
      >
        <Routes>
          {/* Translated pages: the root is English, /es/, /nl/ and /pt/ serve the same paths. */}
          {["", ...PREFIXED_LANGUAGES.map((lang) => `/${lang}`)].flatMap((prefix) => [
            <Route key={`${prefix}/`} path={prefix || "/"} element={<Index />} />,
            <Route key={`${prefix}/platform`} path={`${prefix}/platform`} element={<HowItWorks />} />,
            <Route key={`${prefix}/pricing`} path={`${prefix}/pricing`} element={<Pricing />} />,
            <Route key={`${prefix}/compare`} path={`${prefix}/compare`} element={<Compare />} />,
            <Route key={`${prefix}/workflows`} path={`${prefix}/workflows`} element={<Workflows />} />,
            <Route key={`${prefix}/workflows/:slug`} path={`${prefix}/workflows/:slug`} element={<WorkflowPage />} />,
            <Route key={`${prefix}/demo`} path={`${prefix}/demo`} element={<Demo />} />,
            <Route key={`${prefix}/download`} path={`${prefix}/download`} element={<Download />} />
          ])}
          {/* English-only pages: root URLs, no /xx/ variants. */}
          <Route path="/try" element={<Try />} />
          <Route path="/legal/privacy" element={<Privacy />} />
          <Route path="/legal/subprocessors" element={<Subprocessors />} />
          <Route path="/legal/cookies" element={<Cookies />} />
          <Route path="/terms-of-service" element={<Terms />} />
          <Route path="/security" element={<SecurityMemo />} />
          <Route path="/google-workspace-admin-guide" element={<GoogleWorkspaceAdminGuide />} />
          <Route path="/blog" element={<Blog />} />
          <Route path="/blog/:slug" element={<Blog />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
        <RevealApp />
      </Suspense>
    </>
  );
}
