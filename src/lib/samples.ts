import { CASES } from "@/lib/eval/cases";

export const SAMPLES = CASES.filter((c) => ["c01", "c02", "c03", "c09", "c20"].includes(c.id));

export const SAMPLE_EVENT = "briefready:sample";
