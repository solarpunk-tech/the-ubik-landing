import type { ReactNode } from "react";
import { PageShell } from "@/components/landing/PageShell";
import { Seo } from "@/components/seo/Seo";

// Public legal copy mapped from compliance/privacy/privacy-notice.md.
type Detail = {
  label: string;
  value: string;
};

type Section = {
  title: string;
  paragraphs?: (string | ReactNode)[];
  bullets?: string[];
  table?: {
    headers: string[];
    rows: string[][];
  };
  afterTable?: (string | ReactNode)[];
};

const details: Detail[] = [
  { label: "Company", value: "Solarpunk Technology" },
  { label: "Registered address", value: "6/A/1 Sunder Baug Towers, Makarpura Road, Opposite Hazira, Pratapnagar, Vadodara, Gujarat, India" },
  { label: "Privacy / data protection contact", value: "founders@theubik.com" },
  { label: "Grievance Officer (India DPDP Act)", value: "Shubhranshu Jha, COO/CPO - founders@theubik.com" }
];

const sections: Section[] = [
  {
    title: "1. Who we are",
    paragraphs: [
      'Ubik is operated by Solarpunk Technology ("Solarpunk", "Ubik", "we", "us"), a company headquartered in Vadodara, Gujarat, India. We operate a fully remote team.',
      'Ubik is an AI-native operations platform - a "24x7 Chief of Staff" for the perishable supply chain. Our product is delivered as a desktop application and web application at app.theubik.com, with our marketing site at theubik.com.',
      "This notice explains how we handle personal data. It is framed primarily around the India Digital Personal Data Protection Act, 2023 (DPDP Act), with a GDPR-ready structure for international users. Where we act as a processor on behalf of our business customers, the relevant customer's own privacy notice and our Data Processing Agreement govern that data; this notice then describes our practices for transparency."
    ]
  },
  {
    title: "2. Scope",
    paragraphs: ["This notice applies to:"],
    bullets: [
      "Visitors to theubik.com and app.theubik.com.",
      "Users of the Ubik desktop and web applications.",
      "Individuals whose data we process as a controller, such as our own employees, prospects, website visitors, and app visitors.",
      "For context, individuals whose data we process as a processor on behalf of our customers, such as meeting participants and individuals named in ingested customer content."
    ]
  },
  {
    title: "3. Data we collect",
    paragraphs: [
      "Account and contact data: name, work email, organisation, role, account identifiers.",
      "Authentication data: identity from Google Workspace or Microsoft OAuth sign-in. We do not store your identity provider password.",
      "Billing/payment metadata: plan, invoices and payment references. We do not store card numbers.",
      "Support communications: messages you send us.",
      "Meeting recordings and transcripts: when you use Ubik's meeting capture, our desktop application records meeting audio and our AI processor (Google Gemini API) transcribes it. Older versions of the desktop application record through our recording subprocessor, Recall.ai, which we are retiring. Recordings and transcripts are streamed to our backend, stored, and processed by AI models to produce summaries, action items and operational insight.",
      "Ingested customer content: where a customer connects integrations, we ingest content from Google Workspace (Gmail, Google Calendar, Contacts and Drive), Microsoft 365 (Outlook mail, calendar and contacts), Slack, and Zoho ERP - for example purchase orders, invoices, contracts, inventory and CRM data, and the personal data contained within them. Gmail, Google Calendar and Contacts are accessed through Aurinko, our email and calendar API provider. Ubik acts as a processor for this content.",
      "Data collected automatically: product/usage analytics via PostHog, error reports from our website, web application and servers, crash reports from our desktop application, application/session data necessary to operate the service, and device/security data for managed workforce devices. Error and crash reports describe the fault (the page or screen, the error, the application version and a reference id); they are sent to PostHog and are not used to identify you beyond the account they belong to.",
      "Voice dictation: when you use the microphone to dictate a message, the audio clip is sent to OpenAI for speech-to-text and the text is returned to you. We do not keep the audio clip.",
      "LLM prompts and outputs: to deliver AI features, customer content is sent as prompts to large language models and the outputs are returned and stored.",
      "Record of AI calls: for every customer organisation, we keep a record of each call our service makes to an AI model: the prompt, the response, the model used, the time taken, the cost and the outcome. The prompt and response are encrypted with keys managed in Google Cloud Key Management Service and are deleted after 90 days, or sooner where a customer has agreed a shorter period. Solarpunk staff can read them to investigate errors, quality and cost, and every such view is recorded in an audit log. The call details without the prompt or response (model, token counts, cost, timing and status) are kept for up to 400 days. Prompts and responses from customer organisations are not sent to our analytics provider; it receives only the call details."
    ]
  },
  {
    title: "3a. Google user data",
    paragraphs: [
      "When you connect your Google account, ubik uses your Google data to do the job you asked it to do. Here is what that means, item by item."
    ],
    table: {
      headers: ["What", "What ubik does with it"],
      rows: [
        ["Gmail messages and attachments", "Reads them to show your inbox, sort what needs action, pull out tasks and draft replies for you to review."],
        ["Sending mail", "Sends an email only when you click Send."],
        ["Mailbox changes", "Marks read or unread, archives, labels or saves a draft in Gmail only when you do it in ubik."],
        ["Google Calendar", "Shows your meetings, prepares pre-reads, and creates or deletes an event only when you schedule or cancel a meeting."],
        ["Contacts and Other contacts", "Shows names and photos next to your mail. Read-only: ubik never creates, edits or deletes a contact."],
        ["Profile and email address", "Signs you in and shows who you are."]
      ]
    },
    afterTable: [
      "Your Google data is shown only to you and your organisation's ubik workspace. We never sell it and never use it for advertising.",
      "We do not use Google user data to develop, improve or train AI or machine-learning models, ours or anyone else's.",
      "People at ubik do not read your Google data, except with your consent for a specific request such as support, for security investigations, or where the law requires it.",
      "We keep it while your account is connected. You can disconnect in Settings, or at myaccount.google.com/permissions. Synced Google data is deleted within 7 days of a disconnect or a deletion request. To ask for deletion, use the deletion form or write to founders@theubik.com.",
      "We reach Gmail, Google Calendar and Contacts through Aurinko, our email and calendar API provider. Google data is also processed by our hosting providers (Google Cloud and Amazon Web Services) and the AI processors in section 7, only to provide these features.",
      "Outlook users connect mail, calendar and contacts through Microsoft Graph, with the same uses and limits.",
      <>
        ubik&apos;s use and transfer to any other app of information received from Google APIs will adhere to the{" "}
        <a
          href="https://developers.google.com/terms/api-services-user-data-policy"
          target="_blank"
          rel="noopener noreferrer"
          className="text-primary-text underline underline-offset-4"
        >
          Google API Services User Data Policy
        </a>
        , including the Limited Use requirements.
      </>
    ]
  },
  {
    title: "4. Controller vs processor roles",
    table: {
      headers: ["Data", "Our role"],
      rows: [
        ["Meeting recordings/transcripts (customer meetings)", "Processor (customer is controller)"],
        ["Ingested customer content (email/Slack/Drive/ERP)", "Processor"],
        ["Customer PII within customer content/account", "Processor"],
        ["Our employee/workforce data", "Controller"],
        ["Website & app visitor analytics", "Controller"],
        ["Prospect/marketing contact data", "Controller"]
      ]
    },
    paragraphs: ["When we are a processor, we process personal data only on the documented instructions of the customer under a Data Processing Agreement (DPA)."]
  },
  {
    title: "5. Purposes and lawful bases",
    paragraphs: [
      "Where the India DPDP Act applies, our processing relies on consent or on legitimate uses permitted under the Act. Where the GDPR or UK GDPR applies, our lawful bases under Article 6 are shown below.",
      "Special category data: meeting recordings/transcripts are not used for biometric identification. They may incidentally contain special-category data, such as health or financial information discussed in a meeting. Any such data is processed only on the controller's documented instructions and, where applicable, under explicit consent managed by the controller. We do not intentionally process special-category data and rely on the customer to manage lawful basis under Art. 9 of the GDPR."
    ],
    table: {
      headers: ["Purpose", "Role", "GDPR Art. 6 basis"],
      rows: [
        ["Providing the Ubik service, including recording, transcription, ingestion, and AI processing to customers", "Processor", "Controller's basis; our processing per DPA"],
        ["Account creation, authentication, billing", "Controller", "Contract (Art. 6(1)(b))"],
        ["Product analytics and service improvement", "Controller", "Legitimate interests (Art. 6(1)(f)) / consent where required"],
        ["Security, fraud prevention, service integrity", "Controller", "Legitimate interests (Art. 6(1)(f))"],
        ["Marketing communications to prospects", "Controller", "Consent (Art. 6(1)(a)) / legitimate interests"],
        ["Employee/workforce administration", "Controller", "Contract / legal obligation / legitimate interests"],
        ["Complying with legal obligations", "Controller", "Legal obligation (Art. 6(1)(c))"]
      ]
    }
  },
  {
    title: "6. Recordings: notification and consent",
    paragraphs: [
      "Recording laws vary by jurisdiction and some require all-party consent. Customers are responsible, as controllers, for notifying and, where required, obtaining consent from meeting participants. Ubik surfaces in-product recording indicators so that participants are made aware when capture is active, and our customer documentation sets out host responsibilities for participant notification. See our DPIA for meeting recording and transcription for detail."
    ]
  },
  {
    title: "7. Recipients and subprocessors",
    paragraphs: [
      "We share personal data with vendors that help us deliver the service, with our cloud infrastructure provider, and with professional advisers or authorities where legally required. We do not sell personal data.",
      "Our current list of subprocessors is published on our subprocessor page and on our Trust Center. We notify customers of changes per our DPA: 30-day advance notice.",
      "Primary infrastructure is Google Cloud Platform. Parts of the service, including mail and calendar connections, run on Amazon Web Services (Amazon EC2 in India). AI processing is performed mainly through Amazon Web Services (Amazon Bedrock), with Anthropic and OpenAI as alternatives, and embeddings by Voyage AI. Gmail, Google Calendar and Contacts are accessed through Aurinko. Meetings recorded by the desktop app are transcribed through Google (Gemini API); older versions of the desktop app use Recall.ai, which we are retiring. Error reports, crash reports and analytics go to PostHog. See the subprocessor list for the full set."
    ]
  },
  {
    title: "8. International transfers",
    paragraphs: [
      "We are based in India and our primary data residency is Asia-Pacific (GCP asia-south1). Some subprocessors are located in the United States and other regions, so personal data may be transferred internationally.",
      "Where the GDPR/UK GDPR applies, such transfers are made under appropriate safeguards, principally the EU Standard Contractual Clauses (SCCs) - Module 2 (controller-to-processor) and Module 3 (processor-to-processor) - for transfers to US-based subprocessors, together with a Data Processing Agreement per subprocessor and supplementary measures as needed."
    ]
  },
  {
    title: "9. Ubik mobile application (Android and iOS)",
    paragraphs: [
      "The Ubik mobile application (\"Ubik\" on Google Play and the App Store) is our app for customer floor staff to photograph paper production records so that office teams can review them. The application is available only to users invited by a Ubik customer and is used under that customer's agreement with us; when you use it, we process the data described here as a processor on that customer's behalf.",
      "Camera: the application requests camera access solely to photograph production sheets. Photographs are taken only when you press the capture control, are stored on the device only until they are uploaded, and are then transmitted over an encrypted connection to Ubik's servers, where they are stored in your organisation's workspace and shown to authorised office users of that organisation. We do not access your photo library, and we do not use photographs for advertising, profiling, or training general-purpose AI models.",
      "Account: sign-in uses your organisation's Google or Microsoft account, and we hold your name, work email, organisation, and role to authenticate you and to attribute captured records to you. A session token is stored on the device so that you stay signed in; signing out or uninstalling the application removes it.",
      "Capture metadata: with each photograph we record the facility, line, production date, and sheet type you enter, the time of capture, and a perceptual fingerprint of the image that is used only to flag duplicate photographs of the same sheet.",
      "Diagnostics: the application may send crash and error reports (device model, operating system version, application version, and the error itself) so that we can keep it working. These reports do not include your photographs.",
      "We do not show advertising in the application, do not sell personal information, and do not share it with third parties other than the subprocessors described in section 7. Retention follows the controlling customer's instructions and section 10; you can request deletion of your captured records through your organisation or by contacting founders@theubik.com."
    ]
  },
  {
    title: "10. Retention",
    paragraphs: [
      "We retain personal data only as long as necessary for the purposes above or as required by law.",
      "When we act as a processor, deletion and return follow the customer's instructions and our DPA."
    ],
    table: {
      headers: ["Data", "Retention"],
      rows: [
        ["Meeting recordings & transcripts", "Per customer configuration; default until a deletion request or contract end + 30 days"],
        ["Ingested customer content", "For the term of the customer agreement, then deleted/returned per DPA"],
        ["Account & billing data", "Term of agreement; billing records retained 7 years (tax/accounting)"],
        ["AI prompts and responses (record of AI calls)", "90 days, encrypted, or shorter where agreed with the customer"],
        ["AI call details without content (model, tokens, cost, timing, status)", "Up to 400 days"],
        ["Access log of staff views of AI prompts and responses", "3 years"],
        ["Product analytics (PostHog)", "14 months"],
        ["Database backups", "Automated backups 7 days; on-demand backups deleted after 14 days"],
        ["Employee data", "Employment tenure + statutory minimum"]
      ]
    }
  },
  {
    title: "11. Cookies and analytics",
    paragraphs: [
      "We use a small number of cookies and similar technologies. Strictly-necessary cookies for authentication/session and UI state are always set. Analytics are provided by PostHog, which we operate as controller, in three tiers: server-side service telemetry linked to your account (nothing stored on your device); cookieless counts on theubik.com and in the app when you have not accepted analytics; and, only if you accept, identified product analytics and masked session replays in the app. IP addresses are not stored. Errors on theubik.com are reported to PostHog the same cookieless way, with the page and the error but nothing that identifies you. See our Cookie & Tracker Inventory for details.",
      "See our Cookie & Tracker Inventory for the full list and our handling of consent and the Global Privacy Control (GPC) signal."
    ]
  },
  {
    title: "12. Security",
    paragraphs: [
      "We implement technical and organisational measures appropriate to the risk, including encryption in transit and at rest, access controls and least privilege, managed infrastructure on GCP, device management for workforce endpoints, logging and monitoring. See the TOMs annex in our DPA. No method of transmission or storage is fully secure; we cannot guarantee absolute security."
    ]
  },
  {
    title: "13. Your rights",
    paragraphs: [
      "Depending on your location, you may have rights to access, correct, delete, restrict or object to processing, port your data, and withdraw consent. Under the GDPR you may also lodge a complaint with a supervisory authority. Under the India DPDP Act you have rights of access, correction, completion, erasure, grievance redressal and nomination.",
      <>
        To request deletion of your personal data specifically, submit a request via our{" "}
        <a
          href="https://forms.gle/LpJA7WWis8rdXsXp9"
          target="_blank"
          rel="noopener noreferrer"
          className="text-primary underline-offset-4 hover:underline"
        >
          data deletion request form
        </a>
        . For all other rights requests (access, correction, portability, objection), contact us at founders@theubik.com. Where we process your data as a processor on behalf of a customer, we will refer your request to that customer and assist them in responding.
      </>,
      "All data deletion requests are logged and tracked internally, with confirmation sent to the requester upon completion.",
      "We will respond within the timeframe required by applicable law, for example within one month under the GDPR."
    ]
  },
  {
    title: "14. Children",
    paragraphs: [
      "Ubik is a business product not directed to children. We do not knowingly collect personal data from children. Under the India DPDP Act, processing of children's data requires verifiable parental consent; we do not knowingly process such data."
    ]
  },
  {
    title: "15. Changes to this notice",
    paragraphs: [
      "We may update this notice from time to time. Material changes will be communicated by email and/or in-product notice, and the version and effective date will change."
    ]
  }
];

function LegalTable({ table }: { table: NonNullable<Section["table"]> }) {
  return (
    <div className="mt-5 overflow-hidden border">
      <div className="grid gap-px bg-border">
        <div className={`hidden gap-px bg-border text-sm font-semibold md:grid ${table.headers.length === 2 ? "md:grid-cols-2" : "md:grid-cols-3"}`}>
          {table.headers.map((header) => (
            <div key={header} className="bg-shell p-4">{header}</div>
          ))}
        </div>
        {table.rows.map((row) => (
          <div key={row.join("|")} className={`grid gap-px bg-border ${row.length === 2 ? "md:grid-cols-2" : "md:grid-cols-3"}`}>
            {row.map((cell, index) => (
              <div key={`${cell}-${index}`} className="bg-background p-4">
                <p className="text-xs font-medium text-muted-foreground md:hidden">{table.headers[index]}</p>
                <p className="mt-1 text-sm leading-6 text-muted-foreground md:mt-0">{cell}</p>
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export default function Privacy() {
  return (
    <PageShell>
      <Seo
        title="Privacy Notice | ubik"
        description="How ubik handles personal data across the website, app, desktop product, and customer workflows."
        canonical="https://theubik.com/legal/privacy/"
      />
      <main className="container-page section-y">
        <article className="mx-auto max-w-4xl">
          <p className="text-sm font-medium text-muted-foreground">Version 1.2, effective 18 December 2026</p>
          <h1 className="mt-3 text-5xl font-semibold">Privacy Notice</h1>
          <p className="mt-6 text-lg leading-8 text-muted-foreground">
            This notice explains how Ubik handles personal data across our website, app, desktop product, and customer workflows.
          </p>

          <div className="mt-8 grid gap-px bg-border sm:grid-cols-2">
            {details.map(({ label, value }) => (
              <div key={label} className="bg-background p-4">
                <p className="text-xs font-medium text-muted-foreground">{label}</p>
                <p className="mt-2 text-sm leading-6">{value}</p>
              </div>
            ))}
          </div>

          <div className="mt-12 flex flex-col gap-10">
            {sections.map(({ title, paragraphs, bullets, table, afterTable }) => (
              <section key={title}>
                <h2 className="text-2xl font-semibold">{title}</h2>
                <div className="mt-4 grid gap-3 leading-7 text-muted-foreground">
                  {paragraphs?.map((paragraph, index) => (
                    <p key={typeof paragraph === "string" ? paragraph : `paragraph-${index}`}>{paragraph}</p>
                  ))}
                  {bullets ? (
                    <ul className="grid gap-2 pl-5">
                      {bullets.map((item) => (
                        <li key={item} className="list-disc">{item}</li>
                      ))}
                    </ul>
                  ) : null}
                </div>
                {table ? <LegalTable table={table} /> : null}
                {afterTable ? (
                  <div className="mt-5 grid gap-3 leading-7 text-muted-foreground">
                    {afterTable.map((item, index) => (
                      <p key={typeof item === "string" ? item : `after-${index}`}>{item}</p>
                    ))}
                  </div>
                ) : null}
              </section>
            ))}
          </div>

          <section className="mt-12 border bg-card p-5">
            <h2 className="text-2xl font-semibold">16. Contact</h2>
            <div className="mt-4 grid gap-3 text-sm leading-6 text-muted-foreground">
              <p>Solarpunk Technology - 6/A/1 Sunder Baug Towers, Makarpura Road, Opposite Hazira, Pratapnagar, Vadodara, Gujarat, India</p>
              <p>Privacy contact: founders@theubik.com</p>
              <p>India Grievance Officer (DPDP): Shubhranshu Jha, COO/CPO - founders@theubik.com</p>
              <p>EU / GDPR: Ubik is not currently targeting the EU and has not yet appointed an Article 27 representative. Full GDPR readiness, including the appointment of an Article 27 EU representative, is planned as part of a future EU expansion.</p>
              <p>Transfer safeguards (SCCs and per-subprocessor DPAs) are already in place because data flows to US-based subprocessors today.</p>
            </div>
          </section>
        </article>
      </main>
    </PageShell>
  );
}
