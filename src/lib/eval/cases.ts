import { TOPICS, type Status, type Topic } from "@/lib/topics";

// key: C = confirmed, U = unclear, M = missing, in TOPICS order

export interface EvalCase {
  id: string;
  split: "dev" | "heldout";
  title: string;
  text: string;
  key: string;
  stress: string;
}

const DEV: Omit<EvalCase, "split">[] = [
  {
    id: "c01",
    title: "The slide-2 example",
    text: "Build a modern website quickly.",
    key: "CMMUMUMMMMMM",
    stress: "Round 1 sample request: vague style and timeline.",
  },
  {
    id: "c02",
    title: "Bakery in Pune",
    text: "Hi, I run a bakery in Pune. I need a website with online ordering, around 5 pages (home, menu, about, gallery, contact). I'll send the photos and menu text. Please have it live before 15 November. Budget is ₹40,000.",
    key: "CCCMCCCMMMMM",
    stress: "Many confirmed facts; check nothing is over-reported as missing.",
  },
  {
    id: "c03",
    title: "Delivery app, three vague words",
    text: "We need an app for our delivery business. Should be user friendly and cheap. ASAP please.",
    key: "UMMMMUUMMMMM",
    stress: "Ambiguous 'app'; vague style, budget and timeline.",
  },
  {
    id: "c04",
    title: "Technical dashboard brief",
    text: "Looking for a React + Node.js developer to build a dashboard for tracking inventory. Must support 500 concurrent users and load under 2 seconds. Deploy on AWS. Deadline: 30 March 2027. Budget $3000.",
    key: "CMCMMCCCMCCM",
    stress: "Measurable acceptance criteria; tech and hosting named.",
  },
  {
    id: "c05",
    title: "Yoga studio with a reference site",
    text: "Can you make a website for my yoga studio? The style should follow https://example-yoga.com. I will supply all the content, logo and photos.",
    key: "CMMCCMMMMMMM",
    stress: "Concrete style reference; content owner explicit.",
  },
  {
    id: "c06",
    title: "Handmade candles store",
    text: "Need an online store to sell handmade candles. Shopify preferred. About 20 products at launch. Customers are mostly women 25-40 in India. Not in a rush.",
    key: "CCMMMUMMCCMM",
    stress: "Scope as a product count; audience named; hedged timeline.",
  },
  {
    id: "c07",
    title: "Uber for dog walking",
    text: "I want something like Uber but for dog walking.",
    key: "UMUMMMMMMMMM",
    stress: "Reference to an existing product instead of a spec.",
  },
  {
    id: "c08",
    title: "Redesign on WordPress",
    text: "Please redesign our company website. The current site is on WordPress and we want to stay on WordPress. We have about 12 pages. Need it done within 3 weeks. The new design should be professional and trustworthy. Our content stays the same, copied from the old site.",
    key: "CCMUCCMMMCMM",
    stress: "Existing-site context; vague style next to firm timeline.",
  },
  {
    id: "c09",
    title: "Informal chat-style message",
    text: "yo need a ecommerce site 4 my clothing brand. payments via razorpay. also admin panel 2 manage orders. launch b4 feb 10. budget around 1.5 lakh",
    key: "CMCMMCCMMCMM",
    stress: "Slang, abbreviations, lowercase, Indian currency units.",
  },
  {
    id: "c10",
    title: "Four-word request",
    text: "Make a chatbot.",
    key: "CMMMMMMMMMMM",
    stress: "Almost nothing stated: 11 of 12 decisions are missing.",
  },
  {
    id: "c11",
    title: "Law firm website",
    text: "We are a law firm of 8 lawyers. We need a simple, clean website that shows our practice areas, attorney profiles and a contact form. Maybe a blog later. Our nephew will write the content. Launch should be by the end of March.",
    key: "CCCUCCMMMMMM",
    stress: "Content owner stated indirectly; vague 'simple, clean'.",
  },
  {
    id: "c12",
    title: "Fully specified gym app",
    text: "Project: Mobile app (Android and iOS) for a gym chain with 3 locations. Features: class booking, membership payments via Stripe, push notifications, trainer profiles. Tech: Flutter + Firebase. Content (images, class descriptions) supplied by gym marketing team. Timeline: MVP in 10 weeks, starting 4 Jan. Budget: $18,000 fixed. Acceptance: app passes Apple/Google review; booking flow completes in under 4 taps; crash-free rate above 99%. Audience: members aged 18-55. Maintenance: 3 months free bug fixing after launch. Hosting: Firebase.",
    key: "CMCMCCCCCCCC",
    stress: "Best case: a complete brief. Tests over-flagging.",
  },
  {
    id: "c13",
    title: "SaaS landing page",
    text: "Need a landing page for my SaaS product launch next week. It must convert well and look premium.",
    key: "CCMUMUMUMMMM",
    stress: "Landing page ≠ stated page count; vague acceptance.",
  },
  {
    id: "c14",
    title: "Photographer portfolio",
    text: "Build a portfolio website for me, a photographer. 5 pages max: home, portfolio, about, pricing, contact. Dark theme with large images. I'll write my own bio and send photos. No rush, maybe 1 month. Budget flexible.",
    key: "CCMCCUUMMMMM",
    stress: "Hedged timeline ('maybe 1 month') and budget ('flexible').",
  },
  {
    id: "c15",
    title: "Startup MVP",
    text: "Our startup needs an MVP. It should be scalable and secure and use the latest technologies. The investor meeting is in 6 weeks so we need a demo by then.",
    key: "UMMMMCMUMUMM",
    stress: "Buzzwords instead of requirements; one firm deadline.",
  },
  {
    id: "c16",
    title: "Unsure client on Wix",
    text: "Hello, I would like a website. My friend said it should be on Wix because it is cheap. Not sure about pages, maybe 3 or 4? Need a contact form and WhatsApp button. Please advise on style.",
    key: "CUCMMMUMMUMM",
    stress: "Hedged page count; platform stated; style delegated to developer.",
  },
  {
    id: "c17",
    title: "Crashing app, angry client",
    text: "Our React Native app crashes sometimes. Please fix it ASAP, the client is angry.",
    key: "CMMMMUMMMCMM",
    stress: "Bug-fix request, not a build; stack stated.",
  },
  {
    id: "c18",
    title: "Salon booking site",
    text: "I need a booking website for my salon with online payments. Pages: home, services, book now, contact. The design: pink and gold colours, rounded fonts. I will provide the content by 5 January. The website must be live by 20 January. I already have a GoDaddy domain. Budget 25k INR.",
    key: "CCCCCCCMMMCM",
    stress: "Dense with confirmed facts in many forms.",
  },
  {
    id: "c19",
    title: "Not a request at all",
    text: "Asdf test please ignore 12345",
    key: "MMMMMMMMMMMM",
    stress: "Nonsense input: must not hallucinate requirements.",
  },
  {
    id: "c20",
    title: "Rambling cousin's travel agency",
    text: "So basically my cousin runs a travel agency and they have been using Excel and WhatsApp for everything and it's a mess. They want some kind of system where customers can see packages and also the staff can manage bookings. Maybe also invoices. I think it should work on phones also. It needs to look good and be easy to use. They want to start using it by summer if possible. I don't know how much it costs, can you tell me?",
    key: "UMCUMUMMCUMM",
    stress: "Long, conversational, second-hand; hedges everywhere.",
  },
];

// held-out, don't tune the rules on these
const HELDOUT: Omit<EvalCase, "split">[] = [
  {
    id: "h21",
    title: "NGO donation site",
    text: "Hi! We're a small NGO and want a donation website. People should be able to donate via UPI and card. We need it in time for Giving Tuesday on 2 December. Keep it warm and friendly. We have a WordPress site already but it's slow.",
    key: "CMCUMCMMMUMM",
    stress: "Platform mentioned but no decision to use it.",
  },
  {
    id: "h22",
    title: "Space-themed mobile game",
    text: "Need a mobile game like Flappy Bird but with space theme. Unity. Budget 2000 USD, 4 weeks.",
    key: "CMUCMCCMMCMM",
    stress: "Reference product; terse; duration without a preposition.",
  },
  {
    id: "h23",
    title: "School parent portal",
    text: "Our school needs a portal for parents to see their kids' grades and attendance and pay fees. About 600 students. Should be secure obviously. Want to launch at the start of the new academic year.",
    key: "CMCMMUMUCMMM",
    stress: "Relative, undated deadline; vague 'secure'.",
  },
  {
    id: "h24",
    title: "Three ad landing pages",
    text: "I need 3 landing pages for different ad campaigns, each with a lead form that sends to HubSpot. Copy and designs will come from our marketing agency in Figma. Go live 14 Feb.",
    key: "CCCCCCMMMCMM",
    stress: "Integration named; content owner is a third party.",
  },
  {
    id: "h25",
    title: "Airbnb clone, lowercase",
    text: "can u build me a website like airbnb",
    key: "CMUMMMMMMMMM",
    stress: "One line, no punctuation, reference product.",
  },
  {
    id: "h26",
    title: "All vague, e-commerce",
    text: "We want a full e-commerce platform with all the usual features, nothing fancy, nice design, delivered in a reasonable time and for a fair price.",
    key: "CMUUMUUMMMMM",
    stress: "Six vague phrases in one sentence.",
  },
  {
    id: "h27",
    title: "REST API spec",
    text: "Please build a REST API in Python (FastAPI) for our inventory system. Endpoints: products, orders, suppliers. Needs JWT auth, 99.9% uptime, deployed on our Azure subscription, with docs. We'll need it by Q2.",
    key: "CCCMMUMCMCCM",
    stress: "Technical, non-website deliverable; quarter-level deadline.",
  },
  {
    id: "h28",
    title: "Restaurant revamp",
    text: "Looking to revamp our restaurant's site before the festive season. Mobile friendly, with online table booking and an updated menu. Not sure how many pages. Open to suggestions on tech.",
    key: "CUCMMUMMMMMM",
    stress: "Delegated decisions ('open to suggestions').",
  },
  {
    id: "h29",
    title: "CRM with Gmail",
    text: "Budget is 5 lakhs. Need a CRM for our sales team of 15 to track leads and send follow-up emails. Integrates with Gmail. Must be live by 1 April. Hosted on our own servers. Two months of support after launch.",
    key: "CMCMMCCMCCCC",
    stress: "Budget first; number words; many confirmed.",
  },
  {
    id: "h30",
    title: "Dentist, hedged page count",
    text: "Hey, quick one: can you do a small website for my dentist clinic? Something trustworthy-looking. Maybe 4-5 pages. I'll get back to you on the rest.",
    key: "CUMUMMMMMMMM",
    stress: "'Maybe 4-5 pages' is a hedged range; 'quick' is not a deadline.",
  },
];

export const CASES: EvalCase[] = [
  ...DEV.map((c) => ({ ...c, split: "dev" as const })),
  ...HELDOUT.map((c) => ({ ...c, split: "heldout" as const })),
];

const LETTERS: Record<string, Status> = { C: "confirmed", U: "unclear", M: "missing" };

export function parseKey(key: string): Record<Topic, Status> {
  if (key.length !== TOPICS.length)
    throw new Error(`Answer key must have ${TOPICS.length} characters, got ${key.length}`);
  const out = {} as Record<Topic, Status>;
  TOPICS.forEach((topic, i) => {
    const status = LETTERS[key[i]];
    if (!status) throw new Error(`Bad key character "${key[i]}"`);
    out[topic] = status;
  });
  return out;
}
