// npm run key-compare -- sheet.csv
import { readFileSync } from "node:fs";
import { CASES } from "../src/lib/eval/cases";
import { TOPICS } from "../src/lib/topics";
import { agreement, LABELS } from "./agreement";
import { parseCsv } from "./csv";

const file = process.argv[2];
if (!file) {
  console.error("Usage: npm run key-compare -- <filled-sheet.csv>");
  process.exit(1);
}

const [head, ...rows] = parseCsv(readFileSync(file, "utf8"));
const pairs: [string, string][] = [];
const differences: string[] = [];
let blank = 0;

for (const row of rows) {
  const id = row[head.indexOf("case_id")];
  const testCase = CASES.find((c) => c.id === id);
  if (!testCase) {
    console.warn(`Unknown case id "${id}", skipped`);
    continue;
  }
  TOPICS.forEach((topic, i) => {
    const label = (row[head.indexOf(topic)] ?? "").trim().toUpperCase();
    const key = testCase.key[i];
    if (!LABELS.includes(label)) {
      blank++;
      return;
    }
    pairs.push([key, label]);
    if (label !== key) {
      differences.push(
        `  ${id}  ${topic.padEnd(15)} sheet=${label}  key=${key}   "${testCase.text.slice(0, 90)}"`,
      );
    }
  });
}

if (!pairs.length) {
  console.error("No labels found. Is the sheet filled in?");
  process.exit(1);
}

const { observed, kappa } = agreement(pairs);
console.log(`Cells labelled: ${pairs.length}${blank ? ` (${blank} blank, ignored)` : ""}`);
console.log(`Agreement: ${(observed * 100).toFixed(1)}%, kappa ${kappa.toFixed(2)}`);
console.log(`Differences: ${differences.length}\n`);
console.log(differences.join("\n"));
