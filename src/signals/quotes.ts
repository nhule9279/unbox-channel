import { QUOTE_CAP } from "../config.ts";
import { sentences, words } from "../text.ts";

/**
 * Short verbatim evidence quotes for one video (principle 8).
 * Spec: design/specs/2026-12-08-quote-cap.md.
 * The caller marks the hook and the section. This function takes the opening sentence and applies the cap.
 * No network, no clock, no model, no cache. The same input returns the same quotes.
 */

export interface QuoteSection {
  name: string;
  text: string;
}

export interface QuoteCandidate {
  role: "hook" | "section-opener";
  text: string;
  startSeconds: number | null;
  /** Section name for a section opener. The hook has none. */
  section?: string;
}

export interface QuoteInput {
  videoId: string;
  /** The whole video's transcript. The 10% share divides by this string's words. */
  transcript: string;
  /** Named sections in video order. Each text is that section's own text. */
  sections: readonly QuoteSection[];
  candidates: readonly QuoteCandidate[];
}

export interface SelectedQuote {
  videoId: string;
  role: "hook" | "section-opener";
  /** Present on a section opener and absent on a hook. */
  section?: string;
  text: string;
  startSeconds: number;
}

type Picked = { role: "hook"; text: string; startSeconds: number } | { role: "section-opener"; section: string; text: string; startSeconds: number };

function pick(candidate: QuoteCandidate, transcript: string, sections: readonly QuoteSection[]): Picked | undefined {
  const sentence = sentences(candidate.text)[0];
  if (sentence === undefined || words(sentence).length > QUOTE_CAP.maxWords) return undefined;
  if (!transcript.includes(sentence)) return undefined;
  if (typeof candidate.startSeconds !== "number") return undefined;
  const startSeconds = candidate.startSeconds;

  switch (candidate.role) {
    case "hook":
      return { role: "hook", text: sentence, startSeconds };
    case "section-opener": {
      const name = candidate.section;
      if (name === undefined) return undefined;
      const matches = sections.filter((section) => section.name === name);
      if (matches.length !== 1) return undefined;
      if (sentences(matches[0]!.text)[0] !== sentence) return undefined;
      return { role: "section-opener", section: name, text: sentence, startSeconds };
    }
    default: {
      const neverRole: never = candidate.role;
      throw new Error(`Unexpected quote role: ${String(neverRole)}`);
    }
  }
}

function quoteWords(kept: readonly SelectedQuote[]): number {
  let sum = 0;
  for (const quote of kept) sum += words(quote.text).length;
  return sum;
}

/** Two kept quotes whose texts are the exact texts of two sections that sit next to each other. */
function reproducesAdjacentSections(kept: readonly SelectedQuote[], sections: readonly QuoteSection[]): boolean {
  for (let index = 0; index < sections.length - 1; index++) {
    const left = sections[index]!.text;
    const right = sections[index + 1]!.text;
    for (let i = 0; i < kept.length; i++) {
      for (let j = i + 1; j < kept.length; j++) {
        const a = kept[i]!.text;
        const b = kept[j]!.text;
        if ((a === left && b === right) || (a === right && b === left)) return true;
      }
    }
  }
  return false;
}

/** From the caller's marked spans, keep the opening sentences the cap allows. */
export function selectQuotes(input: QuoteInput): SelectedQuote[] {
  const kept: SelectedQuote[] = [];
  for (const candidate of input.candidates) {
    if (kept.length >= QUOTE_CAP.maxQuotes) break;
    const picked = pick(candidate, input.transcript, input.sections);
    if (picked === undefined) continue;
    if (kept.some((quote) => quote.text === picked.text && quote.startSeconds === picked.startSeconds)) continue;
    kept.push({ videoId: input.videoId, ...picked });
  }

  const total = words(input.transcript).length;
  if (total === 0) return [];
  while (kept.length > 0 && quoteWords(kept) / total > QUOTE_CAP.maxShare) kept.pop();
  while (reproducesAdjacentSections(kept, input.sections)) kept.pop();
  return kept;
}
