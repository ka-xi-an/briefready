import { z } from "zod";
import { STATUSES, TOPICS } from "@/lib/topics";

export const RawItemSchema = z.object({
  topic: z.enum(TOPICS),
  label: z.string().min(1).max(80),
  value: z.string().max(400),
  status: z.enum(STATUSES),
  quote: z.string().max(400).nullable(),
  reason: z.string().max(400),
});

export const RawVagueTermSchema = z.object({
  term: z.string().min(1).max(60),
  quote: z.string().min(1).max(200),
  what_is_undefined: z.string().max(300),
  topic: z.enum(TOPICS).optional(),
});

export const RawQuestionSchema = z.object({
  topic: z.enum(TOPICS),
  question: z.string().min(5).max(300),
  priority: z.enum(["high", "medium", "low"]),
});

export const RawAnalysisSchema = z.object({
  items: z.array(RawItemSchema).max(60),
  vague_terms: z.array(RawVagueTermSchema).max(30),
  questions: z.array(RawQuestionSchema).max(40),
});

export type RawItem = z.infer<typeof RawItemSchema>;
export type RawAnalysis = z.infer<typeof RawAnalysisSchema>;

export function rawAnalysisJsonSchema(): Record<string, unknown> {
  const js = z.toJSONSchema(RawAnalysisSchema) as Record<string, unknown>;
  delete js.$schema;
  return js;
}

export interface Span {
  start: number;
  end: number;
}

export type Origin = "model" | "rules" | "guard" | "user";

export interface BriefItem {
  id: string;
  topic: (typeof TOPICS)[number];
  label: string;
  value: string;
  status: (typeof STATUSES)[number];
  quote: string | null;
  span: Span | null;
  reason: string;
  origin: Origin;
  gateNote?: string;
  edited?: boolean;
}

export interface VagueTerm {
  term: string;
  quote: string;
  span: Span | null;
  whatIsUndefined: string;
  origin: Origin;
}

export interface ClientQuestion {
  id: string;
  topic: (typeof TOPICS)[number];
  text: string;
  priority: "high" | "medium" | "low";
  origin: Origin;
  sendFirst: boolean;
}

export interface ChecklistEntry {
  id: string;
  label: string;
  state: "stated" | "tbc";
  topic: (typeof TOPICS)[number];
  note?: string;
}

export interface GateEvent {
  kind: "downgraded" | "added" | "dropped" | "adjusted";
  itemLabel: string;
  topic: (typeof TOPICS)[number];
  from?: string;
  to?: string;
  rule:
    | "G2-evidence"
    | "G3-vague-term"
    | "G4-missing-quote"
    | "G5-dedupe"
    | "G6-coverage"
    | "G7-questions"
    | "G8-vague-sweep";
  detail: string;
}

export interface GateReport {
  claimsChecked: number;
  claimsVerified: number;
  rawEvidenceRate: number;
  finalEvidenceRate: number;
  events: GateEvent[];
}

export interface TraceStep {
  step: string;
  ms: number;
  note?: string;
}

export interface Analysis {
  engine: "llm" | "rules";
  model?: string;
  provider?: string;
  fallbackReason?: string;
  items: BriefItem[];
  vagueTerms: VagueTerm[];
  questions: ClientQuestion[];
  checklist: ChecklistEntry[];
  gate: GateReport;
  trace: TraceStep[];
  warnings: string[];
  createdAt: string;
}

export const AnalyzeRequestSchema = z.object({
  text: z.string(),
  engine: z.enum(["auto", "llm", "rules"]).default("auto"),
});
