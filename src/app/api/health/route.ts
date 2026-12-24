import { NextResponse } from "next/server";
import { llmAvailable, llmConfig, providerName } from "@/lib/engines/llm";

export async function GET() {
  const provider = providerName();
  const { model } = llmConfig();
  const llm = llmAvailable()
    ? {
        available: true,
        label: `AI · ${provider} · ${model}`,
        provider,
        model,
        local: provider === "Local model",
      }
    : { available: false, label: "AI model not available", reason: "Not available on the online version." };

  return NextResponse.json(
    { ok: true, engines: { rules: { available: true, label: "Offline rules (no AI, no network)" }, llm } },
    { headers: { "Cache-Control": "no-store" } },
  );
}
