import { Fragment, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  AppleLogoIcon,
  AppStoreLogoIcon,
  CheckIcon,
  CopyIcon,
  DownloadSimpleIcon,
  GooglePlayLogoIcon,
  InfoIcon,
  WindowsLogoIcon
} from "@phosphor-icons/react";
import { PageShell } from "@/components/landing/PageShell";
import { DesktopTour } from "@/components/landing/download/DesktopTour";
import { InstallGuide } from "@/components/landing/download/InstallGuide";
import { StripHero } from "@/components/landing/download/StripHero";
import { Seo } from "@/components/seo/Seo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { pageLoaders } from "@/lib/i18n-data";
import { chromeExtension } from "@/lib/links";
import { useDownloadLinks } from "@/lib/use-download-links";
import { splitEmphasis, useStrings } from "@/lib/use-localized";
import { detectOS, type OS } from "@/lib/use-detected-os";
import { trackEvent } from "@/lib/posthog";

// Copy on this page is sourced from the desktop app repo (ubik-meetings origin/main);
// DesktopTour.tsx lists the file behind each chapter.

type DownloadChoice = "mac" | "windows";
type GuideChoice = DownloadChoice | "chrome";

type DownloadOption = {
  id: DownloadChoice;
  os: OS;
  label: string;
  cta: string;
  fileLabel: string;
  chip: string;
};

type MobileOption = {
  id: "app_store" | "google_play";
  label: string;
  storeUrl: string | null;
};

const mobileOptions: MobileOption[] = [
  {
    id: "app_store",
    label: "App Store",
    storeUrl: "https://apps.apple.com/us/app/ubik-app/id6808150067"
  },
  {
    id: "google_play",
    label: "Google Play",
    storeUrl: "https://play.google.com/store/apps/details?id=technology.solarpunk.ubik.capture"
  }
];

const downloadOptions: DownloadOption[] = [
  {
    id: "mac",
    os: "mac",
    label: "Mac",
    cta: "Download for Mac",
    fileLabel: "Ubik-universal.dmg",
    chip: "Apple silicon + Intel",
  },
  {
    id: "windows",
    os: "windows",
    label: "Windows",
    cta: "Download for Windows",
    fileLabel: "Ubik-Setup.exe",
    chip: "Windows 10+",
  }
];

const callApps = [
  { label: "Google Meet", domain: "meet.google.com" },
  { label: "Zoom", domain: "zoom.us" },
  { label: "Microsoft Teams", domain: "teams.microsoft.com" },
  { label: "Webex", domain: "webex.com" }
];

const kickerClass = "tabular-nums text-[12.5px] font-medium text-muted-foreground";

function getInitialChoice(requested: string | null): DownloadChoice {
  if (requested === "windows") return "windows";
  if (requested === "mac") return "mac";
  return detectOS() === "windows" ? "windows" : "mac";
}

const guideOptions: { id: GuideChoice; label: string }[] = [
  ...downloadOptions.map(({ id, label }) => ({ id, label })),
  { id: "chrome", label: "Chrome" }
];

function favicon(domain: string, size = 64) {
  return `https://www.google.com/s2/favicons?domain=${domain}&sz=${size}`;
}

function getDownloadHref(choice: DownloadChoice, links: ReturnType<typeof useDownloadLinks>) {
  if (choice === "windows") return links.windows;
  return links.mac;
}

export default function Download() {
  const tr = useStrings(pageLoaders);
  const links = useDownloadLinks();
  const [params] = useSearchParams();
  const [selectedId, setSelectedId] = useState<DownloadChoice>(() => getInitialChoice(params.get("os")));
  const [guideId, setGuideId] = useState<GuideChoice>(() => (params.get("os") === "chrome" ? "chrome" : getInitialChoice(params.get("os"))));
  const [copied, setCopied] = useState(false);
  const [showInstallGuide, setShowInstallGuide] = useState(false);

  const guide = guideOptions.find((option) => option.id === guideId) ?? guideOptions[0];

  // Browsers block links to chrome:// pages, so people paste the address themselves.
  function copyExtensionsAddress() {
    navigator.clipboard?.writeText("chrome://extensions").then(() => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 4000);
    }, () => undefined);
  }

  function handleChromeClick() {
    setGuideId("chrome");
    setShowInstallGuide(true);
    trackEvent("download_clicked", { os: "chrome", build: "chrome_extension_zip", version: chromeExtension.version });
    document.getElementById("install")?.scrollIntoView({ block: "start" });
  }

  function handleDownloadClick(option: DownloadOption) {
    setShowInstallGuide(true);
    trackEvent("download_clicked", { os: option.os, build: option.id, version: links.version });
  }

  return (
    <PageShell>
      <Seo
        title={tr("Download ubik for Mac and Windows")}
        description={tr("The ubik desktop app for Mac and Windows: meeting notes without a bot on the call, dictation into any app, Ask about the window you are in, and your tasks, mail and calendar in one pop-up.")}
      />
      <main className="relative overflow-hidden">
        <section className="meetings-brand-hero relative border-b">
          <div className="container-page relative z-10 py-14 sm:py-16">
            <div>
              <h1 className="text-4xl font-semibold leading-tight sm:text-5xl lg:text-6xl">
                {tr("ubik lives across your devices to reach where you are")}
              </h1>
            </div>

            <StripHero />

            <div className="mt-10 grid gap-px border bg-border text-foreground sm:grid-cols-2 lg:grid-cols-4">
              {downloadOptions.map((option) => {
                const href = getDownloadHref(option.id, links);
                const OptionIcon = option.os === "windows" ? WindowsLogoIcon : AppleLogoIcon;
                const isSelected = option.id === selectedId;

                return (
                  <div key={option.id} className="flex flex-col gap-3 bg-card p-5">
                    <div className="flex items-start justify-between gap-3">
                      <span className="inline-flex items-center gap-2 text-base font-semibold text-foreground">
                        <OptionIcon
                          weight="fill"
                          className={isSelected ? "text-primary" : "text-muted-foreground"}
                          aria-hidden
                        />
                        {option.label}
                      </span>
                      <Badge variant="outline" className="tabular-nums text-[0.62rem]">
                        {tr(option.chip)}
                      </Badge>
                    </div>
                    <p className="tabular-nums text-[0.66rem] text-muted-foreground">{option.fileLabel}</p>
                    <Button asChild size="lg" variant={isSelected ? "default" : "outline"} className="mt-auto w-full">
                      <a
                        href={href}
                        aria-current={isSelected ? "true" : undefined}
                        onClick={() => {
                          setSelectedId(option.id);
                          setGuideId(option.id);
                          handleDownloadClick(option);
                        }}
                      >
                        <DownloadSimpleIcon data-icon="inline-start" aria-hidden />
                        {tr(option.cta)}
                      </a>
                    </Button>
                  </div>
                );
              })}
              {mobileOptions.map((option) => {
                const OptionIcon = option.id === "app_store" ? AppStoreLogoIcon : GooglePlayLogoIcon;
                const live = Boolean(option.storeUrl);

                return (
                  <div key={option.id} className={`flex flex-col gap-3 bg-card p-5 ${live ? "" : "opacity-70"}`}>
                    <div className="flex items-start justify-between gap-3">
                      <span className="inline-flex items-center gap-2 text-base font-semibold text-foreground">
                        <OptionIcon weight={live ? "fill" : "regular"} className={live ? "text-primary" : "text-muted-foreground"} aria-hidden />
                        {option.label}
                      </span>
                      <Badge
                        variant="outline"
                        className={live ? "shrink-0 tabular-nums text-[0.62rem]" : "shrink-0 border-primary/30 tabular-nums text-[0.62rem] text-primary"}
                      >
                        {live ? (option.id === "app_store" ? "iPhone" : "Android") : tr("Coming soon")}
                      </Badge>
                    </div>
                    <p className="tabular-nums text-[0.66rem] text-muted-foreground">{tr(live ? (option.id === "app_store" ? "iPhone and iPad" : "Capture app") : "iPhone and iPad")}</p>
                    {live ? (
                      <Button asChild size="lg" variant="outline" className="mt-auto w-full">
                        <a
                          href={option.storeUrl!}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => trackEvent("download_clicked", { os: option.id === "app_store" ? "ios" : "android", build: option.id })}
                        >
                          <OptionIcon data-icon="inline-start" aria-hidden />
                          {tr(option.id === "app_store" ? "Download on the App Store" : "Get it on Google Play")}
                        </a>
                      </Button>
                    ) : (
                      <Button size="lg" variant="outline" className="mt-auto w-full" disabled aria-disabled="true">
                        <AppStoreLogoIcon data-icon="inline-start" aria-hidden />
                        App Store
                      </Button>
                    )}
                  </div>
                );
              })}
              <div className="flex flex-col gap-4 bg-card p-5 sm:col-span-2 sm:flex-row sm:items-center sm:justify-between lg:col-span-4">
                <div className="flex flex-col gap-2">
                  <span className="inline-flex items-center gap-2 text-base font-semibold text-foreground">
                    <img src="/logos/chrome.svg" alt="" className="size-5" />
                    Chrome
                    <Badge variant="outline" className="tabular-nums text-[0.62rem]">
                      {tr("Early version")}
                    </Badge>
                  </span>
                  <p className="max-w-2xl text-sm leading-6 text-muted-foreground">
                    {tr("Better meetings, browsing and social media work, right from your browser.")}
                  </p>
                </div>
                <Button asChild size="lg" variant="outline" className="w-full shrink-0 sm:w-auto">
                  <a href={chromeExtension.zip} download="ubik-for-chrome.zip" onClick={handleChromeClick}>
                    <img src="/logos/chrome.svg" alt="" data-icon="inline-start" className="size-4" />
                    {tr("Download for Chrome")}
                  </a>
                </Button>
              </div>
            </div>
          </div>
        </section>

        <section className="container-page section-y" aria-labelledby="desktop-tour-title">
          <div className="max-w-3xl">
            <h2 id="desktop-tour-title" className="text-3xl font-semibold leading-tight sm:text-4xl">
              {splitEmphasis(tr("What the desktop app [does]")).map((part, index) =>
                part.em ? <em key={index} className="not-italic text-primary">{part.text}</em> : <Fragment key={index}>{part.text}</Fragment>
              )}
            </h2>
          </div>
          <div className="mt-10">
            <DesktopTour />
          </div>
          <div className="mt-12 border-y py-6">
            <p className={kickerClass}>{tr("Offers to record calls in")}</p>
            <div className="mt-4 flex flex-wrap items-center gap-x-8 gap-y-3">
              {callApps.map((tool) => (
                <div key={tool.label} className="inline-flex items-center gap-2 text-sm font-medium">
                  <img src={favicon(tool.domain)} alt="" className="size-4" />
                  {tool.label}
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="install" className="container-page scroll-mt-24 pb-16 sm:pb-20">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h2 className="text-2xl font-semibold sm:text-3xl">{tr("Install on {{label}}", { label: guide.label })}</h2>
            <div className="inline-flex border" role="group" aria-label={tr("Operating system")}>
              {guideOptions.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  aria-pressed={option.id === guideId}
                  onClick={() => setGuideId(option.id)}
                  className={`h-9 px-4 text-sm font-medium ${option.id === guideId ? "bg-primary text-primary-foreground" : "bg-card text-foreground hover:bg-secondary"}`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>
          <div className="mt-8">
            <InstallGuide os={guide.id} />
          </div>
          {guide.id === "chrome" ? (
            <div className="mt-6 flex max-w-3xl flex-col items-start gap-4">
              <Button type="button" variant="outline" onClick={copyExtensionsAddress}>
                {copied ? <CheckIcon data-icon="inline-start" aria-hidden /> : <CopyIcon data-icon="inline-start" aria-hidden />}
                <span aria-live="polite">{copied ? tr("Copied. Paste it in a new tab") : tr("Copy chrome://extensions")}</span>
              </Button>
              <p className="text-sm leading-6 text-muted-foreground">
              {tr("To update, download it again and drag it on the same way. Do not remove ubik first: that erases what it saved in that browser.")}
              </p>
            </div>
          ) : null}
          {showInstallGuide ? (
            <div className="mt-6 flex max-w-3xl gap-3 border border-primary/30 bg-primary/5 p-5">
              <InfoIcon className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
              <p className="text-sm leading-6 text-foreground">
                <strong className="text-foreground">{tr("Download started for {{label}}", { label: guide.label })}</strong>
              </p>
            </div>
          ) : null}
        </section>
      </main>
    </PageShell>
  );
}
