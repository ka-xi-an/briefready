import { useEffect, useState } from "react";

interface LlmStatus {
  available: boolean;
  label: string;
  reason?: string;
  provider?: string;
  model?: string;
  local?: boolean;
}

export function useLlmStatus(): LlmStatus | null {
  const [status, setStatus] = useState<LlmStatus | null>(null);
  useEffect(() => {
    fetch("/api/health")
      .then((r) => r.json())
      .then((health) => setStatus(health.engines.llm))
      .catch(() => {});
  }, []);
  return status;
}
