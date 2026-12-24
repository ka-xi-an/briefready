import type { RawAnalysis, RawItem } from "@/lib/schema";
import { TOPIC_META, type Topic } from "@/lib/topics";
import { findVagueTerms } from "@/lib/engines/lexicon";

type Hit = { quote: string; index: number };

function first(text: string, re: RegExp): Hit | null {
  const m = re.exec(text);
  return m && { quote: m[0], index: m.index };
}

function all(text: string, re: RegExp): Hit[] {
  return Array.from(text.matchAll(re), (m) => ({ quote: m[0], index: m.index }));
}

const item = (
  topic: Topic,
  status: RawItem["status"],
  value: string,
  quote: string | null,
  reason: string,
  label = TOPIC_META[topic].label,
): RawItem => ({ topic, label, value, status, quote: status === "missing" ? null : quote, reason });

const missing = (topic: Topic, reason = "The request does not mention this."): RawItem =>
  item(topic, "missing", "", null, reason);

const NUM_WORDS = "one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty";

const DELIVERABLE_SPECIFIC: [RegExp, string][] = [
  [/\b(?:e-?commerce (?:web)?site|online (?:store|shop)|web ?shop)\b/i, "Online store"],
  [/\b(?:mobile app|android app|ios app|iphone app|flutter app|react native app)\b/i, "Mobile app"],
  [/\bweb app(?:lication)?\b/i, "Web app"],
  [/\blanding page\b/i, "Landing page"],
  [/\bportfolio (?:web)?site\b/i, "Portfolio website"],
  [/\b(?:web ?site|web ?page|website)\b/i, "Website"],
  [/\bdashboard\b/i, "Dashboard"],
  [/\bchat ?bot\b/i, "Chatbot"],
  [/\blogo\b/i, "Logo"],
  [/\bplugin\b/i, "Plugin"],
  [/\bapi\b/i, "API"],
  [/\be-?commerce (?:site|store)\b/i, "Online store"],
  [/\b(?:fix|bug ?fix(?:es)?)\b[^.]{0,40}\bapp\b/i, "Fixes to an existing app"],
];
const DELIVERABLE_GENERIC =
  /\b(?:an? app|the app|app|something like [A-Z]\w+|some kind of (?:system|platform|tool)|a (?:system|platform|tool|software|solution)|an? mvp|mvp|a product)\b/i;

function deliverable(text: string): RawItem {
  for (const [re, label] of DELIVERABLE_SPECIFIC) {
    const h = first(text, re);
    if (h) return item("deliverable", "confirmed", label, h.quote, "Named explicitly in the request.");
  }
  const g = first(text, DELIVERABLE_GENERIC);
  if (g)
    return item(
      "deliverable",
      "unclear",
      `“${g.quote}”: type not specified`,
      g.quote,
      "Mentioned, but it is not clear whether this is a website, web app or mobile app.",
    );
  return missing("deliverable");
}

function pagesScope(text: string): RawItem {
  const n = first(
    text,
    new RegExp(
      `\\b(?:about |around |max |up to |roughly )?(?:\\d+|${NUM_WORDS})\\s*(?:\\+\\s*)?(?:pages?|screens?|products?|items|listings|categories|sections|views)(?: max| maximum)?\\b`,
      "i",
    ),
  );
  if (n)
    return item("pages_scope", "confirmed", n.quote.trim(), n.quote, "A number of pages or items is given.");
  const single = first(text, /\b(?:single[- ]page|one[- ]page(?:er)?|one pager|1[- ]page)\b/i);
  if (single)
    return item("pages_scope", "confirmed", "Single page", single.quote, "Stated as a single page.");
  const named = all(
    text,
    /\b(?:home(?:page)?|about(?: us)?|contact(?: us)?|services?|pricing|portfolio|gallery|menu|blog|faq|testimonials|team|book(?: now)?|shop|practice areas|attorney profiles|products?)\b/gi,
  );
  if (named.length >= 3) {
    return item(
      "pages_scope",
      "confirmed",
      `Pages named: ${named
        .map((h) => h.quote.toLowerCase())
        .slice(0, 6)
        .join(", ")}`,
      text.slice(named[0].index, named[named.length - 1].index + named[named.length - 1].quote.length),
      "Several pages or sections are listed by name.",
    );
  }
  const vague = first(
    text,
    /\b(?:a few|some|several|multiple|many|couple of)\s+pages\b|\b(?:\d+|\w+) or (?:\d+|\w+)\b(?=[^.]{0,30}pages)/i,
  );
  if (vague)
    return item(
      "pages_scope",
      "unclear",
      `“${vague.quote}”: no exact number`,
      vague.quote,
      "Size is mentioned but not pinned down.",
    );
  const lp = first(text, /\blanding page\b/i);
  if (lp)
    return item(
      "pages_scope",
      "unclear",
      "Likely one page: not stated",
      lp.quote,
      "A landing page is usually one page, but the request does not say so.",
    );
  return missing("pages_scope");
}

const FEATURE_PATTERNS: [RegExp, string][] = [
  [/\b(?:log ?in|sign ?up|sign ?in|user accounts?|authentication|registration)\b/i, "User accounts"],
  [/\b(?:payments?|checkout|razorpay|stripe|paypal|payment gateway|online payments?)\b/i, "Payments"],
  [/\b(?:booking|appointments?|reservations?|class booking)\b/i, "Booking"],
  [/\b(?:contact form|enquiry form|inquiry form|lead form)\b/i, "Contact form"],
  [
    /\b(?:admin panel|admin dashboard|admin area|cms|manage orders|staff can manage)\b/i,
    "Admin / management area",
  ],
  [/\b(?:push notifications?|notifications?|email alerts?)\b/i, "Notifications"],
  [/\b(?:whatsapp (?:button|chat|integration))\b/i, "WhatsApp button"],
  [/\b(?:search|filters?)\b(?= (?:function|feature|bar|option))/i, "Search"],
  [/\b(?:blog|newsletter)\b/i, "Blog / newsletter"],
  [/\b(?:inventory tracking|tracking inventory|track(?:ing)? (?:inventory|orders|stock))\b/i, "Tracking"],
  [/\b(?:invoices?|invoicing)\b/i, "Invoices"],
  [/\b(?:multi-?language|multilingual|translation)\b/i, "Multi-language"],
  [/\b(?:trainer profiles|attorney profiles|profiles)\b/i, "Profiles"],
  [/\b(?:see packages|view packages|product catalog(?:ue)?|catalog(?:ue)?)\b/i, "Catalogue"],
];

function features(text: string): RawItem[] {
  const named = FEATURE_PATTERNS.flatMap(([re, label]) => {
    const h = first(text, re);
    return h
      ? [item("features", "confirmed", label, h.quote, "A specific feature is named.", `Feature: ${label}`)]
      : [];
  });
  if (named.length) return named;
  const vague = first(
    text,
    /\b(?:all (?:the )?(?:usual )?features|standard features|usual features|basic features|some features|full[- ]featured)\b/i,
  );
  if (vague)
    return [
      item(
        "features",
        "unclear",
        `“${vague.quote}”: not listed`,
        vague.quote,
        "Features are mentioned but not listed.",
      ),
    ];
  return [missing("features", "No specific functionality is named.")];
}

function styleDesign(text: string): RawItem {
  const concrete = first(
    text,
    /\b(?:similar to|like|inspired by|style of|follow(?:s)?|based on)\s+(?:https?:\/\/\S+|www\.\S+|\w+\.(?:com|in|io|co|net|org)\S*)|#[0-9a-f]{6}\b|\bfigma\b|\bbrand (?:guide(?:lines)?|book)\b|\bstyle guide\b|\b(?:pink|gold|black|white|blue|green|red|orange|yellow|purple|beige|navy|grey|gray) (?:and|&) (?:pink|gold|black|white|blue|green|red|orange|yellow|purple|beige|navy|grey|gray)\b|\bdark (?:theme|mode)\b|\blight (?:theme|mode)\b/i,
  );
  if (concrete)
    return item(
      "style_design",
      "confirmed",
      concrete.quote,
      concrete.quote,
      "A concrete design reference is given.",
    );
  const bare = first(text, /\bhttps?:\/\/\S+|\bwww\.\S+/i);
  const v = findVagueTerms(text).find((h) => h.topic === "style_design");
  if (bare && !v)
    return item("style_design", "confirmed", `Reference: ${bare.quote}`, bare.quote, "A link is given.");
  if (v)
    return item(
      "style_design",
      "unclear",
      `“${v.term}”: look and feel undefined`,
      text.slice(v.start, v.end),
      v.undefinedWhat,
    );
  return missing("style_design");
}

function content(text: string): RawItem {
  const owner = first(
    text,
    /\b(?:i(?:'| wi)?ll (?:send|provide|supply|write|share|give)|i will (?:send|provide|supply|write|share|give)|we(?:'| wi)?ll (?:send|provide|supply|write|share|give)|we will (?:send|provide|supply|write|share|give)|will be (?:supplied|provided|written|sent) by|(?:i|we) (?:have|already have)(?: my own| our own| all)?(?: the)? (?:content|copy|logo|photos|images|text)|(?:content|copy|text) (?:is|stays|will stay) (?:ready|the same|provided)|(?:our|my)? ?\w+ will write the content|(?:you|u) (?:write|create|provide) the (?:content|copy|text))\b[^.!?\n]{0,60}/i,
  );
  const alt = first(
    text,
    /\b(?:my own|our own) (?:logo|photos|content|images|bio)\b[^.!?\n]{0,40}|\bcontent (?:from|copied from) (?:the )?old site\b|[^.!?\n]*\bwill write (?:the |all )?(?:content|copy|text)\b[^.!?\n]{0,20}|[^.!?\n]*\bcontent[^.!?\n]{0,20}supplied by[^.!?\n]*/i,
  );
  const pick = owner ?? alt;
  if (pick)
    return item(
      "content",
      "confirmed",
      pick.quote.trim(),
      pick.quote.trim(),
      "The request says who provides the content.",
    );
  const mention = first(
    text,
    /\b(?:content|copy ?writing|copy|photos|images|logo|text|product data|product images)\b/i,
  );
  if (mention)
    return item(
      "content",
      "unclear",
      `“${mention.quote}” mentioned: owner not stated`,
      mention.quote,
      "Content is mentioned, but not who supplies it.",
    );
  return missing("content");
}

const MONTHS =
  "jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?";
const WEEKDAYS = "monday|tuesday|wednesday|thursday|friday|saturday|sunday";
const COUNT = `(?:\\d+|${NUM_WORDS})`;
const DAY_FIRST = `\\d{1,2}(?:st|nd|rd|th)?\\s+(?:of\\s+)?(?:${MONTHS})`;
const MONTH_FIRST = `(?:${MONTHS})\\s+\\d{1,2}`;

const FIRM_DATE = new RegExp(
  [
    // "in 3 weeks"
    `\\b(?:within|in|under|over|after)\\s+(?:about |around |roughly )?${COUNT}\\s*(?:\\+\\s*)?(?:days?|weeks?|months?|hours?)\\b`,
    // "by 12 March 2027", "b4 oct 5"
    `\\b(?:by|before|until|on|from|starting|start(?:ing)?|deadline:?|b4)\\s+(?:the\\s+)?(?:${DAY_FIRST}|${MONTH_FIRST}(?:st|nd|rd|th)?)(?:\\s*,?\\s*\\d{4})?`,
    `\\b(?:by|before|until)\\s+(?:the )?end of (?:the )?(?:month|week|year|${MONTHS})`,
    `\\bdeadline:?\\s*[^.\\n]{3,25}`,
    `\\b(?:next|this) (?:week|month|${WEEKDAYS})\\b`,
    `\\b(?:by|before)\\s+(?:${WEEKDAYS}|tomorrow)\\b`,
    // "launch the MVP in 6 weeks"
    `\\b(?:launch|live|demo|mvp)\\b[^.\\n]{0,25}\\b(?:in|within)\\s+${COUNT}\\s*(?:days?|weeks?|months?)\\b`,
    `\\b(?:launch|live|ready|done)[^.\\n]{0,20}\\b(?:\\d{1,2}(?:st|nd|rd|th)?\\s+(?:${MONTHS})|${MONTH_FIRST})\\b`,
  ].join("|"),
  "i",
);
const TENTATIVE_DURATION = new RegExp(
  `\\b(?:maybe|around|about|roughly|approx(?:imately)?)\\s+${COUNT}\\s*(?:days?|weeks?|months?)\\b`,
  "i",
);

function timeline(text: string): RawItem {
  const concrete = first(text, FIRM_DATE);
  const maybe = first(text, TENTATIVE_DURATION);
  const vagueHit = findVagueTerms(text).find((h) => h.topic === "timeline");
  if (concrete) {
    const hedged = /\b(?:no rush|not in a rush|whenever|if possible|maybe)\b/i.test(text);
    if (vagueHit && hedged)
      return item(
        "timeline",
        "unclear",
        `“${text.slice(vagueHit.start, vagueHit.end)}”: hedged, not firm`,
        text.slice(vagueHit.start, vagueHit.end),
        "The timing is hedged, so there is no firm date.",
      );
    return item(
      "timeline",
      "confirmed",
      concrete.quote.trim(),
      concrete.quote.trim(),
      "A concrete date or duration is given.",
    );
  }
  if (vagueHit)
    return item(
      "timeline",
      "unclear",
      `“${text.slice(vagueHit.start, vagueHit.end)}”: no date`,
      text.slice(vagueHit.start, vagueHit.end),
      vagueHit.undefinedWhat,
    );
  if (maybe)
    return item(
      "timeline",
      "unclear",
      `“${maybe.quote}”: tentative`,
      maybe.quote,
      "A duration is hinted but hedged.",
    );
  return missing("timeline");
}

function budget(text: string): RawItem {
  const money = first(
    text,
    /(?:₹|rs\.?|inr|\$|usd|€|eur|£|gbp)\s?\d[\d,]*(?:\.\d+)?\s?(?:k|l|lakh|lakhs|lac|cr|crore|m)?\b|\b\d[\d,]*(?:\.\d+)?\s?(?:k|lakh|lakhs|lac|usd|inr|dollars|rupees|bucks|rs)\b(?:\s+(?:inr|usd|fixed))?/i,
  );
  if (money)
    return item("budget", "confirmed", money.quote.trim(), money.quote.trim(), "A budget figure is given.");
  const v = findVagueTerms(text).find((h) => h.topic === "budget");
  if (v)
    return item(
      "budget",
      "unclear",
      `“${text.slice(v.start, v.end)}”: no amount`,
      text.slice(v.start, v.end),
      v.undefinedWhat,
    );
  const asksPrice = /\b(?:how much|cost|price|quote)\b[^.?!]{0,30}\?/i.test(text);
  if (asksPrice) return missing("budget", "The client asks about cost but states no budget.");
  return missing("budget");
}

function acceptance(text: string): RawItem {
  const concrete = first(
    text,
    /\b(?:acceptance criteria|definition of done|sign[- ]?off|success (?:metric|criteria))\b[^.\n]{0,60}|\b(?:must|should|needs? to) (?:support|handle|load|pass|complete|achieve|reach)\b[^.\n]{0,70}\b\d[^.\n]{0,40}|\bunder \d+(?:\.\d+)? ?(?:s|sec|seconds|ms|taps|clicks)\b|\b\d+\+? concurrent users\b|\bcrash-free[^.\n]{0,30}\d+%?|\b(?:lighthouse|wcag|kpi)\b[^.\n]{0,40}|\bpasses? (?:apple|google|app store|play store)[^.\n]{0,30}/i,
  );
  if (concrete)
    return item(
      "acceptance",
      "confirmed",
      concrete.quote.trim(),
      concrete.quote.trim(),
      "A measurable acceptance check is given.",
    );
  const v = findVagueTerms(text).find((h) => h.topic === "acceptance");
  if (v)
    return item(
      "acceptance",
      "unclear",
      `“${text.slice(v.start, v.end)}”: not measurable`,
      text.slice(v.start, v.end),
      v.undefinedWhat,
    );
  return missing("acceptance");
}

function audience(text: string): RawItem {
  const aud = first(
    text,
    /\b(?:for|aimed at|target(?:ing)?|customers are|users are|clients are|our (?:customers|users|members|clients))\s+(?:mostly |mainly |primarily )?(?:[a-z-]+ ){0,3}(?:women|men|students|members|customers|clients|patients|parents|teachers|doctors|lawyers|developers|freelancers|small businesses|shoppers|travell?ers|employees|staff|seniors|kids|children|teenagers)\b[^.\n]{0,40}/i,
  );
  const alt = first(
    text,
    /\b(?:women|men|members|students|customers) (?:aged|age|between)\s+\d+[^.\n]{0,15}|\btarget audience\b[^.\n]{0,50}|\b(?:customers|clients) can [^.\n]{0,50}/i,
  );
  const pick = aud ?? alt;
  if (pick)
    return item("audience", "confirmed", pick.quote.trim(), pick.quote.trim(), "A user group is named.");
  const v = first(text, /\b(?:everyone|anyone|general public|all people)\b/i);
  if (v)
    return item(
      "audience",
      "unclear",
      `“${v.quote}”: too broad`,
      v.quote,
      "No specific user group is named.",
    );
  return missing("audience");
}

function techPlatform(text: string): RawItem {
  const t = first(
    text,
    /\b(?:wordpress|shopify|wix|squarespace|webflow|woocommerce|magento|react(?: native)?|next\.?js|vue(?:\.?js)?|angular|svelte|laravel|django|flask|node(?:\.?js)?|express|php|python|ruby on rails|rails|flutter|swift(?:ui)?|kotlin|firebase|supabase|mongodb|mysql|postgres(?:ql)?|typescript|html|tailwind|razorpay|stripe)(?:\s*(?:\+|and|&)\s*(?:react|node(?:\.?js)?|firebase|flutter|next\.?js|express|mongodb|python|django))?\b/i,
  );
  if (t) return item("tech_platform", "confirmed", t.quote, t.quote, "A technology or platform is named.");
  const v = findVagueTerms(text).find((h) => h.topic === "tech_platform");
  if (v)
    return item(
      "tech_platform",
      "unclear",
      `“${text.slice(v.start, v.end)}”: no stack named`,
      text.slice(v.start, v.end),
      v.undefinedWhat,
    );
  const dev = first(
    text,
    /\b(?:work(?:s)? on (?:phones?|mobile)|mobile[- ]friendly|responsive|on phones?)\b/i,
  );
  if (dev)
    return item(
      "tech_platform",
      "unclear",
      `“${dev.quote}”: device target, not a platform`,
      dev.quote,
      "Devices are hinted, but not whether this means responsive web or a native app.",
    );
  return missing("tech_platform");
}

function hosting(text: string): RawItem {
  const c = first(
    text,
    /\b(?:(?:i|we) (?:already )?(?:have|own)(?: a| my| our)? (?:godaddy |namecheap |google )?domain[^.\n]{0,30}|(?:godaddy|namecheap|bluehost|hostinger|vercel|netlify|aws|azure|gcp|digitalocean|firebase|heroku|cloudflare|cpanel)\b(?: domain| hosting)?|(?:deploy(?:ed)?|host(?:ed)?) (?:on|to|with) [A-Za-z]+|my domain is \S+)/i,
  );
  if (c)
    return item(
      "hosting_domain",
      "confirmed",
      c.quote.trim(),
      c.quote.trim(),
      "Hosting or domain details are given.",
    );
  const m = first(text, /\b(?:domain|hosting|server|ssl)\b/i);
  if (m)
    return item(
      "hosting_domain",
      "unclear",
      `“${m.quote}” mentioned: details missing`,
      m.quote,
      "Domain or hosting is mentioned without details.",
    );
  return missing("hosting_domain");
}

function maintenance(text: string): RawItem {
  const c = first(
    text,
    /\b\d+\s*(?:months?|weeks?|years?)\b[^.\n]{0,25}\b(?:support|maintenance|bug fix(?:es|ing)?|warranty)\b|\b(?:support|maintenance|bug fix(?:es|ing)?|warranty)\b[^.\n]{0,25}\b\d+\s*(?:months?|weeks?|years?)\b|\bhand-?over\b[^.\n]{0,40}|\bretainer\b/i,
  );
  if (c)
    return item(
      "maintenance",
      "confirmed",
      c.quote.trim(),
      c.quote.trim(),
      "Post-launch support is specified.",
    );
  const m = first(
    text,
    /\b(?:after launch|post[- ]launch|maintenance|maintain|ongoing support|updates later|keep it updated|support after)\b/i,
  );
  if (m)
    return item(
      "maintenance",
      "unclear",
      `“${m.quote}” mentioned: scope undefined`,
      m.quote,
      "Support is hinted but not defined.",
    );
  return missing("maintenance");
}

export function runRulesEngine(text: string): RawAnalysis {
  const items = [
    deliverable(text),
    pagesScope(text),
    ...features(text),
    styleDesign(text),
    content(text),
    timeline(text),
    budget(text),
    acceptance(text),
    audience(text),
    techPlatform(text),
    hosting(text),
    maintenance(text),
  ];

  const vague_terms = findVagueTerms(text)
    .filter((h) => h.topic !== "features" || h.term.length > 3)
    .map((h) => ({
      term: h.term,
      quote: text.slice(h.start, h.end),
      what_is_undefined: h.undefinedWhat,
      topic: h.topic,
    }));

  return { items, vague_terms, questions: [] };
}
