// in memory, so per instance

const WINDOW_MS = 60_000;
const MAX_CLIENTS = 5000;
const hits = new Map<string, number[]>();

export function rateLimit(client: string, max: number): { ok: boolean; retryAfter: number } {
  const now = Date.now();
  const isRecent = (t: number) => now - t < WINDOW_MS;

  const recent = (hits.get(client) ?? []).filter(isRecent);
  const ok = recent.length < max;
  if (ok) recent.push(now);
  hits.set(client, recent);

  if (hits.size > MAX_CLIENTS) {
    for (const [key, times] of hits) if (!times.some(isRecent)) hits.delete(key);
  }
  return { ok, retryAfter: ok ? 0 : Math.max(1, Math.ceil((WINDOW_MS - (now - recent[0])) / 1000)) };
}

export function clientKey(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for")?.split(",")[0];
  return (forwarded ?? req.headers.get("x-real-ip") ?? "local").trim();
}

export function limitPerMinute(): number {
  const n = Number(process.env.RATE_LIMIT_PER_MINUTE);
  return n > 0 ? n : 20;
}
