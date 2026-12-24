import type { Topic } from "@/lib/topics";

export interface VagueEntry {
  re: RegExp;
  topic: Topic;
  undefinedWhat: string;
}

const w = (s: string) => new RegExp(`\\b(?:${s})\\b`, "i");

export const VAGUE_LEXICON: VagueEntry[] = [
  {
    re: w(
      "modern|sleek|clean|minimal(?:ist)?|professional|trustworthy|premium|elegant|stylish|classy|attractive|beautiful|good[- ]looking|nice|cool|fresh|creative|catchy|eye[- ]catching|aesthetic|looks? good|look(?:s)? great|pretty|calm|simple|polished|high[- ]end|luxur(?:y|ious)",
    ),
    topic: "style_design",
    undefinedWhat: "No reference site, palette or design file says what this looks like.",
  },
  {
    re: w("user[- ]friendly|easy to use|intuitive|easy[- ]to[- ]navigate|seamless"),
    topic: "style_design",
    undefinedWhat: "No usability goal or user task is defined.",
  },
  {
    re: w(
      "quickly|quick|asap|a\\.s\\.a\\.p|as soon as possible|urgent(?:ly)?|soon|fast(?![- ]loading)|rush|immediately|at the earliest|no rush|not in a rush|whenever|if possible|some time|shortly",
    ),
    topic: "timeline",
    undefinedWhat: "No calendar date is given.",
  },
  {
    re: w(
      "cheap(?:ly)?|affordable|low[- ]cost|low budget|budget[- ]friendly|reasonable(?: price| budget| cost)?|tight budget|flexible(?: budget)?|competitive (?:price|rate)|best price|not much|decent price|inexpensive",
    ),
    topic: "budget",
    undefinedWhat: "No amount or range is given.",
  },
  {
    re: w(
      "work(?:s|ing)? (?:well|properly|fine|perfectly)|perfect(?:ly)?|bug[- ]free|high[- ]quality|good performance|fast[- ]loading|convert(?:s)? well|performant|robust|reliable|scalable|secure|world[- ]class|best[- ]in[- ]class",
    ),
    topic: "acceptance",
    undefinedWhat: "No measurable pass/fail check is given.",
  },
  {
    re: w(
      "latest (?:tech(?:nology|nologies)?|stack|tools?|frameworks?)|modern (?:tech(?:nology|nologies)?|stack|framework)|best (?:tech|stack|technology)|any (?:tech|stack|technology)|your choice|up to you|whatever works",
    ),
    topic: "tech_platform",
    undefinedWhat: "No platform or stack is named.",
  },
  {
    re: w(
      "a few pages|some pages|several pages|multiple pages|few pages|a couple of pages|a handful of pages|a few sections|some sections|many pages|all the usual pages",
    ),
    topic: "pages_scope",
    undefinedWhat: "No exact number of pages is given.",
  },
  {
    re: w(
      "some features|all the features|standard features|usual features|basic features|the usual|etc|and so on|everything|full[- ]featured|all functionality|whatever features",
    ),
    topic: "features",
    undefinedWhat: "The features are not listed.",
  },
  {
    re: w("everyone|anyone|all people|general public|the public"),
    topic: "audience",
    undefinedWhat: "No specific user group is named.",
  },
];

// G3
export const VAGUENESS_SENSITIVE: Topic[] = [
  "style_design",
  "timeline",
  "budget",
  "acceptance",
  "tech_platform",
  "audience",
];

export interface VagueHit {
  term: string;
  start: number;
  end: number;
  topic: Topic;
  undefinedWhat: string;
}

export function findVagueTerms(text: string): VagueHit[] {
  const hits = VAGUE_LEXICON.flatMap(({ re, topic, undefinedWhat }) =>
    Array.from(text.matchAll(new RegExp(re.source, "gi")), (m) => ({
      term: m[0],
      start: m.index,
      end: m.index + m[0].length,
      topic,
      undefinedWhat,
    })),
  );
  return hits.filter((h) => !isModernTech(text, h)).sort((a, b) => a.start - b.start);
}

// "modern technology" is tech, not style
function isModernTech(text: string, { term, topic, end }: VagueHit) {
  if (topic !== "style_design" || !/^modern$/i.test(term)) return false;
  return /^\s+(?:tech|technology|technologies|stack|framework)/i.test(text.slice(end, end + 16));
}

export function containsVagueTerm(quote: string, topic: Topic): boolean {
  return VAGUE_LEXICON.some((e) => e.topic === topic && e.re.test(quote));
}
