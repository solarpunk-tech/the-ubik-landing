import { Link } from "@/lib/locale-link";
import { useTranslation } from "react-i18next";
import { ArrowRightIcon, CheckIcon } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { JsonLd } from "@/components/seo/JsonLd";
import { Seo } from "@/components/seo/Seo";
import { PageShell } from "@/components/landing/PageShell";
import { DiscussButton } from "@/components/landing/DiscussButton";
import { LiveSquare } from "@/components/landing/SupplierExampleCard";
import { useInView } from "@/lib/use-in-view";
import { BlueLattice } from "@/components/landing/BlueLattice";
import { StatCard } from "@/components/landing/StatCard";
import { HeroJourney } from "@/components/landing/iso-scenes/HeroJourney";
import { WorkflowVisual } from "@/components/landing/WorkflowVisuals";
import { OwnYourStack } from "@/components/landing/OwnYourStack";
import { AppIcon } from "@/components/landing/WorkflowPanels";
import { WorkflowStack, type DecisionFlowCopy, type WorkflowStackItem, type WorkflowStackLabels } from "@/components/landing/WorkflowStack";
import { cn } from "@/lib/utils";
import { featuredBlogPost } from "@/lib/landing-content";
import { workflowSlugs, workflowPath, type WorkflowCopy as WorkflowPageCopy } from "@/lib/workflows";
import { trackEvent } from "@/lib/posthog";

/* The loop verb lives on the card chip, not in a caption strip above the grid.
   One occurrence each: the chip labels its own card, so a separate
   Remember/Reason/Act line would have restated it a second time.
   Copy lives under home.platform.layers, in this order. */

type TeamCompany = {
  label: string;
  domain?: string;
  logo?: string;
};

const teamCompanies: readonly TeamCompany[] = [
  { label: "AZ Gems", domain: "azgems.com" },
  { label: "Sandhya Aqua", logo: "https://sandhyaaqua.com/wp-content/uploads/2020/07/SA-Logo.png" },
  { label: "Dr. Reddy's", domain: "drreddys.com" },
  { label: "Airtel", domain: "airtel.in" },
  { label: "Udaan", domain: "udaan.com" },
  { label: "Ola", logo: "https://upload.wikimedia.org/wikipedia/commons/0/0f/Ola_Cabs_logo.svg" },
  { label: "Walmart", domain: "walmart.com" },
  { label: "Whole Foods Market", domain: "wholefoodsmarket.com" },
  { label: "Costco", domain: "costco.com" },
  { label: "AquaExchange", domain: "aquaexchange.com" },
  { label: "ClearTax", domain: "cleartax.in" },
  { label: "Arintra", domain: "arintra.com" },
  { label: "Lumian", domain: "lumian.ai" },
  { label: "Housing", domain: "housing.com" }
] as const;

/* Bios are background, not job description. What each person does at ubik is
   already the whole page above them; what a buyer cannot tell from the product
   is who built it and what they saw before this. Role and bio live under
   home.team.profiles, in this order. */
const favicon = (domain: string) => (domain.startsWith("/") ? domain : `https://www.google.com/s2/favicons?domain=${domain}&sz=128`);
const companyLogo = (company: TeamCompany) => company.logo ?? favicon(company.domain ?? "");

/** Section heads are the title alone: the content under it does the explaining. */
function SectionHead({ id, title, inverse = false }: { id: string; title: string; inverse?: boolean }) {
  return <h2 id={id} className={cn("home-section-title !max-w-none", inverse && "text-primary-foreground")}>{title}</h2>;
}

/** The eight hero workflows as one wall, in the order an exporter's trade runs, front card full width. */
type StackItemCopy = DecisionFlowCopy & Pick<WorkflowStackItem, "title" | "href" | "stage" | "headline" | "outcome" | "steps" | "viz">;

function WorkflowLibrary() {
  const { t } = useTranslation();
  const labels = t("home.stack", { returnObjects: true }) as WorkflowStackLabels & { ctaDemo: string };
  const stackItems = t("home.stack.items", { returnObjects: true }) as Record<string, StackItemCopy>;
  const items: WorkflowStackItem[] = Object.entries(stackItems).map(([key, { title, href, stage, headline, outcome, steps, viz, ...flow }]) => ({
    key,
    href,
    title,
    stage,
    headline,
    outcome,
    steps,
    viz,
    flow,
    cta: href.startsWith("/workflows/") ? t("workflows.labels.seeWorkflow") : labels.ctaDemo,
    onOpen: () => trackEvent("workflow_card_clicked", { workflow: key, location: "home" })
  }));
  return (
    <section className="border-b border-border py-16 sm:py-24" aria-labelledby="home-workflows-title">
      <WorkflowStack
        items={items}
        labels={labels}
        viewAllHref="/workflows/"
        label={t("home.workflows.title")}
        heading={<SectionHead id="home-workflows-title" title={t("home.workflows.title")} />}
      />
    </section>
  );
}

type CardCopy = { label?: string; verb?: string; title: string; copy?: string };

type PilotWidgetCopy = {
  keys: { people: string; process: string; tech: string };
  ourTeam: string;
  mapped: string;
  connected: string;
  signsOff: string;
  rules: string;
  access: { app: string; label: string }[];
  approved: string;
  drafts: string;
  people: { before: string; after: string };
  time: { before: string; after: string; label: string };
  next: string;
};

type PilotStepCopy = { title: string; when: string };

/* The people in the workflow cards above, so the pilot reads as the same team. */
const pilotPeople = ["PN", "RK", "HC"];

const fade = (on: boolean, delay: number) => ({
  className: cn("transition-all duration-500", on ? "opacity-100" : "translate-y-1 opacity-0"),
  style: { transitionDelay: `${delay}ms` }
});

/**
 * The small picture under each pilot step: the same three rows on every card (people, process,
 * tech), each drawn differently, so the four read as one system that moves. Agents live in the
 * tech row; blue squares are only what agents prepared.
 */
function PilotRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="pilot-row">
      <span className="pilot-key">{label}</span>
      <span className="pilot-val">{children}</span>
    </div>
  );
}

function PilotWidget({ step, copy, on }: { step: number; copy: PilotWidgetCopy; on: boolean }) {
  const k = copy.keys;
  const late = (delay: number, extra?: string | false) => ({ className: cn("transition-opacity duration-500", on ? "opacity-100" : "opacity-0", extra), style: { transitionDelay: `${delay}ms` } });
  if (step === 0) {
    return (
      <div className="pilot-rows">
        <PilotRow label={k.people}>
          {pilotPeople.map((initials, index) => (
            <span key={initials} {...fade(on, index * 90)}>
              <span className="wf-avatar is-person pilot-avatar">{initials}</span>
            </span>
          ))}
          <span className="pilot-plus" aria-hidden>+</span>
          <span {...fade(on, 360)}>
            <span className="pilot-ours">
              <img src="/logos/ubik-app-icon.png" alt="" />
              {copy.ourTeam}
            </span>
          </span>
        </PilotRow>
        <PilotRow label={k.process}>
          <span className="pilot-steps" aria-label={copy.mapped}>
            {Array.from({ length: 5 }, (_, index) => (
              <i key={index} className={on ? "is-on" : undefined} style={{ transitionDelay: `${500 + index * 140}ms` }} />
            ))}
          </span>
        </PilotRow>
        <PilotRow label={k.tech}>
          {copy.access.map((row, index) => (
            <span key={row.app} {...fade(on, 1200 + index * 120)}>
              <AppIcon app={row.app} className="pilot-app" />
            </span>
          ))}
          <span {...late(1600)}>{copy.connected}</span>
        </PilotRow>
      </div>
    );
  }
  if (step === 1) {
    return (
      <div className="pilot-rows">
        <PilotRow label={k.people}>
          <span className="wf-avatar is-person pilot-avatar">{pilotPeople[0]}</span>
          <span>{copy.signsOff}</span>
        </PilotRow>
        <PilotRow label={k.process}>
          <span className={cn("pilot-tick", on && "is-on")} style={{ transitionDelay: "300ms" }}>
            <CheckIcon weight="bold" />
          </span>
          <span>{copy.rules}</span>
        </PilotRow>
        <PilotRow label={k.tech}>
          {copy.access.map((row, index) => (
            <span key={row.app} {...late(600 + index * 200, cn("pilot-perm", index === copy.access.length - 1 && "is-gated"))}>
              <AppIcon app={row.app} className="pilot-app" />
              {row.label}
            </span>
          ))}
        </PilotRow>
      </div>
    );
  }
  if (step === 2) {
    return (
      <div className="pilot-rows">
        <PilotRow label={k.people}>
          <span className="pilot-cells">
            {Array.from({ length: 6 }, (_, index) => (
              <i key={index} className={cn("is-check", on && "is-on")} style={{ transitionDelay: `${800 + index * 120}ms` }}>
                <CheckIcon weight="bold" />
              </i>
            ))}
          </span>
        </PilotRow>
        <PilotRow label={k.process}>
          <span {...late(1600, "pilot-ok")}>{copy.approved}</span>
        </PilotRow>
        <PilotRow label={k.tech}>
          <span className="pilot-cells">
            {Array.from({ length: 6 }, (_, index) => (
              <i key={index} className={cn("is-agent", on && "is-on")} style={{ transitionDelay: `${200 + index * 120}ms` }} />
            ))}
          </span>
          <span>{copy.drafts}</span>
        </PilotRow>
      </div>
    );
  }
  return (
    <div className="pilot-rows">
      <PilotRow label={k.people}>
        <span className="pilot-crowd">
          {Array.from({ length: 12 }, (_, index) => (
            <i key={index} className={cn(index >= 2 && on && "is-freed")} style={{ transitionDelay: `${300 + (11 - index) * 60}ms` }} />
          ))}
        </span>
        <span className="tabular-nums pilot-delta">
          <s>{copy.people.before}</s> {copy.people.after}
        </span>
      </PilotRow>
      <PilotRow label={k.process}>
        <span className="tabular-nums pilot-delta">
          <s>{copy.time.before}</s> {copy.time.after}
        </span>
        <span>{copy.time.label}</span>
      </PilotRow>
      <PilotRow label={k.tech}>
        <span {...late(1200, "pilot-next")}>
          {copy.next}
          <ArrowRightIcon aria-hidden className="size-3 text-primary-text" />
        </span>
      </PilotRow>
    </div>
  );
}

/** One pilot step. Each card watches itself, so on a phone the widgets play as each card arrives. */
function PilotStep({ step, index, widget }: { step: PilotStepCopy; index: number; widget: PilotWidgetCopy }) {
  const { ref, inView } = useInView<HTMLLIElement>({ threshold: 0.45 });
  return (
    <li ref={ref} className="relative flex min-w-0 flex-col">
      <span className="relative z-10 flex items-center gap-2.5">
        <span className={cn("inline-flex size-8 items-center justify-center rounded-lg border text-[12.5px] font-medium tabular-nums transition-colors duration-500", inView ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background text-primary-text")} style={{ transitionDelay: `${index * 250}ms` }}>
          0{index + 1}
        </span>
        <span className="bg-background pr-2 text-[13px] font-medium tabular-nums">{step.when}</span>
      </span>
      <BlueLattice edge="bottom" className="mt-4 flex flex-1 flex-col rounded-2xl border border-border bg-card p-5 shadow-sm">
        <h3 className="text-xl font-semibold">{step.title}</h3>
        <div className="mt-auto pt-5">
          <div className="rounded-xl border border-border bg-card px-3.5 py-1">
            <PilotWidget step={index} copy={widget} on={inView} />
          </div>
        </div>
      </BlueLattice>
    </li>
  );
}

function PilotSteps() {
  const { t } = useTranslation();
  const steps = t("home.pilot.steps", { returnObjects: true }) as PilotStepCopy[];
  const widget = t("home.pilot.widget", { returnObjects: true }) as PilotWidgetCopy;
  const { ref, inView } = useInView<HTMLOListElement>({ threshold: 0.3 });
  return (
    <section className="home-pilot border-b border-border" aria-labelledby="home-pilot-title">
      <div className="container-page py-16 sm:py-24">
        <div className="flex flex-col gap-6">
          <h2 id="home-pilot-title" className="home-section-title !max-w-none">{t("home.pilot.title")}</h2>
          <div className="flex flex-wrap items-center gap-3">
            <DiscussButton location="pilot" />
            <Button asChild variant="outline" size="lg" className="home-secondary-action">
              <Link to="/pricing/">{t("cta.pricing")}</Link>
            </Button>
          </div>
        </div>
        <ol ref={ref} className="relative mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-5">
          {/* The track the steps sit on; the square walks it once the row is on screen. */}
          <span aria-hidden className="absolute left-4 right-4 top-4 hidden h-px bg-[linear-gradient(90deg,hsl(var(--border-strong))_50%,transparent_0)] bg-[length:8px_1px] lg:block">
            {inView ? <LiveSquare className="lane-runner absolute -top-[3px] left-0 size-1.5" /> : null}
          </span>
          {steps.map((step, index) => (
            <PilotStep key={step.title} step={step} index={index} widget={widget} />
          ))}
        </ol>
      </div>
    </section>
  );
}

type FaqCopy = { q: string; a: string };

/* Plain <details>: the answers are in the HTML whether or not a reader (or a
   crawler) opens them, and the same list feeds the FAQPage structured data. */
function HomeFaq({ items }: { items: FaqCopy[] }) {
  const { t } = useTranslation();
  return (
    <section className="home-faq border-t border-border" aria-labelledby="home-faq-title">
      <div className="container-page grid gap-10 py-16 sm:py-24 lg:grid-cols-[0.7fr_1.3fr]">
        <h2 id="home-faq-title" className="home-section-title">{t("home.faq.title")}</h2>
        <div className="border-t border-border">
          {items.map((item) => (
            <details key={item.q} className="group border-b border-border py-5">
              <summary className="cursor-pointer list-none text-lg font-semibold marker:hidden">
                <span className="flex items-start justify-between gap-6">
                  {item.q}
                  <span aria-hidden className="text-primary transition-transform group-open:rotate-45">+</span>
                </span>
              </summary>
              <p className="mt-3 max-w-3xl text-base leading-7 text-muted-foreground">{item.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

export default function Index() {
  const { t } = useTranslation();
  const scale = t("home.hero.scale", { returnObjects: true }) as { value: string; label: string; note: string }[];
  const faq = t("home.faq.items", { returnObjects: true }) as FaqCopy[];

  return (
    <PageShell>
      <Seo
        title={t("home.seo.title")}
        description={t("home.seo.description")}
        canonical="https://theubik.com/"
        image="/og-image.jpg?v=4"
        imageAlt="ubik: decision-making engine for importers and exporters, reading email, conversations and the ERP. An engraving of a harbour quay piled with food cargo, dairy, soy, grain and fruit beside a cargo ship."
      />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "SoftwareApplication",
          name: "ubik",
          applicationCategory: "BusinessApplication",
          description: t("home.hero.definition"),
          operatingSystem: "Web"
        }}
      />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: faq.map((item) => ({
            "@type": "Question",
            name: item.q,
            acceptedAnswer: { "@type": "Answer", text: item.a }
          }))
        }}
      />

      <main className="home-minimal overflow-hidden">
        <section className="home-hero relative border-b border-border">
          <div className="container-page relative z-10 pt-16 sm:pt-24">
            <div className="mx-auto flex max-w-3xl flex-col items-center text-center lg:max-w-none">
              <h1 className="home-display max-w-5xl text-balance" style={{ fontSize: "clamp(2.4rem, 4.6vw, 4.8rem)" }}>
                {t("home.hero.titleLead")} <em>{t("home.hero.titleEmphasis")}</em>
              </h1>
              <p className="mt-6 max-w-2xl text-lg leading-8 text-muted-foreground lg:max-w-none lg:whitespace-nowrap">{t("home.hero.lede")}</p>
              <div className="mt-8 flex flex-wrap justify-center gap-3">
                <DiscussButton location="hero" />
              </div>
            </div>
          </div>

          <div className="container-page relative z-20 mt-10 sm:mt-14">
            <HeroJourney />
          </div>

          <div className="container-page relative z-10 pb-12 pt-6 sm:pb-16">
            {/* Stat cards: figures that count up over a dithered gradient. */}
            <div className="grid gap-4 sm:grid-cols-2">
              {scale.map(({ value, label, note }, index) => (
                <StatCard key={label} label={label} value={value} note={note} />
              ))}
            </div>
          </div>

          {/* Team credentials follow the numbers, labelled as what they are; customer stories
              replace or join them only with permission. */}
          <div className="container-page relative z-10">
            <div className="founder-company-row" aria-label={t("home.team.companiesAria")}>
              <span className="founder-company-label">{t("home.evidence.label")}</span>
              <div className="founder-company-ticker logo-ticker-fade">
                <div className="logo-ticker-track">
                  {[...teamCompanies, ...teamCompanies].map((company, index) => (
                    <span key={`${company.label}-${index}`}>
                      <img src={companyLogo(company)} alt="" loading="lazy" />
                      <small>{company.label}</small>
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        <WorkflowLibrary />

        <OwnYourStack />

        <PilotSteps />

        <section className="home-closing">
          <div className="container-page py-16 sm:py-24">
            <div className="closing-cta">
              <div>
                <h2 className="home-section-title closing-cta-title">{t("home.closing.title")}</h2>
                <p className="mt-3 text-sm text-muted-foreground">
                  {t("home.closing.pricing")}{" "}
                  <Link to="/pricing/" className="font-semibold text-primary hover:underline">{t("cta.pricing")}</Link>
                </p>
              </div>
              <DiscussButton location="closing" />
            </div>
          </div>
        </section>

        <HomeFaq items={faq} />

        <section className="home-journal border-t border-border">
          <div className="container-page grid gap-8 py-16 sm:py-24 lg:grid-cols-[0.7fr_1.3fr] lg:items-end">
            <div>
              <h2 className="home-section-title">{t("home.journal.title")}</h2>
            </div>
            <div className="border-l-2 border-primary pl-6 sm:pl-8">
              <h3 className="max-w-2xl text-2xl font-semibold leading-tight sm:text-3xl">{featuredBlogPost.title}</h3>
              <Link to="/blog/" className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline">{t("home.journal.readLatest")} <ArrowRightIcon /></Link>
            </div>
          </div>
        </section>
      </main>
    </PageShell>
  );
}
