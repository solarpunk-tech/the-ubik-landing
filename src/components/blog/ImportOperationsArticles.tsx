import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { AppMark } from "@/components/landing/AppMark";
import { cn } from "@/lib/utils";

const linkClass = "font-medium text-primary-text underline underline-offset-4";

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section id={id} className="scroll-mt-24 border-t py-8 sm:py-10">
      <h2 className="text-3xl font-semibold">{title}</h2>
      <div className="mt-5 grid gap-4 text-base leading-8 text-muted-foreground">{children}</div>
    </section>
  );
}

function Ext({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noreferrer" className={linkClass}>
      {children}
    </a>
  );
}

function Bullets({ items }: { items: ReactNode[] }) {
  return (
    <ul className="grid gap-3 pl-5 [list-style:disc]">
      {items.map((item, index) => (
        <li key={index}>{item}</li>
      ))}
    </ul>
  );
}

function DataTable({ head, rows, caption }: { head: ReactNode[]; rows: ReactNode[][]; caption?: string }) {
  return (
    <figure className="min-w-0">
      <div className="overflow-x-auto border bg-card">
        <table className="w-full min-w-[34rem] border-collapse text-left text-sm leading-6">
          <thead>
            <tr className="border-b">
              {head.map((cell, index) => (
                <th key={index} scope="col" className="px-4 py-3 font-semibold text-foreground">
                  {cell}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, rowIndex) => (
              <tr key={rowIndex} className={cn(rowIndex > 0 && "border-t")}>
                {row.map((cell, cellIndex) => (
                  <td key={cellIndex} className={cn("px-4 py-3 align-top", cellIndex === 0 ? "font-medium text-foreground" : "text-muted-foreground")}>
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {caption ? <figcaption className="mt-2 text-xs leading-5 text-muted-foreground">{caption}</figcaption> : null}
    </figure>
  );
}

export function DocumentMismatchesArticle() {
  return (
    <div className="mt-10 grid min-w-0 grid-cols-[minmax(0,1fr)] gap-0">
      <p className="pb-8 text-lg leading-8 text-muted-foreground">
        A food container gets held when the documents disagree on something that gets filed with customs or FDA: the tariff code, the container number, the carton count, or a filing that was never made. A weight that differs by a rounding error between kilograms and pounds holds nothing, and neither does a packing list that states gross weight where the invoice states net.
      </p>
      <p className="pb-8 text-base leading-8 text-muted-foreground">
        Published checklists list every difference and stop there. A documents team that follows them spends Monday chasing a supplier over a few hundred grams while the container with the wrong tariff code sails.
      </p>

      <Section id="wrong-code" title="What one wrong code cost">
        <p>
          Before ubik, our founder ran a $450M seafood order book. A container of shrimp once sat at the Port of LA for 4 days and $3,000 because the invoice and the bill of lading carried different HS codes. The right code was in the ERP and in the supplier&apos;s email the whole time. Nobody had put the two documents side by side before the vessel arrived.
        </p>
        <p>
          Suppliers often print their own country&apos;s tariff code. Only the first six digits of a code are shared internationally, and the remaining digits can be unique to each country. The{" "}
          <Ext href="https://www.usitc.gov/harmonized_tariff_information/frequently_asked_questions">USITC</Ext> warns that a code from your supplier may be the one for the country of export, not the US number. A US entry needs the 10-digit one.
        </p>
      </Section>

      <Section id="holds" title="Mismatches that hold a container">
        <p>These are the ones to stop for. Each one touches a filing, a payment or a release.</p>
        <DataTable
          head={["What disagrees", "Between", "Why it matters"]}
          rows={[
            ["Tariff code", "Invoice, bill of lading, your ERP", "The entry is filed on one of them. See above."],
            ["Container number", "Bill of lading, packing list, invoice", "It identifies the box on the carrier's manifest. If another document names a different one, your documents describe a different shipment."],
            ["Seal number", "Invoice, bill of lading", "A misread digit or letter causes trouble with insurance claims."],
            ["Carton count", "Packing list, invoice, shipment sheet", "A count that is off by two cartons looks the same as a spreadsheet showing 3,100 as 3.1E+3, until someone opens the file."],
            ["Invoice arithmetic", "The invoice against itself", "Quantity times unit price does not equal the invoice total. Entered value and duty follow the total."],
            ["A document that never came", "Your required set", "Health certificate, ISF worksheet or SIMP declaration missing. See the next section."]
          ]}
          caption="The mismatches that hold a container, by field and by the documents to compare."
        />
      </Section>

      <Section id="skipped" title="The documents general checklists skip">
        <p>
          Guides written for general cargo stop at the invoice, the packing list and the bill of lading. A food importer&apos;s set is longer. One US importer we work with requires 12 to 13 documents per shipment, and the list changes by origin.
        </p>
        <p>The filings with deadlines:</p>
        <Bullets
          items={[
            <>
              <strong className="text-foreground">Importer Security Filing.</strong> CBP wants it <Ext href="https://www.help.cbp.gov/s/article/Article-1868">no later than 24 hours before the cargo is loaded</Ext> on the vessel, and may issue liquidated damages of $5,000 per violation for an inaccurate, incomplete or late filing. The data comes from your supplier&apos;s ISF worksheet, so the request has to go out before loading.
            </>,
            <>
              <strong className="text-foreground">FDA prior notice.</strong> For food arriving by water, FDA must confirm it <Ext href="https://ecfr.gov/current/title-21/part-1/subpart-I">no less than 8 hours before arrival</Ext> at the port. Food that arrives without it is subject to refusal and is held at the port.
            </>,
            <>
              <strong className="text-foreground">Seafood Import Monitoring Program.</strong> NOAA&apos;s program covers{" "}
              <Ext href="https://www.fisheries.noaa.gov/international/international-affairs/seafood-import-monitoring-program">thirteen species groups</Ext>, shrimp among them, and the importer of record reports harvest data at entry.
            </>,
            <>
              <strong className="text-foreground">Lot records.</strong> FDA&apos;s food traceability rule will not be enforced before{" "}
              <Ext href="https://www.fda.gov/food/food-safety-modernization-act-fsma/fsma-final-rule-requirements-additional-traceability-records-certain-foods">July 20, 2028</Ext>. The lot codes it asks for are the same ones printed on today&apos;s health certificates and packing lists.
            </>
          ]}
        />
        <p>
          A file can also be present and wrong. We have seen an inspection report filed as a second packing list because both were spreadsheets with carton rows. A checklist that counts files would have passed it.
        </p>
      </Section>

      <Section id="ignore" title="Differences you can ignore">
        <p>This is where a documents team gets its Monday back.</p>
        <Bullets
          items={[
            <>
              <strong className="text-foreground">Kilograms against pounds.</strong> Converted, a weight in pounds rarely lands on exactly the kilograms printed on the invoice. A gap of a few hundred grams on a 15-tonne load is rounding. Set a tolerance and move on.
            </>,
            <>
              <strong className="text-foreground">Gross against net carton weight.</strong> Packing lists often state gross weight per carton while buyers work in net. Both are right.
            </>,
            <>
              <strong className="text-foreground">Two invoice numbers.</strong> The freight invoice and the commercial invoice are different documents with different numbers. A check that compares them will fail every time.
            </>,
            <>
              <strong className="text-foreground">More than one seal number.</strong> A shipment can carry several, and not every field labelled &quot;seal number&quot; on a form is one.
            </>
          ]}
        />
        <p>
          The rule we use: a difference matters if a filing, a payment or a release depends on that field. If nothing does, record it and do not email the supplier.
        </p>
      </Section>

      <Section id="when" title="When to check">
        <p>Checking the set when it arrives is too late for half of it.</p>
        <ol className="grid gap-3 pl-5 [list-style:decimal]">
          <li>Before loading: ask the supplier for the ISF worksheet and send it to your customs broker the day it arrives.</li>
          <li>After sailing: the invoice, packing list and draft bill of lading arrive. Run the cross-checks now, while the supplier can still reissue.</li>
          <li>Before arrival: confirm the original bill of lading or the release, the health certificate and prior notice. Take the ETA from the bill of lading. The delivery date on the PO is a plan.</li>
        </ol>
        <p>
          Ocean transit takes weeks, which is why skipping step 2 is expensive: the time to fix a document is between sailing and arrival. The same weekly rhythm applies to the dates themselves, covered in{" "}
          <Link to="/blog/supplier-etd-eta-updates-without-a-portal/" className={linkClass}>
            weekly ETD and ETA updates without a portal
          </Link>
          .
        </p>
      </Section>

      <Section id="how-ubik" title="How ubik does this">
        <p>
          ubik files each supplier document to its PO from the document itself, checks the set against the PO and against each other, and drafts the email to the supplier for anything that fails. A person approves the email before it goes. The steps are on the{" "}
          <Link to="/workflows/shipment-documents/" className={linkClass}>
            document verification
          </Link>{" "}
          page.
        </p>
        <p>
          At one US importer, in the 30 days to 29 October 2026, it read and sorted 1,169 emails to the documents inbox, filed 99 documents to their PO with no one sorting them, and ran 7 cross-document checks by rules. The rules are where &quot;ignore this one&quot; lives: tolerance on weight, which documents carry a seal number, which origin needs which certificate. Supplier chasing follows the same pattern on the{" "}
          <Link to="/workflows/supplier-followups/" className={linkClass}>
            supplier updates
          </Link>{" "}
          page.
        </p>
        <p>
          <Link to="/demo/" className={linkClass}>
            Request a demo
          </Link>{" "}
          and bring one shipment&apos;s document set. We will run it in front of you.
        </p>
      </Section>
    </div>
  );
}

export function SupplierUpdatesArticle() {
  return (
    <div className="mt-10 grid min-w-0 grid-cols-[minmax(0,1fr)] gap-0">
      <p className="pb-8 text-lg leading-8 text-muted-foreground">
        Send every supplier one sheet a week with only their open POs, ask for four fields, and read back only what changed. That gets an importer a weekly ETD and ETA for every order without asking a factory in Vietnam or India to log in to anything.
      </p>

      <Section id="portal" title="Why a portal does not work">
        <p>
          A supplier portal asks the supplier to do your data entry in your system. Your largest supplier might. The other 19 will keep sending what they already produce: a work-in-progress spreadsheet, attached to an email, in their own layout.
        </p>
        <p>
          So the real job is reading 20 spreadsheets. One importer we work with follows 20 suppliers across 3 time zones, and the status of every container used to live in whoever last read the email.
        </p>
      </Section>

      <Section id="send" title="What to send">
        <p>
          One sheet per supplier, generated from the open PO book in the ERP the night before. Only their POs. Only the columns they need to fill. Ask for four fields, because they are the ones that change your plan:
        </p>
        <DataTable
          head={["Field", "Why you need it weekly"]}
          rows={[
            ["ETD", "A slipped sailing date is the earliest warning you get."],
            ["ETA", "Three buyer promises may ride on one ETA."],
            ["Container number", "Without it you cannot track the box yourself."],
            ["B/L number", "It ties the shipment to its documents."]
          ]}
        />
        <p>Paused suppliers get nothing. An email with nothing to answer teaches people to ignore the next one.</p>
      </Section>

      <Section id="chase" title="When to chase">
        <p>Ocean freight moves in weeks, so a weekly rhythm is enough.</p>
        <Bullets
          items={[
            "Send on the same weekday each week, and have the change report ready on a fixed weekday too. People plan around a rhythm.",
            "Send in the supplier's working hours. A reminder that lands at 2 am in Ho Chi Minh City is at the bottom of the inbox by morning.",
            "Remind once. Then escalate in two levels, on the schedule you set.",
            "Stop when the reply arrives. The cadence must end."
          ]}
        />
        <p>Every email goes from your own mailbox. Suppliers answer a person they know.</p>
      </Section>

      <Section id="wrong" title="What goes wrong">
        <p>These broke the process at real importers before we handled them.</p>
        <Bullets
          items={[
            <>
              <strong className="text-foreground">Two files from one supplier group.</strong> One agent sent the importer&apos;s own template for one factory and the factory&apos;s own layout for the other. Both have to be read into the same table.
            </>,
            <>
              <strong className="text-foreground">Supplier names that almost match.</strong> The legal name with &quot;CO., LTD.&quot; in capitals on one file and a short trading name on the next creates two suppliers and duplicate rows. Map the variants to one record once.
            </>,
            <>
              <strong className="text-foreground">Three sources for the same date.</strong> The supplier&apos;s sheet has an ETD, the PO has a delivery date and the bill of lading has an ETA. Decide which source wins for each field, write it down, and apply it the same way every week. Once a bill of lading exists, it is the better source for the ETA.
            </>,
            <>
              <strong className="text-foreground">Reading everything back.</strong> If 14 POs come back and 2 changed, the team should see 2 lines.
            </>
          ]}
        />
      </Section>

      <Section id="team" title="What the team sees">
        <p>
          A weekly change report: PO, field, old value, new value. Every supplier reply is kept on record against the PO. If a reply is unclear, the clarification goes out from your own mailbox.
        </p>
        <DataTable
          head={["PO", "Field", "Old", "New", "Source"]}
          rows={[
            ["Order 1", "ETD", "14 Nov", "18 Nov", <span key="s1" className="inline-flex items-center gap-2"><AppMark src="/logos/excel.svg" />Supplier sheet</span>],
            ["Order 2", "ETA", "2 Dec", "5 Dec", <span key="s2" className="inline-flex items-center gap-2"><AppMark src="/logos/gmail.svg" />Email reply</span>],
            ["Order 3", "Container", "Blank", "Added", <span key="s3" className="inline-flex items-center gap-2"><AppMark src="/logos/excel.svg" />Supplier sheet</span>]
          ]}
          caption="An illustration of the change report. The orders and dates are examples."
        />
        <p>
          The same ETAs feed the reorder decision: stock at sea counts only if the date is current. That link is on the{" "}
          <Link to="/workflows/replenishment/" className={linkClass}>
            replenishment
          </Link>{" "}
          page, and the weekly sheet itself is on the{" "}
          <Link to="/workflows/supplier-followups/" className={linkClass}>
            supplier updates
          </Link>{" "}
          page.
        </p>
        <p>
          Once the dates are current, the next place a shipment gets stuck is the paperwork. We cover which document differences hold a container in{" "}
          <Link to="/blog/invoice-packing-list-bill-of-lading-mismatches/" className={linkClass}>
            which document mismatches hold a food container
          </Link>
          .
        </p>
        <p>
          <Link to="/demo/" className={linkClass}>
            Request a demo
          </Link>{" "}
          and bring last week&apos;s supplier spreadsheets. We will read them back as changes.
        </p>
      </Section>
    </div>
  );
}

/** Index-card figures for the two Import operations notes: a small static table, real app marks, no tints. */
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
      head={["Field", "Invoice", "B/L"]}
      rows={[
        ["Tariff code", <><AppMark src="/logos/pdf.svg" />1605.29</>, <><AppMark src="/logos/pdf.svg" />0306.17</>],
        ["Container", <><AppMark src="/logos/pdf.svg" />Match</>, <><AppMark src="/logos/pdf.svg" />Match</>],
        ["Seal", <><AppMark src="/logos/pdf.svg" />Match</>, <><AppMark src="/logos/pdf.svg" />Match</>]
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
        ["Order 1", "ETD", <><AppMark src="/logos/excel.svg" />14 Nov to 18 Nov</>],
        ["Order 2", "ETA", <><AppMark src="/logos/gmail.svg" />2 Dec to 5 Dec</>],
        ["Order 3", "Container", <><AppMark src="/logos/excel.svg" />Added</>]
      ]}
    />
  );
}
