import { useTranslation } from "react-i18next";
import { Link } from "@/lib/locale-link";
import { CheckCircleIcon, CheckIcon, EnvelopeSimpleIcon, FactoryIcon, FilesIcon, PackageIcon, WarningIcon } from "@phosphor-icons/react";
import { BrandLogo } from "@/components/landing/BrandLogo";
import { LiveSquare } from "@/components/landing/SupplierExampleCard";
import { MatrixField } from "@/components/landing/MatrixField";
import { PageShell } from "@/components/landing/PageShell";
import { JsonLd } from "@/components/seo/JsonLd";
import { Seo } from "@/components/seo/Seo";

type Row = { key: string; name: string; cells: string[] };
type Group = {
  id: string;
  title: string;
  intro: string;
  columns: string[];
  mobileFacts: string[];
  rows: Row[];
  betterTitle: string;
  better: string;
};
type Faq = { q: string; a: string[] };
type FitItem = { title: string; body: string; to: string; icon: "mail" | "files" | "factory" | "package" };
type FitExample = {
  label: string;
  title: string;
  entity: string;
  status: string;
  columns: string[];
  rows: { field: string; a: string; b: string; match: boolean }[];
  draftLabel: string;
  draft: string;
  edit: string;
  approve: string;
};
type PickItem = { label: string; to: string; anchor: string };

/**
 * Self-hosted marks, each taken from the brand's own site and shown unchanged.
 * A row without an entry shows the name only. Used only to identify the company
 * beside its name; the alt text is the company name.
 */
const logos: Record<string, { src: string; width: number; height: number }> = {
  aptean: { src: "/logos/aptean.svg", width: 128, height: 40 },
  bluecart: { src: "/logos/bluecart.svg", width: 241, height: 64 },
  burnt: { src: "/logos/burnt.svg", width: 88, height: 23 },
  choco: { src: "/logos/choco.svg", width: 205, height: 103 },
  "cut-and-dry": { src: "/logos/cut-and-dry.svg", width: 161, height: 34 },
  fresho: { src: "/logos/fresho.svg", width: 146, height: 57 },
  inecta: { src: "/logos/inecta.svg", width: 636, height: 140 },
  netyield: { src: "/logos/netyield.svg", width: 500, height: 120 },
  stockline: { src: "/logos/stockline.svg", width: 148, height: 148 },
  visco: { src: "/logos/visco.png", width: 148, height: 61 }
};

const fitIcons = { mail: EnvelopeSimpleIcon, files: FilesIcon, factory: FactoryIcon, package: PackageIcon };

/** The company name, where the row shows a product name (alt text is the company). */
const brandNames: Record<string, string> = { aptean: "Aptean", choco: "Choco" };

function ToolName({ row }: { row: Row }) {
  const logo = logos[row.key];
  return (
    <span className="flex flex-col items-start gap-2">
      {logo ? (
        <img
          src={logo.src}
          alt={brandNames[row.key] ?? row.name}
          width={logo.width}
          height={logo.height}
          loading="lazy"
          className="h-6 w-auto max-w-[7.5rem] object-contain object-left"
        />
      ) : null}
      <span className="font-medium text-foreground">{row.name}</span>
    </span>
  );
}

export default function Compare() {
  const { t } = useTranslation();
  const list = <T,>(key: string) => t(key, { returnObjects: true }) as T;
  const groups = list<Group[]>("compare.groups");
  const faqs = list<Faq[]>("compare.faq.items");
  const fitItems = list<FitItem[]>("compare.fit.items");
  const example = list<FitExample>("compare.fit.example");
  const pick = list<PickItem[]>("compare.pick.items");
  const columnNames = list<Record<string, string>>("compare.columns");

  return (
    <PageShell>
      <Seo
        title={t("compare.seo.title")}
        description={t("compare.seo.description")}
        canonical="https://theubik.com/compare/"
      />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: faqs.map((faq) => ({
            "@type": "Question",
            name: faq.q,
            acceptedAnswer: { "@type": "Answer", text: faq.a.join(" ") }
          }))
        }}
      />

      <main className="relative overflow-hidden">
        <section className="branded-page-hero relative border-b">
          <MatrixField variant="hero" density="medium" seed="compare-page" />
          <div className="container-page section-y relative z-10 grid gap-6 lg:grid-cols-[0.9fr_1.1fr] lg:items-end lg:gap-8">
            <h1 className="text-4xl font-semibold leading-[1.05] sm:text-5xl">{t("compare.title")}</h1>
            <div>
              <p className="text-base leading-7 text-foreground sm:text-lg sm:leading-8">{t("compare.answer")}</p>
              <p className="mt-4 text-sm text-muted-foreground">{t("compare.updated")}</p>
            </div>
          </div>
        </section>

        <nav aria-label={t("compare.pick.title")} className="container-page py-8">
          <h2 className="text-base font-medium">{t("compare.pick.title")}</h2>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {pick.map((item) => (
              <li key={item.anchor}>
                <a
                  href={`#${item.anchor}`}
                  className="flex h-full flex-col justify-between gap-2 rounded-lg border border-border p-4 text-sm leading-6 hover:border-primary"
                >
                  <span>{item.label}</span>
                  <span className="font-medium text-primary-text">{item.to} →</span>
                </a>
              </li>
            ))}
          </ul>
        </nav>

        {groups.map((group) => {
          const first = group.columns[1];
          const factCols = group.mobileFacts;
          const detailCols = group.columns.slice(2).filter((col) => !factCols.includes(col));
          return (
            <section key={group.id} id={group.id} className="container-page scroll-mt-20 border-t border-border py-10 sm:py-12">
              <h2 className="text-2xl font-semibold sm:text-3xl">{group.title}</h2>
              <p className="mt-3 text-base leading-7 text-muted-foreground">{group.intro}</p>

              {/* Wide screens: one table. */}
              <div className="mt-6 overflow-hidden rounded-xl border border-border max-md:hidden">
                <table className="w-full border-collapse text-left text-sm leading-6">
                  <thead className="border-b border-border bg-card text-xs text-muted-foreground">
                    <tr>
                      {group.columns.map((col) => (
                        <th key={col} scope="col" className="px-4 py-3 font-medium">
                          {columnNames[col]}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {group.rows.map((row) => (
                      <tr key={row.name} className="border-b border-border align-top last:border-b-0">
                        <th scope="row" className="px-4 py-4 text-left font-normal">
                          <ToolName row={row} />
                        </th>
                        {row.cells.map((cell) => (
                          <td key={cell} className="px-4 py-4 text-muted-foreground">
                            {cell}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Phones: one short card per tool, the rest behind Details. */}
              <ul className="mt-6 grid gap-3 md:hidden">
                {group.rows.map((row) => {
                  const cellFor = (col: string) => row.cells[group.columns.indexOf(col) - 1];
                  return (
                    <li key={row.name} className="rounded-xl border border-border p-4">
                      <ToolName row={row} />
                      <p className="mt-2 text-base leading-6">{cellFor(first)}</p>
                      <dl className="mt-3 grid gap-3">
                        {factCols.map((col) => (
                          <div key={col}>
                            <dt className="text-xs font-medium text-muted-foreground">{columnNames[col]}</dt>
                            <dd className="mt-0.5 text-base leading-6">{cellFor(col)}</dd>
                          </div>
                        ))}
                      </dl>
                      {detailCols.length ? (
                        <details className="group mt-3 border-t border-border pt-3">
                          <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between text-sm font-medium text-primary-text marker:hidden">
                            {t("compare.details")}
                            <span aria-hidden className="transition-transform group-open:rotate-45">+</span>
                          </summary>
                          <dl className="grid gap-3 pb-1">
                            {detailCols.map((col) => (
                              <div key={col}>
                                <dt className="text-xs font-medium text-muted-foreground">{columnNames[col]}</dt>
                                <dd className="mt-0.5 text-base leading-6">{cellFor(col)}</dd>
                              </div>
                            ))}
                          </dl>
                        </details>
                      ) : null}
                    </li>
                  );
                })}
              </ul>

              <div className="mt-6 rounded-lg bg-card p-4">
                <h3 className="text-sm font-medium">{group.betterTitle}</h3>
                <p className="mt-1 text-base leading-7 text-muted-foreground">{group.better}</p>
              </div>
            </section>
          );
        })}

        <section id={t("compare.fit.id")} className="container-page scroll-mt-20 border-t border-border py-10 sm:py-12">
          <div className="grid gap-10 md:grid-cols-[1.05fr_0.95fr] md:items-start">
            <div>
              <h2 className="text-2xl font-semibold sm:text-3xl">{t("compare.fit.title")}</h2>
              <p className="mt-3 text-base leading-7 text-muted-foreground">{t("compare.fit.intro")}</p>
              <ul className="mt-6 grid gap-3 sm:max-md:grid-cols-2 xl:grid-cols-2">
                {fitItems.map((item) => {
                  const Icon = fitIcons[item.icon];
                  return (
                    <li key={item.title}>
                      <Link
                        to={item.to}
                        className="group flex h-full flex-col gap-2 rounded-xl border border-border bg-card p-4 transition duration-200 hover:-translate-y-0.5 hover:border-primary"
                      >
                        <Icon className="size-6 text-primary-text" weight="duotone" aria-hidden />
                        <span className="font-medium">{item.title}</span>
                        <span className="text-sm leading-6 text-muted-foreground">{item.body}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
              <p className="mt-6 flex items-start gap-2 text-base leading-7">
                <CheckCircleIcon className="mt-1 size-5 shrink-0 text-primary-text" weight="fill" aria-hidden />
                {t("compare.fit.approval")}
              </p>
              <p className="mt-3 text-base leading-7">{t("compare.fit.priceLine")}</p>
              <div className="mt-4 grid gap-1 text-sm font-medium sm:flex sm:flex-wrap sm:gap-x-6">
                <Link to="/workflows/" className="flex min-h-11 items-center text-primary-text hover:underline">{t("compare.fit.workflows")} →</Link>
                <Link to="/pricing/" className="flex min-h-11 items-center text-primary-text hover:underline">{t("compare.fit.pricing")} →</Link>
                <Link to="/platform/" className="flex min-h-11 items-center text-primary-text hover:underline">{t("compare.fit.ctaLead")} →</Link>
              </div>
            </div>

            {/* An invented example of ubik acting within limits, built in site components. */}
            <div className="overflow-hidden rounded-xl border border-border bg-card shadow-lg">
              <div className="flex items-center justify-between gap-3 border-b border-border bg-background/60 px-4 py-2.5">
                <p className="flex min-w-0 items-center gap-1.5 truncate text-[12.5px] text-muted-foreground">
                  <BrandLogo className="[&_img]:w-16 [&_img]:sm:w-16" />
                  <span className="truncate font-medium text-foreground">{example.title}</span>
                </p>
                <span className="shrink-0 rounded-full border border-border px-2 py-0.5 text-[11px] text-muted-foreground">{example.label}</span>
              </div>
              <div className="grid gap-4 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-medium">{example.entity}</p>
                  <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <LiveSquare />
                    {example.status}
                  </p>
                </div>
                <table className="w-full border-separate border-spacing-0 overflow-hidden rounded-lg border border-border text-sm">
                  <thead className="bg-background/60 text-left text-xs text-muted-foreground">
                    <tr>
                      {example.columns.map((col) => (
                        <th key={col} scope="col" className="px-3 py-2 font-medium">{col}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {example.rows.map((row) => (
                      <tr key={row.field} className="border-t border-border">
                        <th scope="row" className="border-t border-border px-3 py-2 text-left font-medium">{row.field}</th>
                        <td className="border-t border-border px-3 py-2">{row.a}</td>
                        <td className="flex items-center gap-1.5 border-t border-border px-3 py-2">
                          {row.match ? (
                            <CheckIcon className="size-3.5 text-primary-text" weight="bold" aria-hidden />
                          ) : (
                            <WarningIcon className="size-3.5 text-[#9a6700]" weight="fill" aria-hidden />
                          )}
                          {row.b}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <div className="rounded-lg border border-border bg-background/60 p-3">
                  <p className="text-xs font-medium text-muted-foreground">{example.draftLabel}</p>
                  <p className="mt-1 text-sm leading-6">{example.draft}</p>
                </div>
                <div className="flex gap-2">
                  <span className="rounded-md border border-border px-3 py-2 text-sm">{example.edit}</span>
                  <span className="rounded-md bg-primary px-3 py-2 text-sm font-medium text-primary-foreground">{example.approve}</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="container-page border-t border-border py-10 sm:py-12">
          <div className="grid gap-6 lg:grid-cols-[0.8fr_1.2fr]">
            <h2 className="text-2xl font-semibold sm:text-3xl">{t("compare.faq.title")}</h2>
            {/* Native <details>, as on the pricing page: closed answers stay in the DOM for crawlers. */}
            <div className="w-full border-t border-border">
              {faqs.map((faq) => (
                <details key={faq.q} className="group border-b border-border py-4">
                  <summary className="cursor-pointer list-none font-medium marker:hidden">
                    <span className="flex items-start justify-between gap-6">
                      {faq.q}
                      <span aria-hidden className="text-primary transition-transform group-open:rotate-45">+</span>
                    </span>
                  </summary>
                  <div className="mt-3 grid gap-4 border-l border-border pl-4 text-base leading-7 text-muted-foreground">
                    {faq.a.map((paragraph) => (
                      <p key={paragraph}>{paragraph}</p>
                    ))}
                  </div>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className="container-page border-t border-border py-8">
          <p className="text-xs leading-6 text-muted-foreground">{t("compare.trademark")}</p>
        </section>
      </main>
    </PageShell>
  );
}
