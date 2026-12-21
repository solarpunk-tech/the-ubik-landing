import { type FormEvent, useState } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import { Link } from "@/lib/locale-link";
import { motion, useReducedMotion } from "motion/react";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  CheckCircleIcon,
  SealCheckIcon,
  WarningDiamondIcon
} from "@phosphor-icons/react";
import { AiMonitorLayerArticle } from "@/components/blog/AiMonitorLayerVisuals";
import { DocumentMismatchesArticle, DocumentMismatchesFigure, SupplierUpdatesArticle, SupplierUpdatesFigure } from "@/components/blog/ImportOperationsArticles";
import { MarginLeakArticle } from "@/components/blog/MarginLeakVisuals";
import { DecisionTreeTable, OriginFlowMap, OriginPortraitRail, TariffDifferentialMatrix } from "@/components/blog/OriginRouletteVisuals";
import NotFound from "@/pages/NotFound";
import { PageShell } from "@/components/landing/PageShell";
import { SharePostPanel } from "@/components/landing/SharePostPanel";
import { MarginBleedFigure, MonitorGateFigure, OriginRouletteFigure } from "@/components/landing/iso-scenes/scenes";
import { JsonLd } from "@/components/seo/JsonLd";
import { Seo } from "@/components/seo/Seo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  aiMonitorPost,
  blogCategories,
  blogPosts,
  documentMismatchesPost,
  getBlogCategory,
  getBlogPostBySlug,
  getBlogPostCategorySlugs,
  formatNoteDate,
  getBlogPostCategoryTrail,
  marginLeakPost,
  originRoulettePost,
  supplierUpdatesPost,
  type BlogCategorySlug,
  type BlogPost
} from "@/lib/blog";
import { sourceNotes } from "@/lib/blog/origin-roulette";
import { captureError, trackEvent } from "@/lib/posthog";
import { cn } from "@/lib/utils";

type ArticleShellProps = {
  post: BlogPost;
  children: React.ReactNode;
};

const asymmetricBets = [
  {
    title: "India cooked 21/25 for EU retail beats Ecuadorian HLSO on margin",
    copy:
      "The India-EU tariff path and value-added processing depth create a better net-back story than raw HLSO. The risk is not the thesis; it is processor-level residue control and backup qualification."
  },
  {
    title: "Indonesia is the convex U.S. diversifier if certification holds",
    copy:
      "If radiation certification, residue discipline, and ADD review outcomes stay clean, Indonesia can undercut Ecuador on certain U.S. HLSO books. Position it as a small tranche, not the core book."
  },
  {
    title: "30-count vs 60-count decides India vs Ecuador",
    copy:
      "For large 30-count raw material, Ecuador’s farm-gate advantage can be decisive when the India-Ecuador gap closes. On 60-count, the gap is tighter, so India can still compete when processors protect margin through forex, cooked yield, and value-added conversion."
  }
];

const tripwires = [
  {
    title: "Disease risk to watch",
    copy:
      "Indonesia’s Java and Lampung recovery remains fragile, while Ecuador’s seasonal dry-to-rainy transition keeps Vibrio and WSSV on the stocking-density watchlist."
  },
  {
    title: "Regulatory tripwire",
    copy:
      "IEEPA-style tariff suspensions, ADD/CVD reviews, and EU forced-labour readiness can change landed cost faster than farm-gate price moves."
  },
  {
    title: "Where Vietnam re-export rules bite",
    copy:
      "HS 1605 entries need raw-material traceability, not only processing-country paperwork. The exact document set depends on whether the input is wild-caught or farmed."
  }
];

const wisdomChecks = [
  {
    claim: "Ecuador will keep undercutting India on price.",
    answer:
      "True for HLSO, weaker for cooked. Ecuador keeps the raw-material cost edge, but India’s cooked and breaded processing depth plus the EU FTA path changes the landed-cost math."
  },
  {
    claim: "The U.S. stays the highest-margin shrimp market.",
    answer:
      "Still true in some foodservice windows, but less automatic. Tariffs, cash deposits, and weaker U.S. import demand make EU cooked programs newly competitive."
  },
  {
    claim: "Vietnam’s IUU yellow card does not matter for shrimp.",
    answer:
      "It matters commercially for seafood-risk perception and wild-caught or processed wild inputs. For farmed vannamei, the tighter issues are residue control, establishment approvals, and raw-material traceability."
  }
];

function TradeNotesNewsletter({ source }: { source: string }) {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "submitting" | "success" | "error">("idle");
  const [message, setMessage] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const normalizedEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setStatus("error");
      setMessage("Enter a valid email address.");
      return;
    }

    setStatus("submitting");
    setMessage("");

    try {
      const response = await fetch("/.netlify/functions/newsletter-subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: normalizedEmail, source }),
      });
      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        // The function returns its request id on failure; show it so a reader
        // who writes in can quote it, and send it with the error report.
        const requestId = typeof data.request_id === "string" ? data.request_id : "";
        const base = typeof data.message === "string" ? data.message : "Could not subscribe this email right now.";
        if (response.status >= 500) {
          captureError(new Error(`newsletter-subscribe ${response.status}`), {
            request_id: requestId || undefined,
            status: response.status,
            source,
          });
        }
        throw new Error(requestId ? `${base} (reference ${requestId})` : base);
      }

      setStatus("success");
      setMessage("Subscribed to Trade Notes.");
      setEmail("");
      trackEvent("trade_notes_subscribed", { source });
    } catch (error) {
      setStatus("error");
      setMessage(error instanceof Error ? error.message : "Could not subscribe this email right now.");
    }
  }

  return (
    <section className="trade-notes-newsletter rounded-xl border bg-card p-5 text-foreground sm:p-6 dark:bg-shell dark:text-primary-foreground">
      <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(18rem,26rem)] md:items-center">
        <div>
          <h2 className="mt-3 text-3xl font-semibold text-foreground dark:text-primary-foreground">Subscribe to the field notes</h2>
        </div>
        <form onSubmit={handleSubmit} noValidate className="grid gap-3 border bg-background p-4 shadow-sm">
          <label htmlFor={`trade-notes-email-${source.replace(/[^a-z0-9]/gi, "-")}`} className="text-sm font-semibold">
            Work email
          </label>
          <div className="grid gap-2 sm:grid-cols-[1fr_auto]">
            <Input
              id={`trade-notes-email-${source.replace(/[^a-z0-9]/gi, "-")}`}
              type="email"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                if (status !== "submitting") {
                  setStatus("idle");
                  setMessage("");
                }
              }}
              placeholder="you@company.com"
              autoComplete="email"
              aria-invalid={status === "error"}
              className="h-10"
            />
            <Button type="submit" disabled={status === "submitting"} className="h-10 px-4">
              {status === "submitting" ? "Subscribing..." : "Subscribe"}
            </Button>
          </div>
          <p className="text-xs leading-5 text-muted-foreground">
            We use your email to send Trade Notes and product-relevant operator updates. You can unsubscribe any time. Read ubik&apos;s{" "}
            <Link to="/legal/privacy/" className="font-medium text-primary underline-offset-4 hover:underline">
              Privacy Notice
            </Link>
            {" "}and Loops&apos;{" "}
            <a
              href="https://loops.so/privacy"
              target="_blank"
              rel="noreferrer"
              className="font-medium text-primary underline-offset-4 hover:underline"
            >
              email platform privacy policy
            </a>
            .
          </p>
          {message ? (
            <p className={status === "error" ? "text-sm font-medium text-destructive" : "text-sm font-medium text-primary"} role="status">
              {message}
            </p>
          ) : null}
        </form>
      </div>
    </section>
  );
}

/**
 * The byline. "ubik field team" is set as the ubik wordmark (blue square + lower-case ubik,
 * ubik-design brand/*.svg, never under 72px wide) followed by the team name in plain text.
 */
function AuthorByline({ author }: { author: string }) {
  const team = author.match(/^ubik\s+(.+)$/i)?.[1];
  if (!team) return <span>{author}</span>;
  return (
    <span className="inline-flex items-center gap-2 text-foreground">
      <img src="/brand/ubik-wordmark-light.svg" alt="ubik" width={72} height={20} className="h-5 w-[72px] dark:hidden" />
      <img src="/brand/ubik-wordmark-dark.svg" alt="ubik" width={72} height={20} className="hidden h-5 w-[72px] dark:block" />
      <span className="font-medium">{team}</span>
    </span>
  );
}

function ArticleShell({ post, children }: ArticleShellProps) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.seoDescription,
    datePublished: post.date,
    dateModified: post.updated,
    author: {
      "@type": "Organization",
      name: post.author
    },
    publisher: {
      "@type": "Organization",
      name: "ubik",
      url: "https://theubik.com/"
    },
    articleSection: getBlogPostCategorySlugs(post).map((slug) => getBlogCategory(slug)?.label).filter(Boolean),
    mainEntityOfPage: post.canonical,
    url: post.canonical,
    image: post.ogImage
  };

  return (
    <PageShell>
      <Seo
        title={`${post.seoTitle} | ubik Trade Notes`}
        description={post.seoDescription}
        canonical={post.canonical}
        image={post.ogImage}
        imageAlt={`${post.title} preview`}
        type="article"
      />
      <JsonLd data={jsonLd} />
      <main className="trade-notes-article container-page section-y">
        <Link to="/blog/" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeftIcon aria-hidden /> Trade Notes
        </Link>
        <article className="mt-10 grid gap-10 xl:grid-cols-[minmax(0,1fr)_16rem] xl:items-start">
          <div className="min-w-0">
            <header className="max-w-4xl">
              <p className="section-label">
                <time dateTime={post.date}>{formatNoteDate(post.date)}</time> / {getBlogPostCategoryTrail(post)}
                {getBlogPostCategoryTrail(post).includes(post.category) ? null : ` / ${post.category}`}
              </p>
              <h1 className="mt-4 text-5xl font-semibold leading-[1.05] sm:text-6xl lg:text-7xl">{post.title}</h1>
              <p className="mt-6 max-w-3xl text-lg leading-8 text-muted-foreground">{post.excerpt}</p>
              <div className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-muted-foreground">
                <AuthorByline author={post.author} />
                <span aria-hidden>/</span>
                <span>{post.readingTime}</span>
                {post.updated !== post.date ? (
                  <>
                    <span aria-hidden>/</span>
                    <span>Updated <time dateTime={post.updated}>{formatNoteDate(post.updated)}</time></span>
                  </>
                ) : null}
              </div>
            </header>
            {post.heroLightImage && post.heroDarkImage ? (
              <figure className="mt-10 aspect-[16/9] overflow-hidden border bg-shell">
                <img src={post.heroLightImage} alt="" className="h-full w-full object-contain dark:hidden" />
                <img src={post.heroDarkImage} alt="" className="hidden h-full w-full object-contain dark:block" />
              </figure>
            ) : null}
            {children}
            <div className="mt-10">
              <TradeNotesNewsletter source={`theubik.com/blog/${post.slug}`} />
            </div>
          </div>
          <aside className="xl:sticky xl:top-24 xl:justify-self-start">
            <SharePostPanel title={post.title} url={post.canonical} />
          </aside>
        </article>
      </main>
    </PageShell>
  );
}

function ArticleSection({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-24 border-t py-8 sm:py-10">
      <h2 className="text-3xl font-semibold">{title}</h2>
      <div className="mt-5 grid gap-4 text-base leading-8 text-muted-foreground">{children}</div>
    </section>
  );
}

function TemplatePlaceholder({ template }: { template: BlogPost["template"] }) {
  return (
    <div className="mt-10 border bg-card p-6">
      <h2 className="mt-3 text-3xl font-semibold">
        {template === "workflow" ? "Workflow article template" : template === "founder-thesis" ? "Founder thesis template" : "Market intelligence template"}
      </h2>
      <p className="mt-4 max-w-2xl text-base leading-8 text-muted-foreground">
        This renderer is kept for the next researched Trade Note. It preserves the article chrome, metadata, share flow, and responsive layout without shipping placeholder copy publicly.
      </p>
    </div>
  );
}

function OriginRouletteArticle() {
  return (
    <div className="mt-10 grid min-w-0 grid-cols-[minmax(0,1fr)] gap-8">
      <section className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-px bg-border lg:grid-cols-[0.86fr_1.14fr]">
        <div className="min-w-0 bg-card p-5 sm:p-6">
          <p className="section-label">Trade-desk note / 7 May 2026</p>
          <h2 className="mt-5 text-3xl font-semibold">Buyer strategy for Q3 2026 and Q1 2027 books</h2>
          <p className="mt-5 text-base leading-8 text-muted-foreground">
            Fifteen months ago, the shrimp desk carried three assumptions: the U.S. would take every kilo, Ecuador’s cost edge would narrow, and value-added processing was a side quest. All three broke. The origin mix now turns on tariff gates, certification depth, disease windows, and which product can clear the destination at the lowest landed cost with the least forward-book risk.
          </p>
        </div>
        <div className="grid min-w-0 bg-background p-5 sm:p-6">
          <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-px bg-border sm:grid-cols-3">
            {[
              ["~6 Million MT", "Rabobank estimate for 2025 farmed shrimp output, cited by FAO"],
              ["231,804 MT", "Ecuador to U.S. 2025 volume"],
              ["0% base", "Raw 0306.17 MFN duty; not the same as all-in landed duty"]
            ].map(([stat, label]) => (
              <div key={stat} className="bg-card p-4">
                <p className="tabular-nums text-2xl text-primary">{stat}</p>
                <p className="mt-3 text-sm leading-6 text-muted-foreground">{label}</p>
              </div>
            ))}
          </div>
          <div className="mt-5 border bg-shell p-4 text-sm leading-6 text-muted-foreground">
            The buyer question is no longer “is there enough shrimp?” It is “which shrimp clears the regulatory gate, keeps the landed-cost curve sane, and does not trap the book in one origin’s policy risk?”
          </div>
        </div>
      </section>

      <ArticleSection id="cold-open" title="What changed since January 2025">
        <p>
          India’s “U.S. shock” forced a real pivot. Exports diversified toward Vietnam, China, and Europe while farmers consolidated after the late-2025 price crash. The February 2026 U.S.-India reset lowered the reciprocal tariff pressure, but it did not erase the memory of a book that can become uneconomic overnight.
        </p>
        <p>
          Ecuador converted the disruption into structural share. Its cost base still makes it the HLSO anchor, but China’s domestic production and inventory cycles increasingly decide whether Ecuadorian surplus stays absorbed or hits the U.S. and EU spot market.
        </p>
        <p>
          Certification moved from nice-to-have to table stakes. BAP, ASC, antibiotic-free discipline, SIMP traceability, establishment approvals, import certification, forced-labour readiness, and CATCH/Annex IV where wild-caught inputs are involved are now commercial variables, not compliance footnotes.
        </p>
        <p>
          The U.S. tariff read now needs a stack, not a single country number. Base MFN duty for many raw frozen shrimp lines is 0%, but temporary surcharge treatment, trade-framework implementation, AD/CVD cash deposits, China Section 301 exposure, and product carveouts can still change the cash cost at entry.
        </p>
      </ArticleSection>

      <OriginPortraitRail />

      <ArticleSection id="origin-map" title="Country-by-country origin map">
        <p>
          Ecuador and India are the two anchors, but for different reasons. Ecuador wins raw HLSO landed cost; India is the swing bet in cooked & value added products where tariff treatment and processing depth matter more than pond cost alone.
        </p>
        <p>
          Vietnam remains the processing desk’s best friend and the compliance desk’s hardest conversation. Indonesia is a small convexity tranche if radiation certification and residue controls keep holding. Thailand is premium processing with labour scrutiny. China is the demand-side price floor. Saudi Arabia and Bangladesh are optionality, not base load.
        </p>
      </ArticleSection>

      <OriginFlowMap />
      <TariffDifferentialMatrix />
      <DecisionTreeTable />

      <ArticleSection id="decision-rule" title="The decision rule">
        <p>
          For Q3 2026 spot, tariffs and landed cost dominate. Ecuador and India carry most of the book, with Indonesia used only as a certified diversifier and Vietnam reserved for processing-heavy lines.
        </p>
        <p>
          For Q1 2027 forward books, the discriminator shifts to regulatory trajectory. Establishment approvals, residue control, SIMP expansion, forced-labour readiness, AD/CVD reviews, and CATCH or Annex IV documentation where wild-caught inputs are involved matter more than a temporary spot discount.
        </p>
      </ArticleSection>

      <section className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-px bg-border lg:grid-cols-3">
        {asymmetricBets.map((bet, index) => (
          <div key={bet.title} className="bg-card p-5 sm:p-6">
            <p className="tabular-nums text-sm text-primary">BET 0{index + 1}</p>
            <h2 className="mt-6 text-2xl font-semibold">{bet.title}</h2>
            <p className="mt-4 text-sm leading-6 text-muted-foreground">{bet.copy}</p>
          </div>
        ))}
      </section>

      <section className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-px bg-border lg:grid-cols-3">
        {tripwires.map(({ title, copy }) => (
          <div key={title} className="bg-background p-5 sm:p-6">
            <WarningDiamondIcon className="text-primary" size={24} aria-hidden />
            <h2 className="mt-6 text-2xl font-semibold">{title}</h2>
            <p className="mt-4 text-sm leading-6 text-muted-foreground">{copy}</p>
          </div>
        ))}
      </section>

      <ArticleSection id="pressure-test" title="Pressure-testing conventional wisdom">
        <div className="grid gap-4">
          {wisdomChecks.map(({ claim, answer }) => (
            <div key={claim} className="border bg-card p-5">
              <div className="flex gap-3">
                <CheckCircleIcon className="mt-1 shrink-0 text-primary" aria-hidden />
                <div>
                  <h3 className="text-xl font-semibold">{claim}</h3>
                  <p className="mt-3 text-base leading-8 text-muted-foreground">{answer}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </ArticleSection>

      <section id="sources" className="scroll-mt-24 border bg-shell p-5 sm:p-6">
        <div className="flex items-center gap-2">
          <SealCheckIcon className="text-primary" aria-hidden />
          <p className="section-label">Source and limitation note</p>
        </div>
        <p className="mt-4 max-w-3xl text-sm leading-6 text-muted-foreground">
          This note is a buyer-strategy synthesis, not legal advice or a live customs ruling. Tariffs, ADD/CVD cash deposits, import alerts, and certification requirements can change without matching the cadence of public trade articles.
        </p>
        <div className="mt-5 grid gap-px bg-border md:grid-cols-2">
          {sourceNotes.map((source) => (
            <a
              key={source.url}
              href={source.url}
              target="_blank"
              rel="noreferrer"
              className="group grid min-w-0 grid-cols-[2.5rem_minmax(0,1fr)] gap-3 bg-background p-4 transition-colors hover:bg-card"
            >
              <span className="relative flex size-10 items-center justify-center border bg-shell">
                <span className="tabular-nums text-[12.5px] text-primary">{source.faviconLabel}</span>
                <img
                  src={source.favicon}
                  alt=""
                  className="absolute size-5"
                  loading="lazy"
                  onError={(event) => {
                    event.currentTarget.hidden = true;
                  }}
                />
              </span>
              <span className="min-w-0">
                <span className="tabular-nums text-[12.5px] text-primary">{source.publisher}</span>
                <span className="mt-1 flex items-start gap-2 text-sm font-medium text-foreground">
                  <span className="min-w-0">{source.title}</span>
                  <ArrowRightIcon className="mt-0.5 shrink-0 opacity-0 transition-opacity group-hover:opacity-100" aria-hidden />
                </span>
                <span className="mt-2 block text-xs leading-5 text-muted-foreground">{source.note}</span>
              </span>
            </a>
          ))}
        </div>
      </section>
    </div>
  );
}

function ArticleBody({ post }: { post: BlogPost }) {
  if (post.slug === aiMonitorPost.slug) {
    return <AiMonitorLayerArticle />;
  }

  if (post.slug === marginLeakPost.slug) {
    return <MarginLeakArticle />;
  }

  if (post.slug === originRoulettePost.slug) {
    return <OriginRouletteArticle />;
  }

  if (post.slug === documentMismatchesPost.slug) {
    return <DocumentMismatchesArticle />;
  }

  if (post.slug === supplierUpdatesPost.slug) {
    return <SupplierUpdatesArticle />;
  }

  return <TemplatePlaceholder template={post.template} />;
}

/**
 * One row of underline tabs (ubik-design: underline marks page-level sections, pills are for
 * status only). The underline slides to the chosen tab; each tab says how many notes it holds.
 */
type CategoryTab = { slug: string | null; label: string; count: number };

/**
 * Two levels of underline tabs (ubik-design: underline marks page-level sections, pills are for
 * status only). The top row is the main categories; choosing one opens a second row with its
 * subcategories that hold notes. The underline slides; the second row rises in, transform only.
 */
function CategoryTabs({ tabs, subTabs, active, activeTop }: { tabs: CategoryTab[]; subTabs: CategoryTab[]; active: string | null; activeTop: string | null }) {
  const reduce = Boolean(useReducedMotion());
  const spring = reduce ? { duration: 0 } : { type: "spring" as const, stiffness: 520, damping: 42 };
  const tabLink = (tab: CategoryTab, isActive: boolean, sub: boolean) => (
    <Link
      key={tab.slug ?? "all"}
      to={sub && isActive && activeTop ? `/blog/?category=${activeTop}` : tab.slug ? `/blog/?category=${tab.slug}` : "/blog/"}
      aria-current={isActive ? "page" : undefined}
      className={cn(sub ? "trade-notes-subtab" : "trade-notes-tab", isActive && "is-active")}
      onClick={() => trackEvent("blog_category_clicked", { category: tab.slug ?? "all" })}
    >
      {tab.label}
      <span className="trade-notes-tab-count tabular-nums">{tab.count}</span>
      {isActive ? (
        <motion.span
          layoutId={sub ? "trade-notes-subtab-underline" : "trade-notes-tab-underline"}
          className={sub ? "trade-notes-subtab-underline" : "trade-notes-tab-underline"}
          transition={spring}
        />
      ) : null}
    </Link>
  );
  return (
    <nav aria-label="Trade Notes categories" className="mt-10">
      <div className="trade-notes-tabs">{tabs.map((tab) => tabLink(tab, tab.slug === activeTop, false))}</div>
      {subTabs.length ? (
        <motion.div
          key={activeTop}
          className="trade-notes-subtabs"
          aria-label="Subcategories"
          initial={reduce ? false : { y: -6 }}
          animate={{ y: 0 }}
          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
        >
          {subTabs.map((tab) => tabLink(tab, tab.slug === active, true))}
        </motion.div>
      ) : null}
    </nav>
  );
}

const noteFigures: Record<string, (props: { className?: string }) => React.ReactNode> = {
  [aiMonitorPost.slug]: MonitorGateFigure,
  [marginLeakPost.slug]: MarginBleedFigure,
  [originRoulettePost.slug]: OriginRouletteFigure,
  [documentMismatchesPost.slug]: DocumentMismatchesFigure,
  [supplierUpdatesPost.slug]: SupplierUpdatesFigure
};

export default function Blog() {
  const { slug } = useParams();
  const [searchParams] = useSearchParams();
  const reduceMotion = Boolean(useReducedMotion());
  const selected = slug ? getBlogPostBySlug(slug) : null;

  if (slug && !selected) {
    return <NotFound />;
  }

  if (selected) {
    return (
      <ArticleShell post={selected}>
        <ArticleBody post={selected} />
      </ArticleShell>
    );
  }

  const requestedCategory = searchParams.get("category");
  const activeCategory = blogCategories.some((category) => category.slug === requestedCategory)
    ? (requestedCategory as BlogCategorySlug)
    : null;
  const categoryMetadata = activeCategory ? getBlogCategory(activeCategory) : null;
  // Main categories show once they hold a note; a chosen one opens its subcategories that hold notes.
  const countFor = (slug: BlogCategorySlug) => blogPosts.filter((post) => getBlogPostCategorySlugs(post).includes(slug)).length;
  const toTab = (category: (typeof blogCategories)[number]): CategoryTab => ({ slug: category.slug, label: category.label, count: countFor(category.slug) });
  const activeTop = activeCategory ? (getBlogCategory(activeCategory)?.parent ?? activeCategory) : null;
  const categoryTabs: CategoryTab[] = [
    { slug: null, label: "All notes", count: blogPosts.length },
    ...blogCategories.filter((category) => !category.parent).map(toTab).filter((tab) => tab.count > 0 || tab.slug === activeTop)
  ];
  const activeTopCategory = activeTop ? getBlogCategory(activeTop as BlogCategorySlug) : null;
  const childTabs = activeTop
    ? blogCategories.filter((category) => category.parent === activeTop).map(toTab).filter((tab) => tab.count > 0 || tab.slug === activeCategory)
    : [];
  // The top tab already means "all of it", so the second row lists only the subcategories.
  const subTabs: CategoryTab[] = activeTopCategory ? childTabs : [];
  const filteredPosts = activeCategory
    ? blogPosts.filter((post) => getBlogPostCategorySlugs(post).includes(activeCategory))
    : blogPosts;

  return (
    <PageShell>
      <Seo
        title="ubik Trade Notes"
        description="Buyer strategy notes on food trade operations, sourcing, reviewed automation, and the operator layer above existing systems."
        canonical="https://theubik.com/blog/"
      />
      <main className="trade-notes-page">
        <section className="border-b border-border">
          <div className="container-page pt-16 pb-10 sm:pt-24 sm:pb-12">
            <h1 className="home-display">Trade Notes</h1>
            <CategoryTabs tabs={categoryTabs} subTabs={subTabs} active={activeCategory} activeTop={activeTop} />
          </div>
        </section>
        <div className="container-page py-12 sm:py-16">
        {filteredPosts.length ? (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {filteredPosts.map((post) => {
              const Figure = noteFigures[post.slug] ?? MonitorGateFigure;
              const labels = getBlogPostCategorySlugs(post)
                .map((slug) => getBlogCategory(slug))
                .filter((category) => category?.parent)
                .map((category) => category!.label);
              // A note filed only under Food applies to every commodity, and says so.
              const tags = labels.length ? labels : ["All food"];
              return (
                <motion.div
                  key={post.slug}
                  layout={!reduceMotion}
                  initial={reduceMotion ? false : { y: 14, scale: 0.985 }}
                  animate={{ y: 0, scale: 1 }}
                  transition={{ layout: { type: "spring", stiffness: 380, damping: 38 }, default: { duration: 0.32, ease: [0.22, 1, 0.36, 1] } }}
                  className="flex"
                >
                <Link
                  to={`/blog/${post.slug}/`}
                  className="group flex w-full flex-col overflow-hidden rounded-xl border border-border bg-card shadow-sm transition-[box-shadow,border-color] hover:border-border-strong hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <div className="border-b border-border bg-background">
                    <Figure className="h-[15rem] w-full" />
                  </div>
                  <div className="flex flex-1 flex-col p-5 sm:p-6">
                    <div className="flex flex-wrap items-center gap-2 text-[12.5px] text-muted-foreground">
                      <time dateTime={post.date} className="tabular-nums">{formatNoteDate(post.date)}</time>
                      <span aria-hidden>·</span>
                      <span>{post.category}</span>
                      {tags.map((tag) => (
                        <span key={tag} className="rounded-full bg-muted px-2 py-0.5 text-[11.5px] font-medium text-muted-foreground">
                          {tag}
                        </span>
                      ))}
                    </div>
                    <h2 className="mt-3 flex-1 text-xl font-semibold leading-snug">{post.title}</h2>
                    <span className="mt-5 inline-flex items-center gap-2 border-t border-border pt-4 text-[13px] font-medium text-primary-text">
                      Read field note
                      <ArrowRightIcon aria-hidden className="transition-transform group-hover:translate-x-1" />
                    </span>
                  </div>
                </Link>
                </motion.div>
              );
            })}
          </div>
        ) : (
          <div className="rounded-xl border border-border bg-card p-6 sm:p-8">
            <h2 className="text-2xl font-semibold">{categoryMetadata?.emptyState}</h2>
            <Link to="/blog/" className="mt-6 inline-flex items-center gap-2 text-sm font-medium text-primary">
              View published notes <ArrowRightIcon aria-hidden />
            </Link>
          </div>
        )}
        <div className="mt-10">
          <TradeNotesNewsletter source="theubik.com/blog" />
        </div>
        </div>
      </main>
    </PageShell>
  );
}
