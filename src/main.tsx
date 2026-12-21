import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { I18nextProvider } from "react-i18next";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Toaster } from "@/components/ui/sonner";
import App from "./App";
import i18n, { activateLanguage } from "./lib/i18n";
import { splitLocale } from "./lib/locale-routing";
import { initPostHog } from "./lib/posthog";
import { applyMatrixDrift } from "./lib/matrix-drift";
import "./index.css";

initPostHog();
applyMatrixDrift();

async function start() {
  const rootElement = document.getElementById("root")!;
  // Keep the prerendered copy on screen until the real page is ready (RevealApp).
  if (document.getElementById("prerender")) rootElement.hidden = true;

  // The URL decides the language. Load its bundles before the first render, so a
  // /es/ page never paints in English; the prerendered copy covers the wait.
  await activateLanguage(splitLocale(window.location.pathname).lang);

  ReactDOM.createRoot(rootElement).render(
    <React.StrictMode>
      <I18nextProvider i18n={i18n}>
        <BrowserRouter>
          <TooltipProvider>
            <App />
            <Toaster position="bottom-right" />
          </TooltipProvider>
        </BrowserRouter>
      </I18nextProvider>
    </React.StrictMode>
  );
}

void start();
