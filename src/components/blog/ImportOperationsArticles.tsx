import { useState, type ReactNode } from "react";
import { Link } from "@/lib/locale-link";
import { motion, useReducedMotion } from "motion/react";
import { AppMark } from "@/components/landing/AppMark";
import { DiscussButton } from "@/components/landing/DiscussButton";
import { JsonLd } from "@/components/seo/JsonLd";
import { cn } from "@/lib/utils";

/*
 * The two notes for importers. Each section is one idea and one visual the reader can work:
 * filter the mismatches, pick a food, move along the voyage, set when a supplier replies.
 * Prose stays at reading width; visuals take the full column. No captions under visuals.
 */

const linkClass = "font-medium text-primary-text underline underline-offset-4";
const spring = { type: "spring", stiffness: 420, damping: 38 } as const;

function useSpring() {
  return useReducedMotion() ? { duration: 0 } : spring;
}

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section id={id} className="scroll-mt-24 border-t py-10 sm:py-14">
      <h2 className="max-w-3xl text-3xl font-semibold sm:text-4xl">{title}</h2>
      <div className="mt-6 grid min-w-0 gap-6">{children}</div>
    </section>
  );
}

function Prose({ children }: { children: ReactNode }) {
  return <div className="grid max-w-3xl gap-4 text-base leading-8 text-muted-foreground sm:text-lg sm:leading-8">{children}</div>;
}

function Ext({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noreferrer" className={linkClass}>
      {children}
    </a>
  );
}

/** Underline tabs inside a visual, the same component language as the Trade Notes filter. */
function Tabs<T extends string>({
  id,
  options,
  value,
  onChange,
  label
}: {
  id: string;
  options: { value: T; label: string; count?: number }[];
  value: T;
  onChange: (value: T) => void;
  label: string;
}) {
  const transition = useSpring();
  return (
    <div role="tablist" aria-label={label} className="trade-notes-tabs">
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="tab"
            aria-selected={active}
            className={cn("trade-notes-tab min-h-11", active && "is-active")}
            onClick={() => onChange(option.value)}
          >
            {option.label}
            {option.count !== undefined ? <span className="trade-notes-tab-count tabular-nums">{option.count}</span> : null}
            {active ? <motion.span layoutId={`${id}-underline`} className="trade-notes-tab-underline" transition={transition} /> : null}
          </button>
        );
      })}
    </div>
  );
}

function Closing({ location, children }: { location: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-5 border-t pt-8 sm:flex-row sm:items-center sm:justify-between">
      <p className="max-w-2xl text-xl font-semibold leading-8">{children}</p>
      <DiscussButton location={location} />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* Which mismatches hold a container                                                          */
/* ------------------------------------------------------------------------------------------ */

type Verdict = "holds" | "ignore";
type MismatchRow = {
  field: string;
  invoice: string;
  packing: string;
  bl: string;
  /** The column that disagrees, so the eye lands on it. */
  odd: "invoice" | "packing" | "bl";
  verdict: Verdict;
  why: string;
};

const mismatchRows: MismatchRow[] = [
  {
    field: "Tariff code",
    invoice: "1605.29",
    packing: "Not printed",
    bl: "0306.17",
    odd: "invoice",
    verdict: "holds",
    why: "The entry is filed on it. Suppliers often print their own country's code: only the first six digits are shared, and a US entry needs the 10-digit one."
  },
  {
    field: "Container",
    invoice: "MSKU 702114 3",
    packing: "MSKU 702114 3",
    bl: "MSKU 702114 8",
    odd: "bl",
    verdict: "holds",
    why: "It names the box on the carrier's manifest. One wrong digit and the documents describe another shipment."
  },
  {
    field: "Cartons",
    invoice: "1,240",
    packing: "1,238",
    bl: "1,240",
    odd: "packing",
    verdict: "holds",
    why: "The quantity on the entry and the payment follow the carton count."
  },
  {
    field: "Invoice total",
    invoice: "$52,404",
    packing: "1,240 × $42.10",
    bl: "Not printed",
    odd: "invoice",
    verdict: "holds",
    why: "1,240 cartons at $42.10 is $52,204. Entered value and duty follow the total, not the unit price."
  },
  {
    field: "Net weight",
    invoice: "15,000 kg",
    packing: "33,069 lb",
    bl: "15,000 kg",
    odd: "packing",
    verdict: "ignore",
    why: "33,069 lb is 14,999.8 kg. That is rounding, inside any tolerance you set."
  },
  {
    field: "Carton weight",
    invoice: "12.1 kg net",
    packing: "13.0 kg gross",
    bl: "Not printed",
    odd: "packing",
    verdict: "ignore",
    why: "Gross on one, net on the other, both labelled. Both are right."
  },
  {
    field: "Invoice number",
    invoice: "CI-2611-04",
    packing: "CI-2611-04",
    bl: "FI-88210",
    odd: "bl",
    verdict: "ignore",
    why: "The carrier's freight invoice is a different document with its own number. A check that compares them fails every time."
  },
  {
    field: "Seals",
    invoice: "1 seal",
    packing: "Not printed",
    bl: "2 seals",
    odd: "bl",
    verdict: "ignore",
    why: "A container can carry more than one seal."
  }
];

const docColumns = [
  { key: "invoice", label: "Invoice", logo: "/logos/pdf.svg" },
  { key: "packing", label: "Packing list", logo: "/logos/excel.svg" },
  { key: "bl", label: "Bill of lading", logo: "/logos/pdf.svg" }
] as const;

function VerdictLabel({ verdict }: { verdict: Verdict }) {
  return (
    <span className={cn("text-sm font-semibold", verdict === "holds" ? "text-destructive" : "text-muted-foreground")}>
      {verdict === "holds" ? "Holds" : "Ignore"}
    </span>
  );
}

function MismatchBoard() {
  const [filter, setFilter] = useState<"all" | Verdict>("all");
  const [open, setOpen] = useState<string>(mismatchRows[0].field);
  const transition = useSpring();
  const rows = mismatchRows.filter((row) => filter === "all" || row.verdict === filter);

  return (
    <div className="min-w-0">
      <Tabs
        id="mismatch-filter"
        label="Filter mismatches"
        value={filter}
        onChange={setFilter}
        options={[
          { value: "all", label: "All", count: mismatchRows.length },
          { value: "holds", label: "Holds", count: mismatchRows.filter((row) => row.verdict === "holds").length },
          { value: "ignore", label: "Ignore", count: mismatchRows.filter((row) => row.verdict === "ignore").length }
        ]}
      />
      <div className="mt-4 border bg-card">
        <div className="hidden grid-cols-[1.1fr_1fr_1fr_1fr_6rem] gap-4 border-b px-5 py-3 text-sm font-semibold md:grid">
          <span>Field</span>
          {docColumns.map((doc) => (
            <span key={doc.key} className="flex items-center gap-2">
              <AppMark src={doc.logo} />
              {doc.label}
            </span>
          ))}
          <span className="text-right">Verdict</span>
        </div>
        {rows.map((row, index) => {
          const isOpen = open === row.field;
          return (
            <motion.div key={row.field} layout="position" transition={transition} className={cn(index > 0 && "border-t")}>
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setOpen(isOpen ? "" : row.field)}
                className="group grid w-full grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-3 px-4 py-4 text-left sm:px-5 md:grid-cols-[1.1fr_1fr_1fr_1fr_6rem] md:items-center"
              >
                <span className="font-medium transition-colors group-hover:text-primary-text">{row.field}</span>
                <span className="text-right md:order-last">
                  <VerdictLabel verdict={row.verdict} />
                </span>
                <span className="col-span-2 grid grid-cols-3 gap-3 md:contents">
                  {docColumns.map((doc) => {
                    const value = row[doc.key];
                    const odd = row.odd === doc.key;
                    const empty = value === "Not printed";
                    return (
                      <span key={doc.key} className="min-w-0">
                        <span className="mb-1 flex items-center gap-1.5 text-xs text-muted-foreground md:hidden">
                          <AppMark src={doc.logo} className="size-3.5" />
                          {doc.label}
                        </span>
                        <span
                          className={cn(
                            "block font-mono text-xs leading-5 tabular-nums break-words sm:text-sm",
                            empty ? "text-xs text-muted-foreground" : odd ? "font-semibold text-foreground underline decoration-2 underline-offset-4" : "text-muted-foreground",
                            odd && row.verdict === "holds" && "decoration-destructive",
                            odd && row.verdict === "ignore" && "decoration-border"
                          )}
                        >
                          {value}
                        </span>
                      </span>
                    );
                  })}
                </span>
              </button>
              {isOpen ? (
                <motion.p
                  initial={{ y: -4 }}
                  animate={{ y: 0 }}
                  transition={transition}
                  className="max-w-3xl px-4 pb-5 text-base leading-7 text-muted-foreground sm:px-5"
                >
                  {row.why}
                </motion.p>
              ) : null}
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}

type Food = "meat" | "produce" | "dairy" | "rice" | "coffee" | "seafood";
const foods: { value: Food; label: string; adds: string[]; by: string; exemptPriorNotice?: boolean; note?: string }[] = [
  {
    value: "meat",
    label: "Meat",
    adds: ["Foreign inspection certificate: establishment, species, net weight per lot", "FSIS Form 9540-1, filed before arrival"],
    by: "USDA FSIS",
    exemptPriorNotice: true,
    note: "Meat, poultry and egg products are exempt from FDA prior notice."
  },
  {
    value: "produce",
    label: "Produce",
    adds: ["Phytosanitary certificate", "Program declaration where one applies, for example Mexican Hass avocados"],
    by: "USDA APHIS"
  },
  {
    value: "dairy",
    label: "Dairy",
    adds: ["USDA import licence held by the importer, for the in-quota duty on many cheeses, butters and milk powders"],
    by: "USDA FAS, FDA"
  },
  {
    value: "rice",
    label: "Rice from India",
    adds: ["Phytosanitary certificate", "APEDA contract registration: US-bound rice only from registered mills"],
    by: "APEDA, India's plant protection authority"
  },
  {
    value: "coffee",
    label: "Green coffee",
    adds: ["Certificate of origin", "Phytosanitary certificate", "ICO certificate, usually"],
    by: "FDA, CBP, the origin authority",
    note: "There is no coffee import licence."
  },
  {
    value: "seafood",
    label: "Seafood",
    adds: ["Seafood Import Monitoring Program harvest data for covered species, reported at entry"],
    by: "NOAA"
  }
];

const baseSet = ["Commercial invoice", "Packing list", "Bill of lading", "Importer Security Filing", "FDA prior notice"];

function DocSquare({ tone }: { tone: "base" | "add" | "off" }) {
  return (
    <span
      aria-hidden
      className={cn(
        "mt-1.5 size-3 shrink-0",
        tone === "add" && "bg-primary",
        tone === "base" && "border border-foreground/40",
        tone === "off" && "border border-dashed border-muted-foreground/60"
      )}
    />
  );
}

function FoodDocuments() {
  const [food, setFood] = useState<Food>("meat");
  const transition = useSpring();
  const current = foods.find((item) => item.value === food) ?? foods[0];

  return (
    <div className="min-w-0">
      <Tabs id="food-docs" label="Choose a food" value={food} onChange={setFood} options={foods.map(({ value, label }) => ({ value, label }))} />
      <div className="mt-4 grid border bg-card md:grid-cols-[1fr_1.25fr]">
        <ul className="grid content-start gap-3 p-5 sm:p-6">
          <li className="text-sm font-semibold">Every shipment</li>
          {baseSet.map((doc) => {
            const off = doc === "FDA prior notice" && current.exemptPriorNotice;
            return (
              <li key={doc} className={cn("flex gap-3 text-base leading-7", off ? "text-muted-foreground line-through" : "text-foreground")}>
                <DocSquare tone={off ? "off" : "base"} />
                {doc}
              </li>
            );
          })}
        </ul>
        <motion.ul
          key={food}
          initial={{ x: 12 }}
          animate={{ x: 0 }}
          transition={transition}
          className="grid content-start gap-3 border-t p-5 sm:p-6 md:border-t-0 md:border-l"
        >
          <li className="text-sm font-semibold">{current.label} adds</li>
          {current.adds.map((doc) => (
            <li key={doc} className="flex gap-3 text-base leading-7 text-foreground">
              <DocSquare tone="add" />
              {doc}
            </li>
          ))}
          <li className="mt-2 border-t pt-4 text-sm leading-6 text-muted-foreground">
            Required by <span className="font-medium text-foreground">{current.by}</span>
            {current.note ? `. ${current.note}` : null}
          </li>
        </motion.ul>
      </div>
    </div>
  );
}

const voyageStops = [
  {
    label: "Before loading",
    title: "Request the ISF worksheet",
    body: (
      <>
        CBP wants the Importer Security Filing{" "}
        <Ext href="https://www.help.cbp.gov/s/article/Article-1868">no later than 24 hours before loading</Ext>. The data comes from the supplier, so the ask goes out first.
      </>
    )
  },
  {
    label: "After sailing",
    title: "Run the cross-checks",
    body: <>Invoice, packing list and draft bill of lading, against the PO and each other, while the supplier can still reissue. This is the window to fix a document.</>
  },
  {
    label: "Before arrival",
    title: "Confirm release and filings",
    body: (
      <>
        Original bill of lading or release, certificates, and prior notice{" "}
        <Ext href="https://ecfr.gov/current/title-21/part-1/subpart-I">8 hours before arrival by water</Ext>. Take the ETA from the bill of lading, not the PO.
      </>
    )
  }
];

function VoyageChecks() {
  const [stop, setStop] = useState(1);
  const transition = useSpring();
  const current = voyageStops[stop];

  return (
    <div className="min-w-0 border bg-card p-5 sm:p-8">
      <div className="relative grid grid-cols-3">
        <span aria-hidden className="absolute top-[9px] right-[16.66%] left-[16.66%] h-px bg-border" />
        {voyageStops.map((item, index) => {
          const active = index === stop;
          return (
            <button
              key={item.label}
              type="button"
              aria-pressed={active}
              onClick={() => setStop(index)}
              className="group relative flex min-h-11 flex-col items-center gap-3 text-center"
            >
              <span className="relative grid size-5 place-items-center bg-card">
                <span className="size-2.5 border border-foreground/50 bg-card" />
                {active ? <motion.span layoutId="voyage-square" transition={transition} className="absolute inset-0 bg-primary" /> : null}
              </span>
              <span
                className={cn(
                  "text-sm transition-colors sm:text-base",
                  active ? "font-semibold text-primary-text" : "text-muted-foreground group-hover:text-foreground"
                )}
              >
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
      <motion.div key={stop} initial={{ y: 8 }} animate={{ y: 0 }} transition={transition} className="mx-auto mt-8 max-w-2xl text-center">
        <p className="text-2xl font-semibold sm:text-3xl">{current.title}</p>
        <p className="mt-3 text-base leading-8 text-muted-foreground">{current.body}</p>
      </motion.div>
    </div>
  );
}

const ubikSteps = ["Document arrives", "Filed to its PO", "Checked against the PO and the set", "Supplier email drafted", "A person approves"];

function UbikFlow() {
  return (
    <ol className="grid min-w-0 gap-px border bg-border sm:grid-cols-5">
      {ubikSteps.map((step, index) => (
        <li key={step} className="flex items-start gap-3 bg-card p-4 sm:flex-col sm:gap-6 sm:p-5">
          <span className={cn("font-mono text-sm tabular-nums", index === ubikSteps.length - 1 ? "text-primary-text" : "text-muted-foreground")}>
            0{index + 1}
          </span>
          <span className="flex items-start gap-2 text-base font-medium leading-6">
            {index === ubikSteps.length - 1 ? <span aria-hidden className="mt-1.5 size-2.5 shrink-0 bg-primary" /> : null}
            {step}
          </span>
        </li>
      ))}
    </ol>
  );
}

const mismatchFaq = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: [
    {
      "@type": "Question",
      name: "Which document mismatches hold a food container?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "A container is held when the invoice, packing list and bill of lading disagree on a field that is filed or paid on: the tariff code, the container number, the carton count or net quantity, the invoice arithmetic, or a required document that never arrived."
      }
    },
    {
      "@type": "Question",
      name: "Which documents does imported meat need?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Meat, poultry and egg products need a foreign inspection certificate naming the producing establishment, species and net weight per lot, and FSIS Form 9540-1 filed before arrival. They are exempt from FDA prior notice."
      }
    },
    {
      "@type": "Question",
      name: "Which document differences can be ignored?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Kilograms against pounds within a set tolerance, gross against net carton weight when both are labelled, the freight invoice number against the commercial invoice number, and more than one seal number."
      }
    }
  ]
};

export function DocumentMismatchesArticle() {
  return (
    <div className="mt-12 grid min-w-0 grid-cols-[minmax(0,1fr)]">
      <JsonLd data={mismatchFaq} />

      <Section id="rule" title="The rule">
        <p className="max-w-4xl text-2xl font-semibold leading-snug sm:text-3xl">
          A difference matters if a filing, a payment or a release depends on that field. If nothing does, record it and do not email the supplier.
        </p>
      </Section>

      <Section id="holds" title="Eight differences, sorted">
        <MismatchBoard />
        <Prose>
          <p>
            The <Ext href="https://www.usitc.gov/harmonized_tariff_information/frequently_asked_questions">USITC</Ext> warns that the code a supplier gives you may be the one for the country of export. Check the tariff code first.
          </p>
          <p>
            A file can be present and wrong. We have seen an inspection report filed as a second packing list because both were spreadsheets with carton rows. A checklist that counts files passes it.
          </p>
        </Prose>
      </Section>

      <Section id="by-food" title="What each food adds">
        <Prose>
          <p>
            Every FDA-regulated food shipment needs prior notice. Food that arrives without it, or with it late or wrong, can be refused, and the importer pays storage and transport.
          </p>
        </Prose>
        <FoodDocuments />
      </Section>

      <Section id="when" title="When to check">
        <VoyageChecks />
        <Prose>
          <p>
            The dates come from the same weekly rhythm as{" "}
            <Link to="/blog/supplier-etd-eta-updates-without-a-portal/" className={linkClass}>
              supplier ETAs without a portal
            </Link>
            .
          </p>
        </Prose>
      </Section>

      <Section id="cost" title="What a hold costs">
        <Prose>
          <p>
            Once free time ends, carriers charge per container per day, in tiers that rise. Under the FMC&apos;s{" "}
            <Ext href="https://www.ecfr.gov/current/title-46/chapter-IV/subchapter-B/part-541">billing rule</Ext> a carrier must invoice within 30 days of the last charge, and an invoice missing a required field does not have to be paid.
          </p>
        </Prose>
      </Section>

      <Section id="how-ubik" title="How ubik does this">
        <UbikFlow />
        <Prose>
          <p>
            The rules are where &quot;ignore this one&quot; lives: the weight tolerance, which documents carry a seal, which origin needs which certificate. The steps are on the{" "}
            <Link to="/workflows/shipment-documents/" className={linkClass}>
              document verification
            </Link>{" "}
            page.
          </p>
        </Prose>
        <Closing location="blog_document_mismatches">Bring one shipment&apos;s document set and we will run it in front of you.</Closing>
      </Section>
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* Supplier ETAs without a portal                                                             */
/* ------------------------------------------------------------------------------------------ */

function PortalVsSheet() {
  const sides = [
    {
      title: "A portal asks",
      items: ["A login to your system", "Each PO confirmed in the network", "An advance ship notice, in the network or by EDI"],
      tone: "muted"
    },
    {
      title: "Suppliers already send",
      items: ["A work-in-progress spreadsheet", "In their own layout", "Attached to an email"],
      tone: "live"
    }
  ] as const;
  return (
    <div className="grid min-w-0 gap-px border bg-border md:grid-cols-2">
      {sides.map((side) => (
        <div key={side.title} className="bg-card p-5 sm:p-7">
          <p className={cn("text-sm font-semibold", side.tone === "live" ? "text-primary-text" : "text-muted-foreground")}>{side.title}</p>
          <ul className="mt-4 grid gap-3">
            {side.items.map((item) => (
              <li key={item} className={cn("text-xl font-medium leading-snug sm:text-2xl", side.tone === "muted" && "text-muted-foreground")}>
                {item}
              </li>
            ))}
          </ul>
          {side.tone === "live" ? (
            <div className="mt-6 flex items-center gap-3">
              <AppMark src="/logos/excel.svg" className="size-6" />
              <AppMark src="/logos/gmail.svg" className="size-6" />
              <AppMark src="/logos/outlook.svg" className="size-6" />
            </div>
          ) : null}
        </div>
      ))}
    </div>
  );
}

type SupplierKey = "s1" | "s2" | "s3";
const openPos: { po: string; supplier: SupplierKey }[] = [
  { po: "PO 4471", supplier: "s1" },
  { po: "PO 4472", supplier: "s2" },
  { po: "PO 4478", supplier: "s1" },
  { po: "PO 4480", supplier: "s2" },
  { po: "PO 4483", supplier: "s1" },
  { po: "PO 4490", supplier: "s2" }
];
const suppliers: { value: SupplierKey; label: string; paused?: boolean }[] = [
  { value: "s1", label: "Supplier 1" },
  { value: "s2", label: "Supplier 2" },
  { value: "s3", label: "Supplier 3", paused: true }
];
const askFields = ["ETD", "ETA", "Container", "B/L number"];

function SheetBuilder() {
  const [supplier, setSupplier] = useState<SupplierKey>("s1");
  const transition = useSpring();
  const current = suppliers.find((item) => item.value === supplier) ?? suppliers[0];
  const rows = openPos.filter((row) => row.supplier === supplier);

  return (
    <div className="min-w-0">
      <Tabs
        id="sheet-supplier"
        label="Choose a supplier"
        value={supplier}
        onChange={setSupplier}
        options={suppliers.map((item) => ({ value: item.value, label: item.label, count: openPos.filter((row) => row.supplier === item.value).length }))}
      />
      <div className="mt-4 grid border bg-card lg:grid-cols-[16rem_minmax(0,1fr)]">
        <div className="grid content-start gap-2 border-b p-5 lg:border-r lg:border-b-0">
          <p className="text-sm font-semibold">Open PO book</p>
          {openPos.map((row) => (
            <motion.span
              key={row.po}
              layout="position"
              transition={transition}
              className={cn("font-mono text-sm tabular-nums transition-colors", row.supplier === supplier ? "font-semibold text-foreground" : "text-muted-foreground")}
            >
              {row.po}
            </motion.span>
          ))}
        </div>
        <motion.div key={supplier} initial={{ x: 12 }} animate={{ x: 0 }} transition={transition} className="min-w-0 p-5">
          <p className="flex items-center gap-2 text-sm font-semibold">
            <AppMark src="/logos/excel.svg" />
            {current.paused ? `${current.label}: paused, nothing sent` : `${current.label}, sent with tonight's sheet`}
          </p>
          {current.paused ? (
            <p className="mt-6 max-w-lg text-base leading-7 text-muted-foreground">
              An email with nothing to answer teaches a supplier to ignore the next one.
            </p>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[30rem] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b">
                    <th scope="col" className="py-2 pr-4 font-semibold">PO</th>
                    {askFields.map((field) => (
                      <th key={field} scope="col" className="py-2 pr-4 font-semibold text-primary-text">
                        {field}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr key={row.po} className="border-b last:border-b-0">
                      <td className="py-3 pr-4 font-mono tabular-nums">{row.po}</td>
                      {askFields.map((field) => (
                        <td key={field} className="py-3 pr-4">
                          <span aria-hidden className="block h-5 w-full max-w-24 border border-dashed border-border" />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </motion.div>
      </div>
    </div>
  );
}

type ReplyDay = "none" | "2" | "6";
const chaseEvents = [
  { day: 1, label: "Sheet sent", detail: "In the supplier's working hours" },
  { day: 3, label: "One reminder", detail: "Same thread" },
  { day: 5, label: "Escalation, level 1", detail: "The first contact you set" },
  { day: 8, label: "Escalation, level 2", detail: "The next contact, on your schedule" }
];

function ChaseCadence() {
  const [reply, setReply] = useState<ReplyDay>("6");
  const transition = useSpring();
  const replyDay = reply === "none" ? Infinity : Number(reply);

  return (
    <div className="min-w-0">
      <Tabs
        id="chase-reply"
        label="When the supplier replies"
        value={reply}
        onChange={setReply}
        options={[
          { value: "2", label: "Reply on day 2" },
          { value: "6", label: "Reply on day 6" },
          { value: "none", label: "No reply" }
        ]}
      />
      <ol className="mt-4 grid gap-px border bg-border sm:grid-cols-4">
        {chaseEvents.map((event) => {
          const stopped = event.day > replyDay;
          return (
            <li key={event.day} className="relative flex items-start gap-4 bg-card p-5 sm:flex-col sm:gap-8">
              <span className="font-mono text-sm tabular-nums text-muted-foreground">Day {event.day}</span>
              <span className="grid gap-1">
                <span className={cn("text-lg font-semibold leading-6 transition-colors", stopped && "text-muted-foreground line-through")}>
                  {event.label}
                </span>
                <span className="text-sm leading-6 text-muted-foreground">{stopped ? "Not sent: the reply came in" : event.detail}</span>
              </span>
            </li>
          );
        })}
      </ol>
      <motion.p
        key={reply}
        initial={{ y: 6 }}
        animate={{ y: 0 }}
        transition={transition}
        className="mt-4 flex items-start gap-2 text-base font-medium leading-7"
      >
        <span aria-hidden className="mt-2.5 size-2.5 shrink-0 bg-primary" />
        {reply === "none" ? "Still waiting after day 8: the PO is flagged on the change report." : `Reply on day ${reply}: the cadence stops there.`}
      </motion.p>
    </div>
  );
}

function DateSource() {
  const [blIssued, setBlIssued] = useState(true);
  const transition = useSpring();
  const sources = [
    { key: "sheet", label: "Supplier sheet", value: "ETA 9 Jan", logo: "/logos/excel.svg" },
    { key: "po", label: "PO delivery date", value: "5 Jan", logo: "/logos/pdf.svg" },
    { key: "bl", label: "Bill of lading", value: blIssued ? "ETA 12 Jan" : "Not issued", logo: "/logos/pdf.svg" }
  ];
  const winner = blIssued ? "bl" : "sheet";

  return (
    <div className="min-w-0 border bg-card">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b px-5 py-3">
        <p className="text-sm font-semibold">Three sources for one date</p>
        <button
          type="button"
          role="switch"
          aria-checked={blIssued}
          onClick={() => setBlIssued((value) => !value)}
          className="flex min-h-11 items-center gap-3 text-sm font-medium"
        >
          Bill of lading issued
          <span className={cn("relative h-6 w-11 border transition-colors", blIssued ? "border-primary bg-primary" : "bg-background")}>
            <motion.span
              transition={transition}
              animate={{ x: blIssued ? 20 : 0 }}
              className={cn("absolute top-0.5 left-0.5 size-[1.125rem]", blIssued ? "bg-primary-foreground" : "bg-foreground/60")}
            />
          </span>
        </button>
      </div>
      <div className="grid gap-px bg-border sm:grid-cols-3">
        {sources.map((source) => {
          const wins = source.key === winner;
          return (
            <div key={source.key} className="relative bg-card p-5">
              <p className="flex items-center gap-2 text-sm text-muted-foreground">
                <AppMark src={source.logo} />
                {source.label}
              </p>
              <p className={cn("mt-4 font-mono text-2xl tabular-nums", wins ? "font-semibold text-foreground" : "text-muted-foreground")}>{source.value}</p>
              <p className="mt-2 min-h-6 text-sm font-semibold text-primary-text">
                {wins ? (
                  <motion.span layoutId="date-source-wins" transition={transition} className="inline-flex items-center gap-2">
                    <span aria-hidden className="size-2.5 bg-primary" />
                    Wins
                  </motion.span>
                ) : null}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}

const reportRows = [
  { po: "PO 4471", field: "ETD", old: "14 Nov", next: "14 Nov", source: "/logos/excel.svg" },
  { po: "PO 4472", field: "ETA", old: "2 Dec", next: "5 Dec", source: "/logos/gmail.svg" },
  { po: "PO 4478", field: "ETD", old: "21 Nov", next: "21 Nov", source: "/logos/excel.svg" },
  { po: "PO 4480", field: "ETA", old: "9 Dec", next: "9 Dec", source: "/logos/excel.svg" },
  { po: "PO 4483", field: "Container", old: "Blank", next: "MSKU 702114 3", source: "/logos/excel.svg" },
  { po: "PO 4490", field: "ETA", old: "16 Dec", next: "16 Dec", source: "/logos/gmail.svg" }
];

function ChangeReport() {
  const [view, setView] = useState<"changes" | "all">("changes");
  const transition = useSpring();
  const changed = reportRows.filter((row) => row.old !== row.next);
  const rows = view === "all" ? reportRows : changed;

  return (
    <div className="min-w-0">
      <Tabs
        id="change-report"
        label="Rows to read"
        value={view}
        onChange={setView}
        options={[
          { value: "changes", label: "Changes", count: changed.length },
          { value: "all", label: "Every row", count: reportRows.length }
        ]}
      />
      <div className="mt-4 border bg-card">
        <div className="flex items-center justify-between border-b px-5 py-3 text-sm">
          <span className="font-semibold">Change report</span>
          <span className="text-muted-foreground">Example</span>
        </div>
        <div className="hidden grid-cols-[1fr_1fr_1fr_1.3fr_4rem] gap-4 border-b px-5 py-2 text-xs font-semibold text-muted-foreground sm:grid">
          <span>PO</span>
          <span>Field</span>
          <span>Old</span>
          <span>New</span>
          <span>Source</span>
        </div>
        {rows.map((row) => {
          const isChange = row.old !== row.next;
          return (
            <motion.div
              key={row.po}
              layout="position"
              transition={transition}
              className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 border-b px-4 py-3 text-sm last:border-b-0 sm:grid-cols-[1fr_1fr_1fr_1.3fr_4rem] sm:px-5"
            >
              <span className="flex items-center gap-2 sm:contents">
                <span className="font-mono tabular-nums">{row.po}</span>
                <span className="text-muted-foreground sm:text-foreground">{row.field}</span>
              </span>
              <span className="justify-self-end sm:order-last sm:justify-self-start">
                <AppMark src={row.source} />
              </span>
              <span className="col-span-2 flex flex-wrap items-baseline gap-x-3 sm:contents">
                <span className={cn("font-mono tabular-nums text-muted-foreground", isChange && "line-through")}>{row.old}</span>
                <span className={cn("font-mono tabular-nums", isChange ? "font-semibold text-primary-text" : "text-muted-foreground")}>
                  {isChange ? row.next : "No change"}
                </span>
              </span>
            </motion.div>
          );
        })}
            </div>
    </div>
  );
}

const supplierHowTo = {
  "@context": "https://schema.org",
  "@type": "HowTo",
  name: "Weekly supplier ETD and ETA updates without a portal",
  step: [
    { "@type": "HowToStep", position: 1, name: "Generate the sheet", text: "Each night, build one sheet per supplier from the open PO book, with only their POs and four fields: ETD, ETA, container number and B/L number." },
    { "@type": "HowToStep", position: 2, name: "Send on a fixed weekday", text: "Send from your own mailbox on the same weekday, in the supplier's working hours. Remind once, then escalate in two levels." },
    { "@type": "HowToStep", position: 3, name: "Read back the changes", text: "Compare each reply with last week and show the team only what changed: PO, field, old value, new value and source." },
    { "@type": "HowToStep", position: 4, name: "Stop on reply", text: "End the reminders for a supplier as soon as their reply arrives." }
  ]
};

export function SupplierUpdatesArticle() {
  return (
    <div className="mt-12 grid min-w-0 grid-cols-[minmax(0,1fr)]">
      <JsonLd data={supplierHowTo} />

      <Section id="portal" title="Why a portal does not work">
        <PortalVsSheet />
        <Prose>
          <p>
            SAP Business Network, for example, has suppliers confirm each PO and send an advance ship notice in the network or by EDI. Your largest supplier may. The rest keep sending the spreadsheet, so the real job is reading it.
          </p>
        </Prose>
      </Section>

      <Section id="send" title="One sheet per supplier">
        <SheetBuilder />
        <Prose>
          <p>Generated the night before from the open PO book. Only their POs, only the four columns that change your plan.</p>
        </Prose>
      </Section>

      <Section id="chase" title="When to chase">
        <ChaseCadence />
        <Prose>
          <p>Same weekday every week, from your own mailbox. Suppliers answer a person they know, and the change report lands on a fixed weekday too.</p>
        </Prose>
      </Section>

      <Section id="wrong" title="What goes wrong">
        <DateSource />
        <Prose>
          <p>Decide which source wins for each field, write it down, and apply it the same way every week. Once a bill of lading exists, it wins for the ETA.</p>
          <p>
            Two more break the process: two files from one supplier group in different layouts, and supplier names that nearly match, which create two suppliers and duplicate rows. Map the variants to one record once.
          </p>
        </Prose>
      </Section>

      <Section id="team" title="What the team reads">
        <ChangeReport />
        <Prose>
          <p>
            The same ETAs feed the reorder decision on the{" "}
            <Link to="/workflows/replenishment/" className={linkClass}>
              replenishment
            </Link>{" "}
            page, and the sheet itself runs on the{" "}
            <Link to="/workflows/supplier-followups/" className={linkClass}>
              supplier updates
            </Link>{" "}
            page. Once dates are current, the next stall is paperwork:{" "}
            <Link to="/blog/invoice-packing-list-bill-of-lading-mismatches/" className={linkClass}>
              which mismatches hold a container
            </Link>
            .
          </p>
        </Prose>
        <Closing location="blog_supplier_updates">Bring last week&apos;s supplier spreadsheets and we will read them back as changes.</Closing>
      </Section>
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* Index-card figures: a small static table, real app marks, no tints                         */
/* ------------------------------------------------------------------------------------------ */

function CardTable({ className, head, rows }: { className?: string; head: string[]; rows: ReactNode[][] }) {
  return (
    <div className={cn("flex items-center justify-center p-6", className)}>
      <div className="w-full max-w-sm border bg-card text-[12.5px] leading-5">
        <div className="grid border-b px-3 py-2 font-semibold text-foreground" style={{ gridTemplateColumns: `repeat(${head.length}, minmax(0, 1fr))` }}>
          {head.map((cell) => (
            <span key={cell}>{cell}</span>
          ))}
        </div>
        {rows.map((row, index) => (
          <div key={index} className={cn("grid px-3 py-2 text-muted-foreground", index > 0 && "border-t")} style={{ gridTemplateColumns: `repeat(${head.length}, minmax(0, 1fr))` }}>
            {row.map((cell, cellIndex) => (
              <span key={cellIndex} className="flex items-center gap-1.5">
                {cell}
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export function DocumentMismatchesFigure({ className }: { className?: string }) {
  return (
    <CardTable
      className={className}
      head={["Field", "Verdict"]}
      rows={[
        [<><AppMark src="/logos/pdf.svg" />Tariff code</>, <span className="font-semibold text-destructive">Holds</span>],
        [<><AppMark src="/logos/excel.svg" />Cartons</>, <span className="font-semibold text-destructive">Holds</span>],
        [<><AppMark src="/logos/excel.svg" />kg vs lb</>, "Ignore"]
      ]}
    />
  );
}

export function SupplierUpdatesFigure({ className }: { className?: string }) {
  return (
    <CardTable
      className={className}
      head={["PO", "Field", "Change"]}
      rows={[
        ["PO 4472", "ETA", <><AppMark src="/logos/gmail.svg" />2 Dec to 5 Dec</>],
        ["PO 4483", "Container", <><AppMark src="/logos/excel.svg" />Added</>]
      ]}
    />
  );
}
