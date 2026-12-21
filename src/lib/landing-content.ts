import { FingerprintIcon, LockKeyIcon, ShieldCheckIcon } from "@phosphor-icons/react";
export { blogPosts, featuredBlogPost } from "@/lib/blog";

export interface Faq {
  question: string;
  answer: string;
  paragraphs?: string[];
  bullets?: string[];
  seeMore?: { label: string; href: string };
}

export const compareBacklink = {
  label: "See how ubik is different from ChatGPT, Claude, Gemini and Perplexity",
  href: "https://docs.theubik.com/getting-started/vs-other-llms"
};

export const heroTickerItems = [
  "Live for Global Frozen Food",
  "Testing for Meat",
  "Testing for Dairy",
  "Testing for Frozen Veggies"
];

export const queueActions = ["Delegate", "Assign", "Analyse", "Review"];

export const liveQueueRows = [
  {
    title: "RFQ ready to quote",
    copy: "Importer asks for partial shipment: inventory, COGS, and margin guardrail pulled in 30s.",
    apps: ["Gmail", "Salesforce"],
    status: "Now"
  },
  {
    title: "Container ETA shifted",
    copy: "India to NJ went 34 to 52 days: downstream promise dates auto-recalculated.",
    apps: ["Microsoft", "Oracle"],
    status: "Found"
  },
  {
    title: "Margin watch",
    copy: "Power BI variance flagged. Pricing error caught before quote confirmation.",
    apps: ["Power BI"],
    status: "Analyse"
  },
  {
    title: "PO → ERP → Accounting",
    copy: "PDF PO parsed, mapped to SKUs, pushed to ERP, accounting check drafted.",
    apps: ["Zoho", "Accounting"],
    status: "Ready"
  }
];

export const sourceSystems = [
  { label: "CRM", logo: "salesforce", meta: "Salesforce", logoPath: undefined },
  { label: "ERP", logo: "microsoft", meta: "Dynamics", logoPath: undefined },
  { label: "Programs", logo: "fallback", meta: "Oracle", logoPath: "/integrations/oracle.svg" },
  { label: "Logistics", logo: "fallback", meta: "Maersk", logoPath: "/integrations/MAERSK-B.CO.svg" },
  { label: "Follow-ups", logo: "gmail", meta: "Gmail", logoPath: undefined },
  { label: "Trade docs", logo: "pdf", meta: "PDFs", logoPath: undefined },
  { label: "BI", logo: "microsoft", meta: "Power BI", logoPath: "/integrations/power-bi.svg" },
  { label: "Conversations", logo: "fallback", meta: "WhatsApp", logoPath: "/integrations/Print_Glyph_Green_CMYK_2026.svg" }
] as const;

export const operatorSignals = [
  { label: "Signal", value: "Buyer asks if partial shipment can move." },
  { label: "Context", value: "Inventory, margin, and account state matched." },
  { label: "Priority", value: "Above the finance limit. ubik flags it to a person." }
];

export const reviewedOutputs = [
  { label: "Buyer reply", value: "Confirm partial move." },
  { label: "Partial shipment", value: "Finance sets the limit." },
  { label: "ERP handoff", value: "Order packet written." }
];

export const bottomCallouts = [
  {
    title: "Agentify backend operations"
  },
  {
    title: "Local-first data privacy approach"
  },
  {
    title: "People set the limits, ubik acts and logs it"
  }
];

export const howWorkflows = [
  {
    title: "Operator home",
    eyebrow: "Workspace",
    outcome: "See margin, decisions, and tasks in one operating queue.",
    media: {
      type: "video",
      src: "/prototypes/home-task-nav.mp4",
      poster: "/prototypes/posters/home-task-nav.jpg",
      alt: "ubik home workspace showing operating metrics and execution queue"
    },
    steps: ["Read the morning brief", "Prioritize urgent tasks", "Open the work artifact"]
  },
  {
    title: "Inbox to reviewed action",
    eyebrow: "Buyer desk",
    outcome: "Turn a blocked thread into a reply, task, or decision.",
    media: {
      type: "video",
      src: "/prototypes/inbox-navigation.mp4",
      poster: "/prototypes/posters/inbox-navigation.jpg",
      alt: "ubik inbox review surface showing a rate confirmation needing a decision"
    },
    steps: ["Read the thread", "Surface what changed", "Send the reply"]
  },
  {
    title: "Meeting memory",
    eyebrow: "Operator calls",
    outcome: "Keep supplier and logistics calls searchable after the meeting ends.",
    media: {
      type: "video",
      src: "/prototypes/meeting-nav.mp4",
      poster: "/prototypes/posters/meeting-nav.jpg",
      alt: "ubik meetings view with supplier review and logistics sync calls"
    },
    steps: ["Capture the call", "Attach account context", "Recover the decision trail"]
  },
  {
    title: "Know Anything",
    eyebrow: "Trade memory",
    outcome: "Ask across projects, meetings, chats, and linked work.",
    media: {
      type: "video",
      src: "/prototypes/know-anything-navigation.mp4",
      poster: "/prototypes/posters/know-anything-navigation.jpg",
      alt: "ubik Know Anything search across meetings, chats, and project context"
    },
    steps: ["Search linked work", "Pull source context", "Return the action thread"]
  },
  {
    title: "VMI exception",
    eyebrow: "Customer inventory",
    outcome: "Spot ETA shifts, inventory risk, and replenishment moves before the customer asks.",
    media: {
      type: "image",
      src: "/prototypes/screenshots/vmi-dashboard-wide.png",
      alt: "ubik VMI dashboard showing container ETA auto-adjustment and inventory risk"
    },
    secondaryMedia: [
      {
        src: "/prototypes/screenshots/vmi-container-pipeline.png",
        alt: "Container pipeline view across PO confirmed, production, inspection, on water, at port, and warehouse"
      },
      {
        src: "/prototypes/screenshots/vmi-customer-email.png",
        alt: "Customer email draft generated from inventory position"
      }
    ],
    steps: ["Detect ETA movement", "Recalculate promise dates", "Draft customer update"]
  }
];

export const processSteps = [
  {
    title: "Capture",
    copy: "Read work signals across your stack."
  },
  {
    title: "Context",
    copy: "Match the thread to source-system state."
  },
  {
    title: "Act",
    copy: "ubik acts within your limits. Your team can step in."
  }
];

export const securityCards = [
  {
    icon: ShieldCheckIcon,
    title: "Security review built in",
    copy: "Access, deployment, retention, and residency requirements are scoped before a workflow goes live."
  },
  {
    icon: LockKeyIcon,
    title: "Bounded model access",
    copy: "ubik limits the context sent to external models and keeps sensitive context in its own context layer."
  },
  {
    icon: FingerprintIcon,
    title: "Limits for sensitive actions",
    copy: "Your team sets the limits, can inspect the evidence behind any action, and keeps a trace of what ubik did."
  }
];

export const homepageFaqs: Faq[] = [
  {
    question: "What is ubik?",
    answer:
      "ubik is an agentic operating system for perishable trade. It gives specialist agents shared trade memory, model orchestration, and access to approved browser, computer, email, ERP, CRM, document, and market-intelligence tools."
  },
  {
    question: "Who is ubik for?",
    answer:
      "ubik is built for importers, exporters, processors, and distributors whose commercial and operations teams manage perishable trade across inboxes, messaging, spreadsheets, ERP, and CRM systems."
  },
  {
    question: "How is ubik different from ChatGPT, Claude, Gemini, or Perplexity?",
    answer:
      "General AI tools produce standalone answers. ubik keeps the source evidence, prepares the operational artifact, acts within the limits your team sets, and writes the result back to the system where work continues.",
    seeMore: { label: "See the full comparison", href: "https://docs.theubik.com/getting-started/vs-other-llms" }
  },
  {
    question: "Does ubik replace my ERP or CRM?",
    answer:
      "No. Your ERP and CRM remain systems of record. ubik works across them and the unstructured channels around them, then acts within the limits your team sets and writes updates back."
  },
  {
    question: "What workflows can ubik run?",
    answer:
      "ubik can support RFQ-to-quote, PO ingestion, transit exceptions, VMI, margin review, lot traceability, follow-ups, and other workflows that combine scattered context with limits your team sets."
  },
  {
    question: "Which systems can ubik connect to?",
    answer:
      "ubik connects to common email, messaging, CRM, ERP, accounting, BI, logistics, and document systems. The exact connection plan is scoped around the APIs, permissions, and structured exports available in your stack."
  },
  {
    question: "How quickly can a team start?",
    answer:
      "ubik starts with one operating decision. The team maps its sources, guardrails, reviewer, and destination, then targets a reviewable pilot within four weeks before expanding to more workflows."
  },
  {
    question: "What data is shared with AI models?",
    answer:
      "ubik minimizes the context sent to external models and uses them for bounded reasoning and drafting steps. Data handling, model access, and residency requirements are agreed for each customer setup."
  },
  {
    question: "How does ubik govern autonomous agent actions?",
    answer:
      "Teams define each agent's tools, decision boundaries, escalation rules, and audit requirements. Routine bounded work can move autonomously while higher-risk commercial, financial, and compliance decisions follow the controls chosen by the operator."
  }
];

export const tryTiers = [
  {
    value: "free",
    name: "Workflow scan",
    title: "Find the first pilot",
    copy: "Map one messy workflow."
  },
  {
    value: "plus",
    name: "Operator pilot",
    title: "Run one loop",
    copy: "Connect sources and review outputs."
  },
  {
    value: "enterprise",
    name: "Enterprise rollout",
    title: "Scale with trust",
    copy: "Founder-led onboarding for security and ERP handoff."
  }
] as const;
