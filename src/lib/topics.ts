export const TOPICS = [
  "deliverable",
  "pages_scope",
  "features",
  "style_design",
  "content",
  "timeline",
  "budget",
  "acceptance",
  "audience",
  "tech_platform",
  "hosting_domain",
  "maintenance",
] as const;

export type Topic = (typeof TOPICS)[number];

export const STATUSES = ["confirmed", "unclear", "missing"] as const;
export type Status = (typeof STATUSES)[number];

export interface TopicMeta {
  label: string;
  describes: string;
  core: boolean;
  weight: number;
  question: string;
  clarify: (term?: string) => string;
}

export const TOPIC_META: Record<Topic, TopicMeta> = {
  deliverable: {
    label: "Deliverable",
    describes: "What is being built (website, web app, mobile app, store, logo…).",
    core: false,
    weight: 90,
    question: "What exactly should be delivered: a website, a web app, a mobile app, or something else?",
    clarify: (t) => `You mentioned “${t ?? "it"}”. Is that a website, a web app or a mobile app?`,
  },
  pages_scope: {
    label: "Pages & scope size",
    describes: "How many pages, screens, products or sections; how big the job is.",
    core: true,
    weight: 80,
    question: "How many pages or screens do you expect, and what should each contain?",
    clarify: (t) => `You said “${t ?? "a few"}”. Can you give an exact number of pages or screens?`,
  },
  features: {
    label: "Features",
    describes: "Specific functionality: login, payments, booking, forms, admin…",
    core: false,
    weight: 70,
    question:
      "Which features must it have at launch (for example login, payments, booking, contact form, admin panel)?",
    clarify: (t) => `What exactly do you mean by “${t ?? "features"}”? Please list the must-haves.`,
  },
  style_design: {
    label: "Style & design",
    describes: "Look and feel, brand colours, reference sites, design files.",
    core: false,
    weight: 55,
    question: "Can you share two or three websites you like, or your brand colours and fonts?",
    clarify: (t) =>
      `What does “${t ?? "that style"}” look like to you? Please share an example site or screenshot.`,
  },
  content: {
    label: "Content owner",
    describes: "Who supplies text, images, logo and product data, and by when.",
    core: true,
    weight: 85,
    question: "Who will supply the text, images and logo, and by what date?",
    clarify: (t) => `You mentioned “${t ?? "content"}”. Who provides it, and when?`,
  },
  timeline: {
    label: "Timeline",
    describes: "A concrete deadline or delivery date.",
    core: true,
    weight: 100,
    question: "What date must it go live?",
    clarify: (t) => `You said “${t ?? "soon"}”. What is the exact date it must be ready?`,
  },
  budget: {
    label: "Budget",
    describes: "The money available, as a figure or a range.",
    core: false,
    weight: 75,
    question: "What is your budget, as a number or a range?",
    clarify: (t) => `You said “${t ?? "affordable"}”. What budget figure or range do you have in mind?`,
  },
  acceptance: {
    label: "Acceptance criteria",
    describes: "How we will know it is done and good enough.",
    core: true,
    weight: 95,
    question: "How will we decide the work is finished? What must be true for you to approve it?",
    clarify: (t) =>
      `You said “${t ?? "it should work well"}”. How would we measure that (speed, devices, checks)?`,
  },
  audience: {
    label: "Audience",
    describes: "Who will use it.",
    core: false,
    weight: 40,
    question: "Who are the main users, and what should they be able to do?",
    clarify: (t) => `Who exactly is “${t ?? "everyone"}”? Please describe your main users.`,
  },
  tech_platform: {
    label: "Tech & platform",
    describes: "Required or preferred technology, CMS, frameworks, devices.",
    core: false,
    weight: 45,
    question: "Do you require or prefer any technology or platform (WordPress, Shopify, React, mobile, …)?",
    clarify: (t) =>
      `You mentioned “${t ?? "latest technology"}”. Is there a specific platform or stack you require?`,
  },
  hosting_domain: {
    label: "Hosting & domain",
    describes: "Where it runs, who owns the domain and hosting.",
    core: false,
    weight: 35,
    question: "Do you already have a domain and hosting, or should these be arranged?",
    clarify: (t) => `You mentioned “${t ?? "hosting"}”. Who owns it and which provider is used?`,
  },
  maintenance: {
    label: "Maintenance & support",
    describes: "Support, updates and handover after launch.",
    core: false,
    weight: 30,
    question: "What support do you expect after launch (bug fixes, updates, training, handover)?",
    clarify: (t) => `You mentioned “${t ?? "support"}”. For how long and what is included?`,
  },
};

export const CORE_TOPICS: Topic[] = TOPICS.filter((t) => TOPIC_META[t].core);

export const STATUS_META: Record<Status, { label: string; icon: string }> = {
  confirmed: { label: "Confirmed", icon: "✓" },
  unclear: { label: "Unclear", icon: "?" },
  missing: { label: "Missing", icon: "—" },
};
