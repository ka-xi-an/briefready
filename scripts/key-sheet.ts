import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { CASES } from "../src/lib/eval/cases";
import { TOPICS } from "../src/lib/topics";
import { toCsv } from "./csv";

const file = path.join("docs", "labelling", "blind-sheet.csv");
const blanks = TOPICS.map(() => "");

mkdirSync(path.dirname(file), { recursive: true });
writeFileSync(
  file,
  toCsv([["case_id", "request_text", ...TOPICS], ...CASES.map((c) => [c.id, c.text, ...blanks])]),
);
console.log(`Wrote ${file}. Fill each cell with C, U or M, without looking at src/lib/eval/cases.ts.`);
