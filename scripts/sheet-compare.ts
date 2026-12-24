// npm run sheet-compare -- a.csv b.csv [...]
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { TOPICS, TOPIC_META, type Topic } from "../src/lib/topics";
import { agreement, LABELS } from "./agreement";
import { parseCsv, toCsv } from "./csv";

const DIR = path.join("docs", "labelling");
const OUT = path.join(DIR, "disputed-cells.csv");

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

const args = process.argv.slice(2);
const files = args.filter((a) => a !== "--force");
if (files.length < 2) fail("Usage: npm run sheet-compare -- <sheet-1.csv> <sheet-2.csv> [...] [--force]");
if (existsSync(OUT) && !args.includes("--force")) {
  fail(`${OUT} already exists and may hold your decisions. Rename it, or pass --force to overwrite it.`);
}

const [textHead, ...textRows] = parseCsv(readFileSync(path.join(DIR, "blind-sheet.csv"), "utf8"));
const requests = new Map(textRows.map((r) => [r[0], r[textHead.indexOf("request_text")]]));

function loadSheet(file: string) {
  const [head, ...rows] = parseCsv(readFileSync(file, "utf8"));
  const labels = new Map<string, Record<Topic, string>>();
  for (const row of rows) {
    const id = row[head.indexOf("case_id")];
    if (!requests.has(id)) fail(`${file}: unknown case id "${id}".`);
    if (labels.has(id)) fail(`${file}: case ${id} appears twice.`);
    const record = {} as Record<Topic, string>;
    for (const topic of TOPICS) {
      const label = (row[head.indexOf(topic)] ?? "").trim().toUpperCase();
      if (!LABELS.includes(label)) fail(`${file}: ${id}/${topic} is "${label}", expected C, U or M.`);
      record[topic] = label;
    }
    labels.set(id, record);
  }
  for (const id of requests.keys()) if (!labels.has(id)) fail(`${file}: case ${id} is missing.`);
  return { name: path.basename(file, ".csv"), labels };
}

const sheets = files.map(loadSheet);
const cells = [...requests.keys()].flatMap((id) =>
  TOPICS.map((topic) => ({ id, topic, votes: sheets.map((s) => s.labels.get(id)![topic]) })),
);

console.log(`${sheets.length} sheets, ${cells.length} cells each\n\nPairwise agreement`);
sheets.forEach((a, i) =>
  sheets.slice(i + 1).forEach((b, k) => {
    const { observed, kappa } = agreement(cells.map((c) => [c.votes[i], c.votes[i + 1 + k]]));
    console.log(`  ${a.name} vs ${b.name}: ${(observed * 100).toFixed(1)}%, kappa ${kappa.toFixed(2)}`);
  }),
);

const disputed = cells.filter((c) => new Set(c.votes).size > 1);
console.log(`\nAll sheets agree on ${cells.length - disputed.length} of ${cells.length} cells`);
console.log(`Disputed: ${disputed.length} cells in ${new Set(disputed.map((c) => c.id)).size} requests\n`);
for (const c of disputed) console.log(`  ${c.id}  ${c.topic.padEnd(15)} ${c.votes.join(" / ")}`);

const head = [
  "case_id",
  "decision",
  "what_it_covers",
  ...sheets.map((s) => s.name),
  "final_label",
  "reason",
  "request_text",
];
const rows = disputed.map((c) => [
  c.id,
  c.topic,
  TOPIC_META[c.topic].describes,
  ...c.votes,
  "",
  "",
  requests.get(c.id)!,
]);
writeFileSync(OUT, toCsv([head, ...rows]));
console.log(`\nWrote ${OUT}. Fill in final_label and reason for each row.`);
