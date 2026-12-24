import type { Span } from "@/lib/schema";

export const INPUT_LIMITS = { min: 12, max: 6000 } as const;

const PLAIN: Record<string, string> = {
  "\u2018": "'",
  "\u2019": "'",
  "\u201A": "'",
  "\u201B": "'",
  "\u201C": '"',
  "\u201D": '"',
  "\u201E": '"',
  "\u2013": "-",
  "\u2014": "-",
  "\u2212": "-",
  "\u00A0": " ",
  "\u2026": "...",
};

// map[i] = index in the original text
export function normalise(input: string): { text: string; map: number[] } {
  let text = "";
  const map: number[] = [];
  for (let i = 0; i < input.length; i++) {
    for (const ch of PLAIN[input[i]] ?? input[i]) {
      const space = /\s/.test(ch);
      if (space && (text === "" || text.endsWith(" "))) continue;
      text += space ? " " : ch.toLowerCase();
      map.push(i);
    }
  }
  if (text.endsWith(" ")) {
    text = text.slice(0, -1);
    map.pop();
  }
  return { text, map };
}

// no fuzzy matching on purpose
export function locateQuote(original: string, quote: string | null | undefined): Span | null {
  if (!quote) return null;
  const wanted = normalise(quote).text.replace(/^[.\s]+|[.\s]+$/g, "");
  const letters = wanted.match(/[\p{L}\p{N}]/gu) ?? [];
  if (letters.length < 2) return null;

  const { text, map } = normalise(original);
  const at = text.indexOf(wanted);
  if (at === -1) return null;
  return { start: map[at], end: map[at + wanted.length - 1] + 1 };
}

export function sanitiseInput(raw: string): string {
  return raw
    .replace(/\r\n?/g, "\n")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .replace(/[\u202A-\u202E\u2066-\u2069]/g, "") // bidi
    .trim();
}

export function validateInput(text: string): string | null {
  const { min, max } = INPUT_LIMITS;
  if (text.length < min)
    return `That is too short to analyse. Paste at least ${min} characters of the client's message.`;
  if (text.length > max) {
    return `That is too long (${text.length.toLocaleString("en-US")} characters). The limit is ${max.toLocaleString("en-US")}.`;
  }
  return null;
}
