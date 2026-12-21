import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { MatrixField } from "@/components/landing/MatrixField";
import { PageShell } from "@/components/landing/PageShell";
import { JsonLd } from "@/components/seo/JsonLd";
import { Seo } from "@/components/seo/Seo";

type Row = { key: string; name: string; cells: string[]; source: string };
type Group = {
  id: string;
  title: string;
  intro: string;
  columns: string[];
  rows: Row[];
  betterTitle: string;
  better: string;
};
type Faq = { q: string; a: string[] };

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
  const fitPoints = list<string[]>("compare.fit.points");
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
          <div className="container-page section-y relative z-10 grid gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:items-end">
            <h1 className="text-4xl font-semibold leading-[1.05] sm:text-5xl">{t("compare.title")}</h1>
            <div className="max-w-2xl">
              <p className="text-lg leading-8 text-foreground">{t("compare.answer")}</p>
              <p className="mt-4 text-sm text-muted-foreground">{t("compare.updated")}</p>
            </div>
          </div>
        </section>

        <section className="container-page py-10">
          <p className="max-w-3xl text-sm leading-7 text-muted-foreground">{t("compare.howToRead")}</p>
        </section>

        {groups.map((group) => (
          <section key={group.id} id={group.id} className="container-page border-t border-border py-12">
            <h2 className="text-3xl font-semibold">{group.title}</h2>
            <p className="mt-3 max-w-3xl text-muted-foreground">{group.intro}</p>
            <div className="mt-6 rounded-xl border border-border md:overflow-hidden">
              <table className="w-full border-collapse text-left text-sm leading-6 max-md:block">
                <thead className="border-b border-border bg-card text-xs text-muted-foreground max-md:sr-only">
                  <tr>
                    {group.columns.map((col) => (
                      <th key={col} scope="col" className="px-4 py-3 font-medium">
                        {columnNames[col]}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="max-md:block">
                  {group.rows.map((row) => (
                    <tr key={row.name} className="border-b border-border align-top last:border-b-0 max-md:block max-md:px-4 max-md:py-5">
                      <th scope="row" className="px-4 py-4 text-left font-normal max-md:block max-md:p-0 max-md:pb-3">
                        <ToolName row={row} />
                        <span className="mt-2 block text-xs font-normal text-muted-foreground">
                          {t("compare.sourceLabel")}: {row.source}
                        </span>
                      </th>
                      {row.cells.map((cell, index) => (
                        <td
                          key={cell}
                          data-label={columnNames[group.columns[index + 1]]}
                          className="px-4 py-4 text-muted-foreground max-md:block max-md:p-0 max-md:pb-3 max-md:before:mb-0.5 max-md:before:block max-md:before:text-xs max-md:before:font-medium max-md:before:text-foreground max-md:before:content-[attr(data-label)]"
                        >
                          {cell}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="mt-6 max-w-3xl border-l border-border pl-4">
              <h3 className="font-medium">{group.betterTitle}</h3>
              <p className="mt-2 text-sm leading-7 text-muted-foreground">{group.better}</p>
            </div>
          </section>
        ))}

        <section id={t("compare.fit.id")} className="container-page border-t border-border py-12">
          <h2 className="text-3xl font-semibold">{t("compare.fit.title")}</h2>
          <p className="mt-3 max-w-3xl text-muted-foreground">{t("compare.fit.intro")}</p>
          <ul className="mt-6 grid max-w-3xl gap-3 text-sm leading-7">
            {fitPoints.map((point) => (
              <li key={point} className="border-l border-primary pl-4">
                {point}
              </li>
            ))}
          </ul>
          <p className="mt-6 max-w-3xl text-sm leading-7">{t("compare.fit.priceLine")}</p>
          <p className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm font-medium">
            <Link to="/platform/" className="text-primary-text hover:underline">{t("compare.fit.ctaLead")} →</Link>
            <Link to="/workflows/" className="text-primary-text hover:underline">{t("compare.fit.workflows")} →</Link>
            <Link to="/pricing/" className="text-primary-text hover:underline">{t("compare.fit.pricing")} →</Link>
          </p>
        </section>

        <section className="container-page border-t border-border py-12">
          <div className="grid gap-6 lg:grid-cols-[0.8fr_1.2fr]">
            <h2 className="text-3xl font-semibold">{t("compare.faq.title")}</h2>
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
                  <div className="mt-3 grid gap-4 border-l border-border pl-4 text-sm leading-7 text-muted-foreground">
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
          <p className="max-w-3xl text-xs leading-6 text-muted-foreground">{t("compare.trademark")}</p>
        </section>
      </main>
    </PageShell>
  );
}
